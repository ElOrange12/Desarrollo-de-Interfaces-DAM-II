import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTION_STAGES, ProductionEngine, ProductionError, ProductionState } from '../src/core/production-engine.js';
import { FakeTimer, flush } from './helpers/fake-timer.js';

const design = { name: 'Pato', bodyColor: '#ffb52e', beakColor: '#f17e36', accessory: 'none', expression: 'happy' };

function createEngine(options = {}) {
  const timer = new FakeTimer();
  const engine = new ProductionEngine({ duration: 1000, tickInterval: 100, taskTimeout: 5000, timer, ...options });
  const events = [];
  for (const type of ['start', 'progress', 'stagechange', 'statechange', 'complete', 'fail', 'cancel']) {
    engine.addEventListener(type, (event) => events.push({ type, detail: event.detail }));
  }
  return { engine, timer, events, of: (type) => events.filter((e) => e.type === type) };
}

describe('ProductionEngine: valores iniciales y configuración', () => {
  test('empieza en reposo', () => {
    const { engine } = createEngine();
    assert.equal(engine.state, ProductionState.IDLE);
    assert.equal(engine.progress, 0);
    assert.equal(engine.stage, null);
    assert.equal(engine.busy, false);
    assert.equal(engine.canRetry, false);
    assert.equal(engine.stages.length, PRODUCTION_STAGES.length);
  });

  test('valores por defecto sin opciones', () => {
    const engine = new ProductionEngine();
    assert.equal(engine.duration, 3000);
  });

  test('rechaza configuraciones inválidas', () => {
    assert.throws(() => new ProductionEngine({ duration: -1 }), RangeError);
    assert.throws(() => new ProductionEngine({ duration: Number.NaN }), RangeError);
    assert.throws(() => new ProductionEngine({ duration: 60001 }), RangeError);
    assert.throws(() => new ProductionEngine({ tickInterval: 0 }), RangeError);
    assert.throws(() => new ProductionEngine({ stages: [] }), TypeError);
    assert.throws(() => new ProductionEngine({ timer: {} }), TypeError);
    const { engine } = createEngine();
    assert.throws(() => { engine.duration = '1000'; }, RangeError);
  });
});

describe('ProductionEngine: flujo normal', () => {
  test('avanza por todas las estaciones, ejecuta la tarea y se completa', async () => {
    const { engine, timer, of } = createEngine();
    let taskDesign = null;
    const promise = engine.start(design, (d) => { taskDesign = d; return { id: 'abc' }; });
    assert.equal(engine.state, ProductionState.RUNNING);
    assert.equal(engine.busy, true);
    await timer.advance(500);
    assert.equal(engine.progress, 50);
    assert.equal(engine.stage.id, 'styling');
    await timer.runAll();
    assert.deepEqual(await promise, { id: 'abc' });
    assert.equal(engine.state, ProductionState.COMPLETED);
    assert.equal(engine.progress, 100);
    assert.equal(taskDesign.name, 'Pato');
    assert.deepEqual(of('stagechange').map((e) => e.detail.stage.id), ['molding', 'painting', 'styling', 'quality']);
    assert.deepEqual(of('statechange').map((e) => e.detail.state), ['running', 'finalizing', 'completed']);
    assert.equal(of('complete')[0].detail.result.id, 'abc');
    assert.equal(timer.pending, 0, 'no deja temporizadores colgando');
  });

  test('la tarea solo se ejecuta al llegar al 100 %', async () => {
    const { engine, timer } = createEngine();
    let calls = 0;
    engine.start(design, () => { calls += 1; });
    await timer.advance(900);
    assert.equal(calls, 0);
    await timer.runAll();
    assert.equal(calls, 1);
  });

  test('con duración 0 termina al momento y sin tarea resuelve undefined', async () => {
    const { engine, of } = createEngine({ duration: 0 });
    assert.equal(await engine.start(design), undefined);
    assert.equal(engine.state, ProductionState.COMPLETED);
    assert.equal(of('stagechange').length, PRODUCTION_STAGES.length, 'anuncia todas las estaciones aunque salte al 100 %');
  });

  test('reset vuelve a reposo después de completar', async () => {
    const { engine } = createEngine({ duration: 0 });
    await engine.start(design);
    assert.equal(engine.reset(), true);
    assert.equal(engine.state, ProductionState.IDLE);
    assert.equal(engine.design, null);
  });
});

describe('ProductionEngine: errores y límites', () => {
  test('rechaza diseños inválidos con INVALID_DESIGN', async () => {
    const { engine } = createEngine();
    await assert.rejects(engine.start({ ...design, name: '' }), (error) => error instanceof ProductionError && error.code === 'INVALID_DESIGN' && 'name' in error.details);
    assert.equal(engine.state, ProductionState.IDLE);
  });

  test('rechaza una tarea que no es función', async () => {
    const { engine } = createEngine();
    await assert.rejects(engine.start(design, 'guardar'), TypeError);
  });

  test('no permite dos fabricaciones a la vez (BUSY)', async () => {
    const { engine, timer } = createEngine();
    const first = engine.start(design);
    await assert.rejects(engine.start(design), { code: 'BUSY' });
    await timer.runAll();
    await first;
  });

  test('si la tarea falla pasa a FAILED con TASK_FAILED y la causa original', async () => {
    const { engine, timer, of } = createEngine();
    const cause = new Error('Servidor caído');
    const promise = engine.start(design, () => Promise.reject(cause));
    const assertion = assert.rejects(promise, (error) => error.code === 'TASK_FAILED' && error.message === 'Servidor caído' && error.cause === cause);
    await timer.runAll();
    await assertion;
    assert.equal(engine.state, ProductionState.FAILED);
    assert.equal(engine.error.code, 'TASK_FAILED');
    assert.equal(of('fail').length, 1);
    assert.equal(engine.canRetry, true);
  });

  test('si la tarea tarda demasiado falla con TIMEOUT', async () => {
    const { engine, timer } = createEngine({ taskTimeout: 2000 });
    const promise = engine.start(design, () => new Promise(() => {}));
    const assertion = assert.rejects(promise, { code: 'TIMEOUT' });
    await timer.advance(1000);
    assert.equal(engine.state, ProductionState.FINALIZING);
    await timer.advance(2000);
    await assertion;
    assert.equal(engine.state, ProductionState.FAILED);
  });

  test('retry repite la última fabricación fallida', async () => {
    const { engine, timer } = createEngine();
    let attempts = 0;
    const first = engine.start(design, () => { attempts += 1; if (attempts === 1) throw new Error('Atasco'); return 'ok'; });
    first.catch(() => {});
    await timer.runAll();
    assert.equal(engine.state, ProductionState.FAILED);
    const second = engine.retry();
    await timer.runAll();
    assert.equal(await second, 'ok');
    assert.equal(attempts, 2);
    assert.equal(engine.state, ProductionState.COMPLETED);
  });

  test('retry sin nada que repetir se rechaza', async () => {
    const { engine } = createEngine();
    await assert.rejects(engine.retry(), { code: 'NOTHING_TO_RETRY' });
  });

  test('reset no hace nada mientras está ocupada', async () => {
    const { engine, timer } = createEngine();
    const promise = engine.start(design);
    assert.equal(engine.reset(), false);
    assert.equal(engine.state, ProductionState.RUNNING);
    await timer.runAll();
    await promise;
  });
});

describe('ProductionEngine: cancelación', () => {
  test('cancelar durante la cinta detiene todo y nunca ejecuta la tarea', async () => {
    const { engine, timer, of } = createEngine();
    let calls = 0;
    const promise = engine.start(design, () => { calls += 1; });
    const assertion = assert.rejects(promise, { code: 'CANCELLED' });
    await timer.advance(300);
    assert.equal(engine.cancel(), true);
    await assertion;
    await timer.runAll();
    assert.equal(calls, 0);
    assert.equal(engine.state, ProductionState.CANCELLED);
    assert.equal(engine.progress, 30);
    assert.equal(of('cancel')[0].detail.progress, 30);
    assert.equal(timer.pending, 0);
  });

  test('no se puede cancelar en reposo ni durante el empaquetado', async () => {
    const { engine, timer } = createEngine();
    assert.equal(engine.cancel(), false);
    let release;
    const promise = engine.start(design, () => new Promise((resolve) => { release = resolve; }));
    await timer.advance(1000);
    assert.equal(engine.state, ProductionState.FINALIZING);
    assert.equal(engine.cancellable, false);
    assert.equal(engine.cancel(), false);
    release('hecho');
    await flush();
    assert.equal(await promise, 'hecho');
  });

  test('se puede reintentar tras cancelar', async () => {
    const { engine, timer } = createEngine();
    engine.start(design).catch(() => {});
    await timer.advance(200);
    engine.cancel();
    assert.equal(engine.canRetry, true);
    const again = engine.retry();
    await timer.runAll();
    await again;
    assert.equal(engine.state, ProductionState.COMPLETED);
  });
});

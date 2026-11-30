import { cleanup, mount, recordEvents } from './helpers/setup-dom.js';
import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ProductionState } from '../src/index.js';

afterEach(cleanup);

const design = { name: 'Turbo', bodyColor: '#7dc9bd', beakColor: '#f17e36', accessory: 'float', expression: 'happy' };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const $ = (el, selector) => el.shadowRoot.querySelector(selector);

describe('<duck-production-progress>', () => {
  test('valores iniciales y accesibilidad', () => {
    const el = mount('duck-production-progress');
    const bar = $(el, '[role="progressbar"]');
    assert.equal(el.value, 0);
    assert.equal(el.status, 'idle');
    assert.equal(bar.getAttribute('aria-valuenow'), '0');
    assert.equal(bar.getAttribute('aria-label'), 'Progreso de fabricación');
    assert.equal(el.statusText, 'En espera');
  });

  test('actualiza barra, texto y aria al cambiar value y status', () => {
    const el = mount('duck-production-progress');
    el.value = 42.6;
    el.status = 'running';
    assert.equal(el.value, 43);
    assert.equal($(el, '.bar').style.width, '43%');
    assert.equal($(el, '.percent').textContent, '43%');
    assert.equal($(el, '[role="progressbar"]').getAttribute('aria-valuetext'), '43 % · Fabricando…');
    assert.equal(el.getAttribute('status'), 'running');
  });

  test('límites: recorta por debajo de 0 y por encima de 100', () => {
    const el = mount('duck-production-progress');
    el.value = -20;
    assert.equal(el.value, 0);
    el.value = 250;
    assert.equal(el.value, 100);
    el.setAttribute('value', '55');
    assert.equal(el.value, 55);
  });

  test('entradas inválidas', () => {
    const el = mount('duck-production-progress', { value: '30' });
    assert.throws(() => { el.value = Number.NaN; }, TypeError);
    assert.throws(() => { el.value = 'mucho'; }, TypeError);
    assert.throws(() => { el.status = 'exploded'; }, RangeError);
    assert.throws(() => { el.label = ''; }, TypeError);
    el.setAttribute('value', 'abc');
    el.setAttribute('status', 'boom');
    assert.equal(el.value, 30);
    assert.equal(el.status, 'idle');
    assert.equal(el.getAttribute('status'), 'idle');
  });

  test('reset vuelve a 0 % y en espera', () => {
    const el = mount('duck-production-progress', { value: '80', status: 'failed' });
    el.reset();
    assert.equal(el.value, 0);
    assert.equal(el.status, 'idle');
  });
});

describe('<duck-production-machine>', () => {
  test('valores iniciales: en reposo, con estaciones y sin botones visibles', () => {
    const el = mount('duck-production-machine');
    assert.equal(el.state, ProductionState.IDLE);
    assert.equal(el.duration, 3000);
    assert.equal(el.busy, false);
    assert.equal(el.shadowRoot.querySelectorAll('.station').length, el.stages.length);
    assert.equal($(el, '.title').textContent, 'La cinta está lista');
    assert.ok([...el.shadowRoot.querySelectorAll('.actions button')].every((b) => b.hidden));
  });

  test('duration por atributo y propiedad, con validación', () => {
    const el = mount('duck-production-machine', { duration: '500' });
    assert.equal(el.duration, 500);
    el.duration = 0;
    assert.equal(el.getAttribute('duration'), '0');
    assert.throws(() => { el.duration = -5; }, RangeError);
    el.setAttribute('duration', 'rápido');
    assert.equal(el.duration, 0);
    assert.equal(el.getAttribute('duration'), '0');
  });

  test('fabrica: eventos en orden, resultado de la tarea y estado final visible', async () => {
    const el = mount('duck-production-machine', { duration: '80' });
    const events = recordEvents(el, 'production-start', 'production-stage', 'production-complete', 'production-error');
    const result = await el.start(design, async (d) => ({ id: 'abc', name: d.name }));
    assert.deepEqual(result, { id: 'abc', name: 'Turbo' });
    assert.equal(el.state, ProductionState.COMPLETED);
    const types = events.map((e) => e.type);
    assert.equal(types[0], 'production-start');
    assert.equal(types.at(-1), 'production-complete');
    assert.equal(types.filter((t) => t === 'production-stage').length, el.stages.length);
    assert.equal(events.at(-1).detail.result.id, 'abc');
    assert.equal($(el, '.title').textContent, '¡Fabricación completada!');
    assert.equal($(el, '.machine').dataset.state, 'completed');
    assert.equal($(el, 'duck-production-progress').value, 100);
    assert.equal($(el, '.belt-duck').accessory, 'float', 'el patito de la cinta usa el diseño');
    assert.equal($(el, '.dismiss').hidden, false);
    assert.match($(el, '.live').textContent, /completada/);
  });

  test('error en la tarea: estado failed, mensaje y botón Reintentar que funciona', async () => {
    const el = mount('duck-production-machine', { duration: '0' });
    const errors = recordEvents(el, 'production-error');
    const completes = recordEvents(el, 'production-complete');
    let attempts = 0;
    const task = () => { attempts += 1; if (attempts === 1) throw new Error('Sin permisos en data/'); return 'ok'; };
    await assert.rejects(el.start(design, task), { code: 'TASK_FAILED' });
    assert.equal(el.state, ProductionState.FAILED);
    assert.equal(errors[0].detail.message, 'Sin permisos en data/');
    assert.equal($(el, '.message').textContent, 'Sin permisos en data/');
    assert.equal($(el, '.retry').hidden, false);
    $(el, '.retry').click();
    await wait(10);
    assert.equal(attempts, 2);
    assert.equal(el.state, ProductionState.COMPLETED);
    assert.equal(completes.length, 1);
  });

  test('botón Detener cancela y el botón Vaciar vuelve a reposo', async () => {
    const el = mount('duck-production-machine', { duration: '5000' });
    const cancels = recordEvents(el, 'production-cancel');
    const promise = el.start(design);
    const assertion = assert.rejects(promise, { code: 'CANCELLED' });
    await wait(5);
    assert.equal($(el, '.cancel').hidden, false);
    $(el, '.cancel').focus();
    $(el, '.cancel').click();
    await assertion;
    assert.equal(el.state, ProductionState.CANCELLED);
    assert.equal(cancels.length, 1);
    assert.equal($(el, '.cancel').hidden, true);
    assert.equal(el.shadowRoot.activeElement, $(el, '.retry'), 'el foco pasa a Reintentar, no se pierde');
    $(el, '.dismiss').focus();
    $(el, '.dismiss').click();
    assert.equal(el.state, ProductionState.IDLE);
    assert.equal(el.shadowRoot.activeElement, $(el, '.machine'), 'sin botones visibles, el foco va a la máquina');
    assert.equal($(el, 'duck-production-progress').value, 0);
  });

  test('focus() enfoca el primer botón visible o la propia máquina', async () => {
    const el = mount('duck-production-machine', { duration: '5000' });
    el.focus();
    assert.equal(el.shadowRoot.activeElement, $(el, '.machine'), 'en reposo no hay botones');
    el.start(design).catch(() => {});
    el.focus();
    assert.equal(el.shadowRoot.activeElement, $(el, '.cancel'));
    el.cancel();
  });

  test('diseño inválido o máquina ocupada se rechazan sin romper el estado', async () => {
    const el = mount('duck-production-machine', { duration: '5000' });
    await assert.rejects(el.start({ ...design, accessory: 'cape' }), { code: 'INVALID_DESIGN' });
    assert.equal(el.state, ProductionState.IDLE);
    el.start(design).catch(() => {});
    await assert.rejects(el.start(design), { code: 'BUSY' });
    assert.equal(el.reset(), false, 'no se puede vaciar mientras fabrica');
    assert.equal(el.cancel(), true);
  });
});

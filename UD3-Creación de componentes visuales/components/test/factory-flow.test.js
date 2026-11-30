import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { FACTORY_STATIONS, FactoryFlow, LEVEL_TITLES, XP_PER_LEVEL, progressionOf, xpForDuck } from '../src/core/factory-flow.js';
import { DEFAULT_DESIGN } from '../src/core/duck-model.js';

const NAME = FACTORY_STATIONS.findIndex((s) => s.id === 'name');
const BUILD = FACTORY_STATIONS.findIndex((s) => s.id === 'build');

function record(flow) {
  const events = [];
  for (const type of ['change', 'stationchange', 'blocked']) flow.addEventListener(type, (e) => events.push({ type, detail: e.detail }));
  return events;
}

function flowAtName(name = 'Pato') {
  const flow = new FactoryFlow();
  flow.next(); flow.next(); flow.next();
  flow.update({ name });
  return flow;
}

describe('FactoryFlow: valores iniciales', () => {
  test('empieza en la primera estación con el diseño clásico', () => {
    const flow = new FactoryFlow();
    assert.equal(flow.index, 0);
    assert.equal(flow.station.id, 'paint');
    assert.equal(flow.reached, 0);
    assert.equal(flow.isFirst, true);
    assert.equal(flow.built, false);
    assert.equal(flow.locked, false);
    assert.equal(flow.editable, true);
    assert.deepEqual({ ...flow.design }, { ...DEFAULT_DESIGN });
  });

  test('acepta un diseño inicial y descarta valores inválidos', () => {
    const flow = new FactoryFlow({ design: { accessory: 'crown', bodyColor: 'rojo' } });
    assert.equal(flow.design.accessory, 'crown');
    assert.equal(flow.design.bodyColor, DEFAULT_DESIGN.bodyColor);
  });

  test('rechaza estaciones mal configuradas', () => {
    assert.throws(() => new FactoryFlow({ stations: [] }), TypeError);
    assert.throws(() => new FactoryFlow({ stations: [{ id: 'a', label: 'A' }] }), TypeError);
    assert.throws(() => new FactoryFlow({ stations: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }] }), /repetida/);
    assert.throws(() => new FactoryFlow({ stations: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B', requires: 'magia' }] }), /Requisito/);
  });
});

describe('FactoryFlow: navegación', () => {
  test('next avanza y emite stationchange; back retrocede', () => {
    const flow = new FactoryFlow();
    const events = record(flow);
    assert.deepEqual(flow.next(), { ok: true, error: null });
    assert.equal(flow.index, 1);
    assert.equal(events.at(-1).type, 'stationchange');
    assert.deepEqual([events.at(-1).detail.index, events.at(-1).detail.previousIndex], [1, 0]);
    assert.equal(flow.back(), true);
    assert.equal(flow.index, 0);
    assert.equal(flow.reached, 1, 'recuerda hasta dónde llegó');
    assert.equal(flow.back(), false, 'no hay estación anterior a la primera');
  });

  test('la estación del nombre bloquea si el nombre no es válido', () => {
    const flow = flowAtName('   ');
    const events = record(flow);
    const result = flow.next();
    assert.equal(result.ok, false);
    assert.equal(result.error, 'Ponle un nombre a tu patito.');
    assert.equal(flow.index, NAME);
    assert.equal(events.at(-1).type, 'blocked');
    flow.update({ name: 'x'.repeat(25) });
    assert.match(flow.next().error, /como máximo 24/);
    flow.update({ name: 'Turbo' });
    assert.equal(flow.next().ok, true);
    assert.equal(flow.station.id, 'build');
  });

  test('la estación de fabricación exige markBuilt', () => {
    const flow = flowAtName();
    flow.next();
    assert.equal(flow.next().error, 'Primero hay que fabricar el patito.');
    assert.equal(flow.markBuilt(), true);
    assert.equal(flow.station.id, 'save');
    assert.equal(flow.isLast, true);
    assert.equal(flow.next().ok, false);
  });

  test('goTo: hacia atrás libre, hacia delante solo hasta reached y con requisitos', () => {
    const flow = flowAtName();
    flow.next(); // build
    assert.equal(flow.goTo(1).ok, true);
    assert.equal(flow.goTo(BUILD).ok, true, 'vuelve hacia delante a una visitada');
    flow.goTo(0);
    flow.update({ name: '' });
    const result = flow.goTo(BUILD);
    assert.equal(result.ok, false);
    assert.equal(flow.index, NAME, 'se detiene en la estación que no cumple');
    assert.equal(flow.goTo(5).error, 'Todavía no has llegado a esa estación.');
    assert.throws(() => flow.goTo(9), RangeError);
    assert.throws(() => flow.goTo(1.5), RangeError);
  });

  test('lock impide navegar y editar; unlock lo devuelve', () => {
    const flow = flowAtName();
    flow.next();
    flow.lock();
    assert.equal(flow.editable, false);
    assert.equal(flow.update({ accessory: 'hat' }), false);
    assert.equal(flow.back(), false);
    assert.equal(flow.next().ok, false);
    assert.equal(flow.goTo(0).ok, false);
    flow.unlock();
    assert.equal(flow.back(), true);
  });

  test('tras fabricar, el diseño queda bloqueado hasta restart', () => {
    const flow = flowAtName();
    flow.next();
    flow.markBuilt();
    assert.equal(flow.update({ accessory: 'hat' }), false);
    assert.equal(flow.back(), false);
    assert.equal(flow.goTo(0).ok, false);
  });

  test('markBuilt sin nombre válido no hace nada', () => {
    const flow = new FactoryFlow();
    assert.equal(flow.markBuilt(), false);
    assert.equal(flow.built, false);
  });

  test('restart: nuevo diseño, conservar el actual o cargar otro', () => {
    const flow = flowAtName('Reina');
    flow.update({ accessory: 'crown' });
    flow.next(); flow.markBuilt();
    flow.restart({ keepDesign: true });
    assert.deepEqual([flow.index, flow.reached, flow.built], [0, 0, false]);
    assert.equal(flow.design.name, 'Reina');
    assert.equal(flow.design.accessory, 'crown');
    flow.restart();
    assert.deepEqual({ ...flow.design }, { ...DEFAULT_DESIGN });
    flow.restart({ design: { bodyColor: '#7dc9bd', expression: 'wink', name: 'ignorado', id: 'x' } });
    assert.equal(flow.design.expression, 'wink');
    assert.equal(flow.design.name, 'ignorado');
  });
});

describe('FactoryFlow: edición del diseño', () => {
  test('update valida los rasgos y emite change', () => {
    const flow = new FactoryFlow();
    const events = record(flow);
    assert.equal(flow.update({ bodyColor: '#7DC9BD', expression: 'sleepy' }), true);
    assert.equal(flow.design.bodyColor, '#7dc9bd');
    assert.equal(events[0].type, 'change');
    assert.ok(Object.isFrozen(flow.design));
  });

  test('update con valores inválidos lanza y no cambia nada', () => {
    const flow = new FactoryFlow();
    assert.throws(() => flow.update({ accessory: 'capa' }), RangeError);
    assert.throws(() => flow.update({ name: 5 }), TypeError);
    assert.throws(() => flow.update(null), TypeError);
    assert.deepEqual({ ...flow.design }, { ...DEFAULT_DESIGN });
  });

  test('el nombre se guarda tal cual (se valida al salir de su estación)', () => {
    const flow = new FactoryFlow();
    flow.update({ name: '  ' });
    assert.equal(flow.design.name, '  ');
  });
});

describe('Progresión', () => {
  test('xpForDuck: 10 por patito más 10 por nivel de rareza', () => {
    assert.equal(xpForDuck(DEFAULT_DESIGN), 10);
    assert.equal(xpForDuck({ bodyColor: '#8e91d7', beakColor: '#8a5a3b', accessory: 'crown', expression: 'grumpy' }), 50);
  });

  test('progressionOf: sin patitos es nivel 1 con 0 XP', () => {
    assert.deepEqual(progressionOf([]), { xp: 0, level: 1, title: LEVEL_TITLES[0], levelXp: 0, nextLevelXp: XP_PER_LEVEL, ratio: 0 });
  });

  test('progressionOf: sube de nivel justo al llegar al umbral', () => {
    const fourty = Array(4).fill(DEFAULT_DESIGN);
    assert.equal(progressionOf(fourty).level, 1);
    const fifty = Array(5).fill(DEFAULT_DESIGN);
    assert.deepEqual([progressionOf(fifty).level, progressionOf(fifty).levelXp], [2, 0]);
  });

  test('progressionOf: el título se queda en el último a niveles altos', () => {
    const many = Array(100).fill(DEFAULT_DESIGN);
    assert.equal(progressionOf(many).title, LEVEL_TITLES.at(-1));
    assert.throws(() => progressionOf('patos'), TypeError);
  });
});

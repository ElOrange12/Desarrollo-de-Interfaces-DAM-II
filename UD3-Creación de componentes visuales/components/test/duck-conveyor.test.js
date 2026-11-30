import { cleanup, mount, recordEvents } from './helpers/setup-dom.js';
import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { FACTORY_STATIONS } from '../src/index.js';

afterEach(cleanup);

const stations = (el) => [...el.shadowRoot.querySelectorAll('.station')];
const states = (el) => stations(el).map((s) => s.dataset.state);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('<duck-conveyor>', () => {
  test('valores iniciales: estaciones de la fábrica, patito en la primera', () => {
    const el = mount('duck-conveyor');
    assert.equal(el.current, 0);
    assert.equal(el.reached, 0);
    assert.equal(el.locked, false);
    assert.equal(el.status, 'idle');
    assert.equal(el.stations.length, FACTORY_STATIONS.length);
    assert.deepEqual(states(el), ['active', 'locked', 'locked', 'locked', 'locked', 'locked']);
    assert.equal(stations(el)[0].getAttribute('aria-current'), 'step');
    assert.match(stations(el)[1].querySelector('button').getAttribute('aria-label'), /Estación 2 de 6: Accesorios, bloqueada/);
  });

  test('current mueve el patito, marca completadas y emite station-arrive', async () => {
    const el = mount('duck-conveyor');
    const arrivals = recordEvents(el, 'station-arrive');
    el.current = 2;
    assert.equal(el.reached, 2);
    assert.equal(el.getAttribute('current'), '2');
    assert.deepEqual(states(el).slice(0, 4), ['done', 'done', 'active', 'locked']);
    assert.equal(el.moving, true);
    assert.match(el.shadowRoot.querySelector('.live').textContent, /estación 3 de 6: Expresión/);
    await wait(1000);
    assert.equal(el.moving, false);
    assert.equal(arrivals.length, 1);
    assert.equal(arrivals[0].detail.station.id, 'expression');
  });

  test('volver atrás deja como «visitadas» las estaciones alcanzadas', () => {
    const el = mount('duck-conveyor', { current: '3' });
    el.current = 1;
    assert.deepEqual(states(el).slice(0, 5), ['done', 'active', 'pending', 'pending', 'locked']);
  });

  test('pulsar una estación alcanzada emite station-select; las bloqueadas y la actual no', () => {
    const el = mount('duck-conveyor', { current: '2' });
    const selects = recordEvents(el, 'station-select');
    const buttons = stations(el).map((s) => s.querySelector('button'));
    assert.equal(buttons[2].disabled, true, 'la actual');
    assert.equal(buttons[4].disabled, true, 'bloqueada');
    buttons[4].click();
    buttons[0].click();
    assert.deepEqual(selects.map((e) => e.detail.index), [0]);
    assert.equal(selects[0].detail.station.id, 'paint');
  });

  test('locked desactiva todas las estaciones', () => {
    const el = mount('duck-conveyor', { current: '3' });
    el.locked = true;
    assert.ok(stations(el).every((s) => s.querySelector('button').disabled));
    el.locked = false;
    assert.equal(stations(el)[0].querySelector('button').disabled, false);
  });

  test('entradas inválidas', () => {
    const el = mount('duck-conveyor');
    assert.throws(() => { el.current = 6; }, RangeError);
    assert.throws(() => { el.current = -1; }, RangeError);
    assert.throws(() => { el.current = 1.5; }, RangeError);
    assert.throws(() => { el.status = 'boom'; }, RangeError);
    assert.throws(() => { el.stations = [{ id: 'a', label: 'A' }]; }, TypeError);
    el.setAttribute('current', 'siete');
    assert.equal(el.current, 0);
    assert.equal(el.getAttribute('current'), '0');
    el.setAttribute('status', 'boom');
    assert.equal(el.status, 'idle');
  });

  test('reached nunca es menor que current', () => {
    const el = mount('duck-conveyor', { current: '3' });
    el.reached = 1;
    assert.equal(el.reached, 3);
  });

  test('stations personalizadas y recorte del índice', () => {
    const el = mount('duck-conveyor', { current: '4' });
    el.stations = [{ id: 'a', label: 'Uno', icon: '1️⃣' }, { id: 'b', label: 'Dos' }];
    assert.equal(stations(el).length, 2);
    assert.equal(el.current, 1);
    assert.equal(stations(el)[1].querySelector('.name').textContent, 'Dos');
  });

  test('design se pasa al patito de la cinta y celebrate devuelve una promesa', async () => {
    const el = mount('duck-conveyor');
    el.design = { accessory: 'crown', expression: 'wink' };
    assert.equal(el.design.accessory, 'crown');
    assert.equal(await el.celebrate(), undefined);
  });
});

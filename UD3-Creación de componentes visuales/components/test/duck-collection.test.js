import { cleanup, mount, press, recordEvents } from './helpers/setup-dom.js';
import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import '../src/index.js';

afterEach(cleanup);

const duck = (id, extra = {}) => ({ id, name: `Pato ${id}`, bodyColor: '#ffb52e', beakColor: '#f17e36', accessory: 'none', expression: 'happy', createdAt: '2026-11-26T10:00:00+00:00', ...extra });
const cards = (el) => [...el.shadowRoot.querySelectorAll('.card')];
const card = (el, id) => cards(el).find((c) => c.dataset.id === id);
const $ = (el, selector) => el.shadowRoot.querySelector(selector);

describe('<duck-collection>', () => {
  test('valores iniciales: vacía, capacidad 60 y estado vacío visible', () => {
    const el = mount('duck-collection');
    assert.equal(el.count, 0);
    assert.equal(el.max, 60);
    assert.equal(el.isFull, false);
    assert.equal(el.selectable, false);
    assert.equal($(el, '.empty').hidden, false);
    assert.equal($(el, '.grid').hidden, true);
  });

  test('ducks pinta las tarjetas, descarta inválidos y duplicados', () => {
    const el = mount('duck-collection');
    const changes = recordEvents(el, 'collection-change');
    el.ducks = [duck('a1'), { name: 'sin id' }, duck('b2', { color: '#7dc9bd', bodyColor: undefined }), duck('a1'), null];
    assert.equal(el.count, 2);
    assert.deepEqual(cards(el).map((c) => c.dataset.id), ['a1', 'b2']);
    assert.equal(card(el, 'b2').querySelector('duck-preview').bodyColor, '#7dc9bd', 'acepta el formato antiguo');
    assert.equal($(el, '.empty').hidden, true);
    assert.equal(changes.at(-1).detail.action, 'reset');
    assert.throws(() => { el.ducks = 'muchos'; }, TypeError);
  });

  test('ducks devuelve una copia', () => {
    const el = mount('duck-collection');
    el.ducks = [duck('a1')];
    el.ducks.pop();
    assert.equal(el.count, 1);
  });

  test('add pone el nuevo primero, lo resalta y lanza collection-change', () => {
    const el = mount('duck-collection');
    el.ducks = [duck('a1')];
    const changes = recordEvents(el, 'collection-change');
    const added = el.add(duck('z9', { accessory: 'crown' }));
    assert.equal(added.accessory, 'crown');
    assert.deepEqual(cards(el).map((c) => c.dataset.id), ['z9', 'a1']);
    assert.ok(card(el, 'z9').classList.contains('is-new'));
    assert.deepEqual({ action: changes[0].detail.action, count: changes[0].detail.count }, { action: 'add', count: 2 });
  });

  test('add rechaza patitos inválidos, repetidos o si está lleno', () => {
    const el = mount('duck-collection', { max: '2' });
    assert.throws(() => el.add({ name: 'Sin id' }), TypeError);
    el.add(duck('a1'));
    assert.throws(() => el.add(duck('a1')), /Ya hay un patito/);
    el.add(duck('b2'));
    assert.equal(el.isFull, true);
    assert.throws(() => el.add(duck('c3')), RangeError);
    assert.equal(el.count, 2);
  });

  test('max valida el rango', () => {
    const el = mount('duck-collection');
    assert.throws(() => { el.max = 0; }, RangeError);
    assert.throws(() => { el.max = 2.5; }, RangeError);
    el.setAttribute('max', 'mil');
    assert.equal(el.max, 60);
    el.max = 1000;
    assert.equal(el.getAttribute('max'), '1000');
  });

  test('las tarjetas escapan el nombre', () => {
    const el = mount('duck-collection');
    el.add(duck('x1', { name: 'Pato &amp; "Co"' }));
    assert.equal(card(el, 'x1').querySelector('.name').textContent, 'Pato &amp; "Co"');
  });

  test('borrar pide confirmación; Cancelar y Escape la cierran', () => {
    const el = mount('duck-collection');
    el.ducks = [duck('a1')];
    const requests = recordEvents(el, 'duck-remove-request');
    const c = card(el, 'a1');
    c.querySelector('.delete').click();
    assert.equal(c.querySelector('.confirm').hidden, false);
    assert.equal(el.shadowRoot.activeElement, c.querySelector('.confirm-no'));
    c.querySelector('.confirm-no').click();
    assert.equal(c.querySelector('.confirm').hidden, true);
    assert.equal(el.shadowRoot.activeElement, c.querySelector('.delete'));
    c.querySelector('.delete').click();
    press(c.querySelector('.confirm-yes'), 'Escape');
    assert.equal(c.querySelector('.confirm').hidden, true);
    assert.equal(requests.length, 0);
    assert.equal(el.count, 1);
  });

  test('sin nadie que lo impida, confirmar quita el patito (acción por defecto)', () => {
    const el = mount('duck-collection');
    el.ducks = [duck('a1'), duck('b2')];
    const requests = recordEvents(el, 'duck-remove-request');
    card(el, 'a1').querySelector('.delete').click();
    card(el, 'a1').querySelector('.confirm-yes').click();
    assert.equal(requests[0].detail.id, 'a1');
    assert.ok(requests[0].cancelable);
    assert.equal(el.has('a1'), false);
    assert.equal(el.shadowRoot.activeElement, card(el, 'b2').querySelector('.delete'), 'el foco pasa a la siguiente tarjeta');
  });

  test('con preventDefault el borrado lo controla la aplicación (setPending + remove)', () => {
    const el = mount('duck-collection');
    el.ducks = [duck('a1')];
    el.addEventListener('duck-remove-request', (event) => {
      event.preventDefault();
      el.setPending(event.detail.id, true);
    });
    card(el, 'a1').querySelector('.delete').click();
    card(el, 'a1').querySelector('.confirm-yes').click();
    assert.equal(el.has('a1'), true, 'no se quita hasta que la app lo decide');
    assert.equal(card(el, 'a1').getAttribute('aria-busy'), 'true');
    assert.ok([...card(el, 'a1').querySelectorAll('button')].every((b) => b.disabled));
    el.setPending('a1', false);
    assert.equal(card(el, 'a1').querySelector('.confirm').hidden, true);
    assert.equal(el.remove('a1'), true);
    assert.equal($(el, '.empty').hidden, false);
  });

  test('remove y setPending con id inexistente devuelven false', () => {
    const el = mount('duck-collection');
    assert.equal(el.remove('nope'), false);
    assert.equal(el.setPending('nope', true), false);
    assert.equal(el.get('nope'), null);
  });

  test('selectable muestra «Reutilizar» y lanza duck-select', () => {
    const el = mount('duck-collection');
    el.ducks = [duck('a1', { accessory: 'hat' })];
    assert.equal(card(el, 'a1').querySelector('.select').hidden, true);
    el.selectable = true;
    const selects = recordEvents(el, 'duck-select');
    card(el, 'a1').querySelector('.select').click();
    assert.equal(selects[0].detail.duck.accessory, 'hat');
  });

  test('clear vacía y muestra el estado vacío (personalizable con slot)', () => {
    const el = mount('duck-collection');
    el.innerHTML = '<p slot="empty">Nada por aquí</p>';
    el.ducks = [duck('a1')];
    el.clear();
    assert.equal(el.count, 0);
    assert.equal($(el, '.empty').hidden, false);
    assert.equal($(el, 'slot[name="empty"]').assignedElements()[0].textContent, 'Nada por aquí');
  });
});

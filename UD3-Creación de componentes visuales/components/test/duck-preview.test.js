import { cleanup, mount, press, recordEvents } from './helpers/setup-dom.js';
import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_DESIGN } from '../src/index.js';

afterEach(cleanup);

const frame = (el) => el.shadowRoot.querySelector('.frame');
const svg = (el) => el.shadowRoot.querySelector('svg');

describe('<duck-preview>', () => {
  test('valores iniciales: patito clásico, tamaño md, no interactivo', () => {
    const el = mount('duck-preview');
    assert.deepEqual({ ...el.design }, { ...DEFAULT_DESIGN });
    assert.equal(el.size, 'md');
    assert.equal(el.interactive, false);
    assert.equal(frame(el).getAttribute('role'), 'img');
    assert.match(frame(el).getAttribute('aria-label'), /Amarillo sol/);
    assert.ok(svg(el));
  });

  test('lee el diseño de los atributos HTML iniciales', () => {
    document.body.innerHTML = '<duck-preview body-color="#7dc9bd" beak-color="#e5533d" accessory="crown" expression="wink" name="Reina"></duck-preview>';
    const el = document.querySelector('duck-preview');
    assert.deepEqual({ ...el.design }, { name: 'Reina', bodyColor: '#7dc9bd', beakColor: '#e5533d', accessory: 'crown', expression: 'wink' });
    assert.equal(svg(el).dataset.accessory, 'crown');
    assert.equal(el.getAttribute('accessory'), 'crown', 'no pisa atributos al procesarlos');
    assert.equal(frame(el).getAttribute('aria-label'), 'Patito «Reina» de color Menta, pico tomate, con corona y expresión pillo.');
  });

  test('las propiedades actualizan el dibujo y se reflejan en atributos', () => {
    const el = mount('duck-preview');
    el.bodyColor = '#FF7B68';
    el.accessory = 'glasses';
    el.expression = 'surprised';
    assert.equal(el.getAttribute('body-color'), '#ff7b68');
    assert.equal(el.getAttribute('accessory'), 'glasses');
    assert.equal(svg(el).dataset.expression, 'surprised');
    assert.match(svg(el).outerHTML, /#ff7b68/);
  });

  test('design aplica varios campos y es atómico ante errores', () => {
    const el = mount('duck-preview');
    el.design = { bodyColor: '#8e91d7', accessory: 'bow' };
    assert.equal(el.accessory, 'bow');
    assert.throws(() => { el.design = { bodyColor: '#123456', accessory: 'cape' }; }, RangeError);
    assert.equal(el.bodyColor, '#8e91d7', 'no aplicó el color porque el accesorio era inválido');
    assert.throws(() => { el.design = null; }, TypeError);
  });

  test('design devuelve una copia inmutable', () => {
    const el = mount('duck-preview');
    assert.ok(Object.isFrozen(el.design));
  });

  test('valores inválidos por propiedad lanzan error', () => {
    const el = mount('duck-preview');
    assert.throws(() => { el.bodyColor = 'amarillo'; }, TypeError);
    assert.throws(() => { el.beakColor = '#fff'; }, TypeError);
    assert.throws(() => { el.accessory = 'cape'; }, RangeError);
    assert.throws(() => { el.expression = 'angry'; }, RangeError);
    assert.throws(() => { el.name = 7; }, TypeError);
    assert.throws(() => { el.size = 'xl'; }, RangeError);
    assert.deepEqual({ ...el.design }, { ...DEFAULT_DESIGN });
  });

  test('atributo inválido se ignora y se restaura el último valor válido', () => {
    const el = mount('duck-preview', { accessory: 'hat' });
    el.setAttribute('accessory', 'cape');
    assert.equal(el.accessory, 'hat');
    assert.equal(el.getAttribute('accessory'), 'hat');
  });

  test('quitar un atributo vuelve al valor por defecto', () => {
    const el = mount('duck-preview', { expression: 'grumpy' });
    el.removeAttribute('expression');
    assert.equal(el.expression, 'happy');
  });

  test('interactivo: clic, Intro y Espacio hacen cuac y lanzan duck-quack', () => {
    const el = mount('duck-preview', { interactive: '', name: 'Lucas' });
    const events = recordEvents(el, 'duck-quack');
    assert.equal(frame(el).getAttribute('role'), 'button');
    assert.equal(frame(el).tabIndex, 0);
    frame(el).click();
    press(frame(el), 'Enter');
    press(frame(el), ' ');
    press(frame(el), 'x');
    assert.equal(events.length, 3);
    assert.equal(events[0].detail.design.name, 'Lucas');
    assert.ok(el.shadowRoot.querySelector('.bubble').classList.contains('show'));
  });

  test('no interactivo: el clic no hace nada', () => {
    const el = mount('duck-preview');
    const events = recordEvents(el, 'duck-quack');
    frame(el).click();
    assert.equal(events.length, 0);
    assert.equal(frame(el).hasAttribute('tabindex'), false);
  });

  test('bounce y celebrate devuelven promesas que se resuelven aunque no haya animaciones', async () => {
    const el = mount('duck-preview');
    assert.equal(await el.bounce(), undefined);
    assert.equal(await el.celebrate(), undefined);
  });
});

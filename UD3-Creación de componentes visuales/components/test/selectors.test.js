import { cleanup, mount, press, recordEvents } from './helpers/setup-dom.js';
import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ACCESSORIES, BEAK_COLORS, BODY_COLORS, EXPRESSIONS } from '../src/index.js';

afterEach(cleanup);

const options = (el) => [...el.shadowRoot.querySelectorAll('button.option')];
const checked = (el) => options(el).filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => b.dataset.value);

describe('<duck-color-selector>', () => {
  test('valores iniciales coherentes', () => {
    const el = mount('duck-color-selector');
    assert.equal(el.value, BODY_COLORS[0].value);
    assert.equal(el.label, 'Color');
    assert.equal(el.disabled, false);
    assert.equal(options(el).length, BODY_COLORS.length);
    assert.deepEqual(checked(el), [BODY_COLORS[0].value]);
    assert.equal(el.shadowRoot.querySelector('[role="radiogroup"]').getAttribute('aria-label'), 'Color');
  });

  test('cada muestra tiene nombre accesible y una sola es tabulable', () => {
    const el = mount('duck-color-selector');
    assert.deepEqual(options(el).map((b) => b.getAttribute('aria-label')), BODY_COLORS.map((c) => c.label));
    assert.deepEqual(options(el).map((b) => b.tabIndex), BODY_COLORS.map((_, i) => (i === 0 ? 0 : -1)));
  });

  test('el clic selecciona y lanza color-change con valor anterior y nuevo', () => {
    const el = mount('duck-color-selector');
    const events = recordEvents(el, 'color-change');
    options(el)[2].click();
    assert.equal(el.value, BODY_COLORS[2].value);
    assert.equal(el.getAttribute('value'), BODY_COLORS[2].value);
    assert.equal(events.length, 1);
    assert.deepEqual(events[0].detail, { value: BODY_COLORS[2].value, previousValue: BODY_COLORS[0].value, option: { ...BODY_COLORS[2] } });
    assert.ok(events[0].bubbles && events[0].composed);
  });

  test('pulsar la opción ya seleccionada no lanza evento', () => {
    const el = mount('duck-color-selector');
    const events = recordEvents(el, 'color-change');
    options(el)[0].click();
    assert.equal(events.length, 0);
  });

  test('asignar value por código no lanza evento (como un input nativo)', () => {
    const el = mount('duck-color-selector');
    const events = recordEvents(el, 'color-change');
    el.value = '#7DC9BD';
    assert.equal(el.value, '#7dc9bd');
    assert.equal(events.length, 0);
  });

  test('value inválido por propiedad lanza RangeError y no cambia nada', () => {
    const el = mount('duck-color-selector');
    assert.throws(() => { el.value = '#000000'; }, RangeError);
    assert.throws(() => { el.value = undefined; }, RangeError);
    assert.equal(el.value, BODY_COLORS[0].value);
  });

  test('value inválido por atributo se ignora y se restaura', () => {
    const el = mount('duck-color-selector', { value: '#ff7b68' });
    assert.equal(el.value, '#ff7b68');
    el.setAttribute('value', 'morado');
    assert.equal(el.value, '#ff7b68');
    assert.equal(el.getAttribute('value'), '#ff7b68');
  });

  test('teclado: flechas, Inicio y Fin con vuelta al principio', () => {
    const el = mount('duck-color-selector');
    const events = recordEvents(el, 'color-change');
    const group = el.shadowRoot.querySelector('.group');
    press(options(el)[0], 'ArrowRight');
    assert.equal(el.value, BODY_COLORS[1].value);
    press(group, 'End');
    assert.equal(el.value, BODY_COLORS.at(-1).value);
    press(group, 'ArrowDown');
    assert.equal(el.value, BODY_COLORS[0].value, 'vuelve al primero');
    press(group, 'ArrowLeft');
    assert.equal(el.value, BODY_COLORS.at(-1).value, 'vuelve al último');
    press(group, 'Home');
    assert.equal(el.value, BODY_COLORS[0].value);
    press(group, 'a');
    assert.equal(events.length, 5);
    assert.equal(el.shadowRoot.activeElement, options(el)[0]);
  });

  test('disabled bloquea clic y teclado', () => {
    const el = mount('duck-color-selector');
    const events = recordEvents(el, 'color-change');
    el.disabled = true;
    assert.ok(el.hasAttribute('disabled'));
    assert.ok(options(el).every((b) => b.disabled));
    options(el)[1].click();
    press(el.shadowRoot.querySelector('.group'), 'ArrowRight');
    assert.equal(el.value, BODY_COLORS[0].value);
    assert.equal(events.length, 0);
    el.disabled = false;
    assert.ok(options(el).every((b) => !b.disabled));
  });

  test('reutilizable con otras opciones (colores de pico) y etiqueta propia', () => {
    const el = mount('duck-color-selector', { label: 'Color del pico' });
    el.options = BEAK_COLORS;
    assert.equal(el.value, BEAK_COLORS[0].value, 'el valor anterior no existe: se elige el primero');
    assert.equal(options(el).length, BEAK_COLORS.length);
    assert.equal(el.label, 'Color del pico');
  });

  test('cambiar options conserva el valor si sigue existiendo', () => {
    const el = mount('duck-color-selector', { value: '#7dc9bd' });
    el.options = [{ value: '#123456', label: 'Azul noche' }, { value: '#7DC9BD', label: 'Menta' }];
    assert.equal(el.value, '#7DC9BD');
  });

  test('options inválidas lanzan TypeError', () => {
    const el = mount('duck-color-selector');
    assert.throws(() => { el.options = []; }, TypeError);
    assert.throws(() => { el.options = 'rojo'; }, TypeError);
    assert.throws(() => { el.options = [{ value: 'rojo', label: 'Rojo' }]; }, /#rrggbb/);
    assert.throws(() => { el.options = [{ value: '#ff0000' }]; }, TypeError);
    assert.throws(() => { el.options = [{ value: '#ff0000', label: 'A' }, { value: '#FF0000', label: 'B' }]; }, /repetido/);
    assert.equal(options(el).length, BODY_COLORS.length, 'la lista anterior sigue intacta');
  });

  test('options devuelve una copia que no altera el componente', () => {
    const el = mount('duck-color-selector');
    const copy = el.options;
    copy.length = 0;
    assert.equal(el.options.length, BODY_COLORS.length);
  });

  test('label vacío lanza TypeError', () => {
    const el = mount('duck-color-selector');
    assert.throws(() => { el.label = '  '; }, TypeError);
  });

  test('focus() enfoca la opción seleccionada', () => {
    const el = mount('duck-color-selector', { value: '#8e91d7' });
    el.focus();
    assert.equal(el.shadowRoot.activeElement.dataset.value, '#8e91d7');
  });
});

describe('<duck-accessory-selector> y <duck-expression-selector>', () => {
  test('muestran el catálogo con texto visible', () => {
    const acc = mount('duck-accessory-selector');
    const exp = mount('duck-expression-selector');
    assert.equal(acc.value, 'none');
    assert.equal(exp.value, 'happy');
    assert.deepEqual(options(acc).map((b) => b.textContent.replace('✓', '').trim()), ACCESSORIES.map((a) => `${a.icon}${a.label}`));
    assert.equal(options(exp).length, EXPRESSIONS.length);
  });

  test('cada uno lanza su propio evento', () => {
    const acc = mount('duck-accessory-selector');
    const exp = mount('duck-expression-selector');
    const accEvents = recordEvents(document.body, 'accessory-change', 'expression-change');
    options(acc).find((b) => b.dataset.value === 'crown').click();
    options(exp).find((b) => b.dataset.value === 'sleepy').click();
    assert.deepEqual(accEvents.map((e) => [e.type, e.detail.value]), [['accessory-change', 'crown'], ['expression-change', 'sleepy']]);
  });

  test('escapan el texto de opciones personalizadas', () => {
    const acc = mount('duck-accessory-selector');
    acc.options = [{ value: 'x', label: '<img src=x onerror=alert(1)>', icon: '<b>' }];
    assert.equal(acc.shadowRoot.querySelector('img'), null);
    assert.equal(acc.shadowRoot.querySelector('.option b'), null);
  });

  test('icon que no es texto lanza TypeError', () => {
    const acc = mount('duck-accessory-selector');
    assert.throws(() => { acc.options = [{ value: 'x', label: 'X', icon: 5 }]; }, TypeError);
  });
});

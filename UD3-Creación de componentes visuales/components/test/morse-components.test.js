import { cleanup, mount, press, recordEvents } from './helpers/setup-dom.js';
import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { DUCK_STAGES, FINAL_STAGE, renderDuckSvg } from '../src/index.js';

afterEach(cleanup);

const tiles = (el) => [...el.shadowRoot.querySelectorAll('.tile')];
const typeCode = (el, code) => [...code].forEach((s) => el.input(s));

describe('renderDuckSvg por fases', () => {
  test('cada fase añade su pieza y el patito completo es el de siempre', () => {
    const parts = (stage) => [...renderDuckSvg({}, { stage }).matchAll(/data-part="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(parts(0), ['blob']);
    assert.deepEqual(parts(1), ['body']);
    assert.deepEqual(parts(2), ['legs', 'body']);
    assert.deepEqual(parts(3), ['legs', 'body', 'wing']);
    assert.deepEqual(parts(4), ['legs', 'body', 'wing', 'beak']);
    assert.deepEqual(parts(5), ['legs', 'body', 'wing', 'beak', 'details']);
    assert.equal(renderDuckSvg({ accessory: 'hat' }), renderDuckSvg({ accessory: 'hat' }, { stage: FINAL_STAGE }));
  });

  test('los accesorios solo aparecen al final y una fase inválida dibuja el patito terminado', () => {
    assert.match(renderDuckSvg({ accessory: 'crown' }, { stage: 4 }), /data-accessory="none"/);
    assert.match(renderDuckSvg({ accessory: 'crown' }, { stage: 99 }), /data-accessory="crown"/);
    assert.match(renderDuckSvg({ bodyColor: '#7dc9bd' }, { stage: 0 }), /#7dc9bd/, 'la masa ya tiene el color del cuerpo');
  });
});

describe('<duck-preview stage>', () => {
  test('por defecto está terminado y acepta fases por atributo y propiedad', () => {
    const el = mount('duck-preview');
    assert.equal(el.stage, FINAL_STAGE);
    el.setAttribute('stage', '0');
    assert.equal(el.stage, 0);
    assert.match(el.description, /Masa/);
    el.stage = 3;
    assert.equal(el.getAttribute('stage'), '3');
    assert.equal(el.shadowRoot.querySelector('svg').dataset.stage, '3');
    assert.match(el.description, /fase 4 de 6/);
  });

  test('rechaza fases inválidas y restaura el atributo', () => {
    const el = mount('duck-preview', { stage: '2' });
    assert.throws(() => { el.stage = 6; }, RangeError);
    assert.throws(() => { el.stage = 1.5; }, RangeError);
    el.setAttribute('stage', 'patas');
    assert.equal(el.getAttribute('stage'), '2');
    el.removeAttribute('stage');
    assert.equal(el.stage, FINAL_STAGE);
  });
});

describe('<duck-assembly-line>', () => {
  test('empieza con la masa y marca la siguiente fase', () => {
    const el = mount('duck-assembly-line');
    assert.equal(el.stage, 0);
    assert.equal(el.complete, false);
    const steps = [...el.shadowRoot.querySelectorAll('.step')];
    assert.equal(steps.length, DUCK_STAGES.length);
    assert.deepEqual(steps.map((s) => s.dataset.state), ['done', 'next', 'pending', 'pending', 'pending', 'pending']);
  });

  test('advance() añade piezas una a una hasta terminar', async () => {
    const el = mount('duck-assembly-line');
    const events = recordEvents(el, 'stage-change');
    for (let i = 1; i <= FINAL_STAGE; i++) assert.equal(await el.advance(), i);
    assert.equal(await el.advance(), FINAL_STAGE, 'no pasa del final');
    assert.deepEqual(events.map((e) => e.detail.stage), [1, 2, 3, 4, 5]);
    assert.equal(events[1].detail.info.id, 'legs');
    assert.equal(el.status, 'done');
    assert.equal(el.complete, true);
    assert.equal(el.shadowRoot.querySelector('duck-preview').stage, FINAL_STAGE);
    assert.match(el.shadowRoot.querySelector('.live').textContent, /terminado/);
  });

  test('nextDuck() trae una masa nueva con el diseño indicado', async () => {
    const el = mount('duck-assembly-line');
    el.stage = 4;
    const arrivals = recordEvents(el, 'duck-arrive');
    const promise = el.nextDuck({ bodyColor: '#43c1c9', accessory: 'cap' });
    assert.equal(el.busy, true);
    await promise;
    assert.equal(el.busy, false);
    assert.equal(el.stage, 0);
    assert.equal(el.design.bodyColor, '#43c1c9');
    assert.equal(arrivals.length, 1);
  });

  test('valida stage', () => {
    const el = mount('duck-assembly-line');
    assert.throws(() => { el.stage = -1; }, RangeError);
    el.setAttribute('stage', 'x');
    assert.equal(el.getAttribute('stage'), '0');
  });
});

describe('<morse-keypad>', () => {
  test('muestra la letra objetivo y su código cuando la pista es «always»', () => {
    const el = mount('morse-keypad', { hint: 'always' });
    el.target = 'e';
    assert.equal(el.target, 'E');
    assert.equal(el.dataset.kind, 'letter');
    assert.equal(tiles(el).length, 1);
    assert.equal(tiles(el)[0].querySelector('.char').textContent, 'E');
    assert.equal(tiles(el)[0].querySelector('.code').hidden, false);
    assert.equal(el.shadowRoot.querySelector('.hint-button').hidden, true);
  });

  test('una letra correcta completa el ejercicio', () => {
    const el = mount('morse-keypad');
    el.target = 'A';
    const events = recordEvents(el, 'morse-symbol', 'morse-letter', 'morse-complete');
    assert.equal(el.input('.'), 'partial');
    assert.equal(el.typed, '.');
    assert.equal(el.input('-'), 'complete');
    assert.equal(el.complete, true);
    assert.deepEqual(events.map((e) => e.type), ['morse-symbol', 'morse-symbol', 'morse-letter', 'morse-complete']);
    assert.deepEqual(events.at(-1).detail, { target: 'A', errors: 0, hintsUsed: 0 });
    assert.equal(el.input('.'), 'ignored', 'ya terminado');
    assert.equal(el.shadowRoot.querySelector('.dot').disabled, true);
  });

  test('en palabras pasa sola a la siguiente letra', () => {
    const el = mount('morse-keypad', { target: 'sos' });
    assert.equal(el.dataset.kind, 'word');
    typeCode(el, '...');
    assert.equal(el.index, 1);
    assert.deepEqual(tiles(el).map((t) => t.dataset.state), ['done', 'current', 'todo']);
    typeCode(el, '---');
    assert.equal(el.input('.'), 'partial');
    assert.equal(el.input('.'), 'partial');
    assert.equal(el.input('.'), 'complete');
  });

  test('un fallo reinicia la letra y cuenta el error, pero nunca revela la respuesta solo', () => {
    const el = mount('morse-keypad', { target: 'N' });
    const errors = recordEvents(el, 'morse-error');
    assert.equal(el.input('.'), 'wrong');
    assert.equal(el.typed, '');
    assert.equal(el.errors, 1);
    assert.deepEqual(errors[0].detail, { char: 'N', index: 0, typed: '.', expected: '-.' });
    assert.equal(tiles(el)[0].querySelector('.code').hidden, true);
    for (let i = 0; i < 5; i++) {
      el.input('-');
      el.input('-');
    }
    assert.equal(el.errors, 6);
    assert.equal(tiles(el)[0].querySelector('.code').hidden, true, 'sin pista automática');
    assert.equal(el.hintsUsed, 0);
    const hintButton = el.shadowRoot.querySelector('.hint-button');
    assert.equal(hintButton.hidden, false, 'la pista sigue a mano');
    assert.equal(hintButton.disabled, false, 'la pista se puede pedir tras fallar');
    hintButton.click();
    assert.equal(tiles(el)[0].querySelector('.code').hidden, false, 'la pista pedida se ve');
    assert.equal(el.hintsUsed, 1);
    el.input('.');
    assert.equal(tiles(el)[0].querySelector('.code').hidden, false, 'y sigue visible tras otro fallo');
  });

  test('revealHint() muestra el código una vez y cuenta la pista', () => {
    const el = mount('morse-keypad', { target: 'K' });
    const hints = recordEvents(el, 'morse-hint');
    el.revealHint();
    el.revealHint();
    assert.equal(el.hintsUsed, 1);
    assert.equal(hints.length, 1);
    assert.equal(hints[0].detail.code, '-.-');
    assert.equal(el.shadowRoot.querySelector('.hint-button').disabled, true);
  });

  test('botones, teclado y borrar', () => {
    const el = mount('morse-keypad', { target: 'U' });
    el.shadowRoot.querySelector('.dot').click();
    press(el, '.');
    assert.equal(el.typed, '..');
    press(el, 'Backspace');
    assert.equal(el.typed, '.');
    el.shadowRoot.querySelector('.back').click();
    assert.equal(el.typed, '');
    press(el, 'x');
    assert.equal(el.typed, '');
  });

  test('global-keys escucha la página pero no los campos de texto', () => {
    const el = mount('morse-keypad', { target: 'T', 'global-keys': '' });
    const input = mount('input');
    press(input, '-');
    assert.equal(el.complete, false);
    press(document.body, '-');
    assert.equal(el.complete, true);
    el.target = 'T';
    el.globalKeys = false;
    press(document.body, '-');
    assert.equal(el.complete, false);
  });

  test('disabled bloquea la entrada y target inválido no cambia nada', () => {
    const el = mount('morse-keypad', { target: 'E' });
    el.disabled = true;
    assert.equal(el.input('.'), 'ignored');
    assert.throws(() => el.input('x'), RangeError);
    assert.throws(() => { el.target = '¿?'; }, RangeError);
    el.setAttribute('target', '#');
    assert.equal(el.getAttribute('target'), 'E');
    assert.throws(() => { el.hint = 'nunca'; }, RangeError);
  });
});

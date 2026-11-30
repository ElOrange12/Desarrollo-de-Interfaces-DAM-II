import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESSORIES, BODY_COLORS, DEFAULT_DESIGN, EXPRESSIONS, NAME_MAX_LENGTH,
  accessibleDescription, describeDuck, escapeHtml, findOption, isHexColor,
  normalizeDesign, normalizeDuck, rarityOf, validateDesign, validateName,
} from '../src/core/duck-model.js';

const validDesign = { name: 'Capitán Pico', bodyColor: '#ff7b68', beakColor: '#f17e36', accessory: 'hat', expression: 'wink' };

describe('validateName', () => {
  test('acepta un nombre normal y colapsa espacios', () => {
    assert.deepEqual(validateName('  Sir   Cuac  '), { valid: true, value: 'Sir Cuac', length: 8, error: null });
  });

  test('límite inferior: 1 carácter es válido, vacío o solo espacios no', () => {
    assert.equal(validateName('A').valid, true);
    assert.equal(validateName('').valid, false);
    assert.equal(validateName('    ').error, 'Ponle un nombre a tu patito.');
  });

  test(`límite superior: ${NAME_MAX_LENGTH} caracteres sí, ${NAME_MAX_LENGTH + 1} no`, () => {
    assert.equal(validateName('x'.repeat(NAME_MAX_LENGTH)).valid, true);
    const tooLong = validateName('x'.repeat(NAME_MAX_LENGTH + 1));
    assert.equal(tooLong.valid, false);
    assert.match(tooLong.error, /como máximo 24/);
  });

  test('cuenta emojis y acentos como un carácter', () => {
    assert.equal(validateName('🦆'.repeat(NAME_MAX_LENGTH)).valid, true);
    assert.equal(validateName('ñ'.repeat(NAME_MAX_LENGTH)).length, NAME_MAX_LENGTH);
  });

  test('rechaza tipos no textuales y símbolos peligrosos', () => {
    assert.equal(validateName(null).valid, false);
    assert.equal(validateName(42).error, 'El nombre debe ser un texto.');
    assert.equal(validateName('<script>').valid, false);
  });
});

describe('validateDesign', () => {
  test('acepta un diseño correcto y normaliza colores a minúsculas', () => {
    const result = validateDesign({ ...validDesign, bodyColor: '#FF7B68' });
    assert.equal(result.valid, true);
    assert.equal(result.design.bodyColor, '#ff7b68');
    assert.ok(Object.isFrozen(result.design));
  });

  test('informa de cada campo inválido', () => {
    const result = validateDesign({ name: '', bodyColor: 'red', beakColor: '#12', accessory: 'cape', expression: 'angry' });
    assert.equal(result.valid, false);
    assert.equal(result.design, null);
    assert.deepEqual(Object.keys(result.errors).sort(), ['accessory', 'beakColor', 'bodyColor', 'expression', 'name']);
  });

  test('rechaza entradas que no son objetos', () => {
    for (const input of [null, undefined, 'pato', [], 3]) assert.equal(validateDesign(input).valid, false);
  });
});

describe('normalización y descripciones', () => {
  test('normalizeDesign rellena valores por defecto sin lanzar', () => {
    assert.deepEqual({ ...normalizeDesign({ accessory: 'nope', bodyColor: 'x' }) }, { ...DEFAULT_DESIGN });
    assert.deepEqual({ ...normalizeDesign(null) }, { ...DEFAULT_DESIGN });
  });

  test('normalizeDuck acepta datos antiguos con "color"', () => {
    const duck = normalizeDuck({ id: '6cab548076', name: 'Viejo', color: '#7dc9bd', accessory: 'glasses', createdAt: '2026-11-26T11:35:54+00:00' });
    assert.equal(duck.bodyColor, '#7dc9bd');
    assert.equal(duck.expression, 'happy');
    assert.equal(duck.beakColor, DEFAULT_DESIGN.beakColor);
  });

  test('normalizeDuck descarta patitos sin id o nombre válidos', () => {
    assert.equal(normalizeDuck({ name: 'Sin id' }), null);
    assert.equal(normalizeDuck({ id: 'a b', name: 'Id con espacio' }), null);
    assert.equal(normalizeDuck({ id: 'abc', name: '' }), null);
    assert.equal(normalizeDuck('pato'), null);
  });

  test('normalizeDuck ignora fechas inválidas', () => {
    assert.equal(normalizeDuck({ id: 'abc', name: 'Pato', createdAt: 'ayer' }).createdAt, null);
  });

  test('describeDuck y accessibleDescription usan las etiquetas del catálogo', () => {
    assert.equal(describeDuck(validDesign), 'Chistera · Pillo');
    assert.equal(describeDuck({ accessory: 'none' }), 'Sin accesorio · Feliz');
    assert.equal(accessibleDescription(validDesign), 'Patito «Capitán Pico» de color Coral, pico naranja, con chistera y expresión pillo.');
  });

  test('rarityOf cuenta los rasgos distintos del patito clásico', () => {
    assert.deepEqual(rarityOf(DEFAULT_DESIGN), { level: 0, label: 'Común' });
    assert.deepEqual(rarityOf({ ...DEFAULT_DESIGN, accessory: 'crown' }), { level: 1, label: 'Poco común' });
    assert.equal(rarityOf({ bodyColor: '#8e91d7', beakColor: '#8a5a3b', accessory: 'crown', expression: 'grumpy' }).label, 'Legendario');
  });
});

describe('utilidades', () => {
  test('isHexColor solo acepta #rrggbb', () => {
    assert.equal(isHexColor('#a1B2c3'), true);
    for (const value of ['#abc', 'a1b2c3', '#gggggg', '', null, 123]) assert.equal(isHexColor(value), false);
  });

  test('findOption no distingue mayúsculas en colores y devuelve null si no existe', () => {
    assert.equal(findOption(BODY_COLORS, '#FFB52E').label, 'Amarillo sol');
    assert.equal(findOption(ACCESSORIES, 'cape'), null);
    assert.equal(findOption(EXPRESSIONS, undefined), null);
  });

  test('escapeHtml neutraliza HTML', () => {
    assert.equal(escapeHtml('<b a="1">\'&'), '&lt;b a=&quot;1&quot;&gt;&#39;&amp;');
  });

  test('los catálogos están congelados', () => {
    assert.ok(Object.isFrozen(BODY_COLORS) && Object.isFrozen(BODY_COLORS[0]));
    assert.throws(() => { ACCESSORIES.push({}); }, TypeError);
  });
});

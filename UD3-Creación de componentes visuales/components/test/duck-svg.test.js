import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ACCESSORIES, EXPRESSIONS } from '../src/core/duck-model.js';
import { readableTextColor, relativeLuminance, renderDuckSvg, shadeColor } from '../src/core/duck-svg.js';

describe('renderDuckSvg', () => {
  test('usa los colores del diseño', () => {
    const svg = renderDuckSvg({ bodyColor: '#7dc9bd', beakColor: '#e5533d' });
    assert.match(svg, /^<svg /);
    assert.match(svg, /fill="#7dc9bd"/);
    assert.match(svg, /fill="#e5533d"/);
  });

  test('dibuja cada accesorio y expresión del catálogo', () => {
    for (const { value } of ACCESSORIES) assert.match(renderDuckSvg({ accessory: value }), new RegExp(`data-accessory="${value}"`));
    for (const { value } of EXPRESSIONS) assert.match(renderDuckSvg({ expression: value }), new RegExp(`data-expression="${value}"`));
    assert.notEqual(renderDuckSvg({ accessory: 'hat' }), renderDuckSvg({ accessory: 'none' }));
  });

  test('ante valores inválidos dibuja el patito por defecto (no inyecta nada)', () => {
    const svg = renderDuckSvg({ bodyColor: '"><script>alert(1)</script>', accessory: '<img>', expression: 42 });
    assert.doesNotMatch(svg, /script|<img/);
    assert.equal(svg, renderDuckSvg());
  });
});

describe('utilidades de color', () => {
  test('shadeColor oscurece, aclara y recorta el rango', () => {
    assert.equal(shadeColor('#808080', -1), '#000000');
    assert.equal(shadeColor('#808080', 1), '#ffffff');
    assert.equal(shadeColor('#808080', 0), '#808080');
    assert.equal(shadeColor('#808080', -5), '#000000');
    assert.equal(shadeColor('no-color', 0), '#000000');
  });

  test('relativeLuminance y readableTextColor', () => {
    assert.equal(relativeLuminance('#000000'), 0);
    assert.equal(relativeLuminance('#ffffff'), 1);
    assert.equal(readableTextColor('#ffb52e'), '#3b2a1e');
    assert.equal(readableTextColor('#1b2a4a'), '#ffffff');
  });
});

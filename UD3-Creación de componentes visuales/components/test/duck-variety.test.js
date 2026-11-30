import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESSORIES, ACCESSORY_CLASHES, BEAK_COLORS, BODY_COLORS, PALETTE_PAIRS, VARIETY_ACCESSORIES,
  allLooks, createRandom, generateDuckLook, isCoherentLook, lookForLevel, lookSimilarity, renderDuckSvg, validateDesign,
} from '../src/core/index.js';

/** Genera `count` patitos seguidos, como si fueran niveles consecutivos. */
function sequence(seed, count) {
  const random = createRandom(seed);
  const looks = [];
  for (let i = 0; i < count; i++) looks.push(generateDuckLook({ random, recent: [...looks].reverse() }));
  return looks;
}

describe('core/duck-variety', () => {
  test('las paletas solo usan colores con nombre en el catálogo', () => {
    for (const [body, beaks] of Object.entries(PALETTE_PAIRS)) {
      assert.ok(BODY_COLORS.some((c) => c.value === body), body);
      for (const beak of beaks) assert.ok(BEAK_COLORS.some((c) => c.value === beak), beak);
    }
    for (const accessory of Object.keys(ACCESSORY_CLASHES)) assert.ok(ACCESSORIES.some((a) => a.value === accessory));
  });

  test('todas las combinaciones son coherentes, válidas y dibujables', () => {
    const looks = allLooks();
    assert.ok(looks.length > 500);
    for (const look of looks) {
      assert.ok(isCoherentLook(look));
      assert.ok(validateDesign({ ...look, name: 'Prueba' }).valid);
    }
    assert.ok(!looks.some((l) => l.accessory === 'none'), 'siempre lleva un complemento');
    assert.ok(!looks.some((l) => l.accessory === 'crown' && l.bodyColor === '#ffb52e'), 'respeta los choques');
    assert.match(renderDuckSvg(looks[0]), /<svg/);
  });

  test('isCoherentLook rechaza combinaciones feas o inválidas', () => {
    assert.equal(isCoherentLook({ bodyColor: '#ffb52e', beakColor: '#f7c948', accessory: 'hat', expression: 'happy' }), false);
    assert.equal(isCoherentLook({ bodyColor: '#ffb52e', beakColor: '#f17e36', accessory: 'crown', expression: 'happy' }), false);
    assert.equal(isCoherentLook({ bodyColor: '#ffb52e', beakColor: '#f17e36', accessory: 'none', expression: 'happy' }), false);
    assert.equal(isCoherentLook(null), false);
    assert.equal(isCoherentLook({ bodyColor: '#FFB52E', beakColor: '#F17E36', accessory: 'hat', expression: 'happy' }), true);
  });

  test('lookSimilarity cuenta rasgos compartidos', () => {
    const a = { bodyColor: '#ffb52e', beakColor: '#f17e36', accessory: 'hat', expression: 'happy' };
    assert.equal(lookSimilarity(a, a), 4);
    assert.equal(lookSimilarity(a, { ...a, bodyColor: '#FFB52E', expression: 'wink' }), 3);
    assert.equal(lookSimilarity(a, null), 0);
  });

  test('es determinista con la misma semilla', () => {
    assert.deepEqual(sequence(42, 10), sequence(42, 10));
    assert.notDeepEqual(sequence(42, 10), sequence(43, 10));
  });

  test('niveles cercanos no repiten color, accesorio ni aspecto', () => {
    for (const seed of [1, 2, 3, 99, 2026]) {
      const looks = sequence(seed, 40);
      looks.forEach((look, i) => {
        assert.ok(isCoherentLook(look));
        const previous = looks.slice(Math.max(0, i - 3), i);
        assert.ok(!previous.some((p) => p.bodyColor === look.bodyColor), `color repetido (semilla ${seed}, nivel ${i + 1})`);
        assert.ok(!previous.some((p) => p.accessory === look.accessory), `accesorio repetido (semilla ${seed}, nivel ${i + 1})`);
        if (i > 0) assert.notEqual(looks[i - 1].expression, look.expression);
        const memory = looks.slice(Math.max(0, i - 8), i);
        assert.ok(!memory.some((p) => lookSimilarity(p, look) >= 3), `demasiado parecido (semilla ${seed}, nivel ${i + 1})`);
      });
    }
  });

  test('recorre la variedad: muchos colores y todos los accesorios', () => {
    const looks = sequence(7, 30);
    assert.ok(new Set(looks.map((l) => l.bodyColor)).size >= 8);
    assert.deepEqual(new Set(looks.map((l) => l.accessory)), new Set(VARIETY_ACCESSORIES));
  });

  test('tolera memorias raras sin fallar', () => {
    assert.ok(isCoherentLook(generateDuckLook({ recent: 'nada' })));
    assert.ok(isCoherentLook(generateDuckLook({ recent: [null, {}, { bodyColor: 'rojo' }] })));
  });
});

describe('lookForLevel', () => {
  test('cada nivel tiene siempre el mismo pato', () => {
    assert.deepEqual(lookForLevel(5), lookForLevel(5));
    assert.equal(lookForLevel(12), lookForLevel(12));
  });
  test('los patos de niveles cercanos no se repiten y son coherentes', () => {
    for (let level = 1; level <= 60; level++) {
      const look = lookForLevel(level);
      assert.ok(isCoherentLook(look), `nivel ${level} coherente`);
      for (let prev = Math.max(1, level - 3); prev < level; prev++) {
        assert.notEqual(look.bodyColor, lookForLevel(prev).bodyColor, `color ${prev}→${level}`);
        assert.notEqual(look.accessory, lookForLevel(prev).accessory, `accesorio ${prev}→${level}`);
      }
      for (let prev = Math.max(1, level - 8); prev < level; prev++) {
        assert.ok(lookSimilarity(look, lookForLevel(prev)) < 3, `parecido ${prev}→${level}`);
      }
    }
  });
  test('rechaza niveles inválidos', () => {
    for (const bad of [0, -1, 1.5, '2', null]) assert.throws(() => lookForLevel(bad), RangeError);
  });
});

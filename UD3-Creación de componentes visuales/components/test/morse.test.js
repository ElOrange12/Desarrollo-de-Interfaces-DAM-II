import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  MORSE_CODE, checkSequence, codeOf, fromMorse, normalizeSymbols, normalizeTarget, prettyMorse, toMorse,
  ALPHABET, BASE_LESSON_COUNT, ITEMS_PER_LESSON, LESSON_SECTIONS, WORD_POOL, firstLevelOf, lessonFor, lettersOf,
  DUCK_STAGES, FINAL_STAGE,
} from '../src/core/index.js';

describe('core/morse', () => {
  test('la tabla cubre A-Z, Ñ y 0-9 con códigos únicos', () => {
    const keys = Object.keys(MORSE_CODE);
    assert.equal(keys.length, 37);
    assert.equal(new Set(Object.values(MORSE_CODE)).size, 37);
    assert.equal(MORSE_CODE.S, '...');
    assert.equal(MORSE_CODE.Ñ, '--.--');
  });

  test('toMorse y fromMorse son inversas (sin tildes, con Ñ)', () => {
    assert.equal(toMorse('sos'), '... --- ...');
    assert.equal(toMorse('  Pato   sí '), '.--. .- - --- / ... ..');
    assert.equal(fromMorse(toMorse('baño')), 'BAÑO');
    assert.equal(fromMorse('...  ---  ... / ......'), 'SOS ?');
  });

  test('normalizeTarget quita tildes, conserva la Ñ y rechaza símbolos', () => {
    assert.equal(normalizeTarget(' canción ñu '), 'CANCION ÑU');
    assert.throws(() => normalizeTarget('¡hola!'), RangeError);
    assert.throws(() => normalizeTarget(3), TypeError);
  });

  test('codeOf devuelve null para lo que no existe', () => {
    assert.equal(codeOf('e'), '.');
    assert.equal(codeOf('é'), '.');
    assert.equal(codeOf('?'), null);
    assert.equal(codeOf('ab'), null);
    assert.equal(codeOf(null), null);
  });

  test('normalizeSymbols y prettyMorse convierten entre notaciones', () => {
    assert.equal(normalizeSymbols('·—•–_ x'), '.-.--');
    assert.equal(prettyMorse('.-'), '•—');
  });

  test('checkSequence distingue completo, parcial y erróneo', () => {
    assert.equal(checkSequence('.-', '.-'), 'complete');
    assert.equal(checkSequence('.-', '.'), 'partial');
    assert.equal(checkSequence('.-', ''), 'partial');
    assert.equal(checkSequence('.-', '-'), 'wrong');
    assert.equal(checkSequence('.-', '.--'), 'wrong');
  });
});

describe('core/morse-lessons', () => {
  test('cada ejercicio tiene una respuesta por fase de fabricación', () => {
    assert.equal(ITEMS_PER_LESSON, DUCK_STAGES.length - 1);
    for (let level = 1; level <= BASE_LESSON_COUNT + 5; level++) {
      const lesson = lessonFor(level);
      assert.equal(lesson.items.length, ITEMS_PER_LESSON, `nivel ${level}`);
      assert.equal(new Set(lesson.items).size, ITEMS_PER_LESSON, `sin repetidos en el nivel ${level}`);
      for (const item of lesson.items) assert.doesNotThrow(() => toMorse(item));
    }
  });

  test('primero letras sueltas y después palabras', () => {
    const kinds = Array.from({ length: BASE_LESSON_COUNT }, (_, i) => lessonFor(i + 1).kind);
    const firstWord = kinds.indexOf('words');
    assert.ok(firstWord > 0);
    assert.ok(kinds.slice(0, firstWord).every((k) => k === 'letters'));
    assert.ok(kinds.slice(firstWord).every((k) => k === 'words'));
    assert.ok(lessonFor(1).items.every((item) => item.length === 1));
    assert.equal(lessonFor(1).hint, 'always');
  });

  test('las letras de los niveles de letras cubren todo el alfabeto', () => {
    const letters = new Set();
    for (let level = 1; lessonFor(level).kind === 'letters'; level++) lessonFor(level).items.forEach((l) => letters.add(l));
    for (const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') assert.ok(letters.has(char), char);
  });

  test('la primera sección enseña el abecedario completo en orden', () => {
    const taught = [];
    for (let level = 1; lessonFor(level).section === 'alphabet'; level++) {
      const lesson = lessonFor(level);
      assert.equal(lesson.kind, 'letters');
      assert.equal(lesson.hint, 'always');
      for (const char of lesson.items) if (!taught.includes(char)) taught.push(char);
    }
    assert.deepEqual(taught, ALPHABET);
    assert.equal(ALPHABET.length, 27);
  });

  test('las secciones van en orden: abecedario, letras mezcladas, palabras y práctica libre', () => {
    assert.deepEqual(LESSON_SECTIONS.map((s) => s.id), ['alphabet', 'mixed', 'words', 'practice']);
    assert.equal(firstLevelOf('alphabet'), 1);
    assert.ok(firstLevelOf('alphabet') < firstLevelOf('words'));
    assert.equal(firstLevelOf('practice'), BASE_LESSON_COUNT + 1);
    assert.equal(lessonFor(firstLevelOf('words')).section, 'words');
    assert.equal(lessonFor(firstLevelOf('mixed') - 1).section, 'alphabet');
    assert.equal(lessonFor(firstLevelOf('words') - 1).section, 'mixed');
    assert.equal(lessonFor(BASE_LESSON_COUNT + 1).section, 'practice');
    assert.throws(() => firstLevelOf('nada'), RangeError);
  });

  test('las letras mezcladas varían entre niveles y suben de dificultad', () => {
    const levels = [];
    for (let level = firstLevelOf('mixed'); level < firstLevelOf('words'); level++) levels.push(lessonFor(level));
    assert.ok(levels.length >= 8);
    const symbols = (char) => MORSE_CODE[char].length;
    // Empieza solo con códigos cortos y acaba incluyendo los largos.
    assert.ok(levels[0].items.every((c) => symbols(c) <= 2));
    assert.ok(levels.at(-1).items.some((c) => symbols(c) >= 4));
    // Dos niveles seguidos comparten como mucho dos letras.
    for (let i = 1; i < levels.length; i++) {
      const shared = levels[i].items.filter((c) => levels[i - 1].items.includes(c));
      assert.ok(shared.length <= 2, `${levels[i].title}: ${shared}`);
    }
    // Entre todos repasan el abecedario completo.
    const seen = new Set(levels.flatMap((l) => l.items));
    for (const char of ALPHABET) assert.ok(seen.has(char), char);
  });

  test('las palabras crecen de longitud y no repiten las del nivel anterior', () => {
    const levels = [];
    for (let level = firstLevelOf('words'); level < firstLevelOf('practice'); level++) levels.push(lessonFor(level));
    assert.ok(levels.length >= 7);
    const average = (l) => l.items.reduce((sum, w) => sum + w.length, 0) / l.items.length;
    assert.ok(average(levels[0]) < average(levels.at(-2)));
    for (let i = 1; i < levels.length; i++) {
      assert.equal(levels[i].items.filter((w) => levels[i - 1].items.includes(w)).length, 0, levels[i].title);
    }
  });

  test('la práctica libre alterna letras y palabras', () => {
    const first = lessonFor(BASE_LESSON_COUNT + 1);
    const second = lessonFor(BASE_LESSON_COUNT + 2);
    assert.notEqual(first.kind, second.kind);
    assert.ok(first.items.every((c) => ALPHABET.includes(c)));
  });

  test('los niveles generados son deterministas y salen del banco de palabras', () => {
    const level = BASE_LESSON_COUNT + 3;
    assert.deepEqual(lessonFor(level).items, lessonFor(level).items);
    assert.ok(lessonFor(level).generated);
    const words = lessonFor(level).kind === 'words' ? lessonFor(level) : lessonFor(level + 1);
    assert.ok(words.items.every((w) => WORD_POOL.includes(w)));
    assert.notDeepEqual(lessonFor(level).items, lessonFor(level + 1).items);
  });

  test('rechaza niveles inválidos y lista las letras de la chuleta', () => {
    for (const bad of [0, -1, 1.5, '2', null]) assert.throws(() => lessonFor(bad), RangeError);
    assert.deepEqual(lettersOf({ items: ['SOS', 'OSO'] }), ['S', 'O']);
  });

  test('FINAL_STAGE es la última fase', () => {
    assert.equal(DUCK_STAGES[FINAL_STAGE].id, 'details');
    assert.equal(DUCK_STAGES[0].id, 'blob');
  });
});

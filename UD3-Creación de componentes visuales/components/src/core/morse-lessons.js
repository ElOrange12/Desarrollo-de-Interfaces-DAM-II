/**
 * Plan de aprendizaje: cada nivel es un ejercicio con tantas respuestas como piezas
 * le faltan a la masa para convertirse en patito (forma, patas, alas, pico y detalles).
 * Los niveles se agrupan en secciones con dificultad creciente: primero todo el abecedario en orden
 * (A–Z con Ñ), después letras mezcladas con códigos cada vez más largos, luego palabras
 * y, por último, práctica libre sin final.
 * @module core/morse-lessons
 */
import { FINAL_STAGE } from './duck-svg.js';
import { MORSE_CODE, normalizeTarget } from './morse.js';
import { createRandom, shuffle } from './random.js';

/** Respuestas correctas necesarias para terminar un patito (una por fase tras la masa). */
export const ITEMS_PER_LESSON = FINAL_STAGE;

/**
 * Cuándo se muestra el código de la letra que toca:
 * - always: siempre visible (para aprender las letras nuevas).
 * - on-demand: oculto; se puede pedir con «Pista» y aparece solo tras dos fallos.
 */
export const HINT_MODES = Object.freeze(['always', 'on-demand']);

/** Abecedario español en orden, tal y como se enseña en la primera sección. */
export const ALPHABET = Object.freeze([...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ']);

/** Palabras para los niveles generados (sin tildes: Morse no las distingue). */
export const WORD_POOL = Object.freeze([
  'PATO', 'PICO', 'ALA', 'NIDO', 'AGUA', 'OLA', 'MAR', 'SOL', 'LUNA', 'NUBE', 'RIO', 'LAGO', 'BARCO', 'REMO',
  'CUAC', 'PLUMA', 'HUEVO', 'GOMA', 'BAÑO', 'JABON', 'ESPUMA', 'TOALLA', 'BURBUJA', 'PATITO', 'CHAPOTEO',
  'MORSE', 'RADIO', 'SEÑAL', 'FARO', 'PUERTO', 'ANCLA', 'BOYA', 'VELA', 'ISLA', 'PEZ', 'RANA', 'JUNCO',
  'FABRICA', 'CINTA', 'MOLDE', 'PINTURA', 'TUERCA', 'ENGRANAJE', 'ROBOT', 'TALLER', 'CAJA', 'LAZO',
]);

/**
 * Secciones del selector de niveles, en el orden en que se recorren.
 * `generated` indica que sus niveles se crean al azar (la sección no tiene fin).
 */
export const LESSON_SECTIONS = Object.freeze([
  Object.freeze({ id: 'alphabet', title: 'El abecedario', description: 'Las 27 letras, de la A a la Z, con su código siempre a la vista.', generated: false }),
  Object.freeze({ id: 'mixed', title: 'Letras mezcladas', description: 'Letras de todo el abecedario, desordenadas y cada vez con códigos más largos.', generated: false }),
  Object.freeze({ id: 'words', title: 'Palabras', description: 'Combina las letras aprendidas en palabras cada vez más largas.', generated: false }),
  Object.freeze({ id: 'practice', title: 'Práctica libre', description: 'Niveles al azar sin final: se alternan letras sueltas y palabras.', generated: true }),
]);

const lesson = (section, kind, title, items, hint) => Object.freeze({ section, kind, title, items: Object.freeze(items), hint });

/** Número de símbolos del código Morse de una letra (medida de dificultad). */
const symbolsOf = (char) => MORSE_CODE[char].length;

/** Niveles del abecedario: 5 letras por nivel, en orden. El último completa con un repaso. */
function alphabetLessons() {
  const lessons = [];
  for (let start = 0; start < ALPHABET.length; start += ITEMS_PER_LESSON) {
    const letters = ALPHABET.slice(start, start + ITEMS_PER_LESSON);
    const first = letters[0];
    const last = letters[letters.length - 1];
    // Si sobran huecos, se rellenan con letras ya vistas como repaso.
    const review = ['D', 'O', 'R', 'S', 'K'].filter((char) => !letters.includes(char));
    const title = letters.length < ITEMS_PER_LESSON ? `Letras ${first}–${last} y repaso` : `Letras ${first}–${last}`;
    while (letters.length < ITEMS_PER_LESSON) letters.push(review.shift());
    lessons.push(lesson('alphabet', 'letters', title, letters, 'always'));
  }
  return lessons;
}

/**
 * Elige `count` elementos de `pool` dando prioridad a los menos usados hasta ahora
 * y evitando los del nivel anterior, para que los ejercicios no repitan siempre lo mismo.
 * Es determinista (semilla fija) y actualiza `usage`.
 */
function pickVaried(pool, usage, previous, seed, count = ITEMS_PER_LESSON) {
  const candidates = shuffle(pool, createRandom(seed));
  const score = (item) => (usage.get(item) ?? 0) * 2 + (previous.includes(item) ? 3 : 0);
  // sort es estable: a igual puntuación se mantiene el orden aleatorio.
  const chosen = [...candidates].sort((x, y) => score(x) - score(y)).slice(0, count);
  for (const item of chosen) usage.set(item, (usage.get(item) ?? 0) + 1);
  return chosen;
}

/**
 * Letras mezcladas: tras aprenderlas en orden, se repasan desordenadas.
 * La dificultad sube con la longitud del código: de 1–2 símbolos a 4 o más,
 * después las letras que se confunden entre sí y, por último, todo el abecedario.
 */
function mixedLessons() {
  const short = ALPHABET.filter((c) => symbolsOf(c) <= 2);
  const three = ALPHABET.filter((c) => symbolsOf(c) === 3);
  const long = ALPHABET.filter((c) => symbolsOf(c) >= 4);
  const plan = [
    // mix: cuántas letras se toman de cada grupo de dificultad (suman ITEMS_PER_LESSON).
    { title: 'Códigos de 1 y 2 símbolos', mix: [[short, 5]], hint: 'always' },
    { title: 'Cortas y de 3 símbolos', mix: [[short, 2], [three, 3]], hint: 'on-demand' },
    { title: 'Códigos de 3 símbolos', mix: [[three, 5]], hint: 'on-demand' },
    { title: 'De 3 y 4 símbolos', mix: [[three, 2], [long, 3]], hint: 'on-demand' },
    { title: 'Códigos largos', mix: [[long, 5]], hint: 'on-demand' },
    { title: 'Códigos largos II', mix: [[long, 5]], hint: 'on-demand' },
    { title: 'Letras que se confunden', items: ['F', 'L', 'B', 'V', 'H'], hint: 'on-demand' },
    { title: 'Más letras que se confunden', items: ['Y', 'Q', 'C', 'Z', 'Ñ'], hint: 'on-demand' },
    { title: 'Todo el abecedario', mix: [[short, 1], [three, 2], [long, 2]], hint: 'on-demand' },
    { title: 'Todo el abecedario II', mix: [[short, 1], [three, 2], [long, 2]], hint: 'on-demand' },
  ];
  const usage = new Map();
  let previous = [];
  return plan.map((step, index) => {
    const seed = 4271 + index * 131;
    const items = step.items ?? shuffle(
      step.mix.flatMap(([pool, count], part) => pickVaried(pool, usage, previous, seed + part, count)),
      createRandom(seed * 7),
    );
    previous = items;
    return lesson('mixed', 'letters', step.title, items, step.hint);
  });
}

/** Palabras: las primeras, diseñadas a mano; las demás se eligen del banco por longitud. */
function wordLessons() {
  const fixed = [
    ['Primeras palabras', ['SI', 'NO', 'TE', 'MAR', 'SOL']],
    ['Palabras de pato', ['PATO', 'ALA', 'PICO', 'OLA', 'AGUA']],
    ['Mensajes de la fábrica', ['SOS', 'HOLA', 'NIDO', 'CUAC', 'PLUMA']],
  ];
  const usage = new Map(fixed.flatMap(([, items]) => items.map((word) => [word, 1])));
  let previous = fixed.at(-1)[1];
  const graded = [
    ['Palabras de 4 letras', WORD_POOL.filter((w) => w.length === 4)],
    ['Palabras de 5 letras', WORD_POOL.filter((w) => w.length === 5)],
    ['Palabras largas', WORD_POOL.filter((w) => w.length >= 6)],
    ['Palabras largas II', WORD_POOL.filter((w) => w.length >= 6)],
    ['Repaso de palabras', WORD_POOL],
  ].map(([title, pool], index) => {
    // De más corta a más larga dentro del nivel.
    const items = pickVaried(pool, usage, previous, 9029 + index * 173).sort((x, y) => x.length - y.length);
    previous = items;
    return [title, items];
  });
  return [...fixed, ...graded].map(([title, items]) => lesson('words', 'words', title, items, 'on-demand'));
}

/** Niveles fijos. A partir del último, la práctica libre se genera al azar. */
const BASE_LESSONS = Object.freeze([...alphabetLessons(), ...mixedLessons(), ...wordLessons()]);

/** Número de niveles fijos (sin contar la práctica libre). */
export const BASE_LESSON_COUNT = BASE_LESSONS.length;

/**
 * Devuelve el ejercicio de un nivel (empieza en 1).
 * La práctica libre alterna letras sueltas y palabras y es determinista:
 * el mismo nivel produce siempre el mismo ejercicio.
 * @returns {{level: number, section: string, kind: 'letters'|'words', title: string, items: readonly string[], hint: string, generated: boolean}}
 */
export function lessonFor(level) {
  if (!Number.isInteger(level) || level < 1) throw new RangeError('El nivel debe ser un entero mayor o igual que 1.');
  const base = BASE_LESSONS[level - 1];
  if (base) return Object.freeze({ level, ...base, generated: false });
  const random = createRandom(level * 7919);
  const letters = (level - BASE_LESSON_COUNT) % 2 === 1;
  const items = letters
    ? shuffle(ALPHABET, random).slice(0, ITEMS_PER_LESSON)
    : shuffle(WORD_POOL, random).slice(0, ITEMS_PER_LESSON).sort((a, b) => a.length - b.length);
  return Object.freeze({
    level, section: 'practice', kind: letters ? 'letters' : 'words', title: letters ? 'Letras al azar' : 'Palabras al azar',
    items: Object.freeze(items), hint: 'on-demand', generated: true,
  });
}

/**
 * Primer nivel de cada sección.
 * @returns {number}
 */
export function firstLevelOf(sectionId) {
  const index = BASE_LESSONS.findIndex((item) => item.section === sectionId);
  if (index >= 0) return index + 1;
  if (sectionId === 'practice') return BASE_LESSONS.length + 1;
  throw new RangeError(`Sección desconocida: ${sectionId}.`);
}

/** Letras distintas que aparecen en un ejercicio (para la chuleta). */
export function lettersOf(lessonData) {
  return [...new Set(lessonData.items.flatMap((item) => [...normalizeTarget(item)].filter((c) => c !== ' ')))];
}

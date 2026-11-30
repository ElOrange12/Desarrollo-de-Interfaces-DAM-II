/**
 * Variedad de patitos: genera aspectos aleatorios pero coherentes (colores que combinan
 * y accesorios que se ven bien sobre cada cuerpo) y evita repetir los de niveles cercanos.
 * @module core/duck-variety
 */
import { ACCESSORIES, EXPRESSIONS, normalizeColor } from './duck-model.js';
import { createRandom } from './random.js';

/** Picos que combinan con cada color de cuerpo (buen contraste y armonía). */
export const PALETTE_PAIRS = Object.freeze({
  '#ffb52e': Object.freeze(['#f17e36', '#e5533d', '#8a5a3b']), // Amarillo sol
  '#ff7b68': Object.freeze(['#f7c948', '#8a5a3b']), // Coral
  '#7dc9bd': Object.freeze(['#f17e36', '#e5533d', '#d9487a', '#f7c948']), // Menta
  '#8e91d7': Object.freeze(['#f7c948', '#f17e36', '#d9487a']), // Lavanda
  '#f2aeca': Object.freeze(['#d9487a', '#8a5a3b', '#f7c948']), // Rosa chicle
  '#6fb7ef': Object.freeze(['#f17e36', '#f7c948', '#e5533d']), // Azul piscina
  '#a3d36b': Object.freeze(['#f17e36', '#e5533d', '#d9487a']), // Lima
  '#ffbe98': Object.freeze(['#e5533d', '#8a5a3b', '#d9487a']), // Melocotón
  '#43c1c9': Object.freeze(['#f7c948', '#f17e36', '#d9487a']), // Turquesa
  '#f4f1ea': Object.freeze(['#f17e36', '#e5533d', '#f7c948']), // Blanco nube
});

/** Accesorios que se pierden sobre ciertos cuerpos (mismo tono que el complemento). */
export const ACCESSORY_CLASHES = Object.freeze({
  crown: Object.freeze(['#ffb52e']),
  flower: Object.freeze(['#f2aeca']),
  cap: Object.freeze(['#6fb7ef']),
  scarf: Object.freeze(['#ff7b68']),
  float: Object.freeze(['#ff7b68']),
});

/** Accesorios que puede llevar un patito generado (siempre lleva alguno: le da personalidad). */
export const VARIETY_ACCESSORIES = Object.freeze(ACCESSORIES.map((o) => o.value).filter((v) => v !== 'none'));

/** Cuántos niveles anteriores se tienen en cuenta para no repetir. */
export const VARIETY_MEMORY = 8;

/** Todas las combinaciones coherentes posibles. */
export function allLooks() {
  const looks = [];
  for (const [bodyColor, beaks] of Object.entries(PALETTE_PAIRS)) {
    for (const beakColor of beaks) {
      for (const accessory of VARIETY_ACCESSORIES) {
        if (ACCESSORY_CLASHES[accessory]?.includes(bodyColor)) continue;
        for (const { value: expression } of EXPRESSIONS) looks.push({ bodyColor, beakColor, accessory, expression });
      }
    }
  }
  return looks;
}

/** true si el aspecto pertenece al catálogo de combinaciones coherentes. */
export function isCoherentLook(look) {
  if (!look || typeof look !== 'object') return false;
  const body = normalizeColor(look.bodyColor);
  const beak = normalizeColor(look.beakColor);
  return Boolean(body && PALETTE_PAIRS[body]?.includes(beak)
    && VARIETY_ACCESSORIES.includes(look.accessory)
    && !ACCESSORY_CLASHES[look.accessory]?.includes(body)
    && EXPRESSIONS.some((o) => o.value === look.expression));
}

/** Número de rasgos compartidos entre dos aspectos (0 a 4). */
export function lookSimilarity(a, b) {
  if (!a || !b) return 0;
  return ['bodyColor', 'beakColor', 'accessory', 'expression']
    .filter((key) => String(a[key]).toLowerCase() === String(b[key]).toLowerCase()).length;
}

/**
 * Reglas para no parecerse a los patitos recientes (`recent[0]` es el más reciente),
 * por orden de importancia: si alguna dejara sin opciones, se ignora.
 */
const RULES = [
  // Ningún patito de la memoria comparte 3 o más rasgos con el nuevo.
  (look, recent) => !recent.some((r) => lookSimilarity(r, look) >= 3),
  // Color de cuerpo distinto al de los 3 últimos.
  (look, recent) => !recent.slice(0, 3).some((r) => r.bodyColor === look.bodyColor),
  // Accesorio distinto al de los 3 últimos.
  (look, recent) => !recent.slice(0, 3).some((r) => r.accessory === look.accessory),
  // Expresión distinta a la del anterior.
  (look, recent) => !recent.slice(0, 1).some((r) => r.expression === look.expression),
];

/**
 * Genera el aspecto de un patito nuevo.
 * @param {{random?: () => number, recent?: Array<object>}} [options]
 *   `random`: generador en [0, 1) (inyectable para pruebas); `recent`: aspectos anteriores, el más reciente primero.
 * @returns {{bodyColor: string, beakColor: string, accessory: string, expression: string}}
 */
export function generateDuckLook({ random = Math.random, recent = [] } = {}) {
  const memory = (Array.isArray(recent) ? recent : []).filter(Boolean).slice(0, VARIETY_MEMORY).map((r) => ({
    bodyColor: normalizeColor(r.bodyColor) ?? '', beakColor: normalizeColor(r.beakColor) ?? '', accessory: r.accessory, expression: r.expression,
  }));
  let candidates = allLooks();
  for (const rule of RULES) {
    const filtered = candidates.filter((look) => rule(look, memory));
    if (filtered.length > 0) candidates = filtered;
  }
  const look = candidates[Math.floor(random() * candidates.length) % candidates.length];
  return Object.freeze({ ...look });
}

/** Aspectos ya calculados por nivel (la cadena de niveles es determinista). */
const LEVEL_LOOKS = [];

/**
 * Pato propio de un nivel (empieza en 1): siempre el mismo para ese nivel y distinto
 * de los de los niveles anteriores cercanos (cada nivel tiene en cuenta los 8 anteriores).
 * @param {number} level
 * @returns {{bodyColor: string, beakColor: string, accessory: string, expression: string}}
 */
export function lookForLevel(level) {
  if (!Number.isInteger(level) || level < 1) throw new RangeError('El nivel debe ser un entero mayor o igual que 1.');
  for (let n = LEVEL_LOOKS.length + 1; n <= level; n++) {
    const recent = LEVEL_LOOKS.slice(Math.max(0, n - 1 - VARIETY_MEMORY), n - 1).reverse();
    LEVEL_LOOKS.push(generateDuckLook({ random: createRandom(n * 104729 + 17), recent }));
  }
  return LEVEL_LOOKS[level - 1];
}

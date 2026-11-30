/**
 * Generador pseudoaleatorio con semilla (mulberry32): mismas semillas, mismos resultados.
 * Permite que las pruebas sean deterministas y que un nivel genere siempre el mismo contenido.
 * @module core/random
 */

/** @returns {() => number} función que devuelve números en [0, 1). */
export function createRandom(seed = Date.now()) {
  let state = (Number(seed) >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Elemento al azar de una lista. */
export function pick(list, random = Math.random) {
  return list[Math.floor(random() * list.length) % list.length];
}

/** Copia barajada (Fisher-Yates). */
export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

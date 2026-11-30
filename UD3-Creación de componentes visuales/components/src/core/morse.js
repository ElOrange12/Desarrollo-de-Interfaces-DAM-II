/**
 * Código Morse internacional (con la Ñ del español). Funciones puras, sin DOM.
 * Los códigos se representan con «.» (punto) y «-» (raya).
 * @module core/morse
 */

/** Tabla carácter → código. */
export const MORSE_CODE = Object.freeze({
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..',
  J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', Ñ: '--.--', O: '---', P: '.--.', Q: '--.-',
  R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....',
  6: '-....', 7: '--...', 8: '---..', 9: '----.',
});

export const DOT = '.';
export const DASH = '-';

/** Símbolos tipográficos para mostrar un código (• y —). */
export function prettyMorse(code) {
  return String(code ?? '').replace(/\./g, '•').replace(/-/g, '—');
}

/**
 * Convierte cualquier forma habitual de escribir Morse a «.» y «-»
 * (acepta ·, •, –, —, _ y descarta el resto).
 */
export function normalizeSymbols(text) {
  return String(text ?? '')
    .replace(/[·•∙*]/g, '.')
    .replace(/[–—_−]/g, '-')
    .replace(/[^.-]/g, '');
}

/**
 * Prepara un texto para el ejercicio: mayúsculas, sin tildes (salvo la Ñ) y sin espacios sobrantes.
 * @throws {RangeError} si contiene caracteres que no existen en Morse.
 */
export function normalizeTarget(text) {
  if (typeof text !== 'string') throw new TypeError('El texto del ejercicio debe ser una cadena.');
  const upper = text.trim().toUpperCase()
    .replace(/Ñ/g, '\u0000')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\u0000/g, 'Ñ')
    .replace(/\s+/g, ' ');
  for (const char of upper) {
    if (char !== ' ' && !MORSE_CODE[char]) throw new RangeError(`«${char}» no tiene código Morse.`);
  }
  return upper;
}

/** Código de un carácter o `null` si no existe. */
export function codeOf(char) {
  if (typeof char !== 'string' || [...char].length !== 1) return null;
  try {
    return MORSE_CODE[normalizeTarget(char)] ?? null;
  } catch {
    return null;
  }
}

/** Traduce un texto a Morse: letras separadas por espacios y palabras por « / ». */
export function toMorse(text) {
  return normalizeTarget(text).split(' ').filter(Boolean)
    .map((word) => [...word].map((char) => MORSE_CODE[char]).join(' '))
    .join(' / ');
}

/** Traduce Morse a texto (los códigos desconocidos se muestran como «?»). */
export function fromMorse(morse) {
  const reverse = Object.fromEntries(Object.entries(MORSE_CODE).map(([char, code]) => [code, char]));
  return String(morse ?? '').trim().split(/\s*\/\s*/).filter(Boolean)
    .map((word) => word.split(/\s+/).map((code) => reverse[normalizeSymbols(code)] ?? '?').join(''))
    .join(' ');
}

/**
 * Compara lo que lleva escrito la persona con el código esperado.
 * @returns {'complete'|'partial'|'wrong'}
 */
export function checkSequence(expected, typed) {
  const want = normalizeSymbols(expected);
  const got = normalizeSymbols(typed);
  if (got === want) return 'complete';
  return want.startsWith(got) ? 'partial' : 'wrong';
}

/**
 * Modelo de dominio de la fábrica: catálogo, validación y descripciones.
 * No depende del DOM, así que puede usarse en el navegador, en Node o en pruebas.
 * @module core/duck-model
 */

const freezeAll = (list) => Object.freeze(list.map((item) => Object.freeze({ ...item })));

/** Colores de cuerpo disponibles por defecto. */
export const BODY_COLORS = freezeAll([
  { value: '#ffb52e', label: 'Amarillo sol' },
  { value: '#ff7b68', label: 'Coral' },
  { value: '#7dc9bd', label: 'Menta' },
  { value: '#8e91d7', label: 'Lavanda' },
  { value: '#f2aeca', label: 'Rosa chicle' },
  { value: '#6fb7ef', label: 'Azul piscina' },
  { value: '#a3d36b', label: 'Lima' },
  { value: '#ffbe98', label: 'Melocotón' },
  { value: '#43c1c9', label: 'Turquesa' },
  { value: '#f4f1ea', label: 'Blanco nube' },
]);

/** Colores de pico disponibles por defecto. */
export const BEAK_COLORS = freezeAll([
  { value: '#f17e36', label: 'Naranja' },
  { value: '#e5533d', label: 'Tomate' },
  { value: '#f7c948', label: 'Mostaza' },
  { value: '#8a5a3b', label: 'Chocolate' },
  { value: '#d9487a', label: 'Frambuesa' },
]);

/** Accesorios que la fábrica sabe dibujar. */
export const ACCESSORIES = freezeAll([
  { value: 'none', label: 'Nada', icon: '🙌' },
  { value: 'glasses', label: 'Gafas', icon: '👓' },
  { value: 'hat', label: 'Chistera', icon: '🎩' },
  { value: 'bow', label: 'Lazo', icon: '🎀' },
  { value: 'float', label: 'Flotador', icon: '🛟' },
  { value: 'crown', label: 'Corona', icon: '👑' },
  { value: 'cap', label: 'Gorra', icon: '🧢' },
  { value: 'flower', label: 'Flor', icon: '🌸' },
  { value: 'scarf', label: 'Bufanda', icon: '🧣' },
]);

/** Expresiones que la fábrica sabe dibujar. */
export const EXPRESSIONS = freezeAll([
  { value: 'happy', label: 'Feliz', icon: '😊' },
  { value: 'surprised', label: 'Sorprendido', icon: '😮' },
  { value: 'sleepy', label: 'Dormilón', icon: '😴' },
  { value: 'wink', label: 'Pillo', icon: '😉' },
  { value: 'grumpy', label: 'Gruñón', icon: '😤' },
]);

export const NAME_MIN_LENGTH = 1;
export const NAME_MAX_LENGTH = 24;

/** Diseño inicial coherente: el patito clásico. */
export const DEFAULT_DESIGN = Object.freeze({
  name: '',
  bodyColor: BODY_COLORS[0].value,
  beakColor: BEAK_COLORS[0].value,
  accessory: 'none',
  expression: 'happy',
});

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const FORBIDDEN_NAME_CHARS = /[\u0000-\u001f\u007f<>]/;

/** @returns {boolean} true si `value` es un color hexadecimal #rrggbb. */
export function isHexColor(value) {
  return typeof value === 'string' && HEX_COLOR.test(value);
}

/** Devuelve el color en minúsculas o `null` si no es válido. */
export function normalizeColor(value) {
  return isHexColor(value) ? value.toLowerCase() : null;
}

/** Busca una opción de catálogo por valor (los colores no distinguen mayúsculas). */
export function findOption(options, value) {
  if (typeof value !== 'string') return null;
  const needle = isHexColor(value) ? value.toLowerCase() : value;
  return options.find((option) => option.value.toLowerCase() === needle.toLowerCase()) ?? null;
}

/** Etiqueta legible de una opción, o `fallback` si no existe. */
export function labelOf(options, value, fallback = String(value ?? '')) {
  return findOption(options, value)?.label ?? fallback;
}

/**
 * Valida y normaliza un nombre de patito (recorta y colapsa espacios).
 * @param {unknown} raw
 * @returns {{valid: boolean, value: string, length: number, error: string|null}}
 */
export function validateName(raw) {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', length: 0, error: 'El nombre debe ser un texto.' };
  }
  const value = raw.trim().replace(/\s+/g, ' ');
  const length = [...value].length;
  if (length < NAME_MIN_LENGTH) {
    return { valid: false, value, length, error: 'Ponle un nombre a tu patito.' };
  }
  if (length > NAME_MAX_LENGTH) {
    return {
      valid: false,
      value,
      length,
      error: `El nombre puede tener como máximo ${NAME_MAX_LENGTH} caracteres (ahora tiene ${length}).`,
    };
  }
  if (FORBIDDEN_NAME_CHARS.test(value)) {
    return { valid: false, value, length, error: 'El nombre no puede contener los símbolos < y >.' };
  }
  return { valid: true, value, length, error: null };
}

/**
 * Valida un diseño completo de forma estricta.
 * @param {unknown} input
 * @returns {{valid: boolean, errors: Record<string,string>, design: object|null}}
 */
export function validateDesign(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: { design: 'El diseño no es válido.' }, design: null };
  }
  const errors = {};
  const name = validateName(input.name);
  if (!name.valid) errors.name = name.error;
  const bodyColor = normalizeColor(input.bodyColor);
  if (!bodyColor) errors.bodyColor = 'El color del cuerpo debe tener el formato #rrggbb.';
  const beakColor = normalizeColor(input.beakColor);
  if (!beakColor) errors.beakColor = 'El color del pico debe tener el formato #rrggbb.';
  const accessory = findOption(ACCESSORIES, input.accessory)?.value;
  if (!accessory) errors.accessory = 'Ese accesorio no existe en la fábrica.';
  const expression = findOption(EXPRESSIONS, input.expression)?.value;
  if (!expression) errors.expression = 'Esa expresión no existe en la fábrica.';

  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    errors,
    design: valid ? Object.freeze({ name: name.value, bodyColor, beakColor, accessory, expression }) : null,
  };
}

/**
 * Completa un diseño parcial con valores por defecto, sin lanzar errores.
 * Útil para dibujar: cualquier valor desconocido se sustituye por el predeterminado.
 */
export function normalizeDesign(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  return Object.freeze({
    name: typeof source.name === 'string' ? source.name : DEFAULT_DESIGN.name,
    bodyColor: normalizeColor(source.bodyColor ?? source.color) ?? DEFAULT_DESIGN.bodyColor,
    beakColor: normalizeColor(source.beakColor) ?? DEFAULT_DESIGN.beakColor,
    accessory: findOption(ACCESSORIES, source.accessory)?.value ?? DEFAULT_DESIGN.accessory,
    expression: findOption(EXPRESSIONS, source.expression)?.value ?? DEFAULT_DESIGN.expression,
  });
}

/**
 * Normaliza un patito ya fabricado (por ejemplo, el que devuelve el servidor).
 * Acepta datos antiguos con `color` en lugar de `bodyColor`.
 * @returns {object|null} `null` si le falta id o nombre válido.
 */
export function normalizeDuck(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const name = validateName(raw.name);
  if (!/^[\w-]{1,64}$/.test(id) || !name.valid) return null;
  const design = normalizeDesign(raw);
  const created = typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt)) ? raw.createdAt : null;
  return Object.freeze({ ...design, id, name: name.value, createdAt: created });
}

/** Resumen corto: "Gafas · Feliz". */
export function describeDuck(design) {
  const d = normalizeDesign(design);
  const accessory = d.accessory === 'none' ? 'Sin accesorio' : labelOf(ACCESSORIES, d.accessory);
  return `${accessory} · ${labelOf(EXPRESSIONS, d.expression)}`;
}

/** Descripción completa para lectores de pantalla. */
export function accessibleDescription(design) {
  const d = normalizeDesign(design);
  const who = d.name ? `Patito «${d.name}»` : 'Patito';
  const accessory = d.accessory === 'none' ? 'sin accesorio' : `con ${labelOf(ACCESSORIES, d.accessory).toLowerCase()}`;
  return `${who} de color ${labelOf(BODY_COLORS, d.bodyColor, d.bodyColor)}, pico ${labelOf(BEAK_COLORS, d.beakColor, d.beakColor).toLowerCase()}, ${accessory} y expresión ${labelOf(EXPRESSIONS, d.expression).toLowerCase()}.`;
}

export const RARITY_LEVELS = Object.freeze(['Común', 'Poco común', 'Raro', 'Épico', 'Legendario']);

/**
 * Rareza según cuántos rasgos se alejan del patito clásico (0 a 4).
 * @returns {{level: number, label: string}}
 */
export function rarityOf(design) {
  const d = normalizeDesign(design);
  const level = [
    d.bodyColor !== DEFAULT_DESIGN.bodyColor,
    d.beakColor !== DEFAULT_DESIGN.beakColor,
    d.accessory !== DEFAULT_DESIGN.accessory,
    d.expression !== DEFAULT_DESIGN.expression,
  ].filter(Boolean).length;
  return { level, label: RARITY_LEVELS[level] };
}

/** Escapa texto para insertarlo en HTML. */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

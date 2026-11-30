/**
 * Dibujo vectorial del patito. Función pura: recibe un diseño y devuelve SVG.
 * Cualquier valor desconocido se sustituye por el predeterminado, así que nunca rompe.
 * @module core/duck-svg
 */
import { normalizeColor, normalizeDesign } from './duck-model.js';

/**
 * Aclara (amount > 0) u oscurece (amount < 0) un color hexadecimal.
 * @param {string} hex color #rrggbb
 * @param {number} amount entre -1 y 1
 */
export function shadeColor(hex, amount) {
  const color = normalizeColor(hex) ?? '#000000';
  const ratio = Math.max(-1, Math.min(1, Number(amount) || 0));
  const target = ratio < 0 ? 0 : 255;
  const weight = Math.abs(ratio);
  return `#${[1, 3, 5]
    .map((start) => parseInt(color.slice(start, start + 2), 16))
    .map((channel) => Math.round((target - channel) * weight + channel))
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Luminancia relativa WCAG de un color (0 negro, 1 blanco). */
export function relativeLuminance(hex) {
  const color = normalizeColor(hex) ?? '#000000';
  const [r, g, b] = [1, 3, 5].map((start) => {
    const c = parseInt(color.slice(start, start + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Color de texto (oscuro o blanco) legible sobre `hex`. */
export function readableTextColor(hex) {
  return relativeLuminance(hex) > 0.35 ? '#3b2a1e' : '#ffffff';
}

const INK = '#2f2219';
const BLUSH = '<ellipse cx="93" cy="46" rx="5" ry="3" fill="#ff8fa3" opacity=".55"/>';

const EXPRESSION_ART = {
  happy: `<circle cx="86" cy="35" r="3.8" fill="${INK}"/><circle cx="87.3" cy="33.6" r="1.2" fill="#fff"/>${BLUSH}`,
  surprised: `<circle cx="86" cy="35" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="86.5" cy="35" r="2.6" fill="${INK}"/><path d="M78 24q8-5 16 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
  sleepy: `<path d="M80 36q6 4 12 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><text x="106" y="16" font-size="13" font-weight="800" fill="#6f86b0" font-family="sans-serif">z</text><text x="116" y="6" font-size="9" font-weight="800" fill="#6f86b0" font-family="sans-serif">z</text>`,
  wink: `<path d="M80 37q6-6 12 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${BLUSH}`,
  grumpy: `<circle cx="86" cy="36" r="3.6" fill="${INK}"/><path d="M78 27l15 5" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
};

const LINE = `stroke="#2c2620" stroke-width="3" stroke-linecap="round"`;

/** Mitad trasera del flotador: va detrás del cuerpo para que parezca que lo rodea. */
const FLOAT_BACK = '<g data-part="float-back"><path d="M6 90A60 15 0 0 1 126 90" fill="none" stroke="#ff5a4f" stroke-width="11"/><path d="M6 90A60 15 0 0 1 126 90" fill="none" stroke="#fff" stroke-width="11" stroke-dasharray="16 16"/></g>';

const ACCESSORY_ART = {
  none: '',
  glasses: `<g><path d="M78 33L58 29" ${LINE}/><circle cx="87" cy="35" r="8.5" fill="#aadcff" fill-opacity=".45" ${LINE}/><path d="M95.5 34l6.5-1" ${LINE}/></g>`,
  hat: '<g transform="rotate(-10 76 14)"><rect x="60" y="-16" width="32" height="30" rx="3" fill="#3a3030"/><rect x="60" y="5" width="32" height="6" fill="#e5533d"/><ellipse cx="76" cy="14" rx="26" ry="5.5" fill="#2a2222"/></g>',
  bow: '<g transform="rotate(-15 60 22)" stroke="#c23a64" stroke-width="2" stroke-linejoin="round"><path d="M60 22L46 13l1 18z" fill="#ff5c8a"/><path d="M60 22l14-9-1 18z" fill="#ff5c8a"/><circle cx="60" cy="22" r="4.5" fill="#ff86a8"/></g>',
  float: '<g><path d="M6 90A60 15 0 0 0 126 90" fill="none" stroke="#ff5a4f" stroke-width="11"/><path d="M6 90A60 15 0 0 0 126 90" fill="none" stroke="#fff" stroke-width="11" stroke-dasharray="16 16"/></g>',
  crown: '<g transform="rotate(-6 76 10)"><path d="M60 14l2-18 8 10 7-14 7 14 8-10 2 18z" fill="#ffd23f" stroke="#b8860b" stroke-width="2.5" stroke-linejoin="round"/><circle cx="77" cy="8" r="2.6" fill="#e5533d"/><circle cx="66" cy="10" r="2" fill="#6fb7ef"/><circle cx="88" cy="10" r="2" fill="#7dc9bd"/></g>',
  cap: '<g transform="rotate(-8 82 12)"><path d="M62 19c-1-13 9-22 21-22 12 0 20 9 20 21z" fill="#3d6fd1" stroke="#22468f" stroke-width="2.5" stroke-linejoin="round"/><path d="M101 16c8-1 15 1 20 5-6 3-14 3-20 1z" fill="#22468f"/><path d="M70 6q13-6 26 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="83" cy="-3" r="3" fill="#fff"/></g>',
  flower: '<g transform="translate(66 18) rotate(-12)"><g fill="#ff8fb8" stroke="#d9487a" stroke-width="1.5"><circle cx="0" cy="-8" r="5.5"/><circle cx="7.6" cy="-2.5" r="5.5"/><circle cx="4.7" cy="6.5" r="5.5"/><circle cx="-4.7" cy="6.5" r="5.5"/><circle cx="-7.6" cy="-2.5" r="5.5"/></g><circle r="4.2" fill="#ffd23f" stroke="#d99a00" stroke-width="1.5"/></g>',
  scarf: '<g stroke="#9e2f1c" stroke-width="2" stroke-linejoin="round"><path d="M62 70l-9 21 10 3 7-20z" fill="#e5533d"/><path d="M53 57c15 9 33 10 48 2l2 10c-16 8-35 7-51-2z" fill="#e5533d"/><path d="M66 63l-2 10m14-8-1 10m14-10 1 9M57 79l9 3" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>',
};

/**
 * Fases de fabricación del patito, de la masa sin forma al patito terminado.
 * El índice de cada fase es el valor de `stage` en renderDuckSvg y <duck-preview>.
 */
export const DUCK_STAGES = Object.freeze([
  Object.freeze({ id: 'blob', label: 'Masa', icon: '🫧', part: 'blob' }),
  Object.freeze({ id: 'shape', label: 'Forma', icon: '🔨', part: 'body' }),
  Object.freeze({ id: 'legs', label: 'Patas', icon: '🦶', part: 'legs' }),
  Object.freeze({ id: 'wings', label: 'Alas', icon: '🪶', part: 'wing' }),
  Object.freeze({ id: 'beak', label: 'Pico', icon: '🔶', part: 'beak' }),
  Object.freeze({ id: 'details', label: 'Ojos y detalles', icon: '👀', part: 'details' }),
]);

/** Última fase: el patito terminado. */
export const FINAL_STAGE = DUCK_STAGES.length - 1;

/** Convierte cualquier valor en una fase válida (por defecto, el patito terminado). */
export function normalizeStage(value) {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return Number.isInteger(number) && number >= 0 && number <= FINAL_STAGE ? number : FINAL_STAGE;
}

/** Masa de material recién salida de la tolva: un borrón con brillos y gotas. */
function blobArt(color, outline) {
  return `<g data-part="blob">`
    + `<path d="M22 108c-13-3-15-16-7-25 6-7 2-18 12-25 9-6 17 1 26-5 11-8 25-10 36-2 9 6 8 16 17 22 10 7 9 21-1 27-8 5-17 2-26 7-13 7-30 8-44 3-5-2-9-2-13-2z" fill="${color}" stroke="${outline}" stroke-width="2.5" stroke-linejoin="round"/>`
    + `<path d="M98 96c3 5 3 10 0 12-3-2-3-7 0-12z" fill="${color}" stroke="${outline}" stroke-width="2"/>`
    + '<ellipse cx="50" cy="66" rx="11" ry="6" fill="#fff" fill-opacity=".5" transform="rotate(-18 50 66)"/>'
    + '<circle cx="66" cy="60" r="3" fill="#fff" fill-opacity=".55"/>'
    + '<circle cx="86" cy="80" r="4" fill="#fff" fill-opacity=".25"/>'
    + '</g>';
}

/**
 * Devuelve el SVG del patito como texto.
 * @param {{bodyColor?: string, beakColor?: string, accessory?: string, expression?: string}} design
 * @param {{stage?: number}} [options] fase de fabricación (0 masa … 5 terminado; por defecto, terminado)
 * @returns {string}
 */
export function renderDuckSvg(design = {}, { stage = FINAL_STAGE } = {}) {
  const d = normalizeDesign(design);
  const level = normalizeStage(stage);
  const outline = shadeColor(d.bodyColor, -0.42);
  const beakOutline = shadeColor(d.beakColor, -0.4);
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -24 172 152" aria-hidden="true" focusable="false" data-stage="${level}" data-accessory="${level === FINAL_STAGE ? d.accessory : 'none'}" data-expression="${d.expression}">`
    + '<ellipse cx="72" cy="117" rx="49" ry="7" fill="#50735e" fill-opacity=".18"/>';
  if (level === 0) return `${open}${blobArt(d.bodyColor, outline)}</svg>`;

  const mouth = d.expression === 'surprised'
    ? `<path d="M103 47q12-1 25-6" fill="none" stroke="${beakOutline}" stroke-width="2" stroke-linecap="round"/>`
    : '';
  // Silueta clásica de pato de goma: cabeza redonda, cola en punta hacia arriba y barriga grande.
  const legs = `<g data-part="legs"><g fill="${d.beakColor}" stroke="${beakOutline}" stroke-width="2" stroke-linejoin="round">`
    + '<path d="M52 104c8-2 18 0 24 6 1 4-2 6-6 6H52c-5 0-6-9 0-12z"/>'
    + '<path d="M84 104c8-2 18 0 24 6 1 4-2 6-6 6H84c-5 0-6-9 0-12z"/></g></g>';
  const body = `<g data-part="body"><path d="M14 56C26 72 54 72 64 52A25 25 0 1 1 106 46C103 58 113 62 120 74C132 96 114 112 80 112H44C20 112 8 96 9 78C9 68 11 62 14 56Z" fill="${d.bodyColor}" stroke="${outline}" stroke-width="2.5" stroke-linejoin="round"/>`
    + '<ellipse cx="74" cy="22" rx="9" ry="5" fill="#fff" fill-opacity=".45" transform="rotate(-25 74 22)"/>'
    + '<path d="M24 94c8 9 24 12 40 11" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/></g>';
  const wing = `<g data-part="wing"><path d="M36 74c10 4 20 2 30-2 12-4 24 0 24 12 0 12-14 18-30 14-14-3-22-12-24-24z" fill="${shadeColor(d.bodyColor, -0.08)}" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>`
    + `<path d="M50 86q10 5 22 3" fill="none" stroke="${outline}" stroke-width="1.8" stroke-linecap="round" opacity=".6"/></g>`;
  const beak = `<g data-part="beak"><path d="M101 39c9-4 20-4 29 0 2 5-3 9-10 10-7 1-13 3-19 5-4-4-4-11 0-15z" fill="${d.beakColor}" stroke="${beakOutline}" stroke-width="2" stroke-linejoin="round"/>${level === FINAL_STAGE ? mouth : ''}</g>`;
  const details = `<g data-part="details">${EXPRESSION_ART[d.expression]}${ACCESSORY_ART[d.accessory]}</g>`;

  return open
    + (level >= 5 && d.accessory === 'float' ? FLOAT_BACK : '')
    + (level >= 2 ? legs : '')
    + body
    + (level >= 3 ? wing : '')
    + (level >= 4 ? beak : '')
    + (level >= 5 ? details : '')
    + '</svg>';
}

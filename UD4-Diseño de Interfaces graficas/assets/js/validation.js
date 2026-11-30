/**
 * Valida el formulario antes de generar (sin DOM, se prueba en tests/geometry.html).
 * Cada error dice qué ocurre y cómo corregirlo (heurística 9 de Nielsen). Los campos
 * que la figura elegida no usa NO se validan: no se bloquea a nadie por un dato irrelevante.
 */
import { LIMITS, SHAPES, defaultParams } from './geometry.js';
import { MSG } from './messages.js';

/** Orden de los campos en el formulario (el foco va al primer error). */
export const FIELDS = ['width', 'height', 'thickness', 'hole', 'start', 'end'];

function parse(text, min, max, rangeMessage, field, errors) {
  const value = String(text ?? '').trim();
  if (value === '') { errors[field] = MSG.REQUIRED; return null; }
  if (!/^\d+$/.test(value)) { errors[field] = MSG.WHOLE_NUMBER; return null; }
  const n = Number(value);
  if (!Number.isSafeInteger(n)) { errors[field] = MSG.NUMBER_TOO_BIG; return null; }
  if (n < min || n > max) { errors[field] = rangeMessage; return null; }
  return n;
}

function keepOr(text, fallback, min, max) {
  const value = String(text ?? '').trim();
  if (!/^\d+$/.test(value)) return fallback;
  const n = Number(value);
  return n >= min && n <= max ? n : fallback;
}

/**
 * @param {object} input valores tal como se han escrito: {type, width, height, thickness, filled, solid, hole, start, end}
 * @returns {{valid: boolean, errors: object, warnings: string[], params: object|null, summary: string}}
 */
export function validate(input) {
  const errors = {};
  const warnings = [];
  const d = defaultParams();
  const shape = SHAPES[input.type];
  const { MIN_SIZE, MAX_SIZE, MIN_THICKNESS, MAX_THICKNESS } = LIMITS;

  const width = parse(input.width, MIN_SIZE, MAX_SIZE, MSG.dimensionRange(MIN_SIZE, MAX_SIZE), 'width', errors);
  const height = shape.height
    ? parse(input.height, MIN_SIZE, MAX_SIZE, MSG.dimensionRange(MIN_SIZE, MAX_SIZE), 'height', errors)
    : null;
  const usesThickness = shape.thickness && !(shape.fill && input.filled);
  const thickness = usesThickness
    ? parse(input.thickness, MIN_THICKNESS, MAX_THICKNESS, MSG.thicknessRange(MIN_THICKNESS, MAX_THICKNESS), 'thickness', errors)
    : null;

  let hole = null;
  if (shape.hole) {
    if (width === null) {
      hole = parse(input.hole, 1, MAX_SIZE, MSG.HOLE_NEEDS_DIAMETER, 'hole', errors);
    } else if (width < 3) {
      errors.hole = MSG.RING_TOO_SMALL;
    } else {
      const max = width - 2;
      hole = parse(input.hole, 1, max, MSG.holeRange(max), 'hole', errors);
      if (hole !== null && hole % 2 !== width % 2) {
        errors.hole = MSG.holeParity(width, hole, max);
        hole = null;
      }
    }
  }

  let start = null;
  let end = null;
  if (shape.angles) {
    start = parse(input.start, 0, 360, MSG.ANGLE_RANGE, 'start', errors);
    end = parse(input.end, 0, 360, MSG.ANGLE_RANGE, 'end', errors);
    if (start !== null && end !== null && start % 360 === end % 360 && !(start === 0 && end === 360)) {
      errors.end = MSG.ANGLES_EQUAL;
    }
  }

  // Aviso (no error): un grosor que alcanza el centro produce una figura rellena.
  if (thickness !== null && width !== null) {
    const smallest = shape.height && height !== null ? Math.min(width, height) : width;
    if (thickness * 2 >= smallest) warnings.push(MSG.thicknessFillsShape(thickness));
  }

  const count = Object.keys(errors).length;
  if (count > 0) {
    const base = errors.width || errors.height ? MSG.INVALID_DIMENSION : MSG.REVIEW_FIELDS;
    return { valid: false, errors, warnings, params: null, summary: count === 1 ? base : `${base} (${count} campos marcados)` };
  }

  // Los datos que esta figura no usa se conservan (si son válidos) para recordar lo escrito.
  const params = {
    type: input.type,
    width,
    height: shape.height ? height : width,
    thickness: thickness ?? keepOr(input.thickness, d.thickness, MIN_THICKNESS, MAX_THICKNESS),
    filled: Boolean(input.filled) && shape.fill,
    solid: Boolean(input.solid),
    hole: hole ?? keepOr(input.hole, d.hole, 1, MAX_SIZE),
    start: start ?? keepOr(input.start, d.start, 0, 360),
    end: end ?? keepOr(input.end, d.end, 0, 360),
  };
  return { valid: true, errors, warnings, params, summary: MSG.GENERATED_OK };
}

/** Reglas del nombre de un diseño. Devuelve el mensaje de error o null. */
export function validateName(name) {
  const value = String(name ?? '').trim();
  if (value === '') return MSG.REQUIRED;
  if (value.length > 60) return MSG.NAME_TOO_LONG;
  if (/[\n\r\t]/.test(value)) return MSG.NAME_INVALID_CHARS;
  return null;
}

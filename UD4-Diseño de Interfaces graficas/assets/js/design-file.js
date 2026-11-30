/**
 * Formato de archivo de diseño (.ocg): JSON legible que se exporta y se vuelve a importar.
 * La aplicación no guarda nada por su cuenta: el archivo es la única copia del diseño.
 *
 * Al importar se comprueba TODO (formato, versión, parámetros y cuadrícula) antes de abrirlo,
 * para que un archivo equivocado o dañado no sustituya el diseño en pantalla.
 */
import { SHAPES, effectiveHeight, fromRows, toRows } from './geometry.js';
import { validate, validateName } from './validation.js';
import { MSG } from './messages.js';

export const FORMAT = 'orange-circle-generator';
export const VERSION = 1;
export const EXTENSION = 'ocg';

export class ImportError extends Error {}

/** Diseño → texto del archivo. */
export function serialize(design) {
  return `${JSON.stringify({
    format: FORMAT,
    version: VERSION,
    name: design.name,
    params: design.params,
    manualEdits: design.manualEdits,
    rows: toRows(design.grid),
    exportedAt: new Date().toISOString(),
  }, null, 2)}\n`;
}

/** Texto del archivo → diseño {name, params, grid, manualEdits}. Lanza ImportError con un mensaje claro. */
export function parse(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError(MSG.IMPORT_NOT_DESIGN);
  }
  if (!data || typeof data !== 'object' || data.format !== FORMAT) throw new ImportError(MSG.IMPORT_NOT_DESIGN);
  if (typeof data.version !== 'number' || data.version > VERSION) throw new ImportError(MSG.IMPORT_NEWER);

  const p = data.params && typeof data.params === 'object' ? data.params : {};
  if (!SHAPES[p.type]) throw new ImportError(MSG.importDamaged('la figura no es válida'));
  // Se reutiliza la validación del formulario: mismas reglas para lo que se escribe y lo que se importa.
  const result = validate({
    type: p.type, width: String(p.width), height: String(p.height), thickness: String(p.thickness),
    filled: p.filled === true, solid: p.solid === true, hole: String(p.hole), start: String(p.start), end: String(p.end),
  });
  if (!result.valid) throw new ImportError(MSG.importDamaged('los parámetros de la figura están fuera de rango'));

  let grid;
  try {
    grid = fromRows(data.rows);
  } catch {
    throw new ImportError(MSG.importDamaged('la cuadrícula de bloques no es válida'));
  }
  // Las medidas de la figura y las de la cuadrícula deben coincidir (si no, el archivo se ha editado mal).
  if (grid.width !== result.params.width || grid.height !== effectiveHeight(result.params)) {
    throw new ImportError(MSG.importDamaged('las medidas de la figura no coinciden con la cuadrícula'));
  }

  const name = validateName(data.name) ? 'Diseño importado' : String(data.name).trim();
  const manualEdits = Number.isInteger(data.manualEdits) && data.manualEdits >= 0 ? data.manualEdits : 0;
  return { name, params: result.params, grid, manualEdits };
}

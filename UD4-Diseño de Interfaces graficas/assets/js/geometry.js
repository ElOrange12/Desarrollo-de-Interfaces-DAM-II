/**
 * Lógica geométrica pura (sin DOM): convierte unos parámetros en una cuadrícula de bloques.
 *
 * Cómo se decide si una celda es bloque
 *   Se muestrea el CENTRO de cada celda: la celda (x, y) pertenece a la elipse si su centro
 *   (x + 0,5; y + 0,5) cumple (dx / rx)² + (dy / ry)² ≤ 1. Al tomar el centro del lienzo en
 *   ancho / 2, la figura queda simétrica con medidas pares e impares.
 *
 * Contorno
 *   El contorno de grosor T es la figura rellena menos esa misma figura «erosionada» T veces.
 *   Con erosión en 4 direcciones el contorno se une por las esquinas (aspecto clásico de
 *   Minecraft); con erosión en 8 direcciones no quedan uniones solo en diagonal (contorno macizo).
 *   Para que el coste no dependa del grosor (no hay límite de diámetro), la erosión se calcula
 *   con una transformada de distancia en dos pasadas: una celda pertenece al contorno si está a
 *   T pasos o menos del exterior (distancia «manhattan» con 4 direcciones, «tablero de ajedrez»
 *   con 8). El resultado es idéntico a erosionar T veces, en tiempo lineal.
 *
 * Coordenadas internas desde 0 (fila 0 arriba); la interfaz las muestra desde 1.
 */

/** Sin máximo de diámetro: el único tope es la memoria del navegador (se avisa si se agota). */
export const LIMITS = { MIN_SIZE: 1, MAX_SIZE: Infinity, MIN_THICKNESS: 1, MAX_THICKNESS: 64 };

/** A partir de estas celdas se pide confirmación antes de generar (puede tardar y usar mucha memoria). */
export const LARGE_DESIGN_CELLS = 16_000_000;

/** Figuras y qué parámetros usa cada una (la interfaz solo activa los que tienen sentido). */
export const SHAPES = {
  circle: { name: 'Círculo', description: 'Figura redonda con el mismo ancho y alto.', height: false, thickness: true, fill: true, hole: false, angles: false },
  oval: { name: 'Óvalo', description: 'Elipse con ancho y alto independientes.', height: true, thickness: true, fill: true, hole: false, angles: false },
  semicircle: { name: 'Semicírculo', description: 'Mitad superior de un círculo, útil para cúpulas y arcos de puerta.', height: false, thickness: true, fill: true, hole: false, angles: false },
  arc: { name: 'Arco', description: 'Tramo de circunferencia entre dos ángulos.', height: false, thickness: true, fill: true, hole: false, angles: true },
  ring: { name: 'Anillo', description: 'Círculo con un hueco central de diámetro exacto.', height: false, thickness: false, fill: false, hole: true, angles: false },
};

export const SYMMETRY = {
  none: 'Sin simetría',
  'left-right': 'Izquierda ↔ derecha',
  'top-bottom': 'Arriba ↕ abajo',
  'four-way': 'Cuádruple (los dos ejes)',
};

/** Valores de partida: un círculo de 21 bloques con contorno de 1 bloque. */
export function defaultParams() {
  return { type: 'circle', width: 21, height: 21, thickness: 1, filled: false, solid: false, hole: 11, start: 0, end: 180 };
}

/** Alto real del lienzo según la figura. */
export function effectiveHeight(p) {
  if (p.type === 'oval') return p.height;
  if (p.type === 'semicircle') return Math.floor((p.width + 1) / 2);
  return p.width;
}

/** Descripción breve: «Círculo · 21 bloques». */
export function summary(p) {
  const name = SHAPES[p.type].name;
  switch (p.type) {
    case 'oval': return `${name} · ${p.width} × ${p.height} bloques`;
    case 'ring': return `${name} · ${p.width} bloques (hueco ${p.hole})`;
    case 'arc': return `${name} · ${p.width} bloques (${p.start}° a ${p.end}°)`;
    default: return `${name} · ${p.width} bloques`;
  }
}

// ---- Cuadrícula -------------------------------------------------------------------

export function createGrid(width, height) {
  return { width, height, cells: new Uint8Array(width * height) };
}

export function copyGrid(g) {
  return { width: g.width, height: g.height, cells: g.cells.slice() };
}

/** Fuera de los límites devuelve false: simplifica los algoritmos de vecindad. */
export function getCell(g, x, y) {
  return x >= 0 && y >= 0 && x < g.width && y < g.height && g.cells[y * g.width + x] === 1;
}

export function setCell(g, x, y, value) {
  g.cells[y * g.width + x] = value ? 1 : 0;
}

export function countBlocks(g) {
  let n = 0;
  for (const c of g.cells) n += c;
  return n;
}

export function countRow(g, y) {
  let n = 0;
  for (let x = 0; x < g.width; x++) if (getCell(g, x, y)) n++;
  return n;
}

export function countColumn(g, x) {
  let n = 0;
  for (let y = 0; y < g.height; y++) if (getCell(g, x, y)) n++;
  return n;
}

/** Tramos seguidos de bloques en una fila: el dato que se usa al construir («pon 3, deja hueco, pon 3»). */
export function rowRuns(g, y) {
  const runs = [];
  let run = 0;
  for (let x = 0; x < g.width; x++) {
    if (getCell(g, x, y)) run++;
    else if (run > 0) { runs.push(run); run = 0; }
  }
  if (run > 0) runs.push(run);
  return runs;
}

/** Rectángulo mínimo con bloques {minX, minY, maxX, maxY} o null si está vacía. */
export function occupiedBounds(g) {
  let minX = Infinity; let minY = Infinity; let maxX = -1; let maxY = -1;
  for (let y = 0; y < g.height; y++) {
    for (let x = 0; x < g.width; x++) {
      if (getCell(g, x, y)) {
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
    }
  }
  return maxX < 0 ? null : { minX, minY, maxX, maxY };
}

export function isMirroredLeftRight(g) {
  for (let y = 0; y < g.height; y++) {
    for (let x = 0; x < Math.floor(g.width / 2); x++) {
      if (getCell(g, x, y) !== getCell(g, g.width - 1 - x, y)) return false;
    }
  }
  return true;
}

export function isMirroredTopBottom(g) {
  for (let y = 0; y < Math.floor(g.height / 2); y++) {
    for (let x = 0; x < g.width; x++) {
      if (getCell(g, x, y) !== getCell(g, x, g.height - 1 - y)) return false;
    }
  }
  return true;
}

export function gridsEqual(a, b) {
  if (a.width !== b.width || a.height !== b.height) return false;
  for (let i = 0; i < a.cells.length; i++) if (a.cells[i] !== b.cells[i]) return false;
  return true;
}

/** Filas en texto: «#» bloque, «.» vacío (formato en que se guarda en el servidor). */
export function toRows(g) {
  const rows = [];
  for (let y = 0; y < g.height; y++) {
    let row = '';
    for (let x = 0; x < g.width; x++) row += getCell(g, x, y) ? '#' : '.';
    rows.push(row);
  }
  return rows;
}

export function fromRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('No hay filas');
  const width = rows[0].length;
  const g = createGrid(width, rows.length);
  rows.forEach((row, y) => {
    if (row.length !== width || /[^#.]/.test(row)) throw new Error(`La fila ${y + 1} no es válida`);
    for (let x = 0; x < width; x++) setCell(g, x, y, row[x] === '#');
  });
  return g;
}

/** Celdas que cambian al editar (x, y) con un modo de simetría, sin repeticiones. */
export function symmetryCells(mode, x, y, width, height) {
  const mx = width - 1 - x;
  const my = height - 1 - y;
  const list = [[x, y]];
  if (mode === 'left-right' || mode === 'four-way') list.push([mx, y]);
  if (mode === 'top-bottom' || mode === 'four-way') list.push([x, my]);
  if (mode === 'four-way') list.push([mx, my]);
  const seen = new Set();
  return list.filter(([cx, cy]) => {
    const key = `${cx},${cy}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ---- Generación ---------------------------------------------------------------------

const EPSILON = 1e-9;

/** Elipse rellena que ocupa todo el lienzo w × h. */
export function ellipse(w, h) {
  const g = createGrid(w, h);
  const rx = w / 2;
  const ry = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - rx) / rx;
      const dy = (y + 0.5 - ry) / ry;
      setCell(g, x, y, dx * dx + dy * dy <= 1 + EPSILON);
    }
  }
  return g;
}

/** Quita `times` capas exteriores. Fuera del lienzo se considera vacío. */
export function erode(source, times, eightNeighbours) {
  let current = source;
  for (let i = 0; i < times; i++) {
    const next = createGrid(current.width, current.height);
    for (let y = 0; y < current.height; y++) {
      for (let x = 0; x < current.width; x++) {
        let keep = getCell(current, x, y)
          && getCell(current, x - 1, y) && getCell(current, x + 1, y)
          && getCell(current, x, y - 1) && getCell(current, x, y + 1);
        if (keep && eightNeighbours) {
          keep = getCell(current, x - 1, y - 1) && getCell(current, x + 1, y - 1)
            && getCell(current, x - 1, y + 1) && getCell(current, x + 1, y + 1);
        }
        setCell(next, x, y, keep);
      }
    }
    current = next;
  }
  return current;
}

/**
 * Distancia de cada celda de la figura al exterior (fuera del lienzo cuenta como exterior),
 * acotada en `cap`. Dos pasadas (arriba-izquierda y abajo-derecha) bastan para la distancia
 * con 4 vecinos (manhattan) o con 8 vecinos (ajedrez). Las celdas vacías valen 0.
 */
export function distanceToOutside(grid, cap, eightNeighbours) {
  const { width: w, height: h, cells } = grid;
  const D = cap < 255 ? new Uint8Array(w * h) : new Uint16Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!cells[i]) continue;
      let d = cap;
      const up = y > 0 ? D[i - w] : 0;
      const left = x > 0 ? D[i - 1] : 0;
      if (up + 1 < d) d = up + 1;
      if (left + 1 < d) d = left + 1;
      if (eightNeighbours) {
        const ul = y > 0 && x > 0 ? D[i - w - 1] : 0;
        const ur = y > 0 && x < w - 1 ? D[i - w + 1] : 0;
        if (ul + 1 < d) d = ul + 1;
        if (ur + 1 < d) d = ur + 1;
      }
      D[i] = d;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!cells[i]) continue;
      let d = D[i];
      const down = y < h - 1 ? D[i + w] : 0;
      const right = x < w - 1 ? D[i + 1] : 0;
      if (down + 1 < d) d = down + 1;
      if (right + 1 < d) d = right + 1;
      if (eightNeighbours) {
        const dr = y < h - 1 && x < w - 1 ? D[i + w + 1] : 0;
        const dl = y < h - 1 && x > 0 ? D[i + w - 1] : 0;
        if (dr + 1 < d) d = dr + 1;
        if (dl + 1 < d) d = dl + 1;
      }
      D[i] = d;
    }
  }
  return D;
}

function outline(filled, p) {
  if (p.filled) return filled;
  // Contorno = celdas a «grosor» pasos o menos del exterior (equivale a quitar la figura erosionada).
  const D = distanceToOutside(filled, p.thickness + 1, p.solid);
  const result = createGrid(filled.width, filled.height);
  for (let i = 0; i < D.length; i++) result.cells[i] = D[i] !== 0 && D[i] <= p.thickness ? 1 : 0;
  return result;
}

function crop(source, w, h) {
  const g = createGrid(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) setCell(g, x, y, getCell(source, x, y));
  return g;
}

/**
 * Anillo: círculo exterior menos un círculo interior de diámetro exacto y centrado.
 * El validador exige la misma paridad en los dos diámetros para que el desplazamiento sea entero.
 */
function ring(p) {
  const result = ellipse(p.width, p.width);
  const hole = ellipse(p.hole, p.hole);
  const offset = (p.width - p.hole) / 2;
  for (let y = 0; y < hole.height; y++) {
    for (let x = 0; x < hole.width; x++) {
      if (getCell(hole, x, y)) setCell(result, x + offset, y + offset, false);
    }
  }
  return result;
}

/** ¿Está el ángulo entre el inicial y el final, recorridos en sentido antihorario? */
export function angleInRange(angle, start, end) {
  if (start === 0 && end === 360) return true;
  const s = start % 360;
  const e = end % 360;
  if (s <= e) return angle >= s - EPSILON && angle <= e + EPSILON;
  return angle >= s - EPSILON || angle <= e + EPSILON; // el tramo cruza los 0°
}

/** Arco: celdas del círculo cuyo ángulo (0° = este, 90° = arriba) está en el tramo. Relleno = sector. */
function arc(p) {
  const w = p.width;
  const circle = outline(ellipse(w, w), p);
  const result = createGrid(w, w);
  const c = w / 2;
  for (let y = 0; y < w; y++) {
    for (let x = 0; x < w; x++) {
      if (!getCell(circle, x, y)) continue;
      const dx = x + 0.5 - c;
      const dy = c - (y + 0.5); // la fila 0 está arriba: se invierte el eje Y
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle < 0) angle += 360;
      setCell(result, x, y, angleInRange(angle, p.start, p.end));
    }
  }
  return result;
}

/** Genera la cuadrícula de una figura a partir de parámetros ya validados. */
export function generate(p) {
  switch (p.type) {
    case 'circle': return outline(ellipse(p.width, p.width), p);
    case 'oval': return outline(ellipse(p.width, p.height), p);
    // Se recorta la mitad superior ANTES del contorno, así la base recta queda cerrada.
    case 'semicircle': return outline(crop(ellipse(p.width, p.width), p.width, effectiveHeight(p)), p);
    case 'arc': return arc(p);
    case 'ring': return ring(p);
    default: throw new Error(`Figura desconocida: ${p.type}`);
  }
}

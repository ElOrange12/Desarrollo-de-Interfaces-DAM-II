/**
 * Exportación a TXT, CSV y PNG, y hoja de impresión.
 * El PNG y la impresión usan SIEMPRE una paleta clara (fondo blanco): se van a imprimir
 * o compartir, y no dependen del tema ni del zoom de la pantalla.
 */
import { countBlocks, countColumn, countRow, getCell, summary, toRows } from './geometry.js';
import { describeShulkers, describeStacks } from './materials.js';

/** Paleta de papel: bloque #cf6b12 (3,6:1 sobre blanco) con relieve oscuro (7:1). */
export const PAPER = {
  empty: '#ffffff', block: '#cf6b12', blockLight: '#f5a85c', blockDark: '#7a3e08',
  grid: '#c8ccd3', gridMajor: '#7d8491', text: '#2b2f37',
};

/** Cada cuántas celdas se rotula un número para que las etiquetas no se solapen. */
export function labelStep(cell) {
  // Serie 1, 2, 5, 10, 20, 50, 100…: sirve para cualquier tamaño de diseño.
  for (let base = 1; ; base *= 10) {
    for (const m of [1, 2, 5]) if (m * base * cell >= 22) return m * base;
  }
}

/** Lado máximo de imagen que admiten los navegadores en un canvas, con margen. */
export const MAX_IMAGE_SIDE = 8192;

export class ImageTooBigError extends Error {}

export function toText(design) {
  const g = design.grid;
  const lines = [
    'Orange Circle Generator',
    `Diseño: ${design.name}`,
    `Figura: ${summary(design.params)}`,
    `Tamaño del lienzo: ${g.width} × ${g.height} bloques · Total de bloques: ${countBlocks(g)}`,
    `Material: ${describeStacks(countBlocks(g))} · ${describeShulkers(countBlocks(g))} (1 stack = 64 bloques; 1 shulker = 27 stacks)`,
    'Leyenda: # = bloque, . = vacío. Filas de arriba abajo, columnas de izquierda a derecha.',
    'La última columna indica cuántos bloques hay en cada fila.',
    '',
  ];
  // Números de columna en vertical: una línea por cifra (centenas, decenas, unidades…).
  const indent = ' '.repeat(Math.max(4, String(g.height).length) + 2);
  const digits = String(g.width).length;
  for (let pos = digits - 1; pos >= 0; pos--) {
    let line = indent;
    for (let x = 1; x <= g.width; x++) {
      const text = String(x);
      line += text.length > pos ? text[text.length - 1 - pos] : ' ';
    }
    lines.push(line);
  }
  const pad = Math.max(4, String(g.height).length);
  toRows(g).forEach((row, y) => lines.push(`${String(y + 1).padStart(pad)}  ${row}  ${countRow(g, y)}`));
  return `${lines.join('\n')}\n`;
}

/** CSV con punto y coma: lo abre bien una hoja de cálculo configurada en español. */
export function toCsv(design) {
  const g = design.grid;
  const header = ['Fila'];
  for (let x = 1; x <= g.width; x++) header.push(x);
  header.push('Bloques en fila');
  const lines = [header.join(';')];
  for (let y = 0; y < g.height; y++) {
    const row = [y + 1];
    for (let x = 0; x < g.width; x++) row.push(getCell(g, x, y) ? 1 : 0);
    row.push(countRow(g, y));
    lines.push(row.join(';'));
  }
  const totals = ['Bloques en columna'];
  for (let x = 0; x < g.width; x++) totals.push(countColumn(g, x));
  totals.push(countBlocks(g));
  lines.push(totals.join(';'));
  return `${lines.join('\n')}\n`;
}

/** Lado de cada bloque en la imagen: 24 px en diseños pequeños, menos en los grandes (mínimo 1 px). */
export function cellSizeFor(g) {
  return Math.max(1, Math.min(24, Math.floor(8192 / Math.max(g.width, g.height))));
}

/** Dibuja el diseño con colores de papel en un canvas nuevo. */
export function renderPaper(design, withCoordinates = true, cell = cellSizeFor(design.grid)) {
  const g = design.grid;
  if (Math.max(g.width, g.height) * cell > MAX_IMAGE_SIDE) throw new ImageTooBigError('Imagen demasiado grande');
  const ruler = withCoordinates ? 32 : 0;
  const margin = 8;
  const canvas = document.createElement('canvas');
  canvas.width = ruler + g.width * cell + margin * 2;
  canvas.height = ruler + g.height * cell + margin * 2;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PAPER.empty;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ox = margin + ruler;
  const oy = margin + ruler;

  if (cell < 4) {
    // Diseños grandes: un píxel por punto de color, sin relieve ni líneas finas (no se verían).
    const img = ctx.createImageData(g.width * cell, g.height * cell);
    const [r, gg, b] = [0xcf, 0x6b, 0x12];
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        if (!getCell(g, x, y)) continue;
        for (let dy = 0; dy < cell; dy++) {
          for (let dx = 0; dx < cell; dx++) {
            const i = ((y * cell + dy) * img.width + x * cell + dx) * 4;
            img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
          }
        }
      }
    }
    // Las celdas vacías quedan transparentes: se ve el blanco del fondo.
    const layer = document.createElement('canvas');
    layer.width = img.width; layer.height = img.height;
    layer.getContext('2d').putImageData(img, 0, 0);
    ctx.drawImage(layer, ox, oy);
    ctx.strokeStyle = PAPER.gridMajor;
    ctx.strokeRect(ox + 0.5, oy + 0.5, g.width * cell, g.height * cell);
  }
  const bevel = cell >= 8 ? Math.max(1, Math.floor(cell / 8)) : 0;
  for (let y = 0; y < g.height && cell >= 4; y++) {
    for (let x = 0; x < g.width; x++) {
      if (!getCell(g, x, y)) continue;
      const px = ox + x * cell;
      const py = oy + y * cell;
      ctx.fillStyle = PAPER.block;
      ctx.fillRect(px, py, cell, cell);
      if (bevel) {
        ctx.fillStyle = PAPER.blockLight;
        ctx.fillRect(px, py, cell, bevel);
        ctx.fillRect(px, py, bevel, cell);
        ctx.fillStyle = PAPER.blockDark;
        ctx.fillRect(px, py + cell - bevel, cell, bevel);
        ctx.fillRect(px + cell - bevel, py, bevel, cell);
      }
    }
  }
  // Cuadrícula; cada 5 bloques una línea más marcada para contar rápido (solo si se distingue).
  for (let x = 0; x <= g.width && cell >= 4; x++) {
    const major = x % 5 === 0 || x === g.width;
    ctx.strokeStyle = major ? PAPER.gridMajor : PAPER.grid;
    ctx.lineWidth = major ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(ox + x * cell + 0.5, oy);
    ctx.lineTo(ox + x * cell + 0.5, oy + g.height * cell);
    ctx.stroke();
  }
  for (let y = 0; y <= g.height && cell >= 4; y++) {
    const major = y % 5 === 0 || y === g.height;
    ctx.strokeStyle = major ? PAPER.gridMajor : PAPER.grid;
    ctx.lineWidth = major ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(ox, oy + y * cell + 0.5);
    ctx.lineTo(ox + g.width * cell, oy + y * cell + 0.5);
    ctx.stroke();
  }
  if (withCoordinates) {
    ctx.fillStyle = PAPER.text;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const step = labelStep(cell);
    for (let x = 0; x < g.width; x++) {
      if (x === 0 || (x + 1) % step === 0) ctx.fillText(String(x + 1), ox + x * cell + cell / 2, margin + ruler / 2);
    }
    for (let y = 0; y < g.height; y++) {
      if (y === 0 || (y + 1) % step === 0) ctx.fillText(String(y + 1), margin + ruler / 2, oy + y * cell + cell / 2);
    }
  }
  return canvas;
}

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('El navegador no ha podido crear la imagen'))), 'image/png');
  });
}

/** Descarga un Blob con el nombre indicado. */
export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Nombre de archivo seguro a partir del nombre del diseño. */
export function fileNameFor(name, extension) {
  const base = String(name || '').trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_') || 'diseno';
  return `${base}.${extension}`;
}

/** Hoja de impresión (vista previa y @media print): título, datos, cuadrícula y leyenda. */
export function buildSheet(design) {
  const g = design.grid;
  const sheet = document.createElement('article');
  sheet.className = 'sheet';
  const title = document.createElement('h2');
  title.textContent = design.name;
  const data = document.createElement('p');
  data.textContent = `${summary(design.params)} · Lienzo: ${g.width} × ${g.height} bloques · Total de bloques: ${countBlocks(g)}`;
  let img;
  try {
    img = document.createElement('img');
    img.src = renderPaper(design, true, Math.max(1, Math.min(24, Math.floor(1400 / Math.max(g.width, g.height))))).toDataURL('image/png');
    img.alt = `Plano de ${design.name}: ${countBlocks(g)} bloques en una cuadrícula de ${g.width} por ${g.height}.`;
  } catch {
    img = document.createElement('p');
    img.textContent = 'El diseño es demasiado grande para dibujarlo en una hoja. Expórtalo como TXT o CSV para consultarlo por filas.';
  }
  const material = document.createElement('p');
  material.textContent = `Material: ${describeStacks(countBlocks(g))} · ${describeShulkers(countBlocks(g))} (1 stack = 64 bloques; 1 shulker = 27 stacks).`;
  const legend = document.createElement('p');
  legend.textContent = 'Leyenda: celda naranja con relieve = bloque · celda blanca = vacía · líneas gruesas cada 5 bloques.';
  const footer = document.createElement('p');
  footer.textContent = `Impreso el ${new Date().toLocaleDateString('es-ES')} con Orange Circle Generator.`;
  sheet.append(title, data, material, img, legend, footer);
  return sheet;
}

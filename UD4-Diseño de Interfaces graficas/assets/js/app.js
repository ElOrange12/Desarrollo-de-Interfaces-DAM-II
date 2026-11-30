/**
 * Orange Circle Generator — controlador de la página.
 *
 * Coordina las tres zonas (configuración, visor e información), los menús, la barra de
 * herramientas, los atajos y la barra de estado. Toda acción es un «comando» con un único
 * manejador en COMMANDS: el menú, la barra, el menú contextual y el teclado llaman al mismo,
 * así el comportamiento es idéntico se lance desde donde se lance.
 */
import {
  LARGE_DESIGN_CELLS, LIMITS, SHAPES, SYMMETRY, effectiveHeight, countBlocks, countColumn, countRow, copyGrid, defaultParams,
  fromRows, generate, getCell, gridsEqual, isMirroredLeftRight, isMirroredTopBottom, occupiedBounds,
  rowRuns, setCell, summary, symmetryCells,
} from './geometry.js';
import { FIELDS, validate } from './validation.js';
import { MSG } from './messages.js';
import { UndoHistory } from './undo.js';
import { GridView } from './grid-view.js';
import { MenuSystem, setMenuItemDisabled } from './menu.js';
import { describeShulkers, describeStacks } from './materials.js';
import { EXTENSION, ImportError, parse, serialize } from './design-file.js';
import { askName, confirmDialog, errorDialog, openDialog } from './dialogs.js';
import { ImageTooBigError, buildSheet, canvasToBlob, download, fileNameFor, renderPaper, toCsv, toText } from './exporters.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const fmt = new Intl.NumberFormat('es-ES');
const UNTITLED = 'Sin título';

// ---- Estado ------------------------------------------------------------------------

/** Diseño actual. Se trata como inmutable: cada cambio crea un objeto nuevo. */
let design = null;
/**
 * Contenido tras la última exportación, importación o «Nuevo». La aplicación no guarda nada:
 * si el diseño difiere de esto, tiene «cambios sin exportar» y se avisa antes de perderlos.
 */
let baseline = null;
/** Historial de esta sesión (solo en memoria; desaparece al cerrar la página). */
const sessionHistory = [];
// Deshacer guarda hasta 100 pasos, pero sin pasar de ~64 millones de celdas en total:
// con diseños enormes se conservan menos pasos (siempre al menos el último).
const undo = new UndoHistory(100, { sizeOf: (d) => d.grid.cells.length, budget: 64_000_000 });
const view = new GridView($('#viewer'), $('#viewer-canvas'), $('#viewer-spacer'));
const form = $('#config-form');
const prefs = loadPrefs();

function loadPrefs() {
  try {
    return { showCoordinates: true, showAxes: false, showGridLines: true, ...JSON.parse(localStorage.getItem('ocg-prefs') || '{}') };
  } catch {
    return { showCoordinates: true, showAxes: false, showGridLines: true };
  }
}

function savePrefs() {
  try { localStorage.setItem('ocg-prefs', JSON.stringify(prefs)); } catch { /* sin almacenamiento: no pasa nada */ }
}

function sameContent(a, b) {
  return Boolean(a && b) && a.name === b.name && JSON.stringify(a.params) === JSON.stringify(b.params) && gridsEqual(a.grid, b.grid);
}

const isDirty = () => !sameContent(design, baseline);

function setDesign(next, { fit = false } = {}) {
  design = next;
  view.setGrid(design.grid, { fit });
  renderInfo();
  renderSelection(view.selected);
  updateTitle();
  updateCommandStates();
}

function updateTitle() {
  const dirty = isDirty();
  document.title = `${dirty ? '• ' : ''}${design.name}${dirty ? ' (sin exportar)' : ''} — Orange Circle Generator`;
}

// ---- Barra de estado y actividad -------------------------------------------------------

const STATUS_ICON = { success: 'i-success', info: 'i-info', warning: 'i-warning', error: 'i-error' };
const STATUS_PREFIX = { success: 'Correcto', info: 'Información', warning: 'Aviso', error: 'Error' };

/** Mensaje en la barra de estado: icono + color + texto, y un prefijo para lectores de pantalla. */
function showStatus(type, text) {
  $('#statusbar').dataset.type = type;
  $('#status-icon-use').setAttribute('href', `#${STATUS_ICON[type]}`);
  const prefix = document.createElement('span');
  prefix.className = 'visually-hidden';
  prefix.textContent = `${STATUS_PREFIX[type]}: `;
  $('#status').replaceChildren(prefix, document.createTextNode(text));
}

function addActivity(text) {
  const li = document.createElement('li');
  const time = document.createElement('time');
  const now = new Date();
  time.dateTime = now.toISOString();
  time.textContent = now.toLocaleTimeString('es-ES');
  li.append(time, document.createTextNode(text));
  $('#activity').prepend(li);
  while ($('#activity').children.length > 50) $('#activity').lastElementChild.remove();
  $('#activity-empty').hidden = true;
}

/** Anota una acción en el historial de la sesión (Herramientas › Historial de actividad). */
function recordHistory(action, detail) {
  sessionHistory.unshift({ when: new Date(), action, detail });
}

// ---- Zona de información ------------------------------------------------------------------

const plural = (n, one, many) => `${fmt.format(n)} ${n === 1 ? one : many}`;

function renderInfo() {
  const g = design.grid;
  const p = design.params;
  $('#info-name').textContent = design.name;
  // «Exportado» solo si el contenido coincide con el último archivo exportado o importado.
  const inFile = Boolean(design.file) && !isDirty();
  const badge = $('#info-state');
  badge.dataset.state = inFile ? 'saved' : 'dirty';
  badge.querySelector('use').setAttribute('href', inFile ? '#i-success' : '#i-warning');
  badge.querySelector('span').textContent = inFile ? `Exportado en ${design.file}` : design.file ? 'Cambios sin exportar' : 'Sin exportar';
  const total = countBlocks(g);
  $('#info-total').textContent = fmt.format(total);
  $('#info-stacks').textContent = describeStacks(total);
  $('#info-shulkers').textContent = describeShulkers(total);
  $('#info-shape').textContent = summary(p);
  $('#info-canvas').textContent = `${g.width} × ${g.height} bloques`;
  const b = occupiedBounds(g);
  $('#info-occupied').textContent = b ? `${b.maxX - b.minX + 1} × ${b.maxY - b.minY + 1} bloques` : 'Vacío (no hay bloques)';
  if (p.type === 'ring') {
    const t = (p.width - p.hole) / 2;
    $('#info-outline').textContent = `${plural(t, 'bloque', 'bloques')} de grosor (por el hueco de ${p.hole})`;
  } else {
    $('#info-outline').textContent = p.filled ? 'Figura rellena'
      : `${plural(p.thickness, 'bloque', 'bloques')} de grosor, ${p.solid ? 'macizo' : 'unido por esquinas'}`;
  }
  $('#info-symmetry').textContent = `Izquierda-derecha: ${isMirroredLeftRight(g) ? 'sí' : 'no'}\nArriba-abajo: ${isMirroredTopBottom(g) ? 'sí' : 'no'}`;
  $('#info-edits').textContent = design.manualEdits === 0 ? 'Ninguno (tal como se generó)'
    : plural(design.manualEdits, 'cambio manual', 'cambios manuales');
}

/** Número con signo y coma decimal: «+3», «−2,5», «0». */
function signed(value) {
  if (value === 0) return '0';
  const abs = Math.abs(value).toLocaleString('es-ES', { maximumFractionDigits: 1 });
  return `${value > 0 ? '+' : '−'}${abs}`;
}

function renderSelection(cell) {
  const has = Boolean(cell);
  $('#selection-hint').hidden = has;
  $('#selection-list').hidden = !has;
  if (!has) {
    $('#viewer-summary').textContent = '';
    return;
  }
  const g = design.grid;
  const block = getCell(g, cell.x, cell.y);
  const rowCount = countRow(g, cell.y);
  const colCount = countColumn(g, cell.x);
  $('#sel-position').textContent = `Columna ${cell.x + 1}, fila ${cell.y + 1}`;
  $('#sel-content').textContent = block ? 'Bloque' : 'Vacía';
  // En Minecraft X crece hacia el este y Z hacia el sur (abajo en el plano).
  $('#sel-relative').textContent = `X ${signed(cell.x - (g.width - 1) / 2)} · Z ${signed(cell.y - (g.height - 1) / 2)}`;
  $('#sel-row').textContent = rowCount === 0 ? 'Fila vacía'
    : `${plural(rowCount, 'bloque', 'bloques')} (tramos: ${rowRuns(g, cell.y).join(' · ')})`;
  $('#sel-column').textContent = plural(colCount, 'bloque', 'bloques');
  $('#viewer-summary').textContent = `Columna ${cell.x + 1}, fila ${cell.y + 1}: ${block ? 'bloque' : 'vacía'}. En su fila, ${plural(rowCount, 'bloque', 'bloques')}.`;
}

// ---- Formulario ---------------------------------------------------------------------------

const fieldInput = (name) => form.elements[name];

/** Se lee cada campo directamente (FormData omitiría los desactivados y se perdería lo escrito en ellos). */
function readForm() {
  const value = (name) => fieldInput(name).value;
  return {
    type: form.elements.type.value,
    width: value('width'), height: value('height'), thickness: value('thickness'),
    filled: fieldInput('filled').checked, solid: fieldInput('solid').checked,
    hole: value('hole'), start: value('start'), end: value('end'),
  };
}

function writeForm(p) {
  form.querySelector(`input[name="type"][value="${p.type}"]`).checked = true;
  for (const name of ['width', 'height', 'thickness', 'hole', 'start', 'end']) fieldInput(name).value = String(p[name]);
  fieldInput('filled').checked = p.filled;
  fieldInput('solid').checked = p.solid;
  updateForShape();
  clearErrors();
  showFormMessage(null);
}

/**
 * Muestra solo las opciones que se pueden editar con la figura elegida y oculta el resto
 * (alto solo en el óvalo, hueco solo en el anillo, ángulos solo en el arco, sin contorno en el
 * anillo y sin grosor si la figura está rellena). Se llama al cambiar de figura o de «Rellenar».
 * Los valores ocultos se conservan, así que al volver a una figura reaparecen tal como estaban.
 */
function updateForShape() {
  const type = readForm().type;
  const shape = SHAPES[type];
  $('#shape-description').textContent = shape.description;
  $('#width-label').textContent = shape.height ? 'Ancho (bloques)' : 'Diámetro (bloques)';

  $('#height-field').hidden = !shape.height;
  $('#contour-section').hidden = !shape.fill && !shape.thickness;
  fieldInput('filled').closest('label').hidden = !shape.fill;
  const thicknessOn = shape.thickness && !(shape.fill && fieldInput('filled').checked);
  $('#outline-options').hidden = !thicknessOn;
  $('#hole-section').hidden = !shape.hole;
  $('#angle-section').hidden = !shape.angles;

  // Un error en un campo que ya no se ve no debe quedarse marcado.
  if (!shape.height) clearError('height');
  if (!thicknessOn) clearError('thickness');
  if (!shape.hole) clearError('hole');
  if (!shape.angles) { clearError('start'); clearError('end'); }
}

function showErrors(result) {
  clearErrors();
  let first = null;
  for (const name of FIELDS) {
    const message = result.errors[name];
    if (!message) continue;
    const input = fieldInput(name);
    input.setAttribute('aria-invalid', 'true');
    const error = $(`#${name}-error`);
    error.textContent = message;
    error.hidden = false;
    first ??= input;
  }
  showFormMessage(result.summary, 'error');
  if (first) { first.focus(); first.select(); }
}

function clearError(name) {
  fieldInput(name).removeAttribute('aria-invalid');
  const error = $(`#${name}-error`);
  error.hidden = true;
  error.textContent = '';
  const message = $('#form-message');
  if (message.dataset.type === 'error' && !form.querySelector('[aria-invalid="true"]')) showFormMessage(null);
}

function clearErrors() {
  FIELDS.forEach(clearError);
}

function showFormMessage(text, type = 'error') {
  const box = $('#form-message');
  if (!text) { box.hidden = true; box.textContent = ''; delete box.dataset.type; return; }
  box.dataset.type = type;
  box.textContent = text;
  box.hidden = false;
}

/** Campos numéricos: solo dígitos, ↑/↓ ±1, Re Pág/Av Pág ±10, rueda ±1 y botones − y +. */
function installNumberField(input, min, max) {
  const step = (delta) => {
    const current = /^\d+$/.test(input.value) ? Number(input.value) : (delta > 0 ? min - delta : min);
    input.value = String(Math.max(min, Math.min(max, current + delta)));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  input.addEventListener('input', () => {
    const clean = input.value.replace(/\D/g, '').slice(0, 15); // sin límite de diámetro (15 cifras = máximo exacto en JS)
    if (clean !== input.value) input.value = clean; // prevención de errores: solo números
  });
  input.addEventListener('keydown', (e) => {
    const delta = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (delta) { e.preventDefault(); step(delta); }
  });
  input.addEventListener('wheel', (e) => {
    if (document.activeElement !== input) return;
    e.preventDefault();
    step(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
  input.closest('.number-row')?.querySelectorAll('.step').forEach((button) => {
    button.addEventListener('click', () => { step(Number(button.dataset.step)); input.focus(); });
  });
  return step;
}

// ---- Acciones: generar y editar -----------------------------------------------------------

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
let generating = false;

async function handleGenerate() {
  if (generating) return;
  const result = validate(readForm());
  if (!result.valid) {
    // El trabajo no se toca: el diseño anterior sigue en pantalla y el formulario conserva lo escrito.
    showErrors(result);
    showStatus('error', result.summary);
    return;
  }
  clearErrors();
  const params = result.params;
  // No hay límite de diámetro, pero un diseño enorme puede tardar y agotar la memoria: se avisa antes.
  const h = effectiveHeight(params);
  const cells = params.width * h;
  if (cells > LARGE_DESIGN_CELLS) {
    const choice = await confirmDialog({
      title: 'Diseño muy grande', text: MSG.largeDesign(params.width, h, cells), action: 'Generar', type: 'warning',
    });
    if (choice !== 'ok') { showStatus('info', 'No se ha generado el diseño. Puedes reducir las medidas o intentarlo de nuevo.'); return; }
  }
  let grid;
  generating = true;
  try {
    if (cells > 1_000_000) {
      showStatus('info', MSG.generating(params.width, h));
      await nextFrame(); // deja que se vea el aviso antes del cálculo
    }
    grid = generate(params);
  } catch (error) {
    await errorDialog('No se ha podido generar', MSG.TOO_BIG_FOR_MEMORY, String(error));
    showStatus('error', MSG.TOO_BIG_FOR_MEMORY);
    return;
  } finally {
    generating = false;
  }
  const lost = design.manualEdits;
  const sizeChanged = grid.width !== design.grid.width || grid.height !== design.grid.height;
  undo.push(design);
  setDesign({ ...design, params, grid, manualEdits: 0 }, { fit: sizeChanged });

  let message = `${MSG.GENERATED_OK} Total: ${plural(countBlocks(grid), 'bloque', 'bloques')}.`;
  if (lost > 0) message += ` Se han sustituido ${plural(lost, 'retoque manual', 'retoques manuales')}; usa Deshacer (Ctrl+Z) si quieres recuperarlos.`;
  if (result.warnings.length) {
    showFormMessage(result.warnings[0], 'warning');
    showStatus('warning', `${message} Aviso: ${result.warnings[0]}`);
  } else {
    showFormMessage(null);
    showStatus('success', message);
  }
  addActivity(`Generado: ${summary(params)}`);
}

function handleReset() {
  writeForm(defaultParams());
  fieldInput('width').focus();
  showStatus('info', MSG.PARAMETERS_RESET);
}

function toggleBlock(cell) {
  if (!cell) { showStatus('warning', MSG.SELECT_CELL_FIRST); return; }
  const grid = copyGrid(design.grid);
  const place = !getCell(grid, cell.x, cell.y);
  const cells = symmetryCells($('#f-symmetry').value, cell.x, cell.y, grid.width, grid.height);
  cells.forEach(([x, y]) => setCell(grid, x, y, place));
  undo.push(design);
  setDesign({ ...design, grid, manualEdits: design.manualEdits + 1 });
  const extra = cells.length > 1 ? ` (y ${cells.length - 1} más por simetría)` : '';
  showStatus('info', `${place ? 'Bloque colocado' : 'Bloque quitado'} en la columna ${cell.x + 1}, fila ${cell.y + 1}${extra}. Ctrl+Z lo deshace.`);
  addActivity(`${place ? 'Colocado' : 'Quitado'} bloque en ${cell.x + 1}, ${cell.y + 1}`);
}

/** Restaura contenido sin cambiar el nombre ni la identidad del diseño abierto. */
function restore(state, message) {
  const fit = state.grid.width !== design.grid.width || state.grid.height !== design.grid.height;
  setDesign({ ...state, file: design.file, name: design.name }, { fit });
  writeForm(state.params);
  showStatus('info', message);
}

// ---- Archivo: exportar, importar, imprimir ----------------------------------------------------

/** Antes de perder cambios: Exportar / No exportar / Cancelar. Devuelve true si se puede continuar. */
async function confirmDiscardChanges() {
  if (!isDirty()) return true;
  const choice = await confirmDialog({
    title: 'Cambios sin exportar',
    text: `«${design.name}» tiene cambios sin exportar. La aplicación no guarda los diseños: si no lo exportas, se perderán. ¿Quieres exportarlo antes de continuar?`,
    action: 'Exportar', extra: { label: 'No exportar', value: 'discard' },
  });
  if (choice === 'ok') return exportDesign();
  return choice === 'discard';
}

/** Descarga el diseño como archivo .ocg (la única forma de conservarlo para editarlo después). */
async function exportDesign() {
  const suggestion = design.name === UNTITLED ? `${SHAPES[design.params.type].name} de ${design.params.width} bloques` : design.name;
  const name = await askName({
    title: 'Exportar diseño',
    text: `Se descargará un archivo .${EXTENSION} que podrás importar más tarde para seguir editándolo. ¿Con qué nombre?`,
    initial: suggestion, action: 'Exportar',
  });
  if (name === null) { showStatus('info', MSG.NOT_EXPORTED); return false; }
  const filename = fileNameFor(name, EXTENSION);
  try {
    const named = { ...design, name };
    download(new Blob([serialize(named)], { type: 'application/json' }), filename);
    const exported = { ...named, file: filename };
    baseline = exported;
    setDesign(exported);
    showStatus('success', MSG.exportedDesign(filename));
    addActivity(`Exportado diseño: ${filename}`);
    recordHistory('Exportado diseño', filename);
    return true;
  } catch (error) {
    await errorDialog('No se ha podido exportar', MSG.EXPORT_FAILED, String(error));
    showStatus('error', MSG.EXPORT_FAILED);
    return false;
  }
}

/** Abre el selector de archivos (tras ofrecer exportar los cambios pendientes). */
async function importDesign() {
  if (!(await confirmDiscardChanges())) return;
  const input = $('#import-input');
  input.value = '';
  input.click();
}

/** Lee, valida y abre un archivo .ocg. Si no es válido, el diseño actual no se toca. */
async function importFile(file) {
  if (!file) return;
  const fail = async (message, detail = '') => {
    await errorDialog('No se ha podido importar el diseño', message, detail);
    showStatus('error', message);
  };
  let text;
  try { text = await file.text(); } catch (error) { await fail(MSG.IMPORT_READ_FAILED, String(error)); return; }
  let imported;
  try {
    imported = parse(text);
  } catch (error) {
    await fail(error instanceof ImportError ? error.message : MSG.IMPORT_NOT_DESIGN, error instanceof ImportError ? '' : String(error));
    return;
  }
  const opened = { ...imported, file: file.name };
  baseline = opened;
  undo.clear();
  view.select(null);
  setDesign(opened, { fit: true });
  writeForm(opened.params);
  showStatus('success', MSG.imported(opened.name, file.name));
  addActivity(`Importado: ${opened.name}`);
  recordHistory('Importado', `${opened.name} (${file.name})`);
}

async function newDesign() {
  if (!(await confirmDiscardChanges())) return;
  const p = defaultParams();
  const fresh = { file: null, name: UNTITLED, params: p, grid: generate(p), manualEdits: 0 };
  baseline = fresh;
  undo.clear();
  view.select(null);
  setDesign(fresh, { fit: true });
  writeForm(p);
  fieldInput('width').focus();
  showStatus('info', MSG.NEW_DESIGN);
  addActivity('Nuevo diseño');
}

async function exportAs(format) {
  const ext = format.toLowerCase();
  const base = design.name === UNTITLED ? `${SHAPES[design.params.type].name} de ${design.params.width} bloques` : design.name;
  const filename = fileNameFor(base, ext);
  try {
    let blob;
    if (ext === 'png') blob = await canvasToBlob(renderPaper(design, view.showCoordinates));
    else if (ext === 'txt') blob = new Blob([toText(design)], { type: 'text/plain;charset=utf-8' });
    else blob = new Blob([toCsv(design)], { type: 'text/csv;charset=utf-8' });
    download(blob, filename);
    showStatus('success', MSG.exported(format, filename));
    addActivity(`Exportado ${format}: ${filename}`);
    recordHistory(`Exportado ${format}`, filename);
  } catch (error) {
    const message = error instanceof ImageTooBigError ? MSG.PNG_TOO_BIG : MSG.EXPORT_FAILED;
    await errorDialog('No se ha podido exportar', message, String(error));
    showStatus('error', message);
  }
}

async function openPrintPreview() {
  const preview = $('#print-preview');
  preview.replaceChildren(buildSheet(design));
  $('#print-go').onclick = () => {
    $('#print-sheet').replaceChildren(buildSheet(design));
    showStatus('info', MSG.PRINT_OPENED);
    addActivity(`Impreso: ${design.name}`);
    recordHistory('Impreso', design.name);
    window.print();
  };
  await openDialog($('#dlg-print'), $('#print-go'));
}

// ---- Historial de la sesión ----------------------------------------------------------------

async function openHistory() {
  const body = $('#history-body');
  const status = $('#history-status');
  const clear = $('#history-clear');
  const render = () => {
    body.replaceChildren(...sessionHistory.map((entry) => {
      const tr = document.createElement('tr');
      [entry.when.toLocaleTimeString('es-ES'), entry.action, entry.detail]
        .forEach((text) => { const td = document.createElement('td'); td.textContent = text; tr.append(td); });
      return tr;
    }));
    $('#history-empty').hidden = sessionHistory.length > 0;
    clear.disabled = sessionHistory.length === 0;
    status.textContent = `${plural(sessionHistory.length, 'acción registrada', 'acciones registradas')} en esta sesión.`;
  };
  clear.onclick = async () => {
    const choice = await confirmDialog({
      title: 'Vaciar historial',
      text: '¿Vaciar el historial de esta sesión? Se borrará la lista de acciones; tu diseño no se verá afectado. Esta acción no se puede deshacer.',
      action: 'Vaciar historial', destructive: true,
    });
    if (choice !== 'ok') return;
    sessionHistory.length = 0;
    $('#activity').replaceChildren();
    $('#activity-empty').hidden = false;
    render();
    status.textContent = MSG.HISTORY_CLEARED;
    showStatus('success', MSG.HISTORY_CLEARED);
  };
  render();
  await openDialog($('#dlg-history'), $('#dlg-history [data-close].button-primary'));
}

// ---- Ir a un bloque ----------------------------------------------------------------------

async function openGoTo() {
  const g = design.grid;
  const col = $('#goto-col');
  const row = $('#goto-row');
  const error = $('#goto-error');
  $('#goto-col-label').textContent = `Columna (1 a ${g.width})`;
  $('#goto-row-label').textContent = `Fila (1 a ${g.height})`;
  col.value = view.selected ? String(view.selected.x + 1) : '';
  row.value = view.selected ? String(view.selected.y + 1) : '';
  const setError = (input, message) => {
    [col, row].forEach((i) => i.removeAttribute('aria-invalid'));
    error.hidden = !message;
    error.textContent = message || '';
    if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
  };
  setError(null, '');
  let target = null;
  $('#goto-form').onsubmit = (e) => {
    e.preventDefault();
    const c = col.value.trim();
    const r = row.value.trim();
    if (c === '') return setError(col, `Columna: ${MSG.REQUIRED.toLowerCase()}`);
    if (r === '') return setError(row, `Fila: ${MSG.REQUIRED.toLowerCase()}`);
    if (+c < 1 || +c > g.width) return setError(col, MSG.cellOutOfRange(g.width, g.height));
    if (+r < 1 || +r > g.height) return setError(row, MSG.cellOutOfRange(g.width, g.height));
    target = { x: +c - 1, y: +r - 1 };
    $('#dlg-goto').close('ok');
    return undefined;
  };
  await openDialog($('#dlg-goto'), col);
  if (target) {
    view.select(target);
    view.centerOn(target);
    view.el.focus();
    showStatus('info', `Seleccionado el bloque de la columna ${target.x + 1}, fila ${target.y + 1}.`);
  }
}

// ---- Vista: tema, texto y opciones ----------------------------------------------------------

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  prefs.theme = theme;
  savePrefs();
  view.refreshPalette();
  updateToggles();
}

function applyTextSize(size) {
  document.documentElement.dataset.text = size;
  prefs.textSize = size;
  savePrefs();
  view.refreshPalette();
  view.layout();
  updateToggles();
}

function toggleViewOption(option) {
  prefs[option] = !view[option];
  savePrefs();
  view.setOption(option, prefs[option]);
  updateToggles();
}

/** Refleja el estado en menús (aria-checked) y barra (aria-pressed): el estado se ve, no solo la orden. */
function updateToggles() {
  const checked = {
    'toggle-coordinates': view.showCoordinates, 'toggle-axes': view.showAxes, 'toggle-gridlines': view.showGridLines,
    'theme-dark': document.documentElement.dataset.theme !== 'light', 'theme-light': document.documentElement.dataset.theme === 'light',
    'text-normal': document.documentElement.dataset.text !== 'large', 'text-large': document.documentElement.dataset.text === 'large',
  };
  for (const [command, value] of Object.entries(checked)) {
    $$(`[data-command="${command}"]`).forEach((el) => {
      if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', String(value));
      else el.setAttribute('aria-checked', String(value));
    });
  }
}

/** «138», «7,5» o «0,04»: con diseños enormes el zoom puede bajar del 1 %. */
function formatZoom(percent) {
  const digits = percent >= 10 ? 0 : percent >= 1 ? 1 : 2;
  return percent.toLocaleString('es-ES', { maximumFractionDigits: digits });
}

/** Desactiva lo que no se puede hacer ahora mismo (en lugar de dejar pulsarlo y mostrar un error). */
function updateCommandStates() {
  const noSelection = !view.selected;
  const disabled = {
    undo: !undo.canUndo, redo: !undo.canRedo,
    'toggle-block': noSelection, 'clear-selection': noSelection, center: noSelection, 'copy-position': noSelection,
    'zoom-in': !view.canZoomIn, 'zoom-out': !view.canZoomOut,
  };
  for (const [command, value] of Object.entries(disabled)) {
    $$(`[data-command="${command}"]`).forEach((el) => setMenuItemDisabled(el, value));
  }
  $('#status-zoom').textContent = `Zoom: ${formatZoom(view.zoomPercent)} %`;
}

// ---- Comandos ----------------------------------------------------------------------------

const COMMANDS = {
  new: newDesign,
  import: importDesign,
  'export-design': exportDesign,
  'export-png': () => exportAs('PNG'),
  'export-txt': () => exportAs('TXT'),
  'export-csv': () => exportAs('CSV'),
  print: openPrintPreview,
  undo: () => {
    const previous = undo.undo(design);
    if (!previous) showStatus('info', MSG.NOTHING_TO_UNDO);
    else restore(previous, 'Se ha deshecho la última acción. Ctrl+Y la rehace.');
  },
  redo: () => {
    const next = undo.redo(design);
    if (!next) showStatus('info', MSG.NOTHING_TO_REDO);
    else restore(next, 'Se ha rehecho la acción.');
  },
  'toggle-block': () => toggleBlock(view.selected),
  'clear-selection': () => view.select(null),
  'copy-text': async () => {
    try { await navigator.clipboard.writeText(toText(design)); showStatus('success', MSG.COPIED_AS_TEXT); } catch { showStatus('error', MSG.COPY_FAILED); }
  },
  'copy-position': async () => {
    const c = view.selected;
    if (!c) return;
    const text = `Columna ${c.x + 1}, fila ${c.y + 1}`;
    try { await navigator.clipboard.writeText(text); showStatus('success', `Se ha copiado la posición: ${text.toLowerCase()}.`); } catch { showStatus('error', MSG.COPY_FAILED); }
  },
  'zoom-in': () => view.zoomIn(),
  'zoom-out': () => view.zoomOut(),
  fit: () => view.fit(),
  'actual-size': () => view.actualSize(),
  'toggle-coordinates': () => toggleViewOption('showCoordinates'),
  'toggle-axes': () => toggleViewOption('showAxes'),
  'toggle-gridlines': () => toggleViewOption('showGridLines'),
  'theme-dark': () => applyTheme('dark'),
  'theme-light': () => applyTheme('light'),
  'text-normal': () => applyTextSize('normal'),
  'text-large': () => applyTextSize('large'),
  generate: handleGenerate,
  reset: handleReset,
  goto: openGoTo,
  center: () => view.centerOn(view.selected),
  history: openHistory,
  guide: () => openDialog($('#dlg-guide'), $('#dlg-guide [data-close]')),
  shortcuts: () => openDialog($('#dlg-shortcuts'), $('#dlg-shortcuts [data-close]')),
  about: () => openDialog($('#dlg-about'), $('#dlg-about [data-close]')),
};

function run(command, source = null) {
  if (source && source.getAttribute('aria-disabled') === 'true') return;
  const handler = COMMANDS[command];
  if (handler) handler(source);
}

// ---- Arranque ------------------------------------------------------------------------------

function init() {
  // Formulario
  $('#f-symmetry').replaceChildren(...Object.entries(SYMMETRY).map(([value, label]) => new Option(label, value)));
  installNumberField(fieldInput('width'), LIMITS.MIN_SIZE, LIMITS.MAX_SIZE);
  installNumberField(fieldInput('height'), LIMITS.MIN_SIZE, LIMITS.MAX_SIZE);
  installNumberField(fieldInput('thickness'), LIMITS.MIN_THICKNESS, LIMITS.MAX_THICKNESS);
  installNumberField(fieldInput('hole'), 1, LIMITS.MAX_SIZE - 2);
  installNumberField(fieldInput('start'), 0, 360);
  installNumberField(fieldInput('end'), 0, 360);
  FIELDS.forEach((name) => fieldInput(name).addEventListener('input', () => clearError(name)));
  form.addEventListener('change', (e) => { if (e.target.name === 'type' || e.target.name === 'filled') updateForShape(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); handleGenerate(); });

  // Visor
  view.showCoordinates = prefs.showCoordinates;
  view.showAxes = prefs.showAxes;
  view.showGridLines = prefs.showGridLines;
  view.onSelect = (cell) => { renderSelection(cell); updateCommandStates(); };
  view.onHover = (cell) => { $('#status-pointer').textContent = cell ? `Puntero: columna ${cell.x + 1}, fila ${cell.y + 1}` : 'Puntero: —'; };
  view.onToggle = toggleBlock;
  view.onZoom = updateCommandStates;
  view.onKeyCommand = (command) => run(command);
  view.onContextMenu = ({ x, y }) => {
    const c = view.selected;
    const toggle = $('#ctx-toggle');
    // El texto dice exactamente lo que va a pasar con esa celda.
    toggle.textContent = c && getCell(design.grid, c.x, c.y) ? 'Quitar bloque' : 'Colocar bloque';
    menus.openContext($('#viewer-menu'), x, y, view.el);
  };

  // Menús y barra de herramientas
  const menus = new MenuSystem($('#menubar'), run);
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-command]');
    if (button && !button.closest('[role="menu"]')) run(button.dataset.command, button);
  });
  installToolbar($('#toolbar'));

  // Atajos globales (no se tocan los del navegador: Ctrl+N, Ctrl+W, Ctrl + / Ctrl − …)
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    const typing = e.target.matches('input, select, textarea');
    let command = null;
    if (mod && !e.altKey) {
      if (key === 's') command = 'export-design';
      else if (key === 'o') command = 'import';
      else if (key === 'e') command = 'export-png';
      else if (key === 'p') command = 'print';
      else if (key === 'g') command = 'goto';
      else if (key === 'b') command = 'toggle-block';
      else if (key === 'enter') command = 'generate';
      else if (!typing && key === 'z') command = e.shiftKey ? 'redo' : 'undo'; // en un campo, Ctrl+Z deshace el texto
      else if (!typing && key === 'y') command = 'redo';
    } else if (e.key === 'F1') {
      command = 'guide';
    } else if (e.key === '?' && !typing) {
      command = 'shortcuts';
    }
    if (command) {
      e.preventDefault();
      const source = $(`[data-command="${command}"]`);
      run(command, source);
    }
  });

  // Importar: selector de archivos o arrastrar el .ocg a la página.
  $('#import-input').addEventListener('change', (e) => importFile(e.target.files[0]));
  installDropImport();

  // Aviso del navegador al cerrar o recargar con cambios sin exportar.
  window.addEventListener('beforeunload', (e) => {
    if (design && isDirty()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  undo.onChange = updateCommandStates;

  // Diseño inicial: un círculo de 21 ya generado para ver enseguida qué hace la aplicación.
  const p = defaultParams();
  const first = { file: null, name: UNTITLED, params: p, grid: generate(p), manualEdits: 0 };
  baseline = first;
  writeForm(p);
  setDesign(first, { fit: true });
  updateToggles();
  showStatus('info', 'Listo. Elige la figura a la izquierda y pulsa «Generar figura» o Intro.');
}

/** Arrastrar un archivo .ocg a la página lo importa; el visor se marca mientras se arrastra. */
function installDropImport() {
  const viewerEl = $('#viewer');
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  let depth = 0;
  document.addEventListener('dragenter', (e) => {
    if (!hasFiles(e)) return;
    depth++;
    viewerEl.classList.add('drop-target');
    showStatus('info', 'Suelta el archivo .ocg para importarlo.');
  });
  document.addEventListener('dragleave', (e) => {
    if (!hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) viewerEl.classList.remove('drop-target');
  });
  document.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
  document.addEventListener('drop', async (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    viewerEl.classList.remove('drop-target');
    if (document.querySelector('dialog[open]')) return;
    const file = e.dataTransfer.files[0];
    if (await confirmDiscardChanges()) await importFile(file);
  });
}

/** Barra de herramientas: una sola parada de Tab y flechas entre botones (patrón «toolbar»). */
function installToolbar(toolbar) {
  const tools = [...toolbar.querySelectorAll('.tool')];
  tools.forEach((t, i) => { t.tabIndex = i === 0 ? 0 : -1; });
  toolbar.addEventListener('keydown', (e) => {
    const i = tools.indexOf(document.activeElement);
    if (i === -1) return;
    const target = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tools.length - 1 }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const next = tools[(target + tools.length) % tools.length];
    tools.forEach((t) => { t.tabIndex = t === next ? 0 : -1; });
    next.focus();
  });
  toolbar.addEventListener('focusin', (e) => {
    if (tools.includes(e.target)) tools.forEach((t) => { t.tabIndex = t === e.target ? 0 : -1; });
  });
}

init();

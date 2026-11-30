/**
 * Aplicación de muestra de Orange Duck Factory: aprende Morse fabricando patitos.
 *
 * - La cadena de montaje (<duck-assembly-line fill>) ocupa la pantalla; el ejercicio va en el panel de la máquina.
 * - Cada nivel es un ejercicio (lessonFor) con una respuesta por pieza del patito.
 * - Cada nivel tiene su propio pato (lookForLevel): siempre el mismo y distinto de los niveles cercanos.
 * - El selector muestra todos los niveles desde el principio, agrupados por secciones (abecedario, letras mezcladas,
 *   palabras y práctica libre).
 * - La chuleta se cierra sola a los 5 segundos de abrirla.
 * - Los componentes solo se usan mediante su API PÚBLICA. El progreso se guarda en este navegador.
 */
import {
  ACCESSORIES, BASE_LESSON_COUNT, BODY_COLORS, EXPRESSIONS, ITEMS_PER_LESSON, LESSON_SECTIONS, MORSE_CODE,
  firstLevelOf, labelOf, lessonFor, lettersOf, lookForLevel, prettyMorse, renderDuckSvg,
} from '../components/src/index.js';

const $ = (selector) => document.querySelector(selector);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, reducedMotion() ? 0 : ms); });

const ui = {
  line: $('#line'),
  pad: $('#pad'),
  levelNumber: $('#level-number'),
  levelKind: $('#level-kind'),
  exercise: $('#ejercicio'),
  lessonTitle: $('#lesson-title'),
  pieceCount: $('#piece-count'),
  exerciseTitle: $('#exercise-title'),
  cheatsheet: $('#cheatsheet'),
  cheatList: $('#cheat-list'),
  finish: $('#finish'),
  finishTitle: $('#finish-title'),
  finishLook: $('#finish-look'),
  finishStars: $('#stat-stars'),
  finishStats: $('#finish-stats'),
  nextLevel: $('#next-level'),
  soundToggle: $('#sound-toggle'),
  dialog: $('#levels-dialog'),
  grid: $('#level-grid'),
  levelsDone: $('#levels-done'),
};

const DUCK_NAMES = ['Sir Cuacsalot', 'Doña Burbuja', 'Capitán Pico', 'Lady Plumas', 'Turbo Cuac', 'Gominola', 'Almirante Pato',
  'Pompita', 'Duquesa Remojo', 'Burbujita', 'Profesor Plof', 'Telégrafa', 'Morsito', 'Punto Raya', 'Chispa', 'Remolino'];
const STORAGE_KEY = 'odf-morse-progress';
const SOUND_KEY = 'odf-morse-sound';
/** Niveles de práctica libre que se muestran como mínimo (la sección no tiene fin). */
const PRACTICE_PREVIEW = 5;

/** Nombre del pato de un nivel (siempre el mismo). */
const duckName = (level) => DUCK_NAMES[(level - 1) % DUCK_NAMES.length];

// ================================================================ Progreso (solo en este navegador)

/**
 * Progreso: nivel en curso y estrellas conseguidas en cada nivel completado ({ "1": 3, "2": 2 }).
 * Acepta el formato antiguo ({ level, looks }): los niveles anteriores cuentan como completados.
 */
function loadProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (data && typeof data.stars === 'object' && data.stars !== null) {
      const stars = {};
      for (const [key, value] of Object.entries(data.stars)) {
        if (Number.isInteger(Number(key)) && Number(key) >= 1 && Number.isInteger(value) && value >= 0 && value <= 3) stars[key] = value;
      }
      const current = Number.isInteger(data.current) && data.current >= 1 ? data.current : 1;
      return { current, stars };
    }
    if (data && Number.isInteger(data.level) && data.level >= 1) {
      const stars = {};
      for (let level = 1; level < data.level; level++) stars[level] = 0; // completados, sin estrellas conocidas
      return { current: data.level, stars };
    }
  } catch { /* almacenamiento bloqueado o datos corruptos */ }
  return { current: 1, stars: {} };
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ current: progress.current, stars: progress.stars }));
  } catch { /* sin almacenamiento: el progreso dura lo que la pestaña */ }
}

const progress = loadProgress();

const isCompleted = (level) => progress.stars[level] !== undefined;
/** Nivel recomendado: el primero sin completar. Todos los niveles se pueden jugar. */
function nextRecommended() {
  let level = 1;
  while (isCompleted(level)) level += 1;
  return level;
}
const sectionTitle = (id) => LESSON_SECTIONS.find((section) => section.id === id)?.title ?? '';

/** Estado del nivel en curso. `run` cambia en cada nivel para descartar respuestas de niveles anteriores. */
const state = {
  level: 1,
  lesson: null,
  look: null,
  item: 0,
  errors: 0,
  hints: 0,
  advancing: false,
  run: 0,
};

// ================================================================ Niveles

/** Empieza (o repite) un nivel: llega la masa de su pato a la cinta y aparece el primer ejercicio. */
async function startLevel(level) {
  while (ui.line.busy) await pause(80); // no cambia de nivel a mitad de una pieza
  const run = ++state.run;
  state.level = level;
  state.lesson = lessonFor(level);
  state.look = lookForLevel(level);
  state.item = 0;
  state.errors = 0;
  state.hints = 0;
  state.advancing = true;
  progress.current = level;
  saveProgress();

  ui.finish.hidden = true;
  ui.exercise.hidden = false;
  ui.levelNumber.textContent = `Nivel ${level}`;
  ui.levelKind.textContent = sectionTitle(state.lesson.section);
  ui.lessonTitle.textContent = state.lesson.title;
  ui.pad.hint = state.lesson.hint;
  renderCheatsheet();
  showItem();
  ui.pad.disabled = true;

  await ui.line.nextDuck(state.look);
  if (run !== state.run) return; // se eligió otro nivel mientras llegaba la masa
  state.advancing = false;
  ui.pad.disabled = false;
}

/** Muestra el ejercicio actual (letra o palabra). */
function showItem() {
  const target = state.lesson.items[state.item];
  ui.pad.target = target;
  ui.exerciseTitle.textContent = target.length === 1 ? 'Escribe en Morse la letra' : 'Escribe en Morse la palabra';
  ui.pieceCount.innerHTML = `Pieza <b>${state.item + 1}</b> de ${ITEMS_PER_LESSON}`;
}

/** Chuleta con las letras del nivel (plegada: se abre solo si se pide). */
function renderCheatsheet() {
  ui.cheatList.replaceChildren(...lettersOf(state.lesson).map((char) => {
    const item = document.createElement('li');
    item.innerHTML = '<b></b><span></span>';
    item.querySelector('b').textContent = char;
    item.querySelector('span').textContent = prettyMorse(MORSE_CODE[char]);
    return item;
  }));
  ui.cheatsheet.open = false;
}

/** La chuleta se cierra sola a los 5 segundos; si se vuelve a abrir, el tiempo empieza de nuevo. */
const CHEATSHEET_MS = 5000;
let cheatsheetTimer = 0;
ui.cheatsheet.addEventListener('toggle', () => {
  clearTimeout(cheatsheetTimer);
  if (ui.cheatsheet.open) cheatsheetTimer = setTimeout(() => { ui.cheatsheet.open = false; }, CHEATSHEET_MS);
});

ui.pad.addEventListener('morse-error', () => ui.line.jam());
ui.pad.addEventListener('morse-hint', () => { state.hints += 1; });

ui.pad.addEventListener('morse-complete', async ({ detail }) => {
  if (state.advancing) return;
  const { run } = state;
  state.advancing = true;
  state.errors += detail.errors;
  ui.pad.disabled = true;
  await pause(250); // deja ver la respuesta en verde antes de seguir
  if (run !== state.run) return;
  await ui.line.advance();
  if (run !== state.run) return;
  state.item += 1;
  if (state.item < ITEMS_PER_LESSON) {
    showItem();
    ui.pad.disabled = false;
    state.advancing = false;
    return;
  }
  finishLevel();
  state.advancing = false;
});

// ================================================================ Pato terminado

function describeLook(look) {
  const accessory = labelOf(ACCESSORIES, look.accessory).toLowerCase();
  return `${labelOf(BODY_COLORS, look.bodyColor)} · con ${accessory} · ${labelOf(EXPRESSIONS, look.expression).toLowerCase()}`;
}

const starsText = (stars) => '★'.repeat(stars) + '☆'.repeat(3 - stars);

function finishLevel() {
  const slips = state.errors + state.hints;
  const stars = slips === 0 ? 3 : slips <= 3 ? 2 : 1;
  // Se guarda la mejor puntuación del nivel.
  progress.stars[state.level] = Math.max(stars, progress.stars[state.level] ?? 0);
  saveProgress();

  ui.line.celebrate();
  ui.exercise.hidden = true;
  ui.finish.hidden = false;
  ui.finishTitle.textContent = `${duckName(state.level)}`;
  ui.finishLook.textContent = describeLook(state.look);
  ui.finishStars.textContent = starsText(stars);
  ui.finishStars.setAttribute('aria-label', `${stars} de 3 estrellas`);
  ui.finishStats.textContent = `${state.errors} ${state.errors === 1 ? 'fallo' : 'fallos'} · ${state.hints} ${state.hints === 1 ? 'pista' : 'pistas'}`;
  const nextLesson = lessonFor(state.level + 1);
  ui.nextLevel.firstChild.textContent = nextLesson.section !== state.lesson.section
    ? `Empezar: ${sectionTitle(nextLesson.section)} `
    : 'Siguiente nivel ';
  ui.finishTitle.focus({ preventScroll: true });
}

ui.nextLevel.addEventListener('click', () => {
  startLevel(state.level + 1).then(() => ui.pad.focus({ preventScroll: true }));
});
$('#repeat-level').addEventListener('click', () => {
  startLevel(state.level).then(() => ui.pad.focus({ preventScroll: true }));
});
$('#finish-levels').addEventListener('click', openLevels);

// ================================================================ Selector de niveles

/** Resumen corto del contenido de un nivel: las letras («A B C D E») o las palabras. */
function lessonSummary(lesson) {
  return lesson.kind === 'letters' ? lesson.items.join(' ') : lesson.items.join(' · ');
}

/** Tarjeta de un nivel con su pato: terminado si está completado y solo la masa si no. */
function levelCard(level) {
  const lesson = lessonFor(level);
  const done = isCompleted(level);
  const playing = level === state.level;
  const recommended = !done && level === nextRecommended();
  const status = done ? 'done' : recommended ? 'next' : 'open';

  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'level-card';
  button.dataset.status = status;
  button.dataset.level = String(level);
  if (playing) button.setAttribute('aria-current', 'step');

  const art = document.createElement('span');
  art.className = 'level-duck';
  art.innerHTML = renderDuckSvg(lookForLevel(level), { stage: done ? 5 : 1 });

  const head = document.createElement('span');
  head.className = 'level-head';
  const number = document.createElement('span');
  number.className = 'level-number';
  number.textContent = String(level).padStart(2, '0');
  const badge = document.createElement('span');
  badge.className = 'level-badge';
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = done ? starsText(progress.stars[level]) : playing ? 'En curso' : recommended ? 'Siguiente' : '';
  head.append(number, badge);

  const title = document.createElement('span');
  title.className = 'level-title';
  title.textContent = lesson.title;
  const summary = document.createElement('span');
  summary.className = 'level-summary';
  summary.textContent = lessonSummary(lesson);

  const stateText = done ? `completado, ${progress.stars[level]} de 3 estrellas` : recommended ? 'siguiente recomendado' : 'sin completar';
  button.setAttribute('aria-label', `Nivel ${level}: ${lesson.title} (${summary.textContent}). ${stateText}${playing ? ', en curso' : ''}.`);
  button.append(head, art, title, summary);
  item.append(button);
  return item;
}

/** Bloque de una sección: cabecera con número, título, descripción y avance, y la cuadrícula de niveles. */
function sectionBlock(section, index, levels) {
  const block = document.createElement('section');
  block.className = 'level-section';
  block.dataset.section = section.id;
  block.setAttribute('aria-labelledby', `section-${section.id}`);

  const done = levels.filter(isCompleted).length;
  const head = document.createElement('header');
  head.className = 'section-head';
  head.innerHTML = '<span class="section-index" aria-hidden="true"></span><div class="section-text"><h3></h3><p></p></div><span class="section-progress"></span>';
  head.querySelector('.section-index').textContent = String(index + 1);
  head.querySelector('h3').id = `section-${section.id}`;
  head.querySelector('h3').textContent = section.title;
  head.querySelector('p').textContent = section.description;
  head.querySelector('.section-progress').textContent = section.generated
    ? `${done} completados`
    : `${done} / ${levels.length}`;

  const grid = document.createElement('ol');
  grid.className = 'level-grid';
  grid.replaceChildren(...levels.map(levelCard));
  block.append(head, grid);
  return block;
}

function renderLevels() {
  const completed = Object.keys(progress.stars).map(Number);
  const lastPractice = Math.max(BASE_LESSON_COUNT + PRACTICE_PREVIEW, ...completed.map((level) => level + 2), state.level);
  ui.grid.replaceChildren(...LESSON_SECTIONS.map((section, index) => {
    const first = firstLevelOf(section.id);
    const next = LESSON_SECTIONS[index + 1];
    const last = next ? firstLevelOf(next.id) - 1 : lastPractice;
    const levels = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    return sectionBlock(section, index, levels);
  }));
  ui.levelsDone.textContent = String(completed.length);
}

function openLevels() {
  renderLevels();
  if (!ui.dialog.open) ui.dialog.showModal();
  ui.grid.querySelector('[aria-current]')?.focus();
}
function closeLevels() {
  if (ui.dialog.open) ui.dialog.close();
}

$('#open-levels').addEventListener('click', openLevels);
$('#close-levels').addEventListener('click', closeLevels);
ui.dialog.addEventListener('click', (event) => {
  if (event.target === ui.dialog) closeLevels(); // clic en el fondo
});
ui.grid.addEventListener('click', (event) => {
  const card = event.target.closest('.level-card');
  if (!card) return;
  closeLevels();
  startLevel(Number(card.dataset.level)).then(() => ui.pad.focus({ preventScroll: true }));
});

$('#reset-progress').addEventListener('click', () => {
  if (!window.confirm('¿Borrar el progreso y volver al nivel 1?')) return;
  progress.stars = {};
  progress.current = 1;
  saveProgress();
  closeLevels();
  startLevel(1);
});

// ================================================================ Sonido

function setSound(on) {
  ui.pad.sound = on;
  ui.soundToggle.setAttribute('aria-pressed', String(on));
  try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch { /* sin almacenamiento */ }
}
ui.soundToggle.addEventListener('click', () => setSound(!ui.pad.sound));

// ================================================================ Arranque

// Logo: nuestro propio pato de goma, en naranja.
$('.brand-mark').innerHTML = renderDuckSvg({ bodyColor: '#ff8c1a', beakColor: '#e5533d', accessory: 'none', expression: 'happy' });

let soundPref = '1';
try { soundPref = localStorage.getItem(SOUND_KEY) ?? '1'; } catch { /* sin almacenamiento */ }
setSound(soundPref === '1');
startLevel(progress.current);

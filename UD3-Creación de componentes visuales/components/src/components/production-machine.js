/**
 * <duck-production-machine>: cadena de montaje animada que controla la fabricación.
 * La lógica vive en ProductionEngine (core); este componente solo la representa.
 * @module components/production-machine
 */
import { ProductionEngine, ProductionState } from '../core/production-engine.js';
import { DuckElement, TOKENS_CSS } from './base-element.js';
import { DuckPreview } from './duck-preview.js';
import { ProductionProgress } from './production-progress.js';

const LAMP_TEXT = Object.freeze({
  idle: 'EN ESPERA',
  running: 'PRODUCIENDO',
  finalizing: 'EMPAQUETANDO',
  completed: '¡LISTO!',
  failed: 'ATASCO',
  cancelled: 'DETENIDA',
});

const CSS = `
:host { display: block; }
.machine:focus { outline: none; }
.machine:focus-visible { outline: 3px solid var(--_focus); outline-offset: 3px; }
.machine { background: var(--_surface); border: 3px solid #fff; border-radius: 20px; padding: 20px 22px;
  box-shadow: 0 5px 0 #e5d1a8, 0 10px 23px rgba(143, 101, 35, .11); transition: box-shadow .25s; }
.machine[data-state="completed"] { box-shadow: 0 5px 0 #9fd0a6, 0 10px 23px rgba(47, 125, 67, .16); }
.machine[data-state="failed"] { box-shadow: 0 5px 0 #eba59d, 0 10px 23px rgba(179, 38, 30, .14); }
.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; }
.tag { display: inline-block; margin: 0; background: #ffdf9c; padding: 5px 10px; border-radius: 7px; color: #87501a; font-weight: 900; font-size: 12px; letter-spacing: .5px; }
.title { margin: 8px 0 2px; font: 800 clamp(20px, 3vw, 26px)/1.15 var(--_font-display); color: var(--_ink); }
.message { margin: 0; font-size: 14px; font-weight: 700; color: var(--_muted); }
.machine[data-state="failed"] .message { color: var(--_danger); }
.lamp { flex: none; display: inline-flex; align-items: center; gap: 7px; background: #fff0c8; border: 2px solid #f2d991; border-radius: 30px; padding: 7px 12px; color: #87501a; font-size: 12px; font-weight: 900; }
.lamp i { width: 10px; height: 10px; border-radius: 50%; background: #b4a58c; }
.machine[data-state="running"] .lamp i { background: #ed7a38; box-shadow: 0 0 0 4px #ffe0c5; animation: blink .6s alternate infinite; }
.machine[data-state="finalizing"] .lamp i { background: #f2b33d; box-shadow: 0 0 0 4px #ffeab8; animation: blink .3s alternate infinite; }
.machine[data-state="completed"] .lamp { background: #dff3df; border-color: #9fd0a6; color: #22612f; }
.machine[data-state="completed"] .lamp i { background: #3f9a52; }
.machine[data-state="failed"] .lamp { background: #fde3df; border-color: #eba59d; color: #8d1d16; }
.machine[data-state="failed"] .lamp i { background: #d4483c; }
@keyframes blink { to { opacity: .3; } }
.scene { margin-top: 16px; background: #e6f4df; border: 2px solid #d3e8c8; border-radius: 15px; padding: 14px 14px 0; overflow: hidden; }
.stations { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(var(--stations, 4), 1fr); gap: 4px; }
.station { display: grid; justify-items: center; gap: 2px; text-align: center; color: #7a6c52; transition: .25s; }
.station .icon { width: 46px; height: 46px; border-radius: 13px; background: #fff; border: 2px solid #dbe8ce; display: grid; place-items: center; font-size: 22px; filter: grayscale(.85); opacity: .75; transition: .25s; }
.station b { font-size: 13px; font-weight: 900; }
.station small { font-size: 12px; font-weight: 700; }
.station.active .icon { filter: none; opacity: 1; background: #fff3bc; border-color: #edb846; transform: translateY(-3px); box-shadow: 0 3px 0 #deb55c; }
.station.done .icon { filter: none; opacity: 1; background: #d4f0cc; border-color: #91c681; }
.station.active b, .station.done b { color: var(--_ink); }
.belt { height: 92px; margin: 13px -14px 0; position: relative; overflow: hidden;
  background: repeating-linear-gradient(135deg, #896a49 0 12px, #987755 12px 24px);
  border-top: 8px solid #ceb690; border-bottom: 8px solid #6f5236; }
.belt::before { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 34px, rgba(255,255,255,.09) 35px 37px); }
.machine[data-state="running"] .belt::before { animation: belt .5s linear infinite; }
@keyframes belt { to { background-position: 37px 0; } }
.rollers { position: absolute; inset: auto 0 -7px; height: 13px; background: radial-gradient(circle at 10px 7px, #4b382a 0 7px, transparent 7.5px) 0 0 / 42px 14px repeat-x; }
.belt-duck { position: absolute; z-index: 2; top: 6px; left: calc(var(--progress, 0) * 0.8%); --duck-preview-size: 82px; transition: left .12s linear, opacity .3s; }
.machine[data-state="idle"] .belt-duck { opacity: 0; }
.machine[data-state="completed"] .belt-duck { animation: hop .35s alternate 4; }
.machine[data-state="failed"] .belt-duck { animation: shake .12s alternate 6; }
@keyframes hop { to { transform: translateY(-14px) rotate(10deg); } }
@keyframes shake { from { transform: translateX(-4px) rotate(-4deg); } to { transform: translateX(4px) rotate(4deg); } }
.finish { position: absolute; right: 14px; top: 22px; font-size: 36px; z-index: 1; }
.footer { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 12px 18px; padding-top: 14px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
.actions button { min-height: 42px; border-radius: 11px; padding: 8px 14px; font-weight: 900; font-size: 14px; cursor: pointer; border: 2px solid var(--_line); background: #fff; color: var(--_ink); }
.actions button:hover { border-color: #e9a53e; }
.actions .primary { background: var(--_accent-strong); border-color: var(--_accent-strong); color: #fff; box-shadow: 0 4px 0 #84330f; }
.actions .primary:hover { background: #9e3d14; }
@media (max-width: 560px) {
  .machine { padding: 16px 14px; }
  .head { flex-direction: column-reverse; }
  .scene { padding: 12px 6px 0; }
  .station .icon { width: 38px; height: 38px; font-size: 18px; }
  .station small { display: none; }
  .belt { margin: 12px -6px 0; height: 80px; }
  .belt-duck { --duck-preview-size: 68px; }
  .footer { grid-template-columns: 1fr; }
  .actions { justify-content: stretch; }
  .actions button { flex: 1; }
}
`;

export class ProductionMachine extends DuckElement {
  static defaultTag = 'duck-production-machine';
  static observedAttributes = ['duration'];

  #engine;
  #els;

  constructor() {
    super();
    DuckPreview.define();
    ProductionProgress.define();
    this.#engine = new ProductionEngine();
    this.shadowRoot.innerHTML = `<style>${TOKENS_CSS}${CSS}</style>
      <section class="machine" part="machine" data-state="idle" aria-label="Máquina de fabricación" tabindex="-1">
        <div class="head">
          <div>
            <p class="tag">🏭 CADENA DE MONTAJE</p>
            <div class="title" part="title" role="heading" aria-level="2"></div>
            <p class="message" part="message"></p>
          </div>
          <span class="lamp" part="lamp"><i aria-hidden="true"></i><span class="lamp-text"></span></span>
        </div>
        <div class="scene">
          <ol class="stations" part="stations" aria-label="Estaciones"></ol>
          <div class="belt" aria-hidden="true">
            <duck-preview class="belt-duck"></duck-preview>
            <span class="finish">📦</span>
            <div class="rollers"></div>
          </div>
        </div>
        <div class="footer">
          <duck-production-progress part="progress"></duck-production-progress>
          <div class="actions" part="actions">
            <button type="button" class="cancel" hidden>⏹ Detener cinta</button>
            <button type="button" class="retry primary" hidden>↻ Reintentar</button>
            <button type="button" class="dismiss" hidden>Vaciar cinta</button>
          </div>
        </div>
        <p class="visually-hidden live" role="status" aria-live="polite"></p>
      </section>`;
    customElements.upgrade(this.shadowRoot);
    const $ = (selector) => this.shadowRoot.querySelector(selector);
    this.#els = {
      machine: $('.machine'), title: $('.title'), message: $('.message'), lamp: $('.lamp-text'),
      stations: $('.stations'), duck: $('.belt-duck'), progress: $('duck-production-progress'),
      cancel: $('.cancel'), retry: $('.retry'), dismiss: $('.dismiss'), live: $('.live'),
    };
    this.#els.cancel.addEventListener('click', () => this.cancel());
    this.#els.retry.addEventListener('click', () => { this.retry().catch(() => {}); });
    this.#els.dismiss.addEventListener('click', () => this.reset());
    this.#bindEngine();
    this.#renderStations();
    this.#renderState();
  }

  // ---------- Propiedades ----------

  /** Milisegundos que tarda la cinta (0–60000, por defecto 3000). */
  get duration() { return this.#engine.duration; }

  /** @throws {RangeError} si no es un número en rango. */
  set duration(value) {
    this.#engine.duration = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (this.getAttribute('duration') !== String(this.#engine.duration)) this.setAttribute('duration', String(this.#engine.duration));
  }

  /** Estado actual: idle, running, finalizing, completed, failed o cancelled. */
  get state() { return this.#engine.state; }
  /** Progreso actual (0–100). */
  get progress() { return this.#engine.progress; }
  /** Estación actual o null. */
  get stage() { return this.#engine.stage; }
  /** Estaciones de la cadena. */
  get stages() { return this.#engine.stages; }
  /** Diseño en fabricación (o el último fabricado). */
  get design() { return this.#engine.design; }
  /** true mientras fabrica. */
  get busy() { return this.#engine.busy; }
  /** Último error, o null. */
  get error() { return this.#engine.error; }

  // ---------- Métodos ----------

  /**
   * Fabrica un patito.
   * @param {object} design diseño válido.
   * @param {(design: object) => any} [task] tarea final (p. ej. guardar en servidor).
   * @returns {Promise<any>} resultado de la tarea. Se rechaza con ProductionError.
   */
  start(design, task) { return this.#engine.start(design, task); }

  /** Detiene la cinta (solo antes de empaquetar). @returns {boolean} */
  cancel() { return this.#engine.cancel(); }

  /** Repite la última fabricación fallida o cancelada. @returns {Promise<any>} */
  retry() { return this.#engine.retry(); }

  /** Vacía la cinta y vuelve a reposo. @returns {boolean} */
  reset() { return this.#engine.reset(); }

  /** Enfoca el primer botón visible de la máquina o, si no hay ninguno, la propia máquina. */
  focus(options) {
    const button = [this.#els.cancel, this.#els.retry, this.#els.dismiss].find((b) => !b.hidden);
    (button ?? this.#els.machine).focus(options);
  }

  attributeChangedCallback(name, _oldValue, newValue) {
    if (name !== 'duration' || newValue === null) return;
    try {
      this.duration = newValue;
    } catch {
      this.setAttribute('duration', String(this.#engine.duration));
    }
  }

  // ---------- Interno ----------

  #bindEngine() {
    const engine = this.#engine;
    engine.addEventListener('start', ({ detail }) => {
      this.#els.duck.design = detail.design;
      this.emit('production-start', { design: detail.design });
    });
    engine.addEventListener('progress', ({ detail }) => {
      this.#els.progress.value = detail.progress;
      this.#els.duck.style.setProperty('--progress', String(detail.progress));
      this.#syncStations(detail.stageIndex);
      this.emit('production-progress', { progress: detail.progress, stage: detail.stage });
    });
    engine.addEventListener('stagechange', ({ detail }) => {
      this.#renderState();
      this.#announce(`Estación ${detail.stageIndex + 1} de ${engine.stages.length}: ${detail.stage.label}.`);
      this.emit('production-stage', { index: detail.stageIndex, stage: detail.stage });
    });
    engine.addEventListener('statechange', ({ detail }) => {
      this.#renderState();
      this.emit('production-statechange', { state: detail.state, previousState: detail.previousState });
    });
    engine.addEventListener('complete', ({ detail }) => {
      this.#announce(`Fabricación completada: ${detail.design.name}.`);
      this.emit('production-complete', { design: detail.design, result: detail.result });
    });
    engine.addEventListener('fail', ({ detail }) => {
      this.#announce(`Error de fabricación: ${detail.error.message}`);
      this.emit('production-error', { design: detail.design, error: detail.error, message: detail.error.message });
    });
    engine.addEventListener('cancel', ({ detail }) => {
      this.#announce('Fabricación detenida.');
      this.emit('production-cancel', { design: detail.design, progress: detail.progress });
    });
  }

  #renderStations() {
    const { stages } = this.#engine;
    this.#els.stations.style.setProperty('--stations', String(stages.length));
    this.#els.stations.replaceChildren(...stages.map((stage, index) => {
      const item = document.createElement('li');
      item.className = 'station';
      item.dataset.index = String(index);
      item.innerHTML = '<span class="icon" aria-hidden="true"></span><b></b><small></small>';
      item.querySelector('.icon').textContent = stage.icon ?? '⚙️';
      item.querySelector('b').textContent = stage.label;
      item.querySelector('small').textContent = stage.detail ?? '';
      return item;
    }));
  }

  #syncStations(activeIndex) {
    const finished = this.#engine.state === ProductionState.COMPLETED || this.#engine.state === ProductionState.FINALIZING;
    for (const item of this.#els.stations.children) {
      const index = Number(item.dataset.index);
      const done = index < activeIndex || (finished && index <= activeIndex);
      const active = !done && index === activeIndex;
      item.classList.toggle('done', done);
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    }
  }

  #renderState() {
    const engine = this.#engine;
    const { state } = engine;
    const name = engine.design?.name ?? 'Tu patito';
    const texts = {
      idle: ['La cinta está lista', 'Diseña tu patito y pon en marcha la fábrica.'],
      running: [engine.stage?.title ?? '¡Arranca la cinta!', engine.stage?.message ?? ''],
      finalizing: ['Empaquetando…', `Guardando a ${name} en el estanque.`],
      completed: ['¡Fabricación completada!', `${name} ha salido de la línea. ¡Cuac!`],
      failed: ['¡Atasco en la máquina!', engine.error?.message ?? 'Algo ha fallado.'],
      cancelled: ['Cinta detenida', `${name} se quedó a medias. Puedes reintentarlo o vaciar la cinta.`],
    };
    const [title, message] = texts[state];
    this.#els.machine.dataset.state = state;
    this.#els.machine.setAttribute('aria-busy', String(engine.busy));
    this.#els.title.textContent = title;
    this.#els.message.textContent = message;
    this.#els.lamp.textContent = LAMP_TEXT[state];
    this.#els.progress.status = state;
    this.#syncStations(engine.stageIndex);

    // Se guarda el botón con foco ANTES de ocultar nada: el navegador lo libera al ocultarlo.
    const buttons = [this.#els.cancel, this.#els.retry, this.#els.dismiss];
    const focused = buttons.find((button) => button === this.shadowRoot.activeElement);
    this.#els.cancel.hidden = state !== ProductionState.RUNNING;
    this.#els.retry.hidden = !engine.canRetry;
    this.#els.dismiss.hidden = !(state === ProductionState.FAILED || state === ProductionState.CANCELLED || state === ProductionState.COMPLETED);
    if (focused?.hidden) {
      // El botón con foco ha desaparecido: se mueve el foco al siguiente botón visible.
      const next = [this.#els.retry, this.#els.cancel, this.#els.dismiss].find((button) => !button.hidden);
      (next ?? this.#els.machine).focus();
    }
  }

  #announce(text) {
    this.#els.live.textContent = text;
  }
}

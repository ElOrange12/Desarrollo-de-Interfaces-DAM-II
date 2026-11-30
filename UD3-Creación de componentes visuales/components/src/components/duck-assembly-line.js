/**
 * <duck-assembly-line>: cadena de montaje de juguetes. Un patito avanza sobre la cinta
 * transportadora y una máquina le va añadiendo piezas, de la masa sin forma al patito terminado.
 * Es presentacional: cuándo se añade cada pieza lo decide quien lo usa.
 * @module components/duck-assembly-line
 */
import { DUCK_STAGES, FINAL_STAGE } from '../core/duck-svg.js';
import { DuckElement, TOKENS_CSS, playAnimation, prefersReducedMotion } from './base-element.js';
import { DuckPreview } from './duck-preview.js';

const MOVE_MS = 1100;
const PRESS_MS = 620;
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, prefersReducedMotion() ? 0 : ms); });

const CSS = `
:host { display: block; --_duck: var(--assembly-duck-size, 230px);
  --_brushed: repeating-linear-gradient(0deg, rgba(255, 255, 255, .045) 0 1px, rgba(0, 0, 0, .035) 1px 2px, transparent 2px 4px);
  --_hazard: repeating-linear-gradient(-45deg, var(--_accent) 0 10px, #1b1f24 10px 20px);
  --_rivet: radial-gradient(circle, #c9cfd4 0 2px, #6b747c 2.5px 3px, transparent 3.5px); }

/* Nave de la fábrica: paneles de chapa de acero con juntas verticales y remaches. */
.scene { position: relative; height: calc(var(--_duck) + 210px); overflow: hidden; border: 1px solid #14171b; border-radius: 8px;
  background:
    radial-gradient(circle at 12px 14px, #8b959f 0 2px, #3a4148 2.5px 3px, transparent 3.5px) 0 0 / 160px 100%,
    linear-gradient(90deg, rgba(0, 0, 0, .35) 0 1px, rgba(255, 255, 255, .06) 1px 2px, transparent 2px) 0 0 / 160px 100%,
    var(--_brushed),
    radial-gradient(ellipse at 50% 30%, #4a535c, #2a3036 70%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .08), 0 8px 24px rgba(0, 0, 0, .45); }

/* Máquina de montaje: carcasa de acero con franja de señalización y baliza naranja. */
.machine { position: absolute; z-index: 2; left: 50%; top: 34px; width: 200px; transform: translateX(-50%); display: grid; justify-items: center; }
.hopper { position: relative; width: 200px; height: 78px; border-radius: 6px; border: 1px solid #0f1215;
  background: var(--_brushed), linear-gradient(180deg, #4a535c, #2a3036);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .15), inset 0 -2px 0 rgba(0, 0, 0, .4), 0 10px 24px rgba(0, 0, 0, .45); display: grid; place-items: center; }
.hopper::before { content: ''; position: absolute; inset: 0 0 auto; height: 6px; border-radius: 6px 6px 0 0; background: var(--_hazard); }
.hopper::after { content: ''; position: absolute; inset: 12px 8px 8px; pointer-events: none;
  background: var(--_rivet) 0 0 / 7px 7px no-repeat, var(--_rivet) 100% 0 / 7px 7px no-repeat, var(--_rivet) 0 100% / 7px 7px no-repeat, var(--_rivet) 100% 100% / 7px 7px no-repeat; }
/* Pantalla LCD con texto ámbar */
.screen { display: flex; align-items: center; gap: 8px; padding: 4px 12px; border-radius: 3px; background: #0b0d10; color: #ff9a4d;
  font: 600 12px/1.2 var(--_font-mono); letter-spacing: .08em; text-transform: uppercase; white-space: nowrap;
  text-shadow: 0 0 6px rgba(255, 122, 31, .6); box-shadow: inset 0 2px 4px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .08); }
.screen .icon { display: none; }
/* Baliza: apagada en reposo, naranja al trabajar, roja en un atasco. */
.lamp { position: absolute; z-index: 1; top: -9px; right: 16px; width: 18px; height: 12px; border-radius: 9px 9px 2px 2px; border: 1px solid #0f1215;
  background: linear-gradient(#7a3a12, #4a2409); }
:host([status="working"]) .lamp, :host([status="done"]) .lamp { background: linear-gradient(#ffb070, #ff7a1f); box-shadow: 0 0 12px 4px rgba(255, 122, 31, .7); }
:host([status="working"]) .lamp { animation: beacon .5s steps(2) infinite; }
@keyframes beacon { 50% { filter: brightness(.6); box-shadow: 0 0 4px 1px rgba(255, 122, 31, .4); } }
.machine.jam .lamp { background: linear-gradient(#ff8a8a, #e11d1d); box-shadow: 0 0 12px 4px rgba(239, 68, 68, .7); animation: none; }
.machine.jam .hopper { animation: jam .08s 5 alternate; }
@keyframes jam { from { transform: translateX(-3px); } to { transform: translateX(3px); } }
/* Brazo: pistón cromado y boquilla de acero con punta naranja */
.arm { display: grid; justify-items: center; transform-origin: 50% 0; }
.piston { width: 18px; height: 26px; background: linear-gradient(90deg, #6b747c, #f3f5f6 40%, #b9c0c6 60%, #6b747c); box-shadow: 0 0 0 1px #2a3036; }
.nozzle { width: 58px; height: 24px; clip-path: polygon(0 0, 100% 0, 78% 100%, 22% 100%);
  background: linear-gradient(180deg, #5b646d 0 70%, var(--_accent) 70%); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .2); }

/* Suelo de chapa estriada, franja de seguridad y cinta de goma con rodillos */
.floor { position: absolute; inset: auto 0 0; height: 40px; border-top: 4px solid transparent; border-image: var(--_hazard) 1;
  background:
    linear-gradient(45deg, transparent 42%, rgba(255, 255, 255, .14) 47% 53%, transparent 58%) 0 0 / 14px 14px,
    linear-gradient(-45deg, transparent 42%, rgba(255, 255, 255, .14) 47% 53%, transparent 58%) 7px 7px / 14px 14px,
    linear-gradient(#3a4148, #262c32); }
.belt { position: absolute; z-index: 1; left: -10px; right: -10px; bottom: 34px; height: 40px; border-radius: 20px; border: 3px solid #0f1215;
  background: repeating-linear-gradient(90deg, #22272c 0 24px, #2c3238 24px 26px, #22272c 26px 52px);
  box-shadow: inset 0 3px 0 rgba(255, 255, 255, .08), 0 4px 10px rgba(0, 0, 0, .5); }
.belt::after { content: ''; position: absolute; inset: auto 20px -14px; height: 12px;
  background: radial-gradient(circle at 10px 6px, #c9cfd4 0 2px, #6b747c 2.5px 5px, #1b1f24 5.5px 6px, transparent 6.5px) 0 0 / 46px 12px repeat-x; }
.scene.moving .belt, :host([status="working"]) .belt { animation: belt .5s linear infinite; }
@keyframes belt { to { background-position: 52px 0; } }
.rider { position: absolute; z-index: 3; bottom: 64px; left: 50%; transform: translateX(-50%); --duck-preview-size: var(--_duck);
  transition: left ${MOVE_MS}ms cubic-bezier(.45, .05, .35, 1); }
.rider.no-transition { transition: none; }
.rider[data-pos="start"] { left: -40%; }
.rider[data-pos="end"] { left: 140%; }
.scene.moving .rider duck-preview { animation: sway .3s alternate infinite; }
@keyframes sway { from { transform: rotate(-2deg); } to { transform: rotate(2deg); } }
/* Foco naranja sobre el patito terminado */
.glow { position: absolute; inset: 4% 0 0; border-radius: 50%; background: radial-gradient(rgba(255, 150, 70, .45), transparent 66%); opacity: 0; transition: opacity .5s; }
:host([status="done"]) .glow { opacity: 1; }
.tag { position: absolute; z-index: 4; left: 50%; top: 42%; padding: 5px 12px; border-radius: 3px; border: 1px solid #0f1215; border-left: 4px solid var(--_accent);
  background: #14171b; color: #ff9a4d; font: 600 13px/1.2 var(--_font-mono); letter-spacing: .06em; text-transform: uppercase; white-space: nowrap;
  transform: translate(-50%, 0); opacity: 0; pointer-events: none; box-shadow: 0 6px 14px rgba(0, 0, 0, .5); }
.tag.show { animation: tag 1.2s ease-out both; }
@keyframes tag { 0% { opacity: 0; transform: translate(-50%, 6px); } 20% { opacity: 1; transform: translate(-50%, 0); } 75% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -16px); } }

/* Fases: indicadores del cuadro de mando */
.steps { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 16px 0 0; padding: 0; }
.step { display: flex; align-items: center; gap: 7px; padding: 3px 10px 3px 4px; border-radius: 4px; border: 1px solid #0f1215;
  background: linear-gradient(180deg, #3a4148, #23292f); color: #9aa4ad; font: 600 12px/1.2 var(--_font-mono); text-transform: uppercase; letter-spacing: .04em;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .08); transition: .3s; }
.step .dot { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: #14171b; color: #8b959f; font: 700 11px/1 var(--_font-mono);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, .7); }
.step[data-state="done"] { color: #e6e9ec; }
.step[data-state="done"] .dot { background: #5b646d; color: #fff; }
.step[data-state="next"] { border-color: #8a3507; color: #fff; background: linear-gradient(180deg, #e8620c, #b3460a); }
.step[data-state="next"] .dot { background: #fff; color: #b3460a; box-shadow: 0 0 8px rgba(255, 180, 120, .9); }

.stage { display: contents; }
.console { display: none; }

/* ---------- Pantalla completa (atributo fill) ----------
   La línea ocupa toda la altura de su contenedor. El panel de la máquina crece para alojar
   lo que se ponga en slot="panel" (por ejemplo, un ejercicio) y el patito usa el espacio que queda. */
:host([fill]) { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; }
:host([fill]) .scene { flex: 1; min-height: 0; height: auto; display: flex; flex-direction: column; align-items: center; padding: 50px 12px 80px; }
:host([fill]) .machine { position: relative; left: auto; top: auto; transform: none; width: min(780px, 100%); flex: none; }
:host([fill]) .hopper { width: 100%; height: auto; min-height: 60px; padding: 24px 12px 12px; }
:host([fill]) .screen { position: absolute; top: -13px; left: 50%; transform: translateX(-50%); border: 1px solid #48515a; }
:host([fill]) .lamp { top: -11px; right: 22px; }
:host([fill]) .hopper::after { inset: 13px 5px 5px; }
:host([fill]) .console.filled { display: block; width: 100%; padding: 14px 16px; border-radius: 4px; border: 1px solid #0f1215;
  background: var(--_brushed), linear-gradient(180deg, #f3f5f6, #d3d8dc);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), inset 0 -1px 0 rgba(0, 0, 0, .15); }
:host([fill]) .stage { display: block; position: relative; flex: 1; width: 100%; min-height: 90px; container-type: size; }
:host([fill]) .rider { bottom: -4px; --duck-preview-size: min(118cqh, 62cqw, 440px); }
:host([fill]) .piston { height: clamp(26px, 100vh - 820px, 120px); } /* en pantallas altas el brazo baja más */
:host([fill]) .tag { top: 18%; }
:host([fill]) .steps { position: absolute; z-index: 5; left: 0; right: 0; bottom: 7px; margin: 0; padding: 0 8px; }

@media (max-width: 640px) {
  :host([fill]) .scene { padding: 42px 8px 80px; border-radius: 0; border-width: 0; }
  :host([fill]) .hopper { width: 100%; height: auto; padding: 22px 8px 8px; }
  :host([fill]) .console.filled { padding: 10px; }
}
@media (max-width: 640px) {
  :host { --_duck: var(--assembly-duck-size, 160px); }
  .scene { height: calc(var(--_duck) + 215px); border-radius: 6px; }
  .machine { width: 160px; } .hopper { width: 160px; height: 64px; }
  .screen { font-size: 11px; padding: 4px 9px; }
  .step { font-size: 11px; padding: 3px 8px 3px 4px; } .step .dot { width: 18px; height: 18px; font-size: 10px; }
  .step:not([data-state="next"]) .label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
}
`;

export class AssemblyLine extends DuckElement {
  static defaultTag = 'duck-assembly-line';
  static observedAttributes = ['stage', 'status'];

  #stage = 0;
  #busy = false;
  #hasDuck = false;
  #els;

  constructor() {
    super();
    DuckPreview.define();
    this.shadowRoot.innerHTML = `<style>${TOKENS_CSS}${CSS}</style>
      <div class="scene" part="scene">
        <div class="machine" part="machine">
          <div class="hopper" part="panel"><span class="lamp" aria-hidden="true"></span><span class="screen" aria-hidden="true"><span class="icon"></span><span class="text"></span></span><div class="console"><slot name="panel"></slot></div></div>
          <div class="arm" aria-hidden="true"><span class="piston"></span><span class="nozzle"></span></div>
        </div>
        <div class="floor" aria-hidden="true"></div>
        <div class="belt" part="belt" aria-hidden="true"></div>
        <div class="stage">
          <div class="rider" part="rider" data-pos="center">
            <span class="glow" aria-hidden="true"></span>
            <duck-preview stage="0"></duck-preview>
          </div>
          <span class="tag" aria-hidden="true"></span>
        </div>
      </div>
      <ol class="steps" part="steps" aria-label="Fases de fabricación"></ol>
      <p class="visually-hidden live" role="status" aria-live="polite"></p>`;
    customElements.upgrade(this.shadowRoot);
    const $ = (selector) => this.shadowRoot.querySelector(selector);
    this.#els = {
      scene: $('.scene'), machine: $('.machine'), arm: $('.arm'), screenIcon: $('.screen .icon'), screenText: $('.screen .text'),
      rider: $('.rider'), duck: $('duck-preview'), tag: $('.tag'), steps: $('.steps'), live: $('.live'),
    };
    const slot = this.shadowRoot.querySelector('slot[name="panel"]');
    slot.addEventListener('slotchange', () => {
      this.shadowRoot.querySelector('.console').classList.toggle('filled', slot.assignedElements().length > 0);
    });
    this.#els.steps.replaceChildren(...DUCK_STAGES.map((stage) => {
      const item = document.createElement('li');
      item.className = 'step';
      item.setAttribute('part', 'step');
      item.innerHTML = '<span class="dot" aria-hidden="true"></span><span class="label"></span><span class="visually-hidden state"></span>';
      item.querySelector('.label').textContent = stage.label;
      item.dataset.icon = stage.icon;
      return item;
    }));
    this.#sync();
  }

  // ---------- Propiedades ----------

  /** Diseño del patito que se está fabricando (ver DuckPreview.design). */
  get design() { return this.#els.duck.design; }
  set design(value) { this.#els.duck.design = value; }

  /**
   * Fase actual (0 masa … 5 terminado). Cambiarla directamente no anima la máquina;
   * para eso, usa advance().
   */
  get stage() { return this.#stage; }
  set stage(value) {
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (!Number.isInteger(number) || number < 0 || number > FINAL_STAGE) {
      throw new RangeError(`stage debe ser un entero entre 0 y ${FINAL_STAGE}.`);
    }
    this.#setStage(number, { announce: false });
  }

  /** Estado visual: idle, working (la máquina trabaja) o done (patito terminado). */
  get status() { return this.getAttribute('status') ?? 'idle'; }

  /** true mientras hay una animación de montaje o de cinta en curso. */
  get busy() { return this.#busy; }

  /** true si el patito está terminado. */
  get complete() { return this.#stage === FINAL_STAGE; }

  /** Fases de fabricación (copia). */
  get stages() { return DUCK_STAGES.map((stage) => ({ ...stage })); }

  // ---------- Métodos ----------

  /**
   * La máquina baja, añade la siguiente pieza y vuelve a subir.
   * @returns {Promise<number>} la nueva fase (no hace nada si ya está terminado).
   */
  async advance() {
    if (this.#stage >= FINAL_STAGE) return this.#stage;
    this.#busy = true;
    this.setAttribute('status', 'working');
    // La animación es decorativa: el ritmo lo marcan temporizadores, que siempre terminan
    // (las promesas de Web Animations pueden quedarse esperando en pestañas en segundo plano).
    playAnimation(this.#els.arm, [
      { transform: 'translateY(0) scaleY(1)' },
      { transform: 'translateY(34px) scaleY(1.5)', offset: 0.45 },
      { transform: 'translateY(30px) scaleY(1.4)', offset: 0.6 },
      { transform: 'translateY(0) scaleY(1)' },
    ], { duration: PRESS_MS, easing: 'ease-in-out' });
    await wait(PRESS_MS * 0.45);
    this.#setStage(this.#stage + 1, { announce: true });
    this.#sparkle();
    await wait(PRESS_MS * 0.75);
    this.#busy = false;
    this.setAttribute('status', this.complete ? 'done' : 'idle');
    return this.#stage;
  }

  /**
   * Saca el patito actual por la derecha y trae una masa nueva por la izquierda.
   * @param {object} design diseño del nuevo patito (ver DuckPreview.design)
   * @returns {Promise<void>}
   */
  async nextDuck(design) {
    const { rider, scene } = this.#els;
    this.#busy = true;
    scene.classList.add('moving');
    this.setAttribute('status', 'idle');
    if (this.#hasDuck) {
      rider.dataset.pos = 'end';
      await wait(MOVE_MS);
    }
    rider.classList.add('no-transition');
    rider.dataset.pos = 'start';
    this.#els.duck.design = design;
    this.#setStage(0, { announce: false });
    void rider.offsetWidth; // aplica la posición inicial sin transición
    rider.classList.remove('no-transition');
    rider.dataset.pos = 'center';
    this.#hasDuck = true;
    this.#els.live.textContent = 'Llega una masa nueva a la cinta.';
    await wait(MOVE_MS);
    scene.classList.remove('moving');
    this.#busy = false;
    this.emit('duck-arrive', { design: this.design });
  }

  /** Atasco: la máquina tiembla y su luz se pone roja (por ejemplo, tras un fallo). */
  jam() {
    const { machine } = this.#els;
    machine.classList.remove('jam');
    void machine.offsetWidth;
    machine.classList.add('jam');
    setTimeout(() => machine.classList.remove('jam'), 700);
  }

  /** Resalta el patito terminado y lo hace saltar. @returns {Promise<void>} */
  celebrate() {
    this.#sparkle();
    return this.#els.duck.celebrate();
  }

  // ---------- Ciclo de vida ----------

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || newValue === null) return;
    if (name === 'stage') {
      try {
        this.stage = newValue;
      } catch {
        this.setAttribute('stage', String(this.#stage));
      }
    } else if (name === 'status' && !['idle', 'working', 'done'].includes(newValue)) {
      this.setAttribute('status', 'idle');
    }
  }

  // ---------- Interno ----------

  #setStage(stage, { announce }) {
    const changed = stage !== this.#stage;
    this.#stage = stage;
    if (this.getAttribute('stage') !== String(stage)) this.setAttribute('stage', String(stage));
    this.#els.duck.stage = stage;
    this.#sync();
    if (!changed) return;
    const info = DUCK_STAGES[stage];
    if (announce) {
      const text = stage === FINAL_STAGE ? 'Patito terminado' : `+ ${info.label}`;
      this.#els.live.textContent = stage === FINAL_STAGE ? '¡Patito terminado!' : `Pieza añadida: ${info.label.toLowerCase()}.`;
      this.#showTag(text);
    }
    this.emit('stage-change', { stage, info: { ...info } });
  }

  #sync() {
    const next = this.#stage + 1;
    [...this.#els.steps.children].forEach((item, index) => {
      const state = index <= this.#stage ? 'done' : index === next ? 'next' : 'pending';
      item.dataset.state = state;
      item.querySelector('.dot').textContent = state === 'done' ? '✓' : String(index);
      item.querySelector('.state').textContent = { done: ': hecho', next: ': siguiente', pending: ': pendiente' }[state];
    });
    const upcoming = DUCK_STAGES[next];
    this.#els.screenIcon.textContent = upcoming ? upcoming.icon : '';
    this.#els.screenText.textContent = upcoming ? `Siguiente: ${upcoming.label}` : 'Terminado';
  }

  #sparkle() {
    const { rider } = this.#els;
    rider.classList.remove('sparkle');
    void rider.offsetWidth; // reinicia la animación CSS
    rider.classList.add('sparkle');
  }

  #showTag(text) {
    const { tag } = this.#els;
    tag.textContent = text;
    tag.classList.remove('show');
    void tag.offsetWidth;
    tag.classList.add('show');
  }
}

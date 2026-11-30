/**
 * <duck-conveyor>: cinta transportadora que recorre las estaciones de la fábrica.
 * El patito viaja sobre la cinta hasta la estación actual. Es presentacional:
 * qué estación toca lo decide quien lo usa (por ejemplo, con FactoryFlow).
 * @module components/duck-conveyor
 */
import { FACTORY_STATIONS } from '../core/factory-flow.js';
import { DuckElement, TOKENS_CSS, playAnimation, prefersReducedMotion } from './base-element.js';
import { DuckPreview } from './duck-preview.js';

const STATUSES = Object.freeze(['idle', 'working', 'done']);
const MOVE_MS = 900;

const CSS = `
:host { display: block; }
.factory { position: relative; overflow: hidden; border: 4px solid #fff; border-radius: 24px;
  background: linear-gradient(180deg, #e3f3f8 0 62%, #d3ead6 62%);
  box-shadow: 0 6px 0 #a6d5c3, 0 14px 28px rgba(60, 110, 90, .16); padding-top: 16px; }
.wall { position: absolute; inset: 0 0 auto; height: 62%; pointer-events: none; }
.pipe { position: absolute; left: 4%; right: 4%; top: 40px; height: 12px; border-radius: 6px; background: #c9dde3; box-shadow: inset 0 -3px 0 #b3cdd5; }
.pipe::before, .pipe::after { content: ''; position: absolute; top: -4px; width: 8px; height: 20px; border-radius: 3px; background: #b3cdd5; }
.pipe::before { left: 30%; } .pipe::after { right: 30%; }
.gear { position: absolute; font-size: 26px; opacity: .35; animation: spin 7s linear infinite; }
.g1 { left: 2%; top: 8px; } .g2 { right: 2%; top: 22px; font-size: 20px; animation-direction: reverse; }
@keyframes spin { to { transform: rotate(360deg); } }

.stations { position: relative; z-index: 2; list-style: none; margin: 0; padding: 0 1%;
  display: grid; grid-template-columns: repeat(var(--n, 6), minmax(0, 1fr)); }
.station { display: grid; justify-items: center; }
.station button { display: grid; justify-items: center; gap: 4px; width: 100%; padding: 6px 2px 4px; border: 0; background: none;
  border-radius: 14px; cursor: pointer; color: var(--_muted); transition: transform .2s; }
.station button:disabled { cursor: default; }
.station button:not(:disabled):hover { transform: translateY(-3px); }
.box { position: relative; display: grid; place-items: center; width: 62px; height: 58px; font-size: 28px;
  background: #fff; border: 3px solid #e2cfa4; border-radius: 16px 16px 8px 8px; box-shadow: 0 4px 0 #d6bf8f; transition: .25s; }
.box::before { content: ''; position: absolute; top: -9px; left: 50%; width: 14px; height: 9px; transform: translateX(-50%);
  background: #b4a58c; border-radius: 4px 4px 0 0; transition: .25s; }
.badge { position: absolute; top: -10px; right: -10px; display: grid; place-items: center; min-width: 24px; height: 24px; padding: 0 4px;
  border-radius: 99px; background: #fff; border: 2px solid #e2cfa4; color: var(--_muted); font: 900 12px/1 var(--_font-display); }
.name { font-size: 13px; font-weight: 900; line-height: 1.2; text-align: center; }
.pointer { height: 14px; font-size: 13px; line-height: 14px; color: var(--_accent-strong); opacity: 0; }

.station[data-state="done"] .box { background: #e2f5dc; border-color: #91c681; box-shadow: 0 4px 0 #8fbf80; }
.station[data-state="done"] .badge { background: #3f9a52; border-color: #3f9a52; color: #fff; }
.station[data-state="done"] .name { color: #2f6a35; }
.station[data-state="active"] .box { background: #fff3bc; border-color: #edb846; box-shadow: 0 4px 0 #deb55c, 0 0 0 6px rgba(255, 201, 90, .35); transform: translateY(-4px) scale(1.06); }
.station[data-state="active"] .box::before { background: #ed7a38; box-shadow: 0 0 10px 3px rgba(237, 122, 56, .6); animation: lamp .7s alternate infinite; }
.station[data-state="active"] .badge { background: var(--_accent-strong); border-color: var(--_accent-strong); color: #fff; }
.station[data-state="active"] .name { color: var(--_ink); }
.station[data-state="active"] .pointer { opacity: 1; animation: point .6s alternate infinite; }
.station[data-state="locked"] .box { filter: grayscale(1); opacity: .6; }
.station[data-state="locked"] .name { opacity: .75; }
@keyframes lamp { to { opacity: .4; } }
@keyframes point { to { transform: translateY(3px); } }
:host([status="working"]) .station[data-state="active"] .box { animation: rumble .12s alternate infinite; }
@keyframes rumble { from { transform: translateY(-4px) rotate(-2deg) scale(1.06); } to { transform: translateY(-4px) rotate(2deg) scale(1.06); } }

.belt { position: relative; height: 100px; margin-top: 6px; overflow: hidden;
  background: repeating-linear-gradient(135deg, #896a49 0 12px, #987755 12px 24px);
  border-top: 8px solid #ceb690; border-bottom: 8px solid #6f5236; }
.belt::before { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 34px, rgba(255,255,255,.1) 35px 37px); }
.factory.moving .belt::before, :host([status="working"]) .belt::before { animation: belt .45s linear infinite; }
@keyframes belt { to { background-position: 37px 0; } }
.rollers { position: absolute; inset: auto 0 -7px; height: 13px; background: radial-gradient(circle at 10px 7px, #4b382a 0 7px, transparent 7.5px) 0 0 / 42px 14px repeat-x; }
.marks { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(var(--n, 6), 1fr); pointer-events: none; }
.marks span { border-right: 3px dashed rgba(255, 233, 190, .25); }
.marks span:last-child { border-right: 0; }
.rider { position: absolute; z-index: 3; top: 2px; left: calc((var(--i, 0) + .5) / var(--n, 6) * 100%); transform: translateX(-50%);
  --duck-preview-size: 96px; transition: left ${MOVE_MS}ms cubic-bezier(.45, .05, .35, 1); }
.factory.moving .rider duck-preview { animation: waddle .22s alternate infinite; }
:host([status="working"]) .rider duck-preview { animation: shake .1s alternate infinite; }
@keyframes waddle { from { transform: rotate(-6deg) translateY(0); } to { transform: rotate(6deg) translateY(-4px); } }
@keyframes shake { from { transform: translateX(-2px); } to { transform: translateX(2px); } }
.sparkles { position: absolute; inset: -20px; pointer-events: none; }
.sparkles span { position: absolute; font-size: 18px; opacity: 0; }
.rider.sparkle .sparkles span { animation: sparkle .9s ease-out both; }
.sparkles span:nth-child(1) { left: 6%; top: 18%; animation-delay: 0s; }
.sparkles span:nth-child(2) { right: 4%; top: 8%; animation-delay: .1s; }
.sparkles span:nth-child(3) { left: 46%; top: -10%; animation-delay: .2s; }
.sparkles span:nth-child(4) { right: 14%; bottom: 10%; animation-delay: .15s; }
@keyframes sparkle { 0% { opacity: 0; transform: scale(.3); } 40% { opacity: 1; transform: scale(1.2); } 100% { opacity: 0; transform: scale(.8) translateY(-12px); } }
:host([status="done"]) .rider .glow { opacity: 1; }
.glow { position: absolute; inset: 12% 8% 0; border-radius: 50%; background: radial-gradient(rgba(255, 224, 110, .75), transparent 70%); opacity: 0; transition: opacity .4s; }

@media (max-width: 640px) {
  .box { width: 46px; height: 44px; font-size: 21px; border-radius: 12px 12px 7px 7px; }
  .badge { min-width: 20px; height: 20px; font-size: 11px; top: -8px; right: -8px; }
  .name { font-size: 11px; }
  .belt { height: 80px; }
  .rider { --duck-preview-size: 72px; }
  .pipe { top: 30px; height: 9px; }
}
@media (max-width: 480px) {
  .station:not([data-state="active"]) .name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .station[data-state="active"] .name { white-space: nowrap; }
}
`;

export class ConveyorBelt extends DuckElement {
  static defaultTag = 'duck-conveyor';
  static observedAttributes = ['current', 'reached', 'locked', 'status', 'label'];

  #stations = FACTORY_STATIONS;
  #current = 0;
  #reached = 0;
  #moving = false;
  #moveTimer = null;
  #els;

  constructor() {
    super();
    DuckPreview.define();
    this.shadowRoot.innerHTML = `<style>${TOKENS_CSS}${CSS}</style>
      <div class="factory" part="factory">
        <div class="wall" aria-hidden="true">
          <span class="pipe"></span>
          <span class="gear g1">⚙️</span><span class="gear g2">⚙️</span>
        </div>
        <ol class="stations" part="stations" aria-label="Estaciones de la fábrica"></ol>
        <div class="belt" part="belt">
          <div class="marks" aria-hidden="true"></div>
          <div class="rider" part="rider">
            <span class="glow" aria-hidden="true"></span>
            <duck-preview></duck-preview>
            <span class="sparkles" aria-hidden="true"><span>✨</span><span>⭐</span><span>✨</span><span>🌟</span></span>
          </div>
          <div class="rollers" aria-hidden="true"></div>
        </div>
        <p class="visually-hidden live" role="status" aria-live="polite"></p>
      </div>`;
    customElements.upgrade(this.shadowRoot);
    const $ = (selector) => this.shadowRoot.querySelector(selector);
    this.#els = { factory: $('.factory'), list: $('.stations'), marks: $('.marks'), rider: $('.rider'), duck: $('duck-preview'), live: $('.live') };
    this.#els.list.addEventListener('click', (event) => {
      const button = event.target.closest?.('button');
      if (!button || button.disabled) return;
      const index = Number(button.dataset.index);
      this.emit('station-select', { index, station: { ...this.#stations[index] } });
    });
    this.#renderStations();
  }

  // ---------- Propiedades ----------

  /** Estaciones `{ id, label, icon? }` (por defecto, las de la fábrica). Devuelve una copia. */
  get stations() { return this.#stations.map((station) => ({ ...station })); }

  /** @throws {TypeError} si no es una lista de al menos dos estaciones con id y label. */
  set stations(list) {
    if (!Array.isArray(list) || list.length < 2 || list.some((s) => !s || typeof s.id !== 'string' || typeof s.label !== 'string' || !s.label)) {
      throw new TypeError('stations debe ser una lista de al menos dos estaciones con id y label.');
    }
    this.#stations = Object.freeze(list.map((station) => Object.freeze({ ...station })));
    this.#current = Math.min(this.#current, list.length - 1);
    this.#reached = Math.min(Math.max(this.#reached, this.#current), list.length - 1);
    this.#renderStations();
  }

  /** Índice de la estación donde está el patito (0…n-1). Al cambiarlo, el patito viaja por la cinta. */
  get current() { return this.#current; }
  set current(value) {
    const index = this.#parseIndex('current', value);
    if (index === this.#current) return;
    this.#current = index;
    if (this.#reached < index) this.#reached = index;
    this.#reflect('current', index);
    this.#reflect('reached', this.#reached);
    this.#move();
  }

  /** Estación más lejana alcanzada: hasta ella se puede volver pulsando (nunca menor que current). */
  get reached() { return this.#reached; }
  set reached(value) {
    const index = Math.max(this.#parseIndex('reached', value), this.#current);
    this.#reached = index;
    this.#reflect('reached', index);
    this.#sync();
  }

  /** Bloquea la selección de estaciones (por ejemplo, mientras se fabrica). */
  get locked() { return this.hasAttribute('locked'); }
  set locked(value) { this.toggleAttribute('locked', Boolean(value)); }

  /** Estado de la estación actual: idle, working (la máquina trabaja) o done (brillo de éxito). */
  get status() { return STATUSES.includes(this.getAttribute('status')) ? this.getAttribute('status') : 'idle'; }
  set status(value) {
    if (!STATUSES.includes(value)) throw new RangeError(`status debe ser uno de: ${STATUSES.join(', ')}.`);
    this.setAttribute('status', value);
  }

  /** Diseño del patito que viaja en la cinta (ver DuckPreview.design). */
  get design() { return this.#els.duck.design; }
  set design(value) { this.#els.duck.design = value; }

  /** true mientras el patito se desplaza. */
  get moving() { return this.#moving; }

  // ---------- Métodos ----------

  /** Destellos y salto de celebración sobre la cinta. @returns {Promise<void>} */
  celebrate() {
    const { rider } = this.#els;
    rider.classList.remove('sparkle');
    void rider.offsetWidth; // reinicia la animación CSS
    rider.classList.add('sparkle');
    return this.#els.duck.celebrate();
  }

  // ---------- Ciclo de vida ----------

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === 'current' || name === 'reached') {
      if (newValue === null) return;
      try {
        this[name] = newValue;
      } catch {
        this.#reflect(name, name === 'current' ? this.#current : this.#reached);
      }
    } else if (name === 'status') {
      if (newValue !== null && !STATUSES.includes(newValue)) this.setAttribute('status', 'idle');
    } else if (name === 'label') {
      this.#els.list.setAttribute('aria-label', newValue?.trim() || 'Estaciones de la fábrica');
    } else if (name === 'locked') {
      this.#sync();
    }
  }

  disconnectedCallback() {
    clearTimeout(this.#moveTimer);
  }

  // ---------- Interno ----------

  #parseIndex(name, value) {
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (!Number.isInteger(number) || number < 0 || number >= this.#stations.length) {
      throw new RangeError(`${name} debe ser un entero entre 0 y ${this.#stations.length - 1}.`);
    }
    return number;
  }

  #reflect(name, value) {
    if (this.getAttribute(name) !== String(value)) this.setAttribute(name, String(value));
  }

  #renderStations() {
    const n = this.#stations.length;
    this.#els.factory.style.setProperty('--n', String(n));
    this.#els.marks.replaceChildren(...this.#stations.map(() => document.createElement('span')));
    this.#els.list.replaceChildren(...this.#stations.map((station, index) => {
      const item = document.createElement('li');
      item.className = 'station';
      item.setAttribute('part', 'station');
      item.innerHTML = '<button type="button"><span class="box" aria-hidden="true"><span class="icon"></span><span class="badge"></span></span><span class="name"></span><span class="pointer" aria-hidden="true">▼</span></button>';
      const button = item.querySelector('button');
      button.dataset.index = String(index);
      item.querySelector('.icon').textContent = station.icon ?? '⚙️';
      item.querySelector('.name').textContent = station.label;
      return item;
    }));
    this.#els.rider.style.setProperty('--i', String(this.#current));
    this.#sync();
  }

  #sync() {
    const items = [...this.#els.list.children];
    items.forEach((item, index) => {
      const station = this.#stations[index];
      let state = 'locked';
      if (index === this.#current) state = 'active';
      else if (index < this.#current) state = 'done';
      else if (index <= this.#reached) state = 'pending';
      item.dataset.state = state;
      const button = item.querySelector('button');
      const badge = item.querySelector('.badge');
      badge.textContent = state === 'done' ? '✓' : state === 'locked' ? '🔒' : String(index + 1);
      button.disabled = this.locked || index === this.#current || index > this.#reached;
      const stateText = { active: 'estación actual', done: 'completada', pending: 'visitada', locked: 'bloqueada' }[state];
      button.setAttribute('aria-label', `Estación ${index + 1} de ${this.#stations.length}: ${station.label}, ${stateText}`);
      if (state === 'active') item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
  }

  #move() {
    this.#sync();
    this.#els.rider.style.setProperty('--i', String(this.#current));
    const station = this.#stations[this.#current];
    this.#els.live.textContent = `El patito llega a la estación ${this.#current + 1} de ${this.#stations.length}: ${station.label}.`;
    clearTimeout(this.#moveTimer);
    const duration = prefersReducedMotion() ? 0 : MOVE_MS;
    this.#moving = duration > 0;
    this.#els.factory.classList.toggle('moving', this.#moving);
    this.#moveTimer = setTimeout(() => {
      this.#moving = false;
      this.#els.factory.classList.remove('moving');
      playAnimation(this.#els.list.children[this.#current]?.querySelector('.box'), [
        { transform: 'translateY(-4px) scale(1.06)' }, { transform: 'translateY(-10px) scale(1.14)' }, { transform: 'translateY(-4px) scale(1.06)' },
      ], { duration: 320 });
      this.emit('station-arrive', { index: this.#current, station: { ...station } });
    }, duration);
  }
}

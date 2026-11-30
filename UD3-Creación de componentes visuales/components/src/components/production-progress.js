/**
 * <duck-production-progress>: barra de progreso con estado.
 * Es puramente presentacional: no lanza eventos, solo reacciona a sus propiedades/atributos.
 * @module components/production-progress
 */
import { ProductionState } from '../core/production-engine.js';
import { DuckElement, TOKENS_CSS } from './base-element.js';

export const PROGRESS_STATUSES = Object.freeze(Object.values(ProductionState));

const STATUS_TEXT = Object.freeze({
  idle: 'En espera',
  running: 'Fabricando…',
  finalizing: 'Empaquetando…',
  completed: '¡Completado!',
  failed: 'Atasco',
  cancelled: 'Detenido',
});

const CSS = `
:host { display: block; }
.wrap { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 6px 12px; }
.track { height: 12px; border-radius: 99px; overflow: hidden; background: #f1e6cf; border: 1px solid #e0caa0; }
.bar { display: block; height: 100%; width: 0; border-radius: inherit; transition: width .12s linear, background-color .2s;
  background: repeating-linear-gradient(45deg, #ff9f37 0 9px, #ffc45a 9px 18px); background-size: 25px 25px; }
:host([status="running"]) .bar { animation: stripes .6s linear infinite; }
:host([status="finalizing"]) .bar { background: repeating-linear-gradient(45deg, #f2b33d 0 9px, #ffd77a 9px 18px); animation: stripes .4s linear infinite; }
:host([status="completed"]) .bar { background: #4fa463; }
:host([status="failed"]) .bar { background: #d4483c; }
:host([status="cancelled"]) .bar { background: #b4a58c; }
@keyframes stripes { to { background-position: 25px 0; } }
.percent { font: 900 15px var(--_font-display); min-width: 3.2em; text-align: right; font-variant-numeric: tabular-nums; }
.status { grid-column: 1 / -1; margin: 0; font-size: 13px; font-weight: 800; color: var(--_muted); }
:host([status="completed"]) .status { color: var(--_success); }
:host([status="failed"]) .status { color: var(--_danger); }
`;

export class ProductionProgress extends DuckElement {
  static defaultTag = 'duck-production-progress';
  static observedAttributes = ['value', 'status', 'label'];

  #value = 0;
  #status = ProductionState.IDLE;
  #label = 'Progreso de fabricación';
  #track;
  #bar;
  #percent;
  #statusText;

  constructor() {
    super();
    this.shadowRoot.innerHTML = `<style>${TOKENS_CSS}${CSS}</style>`
      + '<div class="wrap" part="wrap">'
      + '<div class="track" part="track" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span class="bar" part="bar"></span></div>'
      + '<b class="percent" part="percent" aria-hidden="true">0%</b>'
      + '<p class="status" part="status" aria-hidden="true"></p>'
      + '</div>';
    this.#track = this.shadowRoot.querySelector('.track');
    this.#bar = this.shadowRoot.querySelector('.bar');
    this.#percent = this.shadowRoot.querySelector('.percent');
    this.#statusText = this.shadowRoot.querySelector('.status');
    this.#render();
  }

  /** Porcentaje 0–100. Los valores fuera de rango se recortan y se redondean. */
  get value() { return this.#value; }

  /** @throws {TypeError} si no es un número finito. */
  set value(value) {
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (typeof number !== 'number' || !Number.isFinite(number)) throw new TypeError(`value debe ser un número (recibido: ${value}).`);
    this.#value = Math.round(Math.min(100, Math.max(0, number)));
    this.#render();
  }

  /** Estado visual: idle, running, finalizing, completed, failed o cancelled. */
  get status() { return this.#status; }

  /** @throws {RangeError} si el estado no existe. */
  set status(value) {
    if (!PROGRESS_STATUSES.includes(value)) throw new RangeError(`status debe ser uno de: ${PROGRESS_STATUSES.join(', ')}.`);
    this.#status = value;
    if (this.getAttribute('status') !== value) this.setAttribute('status', value);
    this.#render();
  }

  /** Nombre accesible de la barra. */
  get label() { return this.#label; }
  set label(value) {
    if (typeof value !== 'string' || value.trim() === '') throw new TypeError('label debe ser un texto no vacío.');
    this.#label = value.trim();
    this.#render();
  }

  /** Texto del estado actual («Fabricando…», «¡Completado!», …). */
  get statusText() { return STATUS_TEXT[this.#status]; }

  /** Vuelve a 0 % y estado idle. */
  reset() {
    this.#value = 0;
    this.status = ProductionState.IDLE;
  }

  attributeChangedCallback(name, _oldValue, newValue) {
    try {
      if (name === 'value') this.value = newValue ?? 0;
      else if (name === 'status') this.status = newValue ?? ProductionState.IDLE;
      else if (name === 'label') this.label = newValue ?? 'Progreso de fabricación';
    } catch {
      // Atributo inválido: se ignora y se mantiene el último valor válido.
      if (name === 'status') this.setAttribute('status', this.#status);
    }
  }

  #render() {
    this.#bar.style.width = `${this.#value}%`;
    this.#percent.textContent = `${this.#value}%`;
    this.#statusText.textContent = this.statusText;
    this.#track.setAttribute('aria-valuenow', String(this.#value));
    this.#track.setAttribute('aria-valuetext', `${this.#value} % · ${this.statusText}`);
    this.#track.setAttribute('aria-label', this.#label);
  }
}

/**
 * Base interna de los selectores (color, accesorio, expresión).
 * Implementa el patrón ARIA "radiogroup": un único tabulador, flechas para moverse,
 * Inicio/Fin y selección con clic, Espacio o Intro.
 * @module components/option-group
 */
import { findOption } from '../core/duck-model.js';
import { DuckElement, TOKENS_CSS, playAnimation } from './base-element.js';

const BASE_CSS = `
:host { display: block; }
.group { display: flex; flex-wrap: wrap; gap: var(--odf-option-gap, 10px); padding: 3px; }
.option { cursor: pointer; transition: transform .15s, box-shadow .15s, background-color .15s, border-color .15s; }
.option:disabled { cursor: not-allowed; opacity: .55; }
.option:not(:disabled):hover { transform: translateY(-2px); }
.caption { margin: 8px 0 0; font-size: 13px; font-weight: 800; color: var(--_muted); min-height: 1.2em; }
.caption b { color: var(--_ink); }
`;

export class OptionGroupElement extends DuckElement {
  static observedAttributes = ['value', 'label', 'disabled'];
  /** @type {ReadonlyArray<{value: string, label: string}>} */
  static defaultOptions = [];
  static defaultLabel = 'Opciones';
  static changeEvent = 'option-change';
  static styles = '';
  static showCaption = false;

  #options;
  #value;
  #label;
  #disabled = false;
  #group;
  #caption;

  constructor() {
    super();
    const ctor = /** @type {typeof OptionGroupElement} */ (this.constructor);
    this.#options = Object.freeze(ctor.defaultOptions.map((option) => Object.freeze({ ...option })));
    this.#value = this.#options[0]?.value ?? '';
    this.#label = ctor.defaultLabel;
    this.shadowRoot.innerHTML = `<style>${TOKENS_CSS}${BASE_CSS}${ctor.styles}</style>`
      + `<div class="group" role="radiogroup" part="group"></div>`
      + (ctor.showCaption ? '<p class="caption" part="caption" aria-hidden="true"></p>' : '');
    this.#group = this.shadowRoot.querySelector('.group');
    this.#caption = this.shadowRoot.querySelector('.caption');
    this.#group.addEventListener('click', (event) => this.#onClick(event));
    this.#group.addEventListener('keydown', (event) => this.#onKeyDown(event));
    this.#render();
  }

  // ---------- API pública ----------

  /** Copia de las opciones disponibles. */
  get options() {
    return this.#options.map((option) => ({ ...option }));
  }

  /**
   * Sustituye las opciones. Si el valor actual no existe en la nueva lista, se selecciona la primera.
   * @throws {TypeError} si la lista está vacía, tiene valores repetidos u opciones mal formadas.
   */
  set options(list) {
    if (!Array.isArray(list) || list.length === 0) {
      throw new TypeError(`options de <${this.localName}> debe ser una lista con al menos una opción.`);
    }
    const ctor = /** @type {typeof OptionGroupElement} */ (this.constructor);
    const seen = new Set();
    const clean = list.map((option, index) => {
      if (!option || typeof option.value !== 'string' || option.value === '' || typeof option.label !== 'string' || option.label.trim() === '') {
        throw new TypeError(`La opción ${index} necesita "value" y "label" de tipo texto no vacío.`);
      }
      const problem = ctor.validateOption(option);
      if (problem) throw new TypeError(`La opción ${index} (${option.value}) no es válida: ${problem}`);
      const key = option.value.toLowerCase();
      if (seen.has(key)) throw new TypeError(`El valor "${option.value}" está repetido.`);
      seen.add(key);
      return Object.freeze({ ...option, label: option.label.trim() });
    });
    this.#options = Object.freeze(clean);
    this.#value = findOption(clean, this.#value)?.value ?? clean[0].value;
    this.#render();
    this.#reflectValue();
  }

  /** Valor seleccionado. Asignarlo no lanza el evento de cambio (igual que un input nativo). */
  get value() {
    return this.#value;
  }

  /** @throws {RangeError} si el valor no está entre las opciones. */
  set value(value) {
    const option = findOption(this.#options, value);
    if (!option) {
      throw new RangeError(`"${value}" no es una opción de <${this.localName}>. Opciones: ${this.#options.map((o) => o.value).join(', ')}.`);
    }
    this.#select(option.value, { emit: false });
  }

  /** Copia de la opción seleccionada. */
  get selectedOption() {
    const option = findOption(this.#options, this.#value);
    return option ? { ...option } : null;
  }

  /** Nombre accesible del grupo. */
  get label() {
    return this.#label;
  }

  set label(value) {
    if (typeof value !== 'string' || value.trim() === '') throw new TypeError('label debe ser un texto no vacío.');
    this.setAttribute('label', value.trim());
  }

  /** Desactiva todas las opciones. */
  get disabled() {
    return this.#disabled;
  }

  set disabled(value) {
    this.toggleAttribute('disabled', Boolean(value));
  }

  /** Lleva el foco a la opción seleccionada. */
  focus(options) {
    this.#buttons().find((button) => button.dataset.value === this.#value)?.focus(options);
  }

  // ---------- Ciclo de vida ----------

  attributeChangedCallback(name, _oldValue, newValue) {
    if (name === 'value') {
      if (newValue === null) return;
      const option = findOption(this.#options, newValue);
      if (option) this.#select(option.value, { emit: false });
      else this.#reflectValue(); // valor inválido: se restaura el anterior
    } else if (name === 'label') {
      const ctor = /** @type {typeof OptionGroupElement} */ (this.constructor);
      this.#label = newValue?.trim() || ctor.defaultLabel;
      this.#group.setAttribute('aria-label', this.#label);
    } else if (name === 'disabled') {
      this.#disabled = newValue !== null;
      this.#sync();
    }
  }

  // ---------- Ganchos para subclases ----------

  /** Devuelve un mensaje si la opción no es válida para esta subclase. */
  static validateOption() {
    return null;
  }

  /** HTML interior del botón de una opción (los textos deben ir escapados). */
  renderOption(option) {
    return option.label;
  }

  /** Nombre accesible del botón; `null` si ya tiene texto visible. */
  optionLabel() {
    return null;
  }

  // ---------- Interno ----------

  #buttons() {
    return [...this.#group.querySelectorAll('button')];
  }

  #render() {
    this.#group.setAttribute('aria-label', this.#label);
    this.#group.replaceChildren(...this.#options.map((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'option';
      button.setAttribute('role', 'radio');
      button.dataset.value = option.value;
      const label = this.optionLabel(option);
      if (label) {
        button.setAttribute('aria-label', label);
        button.title = label;
      }
      button.innerHTML = this.renderOption(option);
      return button;
    }));
    this.#sync();
  }

  #sync() {
    for (const button of this.#buttons()) {
      const selected = button.dataset.value === this.#value;
      button.setAttribute('aria-checked', String(selected));
      button.setAttribute('part', selected ? 'option option-selected' : 'option');
      button.classList.toggle('selected', selected);
      button.tabIndex = selected ? 0 : -1;
      button.disabled = this.#disabled;
    }
    this.#group.toggleAttribute('aria-disabled', this.#disabled);
    if (this.#caption) {
      const option = this.selectedOption;
      this.#caption.innerHTML = option ? `Elegido: <b></b>` : '';
      if (option) this.#caption.querySelector('b').textContent = option.label;
    }
  }

  #reflectValue() {
    if (this.getAttribute('value') !== this.#value) this.setAttribute('value', this.#value);
  }

  #select(value, { emit }) {
    if (value === this.#value) return false;
    const previousValue = this.#value;
    this.#value = value;
    this.#sync();
    this.#reflectValue();
    if (emit) {
      const ctor = /** @type {typeof OptionGroupElement} */ (this.constructor);
      const button = this.#buttons().find((b) => b.dataset.value === value);
      playAnimation(button, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 220 });
      this.emit(ctor.changeEvent, { value, previousValue, option: this.selectedOption });
    }
    return true;
  }

  #onClick(event) {
    const button = event.target.closest?.('button.option');
    if (!button || this.#disabled) return;
    this.#select(button.dataset.value, { emit: true });
  }

  #onKeyDown(event) {
    if (this.#disabled) return;
    const buttons = this.#buttons();
    const current = buttons.findIndex((b) => b.dataset.value === this.#value);
    const last = buttons.length - 1;
    const moves = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowDown: current === last ? 0 : current + 1,
      ArrowLeft: current <= 0 ? last : current - 1,
      ArrowUp: current <= 0 ? last : current - 1,
      Home: 0,
      End: last,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const target = buttons[moves[event.key]];
    this.#select(target.dataset.value, { emit: true });
    target.focus();
  }
}

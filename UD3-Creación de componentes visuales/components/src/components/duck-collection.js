/**
 * <duck-collection>: estanque con las tarjetas de los patitos fabricados.
 * @module components/duck-collection
 */
import { describeDuck, escapeHtml, normalizeDuck, rarityOf } from '../core/duck-model.js';
import { DuckElement, TOKENS_CSS } from './base-element.js';
import { DuckPreview } from './duck-preview.js';

const DEFAULT_MAX = 60;
const dateFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

const CSS = `
:host { display: block; }
.grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--odf-card-min, 220px), 1fr)); gap: 16px; }
.card { position: relative; border: 3px solid #fff; border-radius: 16px; overflow: hidden; background: var(--_surface);
  box-shadow: 0 4px 0 #e7d2a8, 0 8px 14px rgba(140, 100, 32, .1); animation: pop .3s ease both; transition: opacity .2s; }
.card.is-new { animation: pop .3s ease both, glow 1.6s ease .3s; }
.card[aria-busy="true"] { opacity: .6; }
@keyframes pop { from { opacity: 0; transform: translateY(8px) scale(.97); } to { opacity: 1; transform: none; } }
@keyframes glow { 0%, 100% { box-shadow: 0 4px 0 #e7d2a8, 0 8px 14px rgba(140, 100, 32, .1); } 40% { box-shadow: 0 0 0 4px #ffc45a, 0 8px 24px rgba(232, 105, 43, .35); } }
.art { height: 150px; position: relative; display: grid; place-items: center; background: radial-gradient(ellipse at 50% 80%, #dff2df, #eaf5da 70%, #fff4d6); }
.edition, .rarity { position: absolute; top: 10px; padding: 4px 7px; border-radius: 6px; font-size: 12px; font-weight: 900; }
.edition { right: 10px; background: #fff8df; color: #7a5a2b; }
.rarity { left: 10px; background: #fff; color: var(--_muted); }
.rarity[data-level="2"] { background: #e3f1ff; color: #1f5f99; }
.rarity[data-level="3"] { background: #efe5ff; color: #5b3aa0; }
.rarity[data-level="4"] { background: #fff1c2; color: #855b00; }
.info { padding: 12px 14px 14px; display: grid; gap: 10px; }
.name { margin: 0; font: 800 18px/1.15 var(--_font-display); color: var(--_ink); overflow-wrap: anywhere; }
.meta { margin: 2px 0 0; font-size: 13px; font-weight: 700; color: var(--_muted); }
.actions, .confirm { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.confirm { background: #fff3ef; border: 2px solid #f3c2b8; border-radius: 10px; padding: 8px; }
.confirm p { margin: 0; flex: 1 1 100%; font-size: 13px; font-weight: 800; color: #8d1d16; }
button { min-height: 38px; border-radius: 10px; padding: 6px 12px; font-size: 13px; font-weight: 900; cursor: pointer; border: 2px solid var(--_line); background: #fff; color: var(--_ink); }
button:hover:not(:disabled) { border-color: #e9a53e; }
button:disabled { cursor: progress; opacity: .6; }
.delete:hover:not(:disabled), .confirm-yes { color: #fff; background: var(--_danger); border-color: var(--_danger); }
.confirm-yes:hover:not(:disabled) { background: #8d1d16; border-color: #8d1d16; }
.delete { margin-left: auto; }
.empty { border: 2px dashed #e9d5aa; border-radius: 16px; padding: 34px 16px; text-align: center; background: #fffaf0; }
.empty:focus { outline: 3px solid var(--_focus); outline-offset: 2px; }
.empty .icon { font-size: 34px; }
.empty .title { margin: 8px 0 4px; font: 800 19px var(--_font-display); }
.empty p { margin: 0; font-weight: 700; color: var(--_muted); }
`;

export class DuckCollection extends DuckElement {
  static defaultTag = 'duck-collection';
  static observedAttributes = ['max', 'label', 'selectable'];

  #ducks = [];
  #max = DEFAULT_MAX;
  #pending = new Set();
  #grid;
  #empty;

  constructor() {
    super();
    DuckPreview.define();
    this.shadowRoot.innerHTML = `<style>${TOKENS_CSS}${CSS}</style>`
      + '<ul class="grid" part="grid" aria-label="Colección de patitos"></ul>'
      + '<div class="empty" part="empty" tabindex="-1"><slot name="empty">'
      + '<div class="icon" aria-hidden="true">🛁</div><p class="title">¡El estanque está vacío!</p><p>Fabrica el primer patito y que empiece la fiesta.</p>'
      + '</slot></div>';
    this.#grid = this.shadowRoot.querySelector('.grid');
    this.#empty = this.shadowRoot.querySelector('.empty');
    this.#grid.addEventListener('click', (event) => this.#onClick(event));
    this.#grid.addEventListener('keydown', (event) => this.#onKeyDown(event));
    this.#renderAll();
  }

  // ---------- Propiedades ----------

  /** Copia de los patitos (el más reciente primero). */
  get ducks() { return [...this.#ducks]; }

  /**
   * Sustituye la colección. Las entradas inválidas o con id repetido se descartan.
   * @throws {TypeError} si no es una lista.
   */
  set ducks(list) {
    if (!Array.isArray(list)) throw new TypeError('ducks debe ser una lista de patitos.');
    const seen = new Set();
    this.#ducks = list.map(normalizeDuck).filter((duck) => duck && !seen.has(duck.id) && seen.add(duck.id));
    this.#pending.clear();
    this.#renderAll();
    this.#changed('reset');
  }

  /** Número de patitos. */
  get count() { return this.#ducks.length; }

  /** Capacidad máxima del estanque (1–1000, por defecto 60). */
  get max() { return this.#max; }

  /** @throws {RangeError} si no es un entero entre 1 y 1000. */
  set max(value) {
    const number = typeof value === 'string' ? Number(value) : value;
    if (!Number.isInteger(number) || number < 1 || number > 1000) throw new RangeError('max debe ser un entero entre 1 y 1000.');
    this.#max = number;
    if (this.getAttribute('max') !== String(number)) this.setAttribute('max', String(number));
  }

  /** true si no caben más patitos. */
  get isFull() { return this.#ducks.length >= this.#max; }

  /** Si es true, cada tarjeta muestra el botón «Reutilizar diseño» (evento duck-select). */
  get selectable() { return this.hasAttribute('selectable'); }
  set selectable(value) { this.toggleAttribute('selectable', Boolean(value)); }

  // ---------- Métodos ----------

  /**
   * Añade un patito al principio y lo resalta.
   * @returns {object} el patito normalizado.
   * @throws {TypeError} si el patito no es válido. @throws {RangeError} si está lleno. @throws {Error} si el id ya existe.
   */
  add(duck) {
    const clean = normalizeDuck(duck);
    if (!clean) throw new TypeError('El patito necesita un id y un nombre válidos.');
    if (this.has(clean.id)) throw new Error(`Ya hay un patito con id ${clean.id}.`);
    if (this.isFull) throw new RangeError(`El estanque está lleno (${this.#max} patitos).`);
    this.#ducks = [clean, ...this.#ducks];
    const card = this.#createCard(clean);
    card.classList.add('is-new');
    this.#grid.prepend(card);
    this.#syncEmpty();
    this.#changed('add', clean);
    return clean;
  }

  /** Quita un patito. @returns {boolean} false si no existía. */
  remove(id) {
    const index = this.#ducks.findIndex((duck) => duck.id === id);
    if (index === -1) return false;
    const [duck] = this.#ducks.splice(index, 1);
    this.#pending.delete(id);
    const card = this.#card(id);
    const hadFocus = card?.contains(this.shadowRoot.activeElement);
    const neighbour = card?.nextElementSibling ?? card?.previousElementSibling;
    card?.remove();
    this.#syncEmpty();
    if (hadFocus) (neighbour?.querySelector('.delete') ?? this.#empty).focus();
    this.#changed('remove', duck);
    return true;
  }

  /** Vacía el estanque. */
  clear() {
    this.#ducks = [];
    this.#pending.clear();
    this.#renderAll();
    this.#changed('clear');
  }

  /** @returns {boolean} */
  has(id) { return this.#ducks.some((duck) => duck.id === id); }

  /** @returns {object|null} */
  get(id) { return this.#ducks.find((duck) => duck.id === id) ?? null; }

  /**
   * Marca una tarjeta como ocupada (p. ej. mientras el servidor la borra).
   * @returns {boolean} false si no existe.
   */
  setPending(id, pending = true) {
    const card = this.#card(id);
    if (!card) return false;
    if (pending) this.#pending.add(id);
    else this.#pending.delete(id);
    card.setAttribute('aria-busy', String(Boolean(pending)));
    for (const button of card.querySelectorAll('button')) button.disabled = Boolean(pending);
    if (!pending) this.#closeConfirm(card, { focus: false });
    return true;
  }

  attributeChangedCallback(name, _oldValue, newValue) {
    if (name === 'max') {
      if (newValue === null) { this.#max = DEFAULT_MAX; return; }
      try { this.max = newValue; } catch { this.setAttribute('max', String(this.#max)); }
    } else if (name === 'label') {
      this.#grid.setAttribute('aria-label', newValue?.trim() || 'Colección de patitos');
    } else if (name === 'selectable') {
      for (const button of this.#grid.querySelectorAll('.select')) button.hidden = newValue === null;
    }
  }

  // ---------- Interno ----------

  #changed(action, duck = null) {
    this.emit('collection-change', { action, duck, count: this.count, isFull: this.isFull });
  }

  #card(id) {
    return [...this.#grid.children].find((card) => card.dataset.id === id) ?? null;
  }

  #renderAll() {
    this.#grid.replaceChildren(...this.#ducks.map((duck) => this.#createCard(duck)));
    this.#syncEmpty();
  }

  #syncEmpty() {
    this.#empty.hidden = this.#ducks.length > 0;
    this.#grid.hidden = this.#ducks.length === 0;
  }

  #createCard(duck) {
    const card = document.createElement('li');
    card.className = 'card';
    card.dataset.id = duck.id;
    card.setAttribute('part', 'card');
    const rarity = rarityOf(duck);
    const name = escapeHtml(duck.name);
    const date = duck.createdAt ? ` · ${escapeHtml(dateFormat.format(new Date(duck.createdAt)))}` : '';
    card.innerHTML = `
      <div class="art">
        <duck-preview size="sm"></duck-preview>
        <span class="rarity" data-level="${rarity.level}">${rarity.label}</span>
        <span class="edition">N.º ${escapeHtml(duck.id.slice(0, 4).toUpperCase())}</span>
      </div>
      <div class="info">
        <div><h3 class="name">${name}</h3><p class="meta">${escapeHtml(describeDuck(duck))}${date}</p></div>
        <div class="actions">
          <button type="button" class="select" ${this.selectable ? '' : 'hidden'} aria-label="Reutilizar el diseño de ${name}">🎨 Reutilizar</button>
          <button type="button" class="delete" aria-label="Sacar a ${name} del estanque">✕ Sacar</button>
        </div>
        <div class="confirm" role="group" aria-label="Confirmar salida de ${name}" hidden>
          <p>¿Sacar a ${name} del estanque?</p>
          <button type="button" class="confirm-yes">Sí, sacar</button>
          <button type="button" class="confirm-no">Cancelar</button>
        </div>
      </div>`;
    customElements.upgrade(card);
    card.querySelector('duck-preview').design = duck;
    return card;
  }

  #onClick(event) {
    const button = event.target.closest?.('button');
    const card = button?.closest('.card');
    if (!button || !card || this.#pending.has(card.dataset.id)) return;
    const duck = this.get(card.dataset.id);
    if (button.classList.contains('select')) {
      this.emit('duck-select', { duck });
    } else if (button.classList.contains('delete')) {
      this.#openConfirm(card);
    } else if (button.classList.contains('confirm-no')) {
      this.#closeConfirm(card, { focus: true });
    } else if (button.classList.contains('confirm-yes')) {
      // Acción por defecto: quitarlo localmente. Quien escuche puede llamar a
      // preventDefault() para hacerlo él (por ejemplo, tras borrarlo en el servidor).
      const proceed = this.emit('duck-remove-request', { id: duck.id, duck }, { cancelable: true });
      if (proceed) this.remove(duck.id);
    }
  }

  #onKeyDown(event) {
    if (event.key !== 'Escape') return;
    const card = event.target.closest?.('.card');
    if (card && !card.querySelector('.confirm').hidden) {
      event.preventDefault();
      this.#closeConfirm(card, { focus: true });
    }
  }

  #openConfirm(card) {
    card.querySelector('.actions').hidden = true;
    card.querySelector('.confirm').hidden = false;
    card.querySelector('.confirm-no').focus();
  }

  #closeConfirm(card, { focus }) {
    card.querySelector('.actions').hidden = false;
    card.querySelector('.confirm').hidden = true;
    if (focus) card.querySelector('.delete').focus();
  }
}

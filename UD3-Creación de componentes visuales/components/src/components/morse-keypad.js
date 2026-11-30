/**
 * <morse-keypad>: ejercicio de escritura en Morse. Muestra la letra o palabra objetivo,
 * recibe puntos y rayas (botones o teclado) y da respuesta inmediata símbolo a símbolo.
 * Cuando una letra está completa pasa sola a la siguiente: no hace falta separar letras.
 * @module components/morse-keypad
 */
import { DASH, DOT, MORSE_CODE, checkSequence, normalizeTarget, prettyMorse } from '../core/morse.js';
import { DuckElement, TOKENS_CSS } from './base-element.js';

const HINTS = Object.freeze(['always', 'on-demand']);

const CSS = `
:host { display: block;
  --_brushed: repeating-linear-gradient(0deg, rgba(255, 255, 255, .05) 0 1px, rgba(0, 0, 0, .035) 1px 2px, transparent 2px 4px); }
.target { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 0 0 18px; }
/* Ficha: placa de aluminio con bisel; la letra en curso se marca con borde y luz naranjas. */
.tile { display: grid; justify-items: center; align-content: start; gap: 4px; min-width: 60px; padding: 10px 10px 8px; border-radius: 5px;
  background: var(--_brushed), linear-gradient(180deg, #fbfcfc, #e1e5e8); border: 1px solid #b9c0c6;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 2px 0 #b9c0c6; transition: border-color .2s, background-color .2s, box-shadow .2s; }
.char { font: 700 42px/1 var(--_font-display); color: var(--_ink); }
:host([data-kind="letter"]) .tile { min-width: 130px; padding: 14px 22px 12px; }
:host([data-kind="letter"]) .char { font-size: 80px; }
/* Código y lo escrito: lectura tipo pantalla, en monoespaciada. */
.code, .typed { min-height: 22px; font: 700 20px/1 var(--_font-mono); letter-spacing: 3px; white-space: nowrap; }
:host([data-kind="letter"]) .code, :host([data-kind="letter"]) .typed { font-size: 26px; min-height: 28px; }
.code { color: #7d8790; }
.code[hidden] { display: block !important; visibility: hidden; }
.typed { color: var(--_accent-strong); }
.tile[data-state="current"] .typed::after { content: ''; display: inline-block; width: 3px; height: .9em; margin-left: 2px; vertical-align: -2px; background: var(--_accent); animation: blink 1s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.tile[data-state="current"] { border-color: var(--_accent); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 2px 0 var(--_accent-strong), 0 0 0 1px var(--_accent), 0 0 16px rgba(232, 98, 12, .3); }
.tile[data-state="done"] { background: var(--_brushed), linear-gradient(180deg, #3a424a, #2a3036); border-color: #1b1f24; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .1), 0 2px 0 #14171b; }
.tile[data-state="done"] .char { color: #f3f5f6; }
.tile[data-state="done"] .typed { color: #ff7a1f; }
.tile[data-state="todo"] .char { color: #9aa3ab; }
.tile.error { animation: shake .35s; border-color: var(--_danger) !important; background: #fbeaea !important; box-shadow: 0 0 0 1px var(--_danger) !important; }
.tile.error .typed { color: var(--_danger); }
@keyframes shake { 25%, 75% { transform: translateX(-4px); } 50% { transform: translateX(4px); } }
.tile.pop { animation: pop .25s ease-out; }
@keyframes pop { 50% { transform: scale(1.04); } }

/* Teclas: pulsadores metálicos. Punto en acero, raya en naranja, borrar en aluminio. */
.keys { display: grid; grid-template-columns: 1fr 1fr auto; gap: 10px; max-width: 520px; margin: 0 auto; }
.key { display: grid; place-items: center; gap: 2px; min-height: 80px; border-radius: 6px; cursor: pointer; font-weight: 700;
  color: #fff; transition: filter .12s, transform .08s, box-shadow .08s; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
.key .sym { font: 700 40px/1 var(--_font-display); text-shadow: 0 1px 0 rgba(0, 0, 0, .35); }
.key .name { font: 700 13px/1 var(--_font-display); letter-spacing: .14em; text-transform: uppercase; opacity: .9; }
.dot { border: 1px solid #14171b; background: var(--_brushed), linear-gradient(180deg, #48515a, #2a3036);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .15), 0 4px 0 #14171b; }
.dash { border: 1px solid #8a3507; background: var(--_brushed), linear-gradient(180deg, #e8620c, #b3460a);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .3), 0 4px 0 #6e2a05; }
.back { min-width: 84px; border: 1px solid #b9c0c6; background: var(--_brushed), linear-gradient(180deg, #f3f5f6, #d3d8dc); color: #48515a;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 4px 0 #8b959f; }
.back .sym { font-size: 26px; text-shadow: none; }
.key:hover:not(:disabled) { filter: brightness(1.08); }
.key:active:not(:disabled), .key.pressed { transform: translateY(3px); box-shadow: inset 0 2px 4px rgba(0, 0, 0, .35), 0 1px 0 #14171b; }
.key:disabled { opacity: .45; cursor: not-allowed; }
.bar { display: flex; justify-content: center; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 14px; }
.help { margin: 0; color: var(--_muted); font-size: 13px; font-weight: 500; }
kbd { display: inline-block; min-width: 22px; padding: 1px 6px; border-radius: 3px; border: 1px solid #8b959f; border-bottom-width: 2px; background: linear-gradient(#fbfcfc, #e1e5e8); font: 600 12px/1.4 var(--_font-mono); text-align: center; }
.hint-button { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 4px 14px; border-radius: 5px; border: 1px solid #b9c0c6;
  background: var(--_brushed), linear-gradient(180deg, #f3f5f6, #d3d8dc); color: var(--_ink); font: 700 14px/1 var(--_font-display); letter-spacing: .1em; text-transform: uppercase; cursor: pointer;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 2px 0 #8b959f; }
.hint-button::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--_accent); box-shadow: 0 0 6px rgba(255, 122, 31, .6); }
.hint-button:hover:not(:disabled) { border-color: var(--_accent); }
.hint-button:disabled { opacity: .5; cursor: default; }
.hint-button:disabled::before { background: #8b959f; box-shadow: none; }

/* Modo compacto (atributo compact): para meter el ejercicio en un panel pequeño.
   Si hay sitio, las fichas van a la izquierda y los botones a la derecha. */
:host([compact]) { container-type: inline-size; }
:host([compact]) .target { margin-bottom: 10px; gap: 8px; }
:host([compact]) .tile { min-width: 48px; padding: 6px 8px 5px; }
:host([compact]) .char { font-size: 30px; }
:host([compact]) .code, :host([compact]) .typed { min-height: 18px; font-size: 16px; }
:host([compact][data-kind="letter"]) .tile { min-width: 104px; padding: 8px 18px 7px; }
:host([compact][data-kind="letter"]) .char { font-size: 54px; }
:host([compact][data-kind="letter"]) .code, :host([compact][data-kind="letter"]) .typed { font-size: 22px; min-height: 24px; }
:host([compact]) .key { min-height: 60px; }
:host([compact]) .key:active:not(:disabled), :host([compact]) .key.pressed { transform: translateY(2px); }
:host([compact]) .key .sym { font-size: 32px; }
:host([compact]) .back { min-width: 70px; }
:host([compact]) .bar { margin-top: 8px; gap: 8px; }
:host([compact]) .help { font-size: 13px; }
@container (min-width: 560px) {
  :host([compact]) .pad { display: grid; grid-template-columns: minmax(0, 1fr) minmax(250px, 1.15fr); grid-template-areas: "t k" "t b"; column-gap: 18px; align-items: center; }
  :host([compact]) .target { grid-area: t; margin: 0; }
  :host([compact]) .keys { grid-area: k; width: 100%; }
  :host([compact]) .bar { grid-area: b; }
}
@media (max-width: 480px) {
  .key { min-height: 72px; } .key .sym { font-size: 36px; }
  .char { font-size: 30px; } .tile { min-width: 50px; padding: 8px 6px 6px; }
  .code, .typed { font-size: 15px; letter-spacing: 2px; }
  .help { display: none; }
}
`;

export class MorseKeypad extends DuckElement {
  static defaultTag = 'morse-keypad';
  static observedAttributes = ['target', 'hint', 'disabled', 'global-keys'];

  #target = '';
  #chars = [];
  #index = 0;
  #typed = '';
  #errors = 0;
  #hintsUsed = 0;
  #revealed = new Set();
  #audio = null;
  #els;
  #keyWindow = null;
  #onGlobalKey = (event) => this.#handleKey(event, true);

  constructor() {
    super();
    this.shadowRoot.innerHTML = `<style>${TOKENS_CSS}${CSS}</style>
      <div class="pad">
      <div class="target" part="target" role="group" aria-label="Texto que hay que escribir"></div>
      <div class="keys" part="keys">
        <button type="button" class="key dot" data-symbol="." aria-label="Punto"><span class="sym" aria-hidden="true">•</span><span class="name" aria-hidden="true">Punto</span></button>
        <button type="button" class="key dash" data-symbol="-" aria-label="Raya"><span class="sym" aria-hidden="true">—</span><span class="name" aria-hidden="true">Raya</span></button>
        <button type="button" class="key back" aria-label="Borrar el último símbolo"><span class="sym" aria-hidden="true">⌫</span><span class="name" aria-hidden="true">Borrar</span></button>
      </div>
      <div class="bar">
        <p class="help">Teclado: <kbd>.</kbd> punto · <kbd>-</kbd> raya · <kbd>⌫</kbd> borrar</p>
        <button type="button" class="hint-button" part="hint-button">Pista</button>
      </div>
      </div>
      <p class="visually-hidden live" role="status" aria-live="assertive"></p>`;
    const $ = (selector) => this.shadowRoot.querySelector(selector);
    this.#els = { target: $('.target'), dot: $('.dot'), dash: $('.dash'), back: $('.back'), hint: $('.hint-button'), live: $('.live') };
    this.#els.dot.addEventListener('click', () => this.dot());
    this.#els.dash.addEventListener('click', () => this.dash());
    this.#els.back.addEventListener('click', () => this.backspace());
    this.#els.hint.addEventListener('click', () => this.revealHint());
    this.addEventListener('keydown', (event) => this.#handleKey(event, false));
    this.#render();
  }

  // ---------- Propiedades ----------

  /**
   * Letra o palabra que hay que escribir. Se normaliza (mayúsculas, sin tildes) y reinicia el ejercicio.
   * @throws {RangeError} si contiene caracteres sin código Morse.
   */
  get target() { return this.#target; }
  set target(value) {
    const text = normalizeTarget(String(value ?? '')).replace(/ /g, '');
    this.#target = text;
    if (this.getAttribute('target') !== text) this.setAttribute('target', text);
    this.reset();
  }

  /** Pistas: always (se ve el código) u on-demand (por defecto: botón «Pista» y tras dos fallos). */
  get hint() { return HINTS.includes(this.getAttribute('hint')) ? this.getAttribute('hint') : 'on-demand'; }
  set hint(value) {
    if (!HINTS.includes(value)) throw new RangeError(`hint debe ser uno de: ${HINTS.join(', ')}.`);
    this.setAttribute('hint', value);
  }

  /** Desactiva la entrada. */
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(value) { this.toggleAttribute('disabled', Boolean(value)); }

  /** Si es true, escucha el teclado en toda la página (salvo campos de texto y diálogos). */
  get globalKeys() { return this.hasAttribute('global-keys'); }
  set globalKeys(value) { this.toggleAttribute('global-keys', Boolean(value)); }

  /** Si es true, cada símbolo suena como un telégrafo (Web Audio). */
  get sound() { return this.hasAttribute('sound'); }
  set sound(value) { this.toggleAttribute('sound', Boolean(value)); }

  /** Índice de la letra que toca escribir. */
  get index() { return this.#index; }
  /** Símbolos escritos en la letra actual («.» y «-»). */
  get typed() { return this.#typed; }
  /** Código esperado para la letra actual (o '' si está completo). */
  get expected() { return this.#chars[this.#index] ? MORSE_CODE[this.#chars[this.#index]] : ''; }
  /** Fallos en este ejercicio. */
  get errors() { return this.#errors; }
  /** Pistas pedidas en este ejercicio. */
  get hintsUsed() { return this.#hintsUsed; }
  /** true cuando se ha escrito todo correctamente. */
  get complete() { return this.#chars.length > 0 && this.#index >= this.#chars.length; }

  // ---------- Métodos ----------

  /** Escribe un punto. */
  dot() { this.input(DOT); }
  /** Escribe una raya. */
  dash() { this.input(DASH); }

  /**
   * Procesa un símbolo y da respuesta inmediata.
   * @param {'.'|'-'} symbol
   * @returns {'partial'|'letter'|'complete'|'wrong'|'ignored'}
   */
  input(symbol) {
    if (symbol !== DOT && symbol !== DASH) throw new RangeError('El símbolo debe ser «.» o «-».');
    if (this.disabled || this.complete || this.#chars.length === 0) return 'ignored';
    const char = this.#chars[this.#index];
    const attempt = this.#typed + symbol;
    const result = checkSequence(MORSE_CODE[char], attempt);
    this.#flashKey(symbol);
    if (result === 'wrong') {
      this.#errors += 1;
      this.#tone('error');
      this.#typed = '';
      this.#render();
      this.#animateTile(this.#index, 'error', attempt);
      this.#say(`No. ${char} no empieza por ${this.#spell(attempt)}. Vuelve a empezar la letra.`);
      this.emit('morse-error', { char, index: this.#index, typed: attempt, expected: MORSE_CODE[char] });
      return 'wrong';
    }
    this.#tone(symbol);
    this.#typed = attempt;
    this.emit('morse-symbol', { symbol, char, index: this.#index, typed: attempt });
    if (result === 'partial') {
      this.#render();
      return 'partial';
    }
    // Letra completa: se pasa a la siguiente.
    const doneIndex = this.#index;
    this.#index += 1;
    this.#typed = '';
    this.#render();
    this.#animateTile(doneIndex, 'pop');
    this.emit('morse-letter', { char, index: doneIndex, code: MORSE_CODE[char] });
    if (this.complete) {
      this.#say(`¡Correcto! ${this.#target}.`);
      this.emit('morse-complete', { target: this.#target, errors: this.#errors, hintsUsed: this.#hintsUsed });
      return 'complete';
    }
    this.#say(`${char} correcta. Ahora la ${this.#chars[this.#index]}.`);
    return 'letter';
  }

  /** Borra el último símbolo de la letra actual. */
  backspace() {
    if (this.disabled || !this.#typed) return;
    this.#typed = this.#typed.slice(0, -1);
    this.#render();
  }

  /** Muestra el código de la letra actual (cuenta como pista). */
  revealHint() {
    if (this.complete || this.#chars.length === 0 || this.hint === 'always' || this.#revealed.has(this.#index)) return;
    this.#revealed.add(this.#index);
    this.#hintsUsed += 1;
    this.#render();
    this.#say(`Pista: ${this.#chars[this.#index]} es ${this.#spell(this.expected)}.`);
    this.emit('morse-hint', { char: this.#chars[this.#index], index: this.#index, code: this.expected });
  }

  /** Vuelve a empezar el ejercicio actual. */
  reset() {
    this.#chars = [...this.#target];
    this.#index = 0;
    this.#typed = '';
    this.#errors = 0;
    this.#hintsUsed = 0;
    this.#revealed = new Set();
    this.dataset.kind = this.#chars.length === 1 ? 'letter' : 'word';
    this.#render();
    if (this.#chars.length) this.#say(`Escribe ${this.#chars.length === 1 ? 'la letra' : 'la palabra'} ${this.#target}.`);
  }

  /** Lleva el foco al botón de punto. */
  focus(options) { this.#els.dot.focus(options); }

  // ---------- Ciclo de vida ----------

  connectedCallback() { this.#syncGlobal(); }
  disconnectedCallback() { this.#syncGlobal(); }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === 'target') {
      if (newValue === this.#target) return;
      try {
        this.target = newValue ?? '';
      } catch {
        this.setAttribute('target', this.#target);
      }
    } else if (name === 'global-keys') {
      this.#syncGlobal();
    } else {
      if (name === 'hint' && newValue !== null && !HINTS.includes(newValue)) {
        this.setAttribute('hint', 'on-demand');
        return;
      }
      this.#render();
    }
  }

  // ---------- Interno ----------

  #syncGlobal() {
    this.#keyWindow?.removeEventListener('keydown', this.#onGlobalKey);
    this.#keyWindow = null;
    if (!this.globalKeys || !this.isConnected) return;
    this.#keyWindow = this.ownerDocument.defaultView;
    this.#keyWindow?.addEventListener('keydown', this.#onGlobalKey);
  }

  #handleKey(event, global) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (global) {
      // Los eventos del propio componente ya se tratan en su escucha local.
      const path = event.composedPath?.() ?? [];
      if (path.includes(this)) return;
      const target = event.target;
      if (target?.closest?.('input, textarea, select, [contenteditable], dialog')) return;
    }
    const key = event.key;
    if (key === '.' || key === ',' || key === '·') this.dot();
    else if (key === '-' || key === '_' || key === 'Subtract') this.dash();
    else if (key === 'Backspace') this.backspace();
    else return;
    event.preventDefault();
  }

  #render() {
    const showAll = this.hint === 'always';
    this.#els.target.replaceChildren(...this.#chars.map((char, index) => {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.setAttribute('part', 'tile');
      const state = index < this.#index ? 'done' : index === this.#index ? 'current' : 'todo';
      tile.dataset.state = state;
      const typed = state === 'done' ? MORSE_CODE[char] : state === 'current' ? this.#typed : '';
      const visible = showAll || state === 'done' || this.#revealed.has(index);
      tile.innerHTML = '<span class="char"></span><span class="code" aria-hidden="true"></span><span class="typed" aria-hidden="true"></span>';
      tile.querySelector('.char').textContent = char;
      const code = tile.querySelector('.code');
      code.textContent = prettyMorse(MORSE_CODE[char]);
      code.hidden = !visible || state === 'done';
      tile.querySelector('.typed').textContent = prettyMorse(typed);
      tile.setAttribute('aria-label', `${char}: ${{ done: 'escrita', current: 'toca ahora', todo: 'pendiente' }[state]}`);
      return tile;
    }));
    const off = this.disabled || this.complete || this.#chars.length === 0;
    this.#els.dot.disabled = off;
    this.#els.dash.disabled = off;
    this.#els.back.disabled = off || !this.#typed;
    this.#els.hint.hidden = showAll;
    this.#els.hint.disabled = off || this.#revealed.has(this.#index);
  }

  #animateTile(index, className, wrongTyped) {
    const tile = this.#els.target.children[index];
    if (!tile) return;
    if (wrongTyped) tile.querySelector('.typed').textContent = prettyMorse(wrongTyped);
    tile.classList.remove(className);
    void tile.offsetWidth;
    tile.classList.add(className);
    setTimeout(() => {
      tile.classList.remove(className);
      if (wrongTyped && tile.isConnected && Number(this.#index) === index) tile.querySelector('.typed').textContent = prettyMorse(this.#typed);
    }, 450);
  }

  #flashKey(symbol) {
    const key = symbol === DOT ? this.#els.dot : this.#els.dash;
    key.classList.add('pressed');
    setTimeout(() => key.classList.remove('pressed'), 110);
  }

  #spell(code) {
    return [...code].map((s) => (s === DOT ? 'punto' : 'raya')).join(', ');
  }

  #say(text) {
    this.#els.live.textContent = text;
  }

  /** Pitido de telégrafo: corto para el punto, largo para la raya y grave para un fallo. */
  #tone(kind) {
    if (!this.sound) return;
    const AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      this.#audio ??= new AudioContextClass();
      const ctx = this.#audio;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const length = kind === DASH ? 0.24 : kind === 'error' ? 0.28 : 0.08;
      osc.type = kind === 'error' ? 'square' : 'sine';
      osc.frequency.value = kind === 'error' ? 160 : 660;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(kind === 'error' ? 0.08 : 0.18, now + 0.01);
      gain.gain.setValueAtTime(kind === 'error' ? 0.08 : 0.18, now + length - 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + length + 0.02);
    } catch {
      // Sin audio disponible: el ejercicio funciona igual.
    }
  }
}

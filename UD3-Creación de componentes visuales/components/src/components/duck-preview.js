/**
 * <duck-preview>: dibuja un patito a partir de su diseño.
 * @module components/duck-preview
 */
import { ACCESSORIES, DEFAULT_DESIGN, EXPRESSIONS, accessibleDescription, findOption, normalizeColor } from '../core/duck-model.js';
import { DUCK_STAGES, FINAL_STAGE, renderDuckSvg } from '../core/duck-svg.js';
import { DuckElement, TOKENS_CSS, playAnimation } from './base-element.js';

const SIZES = Object.freeze(['xs', 'sm', 'md', 'lg']);

/** Atributo HTML → propiedad del diseño. */
const DESIGN_ATTRIBUTES = Object.freeze({
  'body-color': 'bodyColor',
  'beak-color': 'beakColor',
  accessory: 'accessory',
  expression: 'expression',
  name: 'name',
});

/** Valida un campo del diseño y devuelve su valor normalizado o lanza. */
function parseField(field, value) {
  switch (field) {
    case 'bodyColor':
    case 'beakColor': {
      const color = normalizeColor(value);
      if (!color) throw new TypeError(`${field} debe ser un color con formato #rrggbb (recibido: ${value}).`);
      return color;
    }
    case 'accessory': {
      const option = findOption(ACCESSORIES, value);
      if (!option) throw new RangeError(`Accesorio desconocido: ${value}. Válidos: ${ACCESSORIES.map((o) => o.value).join(', ')}.`);
      return option.value;
    }
    case 'expression': {
      const option = findOption(EXPRESSIONS, value);
      if (!option) throw new RangeError(`Expresión desconocida: ${value}. Válidas: ${EXPRESSIONS.map((o) => o.value).join(', ')}.`);
      return option.value;
    }
    case 'name':
      if (typeof value !== 'string') throw new TypeError('name debe ser un texto.');
      return value.trim();
    default:
      throw new TypeError(`Campo de diseño desconocido: ${field}.`);
  }
}

const CSS = `
:host { display: inline-block; position: relative; width: var(--duck-preview-size, 210px); aspect-ratio: 172 / 152; vertical-align: middle; }
:host([size="xs"]) { --duck-preview-size: 64px; }
:host([size="sm"]) { --duck-preview-size: 130px; }
:host([size="lg"]) { --duck-preview-size: 270px; }
.frame { position: relative; width: 100%; height: 100%; border-radius: 18px; }
:host([interactive]) .frame { cursor: pointer; }
.art { width: 100%; height: 100%; transform-origin: 50% 85%; }
.art [data-part] { transform-box: fill-box; transform-origin: 50% 100%; }
.art svg { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 8px 2px rgba(115, 91, 48, .14)); }
.bubble {
  position: absolute; right: -4%; top: -6%; padding: 5px 10px;
  background: #fff; border: 3px solid #f3d6a4; border-radius: 14px;
  color: var(--_accent-strong); font: 900 clamp(11px, calc(var(--duck-preview-size, 210px) / 12), 18px) var(--_font-display);
  transform: rotate(6deg) scale(.4); opacity: 0; pointer-events: none; transition: .18s;
}
.bubble.show { opacity: 1; transform: rotate(6deg) scale(1); }
:host([size="xs"]) .bubble { display: none; }
`;

export class DuckPreview extends DuckElement {
  static defaultTag = 'duck-preview';
  static observedAttributes = [...Object.keys(DESIGN_ATTRIBUTES), 'size', 'interactive', 'stage'];

  #design = { ...DEFAULT_DESIGN };
  #stage = FINAL_STAGE;
  #frame;
  #art;
  #bubble;
  #bubbleTimer = null;

  constructor() {
    super();
    this.shadowRoot.innerHTML = `<style>${TOKENS_CSS}${CSS}</style>`
      + '<div class="frame" part="frame" role="img"><div class="art" part="art"></div><span class="bubble" part="bubble" aria-hidden="true">¡Cuac!</span></div>';
    this.#frame = this.shadowRoot.querySelector('.frame');
    this.#art = this.shadowRoot.querySelector('.art');
    this.#bubble = this.shadowRoot.querySelector('.bubble');
    this.#frame.addEventListener('click', () => { if (this.interactive) this.quack(); });
    this.#frame.addEventListener('keydown', (event) => {
      if (!this.interactive || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      this.quack();
    });
    this.#render();
  }

  // ---------- Propiedades ----------

  /** Color del cuerpo (#rrggbb). */
  get bodyColor() { return this.#design.bodyColor; }
  set bodyColor(value) { this.#update({ bodyColor: parseField('bodyColor', value) }); }

  /** Color del pico y las patas (#rrggbb). */
  get beakColor() { return this.#design.beakColor; }
  set beakColor(value) { this.#update({ beakColor: parseField('beakColor', value) }); }

  /** Accesorio: none, glasses, hat, bow, float o crown. */
  get accessory() { return this.#design.accessory; }
  set accessory(value) { this.#update({ accessory: parseField('accessory', value) }); }

  /** Expresión: happy, surprised, sleepy, wink o grumpy. */
  get expression() { return this.#design.expression; }
  set expression(value) { this.#update({ expression: parseField('expression', value) }); }

  /** Nombre del patito (solo se usa en la descripción accesible). */
  get name() { return this.#design.name; }
  set name(value) { this.#update({ name: parseField('name', value) }); }

  /** Diseño completo (copia inmutable). */
  get design() { return Object.freeze({ ...this.#design }); }

  /**
   * Aplica varios campos a la vez. Es atómico: si alguno es inválido no cambia nada.
   * @param {Partial<{name: string, bodyColor: string, beakColor: string, accessory: string, expression: string}>} value
   */
  set design(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('design debe ser un objeto.');
    const changes = {};
    for (const field of Object.values(DESIGN_ATTRIBUTES)) {
      if (value[field] !== undefined) changes[field] = parseField(field, value[field]);
    }
    this.#update(changes);
  }

  /** Tamaño: xs, sm, md (por defecto) o lg. */
  get size() { return SIZES.includes(this.getAttribute('size')) ? this.getAttribute('size') : 'md'; }
  set size(value) {
    if (!SIZES.includes(value)) throw new RangeError(`size debe ser uno de: ${SIZES.join(', ')}.`);
    this.setAttribute('size', value);
  }

  /** Si es true, el patito responde a clic/Intro/Espacio con un «¡Cuac!». */
  get interactive() { return this.hasAttribute('interactive'); }
  set interactive(value) { this.toggleAttribute('interactive', Boolean(value)); }

  /**
   * Fase de fabricación: 0 (masa) … 5 (terminado, por defecto). Ver DUCK_STAGES.
   * Al avanzar, la pieza nueva aparece con una pequeña animación.
   * @throws {RangeError} si no es un entero válido.
   */
  get stage() { return this.#stage; }
  set stage(value) {
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    if (!Number.isInteger(number) || number < 0 || number > FINAL_STAGE) {
      throw new RangeError(`stage debe ser un entero entre 0 y ${FINAL_STAGE}.`);
    }
    if (number === this.#stage) return;
    const previous = this.#stage;
    this.#stage = number;
    if (this.getAttribute('stage') !== String(number)) this.setAttribute('stage', String(number));
    this.#render();
    if (number > previous) this.#popPart(number);
  }

  /** Texto que se anuncia a los lectores de pantalla. */
  get description() {
    if (this.#stage === FINAL_STAGE) return accessibleDescription(this.#design);
    const done = DUCK_STAGES[this.#stage].label.toLowerCase();
    return this.#stage === 0
      ? 'Masa de material sin forma, lista para convertirse en patito.'
      : `Patito a medio fabricar (fase ${this.#stage + 1} de ${DUCK_STAGES.length}: ${done}).`;
  }

  // ---------- Métodos ----------

  /** Pequeño salto (por ejemplo, al cambiar un rasgo). @returns {Promise<void>} */
  bounce() {
    return playAnimation(this.#art, [
      { transform: 'translateY(0) rotate(0)' },
      { transform: 'translateY(-8%) rotate(-5deg)' },
      { transform: 'translateY(0) rotate(0)' },
    ], { duration: 380, easing: 'ease-out' });
  }

  /** Celebración más llamativa (por ejemplo, al terminar la fabricación). @returns {Promise<void>} */
  celebrate() {
    return playAnimation(this.#art, [
      { transform: 'translateY(0) rotate(0) scale(1)' },
      { transform: 'translateY(-14%) rotate(-10deg) scale(1.06)' },
      { transform: 'translateY(0) rotate(4deg) scale(1)' },
      { transform: 'translateY(-8%) rotate(8deg) scale(1.03)' },
      { transform: 'translateY(0) rotate(0) scale(1)' },
    ], { duration: 900, easing: 'ease-in-out' });
  }

  /** Muestra el bocadillo «¡Cuac!» y lanza `duck-quack`. */
  quack() {
    this.#bubble.classList.add('show');
    clearTimeout(this.#bubbleTimer);
    this.#bubbleTimer = setTimeout(() => this.#bubble.classList.remove('show'), 1200);
    this.bounce();
    this.emit('duck-quack', { design: this.design });
  }

  // ---------- Ciclo de vida ----------

  attributeChangedCallback(name, _oldValue, newValue) {
    if (name === 'interactive') {
      this.#syncInteractive();
      return;
    }
    if (name === 'size') return;
    if (name === 'stage') {
      if (newValue === null) { this.stage = FINAL_STAGE; return; }
      try {
        this.stage = newValue;
      } catch {
        this.setAttribute('stage', String(this.#stage));
      }
      return;
    }
    const field = DESIGN_ATTRIBUTES[name];
    if (newValue === null) {
      this.#update({ [field]: DEFAULT_DESIGN[field] }, { reflect: false });
      return;
    }
    try {
      this.#update({ [field]: parseField(field, newValue) }, { reflect: false });
    } catch {
      // Atributo inválido: se restaura solo ese atributo con el último valor correcto.
      this.setAttribute(name, this.#design[field]);
    }
  }

  disconnectedCallback() {
    clearTimeout(this.#bubbleTimer);
  }

  // ---------- Interno ----------

  #update(changes, { reflect = true } = {}) {
    const changed = Object.keys(changes).filter((key) => changes[key] !== this.#design[key]);
    if (changed.length === 0) return;
    this.#design = { ...this.#design, ...changes };
    if (reflect) {
      // Solo se reflejan los campos cambiados por propiedad, nunca desde attributeChangedCallback.
      for (const [attribute, field] of Object.entries(DESIGN_ATTRIBUTES)) {
        if (changed.includes(field) && this.getAttribute(attribute) !== this.#design[field]) {
          this.setAttribute(attribute, this.#design[field]);
        }
      }
    }
    this.#render();
  }

  #render() {
    this.#art.innerHTML = renderDuckSvg(this.#design, { stage: this.#stage });
    this.#syncInteractive();
  }

  /** Hace «brotar» la pieza que se acaba de añadir. */
  #popPart(stage) {
    const part = this.#art.querySelector(`[data-part="${DUCK_STAGES[stage].part}"]`);
    if (stage === 1) {
      // De masa a forma: el material se estira hasta tomar la silueta.
      playAnimation(this.#art, [
        { transform: 'scale(1.15, .7)' }, { transform: 'scale(.9, 1.12)' }, { transform: 'scale(1)' },
      ], { duration: 520, easing: 'cubic-bezier(.3, 1.5, .5, 1)' });
      return;
    }
    playAnimation(part, [
      { transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1 }, { transform: 'scale(1)', opacity: 1 },
    ], { duration: 460, easing: 'cubic-bezier(.3, 1.5, .5, 1)' });
  }

  #syncInteractive() {
    const description = this.description;
    if (this.interactive) {
      this.#frame.setAttribute('role', 'button');
      this.#frame.tabIndex = 0;
      this.#frame.setAttribute('aria-label', `${description} Pulsa para oír su cuac.`);
    } else {
      this.#frame.setAttribute('role', 'img');
      this.#frame.removeAttribute('tabindex');
      this.#frame.setAttribute('aria-label', description);
    }
  }
}

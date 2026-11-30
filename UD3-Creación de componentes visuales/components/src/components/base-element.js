/**
 * Utilidades internas compartidas por los componentes. No forman parte de la API pública.
 * @module components/base-element
 */

/** Variables de tema. Se pueden sobrescribir desde fuera con --odf-*. */
export const TOKENS_CSS = `
:host {
  --_ink: var(--odf-ink, #1f2933);
  --_muted: var(--odf-muted, #5b6673);
  --_accent: var(--odf-accent, #c2410c);
  --_accent-strong: var(--odf-accent-strong, #9a3412);
  --_surface: var(--odf-surface, #ffffff);
  --_soft: var(--odf-soft, #f3f4f6);
  --_line: var(--odf-line, #d9dde3);
  --_success: var(--odf-success, #15803d);
  --_danger: var(--odf-danger, #b91c1c);
  --_focus: var(--odf-focus, #2563eb);
  --_radius: var(--odf-radius, 12px);
  --_font-display: var(--odf-font-display, 'Baloo 2', 'Nunito', system-ui, sans-serif);
  --_font-mono: var(--odf-font-mono, ui-monospace, 'SFMono-Regular', Menlo, monospace);
  font-family: var(--odf-font, inherit);
  color: var(--_ink);
  -webkit-tap-highlight-color: transparent;
}
:host([hidden]) { display: none !important; }
* { box-sizing: border-box; }
button { font: inherit; color: inherit; }
:focus-visible { outline: 3px solid var(--_focus); outline-offset: 2px; }
[hidden] { display: none !important; }
.visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; } }
`;

const DetailEvent = globalThis.CustomEvent;

/** true si el usuario ha pedido reducir el movimiento. */
export const prefersReducedMotion = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * Reproduce una animación Web Animations y devuelve una promesa que se resuelve al acabar.
 * En entornos sin `animate` (o con movimiento reducido) se resuelve al momento.
 */
export function playAnimation(element, keyframes, options) {
  if (!element || typeof element.animate !== 'function' || prefersReducedMotion()) return Promise.resolve();
  return element.animate(keyframes, options).finished.then(() => undefined, () => undefined);
}

export class DuckElement extends HTMLElement {
  /** Nombre de etiqueta por defecto; cada subclase lo redefine. */
  static defaultTag = '';

  /**
   * Registra el componente si no lo estaba ya.
   * @param {string} [tag] nombre de etiqueta (debe contener un guion).
   * @returns {typeof DuckElement}
   */
  static define(tag = this.defaultTag) {
    if (typeof customElements === 'undefined' || customElements.get(tag)) return this;
    customElements.define(tag, this);
    return this;
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  /** Lanza un evento público que atraviesa el Shadow DOM. @returns {boolean} false si se canceló. */
  emit(type, detail = {}, { cancelable = false } = {}) {
    return this.dispatchEvent(new DetailEvent(type, { detail, bubbles: true, composed: true, cancelable }));
  }
}

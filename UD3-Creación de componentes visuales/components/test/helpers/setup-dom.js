/**
 * Crea un DOM de navegador con jsdom y expone sus globales.
 * Debe importarse ANTES que los componentes (las clases extienden HTMLElement al cargarse).
 */
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html lang="es"><body></body></html>', { pretendToBeVisual: true });
const { window } = dom;

for (const key of [
  'window', 'document', 'customElements', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'EventTarget',
  'KeyboardEvent', 'MouseEvent', 'DocumentFragment', 'ShadowRoot', 'Element',
]) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? window : window[key], configurable: true, writable: true });
}

/** Crea un elemento, lo añade al documento y lo devuelve. */
export function mount(tag, attributes = {}) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  document.body.append(element);
  return element;
}

/** Vacía el documento entre pruebas. */
export function cleanup() {
  document.body.replaceChildren();
}

/** Registra los eventos `type` lanzados por `target`. */
export function recordEvents(target, ...types) {
  const events = [];
  for (const type of types) target.addEventListener(type, (event) => events.push(event));
  return events;
}

/** Simula una pulsación de tecla sobre un elemento. */
export function press(element, key) {
  element.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }));
}

export { dom };

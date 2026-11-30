/**
 * Evento con `detail` que funciona en navegadores y en Node 18
 * (donde CustomEvent no es global sin bandera).
 * @module core/events
 */
export const DetailEvent = typeof globalThis.CustomEvent === 'function'
  ? globalThis.CustomEvent
  : class DetailEvent extends Event {
    constructor(type, { detail = null, ...init } = {}) {
      super(type, init);
      this.detail = detail;
    }
  };

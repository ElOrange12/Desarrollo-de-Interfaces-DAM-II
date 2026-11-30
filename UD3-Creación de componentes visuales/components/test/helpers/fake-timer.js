/**
 * Temporizador manual para probar el motor sin esperas reales.
 * `advance(ms)` ejecuta en orden los callbacks vencidos y deja correr las promesas pendientes.
 */
export class FakeTimer {
  #now = 0;
  #nextId = 1;
  #queue = [];

  setTimeout = (fn, ms) => {
    const id = this.#nextId++;
    this.#queue.push({ id, at: this.#now + Math.max(0, ms), fn });
    this.#queue.sort((a, b) => a.at - b.at || a.id - b.id);
    return id;
  };

  clearTimeout = (id) => {
    this.#queue = this.#queue.filter((entry) => entry.id !== id);
  };

  get pending() {
    return this.#queue.length;
  }

  async advance(ms) {
    const target = this.#now + ms;
    await flush();
    while (this.#queue.length && this.#queue[0].at <= target) {
      const entry = this.#queue.shift();
      this.#now = entry.at;
      entry.fn();
      await flush();
    }
    this.#now = target;
    await flush();
  }

  /** Avanza hasta que no queden temporizadores (con un límite de seguridad). */
  async runAll(limit = 10000) {
    for (let i = 0; i < limit && this.#queue.length; i++) await this.advance(this.#queue[0].at - this.#now);
  }
}

/** Deja que se resuelvan las microtareas pendientes. */
export async function flush(times = 5) {
  for (let i = 0; i < times; i++) await Promise.resolve();
}

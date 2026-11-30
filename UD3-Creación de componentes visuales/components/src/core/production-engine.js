/**
 * Motor de fabricación: máquina de estados independiente del DOM.
 *
 * Estados: idle → running → finalizing → completed | failed
 *                  running → cancelled
 * La tarea final (p. ej. guardar en el servidor) solo se ejecuta cuando la cinta
 * llega al 100 %, de modo que cancelar nunca deja un patito guardado a medias.
 * @module core/production-engine
 */
import { validateDesign } from './duck-model.js';
import { DetailEvent } from './events.js';

export const ProductionState = Object.freeze({
  IDLE: 'idle',
  RUNNING: 'running',
  FINALIZING: 'finalizing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
});

/** Estaciones por defecto de la cadena de montaje. */
export const PRODUCTION_STAGES = Object.freeze([
  { id: 'molding', label: 'Moldeado', detail: 'caucho blandito', icon: '🧴', title: '¡La cinta se pone en marcha!', message: 'La mezcla secreta de goma se está calentando.' },
  { id: 'painting', label: 'Pintura', detail: 'colores elegidos', icon: '🎨', title: '¡Molde perfecto! Pasando por pintura…', message: 'Cuerpo y pico reciben sus colores.' },
  { id: 'styling', label: 'Estilo', detail: 'accesorio y cara', icon: '🎩', title: 'Un toque de estilo…', message: 'Accesorio y expresión para este ejemplar único.' },
  { id: 'quality', label: 'Control', detail: '¡cuac aprobado!', icon: '🔍', title: 'Último control de calidad…', message: 'Revisando el pico, las alas y las ganas de chapotear.' },
].map((stage) => Object.freeze(stage)));

/** Error con código para distinguir los fallos de producción. */
export class ProductionError extends Error {
  /**
   * @param {'BUSY'|'INVALID_DESIGN'|'CANCELLED'|'TASK_FAILED'|'TIMEOUT'|'NOTHING_TO_RETRY'} code
   * @param {string} message
   * @param {{cause?: unknown, details?: object}} [options]
   */
  constructor(code, message, { cause, details } = {}) {
    super(message);
    this.name = 'ProductionError';
    this.code = code;
    if (cause !== undefined) this.cause = cause;
    if (details) this.details = details;
  }
}

const defaultTimer = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id),
};

const assertNumber = (name, value, min, max) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} debe ser un número entre ${min} y ${max}.`);
  }
};

export class ProductionEngine extends EventTarget {
  #duration;
  #tickInterval;
  #taskTimeout;
  #timer;
  #stages;
  #state = ProductionState.IDLE;
  #progress = 0;
  #stageIndex = -1;
  #design = null;
  #task = null;
  #result = undefined;
  #error = null;
  #timeoutId = null;
  #runId = 0;
  #settle = null;

  /**
   * @param {object} [options]
   * @param {number} [options.duration=3000] ms que tarda la cinta (0–60000).
   * @param {number} [options.tickInterval=40] ms entre actualizaciones (1–1000).
   * @param {number} [options.taskTimeout=10000] ms máximos para la tarea final (1–120000).
   * @param {Array} [options.stages] estaciones de la cadena.
   * @param {{setTimeout: Function, clearTimeout: Function}} [options.timer] temporizador inyectable.
   */
  constructor({ duration = 3000, tickInterval = 40, taskTimeout = 10000, stages = PRODUCTION_STAGES, timer = defaultTimer } = {}) {
    super();
    this.duration = duration;
    assertNumber('tickInterval', tickInterval, 1, 1000);
    assertNumber('taskTimeout', taskTimeout, 1, 120000);
    if (!Array.isArray(stages) || stages.length === 0 || stages.some((s) => !s || typeof s.id !== 'string' || typeof s.label !== 'string')) {
      throw new TypeError('stages debe ser una lista no vacía de estaciones con id y label.');
    }
    if (!timer || typeof timer.setTimeout !== 'function' || typeof timer.clearTimeout !== 'function') {
      throw new TypeError('timer debe ofrecer setTimeout y clearTimeout.');
    }
    this.#tickInterval = tickInterval;
    this.#taskTimeout = taskTimeout;
    this.#stages = Object.freeze(stages.map((s) => Object.freeze({ ...s })));
    this.#timer = timer;
  }

  get duration() { return this.#duration; }
  set duration(value) {
    assertNumber('duration', value, 0, 60000);
    this.#duration = value;
  }

  get state() { return this.#state; }
  get progress() { return this.#progress; }
  get stageIndex() { return this.#stageIndex; }
  get stage() { return this.#stages[this.#stageIndex] ?? null; }
  get stages() { return this.#stages; }
  get design() { return this.#design; }
  get result() { return this.#result; }
  get error() { return this.#error; }
  /** true mientras la cinta avanza o se ejecuta la tarea final. */
  get busy() { return this.#state === ProductionState.RUNNING || this.#state === ProductionState.FINALIZING; }
  /** true si cancel() tendría efecto. */
  get cancellable() { return this.#state === ProductionState.RUNNING; }
  /** true si hay una producción fallida o cancelada que se puede repetir. */
  get canRetry() { return !this.busy && this.#design !== null && (this.#state === ProductionState.FAILED || this.#state === ProductionState.CANCELLED); }

  /**
   * Empieza a fabricar.
   * @param {object} design diseño válido (ver validateDesign).
   * @param {(design: object) => any} [task] tarea final, puede devolver una promesa.
   * @returns {Promise<any>} resultado de la tarea; se rechaza con ProductionError.
   */
  start(design, task) {
    if (this.busy) {
      return Promise.reject(new ProductionError('BUSY', 'La máquina ya está fabricando un patito.'));
    }
    const check = validateDesign(design);
    if (!check.valid) {
      return Promise.reject(new ProductionError('INVALID_DESIGN', Object.values(check.errors)[0], { details: check.errors }));
    }
    if (task !== undefined && typeof task !== 'function') {
      return Promise.reject(new TypeError('task debe ser una función.'));
    }
    this.#design = check.design;
    this.#task = task ?? null;
    return this.#run();
  }

  /** Repite la última producción fallida o cancelada. */
  retry() {
    if (!this.canRetry) {
      return Promise.reject(new ProductionError('NOTHING_TO_RETRY', 'No hay ninguna fabricación que reintentar.'));
    }
    return this.#run();
  }

  /** Detiene la cinta. Solo funciona antes de la tarea final. @returns {boolean} */
  cancel() {
    if (!this.cancellable) return false;
    this.#clearTimer();
    this.#runId += 1;
    this.#setState(ProductionState.CANCELLED);
    this.#emit('cancel', { design: this.#design, progress: this.#progress });
    this.#settle?.reject(new ProductionError('CANCELLED', 'Fabricación detenida.'));
    this.#settle = null;
    return true;
  }

  /** Vuelve a reposo. No hace nada mientras está ocupada. @returns {boolean} */
  reset() {
    if (this.busy) return false;
    this.#design = null;
    this.#task = null;
    this.#result = undefined;
    this.#error = null;
    this.#progress = 0;
    this.#stageIndex = -1;
    this.#setState(ProductionState.IDLE);
    this.#emit('progress', { progress: 0, stageIndex: -1, stage: null });
    return true;
  }

  #run() {
    const runId = ++this.#runId;
    this.#result = undefined;
    this.#error = null;
    this.#progress = 0;
    this.#stageIndex = -1;
    const promise = new Promise((resolve, reject) => { this.#settle = { resolve, reject }; });
    this.#setState(ProductionState.RUNNING);
    this.#emit('start', { design: this.#design });
    this.#advance(runId, 0);
    return promise;
  }

  #advance(runId, elapsed) {
    if (runId !== this.#runId) return;
    const progress = this.#duration === 0 ? 100 : Math.min(100, Math.floor((elapsed / this.#duration) * 100));
    this.#updateProgress(progress);
    if (progress >= 100) {
      this.#finalize(runId);
      return;
    }
    this.#timeoutId = this.#timer.setTimeout(() => this.#advance(runId, elapsed + this.#tickInterval), this.#tickInterval);
  }

  #updateProgress(progress) {
    const size = 100 / this.#stages.length;
    const stageIndex = Math.min(this.#stages.length - 1, Math.floor(progress / size));
    this.#progress = progress;
    // Aunque el progreso avance a saltos, ninguna estación se queda sin anunciar.
    while (this.#stageIndex < stageIndex) {
      this.#stageIndex += 1;
      this.#emit('stagechange', { stageIndex: this.#stageIndex, stage: this.stage });
    }
    this.#emit('progress', { progress, stageIndex, stage: this.stage });
  }

  async #finalize(runId) {
    this.#setState(ProductionState.FINALIZING);
    try {
      const result = this.#task ? await this.#withTimeout(Promise.resolve().then(() => this.#task(this.#design))) : undefined;
      if (runId !== this.#runId) return;
      this.#result = result;
      this.#setState(ProductionState.COMPLETED);
      this.#emit('complete', { design: this.#design, result });
      this.#settle?.resolve(result);
    } catch (cause) {
      if (runId !== this.#runId) return;
      const error = cause instanceof ProductionError
        ? cause
        : new ProductionError('TASK_FAILED', cause?.message || 'La máquina se atascó al terminar el patito.', { cause });
      this.#error = error;
      this.#setState(ProductionState.FAILED);
      this.#emit('fail', { design: this.#design, error });
      this.#settle?.reject(error);
    } finally {
      if (runId === this.#runId) {
        this.#clearTimer();
        this.#settle = null;
      }
    }
  }

  #withTimeout(promise) {
    return new Promise((resolve, reject) => {
      this.#timeoutId = this.#timer.setTimeout(() => {
        reject(new ProductionError('TIMEOUT', 'La fábrica tardó demasiado en responder. Inténtalo de nuevo.'));
      }, this.#taskTimeout);
      promise.then(resolve, reject);
    });
  }

  #clearTimer() {
    if (this.#timeoutId !== null) this.#timer.clearTimeout(this.#timeoutId);
    this.#timeoutId = null;
  }

  #setState(next) {
    const previous = this.#state;
    this.#state = next;
    if (previous !== next) this.#emit('statechange', { state: next, previousState: previous });
  }

  #emit(type, detail) {
    this.dispatchEvent(new DetailEvent(type, { detail }));
  }
}

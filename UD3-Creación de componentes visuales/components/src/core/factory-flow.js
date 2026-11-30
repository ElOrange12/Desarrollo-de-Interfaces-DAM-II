/**
 * Recorrido del patito por las estaciones de diseño de la fábrica y progresión del jugador.
 * Lógica pura: sin DOM, se puede probar en Node.
 *
 *   Pintura → Accesorios → Expresión → Nombre → Fabricación → Salida
 *
 * Cada estación puede exigir un requisito para salir de ella:
 *   - requires: 'name'  → el nombre debe ser válido.
 *   - requires: 'built' → el patito debe estar fabricado (markBuilt()).
 * @module core/factory-flow
 */
import { DEFAULT_DESIGN, normalizeDesign, rarityOf, validateDesign, validateName } from './duck-model.js';
import { DetailEvent } from './events.js';

/** Estaciones por defecto del recorrido. */
export const FACTORY_STATIONS = Object.freeze([
  { id: 'paint', label: 'Pintura', icon: '🎨', title: 'Elige los colores', instruction: 'Escoge el color del cuerpo y el del pico.' },
  { id: 'accessory', label: 'Accesorios', icon: '🎩', title: 'Añade un accesorio', instruction: 'Todo buen pato necesita estilo. Elige uno… o ninguno.' },
  { id: 'expression', label: 'Expresión', icon: '😊', title: 'Escoge su cara', instruction: 'Cada patito tiene su carácter. ¿Cómo se siente el tuyo?' },
  { id: 'name', label: 'Nombre', icon: '✏️', title: 'Ponle un nombre', instruction: 'Escribe un nombre de 1 a 24 caracteres. ¡Se permiten emojis!', requires: 'name' },
  { id: 'build', label: 'Fabricación', icon: '🏭', title: 'Enciende la máquina', instruction: 'Revisa el diseño y pon en marcha la cadena de montaje.', requires: 'built' },
  { id: 'save', label: 'Salida', icon: '📦', title: '¡Patito terminado!', instruction: 'Guárdalo en tu colección para ganar experiencia.' },
].map((station) => Object.freeze(station)));

const REQUIREMENTS = new Set(['name', 'built']);

export class FactoryFlow extends EventTarget {
  #stations;
  #index = 0;
  #reached = 0;
  #design;
  #built = false;
  #locked = false;

  /**
   * @param {object} [options]
   * @param {Array<{id: string, label: string, requires?: 'name'|'built'}>} [options.stations]
   * @param {object} [options.design] diseño inicial (los valores inválidos toman el predeterminado).
   */
  constructor({ stations = FACTORY_STATIONS, design = {} } = {}) {
    super();
    if (!Array.isArray(stations) || stations.length < 2) {
      throw new TypeError('stations debe ser una lista de al menos dos estaciones.');
    }
    const ids = new Set();
    stations.forEach((station, index) => {
      if (!station || typeof station.id !== 'string' || !station.id || typeof station.label !== 'string' || !station.label) {
        throw new TypeError(`La estación ${index} necesita id y label.`);
      }
      if (station.requires !== undefined && !REQUIREMENTS.has(station.requires)) {
        throw new TypeError(`Requisito desconocido en la estación ${station.id}: ${station.requires}.`);
      }
      if (ids.has(station.id)) throw new TypeError(`Estación repetida: ${station.id}.`);
      ids.add(station.id);
    });
    this.#stations = Object.freeze(stations.map((station) => Object.freeze({ ...station })));
    this.#design = normalizeDesign({ ...DEFAULT_DESIGN, ...design });
  }

  get stations() { return this.#stations; }
  /** Índice de la estación actual. */
  get index() { return this.#index; }
  get station() { return this.#stations[this.#index]; }
  /** Índice más lejano al que se ha llegado (se puede volver a cualquiera anterior). */
  get reached() { return this.#reached; }
  /** Diseño actual (copia inmutable). El nombre se guarda tal cual se escribió. */
  get design() { return this.#design; }
  /** true cuando el patito ya está fabricado: el diseño queda bloqueado. */
  get built() { return this.#built; }
  /** true mientras la máquina trabaja: no se puede navegar ni editar. */
  get locked() { return this.#locked; }
  get isFirst() { return this.#index === 0; }
  get isLast() { return this.#index === this.#stations.length - 1; }
  /** true si el diseño se puede modificar ahora mismo. */
  get editable() { return !this.#locked && !this.#built; }

  /**
   * Cambia campos del diseño.
   * @returns {boolean} false si ahora no se puede editar.
   * @throws {RangeError} si algún campo (salvo el nombre) no es válido.
   */
  update(changes) {
    if (!changes || typeof changes !== 'object') throw new TypeError('changes debe ser un objeto.');
    if (!this.editable) return false;
    const candidate = { ...this.#design, ...changes };
    if (typeof candidate.name !== 'string') throw new TypeError('name debe ser un texto.');
    const check = validateDesign({ ...candidate, name: 'ok' });
    if (!check.valid) throw new RangeError(Object.values(check.errors)[0]);
    this.#design = Object.freeze({ ...check.design, name: candidate.name });
    this.#emit('change', { design: this.#design });
    return true;
  }

  /**
   * Comprueba si se puede salir de una estación.
   * @returns {{ok: boolean, error: string|null}}
   */
  check(index = this.#index) {
    const station = this.#stations[index];
    if (!station) return { ok: false, error: 'Esa estación no existe.' };
    if (station.requires === 'name') {
      const name = validateName(this.#design.name);
      return name.valid ? { ok: true, error: null } : { ok: false, error: name.error };
    }
    if (station.requires === 'built' && !this.#built) {
      return { ok: false, error: 'Primero hay que fabricar el patito.' };
    }
    return { ok: true, error: null };
  }

  /** Avanza a la siguiente estación si se cumple el requisito actual. */
  next() {
    if (this.#locked) return this.#blocked('La fábrica está trabajando. Espera un momento.');
    if (this.isLast) return { ok: false, error: 'Ya estás en la última estación.' };
    const result = this.check();
    if (!result.ok) return this.#blocked(result.error);
    this.#move(this.#index + 1);
    return { ok: true, error: null };
  }

  /** Vuelve a la estación anterior. @returns {boolean} */
  back() {
    if (this.#locked || this.#built || this.isFirst) return false;
    this.#move(this.#index - 1);
    return true;
  }

  /**
   * Salta a otra estación. Hacia atrás: cualquiera ya visitada. Hacia delante: solo
   * hasta `reached` y comprobando los requisitos de las estaciones intermedias.
   * @returns {{ok: boolean, error: string|null}}
   */
  goTo(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.#stations.length) {
      throw new RangeError(`index debe ser un entero entre 0 y ${this.#stations.length - 1}.`);
    }
    if (index === this.#index) return { ok: true, error: null };
    if (this.#locked) return this.#blocked('La fábrica está trabajando. Espera un momento.');
    if (this.#built) return this.#blocked('El patito ya está fabricado: guárdalo o rediséñalo.');
    if (index > this.#reached) return this.#blocked('Todavía no has llegado a esa estación.');
    for (let i = this.#index; i < index; i++) {
      const result = this.check(i);
      if (!result.ok) {
        if (i !== this.#index) this.#move(i);
        return this.#blocked(result.error);
      }
    }
    this.#move(index);
    return { ok: true, error: null };
  }

  /** Bloquea la navegación y la edición (mientras se fabrica). */
  lock() { this.#setLocked(true); }
  unlock() { this.#setLocked(false); }

  /**
   * Marca el patito como fabricado y, si la estación actual lo exigía, avanza.
   * @returns {boolean}
   */
  markBuilt() {
    if (!validateName(this.#design.name).valid) return false;
    this.#built = true;
    this.#locked = false;
    this.#emit('change', { design: this.#design });
    if (this.station.requires === 'built' && !this.isLast) this.#move(this.#index + 1);
    return true;
  }

  /**
   * Empieza un patito nuevo en la primera estación.
   * @param {{design?: object, keepDesign?: boolean}} [options]
   */
  restart({ design, keepDesign = false } = {}) {
    this.#built = false;
    this.#locked = false;
    this.#reached = 0;
    if (!keepDesign) this.#design = normalizeDesign({ ...DEFAULT_DESIGN, ...(design ?? {}), name: design?.name ?? '' });
    this.#emit('change', { design: this.#design });
    this.#move(0, { force: true });
  }

  #setLocked(value) {
    if (this.#locked === value) return;
    this.#locked = value;
    this.#emit('change', { design: this.#design });
  }

  #move(index, { force = false } = {}) {
    const previousIndex = this.#index;
    if (index === previousIndex && !force) return;
    this.#index = index;
    this.#reached = Math.max(this.#reached, index);
    this.#emit('stationchange', { index, previousIndex, station: this.station });
  }

  #blocked(error) {
    this.#emit('blocked', { index: this.#index, station: this.station, error });
    return { ok: false, error };
  }

  #emit(type, detail) {
    this.dispatchEvent(new DetailEvent(type, { detail }));
  }
}

// ------------------------------------------------------------------ Progresión

export const XP_PER_LEVEL = 50;
export const LEVEL_TITLES = Object.freeze(['Aprendiz de patitos', 'Operario del cuac', 'Jefe de patitos', 'Maestro del cuac', 'Leyenda del estanque']);

/** Experiencia que da un patito: 10 + 10 por cada nivel de rareza (10–50). */
export function xpForDuck(design) {
  return 10 + 10 * rarityOf(design).level;
}

/**
 * Progresión del jugador a partir de su colección.
 * @param {Array<object>} ducks
 * @returns {{xp: number, level: number, title: string, levelXp: number, nextLevelXp: number, ratio: number}}
 */
export function progressionOf(ducks) {
  if (!Array.isArray(ducks)) throw new TypeError('ducks debe ser una lista.');
  const xp = ducks.reduce((total, duck) => total + xpForDuck(duck), 0);
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const levelXp = xp % XP_PER_LEVEL;
  return {
    xp,
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    levelXp,
    nextLevelXp: XP_PER_LEVEL,
    ratio: levelXp / XP_PER_LEVEL,
  };
}

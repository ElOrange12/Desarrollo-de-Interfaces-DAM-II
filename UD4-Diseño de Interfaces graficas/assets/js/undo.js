/**
 * Pila de deshacer y rehacer basada en estados completos. Los diseños se tratan como
 * inmutables (cada cambio crea uno nuevo), así que guardar el estado anterior es seguro.
 */
export class UndoHistory {
  /**
   * @param {number} limit   número máximo de pasos
   * @param {{sizeOf?: (state: any) => number, budget?: number}} options
   *        sizeOf y budget limitan la memoria: con diseños enormes se guardan menos pasos
   *        (siempre al menos el último), para no agotar la memoria del navegador.
   */
  constructor(limit = 100, { sizeOf = () => 0, budget = Infinity } = {}) {
    this.limit = limit;
    this.sizeOf = sizeOf;
    this.budget = budget;
    this.undoStack = [];
    this.redoStack = [];
    this.onChange = () => {};
  }

  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }

  /** Registra el estado ANTERIOR a un cambio. Lo que se podía rehacer se descarta. */
  push(previous) {
    this.undoStack.push(previous);
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    let used = this.undoStack.reduce((sum, s) => sum + this.sizeOf(s), 0);
    while (this.undoStack.length > 1 && used > this.budget) used -= this.sizeOf(this.undoStack.shift());
    this.redoStack = [];
    this.onChange();
  }

  undo(current) {
    if (!this.canUndo) return null;
    this.redoStack.push(current);
    const previous = this.undoStack.pop();
    this.onChange();
    return previous;
  }

  redo(current) {
    if (!this.canRedo) return null;
    this.undoStack.push(current);
    const next = this.redoStack.pop();
    this.onChange();
    return next;
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
    this.onChange();
  }
}

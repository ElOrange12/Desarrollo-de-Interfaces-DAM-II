/**
 * Orange Duck Components: punto de entrada del paquete.
 *
 * Importar este módulo registra todos los componentes con su etiqueta por defecto
 * (si `customElements` existe y la etiqueta está libre) y exporta sus clases
 * junto con el núcleo de dominio.
 */
import { DuckPreview } from './components/duck-preview.js';
import { ColorSelector } from './components/color-selector.js';
import { AccessorySelector, ExpressionSelector } from './components/chip-selectors.js';
import { ProductionProgress } from './components/production-progress.js';
import { ProductionMachine } from './components/production-machine.js';
import { DuckCollection } from './components/duck-collection.js';
import { ConveyorBelt } from './components/duck-conveyor.js';
import { AssemblyLine } from './components/duck-assembly-line.js';
import { MorseKeypad } from './components/morse-keypad.js';

export * from './core/index.js';
export { PROGRESS_STATUSES } from './components/production-progress.js';
export {
  DuckPreview, ColorSelector, AccessorySelector, ExpressionSelector,
  ProductionProgress, ProductionMachine, DuckCollection, ConveyorBelt,
  AssemblyLine, MorseKeypad,
};

/** Todos los componentes, por nombre de etiqueta. */
export const COMPONENTS = Object.freeze({
  [DuckPreview.defaultTag]: DuckPreview,
  [ColorSelector.defaultTag]: ColorSelector,
  [AccessorySelector.defaultTag]: AccessorySelector,
  [ExpressionSelector.defaultTag]: ExpressionSelector,
  [ProductionProgress.defaultTag]: ProductionProgress,
  [ProductionMachine.defaultTag]: ProductionMachine,
  [DuckCollection.defaultTag]: DuckCollection,
  [ConveyorBelt.defaultTag]: ConveyorBelt,
  [AssemblyLine.defaultTag]: AssemblyLine,
  [MorseKeypad.defaultTag]: MorseKeypad,
});

/** Registra todos los componentes (es idempotente). */
export function defineComponents() {
  if (typeof customElements === 'undefined') return;
  for (const ElementClass of Object.values(COMPONENTS)) ElementClass.define();
}

defineComponents();

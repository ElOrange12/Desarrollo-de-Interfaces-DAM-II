/**
 * <duck-color-selector>: elige un color entre muestras redondas.
 * Sirve tanto para el cuerpo como para el pico cambiando `options` y `label`.
 * @module components/color-selector
 */
import { BODY_COLORS, isHexColor } from '../core/duck-model.js';
import { readableTextColor } from '../core/duck-svg.js';
import { OptionGroupElement } from './option-group.js';

export class ColorSelector extends OptionGroupElement {
  static defaultTag = 'duck-color-selector';
  static defaultOptions = BODY_COLORS;
  static defaultLabel = 'Color';
  static changeEvent = 'color-change';
  static showCaption = true;
  static styles = `
    .option {
      width: var(--odf-swatch-size, 42px); height: var(--odf-swatch-size, 42px);
      border-radius: 50%; border: 3px solid #fff; padding: 0; background: none;
      box-shadow: 0 2px 0 #d8c8a8; overflow: hidden;
    }
    .option.selected { box-shadow: 0 0 0 3px var(--_accent), 0 3px 0 #d8c8a8; }
    .swatch { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 50%; }
    .check { font-weight: 900; font-size: 18px; opacity: 0; transform: scale(.4); transition: .15s; }
    .option.selected .check { opacity: 1; transform: scale(1); }
  `;

  static validateOption(option) {
    return isHexColor(option.value) ? null : 'value debe ser un color con formato #rrggbb.';
  }

  renderOption(option) {
    // option.value ya está validado como #rrggbb: es seguro dentro del estilo.
    return `<span class="swatch" style="background:${option.value}"><span class="check" aria-hidden="true" style="color:${readableTextColor(option.value)}">✓</span></span>`;
  }

  optionLabel(option) {
    return option.label;
  }
}

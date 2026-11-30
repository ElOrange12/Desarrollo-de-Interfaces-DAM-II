/**
 * <duck-accessory-selector> y <duck-expression-selector>: selectores de "fichas"
 * con icono y texto visible.
 * @module components/chip-selectors
 */
import { ACCESSORIES, EXPRESSIONS, escapeHtml } from '../core/duck-model.js';
import { OptionGroupElement } from './option-group.js';

const CHIP_CSS = `
  .option {
    display: inline-flex; align-items: center; gap: 6px;
    min-height: 42px; padding: 8px 13px;
    border: 2px solid var(--_line); border-radius: 11px;
    background: var(--_surface); color: var(--_muted);
    font-size: 14px; font-weight: 800;
  }
  .option:not(:disabled):hover { border-color: #f0b853; color: var(--_ink); }
  .option.selected { background: var(--_soft); border-color: #e9a53e; color: var(--_ink); box-shadow: 0 3px 0 #e1c582; }
  .icon { font-size: 18px; line-height: 1; }
  .mark { width: 0; overflow: hidden; color: var(--_accent-strong); transition: width .15s; }
  .option.selected .mark { width: 1em; }
`;

class ChipSelector extends OptionGroupElement {
  static styles = CHIP_CSS;

  static validateOption(option) {
    return option.icon === undefined || typeof option.icon === 'string' ? null : 'icon debe ser un texto.';
  }

  renderOption(option) {
    const icon = option.icon ? `<span class="icon" aria-hidden="true">${escapeHtml(option.icon)}</span>` : '';
    return `${icon}<span>${escapeHtml(option.label)}</span><span class="mark" aria-hidden="true">✓</span>`;
  }
}

export class AccessorySelector extends ChipSelector {
  static defaultTag = 'duck-accessory-selector';
  static defaultOptions = ACCESSORIES;
  static defaultLabel = 'Accesorio';
  static changeEvent = 'accessory-change';
}

export class ExpressionSelector extends ChipSelector {
  static defaultTag = 'duck-expression-selector';
  static defaultOptions = EXPRESSIONS;
  static defaultLabel = 'Expresión';
  static changeEvent = 'expression-change';
}

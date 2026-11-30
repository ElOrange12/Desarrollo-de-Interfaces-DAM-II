/**
 * Diálogos con las mismas reglas en toda la aplicación:
 * - Se usa <dialog> nativo con showModal(): el foco queda dentro y Esc cierra sin cambiar nada.
 * - Los botones dicen la acción («Eliminar», «Guardar»), no «Aceptar».
 * - En las acciones destructivas el foco inicial está en «Cancelar» (Intro no borra nada).
 * - Al cerrar, el foco vuelve al elemento que abrió el diálogo.
 * - Los errores dicen qué hacer; el detalle técnico va aparte, plegado.
 */
import { validateName } from './validation.js';

const $ = (sel) => document.querySelector(sel);

/** Abre un diálogo y devuelve una promesa que se resuelve al cerrarlo (con su returnValue). */
export function openDialog(dialog, focusTarget = null) {
  const opener = document.activeElement;
  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => dialog.close('cancel'); });
    dialog.addEventListener('close', () => {
      if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus();
      resolve(dialog.returnValue);
    }, { once: true });
    dialog.showModal();
    if (focusTarget) focusTarget.focus();
  });
}

/**
 * Confirmación con botones con nombre de acción.
 * @param {{title: string, text: string, action: string, destructive?: boolean, type?: string, extra?: {label: string, value: string}}} o
 * @returns {Promise<string>} 'ok', el valor de `extra` o 'cancel'
 */
export function confirmDialog({ title, text, action, destructive = false, type = 'warning', extra = null, cancel = 'Cancelar' }) {
  const dialog = $('#dlg-confirm');
  dialog.dataset.type = type;
  $('#confirm-title span').textContent = title;
  $('#confirm-icon use').setAttribute('href', `#i-${type === 'error' ? 'error' : type === 'info' ? 'info' : 'warning'}`);
  $('#confirm-text').textContent = text;
  const buttons = $('#confirm-buttons');
  buttons.replaceChildren();
  const make = (label, value, cls) => {
    const b = document.createElement('button');
    b.type = 'submit';
    b.value = value;
    b.className = `button ${cls}`;
    b.textContent = label;
    buttons.append(b);
    return b;
  };
  const cancelButton = cancel ? make(cancel, 'cancel', '') : null;
  if (extra) make(extra.label, extra.value, '');
  const actionButton = make(action, 'ok', destructive ? 'button-danger' : 'button-primary');
  return openDialog(dialog, destructive && cancelButton ? cancelButton : actionButton)
    .then((value) => value || 'cancel');
}

/** Error con instrucciones y, si hay, detalles técnicos plegados. */
export function errorDialog(title, text, detail = '') {
  const dialog = $('#dlg-confirm');
  const promise = confirmDialog({ title, text, action: 'Entendido', type: 'error', cancel: null });
  if (detail) {
    const details = document.createElement('details');
    details.className = 'tech';
    details.innerHTML = '<summary>Detalles técnicos (por si necesitas pedir ayuda)</summary><pre></pre>';
    details.querySelector('pre').textContent = detail;
    $('#confirm-text').after(details);
    dialog.addEventListener('close', () => details.remove(), { once: true });
  }
  return promise;
}

/**
 * Pide un nombre. El diálogo no se cierra si el nombre no es válido: conserva el texto y
 * explica el error debajo del campo. `check` permite una comprobación extra (por ejemplo, del servidor)
 * que devuelve un mensaje de error o null.
 */
export function askName({ title, text, initial = '', action = 'Guardar', check = null }) {
  const dialog = $('#dlg-name');
  const form = $('#name-form');
  const input = $('#name-input');
  const error = $('#name-error');
  $('#name-title').textContent = title;
  $('#name-text').textContent = text;
  $('#name-ok').textContent = action;
  input.value = initial;
  const showError = (message) => {
    error.textContent = message;
    error.hidden = !message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  };
  showError('');
  input.oninput = () => showError('');

  return new Promise((resolve) => {
    let result = null;
    form.onsubmit = async (e) => {
      e.preventDefault();
      const problem = validateName(input.value) || (check ? await check(input.value.trim()) : null);
      if (problem) {
        showError(problem);
        input.focus();
        return;
      }
      result = input.value.trim();
      dialog.close('ok');
    };
    openDialog(dialog, input).then(() => resolve(result));
    input.select();
  });
}

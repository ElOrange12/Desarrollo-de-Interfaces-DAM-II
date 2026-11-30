/**
 * Barra de menús y menús contextuales accesibles (patrón «menubar» de WAI-ARIA APG).
 *
 * Barra: ← → entre menús · ↓ / Intro / Espacio abren · ↑ abre en el último elemento ·
 *        Inicio / Fin · Alt+Mayús+letra abre el menú cuya letra está subrayada.
 * Menú:  ↑ ↓ (circulares) · Inicio / Fin · → abre un submenú o pasa al menú siguiente ·
 *        ← cierra el submenú o pasa al anterior · Intro / Espacio activan · Esc cierra y
 *        devuelve el foco · Tab cierra · una letra salta al elemento que empieza por ella.
 * Los elementos con aria-disabled="true" se pueden recorrer pero no se activan (así se ve que existen).
 */

const ITEM_SELECTOR = ':scope > li > [role^="menuitem"]';
const items = (menu) => [...menu.querySelectorAll(ITEM_SELECTOR)];
const submenuOf = (item) => item.parentElement.querySelector(':scope > [role="menu"]');
const isOpen = (menu) => menu && !menu.hidden;

export class MenuSystem {
  /**
   * @param {HTMLElement} menubar   <ul role="menubar">
   * @param {(command: string, item: HTMLElement) => void} onCommand
   * @param {(menu: HTMLElement) => void} beforeOpen  para rellenar menús dinámicos (Abrir reciente)
   */
  constructor(menubar, onCommand, beforeOpen = () => {}) {
    this.menubar = menubar;
    this.onCommand = onCommand;
    this.beforeOpen = beforeOpen;
    this.topItems = [...menubar.querySelectorAll(':scope > li > [role="menuitem"]')];
    this.openTop = null;       // botón de la barra cuyo menú está abierto
    this.context = null;       // menú contextual abierto
    this.returnFocus = null;

    this.topItems.forEach((item, i) => {
      item.tabIndex = i === 0 ? 0 : -1;
      item.addEventListener('click', () => (this.openTop === item ? this.closeAll(true) : this.openMenubar(item, false)));
      item.addEventListener('mouseenter', () => { if (this.openTop && this.openTop !== item) this.openMenubar(item, false); });
      item.addEventListener('keydown', (e) => this.onTopKey(e, item));
    });
    menubar.querySelectorAll('[role="menu"]').forEach((menu) => this.wireMenu(menu));

    document.addEventListener('pointerdown', (e) => {
      if ((this.openTop || this.context) && !e.target.closest('[role="menubar"], .context-menu')) this.closeAll(false);
    });
    // Alt+Mayús+letra abre el menú correspondiente (Alt solo lo usan los menús del navegador).
    document.addEventListener('keydown', (e) => {
      if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
      const item = this.topItems.find((t) => t.dataset.key === e.key.toLowerCase() || t.dataset.key === e.code.replace('Key', '').toLowerCase());
      if (item) {
        e.preventDefault();
        this.openMenubar(item, true);
      }
    });
  }

  /** Prepara un menú (de la barra o contextual) para teclado y ratón. */
  wireMenu(menu) {
    menu.addEventListener('keydown', (e) => this.onMenuKey(e, menu));
    menu.addEventListener('click', (e) => {
      const item = e.target.closest('[role^="menuitem"]');
      if (!item || !menu.contains(item) || item.closest('[role="menu"]') !== menu) return;
      this.activate(item);
    });
    menu.addEventListener('mouseover', (e) => {
      const item = e.target.closest('[role^="menuitem"]');
      if (!item || item.closest('[role="menu"]') !== menu) return;
      // Al pasar por encima se cierra cualquier submenú hermano y se abre el propio.
      items(menu).forEach((other) => { if (other !== item) this.closeSubmenu(other); });
      if (item.getAttribute('aria-haspopup') === 'menu') this.openSubmenu(item, false);
    });
    items(menu).forEach((item) => { item.tabIndex = -1; });
  }

  openMenubar(topItem, focusFirst, focusLast = false) {
    if (this.openTop && this.openTop !== topItem) this.closeMenubar();
    if (this.context) this.closeContext(false);
    const menu = submenuOf(topItem);
    this.beforeOpen(menu);
    this.topItems.forEach((t) => { t.tabIndex = t === topItem ? 0 : -1; });
    topItem.setAttribute('aria-expanded', 'true');
    menu.hidden = false;
    this.openTop = topItem;
    if (focusFirst || focusLast) this.focusItem(menu, focusLast ? -1 : 0);
    else topItem.focus();
  }

  closeMenubar() {
    if (!this.openTop) return;
    const menu = submenuOf(this.openTop);
    items(menu).forEach((item) => this.closeSubmenu(item));
    menu.hidden = true;
    this.openTop.setAttribute('aria-expanded', 'false');
    this.openTop = null;
  }

  openSubmenu(item, focusFirst) {
    const sub = submenuOf(item);
    if (!sub) return;
    this.beforeOpen(sub);
    item.setAttribute('aria-expanded', 'true');
    sub.hidden = false;
    if (focusFirst) this.focusItem(sub, 0);
  }

  closeSubmenu(item) {
    const sub = submenuOf(item);
    if (!sub || sub.hidden) return;
    items(sub).forEach((child) => this.closeSubmenu(child));
    sub.hidden = true;
    item.setAttribute('aria-expanded', 'false');
  }

  /** Abre un menú contextual en (x, y) de la ventana y lleva el foco al primer elemento. */
  openContext(menu, x, y, returnFocus) {
    this.closeAll(false);
    if (!menu.dataset.wired) { this.wireMenu(menu); menu.dataset.wired = '1'; }
    menu.hidden = false;
    const { innerWidth, innerHeight } = window;
    const rect = menu.getBoundingClientRect();
    menu.style.left = `${Math.min(x, innerWidth - rect.width - 4)}px`;
    menu.style.top = `${Math.min(y, innerHeight - rect.height - 4)}px`;
    this.context = menu;
    this.returnFocus = returnFocus;
    this.focusItem(menu, 0);
  }

  closeContext(restoreFocus) {
    if (!this.context) return;
    this.context.hidden = true;
    this.context = null;
    if (restoreFocus && this.returnFocus) this.returnFocus.focus();
  }

  closeAll(restoreFocus) {
    const top = this.openTop;
    this.closeMenubar();
    this.closeContext(restoreFocus);
    if (restoreFocus && top) top.focus();
  }

  focusItem(menu, index) {
    const list = items(menu);
    if (!list.length) return;
    const i = (index + list.length) % list.length;
    list[i].focus();
  }

  activate(item) {
    if (item.getAttribute('aria-disabled') === 'true') return;
    if (item.getAttribute('aria-haspopup') === 'menu') {
      this.openSubmenu(item, true);
      return;
    }
    const command = item.dataset.command;
    const wasContext = Boolean(this.context);
    this.closeAll(false);
    if (wasContext && this.returnFocus) this.returnFocus.focus();
    if (command) this.onCommand(command, item);
  }

  onTopKey(e, item) {
    const i = this.topItems.indexOf(item);
    const n = this.topItems.length;
    const go = (j) => {
      const target = this.topItems[(j + n) % n];
      if (this.openTop) this.openMenubar(target, true);
      else { this.topItems.forEach((t) => { t.tabIndex = t === target ? 0 : -1; }); target.focus(); }
    };
    switch (e.key) {
      case 'ArrowRight': go(i + 1); break;
      case 'ArrowLeft': go(i - 1); break;
      case 'Home': go(0); break;
      case 'End': go(n - 1); break;
      case 'ArrowDown': case 'Enter': case ' ': this.openMenubar(item, true); break;
      case 'ArrowUp': this.openMenubar(item, false, true); break;
      case 'Escape': this.closeAll(true); break;
      default: return;
    }
    e.preventDefault();
  }

  onMenuKey(e, menu) {
    const list = items(menu);
    const current = list.indexOf(document.activeElement);
    if (current === -1) return; // el evento viene de un submenú: ya lo ha tratado su propio menú
    const item = list[current];
    const parentItem = menu.parentElement.closest('li')?.querySelector(':scope > [role^="menuitem"]');
    const inSubmenu = parentItem && parentItem.closest('[role="menu"]');
    switch (e.key) {
      case 'ArrowDown': this.focusItem(menu, current + 1); break;
      case 'ArrowUp': this.focusItem(menu, current - 1); break;
      case 'Home': this.focusItem(menu, 0); break;
      case 'End': this.focusItem(menu, -1); break;
      case 'Enter': case ' ': this.activate(item); break;
      case 'ArrowRight':
        if (item.getAttribute('aria-haspopup') === 'menu') this.openSubmenu(item, true);
        else if (this.openTop) this.moveTop(1);
        break;
      case 'ArrowLeft':
        if (inSubmenu) { this.closeSubmenu(parentItem); parentItem.focus(); }
        else if (this.openTop) this.moveTop(-1);
        break;
      case 'Escape':
        if (inSubmenu) { this.closeSubmenu(parentItem); parentItem.focus(); }
        else this.closeAll(true);
        break;
      case 'Tab': this.closeAll(false); return; // sin preventDefault: Tab sigue su curso
      default: {
        if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
        // Búsqueda por la primera letra
        const letter = e.key.toLowerCase();
        const order = [...list.slice(current + 1), ...list.slice(0, current + 1)];
        const match = order.find((el) => el.textContent.trim().toLowerCase().startsWith(letter));
        if (match) match.focus();
      }
    }
    e.preventDefault();
    e.stopPropagation();
  }

  moveTop(delta) {
    const i = this.topItems.indexOf(this.openTop);
    const n = this.topItems.length;
    this.openMenubar(this.topItems[(i + delta + n) % n], true);
  }
}

/** Marca un elemento de menú como desactivado (sigue visible y se anuncia como no disponible). */
export function setMenuItemDisabled(item, disabled) {
  if (disabled) item.setAttribute('aria-disabled', 'true');
  else item.removeAttribute('aria-disabled');
}

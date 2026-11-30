/**
 * Visor de la cuadrícula de bloques.
 *
 * - Un <canvas> en posición absoluta, del tamaño de la zona visible, dibuja SOLO la parte visible.
 *   Encima hay una capa de desplazamiento transparente con un espaciador del tamaño del diseño,
 *   así se usan las barras de desplazamiento nativas aunque el diseño sea enorme.
 *   El canvas queda FUERA del contenido desplazable: si estuviera dentro, su tamaño haría
 *   aparecer y desaparecer las barras en bucle.
 * - Ratón: clic = seleccionar · doble clic = colocar/quitar · arrastrar = desplazar ·
 *   rueda = desplazar · Ctrl + rueda = zoom en el puntero · clic derecho = menú contextual.
 * - Teclado (con el visor enfocado): flechas = mover la selección (Mayús: de 5 en 5) ·
 *   Inicio/Fin · Espacio o Intro = colocar/quitar · + / − / 0 / 1 = zoom · C = coordenadas ·
 *   X = ejes · Esc = quitar la selección · Mayús+F10 o tecla Menú = menú contextual.
 * - Los colores salen de las variables CSS --grid-* para seguir el tema.
 */
import { getCell } from './geometry.js';
import { labelStep } from './exporters.js';

export const BASE_CELL = 16;
const MIN_CELL = 2;
const MAX_CELL = 64;
const ZOOM_FACTOR = 1.25;
const DRAG_THRESHOLD = 4;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export class GridView {
  constructor(container, canvas, spacer) {
    this.el = container;
    this.scroller = spacer.parentElement; // capa que se desplaza (contiene el espaciador)
    this.canvas = canvas;
    this.spacer = spacer;
    this.ctx = canvas.getContext('2d');
    this.grid = null;
    this.cell = BASE_CELL;
    this.showCoordinates = true;
    this.showAxes = false;
    this.showGridLines = true;
    this.selected = null;
    this.hover = null;
    this.palette = {};
    this.width = 0;
    this.height = 0;
    this.drag = null;
    this.frame = 0;

    // Retrollamadas que conecta app.js
    this.onSelect = () => {};
    this.onHover = () => {};
    this.onToggle = () => {};
    this.onZoom = () => {};
    this.onContextMenu = () => {};
    this.onKeyCommand = () => {};

    this.refreshPalette();
    // Se recoloca en el siguiente fotograma: cambiar el canvas dentro del propio aviso de tamaño
    // provocaría otra medición en el mismo fotograma («ResizeObserver loop»).
    let resizeFrame = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => this.layout());
    }).observe(this.scroller);
    this.scroller.addEventListener('scroll', () => this.redraw(), { passive: true });
    this.installPointer();
    this.installKeyboard();
  }

  // ---- Estado ------------------------------------------------------------------

  setGrid(grid, { fit = false } = {}) {
    this.grid = grid;
    if (this.selected && (!grid || this.selected.x >= grid.width || this.selected.y >= grid.height)) {
      this.select(null);
    }
    if (fit) this.fit();
    else this.layout();
  }

  setOption(name, value) {
    this[name] = value;
    this.layout();
  }

  /** Vuelve a leer los colores del tema (tras cambiar de tema). */
  refreshPalette() {
    const css = getComputedStyle(this.el);
    const v = (name) => css.getPropertyValue(name).trim();
    this.palette = {
      bg: v('--grid-bg'), empty: v('--grid-empty'), line: v('--grid-line'), major: v('--grid-major'),
      block: v('--block'), blockLight: v('--block-light'), blockDark: v('--block-dark'), axis: v('--axis'),
      selOuter: v('--sel-outer'), selInner: v('--sel-inner'), hover: v('--hover'),
      rulerBg: v('--ruler-bg'), rulerText: v('--ruler-text'), rulerHiBg: v('--ruler-hi-bg'),
      rulerHiText: v('--ruler-hi-text'), placeholder: v('--placeholder'), separator: v('--separator'),
    };
    this.fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) * 0.72;
    this.redraw();
  }

  select(cell) {
    const same = cell && this.selected && cell.x === this.selected.x && cell.y === this.selected.y;
    if (same || (!cell && !this.selected)) return;
    this.selected = cell;
    this.onSelect(cell);
    this.redraw();
  }

  /** Zoom en %, sin redondear (en diseños enormes puede ser menor que 1 %). */
  get zoomPercent() { return (this.cell / BASE_CELL) * 100; }
  get canZoomIn() { return this.cell < MAX_CELL; }
  get canZoomOut() { return this.cell > this.minCell() + 1e-9; }

  /** Tamaño de bloque que hace caber todo el diseño en el visor. */
  fitCell() {
    if (!this.grid || this.width <= 0) return MIN_CELL;
    return Math.min(
      (this.width - this.ruler - 24) / this.grid.width,
      (this.height - this.ruler - 24) / this.grid.height,
    );
  }

  /**
   * Zoom mínimo: 2 px por bloque, o menos si el diseño no cabe (sin límite de diámetro,
   * siempre se puede alejar hasta ver el diseño completo).
   */
  minCell() {
    return Math.max(1e-4, Math.min(MIN_CELL, this.fitCell()));
  }

  // ---- Medidas ------------------------------------------------------------------

  get ruler() {
    return this.showCoordinates ? Math.max(28, Math.ceil(this.fontSize * 2.4)) : 0;
  }

  get viewportWidth() { return Math.max(0, this.width - this.ruler); }
  get viewportHeight() { return Math.max(0, this.height - this.ruler); }
  get contentWidth() { return this.grid ? this.grid.width * this.cell : 0; }
  get contentHeight() { return this.grid ? this.grid.height * this.cell : 0; }

  /** X en pantalla (relativa al visor) de la columna 0. Si el diseño cabe, se centra. */
  originX() {
    const cw = this.contentWidth;
    return cw <= this.viewportWidth
      ? this.ruler + Math.floor((this.viewportWidth - cw) / 2)
      : this.ruler - this.scroller.scrollLeft;
  }

  originY() {
    const ch = this.contentHeight;
    return ch <= this.viewportHeight
      ? this.ruler + Math.floor((this.viewportHeight - ch) / 2)
      : this.ruler - this.scroller.scrollTop;
  }

  layout() {
    this.width = this.scroller.clientWidth;
    this.height = this.scroller.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.spacer.style.width = `${this.ruler + this.contentWidth}px`;
    this.spacer.style.height = `${this.ruler + this.contentHeight}px`;
    this.redraw();
  }

  // ---- Zoom y desplazamiento ---------------------------------------------------------

  zoomAt(requested, anchorX, anchorY) {
    if (!this.grid) return;
    const next = requested >= MIN_CELL
      ? clamp(Math.round(requested), MIN_CELL, MAX_CELL)
      : clamp(requested, this.minCell(), MIN_CELL);
    if (next === this.cell) return;
    const contentX = (anchorX - this.originX()) / this.cell;
    const contentY = (anchorY - this.originY()) / this.cell;
    this.cell = next;
    this.layout();
    this.scroller.scrollLeft = contentX * next - (anchorX - this.ruler);
    this.scroller.scrollTop = contentY * next - (anchorY - this.ruler);
    this.redraw();
    this.onZoom(this.zoomPercent);
  }

  zoomIn() { this.zoomAt(this.cell * ZOOM_FACTOR, this.ruler + this.viewportWidth / 2, this.ruler + this.viewportHeight / 2); }
  zoomOut() { this.zoomAt(this.cell / ZOOM_FACTOR, this.ruler + this.viewportWidth / 2, this.ruler + this.viewportHeight / 2); }
  actualSize() { this.zoomAt(BASE_CELL, this.ruler + this.viewportWidth / 2, this.ruler + this.viewportHeight / 2); }

  /** Ajusta el zoom para que todo el diseño quepa en el visor. */
  fit() {
    this.width = this.scroller.clientWidth;
    this.height = this.scroller.clientHeight;
    if (this.grid && this.width > 0) {
      const available = this.fitCell();
      this.cell = available >= MIN_CELL ? clamp(Math.floor(available), MIN_CELL, MAX_CELL) : Math.max(1e-4, available);
    }
    this.layout();
    this.scroller.scrollLeft = 0;
    this.scroller.scrollTop = 0;
    this.onZoom(this.zoomPercent);
  }

  /** Desplaza lo mínimo para que se vea la celda. */
  ensureVisible(c) {
    if (!c) return;
    const left = c.x * this.cell;
    const top = c.y * this.cell;
    if (this.contentWidth > this.viewportWidth) {
      if (left < this.scroller.scrollLeft) this.scroller.scrollLeft = left;
      else if (left + this.cell > this.scroller.scrollLeft + this.viewportWidth) this.scroller.scrollLeft = left + this.cell - this.viewportWidth;
    }
    if (this.contentHeight > this.viewportHeight) {
      if (top < this.scroller.scrollTop) this.scroller.scrollTop = top;
      else if (top + this.cell > this.scroller.scrollTop + this.viewportHeight) this.scroller.scrollTop = top + this.cell - this.viewportHeight;
    }
  }

  centerOn(c) {
    if (!c) return;
    this.scroller.scrollLeft = c.x * this.cell + this.cell / 2 - this.viewportWidth / 2;
    this.scroller.scrollTop = c.y * this.cell + this.cell / 2 - this.viewportHeight / 2;
  }

  /** Celda bajo un punto de la ventana (clientX/Y) o null. */
  cellAt(clientX, clientY) {
    if (!this.grid) return null;
    const rect = this.scroller.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < this.ruler || y < this.ruler || x > this.width || y > this.height) return null;
    const cx = Math.floor((x - this.originX()) / this.cell);
    const cy = Math.floor((y - this.originY()) / this.cell);
    return cx >= 0 && cy >= 0 && cx < this.grid.width && cy < this.grid.height ? { x: cx, y: cy } : null;
  }

  /** Centro de la celda seleccionada en coordenadas de la ventana (para el menú por teclado). */
  selectedClientPoint() {
    const rect = this.scroller.getBoundingClientRect();
    if (!this.selected) return { x: rect.left + this.width / 2, y: rect.top + this.height / 2 };
    return {
      x: rect.left + this.originX() + (this.selected.x + 0.5) * this.cell,
      y: rect.top + this.originY() + (this.selected.y + 0.5) * this.cell,
    };
  }

  // ---- Dibujo ---------------------------------------------------------------------

  redraw() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  draw() {
    const { ctx, palette: p, width: w, height: h } = this;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);
    const g = this.grid;
    if (!g) {
      ctx.fillStyle = p.placeholder;
      ctx.font = `${this.fontSize * 1.3}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Configura una figura y pulsa «Generar figura» para verla aquí.', w / 2, h / 2);
      return;
    }
    const ruler = this.ruler;
    const cell = this.cell;
    const ox = this.originX();
    const oy = this.originY();
    const c0 = Math.max(0, Math.floor((ruler - ox) / cell));
    const c1 = Math.min(g.width - 1, Math.floor((w - ox) / cell));
    const r0 = Math.max(0, Math.floor((ruler - oy) / cell));
    const r1 = Math.min(g.height - 1, Math.floor((h - oy) / cell));

    ctx.save();
    ctx.beginPath();
    ctx.rect(ruler, ruler, w - ruler, h - ruler);
    ctx.clip();

    ctx.fillStyle = p.empty;
    ctx.fillRect(ox, oy, g.width * cell, g.height * cell);
    const bevel = cell >= 6 ? Math.max(1, Math.floor(cell * 0.14)) : 0;
    if (cell < MIN_CELL) this.drawOverview(g, ox, oy, cell);
    for (let y = r0; y <= r1 && cell >= MIN_CELL; y++) {
      for (let x = c0; x <= c1; x++) {
        if (!getCell(g, x, y)) continue;
        const px = ox + x * cell;
        const py = oy + y * cell;
        ctx.fillStyle = p.block;
        ctx.fillRect(px, py, cell, cell);
        if (bevel) {
          // Relieve: el bloque se distingue también por la forma, no solo por el color.
          ctx.fillStyle = p.blockLight;
          ctx.fillRect(px, py, cell, bevel);
          ctx.fillRect(px, py, bevel, cell);
          ctx.fillStyle = p.blockDark;
          ctx.fillRect(px, py + cell - bevel, cell, bevel);
          ctx.fillRect(px + cell - bevel, py, bevel, cell);
        }
      }
    }

    if (this.showGridLines && cell >= 4) this.drawGridLines(g, ox, oy, cell, c0, c1, r0, r1);
    if (this.showAxes) {
      ctx.strokeStyle = p.axis;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]); // discontinua: el eje se reconoce por la forma
      const cx = ox + (g.width * cell) / 2;
      const cy = oy + (g.height * cell) / 2;
      ctx.beginPath();
      ctx.moveTo(cx, oy); ctx.lineTo(cx, oy + g.height * cell);
      ctx.moveTo(ox, cy); ctx.lineTo(ox + g.width * cell, cy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const { hover, selected } = this;
    if (hover && !(selected && hover.x === selected.x && hover.y === selected.y)) {
      ctx.strokeStyle = p.hover;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox + hover.x * cell + 0.75, oy + hover.y * cell + 0.75, cell - 1.5, cell - 1.5);
    }
    if (selected) {
      // Doble anillo oscuro + claro: visible sobre bloque y sobre celda vacía.
      const grow = cell < 8 ? 3 : 1;
      const sx = ox + selected.x * cell - grow;
      const sy = oy + selected.y * cell - grow;
      const size = cell + grow * 2;
      ctx.strokeStyle = p.selOuter;
      ctx.lineWidth = 4;
      ctx.strokeRect(sx, sy, size, size);
      ctx.strokeStyle = p.selInner;
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, sy, size, size);
    }
    ctx.restore();

    if (ruler) this.drawRulers(g, ox, oy, cell, c0, c1, r0, r1);
  }

  /**
   * Vista general (menos de 2 px por bloque): se dibuja píxel a píxel a partir de una pirámide
   * de reducciones en la que cada celda vale «bloque» si ALGUNA de las que agrupa lo es. Así el
   * coste depende del tamaño del visor y no del diseño, y un contorno de 1 bloque no desaparece.
   */
  drawOverview(g, ox, oy, cell) {
    let k = 0;
    while (cell * 2 ** k < 1) k++;
    const L = this.level(g, k);
    const lc = cell * 2 ** k; // píxeles por celda del nivel (≥ 1)
    const left = Math.max(this.ruler, Math.floor(ox));
    const top = Math.max(this.ruler, Math.floor(oy));
    const right = Math.min(this.width, Math.ceil(ox + g.width * cell));
    const bottom = Math.min(this.height, Math.ceil(oy + g.height * cell));
    const vw = right - left;
    const vh = bottom - top;
    if (vw <= 0 || vh <= 0) return;
    const img = new ImageData(vw, vh);
    const [r, gg, b] = this.rgb(this.palette.block);
    for (let py = 0; py < vh; py++) {
      const ly = Math.floor((top + py + 0.5 - oy) / lc);
      if (ly < 0 || ly >= L.h) continue;
      for (let px = 0; px < vw; px++) {
        const lx = Math.floor((left + px + 0.5 - ox) / lc);
        if (lx < 0 || lx >= L.w || !L.c[ly * L.w + lx]) continue;
        const i = (py * vw + px) * 4;
        img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
    }
    this.off ??= document.createElement('canvas');
    this.off.width = vw;
    this.off.height = vh;
    this.off.getContext('2d').putImageData(img, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.off, left, top);
  }

  /** Nivel k de la pirámide (nivel 0 = la cuadrícula). Se calcula una vez por diseño. */
  level(g, k) {
    if (this.pyramidOf !== g) {
      this.pyramidOf = g;
      this.pyramid = [{ w: g.width, h: g.height, c: g.cells }];
    }
    while (this.pyramid.length <= k) {
      const prev = this.pyramid[this.pyramid.length - 1];
      const w = Math.ceil(prev.w / 2);
      const h = Math.ceil(prev.h / 2);
      const c = new Uint8Array(w * h);
      for (let y = 0; y < prev.h; y++) {
        const row = y * prev.w;
        const out = (y >> 1) * w;
        for (let x = 0; x < prev.w; x++) if (prev.c[row + x]) c[out + (x >> 1)] = 1;
      }
      this.pyramid.push({ w, h, c });
    }
    return this.pyramid[k];
  }

  /** Color CSS → [r, g, b] (el navegador normaliza fillStyle a #rrggbb). */
  rgb(color) {
    this.ctx.fillStyle = color;
    const hex = this.ctx.fillStyle;
    return hex.startsWith('#') ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : [240, 138, 36];
  }

  drawGridLines(g, ox, oy, cell, c0, c1, r0, r1) {
    const { ctx, palette: p } = this;
    const top = oy + r0 * cell;
    const bottom = oy + (r1 + 1) * cell;
    const left = ox + c0 * cell;
    const right = ox + (c1 + 1) * cell;
    ctx.lineWidth = 1;
    for (const majorPass of [false, true]) {
      // Primero las finas y después las de cada 5 bloques, para que queden encima.
      ctx.strokeStyle = majorPass ? p.major : p.line;
      ctx.beginPath();
      for (let x = c0; x <= c1 + 1; x++) {
        if ((x % 5 === 0 || x === g.width) === majorPass) {
          const px = Math.floor(ox + x * cell) + 0.5;
          ctx.moveTo(px, top); ctx.lineTo(px, bottom);
        }
      }
      for (let y = r0; y <= r1 + 1; y++) {
        if ((y % 5 === 0 || y === g.height) === majorPass) {
          const py = Math.floor(oy + y * cell) + 0.5;
          ctx.moveTo(left, py); ctx.lineTo(right, py);
        }
      }
      ctx.stroke();
    }
  }

  drawRulers(g, ox, oy, cell, c0, c1, r0, r1) {
    const { ctx, palette: p, width: w, height: h, ruler, selected } = this;
    ctx.fillStyle = p.rulerBg;
    ctx.fillRect(0, 0, w, ruler);
    ctx.fillRect(0, 0, ruler, h);
    ctx.strokeStyle = p.major;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ruler - 0.5, 0); ctx.lineTo(ruler - 0.5, h);
    ctx.moveTo(0, ruler - 0.5); ctx.lineTo(w, ruler - 0.5);
    ctx.stroke();

    ctx.font = `${this.fontSize}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const step = labelStep(cell);

    ctx.save();
    ctx.beginPath();
    ctx.rect(ruler, 0, w - ruler, ruler);
    ctx.clip();
    for (let x = c0; x <= c1; x++) {
      const n = x + 1;
      const cx = ox + x * cell + cell / 2;
      if (selected && selected.x === x) {
        // La columna seleccionada se resalta en la regla y siempre muestra su número.
        const bw = Math.max(cell, 28);
        ctx.fillStyle = p.rulerHiBg;
        ctx.fillRect(cx - bw / 2, 2, bw, ruler - 4);
        ctx.fillStyle = p.rulerHiText;
        ctx.fillText(String(n), cx, ruler / 2);
      } else if (n === 1 || n % step === 0) {
        ctx.fillStyle = p.rulerText;
        ctx.fillText(String(n), cx, ruler / 2);
      }
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, ruler, ruler, h - ruler);
    ctx.clip();
    for (let y = r0; y <= r1; y++) {
      const n = y + 1;
      const cy = oy + y * cell + cell / 2;
      if (selected && selected.y === y) {
        const bh = Math.max(cell, this.fontSize + 8);
        ctx.fillStyle = p.rulerHiBg;
        ctx.fillRect(2, cy - bh / 2, ruler - 4, bh);
        ctx.fillStyle = p.rulerHiText;
        ctx.fillText(String(n), ruler / 2, cy);
      } else if (n === 1 || n % step === 0) {
        ctx.fillStyle = p.rulerText;
        ctx.fillText(String(n), ruler / 2, cy);
      }
    }
    ctx.restore();
    ctx.fillStyle = p.rulerBg;
    ctx.fillRect(0, 0, ruler - 1, ruler - 1);
  }

  // ---- Interacción -----------------------------------------------------------------

  installPointer() {
    const el = this.el;
    const sc = this.scroller;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 1) return;
      // Las barras de desplazamiento nativas quedan fuera del área de cliente.
      const r = sc.getBoundingClientRect();
      if (e.clientX - r.left > sc.clientWidth || e.clientY - r.top > sc.clientHeight) return;
      el.focus({ preventScroll: true });
      this.drag = { x: e.clientX, y: e.clientY, left: sc.scrollLeft, top: sc.scrollTop, panning: false, id: e.pointerId };
      if (e.button === 1) e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (this.drag && this.drag.id === e.pointerId) {
        const dx = e.clientX - this.drag.x;
        const dy = e.clientY - this.drag.y;
        if (!this.drag.panning && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
          this.drag.panning = true;
          el.setPointerCapture(e.pointerId);
          el.classList.add('panning');
        }
        if (this.drag.panning) {
          sc.scrollLeft = this.drag.left - dx;
          sc.scrollTop = this.drag.top - dy;
          return;
        }
      }
      const cell = this.cellAt(e.clientX, e.clientY);
      const changed = (cell?.x !== this.hover?.x) || (cell?.y !== this.hover?.y);
      if (changed) {
        this.hover = cell;
        this.onHover(cell);
        this.redraw();
      }
    });
    const end = (e) => {
      if (!this.drag || this.drag.id !== e.pointerId) return;
      const { panning } = this.drag;
      this.drag = null;
      el.classList.remove('panning');
      if (!panning && e.type === 'pointerup' && e.button === 0) {
        const cell = this.cellAt(e.clientX, e.clientY);
        if (cell) this.select(cell);
      }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('pointerleave', () => {
      if (this.hover) { this.hover = null; this.onHover(null); this.redraw(); }
    });
    el.addEventListener('dblclick', (e) => {
      const cell = this.cellAt(e.clientX, e.clientY);
      if (cell) { this.select(cell); this.onToggle(cell); }
    });
    el.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey) || !this.grid) return;
      e.preventDefault(); // Ctrl + rueda: zoom del diseño en el puntero (no de la página)
      const rect = sc.getBoundingClientRect();
      const factor = e.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR;
      this.zoomAt(this.cell * factor, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      // Con teclado (Mayús+F10, tecla Menú) el navegador no da posición: se usa la celda seleccionada.
      const keyboard = e.button !== 2 || (e.clientX === 0 && e.clientY === 0);
      if (!keyboard) {
        const cell = this.cellAt(e.clientX, e.clientY);
        if (cell) this.select(cell);
      }
      const point = keyboard ? this.selectedClientPoint() : { x: e.clientX, y: e.clientY };
      this.onContextMenu({ ...point, keyboard });
    });
  }

  installKeyboard() {
    this.el.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !this.grid) return; // los atajos con modificador son de los menús
      const step = e.shiftKey ? 5 : 1;
      const g = this.grid;
      switch (e.key) {
        case 'ArrowLeft': this.move(-step, 0); break;
        case 'ArrowRight': this.move(step, 0); break;
        case 'ArrowUp': this.move(0, -step); break;
        case 'ArrowDown': this.move(0, step); break;
        case 'Home': this.move(-g.width, 0); break;
        case 'End': this.move(g.width, 0); break;
        case ' ':
        case 'Enter':
          if (this.selected) this.onToggle(this.selected);
          else this.move(0, 0);
          break;
        case 'Escape':
          if (!this.selected) return; // deja que Esc llegue a quien lo necesite
          this.select(null);
          break;
        case '+': case '=': this.zoomIn(); break;
        case '-': this.zoomOut(); break;
        case '0': this.fit(); break;
        case '1': this.actualSize(); break;
        case 'c': case 'C': this.onKeyCommand('toggle-coordinates'); break;
        case 'x': case 'X': this.onKeyCommand('toggle-axes'); break;
        default: return;
      }
      e.preventDefault();
    });
  }

  move(dx, dy) {
    const g = this.grid;
    const next = this.selected
      ? { x: clamp(this.selected.x + dx, 0, g.width - 1), y: clamp(this.selected.y + dy, 0, g.height - 1) }
      : { x: Math.floor(g.width / 2), y: Math.floor(g.height / 2) };
    this.select(next);
    this.ensureVisible(next);
  }
}

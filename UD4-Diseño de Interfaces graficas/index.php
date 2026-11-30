<?php
declare(strict_types=1);

/**
 * Orange Circle Generator: generador de círculos, óvalos, semicírculos, arcos y anillos
 * por bloques, pensado para construir en Minecraft.
 *
 * Ventana en tres zonas: configuración (izquierda), visor de bloques (centro) e información
 * del diseño (derecha), con barra de menús, barra de herramientas y barra de estado.
 * La lógica está en assets/js/ (geometría sin DOM en geometry.js). La aplicación NO guarda nada:
 * los diseños se exportan a un archivo .ocg y se vuelven a importar (assets/js/design-file.js).
 */

/** Versión de cada recurso para que el navegador no use una copia antigua tras un cambio. */
function asset(string $path): string
{
    $file = __DIR__ . '/' . $path;
    return $path . '?v=' . (is_file($file) ? filemtime($file) : '1');
}
?>
<!doctype html>
<html lang="es" data-theme="dark" data-text="normal">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <meta name="theme-color" content="#15171c">
  <meta name="description" content="Genera círculos, óvalos, semicírculos, arcos y anillos bloque a bloque para construir en Minecraft.">
  <title>Orange Circle Generator</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><g fill='%23f08a24'><rect x='5' y='0' width='6' height='2'/><rect x='5' y='14' width='6' height='2'/><rect x='0' y='5' width='2' height='6'/><rect x='14' y='5' width='2' height='6'/><rect x='2' y='2' width='3' height='3'/><rect x='11' y='2' width='3' height='3'/><rect x='2' y='11' width='3' height='3'/><rect x='11' y='11' width='3' height='3'/></g></svg>">
  <link rel="stylesheet" href="<?= asset('assets/css/styles.css') ?>">
  <script>
    // Se aplica el tema y el tamaño de texto guardados antes de pintar, para evitar un parpadeo.
    try {
      const prefs = JSON.parse(localStorage.getItem('ocg-prefs') || '{}');
      const theme = prefs.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.text = prefs.textSize || 'normal';
    } catch (e) { /* sin almacenamiento: se usan los valores por defecto */ }
  </script>
  <script type="module" src="<?= asset('assets/js/app.js') ?>"></script>
</head>
<body>
  <!-- Iconos: trazos propios, heredan el color del texto (currentColor) en ambos temas. -->
  <svg class="sprite" aria-hidden="true" focusable="false">
    <symbol id="i-new" viewBox="0 0 24 24"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/><path d="M12 11v6M9 14h6"/></symbol>
    <symbol id="i-open" viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v11H3z"/></symbol>
    <symbol id="i-save" viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3"/><path d="M8 21v-7h8v7"/></symbol>
    <symbol id="i-undo" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></symbol>
    <symbol id="i-redo" viewBox="0 0 24 24"><path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/></symbol>
    <symbol id="i-zoom-in" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></symbol>
    <symbol id="i-zoom-out" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/></symbol>
    <symbol id="i-fit" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></symbol>
    <symbol id="i-ruler" viewBox="0 0 24 24"><path d="M3 8h18v8H3z"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/></symbol>
    <symbol id="i-export" viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 20h16"/></symbol>
    <symbol id="i-print" viewBox="0 0 24 24"><path d="M7 9V3h10v6"/><path d="M5 9h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2z"/><path d="M7 15h10"/></symbol>
    <symbol id="i-help" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5M12 17h.01"/></symbol>
    <symbol id="i-play" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" fill="currentColor"/></symbol>
    <symbol id="i-trash" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></symbol>
    <symbol id="i-success" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></symbol>
    <symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></symbol>
    <symbol id="i-warning" viewBox="0 0 24 24"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/></symbol>
    <symbol id="i-error" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></symbol>
    <symbol id="i-shape-circle" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/></symbol>
    <symbol id="i-shape-oval" viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="10" ry="6"/></symbol>
    <symbol id="i-shape-semicircle" viewBox="0 0 24 24"><path d="M3 17a9 9 0 0 1 18 0z"/></symbol>
    <symbol id="i-shape-arc" viewBox="0 0 24 24"><path d="M4 20A16 16 0 0 1 20 4"/></symbol>
    <symbol id="i-shape-ring" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></symbol>
  </svg>

  <a class="skip-link" href="#viewer">Saltar al visor de bloques</a>

  <div class="app">
    <header class="appbar">
      <p class="brand">
        <svg class="brand-mark" viewBox="0 0 16 16" aria-hidden="true"><g fill="currentColor"><rect x="5" y="0" width="6" height="2"/><rect x="5" y="14" width="6" height="2"/><rect x="0" y="5" width="2" height="6"/><rect x="14" y="5" width="2" height="6"/><rect x="2" y="2" width="3" height="3"/><rect x="11" y="2" width="3" height="3"/><rect x="2" y="11" width="3" height="3"/><rect x="11" y="11" width="3" height="3"/></g></svg>
        <span>Orange Circle <b>Generator</b></span>
      </p>

      <!-- Barra de menús: patrón «menubar» de WAI-ARIA (flechas, Inicio/Fin, Esc). Alt+Mayús+letra abre cada menú. -->
      <nav class="menubar-nav" aria-label="Menú principal">
        <ul class="menubar" role="menubar" id="menubar" aria-label="Menú principal">
          <li role="none">
            <button type="button" role="menuitem" class="menubar-item" id="menu-file" aria-haspopup="menu" aria-expanded="false" data-key="a"><u>A</u>rchivo</button>
            <ul class="menu" role="menu" aria-labelledby="menu-file" hidden>
              <li role="none"><button type="button" role="menuitem" data-command="new">Nuevo diseño</button></li>
              <li role="none"><button type="button" role="menuitem" data-command="import">Importar diseño…<kbd>Ctrl+O</kbd></button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitem" data-command="export-design">Exportar diseño…<kbd>Ctrl+S</kbd></button></li>
              <li role="none" class="has-submenu">
                <button type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" id="menu-export">Exportar como<span class="submenu-arrow" aria-hidden="true">›</span></button>
                <ul class="menu submenu" role="menu" aria-labelledby="menu-export" hidden>
                  <li role="none"><button type="button" role="menuitem" data-command="export-png">Imagen PNG<kbd>Ctrl+E</kbd></button></li>
                  <li role="none"><button type="button" role="menuitem" data-command="export-txt">Texto TXT</button></li>
                  <li role="none"><button type="button" role="menuitem" data-command="export-csv">Tabla CSV</button></li>
                </ul>
              </li>
              <li role="none"><button type="button" role="menuitem" data-command="print">Vista de impresión…<kbd>Ctrl+P</kbd></button></li>
            </ul>
          </li>
          <li role="none">
            <button type="button" role="menuitem" class="menubar-item" id="menu-edit" aria-haspopup="menu" aria-expanded="false" data-key="e"><u>E</u>dición</button>
            <ul class="menu" role="menu" aria-labelledby="menu-edit" hidden>
              <li role="none"><button type="button" role="menuitem" data-command="undo">Deshacer<kbd>Ctrl+Z</kbd></button></li>
              <li role="none"><button type="button" role="menuitem" data-command="redo">Rehacer<kbd>Ctrl+Y</kbd></button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitem" data-command="toggle-block">Colocar o quitar bloque<kbd>Ctrl+B</kbd></button></li>
              <li role="none"><button type="button" role="menuitem" data-command="clear-selection">Quitar la selección<kbd>Esc</kbd></button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitem" data-command="copy-text">Copiar como texto</button></li>
            </ul>
          </li>
          <li role="none">
            <button type="button" role="menuitem" class="menubar-item" id="menu-view" aria-haspopup="menu" aria-expanded="false" data-key="v"><u>V</u>ista</button>
            <ul class="menu" role="menu" aria-labelledby="menu-view" hidden>
              <li role="none"><button type="button" role="menuitem" data-command="zoom-in">Acercar<kbd>+</kbd></button></li>
              <li role="none"><button type="button" role="menuitem" data-command="zoom-out">Alejar<kbd>−</kbd></button></li>
              <li role="none"><button type="button" role="menuitem" data-command="fit">Ajustar al lienzo<kbd>0</kbd></button></li>
              <li role="none"><button type="button" role="menuitem" data-command="actual-size">Tamaño real (100 %)<kbd>1</kbd></button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitemcheckbox" aria-checked="true" data-command="toggle-coordinates">Mostrar coordenadas<kbd>C</kbd></button></li>
              <li role="none"><button type="button" role="menuitemcheckbox" aria-checked="false" data-command="toggle-axes">Mostrar ejes de simetría<kbd>X</kbd></button></li>
              <li role="none"><button type="button" role="menuitemcheckbox" aria-checked="true" data-command="toggle-gridlines">Mostrar líneas de cuadrícula</button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitemradio" aria-checked="true" data-command="theme-dark">Tema oscuro</button></li>
              <li role="none"><button type="button" role="menuitemradio" aria-checked="false" data-command="theme-light">Tema claro</button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitemradio" aria-checked="true" data-command="text-normal">Texto normal</button></li>
              <li role="none"><button type="button" role="menuitemradio" aria-checked="false" data-command="text-large">Texto grande</button></li>
            </ul>
          </li>
          <li role="none">
            <button type="button" role="menuitem" class="menubar-item" id="menu-tools" aria-haspopup="menu" aria-expanded="false" data-key="h"><u>H</u>erramientas</button>
            <ul class="menu" role="menu" aria-labelledby="menu-tools" hidden>
              <li role="none"><button type="button" role="menuitem" data-command="generate">Generar figura<kbd>Ctrl+Intro</kbd></button></li>
              <li role="none"><button type="button" role="menuitem" data-command="reset">Restablecer parámetros</button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitem" data-command="goto">Ir a un bloque…<kbd>Ctrl+G</kbd></button></li>
              <li role="none"><button type="button" role="menuitem" data-command="center">Centrar en el bloque seleccionado</button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitem" data-command="history">Historial de actividad…</button></li>
            </ul>
          </li>
          <li role="none">
            <button type="button" role="menuitem" class="menubar-item" id="menu-help" aria-haspopup="menu" aria-expanded="false" data-key="u">Ay<u>u</u>da</button>
            <ul class="menu" role="menu" aria-labelledby="menu-help" hidden>
              <li role="none"><button type="button" role="menuitem" data-command="guide">Guía rápida<kbd>F1</kbd></button></li>
              <li role="none"><button type="button" role="menuitem" data-command="shortcuts">Atajos de teclado<kbd>?</kbd></button></li>
              <li role="separator"></li>
              <li role="none"><button type="button" role="menuitem" data-command="about">Acerca de Orange Circle Generator</button></li>
            </ul>
          </li>
        </ul>
      </nav>
    </header>

    <!-- Barra de herramientas: solo acciones frecuentes, en el mismo orden que los menús.
         Una sola parada de tabulación; las flechas se mueven entre botones (patrón «toolbar»). -->
    <div class="toolbar" role="toolbar" aria-label="Herramientas" id="toolbar">
      <button type="button" class="tool" data-command="new" title="Nuevo diseño"><svg class="icon"><use href="#i-new"/></svg><span>Nuevo</span></button>
      <button type="button" class="tool" data-command="import" title="Importar un diseño .ocg (Ctrl+O). También puedes arrastrar el archivo al visor."><svg class="icon"><use href="#i-open"/></svg><span>Importar</span></button>
      <button type="button" class="tool" data-command="export-design" title="Exportar el diseño a un archivo .ocg para seguir editándolo después (Ctrl+S)"><svg class="icon"><use href="#i-save"/></svg><span>Exportar diseño</span></button>
      <span class="tool-sep" aria-hidden="true"></span>
      <button type="button" class="tool" data-command="undo" title="Deshacer la última acción (Ctrl+Z)"><svg class="icon"><use href="#i-undo"/></svg><span>Deshacer</span></button>
      <button type="button" class="tool" data-command="redo" title="Rehacer (Ctrl+Y)"><svg class="icon"><use href="#i-redo"/></svg><span>Rehacer</span></button>
      <span class="tool-sep" aria-hidden="true"></span>
      <button type="button" class="tool tool-icon" data-command="zoom-out" title="Alejar (tecla − en el visor)" aria-label="Alejar"><svg class="icon"><use href="#i-zoom-out"/></svg></button>
      <button type="button" class="tool tool-icon" data-command="zoom-in" title="Acercar (tecla + en el visor)" aria-label="Acercar"><svg class="icon"><use href="#i-zoom-in"/></svg></button>
      <button type="button" class="tool" data-command="fit" title="Ajustar el diseño al lienzo (tecla 0 en el visor)"><svg class="icon"><use href="#i-fit"/></svg><span>Ajustar</span></button>
      <button type="button" class="tool" data-command="toggle-coordinates" aria-pressed="true" title="Mostrar u ocultar las coordenadas (tecla C en el visor)"><svg class="icon"><use href="#i-ruler"/></svg><span>Coordenadas</span></button>
      <span class="tool-sep" aria-hidden="true"></span>
      <button type="button" class="tool" data-command="export-png" title="Exportar como imagen PNG (Ctrl+E)"><svg class="icon"><use href="#i-export"/></svg><span>Exportar PNG</span></button>
      <button type="button" class="tool" data-command="print" title="Vista de impresión (Ctrl+P)"><svg class="icon"><use href="#i-print"/></svg><span>Imprimir</span></button>
      <span class="tool-spacer"></span>
      <button type="button" class="tool" data-command="guide" title="Guía rápida (F1)"><svg class="icon"><use href="#i-help"/></svg><span>Ayuda</span></button>
    </div>

    <!-- Selector de archivos para «Importar diseño» (lo abre el comando; no recibe foco por sí mismo). -->
    <input type="file" id="import-input" accept=".ocg,application/json" hidden>

    <main class="workspace">
      <h1 class="visually-hidden">Orange Circle Generator</h1>

      <!-- ZONA 1 · Configuración. Orden de arriba abajo = orden de las decisiones. -->
      <aside class="zone zone-config" aria-labelledby="config-title">
        <h2 class="zone-title" id="config-title">Configuración</h2>
        <form id="config-form" class="config-form" novalidate>
          <fieldset class="section">
            <legend class="section-title">Figura</legend>
            <div class="shape-options" id="shape-options">
              <label class="shape-option"><input type="radio" name="type" value="circle" checked><svg class="icon shape-icon"><use href="#i-shape-circle"/></svg><span>Círculo</span></label>
              <label class="shape-option"><input type="radio" name="type" value="oval"><svg class="icon shape-icon"><use href="#i-shape-oval"/></svg><span>Óvalo</span></label>
              <label class="shape-option"><input type="radio" name="type" value="semicircle"><svg class="icon shape-icon"><use href="#i-shape-semicircle"/></svg><span>Semicírculo</span></label>
              <label class="shape-option"><input type="radio" name="type" value="arc"><svg class="icon shape-icon"><use href="#i-shape-arc"/></svg><span>Arco</span></label>
              <label class="shape-option"><input type="radio" name="type" value="ring"><svg class="icon shape-icon"><use href="#i-shape-ring"/></svg><span>Anillo</span></label>
            </div>
            <!-- Se anuncia al cambiar de figura: el formulario solo muestra las opciones de la figura elegida. -->
            <p class="hint" id="shape-description" aria-live="polite">Figura redonda con el mismo ancho y alto.</p>
          </fieldset>

          <fieldset class="section">
            <legend class="section-title">Dimensiones</legend>
            <div class="field" data-field="width">
              <label for="f-width" id="width-label">Diámetro (bloques)</label>
              <div class="number-row">
                <input id="f-width" name="width" type="text" inputmode="numeric" autocomplete="off" placeholder="1 o más" aria-describedby="width-error">
                <button type="button" class="step" data-step="-1" tabindex="-1" aria-label="Restar 1 al diámetro">−</button>
                <button type="button" class="step" data-step="1" tabindex="-1" aria-label="Sumar 1 al diámetro">+</button>
              </div>
              <p class="field-error" id="width-error" hidden></p>
            </div>
            <div class="field" data-field="height" id="height-field" hidden>
              <label for="f-height">Alto (bloques)</label>
              <div class="number-row">
                <input id="f-height" name="height" type="text" inputmode="numeric" autocomplete="off" placeholder="1 o más" aria-describedby="height-error">
                <button type="button" class="step" data-step="-1" tabindex="-1" aria-label="Restar 1 al alto">−</button>
                <button type="button" class="step" data-step="1" tabindex="-1" aria-label="Sumar 1 al alto">+</button>
              </div>
              <p class="field-error" id="height-error" hidden></p>
            </div>
          </fieldset>

          <!-- Contorno: no existe en el anillo (su grosor lo marca el hueco); el grosor y el contorno
               macizo solo se muestran si la figura no está rellena. -->
          <fieldset class="section" id="contour-section">
            <legend class="section-title">Contorno</legend>
            <label class="check"><input type="checkbox" name="filled" id="f-filled" aria-controls="outline-options"> Rellenar la figura</label>
            <div id="outline-options">
            <div class="field" data-field="thickness">
              <label for="f-thickness">Grosor del contorno (bloques)</label>
              <div class="number-row">
                <input id="f-thickness" name="thickness" type="text" inputmode="numeric" autocomplete="off" placeholder="De 1 a 64" aria-describedby="thickness-error">
                <button type="button" class="step" data-step="-1" tabindex="-1" aria-label="Restar 1 al grosor">−</button>
                <button type="button" class="step" data-step="1" tabindex="-1" aria-label="Sumar 1 al grosor">+</button>
              </div>
              <p class="field-error" id="thickness-error" hidden></p>
            </div>
            <label class="check"><input type="checkbox" name="solid" id="f-solid" aria-describedby="solid-hint"> Contorno macizo (sin uniones en diagonal)</label>
            <p class="hint" id="solid-hint">Añade bloques en las esquinas para que el contorno no se toque solo por las diagonales.</p>
            </div>
          </fieldset>

          <fieldset class="section" id="hole-section" hidden>
            <legend class="section-title">Hueco del anillo</legend>
            <div class="field" data-field="hole">
              <label for="f-hole">Diámetro del hueco (bloques)</label>
              <div class="number-row">
                <input id="f-hole" name="hole" type="text" inputmode="numeric" autocomplete="off" placeholder="Menor que el diámetro" aria-describedby="hole-hint hole-error">
                <button type="button" class="step" data-step="-1" tabindex="-1" aria-label="Restar 1 al hueco">−</button>
                <button type="button" class="step" data-step="1" tabindex="-1" aria-label="Sumar 1 al hueco">+</button>
              </div>
              <p class="hint" id="hole-hint">Usa un hueco par con diámetro par, o impar con diámetro impar.</p>
              <p class="field-error" id="hole-error" hidden></p>
            </div>
          </fieldset>

          <fieldset class="section" id="angle-section" hidden>
            <legend class="section-title">Tramo del arco</legend>
            <div class="field" data-field="start">
              <label for="f-start">Ángulo inicial (grados)</label>
              <div class="number-row">
                <input id="f-start" name="start" type="text" inputmode="numeric" autocomplete="off" placeholder="De 0 a 360" aria-describedby="angle-hint start-error">
                <button type="button" class="step" data-step="-1" tabindex="-1" aria-label="Restar 1 al ángulo inicial">−</button>
                <button type="button" class="step" data-step="1" tabindex="-1" aria-label="Sumar 1 al ángulo inicial">+</button>
              </div>
              <p class="field-error" id="start-error" hidden></p>
            </div>
            <div class="field" data-field="end">
              <label for="f-end">Ángulo final (grados)</label>
              <div class="number-row">
                <input id="f-end" name="end" type="text" inputmode="numeric" autocomplete="off" placeholder="De 0 a 360" aria-describedby="angle-hint end-error">
                <button type="button" class="step" data-step="-1" tabindex="-1" aria-label="Restar 1 al ángulo final">−</button>
                <button type="button" class="step" data-step="1" tabindex="-1" aria-label="Sumar 1 al ángulo final">+</button>
              </div>
              <p class="field-error" id="end-error" hidden></p>
            </div>
            <p class="hint" id="angle-hint">0° = derecha (este), 90° = arriba (norte). El arco se recorre en sentido antihorario.</p>
          </fieldset>

          <fieldset class="section">
            <legend class="section-title">Edición manual</legend>
            <label for="f-symmetry">Simetría al colocar o quitar bloques</label>
            <select id="f-symmetry" name="symmetry" aria-describedby="symmetry-hint"></select>
            <p class="hint" id="symmetry-hint">Con simetría, cada bloque que cambies se repite en el lado reflejado.</p>
          </fieldset>

          <div class="form-actions">
            <button type="button" class="button" data-command="reset">Restablecer valores</button>
          </div>

          <!-- Barra fija al pie del panel: «Generar figura» (y el resumen de errores) siempre a la
               vista, sin tener que desplazarse aunque las opciones no quepan. Es hija directa del
               formulario porque un elemento «sticky» solo se desplaza dentro de su contenedor. -->
          <div class="generate-bar">
            <p class="form-message" id="form-message" role="alert" hidden></p>
            <button type="submit" class="button button-primary" id="generate-button">
              <svg class="icon"><use href="#i-play"/></svg> Generar figura
            </button>
            <p class="hint center">Intro o Ctrl+Intro también generan la figura.</p>
          </div>
        </form>
      </aside>

      <!-- ZONA 2 · Visor de bloques -->
      <section class="zone zone-viewer" aria-labelledby="viewer-title">
        <div class="zone-header">
          <h2 class="zone-title" id="viewer-title">Visor de bloques</h2>
          <p class="hint" id="viewer-help">Clic: seleccionar · Doble clic o Espacio: colocar o quitar · Arrastrar: mover · Ctrl + rueda: zoom · Suelta aquí un .ocg para importarlo</p>
        </div>
        <div class="viewer" id="viewer" tabindex="0" role="application" aria-roledescription="visor de bloques"
             aria-label="Visor de bloques" aria-describedby="viewer-help viewer-summary">
          <canvas id="viewer-canvas" aria-hidden="true"></canvas>
          <!-- Capa transparente que se desplaza; el espaciador tiene el tamaño del diseño. -->
          <div class="viewer-scroll" id="viewer-scroll"><div class="viewer-spacer" id="viewer-spacer"></div></div>
        </div>
        <p class="visually-hidden" id="viewer-summary" aria-live="polite"></p>
      </section>

      <!-- ZONA 3 · Información del diseño (solo lectura) -->
      <aside class="zone zone-info" aria-labelledby="info-title">
        <h2 class="zone-title" id="info-title">Información del diseño</h2>
        <section class="section" aria-label="Datos del diseño">
          <p class="design-name" id="info-name">Sin título</p>
          <p class="badge" id="info-state"><svg class="icon"><use href="#i-warning"/></svg><span>Sin exportar</span></p>
          <div class="total-box">
            <span class="total-caption" id="total-caption">Total de bloques</span>
            <output class="total-value" id="info-total" aria-labelledby="total-caption info-total">0</output>
            <!-- Equivalencia en unidades del juego, siempre en números enteros. -->
            <dl class="material-list">
              <dt>En stacks</dt><dd id="info-stacks">—</dd>
              <dt>En shulkers</dt><dd id="info-shulkers">—</dd>
            </dl>
            <p class="hint material-note">1 stack = 64 bloques · 1 shulker = 27 stacks (1728 bloques)</p>
          </div>
          <dl class="info-list">
            <dt>Figura</dt><dd id="info-shape">—</dd>
            <dt>Lienzo</dt><dd id="info-canvas">—</dd>
            <dt>Ocupación real</dt><dd id="info-occupied">—</dd>
            <dt>Contorno</dt><dd id="info-outline">—</dd>
            <dt>Simetría</dt><dd id="info-symmetry">—</dd>
            <dt>Retoques</dt><dd id="info-edits">—</dd>
          </dl>
        </section>
        <section class="section" aria-labelledby="selection-title">
          <h3 class="section-title" id="selection-title">Bloque seleccionado</h3>
          <p class="hint" id="selection-hint">Ninguno. Haz clic en una celda del visor o selecciónala con las flechas del teclado.</p>
          <dl class="info-list" id="selection-list" hidden>
            <dt>Posición</dt><dd id="sel-position"></dd>
            <dt>Contenido</dt><dd id="sel-content"></dd>
            <dt>Desde el centro</dt><dd id="sel-relative"></dd>
            <dt>En su fila</dt><dd id="sel-row"></dd>
            <dt>En su columna</dt><dd id="sel-column"></dd>
          </dl>
        </section>
        <section class="section section-grow" aria-labelledby="activity-title">
          <h3 class="section-title" id="activity-title">Actividad de esta sesión</h3>
          <ol class="activity" id="activity" aria-labelledby="activity-title"></ol>
          <p class="hint" id="activity-empty">Aquí aparecerán las acciones que hagas: generar, exportar, importar…</p>
          <button type="button" class="button" data-command="history">Ver historial completo…</button>
        </section>
      </aside>
    </main>

    <footer class="statusbar" id="statusbar" data-type="info">
      <svg class="icon status-icon" aria-hidden="true"><use href="#i-info" id="status-icon-use"/></svg>
      <p class="status-text" id="status" role="status">Cargando…</p>
      <span class="status-meta" id="status-pointer">Puntero: —</span>
      <span class="status-meta" id="status-zoom">Zoom: 100 %</span>
    </footer>
  </div>

  <!-- Menú contextual del visor (clic derecho, Mayús+F10 o tecla Menú) -->
  <ul class="menu context-menu" role="menu" id="viewer-menu" aria-label="Acciones del bloque" hidden>
    <li role="none"><button type="button" role="menuitem" data-command="toggle-block" id="ctx-toggle">Colocar bloque</button></li>
    <li role="none"><button type="button" role="menuitem" data-command="center">Centrar la vista aquí</button></li>
    <li role="none"><button type="button" role="menuitem" data-command="copy-position">Copiar la posición</button></li>
    <li role="separator"></li>
    <li role="none"><button type="button" role="menuitem" data-command="fit">Ajustar al lienzo</button></li>
    <li role="none"><button type="button" role="menuitemcheckbox" aria-checked="true" data-command="toggle-coordinates">Mostrar coordenadas</button></li>
  </ul>

  <!-- ====================== Diálogos ====================== -->

  <!-- Confirmación genérica: los botones dicen la acción («Eliminar», «Reemplazar»…). -->
  <dialog class="dialog" id="dlg-confirm" aria-labelledby="confirm-title" aria-describedby="confirm-text">
    <form method="dialog" class="dialog-body">
      <h2 class="dialog-title" id="confirm-title"><svg class="icon" id="confirm-icon"><use href="#i-warning"/></svg><span></span></h2>
      <p id="confirm-text"></p>
      <div class="dialog-buttons" id="confirm-buttons"></div>
    </form>
  </dialog>

  <!-- Pedir un nombre (Guardar como, Renombrar) -->
  <dialog class="dialog" id="dlg-name" aria-labelledby="name-title">
    <form method="dialog" class="dialog-body" id="name-form" novalidate>
      <h2 class="dialog-title" id="name-title">Guardar como</h2>
      <p id="name-text">¿Con qué nombre quieres guardar el diseño?</p>
      <label for="name-input">Nombre del diseño</label>
      <input id="name-input" type="text" maxlength="80" autocomplete="off" placeholder="Por ejemplo: Torre del castillo" aria-describedby="name-error name-hint">
      <p class="field-error" id="name-error" hidden></p>
      <p class="hint" id="name-hint">Máximo 60 caracteres. Puedes usar tildes y espacios.</p>
      <div class="dialog-buttons">
        <button type="button" class="button" value="cancel" data-close>Cancelar</button>
        <button type="submit" class="button button-primary" id="name-ok">Guardar</button>
      </div>
    </form>
  </dialog>

  <!-- Historial de actividad -->
  <dialog class="dialog dialog-wide" id="dlg-history" aria-labelledby="history-title">
    <div class="dialog-body">
      <h2 class="dialog-title" id="history-title">Historial de actividad</h2>
      <p class="hint">Acciones de esta sesión, de la más reciente a la más antigua. No se guarda: desaparece al cerrar o recargar la página.</p>
      <div class="table-wrap">
        <table class="data-table">
          <caption class="visually-hidden">Historial de actividad</caption>
          <thead><tr><th scope="col">Hora</th><th scope="col">Acción</th><th scope="col">Diseño o archivo</th></tr></thead>
          <tbody id="history-body"></tbody>
        </table>
        <p class="table-empty" id="history-empty" hidden>Todavía no hay actividad registrada. Exporta, importa o imprime un diseño para verla aquí.</p>
      </div>
      <p class="hint" id="history-status" aria-live="polite"></p>
      <div class="dialog-buttons">
        <button type="button" class="button button-danger" id="history-clear">Vaciar historial…</button>
        <span class="tool-spacer"></span>
        <button type="button" class="button button-primary" data-close>Cerrar</button>
      </div>
    </div>
  </dialog>

  <!-- Ir a un bloque -->
  <dialog class="dialog" id="dlg-goto" aria-labelledby="goto-title">
    <form method="dialog" class="dialog-body" id="goto-form" novalidate>
      <h2 class="dialog-title" id="goto-title">Ir a un bloque</h2>
      <div class="goto-grid">
        <label for="goto-col" id="goto-col-label">Columna</label>
        <input id="goto-col" type="text" inputmode="numeric" autocomplete="off" aria-describedby="goto-error">
        <label for="goto-row" id="goto-row-label">Fila</label>
        <input id="goto-row" type="text" inputmode="numeric" autocomplete="off" aria-describedby="goto-error">
      </div>
      <p class="field-error" id="goto-error" hidden></p>
      <div class="dialog-buttons">
        <button type="button" class="button" data-close>Cancelar</button>
        <button type="submit" class="button button-primary">Ir al bloque</button>
      </div>
    </form>
  </dialog>

  <!-- Vista de impresión -->
  <dialog class="dialog dialog-wide" id="dlg-print" aria-labelledby="print-title">
    <div class="dialog-body">
      <h2 class="dialog-title" id="print-title">Vista de impresión</h2>
      <p class="hint">Así se imprimirá el diseño: fondo blanco, cuadrícula numerada y leyenda. Si no tienes impresora, elige «Guardar como PDF» en el diálogo del navegador.</p>
      <div class="print-preview" id="print-preview"></div>
      <div class="dialog-buttons">
        <button type="button" class="button" data-close>Cerrar</button>
        <button type="button" class="button button-primary" id="print-go"><svg class="icon"><use href="#i-print"/></svg> Imprimir…</button>
      </div>
    </div>
  </dialog>

  <!-- Ayuda: guía rápida -->
  <dialog class="dialog dialog-wide" id="dlg-guide" aria-labelledby="guide-title">
    <div class="dialog-body">
      <h2 class="dialog-title" id="guide-title">Guía rápida</h2>
      <div class="help-content">
        <h3>1. Elige y configura la figura</h3>
        <p>En la zona de la izquierda, elige la figura (círculo, óvalo, semicírculo, arco o anillo) y escribe sus medidas en bloques. Puedes usar las flechas ↑ y ↓ del teclado, la rueda del ratón o los botones − y + para ajustar los números.</p>
        <h3>2. Genera el diseño</h3>
        <p>Pulsa «Generar figura», Intro o Ctrl+Intro. Si algún dato no es válido, el campo se marca y debajo se explica cómo corregirlo; no se pierde nada de lo que hayas escrito.</p>
        <h3>3. Revisa el resultado en el visor</h3>
        <p>Cada celda es un bloque. Arrastra para moverte y usa Ctrl + rueda (o las teclas + y − con el visor seleccionado) para acercar y alejar; la tecla 0 ajusta el diseño al visor. Las reglas muestran columnas y filas y las líneas gruesas marcan grupos de 5 bloques.</p>
        <h3>4. Consulta y retoca bloques</h3>
        <p>Haz clic en una celda (o muévete con las flechas) para ver su posición, cuántos bloques hay en su fila y su distancia al centro. Doble clic, Espacio o Ctrl+B colocan o quitan un bloque. Con la simetría activada, el cambio se repite en el lado reflejado.</p>
        <h3>5. Exporta, importa o imprime</h3>
        <p>La aplicación no guarda nada por su cuenta. Para conservar un diseño y seguir editándolo, usa Exportar diseño (Ctrl+S): se descarga un archivo .ocg. Para recuperarlo, usa Importar diseño (Ctrl+O) o arrastra el archivo al visor. Archivo › Exportar como descarga además un PNG, un TXT con el plano en texto o un CSV para una hoja de cálculo. Ctrl+P abre la vista de impresión.</p>
        <h3>¿Te has equivocado?</h3>
        <p>Ctrl+Z deshace y Ctrl+Y rehace. Antes de importar o empezar otro diseño, o de cerrar la pestaña, la aplicación te avisa si hay cambios sin exportar.</p>
        <h3>Accesibilidad</h3>
        <p>Todo se puede hacer con teclado: Tab recorre las zonas, Alt+Mayús+letra subrayada abre cada menú y las flechas se mueven dentro de menús, barra de herramientas y visor. En Vista puedes elegir el tema claro y el texto grande; el zoom del navegador (Ctrl + / Ctrl −) también funciona.</p>
      </div>
      <div class="dialog-buttons"><button type="button" class="button button-primary" data-close>Cerrar</button></div>
    </div>
  </dialog>

  <!-- Ayuda: atajos de teclado -->
  <dialog class="dialog dialog-wide" id="dlg-shortcuts" aria-labelledby="shortcuts-title">
    <div class="dialog-body">
      <h2 class="dialog-title" id="shortcuts-title">Atajos de teclado</h2>
      <p class="hint">En macOS, usa Cmd en lugar de Ctrl. No se cambian los atajos del navegador (Ctrl+N, Ctrl+W, Ctrl + / Ctrl − para el zoom de la página).</p>
      <div class="table-wrap">
        <table class="data-table shortcuts">
          <caption class="visually-hidden">Atajos de teclado</caption>
          <thead><tr><th scope="col">Teclas</th><th scope="col">Acción</th></tr></thead>
          <tbody>
            <tr><td><kbd>Alt+Mayús+A / E / V / H / U</kbd></td><td>Abrir los menús Archivo, Edición, Vista, Herramientas y Ayuda</td></tr>
            <tr><td><kbd>Ctrl+O</kbd></td><td>Importar un diseño (.ocg)</td></tr>
            <tr><td><kbd>Ctrl+S</kbd></td><td>Exportar el diseño (.ocg)</td></tr>
            <tr><td><kbd>Ctrl+E</kbd></td><td>Exportar como PNG</td></tr>
            <tr><td><kbd>Ctrl+P</kbd></td><td>Vista de impresión</td></tr>
            <tr><td><kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Y</kbd></td><td>Deshacer / Rehacer (también Ctrl+Mayús+Z)</td></tr>
            <tr><td><kbd>Intro</kbd> en un campo · <kbd>Ctrl+Intro</kbd></td><td>Generar la figura</td></tr>
            <tr><td><kbd>Ctrl+G</kbd></td><td>Ir a un bloque por columna y fila</td></tr>
            <tr><td><kbd>Ctrl+B</kbd>, <kbd>Espacio</kbd> o doble clic</td><td>Colocar o quitar el bloque seleccionado</td></tr>
            <tr><td><kbd>Flechas</kbd> (con <kbd>Mayús</kbd>: de 5 en 5)</td><td>Mover la selección en el visor</td></tr>
            <tr><td><kbd>Inicio</kbd> / <kbd>Fin</kbd></td><td>Primera o última columna de la fila</td></tr>
            <tr><td><kbd>+</kbd> / <kbd>−</kbd> / <kbd>0</kbd> / <kbd>1</kbd></td><td>Acercar / Alejar / Ajustar al lienzo / Tamaño real (con el visor seleccionado)</td></tr>
            <tr><td><kbd>C</kbd> / <kbd>X</kbd></td><td>Mostrar u ocultar coordenadas / ejes de simetría (con el visor seleccionado)</td></tr>
            <tr><td><kbd>Esc</kbd></td><td>Quitar la selección, cerrar un menú o un diálogo</td></tr>
            <tr><td><kbd>Mayús+F10</kbd> o tecla Menú</td><td>Menú contextual del visor</td></tr>
            <tr><td><kbd>↑</kbd> / <kbd>↓</kbd> · <kbd>Re Pág</kbd> / <kbd>Av Pág</kbd></td><td>Sumar o restar 1 · 10 en un campo numérico</td></tr>
            <tr><td><kbd>F1</kbd> · <kbd>?</kbd></td><td>Guía rápida · esta lista de atajos</td></tr>
          </tbody>
        </table>
      </div>
      <div class="dialog-buttons"><button type="button" class="button button-primary" data-close>Cerrar</button></div>
    </div>
  </dialog>

  <!-- Ayuda: acerca de -->
  <dialog class="dialog" id="dlg-about" aria-labelledby="about-title">
    <div class="dialog-body">
      <h2 class="dialog-title" id="about-title">Orange Circle Generator 1.0</h2>
      <p>Generador de círculos, óvalos, semicírculos, arcos y anillos por bloques, pensado para construir en Minecraft.</p>
      <p>Proyecto de la UD4 «Diseño de interfaces gráficas» (DAM, Desarrollo de Interfaces). Hecho con PHP, HTML, CSS y JavaScript, sin bibliotecas externas.</p>
      <p>No guarda nada en el servidor ni en el navegador: tus diseños están en los archivos .ocg que exportas. Solo se recuerdan en el navegador las preferencias de aspecto (tema, texto y opciones de vista).</p>
      <p class="hint">Minecraft es una marca de Mojang Studios. Este proyecto no está afiliado a Mojang ni a Microsoft.</p>
      <div class="dialog-buttons"><button type="button" class="button button-primary" data-close>Cerrar</button></div>
    </div>
  </dialog>

  <!-- Hoja que se imprime (solo visible con @media print) -->
  <section class="print-sheet" id="print-sheet" aria-hidden="true"></section>
</body>
</html>

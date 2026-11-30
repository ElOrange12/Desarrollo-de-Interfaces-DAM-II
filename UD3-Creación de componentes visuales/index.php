<?php
declare(strict_types=1);

/**
 * Aplicación de muestra: Orange Duck Factory · Escuela Morse.
 * La cadena de montaje ocupa toda la pantalla; el ejercicio de Morse vive en el panel de la máquina
 * y cada respuesta correcta añade una pieza al patito. Cada nivel tiene su propio pato y se elige
 * en el selector de niveles, organizado por secciones (abecedario, palabras y práctica libre). El progreso se guarda en el navegador (ver assets/app.js).
 */
?>
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#252b31">
  <meta name="description" content="Aprende código Morse fabricando patitos de goma: cada respuesta correcta añade una pieza al patito de la cinta.">
  <title>Orange Duck Factory — Aprende Morse fabricando patitos</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🐤</text></svg>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/styles.css">
  <script type="module" src="assets/app.js"></script>
</head>
<body>
  <a class="skip-link" href="#ejercicio">Saltar al ejercicio</a>

  <header class="topbar">
    <span class="brand">
      <span class="brand-mark" aria-hidden="true">🐤</span>
      <span class="brand-text">Orange Duck<small>Escuela Morse</small></span>
    </span>

    <p class="level-pill" id="level-pill"><b id="level-number">Nivel 1</b> <span id="level-kind">El abecedario</span></p>

    <div class="top-actions">
      <button type="button" class="icon-toggle" id="sound-toggle" aria-pressed="true" title="Sonido del telégrafo">
        <svg aria-hidden="true" data-on viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>
        <svg aria-hidden="true" data-off viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6"/><path d="m22 9-6 6"/></svg>
        <span class="visually-hidden">Sonido</span>
      </button>
      <button type="button" class="levels-button" id="open-levels" aria-haspopup="dialog" aria-controls="levels-dialog">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg> <span class="levels-label">Niveles</span>
      </button>
    </div>
  </header>

  <main id="fabrica">
    <h1 class="visually-hidden">Aprende Morse fabricando patitos</h1>

    <duck-assembly-line id="line" class="line" fill>
      <div slot="panel" class="panel">
        <section class="exercise" id="ejercicio" aria-labelledby="exercise-title">
          <div class="exercise-head">
            <div class="head-left">
              <p class="lesson-title" id="lesson-title">Las letras más cortas</p>
              <details class="cheatsheet" id="cheatsheet">
                <summary>Chuleta<span class="visually-hidden"> (se oculta a los 5 segundos)</span></summary>
                <ul class="cheat-list" id="cheat-list"></ul>
              </details>
            </div>
            <h2 class="exercise-title" id="exercise-title" tabindex="-1">Escribe en Morse la letra</h2>
            <p class="piece-count" id="piece-count">Pieza <b>1</b> de 5</p>
          </div>
          <morse-keypad id="pad" global-keys sound compact></morse-keypad>
        </section>

        <section class="finish" id="finish" aria-labelledby="finish-title" hidden>
          <div class="finish-info">
            <p class="finish-kicker">Nivel completado</p>
            <h2 class="finish-title" id="finish-title" tabindex="-1">Patito</h2>
            <p class="finish-look" id="finish-look"></p>
            <p class="finish-stars" id="stat-stars" aria-label="Estrellas">★★★</p>
            <p class="finish-stats" id="finish-stats">0 fallos · 0 pistas</p>
          </div>
          <div class="finish-actions">
            <button type="button" class="big-button" id="next-level">Siguiente nivel <span aria-hidden="true">→</span></button>
            <button type="button" class="soft-button" id="repeat-level">Repetir</button>
            <button type="button" class="soft-button" id="finish-levels">Niveles</button>
          </div>
        </section>
      </div>
    </duck-assembly-line>
  </main>

  <dialog class="levels-dialog" id="levels-dialog" aria-labelledby="levels-title">
    <div class="dialog-head">
      <h2 id="levels-title">Niveles <span class="pill-count"><span id="levels-done">0</span> completados</span></h2>
      <button type="button" class="close-button" id="close-levels" aria-label="Cerrar y volver a la fábrica">✕</button>
    </div>
    <div class="dialog-body">
      <p class="levels-intro">Todos los niveles están disponibles. Lo recomendable es seguir el orden: primero el abecedario completo y después las palabras.</p>
      <div class="level-sections" id="level-grid"></div>
      <div class="levels-foot">
        <button type="button" class="link-button" id="reset-progress">Borrar el progreso</button>
      </div>
    </div>
  </dialog>

  <noscript><p class="noscript">La fábrica necesita JavaScript para funcionar. Actívalo para aprender Morse fabricando patitos.</p></noscript>
</body>
</html>

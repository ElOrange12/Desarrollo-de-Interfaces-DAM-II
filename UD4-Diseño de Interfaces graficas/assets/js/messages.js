/**
 * Todos los textos de confirmación, aviso y error en un único sitio.
 *
 * Pautas (docs/memoria.md, apartado 12):
 * - Frases cortas en el lenguaje de la persona usuaria, sin códigos técnicos.
 * - Los errores dicen QUÉ ha pasado y CÓMO solucionarlo.
 * - Las confirmaciones nombran el objeto afectado («Se ha guardado «Torre»»).
 * - Mismo verbo para la misma acción en menús, botones y mensajes.
 */
export const MSG = {
  // Generación y validación
  GENERATED_OK: 'El diseño se ha generado correctamente.',
  INVALID_DIMENSION: 'Introduce una dimensión válida para generar la figura.',
  REVIEW_FIELDS: 'Revisa los campos marcados para generar la figura.',
  REQUIRED: 'Este campo es obligatorio.',
  WHOLE_NUMBER: 'Escribe solo un número entero, por ejemplo 21.',
  ANGLE_RANGE: 'Introduce un ángulo entre 0 y 360 grados.',
  ANGLES_EQUAL: 'El ángulo final debe ser distinto del inicial. Para un círculo completo usa 0 y 360.',
  HOLE_NEEDS_DIAMETER: 'Corrige primero el diámetro; después indica un hueco menor que él.',
  RING_TOO_SMALL: 'Un anillo necesita un diámetro de al menos 3 bloques. Aumenta el diámetro.',

  // Exportar e importar el diseño (la aplicación no guarda nada: el archivo .ocg es la copia)
  NAME_TOO_LONG: 'El nombre no puede tener más de 60 caracteres.',
  NAME_INVALID_CHARS: 'El nombre no puede contener saltos de línea ni tabuladores.',
  IMPORT_NOT_DESIGN: 'Ese archivo no es un diseño de Orange Circle Generator. Elige un archivo .ocg creado con «Exportar diseño».',
  IMPORT_NEWER: 'El diseño se creó con una versión más nueva de la aplicación. Recarga la página y vuelve a intentarlo.',
  IMPORT_READ_FAILED: 'No se ha podido leer el archivo. Comprueba que sigue en su carpeta y vuelve a intentarlo.',
  importDamaged: (reason) => `El archivo está dañado: ${reason}. Prueba con otra copia del diseño o vuelve a exportarlo.`,
  imported: (name, file) => `Se ha importado «${name}» desde «${file}».`,
  exportedDesign: (file) => `Se ha exportado el diseño: «${file}» está en tu carpeta de descargas. Para seguir editándolo, usa Archivo › Importar diseño.`,
  NOT_EXPORTED: 'No se ha exportado el diseño.',

  // Exportar e imprimir
  EXPORT_FAILED: 'No se ha podido exportar el diseño. Comprueba que el navegador permite descargas y vuelve a intentarlo.',
  exported: (format, file) => `Se ha exportado el diseño como ${format}: «${file}» está en tu carpeta de descargas.`,
  PRINT_OPENED: 'Se ha abierto el diálogo de impresión del navegador. Si no ves la impresora, puedes elegir «Guardar como PDF».',

  // Edición
  NOTHING_TO_UNDO: 'No hay ninguna acción que deshacer.',
  NOTHING_TO_REDO: 'No hay ninguna acción que rehacer.',
  SELECT_CELL_FIRST: 'Selecciona primero una celda: haz clic en el visor o usa las flechas del teclado.',
  COPIED_AS_TEXT: 'Se ha copiado el diseño como texto. Pégalo donde quieras con Ctrl+V.',
  COPY_FAILED: 'El navegador no ha permitido copiar. Usa Archivo › Exportar › Texto TXT para obtener el mismo contenido.',
  PARAMETERS_RESET: 'Se han restablecido los parámetros. Pulsa «Generar figura» para aplicarlos.',
  NEW_DESIGN: 'Nuevo diseño creado. Ajusta los parámetros y pulsa «Generar figura».',
  HISTORY_CLEARED: 'Se ha vaciado el historial de actividad.',

  dimensionRange: (min, max) => (Number.isFinite(max)
    ? `Introduce una dimensión válida entre ${min} y ${max} bloques.`
    : `Introduce una dimensión válida: un número entero de ${min} bloque o más.`),
  NUMBER_TOO_BIG: 'Ese número es demasiado grande para calcularlo. Escribe uno más pequeño.',
  TOO_BIG_FOR_MEMORY: 'No hay memoria suficiente en el navegador para un diseño tan grande. El diseño anterior sigue en pantalla; prueba con una medida menor.',
  PNG_TOO_BIG: 'El diseño es demasiado grande para una imagen PNG (como máximo, unos 8000 bloques de lado). Expórtalo como TXT o CSV, o como diseño .ocg.',
  generating: (w, h) => `Generando un diseño de ${new Intl.NumberFormat('es-ES').format(w)} × ${new Intl.NumberFormat('es-ES').format(h)} bloques…`,
  largeDesign: (w, h, cells) => `El diseño tendrá ${new Intl.NumberFormat('es-ES').format(w)} × ${new Intl.NumberFormat('es-ES').format(h)} bloques (${new Intl.NumberFormat('es-ES').format(cells)} celdas). Generarlo puede tardar varios segundos y usar mucha memoria; mientras tanto la página no responderá. ¿Quieres generarlo igualmente?`,
  thicknessRange: (min, max) => `El grosor debe estar entre ${min} y ${max} bloques.`,
  holeRange: (max) => `El hueco debe medir entre 1 y ${max} bloques (al menos 2 menos que el diámetro).`,
  holeParity(width, hole, max) {
    const parity = width % 2 === 0 ? 'par' : 'impar';
    const lower = Math.max(1, hole - 1);
    const upper = Math.min(max, hole + 1);
    // «u» delante de números que se leen empezando por «o» (8, 80…, 800…, 11: «once»).
    const conj = /^8/.test(String(upper)) || upper === 11 ? 'u' : 'o';
    const suggestion = lower === upper ? String(lower) : `${lower} ${conj} ${upper}`;
    return `Con un diámetro ${parity} el hueco también debe ser ${parity} para quedar centrado. Prueba con ${suggestion}.`;
  },
  thicknessFillsShape: (t) => `Con un grosor de ${t} bloques el contorno llega al centro y la figura queda rellena.`,
  cellOutOfRange: (cols, rows) => `Introduce una columna entre 1 y ${cols} y una fila entre 1 y ${rows}.`,
};

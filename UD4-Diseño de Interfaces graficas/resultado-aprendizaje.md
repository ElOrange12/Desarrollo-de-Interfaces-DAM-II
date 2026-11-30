# Resultado de aprendizaje · UD4 Diseño de interfaces usables y accesibles

**Proyecto:** Orange Circle Generator (PHP, HTML, CSS y JavaScript)
**Autoría:** _(completar)_

## Resultado de aprendizaje

Diseña interfaces gráficas identificando y aplicando criterios de usabilidad y accesibilidad.

La justificación completa, con tablas y evidencias, está en [`docs/memoria.md`](docs/memoria.md). Aquí se resume cada criterio.

## Criterios de evaluación

### 1. Estándares y referencias de usabilidad y accesibilidad aplicados

En mi proyecto he aplicado las diez heurísticas de Nielsen, las pautas WCAG 2.2 de nivel AA, los patrones de la guía de prácticas de WAI-ARIA (barra de menús, barra de herramientas, diálogo modal y tabla seleccionable) y los principios de la ISO 9241-110. En la memoria (apartado 5) relaciono cada heurística y cada pauta con lo que hace la aplicación. Por ejemplo, la 1.4.1 (uso del color) se cumple porque los errores tienen borde, icono y texto; la 1.4.4 (cambio de tamaño del texto), porque hay un modo de texto grande y no se anulan los atajos de zoom del navegador; y la 4.1.3 (mensajes de estado), porque la barra de estado es una región `role="status"`.

### 2. Justificación de las decisiones de diseño

En mi proyecto he definido tres perfiles de personas usuarias y ocho tareas ordenadas por frecuencia, y cada decisión importante se apoya en una de ellas (memoria, apartado 6). Por ejemplo: la página arranca con un círculo de 21 ya generado para que se vea enseguida qué hace; uso un botón «Generar figura» para no mostrar errores a medio escribir; uso un campo de texto numérico propio en lugar de `type="number"`, que vacía el valor cuando no es válido y no deja explicar el error; los menús se abren con Alt+Mayús+letra porque Alt+letra ya lo usan los menús del navegador; y la aplicación no guarda nada por su cuenta: el diseño se exporta a un archivo `.ocg` que es de la persona y se vuelve a importar cuando quiera (Ctrl+S exporta, porque es el gesto que ya se hace para «guardar»).

### 3. Claridad, consistencia y convenciones de los menús

En mi proyecto he creado los menús Archivo, Edición, Vista, Herramientas y Ayuda en el orden estándar, con la letra subrayada, el atajo a la derecha, puntos suspensivos solo en las opciones que abren un diálogo, separadores por grupos, ✓ y ● para mostrar el estado de las opciones de vista y elementos desactivados (no ocultos) cuando no se pueden usar. Funcionan con el teclado del patrón *Menubar* de WAI-ARIA (flechas, Inicio y Fin, Esc, submenús y salto por letra). También hay un menú contextual en el visor, que se abre con clic derecho o Mayús+F10 y cuyo primer elemento dice «Colocar bloque» o «Quitar bloque» según la celda.

### 4. Distribución coherente de acciones entre menús, barras y botones

En mi proyecto los menús contienen todas las acciones; la barra de herramientas, solo las doce más frecuentes, en el mismo orden que los menús y con icono y texto; el botón principal «Generar figura» está debajo de los parámetros que usa (y responde a Intro); y el menú contextual tiene lo que afecta a la celda señalada. Todas las vías ejecutan el mismo comando (el objeto `COMMANDS` de `app.js`), así que se comportan igual. La matriz completa acción × lugar está en el apartado 8 de la memoria.

### 5. Organización de controles, información y flujo de trabajo

En mi proyecto he dividido la página en tres zonas que siguen el orden de trabajo: configuración a la izquierda, visor de bloques en el centro e información del diseño a la derecha, con la barra de estado debajo. El formulario está numerado en el orden de las decisiones (figura, dimensiones, contorno, opciones propias, simetría) y termina en el botón principal, que se queda fijo al pie del panel para que esté siempre a la vista aunque haya que desplazar las opciones. El formulario solo muestra las opciones que se pueden editar con la figura elegida: al cambiar de figura (o marcar «Rellenar») se ocultan las demás y los pasos se renumeran solos. El total de bloques está destacado arriba a la derecha, con su equivalencia en stacks y shulkers en números enteros, y en pantallas estrechas las zonas se reorganizan.

### 6. Elección de controles adecuados para cada dato o selección

En mi proyecto uso botones de opción con icono dentro de un `fieldset` para las cinco figuras, campos numéricos con pasos para las medidas (solo dígitos; flechas, RePág/AvPág, rueda y botones − y +), casillas para las opciones sí/no, un desplegable para la simetría, listas de definición de solo lectura para la información, diálogos nativos (`<dialog>`) para pedir datos, el selector de archivos nativo para importar (con el visor como zona donde soltar el archivo) y un componente propio sobre `canvas` para la cuadrícula, que puede tener hasta 65 536 celdas. Cada elección y la alternativa descartada están en el apartado 10 de la memoria.

### 7. Legibilidad de colores y tipografía, contraste y jerarquía visual

En mi proyecto he creado un tema oscuro con detalles naranjas y un tema claro (Vista › Tema). He medido todos los contrastes con la fórmula de WCAG: el texto queda entre 4,6:1 y 16,7:1, y los bordes, el foco y los bloques superan 3:1. Al medirlos detecté que el naranja de los bloques en el tema claro daba 2,99:1 y lo oscurecí hasta 3,64:1. Uso la fuente del sistema y medidas en `rem`, con opción de texto grande y respetando el zoom del navegador; la jerarquía se marca con tamaño, peso y color. El foco tiene un color reservado (amarillo o azul) distinto de la selección naranja, y los bloques llevan relieve para no depender solo del color.

### 8. Mensajes de confirmación, advertencia y error

En mi proyecto he reunido los textos en `messages.js` para mantener el mismo tono. Los errores aparecen debajo del campo, con borde e icono y asociados con `aria-invalid` y `aria-describedby`; dicen qué pasa y cómo arreglarlo («Con un diámetro impar el hueco también debe ser impar para quedar centrado. Prueba con 9 u 11») y no borran lo escrito. Al importar, si el archivo no es un diseño o está dañado, un diálogo explica qué falla («El archivo está dañado: la cuadrícula de bloques no es válida…») y el diseño en pantalla no se toca. Las confirmaciones nombran el objeto y el archivo («Se ha exportado el diseño: «Torre.ocg» está en tu carpeta de descargas»). Los diálogos usan botones con verbo («Exportar», «No exportar») y, en las acciones destructivas, el foco empieza en «Cancelar». Antes de importar, empezar otro diseño o cerrar la pestaña, la aplicación avisa de los cambios sin exportar.

### 9. Evaluación de usabilidad y accesibilidad, resultados y mejoras

En mi proyecto he hecho una revisión heurística durante el desarrollo con trece problemas detectados y corregidos (memoria, apartado 14.1), entre ellos un bucle de redimensionado del visor que encontré con capturas y mediciones en el navegador. He ejecutado 81 comprobaciones de interfaz en el navegador (`tests/ui.html`: 81/81 en dos ejecuciones), que cubren los diseños sin límite de diámetro, las opciones visibles de cada figura, la geometría, la validación, el desglose en stacks y shulkers, el teclado, el visor, los menús, los diálogos, exportar y volver a importar un diseño e importar archivos no válidos. He preparado un protocolo de prueba con 5 participantes y 8 tareas (generar un círculo de 21, cambiar el grosor, crear un óvalo, activar coordenadas, exportar a PNG, exportar y volver a importar, corregir un error y hacerlo con teclado), con métricas de éxito, tiempo, errores, dudas y SUS, y una plantilla de registro en `docs/evaluacion/`. **Las pruebas con usuarios todavía no se han hecho, así que sus resultados están pendientes**; las mejoras propuestas proceden de la revisión y de las limitaciones conocidas.

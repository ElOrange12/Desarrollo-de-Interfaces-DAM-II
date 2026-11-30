# Memoria del proyecto · Orange Circle Generator

| | |
|---|---|
| **Módulo** | Desarrollo de Interfaces (2.º DAM) |
| **Unidad** | UD4 · Diseño de interfaces usables y accesibles |
| **Proyecto** | Orange Circle Generator 1.0 |
| **Tecnologías** | PHP 8 (solo sirve la página), HTML5, CSS3 y JavaScript (módulos ES), sin bibliotecas externas |
| **Autoría** | _(completar)_ |
| **Fecha** | Noviembre de 2026 |

---

## Índice

1. [Descripción y objetivos](#1-descripción-y-objetivos)
2. [Tabla de cumplimiento de los nueve criterios](#2-tabla-de-cumplimiento-de-los-nueve-criterios)
3. [Personas usuarias y tareas](#3-personas-usuarias-y-tareas)
4. [Tecnologías y estructura](#4-tecnologías-y-estructura)
5. [Criterio 1 · Estándares y referencias aplicados](#5-criterio-1--estándares-y-referencias-aplicados)
6. [Criterio 2 · Justificación de las decisiones de diseño](#6-criterio-2--justificación-de-las-decisiones-de-diseño)
7. [Criterio 3 · Menús: claridad, consistencia y convenciones](#7-criterio-3--menús-claridad-consistencia-y-convenciones)
8. [Criterio 4 · Distribución de acciones entre menús, barras y botones](#8-criterio-4--distribución-de-acciones-entre-menús-barras-y-botones)
9. [Criterio 5 · Organización de controles, información y flujo](#9-criterio-5--organización-de-controles-información-y-flujo)
10. [Criterio 6 · Elección de controles](#10-criterio-6--elección-de-controles)
11. [Criterio 7 · Colores, tipografía, contraste y jerarquía](#11-criterio-7--colores-tipografía-contraste-y-jerarquía)
12. [Criterio 8 · Mensajes de confirmación, advertencia y error](#12-criterio-8--mensajes-de-confirmación-advertencia-y-error)
13. [Accesibilidad transversal](#13-accesibilidad-transversal)
14. [Criterio 9 · Evaluación de usabilidad y accesibilidad](#14-criterio-9--evaluación-de-usabilidad-y-accesibilidad)
15. [Estado de las funciones y limitaciones conocidas](#15-estado-de-las-funciones-y-limitaciones-conocidas)
16. [Referencias](#16-referencias)

---

## 1. Descripción y objetivos

**Orange Circle Generator** es una aplicación web que genera el plano, bloque a bloque, de figuras curvas para construirlas en Minecraft. En un juego de bloques cúbicos, una curva tiene que aproximarse con escalones, y calcular a mano qué bloques colocar en cada fila es lento y propenso a errores. La aplicación hace ese cálculo y muestra el resultado en una cuadrícula donde cada celda es un bloque.

Aunque se usa en el navegador, se ha diseñado como una **aplicación de escritorio**: barra de menús, barra de herramientas, tres zonas de trabajo, barra de estado, atajos de teclado y diálogos modales.

### Objetivos funcionales

- Generar **círculos, óvalos, semicírculos, arcos y anillos** con dimensiones, grosor, relleno y opciones de contorno configurables.
- Mostrar el resultado en un **visor con zoom, desplazamiento y coordenadas**, y consultar cada bloque (posición, bloques de su fila y columna, distancia al centro).
- **Retocar** bloques a mano, con simetría opcional, y **deshacer o rehacer** cualquier cambio.
- **Exportar** el diseño a un archivo `.ocg` e **importarlo** después para seguir editándolo, y consultar el **historial** de la sesión. **La aplicación no guarda nada** por su cuenta: ni en el servidor ni en el navegador.
- **Exportar** a PNG, TXT y CSV y preparar una **vista de impresión**.

### Objetivos de usabilidad y accesibilidad

- Que alguien que no conoce la aplicación pueda generar, exportar y volver a importar su primer círculo **sin ayuda y en menos de 2 minutos** (se medirá con el protocolo del apartado 14).
- Que **todas las funciones se puedan usar solo con el teclado**, con el foco siempre visible.
- Que ningún dato dependa **solo del color** y que todos los textos cumplan el **contraste AA de WCAG 2.2**.
- Que los errores **no destruyan el trabajo** y expliquen cómo corregirse.

---

## 2. Tabla de cumplimiento de los nueve criterios

Para comprobar cada criterio basta con seguir la columna «Evidencia»: indica qué archivo abrir o qué hacer en la aplicación.

| # | Criterio | Implementación | Evidencia |
|---|---|---|---|
| 1 | Estándares y referencias de usabilidad y accesibilidad aplicados | Las diez heurísticas de Nielsen, las pautas WCAG 2.2 (AA), los patrones de la guía de prácticas de WAI-ARIA (barra de menús, barra de herramientas, diálogo modal, tabla seleccionable) y la ISO 9241-110. Cada pauta está relacionada con su implementación. | Apartado [5](#5-criterio-1--estándares-y-referencias-aplicados). Comentarios que citan las pautas en `styles.css`, `messages.js`, `menu.js`, `dialogs.js` y `grid-view.js`. |
| 2 | Justificación de las decisiones de diseño | Cada decisión parte de una persona usuaria y una tarea (apartado 3): tres zonas en el orden del trabajo, figura generada al arrancar, campo numérico propio, deshacer en lugar de confirmar, atajos que no sustituyen los del navegador… | Apartado [6](#6-criterio-2--justificación-de-las-decisiones-de-diseño): decisión → tarea → alternativa descartada. |
| 3 | Claridad, consistencia y convenciones de los menús | Menús Archivo, Edición, Vista, Herramientas y Ayuda en el orden habitual, con la letra subrayada (Alt+Mayús+letra), atajos indicados, «…» solo en las opciones que abren un diálogo, separadores, casillas y opciones marcadas con ✓ y ●, y menús contextuales en el visor y en la biblioteca. | `index.php` (bloque `role="menubar"`), `assets/js/menu.js`. Apartado [7](#7-criterio-3--menús-claridad-consistencia-y-convenciones). En la aplicación: Alt+Mayús+A. |
| 4 | Distribución coherente de acciones entre menús, barras y botones | El menú contiene todas las acciones; la barra, las frecuentes y en el mismo orden; «Generar figura» está junto a sus parámetros; el menú contextual, lo que afecta a la celda. Todo pasa por un único manejador por comando (`COMMANDS` en `app.js`). | Apartado [8](#8-criterio-4--distribución-de-acciones-entre-menús-barras-y-botones) (matriz acción × lugar). |
| 5 | Organización de controles, información y flujo de trabajo | Tres zonas: configuración, visor e información. El formulario solo muestra las opciones editables de la figura elegida: al cambiar de figura (o marcar «Rellenar») se ocultan las demás y los pasos se renumeran solos. | `index.php` (`zone-config`, `zone-viewer`, `zone-info`). Apartado [9](#9-criterio-5--organización-de-controles-información-y-flujo). |
| 6 | Controles adecuados para cada dato o selección | Botones de opción en un `fieldset` para la figura, campos numéricos con pasos para las medidas, casillas para opciones sí/no, desplegable para la simetría, tabla seleccionable con búsqueda para los diseños y elementos de menú de selección para las opciones de vista. | Apartado [10](#10-criterio-6--elección-de-controles) (dato → control → motivo). |
| 7 | Legibilidad: colores, tipografía, contraste y jerarquía | Tema oscuro con acento naranja y tema claro. Contrastes medidos con la fórmula de WCAG (texto entre 4,6:1 y 16,7:1; bordes, foco y bloques ≥ 3:1). Tipografía del sistema, texto grande opcional y el zoom del navegador respetado. Bloques con relieve. | Apartado [11](#11-criterio-7--colores-tipografía-contraste-y-jerarquía). `assets/css/styles.css` (variables `--*` de cada tema). |
| 8 | Mensajes de confirmación, advertencia y error con instrucciones de recuperación | Textos centralizados en `messages.js`. Error junto al campo (`aria-invalid` + mensaje asociado), resumen con `role="alert"`, barra de estado (`role="status"`) con icono y tipo, y diálogos con botones con nombre de acción. En las acciones destructivas, Intro equivale a «Cancelar». | `assets/js/messages.js`, `assets/js/dialogs.js`. Apartado [12](#12-criterio-8--mensajes-de-confirmación-advertencia-y-error). Para probarlo, vaciad «Diámetro» y pulsad Intro. |
| 9 | Evaluación de usabilidad y accesibilidad, resultados y mejoras | Revisión heurística con los problemas encontrados y corregidos; **81 comprobaciones de interfaz (81/81)** ejecutadas; protocolo de prueba con usuarios y plantilla. **Los resultados con usuarios están pendientes** y no se inventan. | Apartado [14](#14-criterio-9--evaluación-de-usabilidad-y-accesibilidad). `tests/ui.html`, `docs/evaluacion/`. |

---

## 3. Personas usuarias y tareas

Las decisiones de diseño parten de estos perfiles. Son perfiles de trabajo, no resultados de entrevistas.

| Perfil | Descripción | Necesidades que condicionan el diseño |
|---|---|---|
| **P1 · Jugadora o jugador que construye** | Tiene entre 12 y 25 años y usa la aplicación en una pestaña al lado del juego, alternando ventanas. Conoce Ctrl+S y Ctrl+Z. | Ver el resultado enseguida, contar bloques por fila y no perder el diseño al cambiar de ventana o cerrar la pestaña. |
| **P2 · Constructora o constructor de proyectos grandes** | Hace cúpulas, torres y murallas de más de 100 bloques y planifica con hojas de cálculo o en papel. | Exportar (CSV, PNG), imprimir, guardar varias versiones y navegar por diseños grandes con zoom. |
| **P3 · Persona con baja visión, daltonismo o que usa solo el teclado** | Puede usar el zoom del navegador, texto grande o un lector de pantalla, o no distinguir el naranja del verde o el rojo. | Contraste suficiente, información que no dependa solo del color, foco visible, uso completo con teclado y que no se anule el zoom del navegador. |

### Tareas principales (de más a menos frecuente)

| Id | Tarea | Frecuencia | Dónde se resuelve |
|---|---|---|---|
| T1 | Generar una figura con unas medidas | Muy alta | Zona de configuración, «Generar figura» o Intro |
| T2 | Ajustar el grosor, el relleno o el tamaño y volver a generar | Muy alta | Zona de configuración |
| T3 | Consultar cuántos bloques hay y cómo es cada fila | Alta | Visor + zona de información |
| T4 | Acercar, alejar y moverse por el diseño | Alta | Visor, menú Vista y barra de herramientas |
| T5 | Exportar el diseño y volver a importarlo otro día | Media | Menú Archivo, Ctrl+S, Ctrl+O, arrastrar el archivo |
| T6 | Exportar o imprimir | Media | Archivo › Exportar, Ctrl+E, Ctrl+P |
| T7 | Retocar bloques a mano | Baja | Visor (doble clic, Espacio) y menú Edición |
| T8 | Revisar el historial de la sesión | Baja | Herramientas › Historial, zona de información |

---

## 4. Tecnologías y estructura

| Tecnología | Uso | Motivo |
|---|---|---|
| **PHP 8** | `index.php`: sirve la página y añade una versión a cada recurso para que el navegador no use copias antiguas | El mismo entorno que las unidades anteriores. **No hay API ni almacenamiento en el servidor**: los diseños solo existen en los archivos `.ocg` que exporta la persona. |
| **HTML5** | Estructura semántica (`header`, `main`, `aside`, `section`, `footer`, `fieldset`/`legend`, `dl`, `table`, `dialog`) y atributos WAI-ARIA | Los elementos nativos ya son accesibles; ARIA solo se usa donde HTML no basta (barra de menús, barra de herramientas, visor). |
| **CSS3** | Variables por tema, `rem` y `em`, `:focus-visible`, `@media print`, `prefers-reduced-motion`, `forced-colors` | Un tema es un bloque de variables; las medidas relativas permiten el texto grande y el zoom del navegador. |
| **JavaScript (módulos ES)** | Geometría, validación, visor `canvas`, menús, diálogos y exportación | Sin bibliotecas: la lógica geométrica (`geometry.js`) y la validación (`validation.js`) no dependen del DOM y se prueban aparte. |

### Arquitectura

```
Navegador (todo ocurre aquí)
──────────────────────────────────────────────────────────────
geometry.js    Generación de figuras (pura)
validation.js  Validación de parámetros (pura)
design-file.js Formato .ocg: serializar y validar al importar   ⇄  archivo .ocg (descargas / selector / arrastrar)
messages.js    Todos los textos
grid-view.js   Visor (canvas)
menu.js        Menús accesibles
dialogs.js     Diálogos
exporters.js   PNG / TXT / CSV / impresión                       →  descargas
undo.js        Deshacer y rehacer
app.js         Coordinación (comandos)
```

- **La geometría está separada de la interfaz.** `geometry.js` recibe parámetros y devuelve una cuadrícula; no conoce el DOM.
- **Los diseños se tratan como inmutables.** Cada cambio crea un objeto nuevo, así que deshacer y rehacer solo guardan referencias.
- **Al importar se valida todo** (`design-file.js`): formato, versión, parámetros (con las mismas reglas que el formulario) y cuadrícula. Un archivo equivocado o dañado nunca sustituye el diseño en pantalla.
- **Hay un único texto para cada mensaje** (`messages.js`), con el mismo tono y el mismo verbo en toda la aplicación.

### Algoritmo de generación (resumen)

1. Una celda pertenece a la elipse si su **centro** `(x+0,5; y+0,5)` cumple `(dx/rx)² + (dy/ry)² ≤ 1`. Al tomar el centro del lienzo en `ancho/2`, la figura sale simétrica con medidas pares e impares.
2. El **contorno** de grosor *T* es la figura rellena menos esa figura erosionada *T* veces. Con erosión en 4 direcciones, el contorno se une por las esquinas (aspecto clásico). Con erosión en 8 direcciones no quedan uniones solo en diagonal (opción «Contorno macizo»).
3. **Semicírculo**: se recorta la mitad superior **antes** del contorno, así la base queda cerrada.
4. **Anillo**: se resta un círculo interior de diámetro exacto, con la misma paridad que el exterior para que quede centrado (el validador lo exige).
5. **Arco**: se conservan las celdas del círculo cuyo ángulo está entre el inicial y el final (0° = este, sentido antihorario).

Por ejemplo, un círculo de 21 tiene 56 bloques (80 si es macizo) y un anillo de 21 con hueco de 11 tiene 5 + 11 + 5 en la fila central.

---

## 5. Criterio 1 · Estándares y referencias aplicados

### 5.1 Heurísticas de Nielsen

| Heurística | Aplicación |
|---|---|
| 1. Visibilidad del estado del sistema | Barra de estado con el resultado de cada acción; título de la pestaña con «•» y «(sin exportar)»; insignia «Exportado en archivo.ocg / Cambios sin exportar»; zoom y posición del puntero siempre visibles; el visor se marca al arrastrar un archivo encima. |
| 2. Relación con el mundo real | Vocabulario del juego («bloques», «X» y «Z» respecto al centro, como las coordenadas de Minecraft); celdas dibujadas como bloques con relieve; columnas y filas numeradas desde 1. |
| 3. Control y libertad | Deshacer y rehacer (100 pasos); Esc cierra menús y diálogos y quita la selección; «Cancelar» en todos los diálogos; al regenerar se avisa de cuántos retoques se sustituyen y cómo recuperarlos. |
| 4. Consistencia y estándares | Menús y atajos de escritorio; patrones WAI-ARIA; la misma acción tiene el mismo nombre en el menú, el botón, la información sobre herramientas y el mensaje. |
| 5. Prevención de errores | Los campos numéricos solo admiten dígitos; solo se muestran los campos que admite la figura elegida; las acciones sin efecto posible se desactivan; aviso de cambios sin exportar antes de importar, empezar otro diseño o cerrar la pestaña; el archivo importado se valida antes de abrirlo. |
| 6. Reconocer antes que recordar | Figuras visibles con icono; atajos indicados en los menús y en la información sobre herramientas; pistas bajo los campos; la pista del visor recuerda que se puede soltar ahí un `.ocg`. |
| 7. Flexibilidad y eficiencia | Atajos para las acciones frecuentes, Intro para generar, flechas, RePág/AvPág y rueda en los números, teclas de una letra en el visor, menú contextual y Ctrl+rueda para el zoom. |
| 8. Diseño estético y minimalista | Solo se muestran las opciones de la figura elegida; la barra de herramientas tiene 12 acciones. |
| 9. Reconocer, diagnosticar y recuperarse de errores | Mensaje junto al campo con lo que falla y cómo corregirlo («Prueba con 9 u 11»); se conserva lo escrito y el foco va al primer error. |
| 10. Ayuda y documentación | Guía rápida (F1), tabla de atajos (?) y «Acerca de»; pistas en el formulario y bajo el título del visor. |

### 5.2 Pautas WCAG 2.2 (nivel AA) aplicadas

| Pauta | Cómo se cumple |
|---|---|
| 1.1.1 Contenido no textual | Los botones solo con icono (acercar, alejar, −, +) tienen `aria-label`; los iconos decorativos van con `aria-hidden`. El `canvas` del visor se oculta a los lectores de pantalla y el visor (`role="application"`, `aria-roledescription="visor de bloques"`) anuncia la celda seleccionada en una región viva («Columna 11, fila 1: bloque. En su fila, 7 bloques.»). La imagen de la vista de impresión tiene un texto alternativo con su contenido. |
| 1.3.1 Información y relaciones | Etiquetas `<label for>`; grupos con `fieldset`/`legend`; pistas y errores asociados con `aria-describedby`; datos en listas de definición (`dl`); tablas con `caption` y `th scope`. |
| 1.4.1 Uso del color | Errores con borde grueso, icono ✕ y texto; estados con icono de forma distinta y texto; bloque frente a celda vacía con luminosidad y relieve; ejes con línea discontinua; selección con doble anillo; opciones de menú con ✓ y ●; botón conmutador con subrayado grueso y negrita. |
| 1.4.3 Contraste mínimo | Todo el texto supera 4,5:1 en ambos temas (tabla 11.2). |
| 1.4.4 Cambio de tamaño del texto | Vista › Texto grande (de 16 a 19 px de base, +19 %). **No se capturan Ctrl++, Ctrl+− ni Ctrl+0**, para que el zoom del navegador siga funcionando; la interfaz usa `rem` y se reorganiza en pantallas estrechas. |
| 1.4.10 Reajuste | Por debajo de 1100 px la información pasa debajo y por debajo de 720 px las zonas se apilan, sin desplazamiento horizontal de la página. |
| 1.4.11 Contraste no textual | Bordes de los campos, anillo de foco, bloques y ejes ≥ 3:1. |
| 1.4.13 Contenido al pasar el ratón | Los menús abiertos con el ratón se cierran con Esc y no tapan contenido de forma permanente. |
| 2.1.1 Teclado | Todo se puede usar con teclado, incluido el visor (flechas, Espacio, + y −, 0, 1, C, X, Inicio y Fin) y el menú contextual (Mayús+F10 o tecla Menú). |
| 2.1.2 Sin trampas para el foco | Los diálogos (`<dialog>` modal) retienen el foco mientras están abiertos y Esc los cierra; el visor solo captura las teclas que usa y Tab sale de él. |
| 2.1.4 Atajos de una sola tecla | Las teclas de una letra (C, X, +, −, 0, 1) solo funcionan con el visor enfocado, así que no se activan al escribir. |
| 2.4.1 Evitar bloques | Enlace «Saltar al visor de bloques» al principio de la página. |
| 2.4.3 Orden del foco | Orden visual: saltar → menús → barra (una sola parada de tabulación) → configuración → visor → información. Los botones − y + no reciben foco porque las flechas hacen lo mismo. |
| 2.4.11 Foco no oculto (mínimo) | La barra fija de «Generar figura» nunca tapa el campo enfocado: el panel reserva ese espacio al desplazarse (`scroll-padding-bottom`). Comprobado con texto grande y ventana baja. |
| 2.4.7 Foco visible | Contorno de 2 px con `:focus-visible`, en un color reservado (amarillo en el tema oscuro, azul en el claro) distinto del naranja de selección; el visor tiene un marco de 3 px. |
| 3.2.3 / 3.2.4 Navegación e identificación coherentes | Mismos nombres, iconos y orden en el menú, la barra y los diálogos. |
| 3.3.1 Identificación de errores | `aria-invalid="true"` y mensaje en texto asociado al campo; resumen con `role="alert"`. |
| 3.3.2 Etiquetas o instrucciones | Cada etiqueta indica la unidad («bloques», «grados») y el mínimo aparece como texto de ejemplo («1 o más»); no hay máximo de diámetro. |
| 3.3.3 Sugerencias ante errores | Los mensajes proponen la corrección (rango válido, paridad con valores concretos). |
| 3.3.4 Prevención de errores | Aviso antes de perder cambios sin exportar; confirmación antes de vaciar el historial; deshacer para las ediciones; validación del archivo importado. |
| 4.1.2 Nombre, función y valor | Controles nativos; menús con `role="menubar"`, `menu`, `menuitem`, `menuitemcheckbox` y `menuitemradio` con `aria-checked` y `aria-expanded`; botones conmutadores con `aria-pressed`; acciones no disponibles con `aria-disabled`. |
| 4.1.3 Mensajes de estado | La barra de estado es una región `role="status"` (se anuncia sin mover el foco), con un prefijo oculto («Error: …», «Correcto: …»). |

### 5.3 Otras referencias

- **WAI-ARIA Authoring Practices Guide (APG)**: patrones *Menubar*, *Menu Button*, *Toolbar* y *Dialog (Modal)*, con su teclado recomendado.
- **ISO 9241-110**: adecuación a la tarea, autodescripción, conformidad con las expectativas, tolerancia a errores y posibilidad de personalización.
- **ISO 9241-11**: eficacia, eficiencia y satisfacción; se medirán en el protocolo (con cuestionario SUS).
- **Convenciones de escritorio** (guías de Windows y GNOME): orden de los menús, «…», atajos estándar y botón predeterminado.
- **UNE-EN 301549**: norma europea de accesibilidad TIC, que incorpora WCAG.

---

## 6. Criterio 2 · Justificación de las decisiones de diseño

| Decisión | Tarea o perfil | Justificación | Alternativa descartada |
|---|---|---|---|
| **Tres zonas fijas**: configuración, visor e información | T1–T3 | Se configura a la izquierda, se mira en el centro y se consulta a la derecha, en el orden de lectura. El visor crece con la ventana. | Pestañas: obligarían a cambiar de pestaña para comparar parámetros y resultado. |
| **Al cargar ya hay un círculo de 21** generado | Primer uso (P1) | Enseña al instante qué hace la aplicación y sirve de ejemplo editable. | Lienzo vacío. |
| **«Generar figura» fijo al pie del panel** (barra `sticky` con el resumen de errores) | T1, T2 | Es la acción más frecuente y no debe obligar a desplazarse: con el arco, el texto grande o una ventana baja, el formulario no cabe. La barra se queda abajo mientras se desplazan las opciones; el panel reserva espacio (`scroll-padding-bottom`) para que un campo enfocado con Tab nunca quede tapado por ella (WCAG 2.4.11). | Botón al final del formulario (había que desplazarse para llegar a él). |
| **Botón «Generar figura»** (también Intro y Ctrl+Intro) en lugar de regenerar al teclear | T1, T2 | Al escribir «128» se pasaría por «1» y «12»; además, un valor intermedio mostraría errores prematuros. La validación ocurre cuando la persona decide. | Vista previa automática. |
| **Campo de texto numérico propio** (`inputmode="numeric"`) en lugar de `<input type="number">` | T1, T2 (P3) | `type="number"` admite «e» y decimales, cada navegador muestra burbujas de error distintas y, si el texto no es válido, su valor queda vacío y no se puede explicar el error. El campo propio filtra dígitos, mantiene flechas, RePág/AvPág y rueda, y conserva lo escrito. En el móvil sigue abriendo el teclado numérico. | `type="number"`. |
| **Solo se muestran las opciones editables de la figura elegida**; el resto se oculta y los pasos se renumeran solos | T1 | Cada figura tiene sus datos: alto solo en el óvalo, hueco solo en el anillo, ángulos solo en el arco; el anillo no tiene contorno (su grosor lo marca el hueco) y con «Rellenar» desaparecen el grosor y el contorno macizo. Mostrar solo lo que se puede cambiar acorta el formulario y evita preguntarse para qué sirve un campo desactivado. Los valores ocultos se conservan y reaparecen al volver a la figura; la descripción de la figura se anuncia (`aria-live`) al cambiarla. | Mostrar los campos desactivados con una explicación (era la primera versión). |
| **Deshacer en lugar de confirmar** al regenerar o retocar | T2, T7 | Confirmar cada regeneración entorpece la tarea más frecuente. Como todo se puede deshacer, basta con informar. | «¿Seguro?» cada vez. |
| **Confirmar solo lo irreversible** (perder cambios sin exportar, vaciar el historial) con «Cancelar» como opción por defecto en lo destructivo | T5, T8 | Son las únicas acciones sin vuelta atrás. | No confirmar nada. |
| **Atajos que no sustituyen los del navegador** | P1, P3 | Ctrl+N, Ctrl+W y Ctrl+T no se pueden capturar de forma fiable, y Ctrl++, Ctrl+− y Ctrl+0 son el zoom de la página, una ayuda de accesibilidad (WCAG 1.4.4). Se usan Ctrl+S, Ctrl+O, Ctrl+Z, Ctrl+Y, Ctrl+P y Ctrl+E, que el navegador permite capturar; Ctrl+G sigue la convención «Ir a» de los editores; el zoom del diseño usa + y − con el visor enfocado y Ctrl+rueda sobre el visor. | Copiar todos los atajos de una aplicación de escritorio. |
| **Alt+Mayús+letra para abrir los menús** | P3 | Alt+letra lo usan los menús del propio navegador (Archivo, Editar…), así que se sigue la solución de aplicaciones web conocidas como los editores de documentos en línea. La letra está subrayada en el menú. | Alt+letra. |
| **Exportar e importar un archivo `.ocg` en lugar de guardar** en el servidor o en el navegador | T5 (P1, P2) | El diseño es de la persona y va donde ella quiera (llevarlo a otro equipo, compartirlo o guardar varias versiones). No hay datos en el servidor que proteger ni permisos que configurar. Ctrl+S exporta, porque es el gesto que la gente ya hace para «guardar». | Biblioteca en el servidor; `localStorage` (se pierde al borrar los datos del navegador y no se puede llevar a otro equipo). |
| **Importar también arrastrando el archivo al visor** | T5 | Es más rápido que buscarlo en el selector y el visor se marca con un borde discontinuo para indicar dónde soltarlo. El selector sigue disponible (teclado). | Solo el selector de archivos. |
| **Coordenadas desde 1** y **X/Z respecto al centro** | T3 | Se cuentan los bloques desde 1; X y Z coinciden con cómo se replica una figura en el juego. | Coordenadas desde 0. |
| **Sin límite de diámetro**, con aviso antes de diseños enormes | T1 (P2) | Las construcciones grandes (murallas, cúpulas de cientos de bloques) son justo las que más cuesta calcular a mano. En vez de un tope arbitrario: el contorno se calcula en tiempo lineal (transformada de distancia, idéntica a la erosión repetida), el visor muestra una vista general para cualquier tamaño, deshacer limita la memoria que usa, por encima de 16 millones de celdas se pide confirmación y, si el navegador se queda sin memoria, se explica y no se pierde el diseño anterior. | Límite fijo de 256 bloques (primera versión). |
| **Total en stacks y shulkers**, siempre en enteros («34 stacks y 32 bloques», «1 shulker completo + 7 stacks y 32 bloques fuera») | T3 (P1, P2) | En el juego el material se transporta en stacks de 64 y en shulkers de 27 stacks; un decimal («34,5 stacks») obliga a hacer la cuenta. Se muestran juntas las dos lecturas, con la equivalencia escrita debajo. También aparece en el TXT exportado y en la hoja de impresión. | Solo el total de bloques; mostrar decimales. |
| **Tramos por fila** («3 · 5 · 3») y **líneas más gruesas cada 5 bloques** | T3 | Es el dato que se usa al colocar bloques y permite contar sin leer las reglas. | Solo el total; cuadrícula uniforme. |
| **Tema oscuro por defecto** (o el del sistema operativo), **tema claro opcional** | P1, P3 | El oscuro encaja con el juego; el claro, con ambientes luminosos. La primera vez se respeta `prefers-color-scheme`. | Un único tema. |
| **El PNG y la impresión usan siempre papel blanco** | T6 (P2) | Se van a imprimir o compartir; además, ahorran tinta. | Exportar con el tema oscuro. |
| **CSV con punto y coma** | T6 (P2) | Es lo que espera una hoja de cálculo en español (la coma es el separador decimal). | Coma. |

---

## 7. Criterio 3 · Menús: claridad, consistencia y convenciones

### 7.1 Estructura

| Menú (Alt+Mayús+) | Elementos | Atajo |
|---|---|---|
| **Archivo** (A) | Nuevo diseño · Importar diseño… · Exportar diseño… · Exportar como ▸ (Imagen PNG, Texto TXT, Tabla CSV) · Vista de impresión… | — · Ctrl+O · Ctrl+S · Ctrl+E (PNG) · Ctrl+P |
| **Edición** (E) | Deshacer · Rehacer · Colocar o quitar bloque · Quitar la selección · Copiar como texto | Ctrl+Z · Ctrl+Y · Ctrl+B · Esc |
| **Vista** (V) | Acercar · Alejar · Ajustar al lienzo · Tamaño real (100 %) · ✓ Mostrar coordenadas · ✓ Mostrar ejes de simetría · ✓ Mostrar líneas de cuadrícula · ● Tema oscuro / Tema claro · ● Texto normal / Texto grande | + · − · 0 · 1 · C · X (con el visor enfocado) |
| **Herramientas** (H) | Generar figura · Restablecer parámetros · Ir a un bloque… · Centrar en el bloque seleccionado · Historial de actividad… | Ctrl+Intro · — · Ctrl+G |
| **Ayuda** (U) | Guía rápida · Atajos de teclado · Acerca de Orange Circle Generator | F1 · ? |

No hay «Salir»: en una página web se cierra la pestaña, y el navegador avisa si hay cambios sin exportar.

### 7.2 Convenciones aplicadas

- **Orden estándar** de las aplicaciones de escritorio y **nombres de acción** cortos e inequívocos; cada acción conserva su nombre en todas partes.
- **Puntos suspensivos (…)** solo en las opciones que abren un diálogo antes de actuar.
- **Separadores** por grupos lógicos (crear e importar / exportar e imprimir).
- **Atajo a la derecha** de cada elemento, en gris y con fuente monoespaciada.
- **Estados visibles en el propio menú**: ✓ en las casillas (`menuitemcheckbox`) y ● en las opciones excluyentes (`menuitemradio`).
- **Lo no disponible se desactiva sin desaparecer** (`aria-disabled`), para que la estructura no cambie: Deshacer sin historial, Colocar bloque sin selección…
- **Submenús de un solo nivel** y solo para variantes de la misma acción (Exportar como).
- **Teclado del patrón *Menubar*** de WAI-ARIA: ← → entre menús, ↓ abre, ↑ abre por el final, Inicio y Fin, Esc cierra y devuelve el foco, Tab cierra, y una letra salta al elemento que empieza por ella. Con el ratón, al pasar de un menú abierto a otro se abre el siguiente.

### 7.3 Menús contextuales

| Dónde | Contenido | Motivo |
|---|---|---|
| Visor (clic derecho, Mayús+F10 o tecla Menú) | **Colocar bloque / Quitar bloque** (cambia según la celda) · Centrar la vista aquí · Copiar la posición · Ajustar al lienzo · ✓ Mostrar coordenadas | Acciones sobre la celda señalada; el primer elemento dice exactamente qué va a pasar. Con el teclado, el menú aparece junto a la celda seleccionada. |

---

## 8. Criterio 4 · Distribución de acciones entre menús, barras y botones

**Regla seguida:** el **menú** contiene *todas* las acciones; la **barra de herramientas**, solo las *frecuentes* y en el mismo orden que los menús; el **botón de comando** está donde se toman las decisiones de esa acción; el **menú contextual** tiene lo que afecta al elemento señalado. Todas las vías llaman al mismo manejador del objeto `COMMANDS` de `app.js`.

| Acción | Menú | Barra | Botón en zona | Contextual | Teclado |
|---|:-:|:-:|:-:|:-:|---|
| Nuevo / Importar / Exportar diseño | ✔ | ✔ | — | — | — / Ctrl+O / Ctrl+S |
| Importar arrastrando el archivo | — | — | ✔ (el propio visor) | — | — |
| Deshacer / Rehacer | ✔ | ✔ | — | — | Ctrl+Z / Ctrl+Y |
| Generar figura | ✔ | — | ✔ (botón principal) | — | Intro, Ctrl+Intro |
| Restablecer parámetros | ✔ | — | ✔ (secundario) | — | — |
| Acercar / Alejar | ✔ | ✔ | — | — | + / − en el visor, Ctrl+rueda |
| Ajustar al lienzo | ✔ | ✔ | — | ✔ | 0 en el visor |
| Mostrar coordenadas | ✔ | ✔ (conmutador) | — | ✔ | C en el visor |
| Colocar o quitar bloque | ✔ | — | — | ✔ | Ctrl+B, Espacio, doble clic |
| Exportar PNG | ✔ | ✔ | — | — | Ctrl+E |
| Exportar TXT / CSV, Copiar como texto | ✔ | — | — | — | — |
| Vista de impresión | ✔ | ✔ | — | — | Ctrl+P |
| Historial completo | ✔ | — | ✔ (zona de información) | — | — |
| Ayuda | ✔ | ✔ | — | — | F1 |

- **«Generar figura» no está en la barra** porque su sitio es debajo de los parámetros que usa (proximidad de la Gestalt) y ya responde a Intro.
- **Exportar diseño está en la barra y Exportar PNG también**: son las dos salidas más habituales (seguir editando después y compartir una imagen). TXT y CSV, menos frecuentes, solo están en el menú.
- **Agrupación de la barra:** documento | historial | vista | salida … Ayuda (a la derecha, como en la barra de menús). Es un `role="toolbar"` con una sola parada de tabulación y flechas entre los botones.

---

## 9. Criterio 5 · Organización de controles, información y flujo

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ ◌ Orange Circle Generator   Archivo  Edición  Vista  Herramientas  Ayuda             │
│ [Nuevo][Importar][Exportar diseño] | [Deshacer][Rehacer] | [−][+][Ajustar][Coord.] … │
├───────────────────┬──────────────────────────────────────────┬───────────────────────┤
│ CONFIGURACIÓN     │ VISOR DE BLOQUES   (pista de uso)        │ INFORMACIÓN           │
│ 1. Figura         │ ┌─┬──────────────────────────────────┐   │ Sin título            │
│  ◉ Círculo …      │ │ │ 1    5    10   15   20  (reglas) │   │ [⚠ Sin exportar]      │
│ 2. Dimensiones    │ ├─┼──────────────────────────────────┤   │ ┌ Total de bloques ┐  │
│  Diámetro [21][−+]│ │5│      ■■■■■■■                     │   │ │       56         │  │
│ 3. Contorno       │ │ │    ■■       ■■                   │   │ Figura · Lienzo …     │
│  ☐ Rellenar       │ │ │   ■           ■                  │   │ ── Bloque selecc. ──  │
│  Grosor [1][−+]   │ │ │          …                       │   │ Posición · Contenido  │
│ 4. (según figura) │ └─┴──────────────────────────────────┘   │ Desde el centro X/Z   │
│ 5. Simetría [▼]   │                                          │ En su fila (tramos)   │
│ [▶ Generar figura]│                                          │ ── Actividad ──       │
├───────────────────┴──────────────────────────────────────────┴───────────────────────┤
│ ✓ El diseño se ha generado correctamente. Total: 56 bloques.  │ Puntero: … │ Zoom: … │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

- **Flujo de izquierda a derecha y de arriba abajo:** decidir → ver → comprobar → leer el resultado en la barra de estado.
- **«Generar figura» siempre visible**: barra fija al pie del panel de configuración con el botón y el resumen de errores.
- **Formulario numerado** en el orden de las decisiones, con numeración automática (contadores CSS) que solo cuenta las secciones visibles; la acción principal está al final del recorrido, a todo el ancho y en naranja.
- **Solo las opciones de la figura elegida:** al cambiar de figura se muestran u ocultan el alto (óvalo), la sección de contorno (todas menos el anillo), el hueco (anillo) y el tramo de ángulos (arco); con «Rellenar» se ocultan el grosor y el contorno macizo.
- **Secciones con título y separador** (`fieldset`/`legend`): proximidad y región común.
- **El dato más consultado, el total de bloques, va destacado** en una caja con número grande y, debajo, su equivalencia en **stacks y shulkers** (lo que se prepara en el inventario del juego).
- **La información de la celda solo se muestra cuando hay celda seleccionada**; mientras tanto, una pista explica cómo seleccionarla.
- **Diseño adaptable:** a partir de 1100 px, tres columnas; por debajo, la información pasa debajo; en móvil, una sola columna y la barra de herramientas solo con iconos (que conservan su nombre accesible).
- **Diálogos con el mismo patrón:** título → explicación → contenido → botones (secundario a la izquierda y principal a la derecha).

---

## 10. Criterio 6 · Elección de controles

| Dato o acción | Control | Motivo | Alternativa descartada |
|---|---|---|---|
| Figura (5 opciones excluyentes) | **Botones de opción** (`input type="radio"`) con icono, en un `fieldset` | Con 7 opciones o menos conviene verlas todas a la vez; las flechas recorren el grupo. | `select`: oculta las opciones. |
| Medidas, grosor, hueco y ángulos (enteros acotados) | **Campo de texto numérico con pasos** (solo dígitos, ↑ ↓, RePág/AvPág, rueda y botones − +) | Valor exacto o ajuste de uno en uno; el texto no válido se conserva para explicarlo. | `type="number"` (apartado 6); deslizador (impreciso). |
| Rellenar, contorno macizo (sí/no) | **Casillas de verificación** | Opción binaria independiente. | Dos botones de opción. |
| Simetría de edición (4 opciones, uso ocasional) | **Desplegable** (`select`) | Opción secundaria que no merece cuatro líneas fijas. | Botones de opción. |
| Historial de la sesión | **Tabla de solo lectura** | Datos tabulares (hora, acción, diseño o archivo). | Texto corrido. |
| Actividad de la sesión | **Lista ordenada** (`ol`) con hora (`time`) | Secuencia breve, la más reciente arriba. | — |
| Datos del diseño y de la celda | **Lista de definición** (`dl`) de solo lectura | No se editan; un campo sugeriría que sí se puede. | Campos desactivados. |
| Mostrar coordenadas | **Botón conmutador** (`aria-pressed`) en la barra + **casilla de menú** | Estado persistente visible en ambos sitios. | Botón normal. |
| Tema y tamaño de texto | **Opciones de menú** (`menuitemradio`) | Excluyentes y poco frecuentes. | Página de preferencias aparte. |
| Cuadrícula de bloques | **Componente propio sobre `canvas`** con desplazamiento nativo | Sin límite de diámetro: solo dibuja la parte visible y, por debajo de 2 px por bloque, una vista general calculada con una pirámide de reducciones (el coste depende del visor, no del diseño). Un elemento HTML por celda sería inviable | Una tabla o un `div` por celda. |
| Nombre al exportar, Ir a un bloque | **Diálogo modal** (`dialog`) con campos validados | Uno o dos datos; el diálogo no se cierra si hay error y conserva lo escrito. | `prompt()` del navegador (sin validación ni estilo). |
| Importar un diseño | **Selector de archivos nativo** (`input type="file"` con `accept=".ocg"`) + **zona de soltar** (el visor) | El selector es el control estándar, accesible con teclado; arrastrar es el atajo de ratón. | Campo de texto para pegar el contenido. |

---

## 11. Criterio 7 · Colores, tipografía, contraste y jerarquía

### 11.1 Identidad visual

- **Naranja** (`#F28C28` en el tema oscuro, `#B9530A` en el claro) como color de marca y de acción principal: botón «Generar figura», títulos de zona, total de bloques y bloques del visor.
- **Fondo grafito** (`#15171C`, paneles `#1E2128`) para que destaquen los bloques y no deslumbre junto al juego.
- **Color de foco reservado**: amarillo `#FFD166` (oscuro) y azul `#0A58CA` (claro). No se usa para nada más.
- **Colores semánticos** siempre acompañados de icono y texto: verde (correcto), ámbar (aviso), rojo (error) y azul (información).
- **Bloques con relieve** (borde claro arriba a la izquierda y oscuro abajo a la derecha), que recuerdan a los del juego y se distinguen sin percibir el color.
- **Logotipo** con un anillo de bloques naranjas, también como icono de la pestaña.

### 11.2 Contrastes medidos (fórmula de luminancia relativa de WCAG 2.2)

Calculados con un script a partir de los colores exactos de `styles.css`. Mínimo: 4,5:1 para texto y 3:1 para componentes gráficos.

| Elemento | Tema oscuro | Tema claro | Mínimo |
|---|---|---|---|
| Texto principal sobre panel | 14,11:1 | 16,68:1 | 4,5 |
| Texto principal sobre fondo | 15,70:1 | 14,79:1 | 4,5 |
| Texto secundario (pistas) | 8,54:1 | 8,10:1 (7,18:1 sobre fondo) | 4,5 |
| Títulos naranja | 8,25:1 | 5,72:1 | 4,5 |
| Texto de los botones | 11,74:1 | 13,41:1 | 4,5 |
| Texto del botón principal | 7,58:1 | 4,88:1 | 4,5 |
| Botón destructivo («Vaciar historial», texto rojo) | 5,87:1 | 5,28:1 | 4,5 |
| Elemento de menú y fila seleccionada | 7,58:1 | 12,60:1 | 4,5 |
| Mensaje de error del formulario | 6,58:1 | 5,75:1 | 4,5 |
| Mensaje de aviso del formulario | 9,02:1 | 5,41:1 | 4,5 |
| Texto en la barra de estado (error / aviso / correcto) | 13,15 / 11,39 / 12,14:1 | 14,58 / 15,22 / 14,68:1 | 4,5 |
| Insignia «Exportado» / «Sin exportar» | 7,40 / 8,79:1 | 4,57 / 5,03:1 | 4,5 |
| Total de bloques | 6,49:1 | 4,86:1 | 4,5 |
| Números de las reglas / regla resaltada | 10,21 / 7,58:1 | 9,36 / 4,88:1 | 4,5 |
| Borde de los campos | 5,22:1 | 4,69:1 | 3 |
| Anillo de foco | 11,17:1 | 6,44:1 | 3 |
| Bloque frente a celda vacía | 5,80:1 | 3,64:1 (relieve oscuro: 7,03:1) | 3 |
| Ejes de simetría | 7,77:1 | 6,44:1 | 3 |

> **Corrección durante el diseño:** el naranja inicial de los bloques en el tema claro (`#E07B1A`) daba **2,99:1** sobre blanco. Se cambió a `#CF6B12` (**3,64:1**) en el tema claro, la impresión y el PNG.

Además, con `forced-colors: active` (modo de alto contraste del sistema) se respetan los colores del sistema, y con `prefers-reduced-motion` se desactivan las transiciones.

### 11.3 Tipografía

- **Fuente del sistema** (`system-ui`: Segoe UI, San Francisco, Cantarell, Noto Sans…): la que cada persona ya lee a diario, sin descargar fuentes externas.
- **Base de 16 px** (la del navegador) y texto de interfaz de 15 px; **19 px de base** con «Texto grande». Todo en `rem`, así que también escala con el tamaño de letra del navegador y con su zoom.
- **Escala de jerarquía:** título de zona 1,25 rem en negrita y naranja → título de sección 1 rem en negrita → etiqueta → pista 0,875 rem en gris. El total de bloques usa 2 rem porque es el dato más consultado.
- **Valores en negrita y claves en gris**, para leer primero el dato. Cifras tabulares (`tabular-nums`) en la barra de estado y en las tablas.

### 11.4 Estados visuales

| Estado | Cómo se distingue (además del color) |
|---|---|
| Foco | Contorno de 2 px separado del control (`:focus-visible`); marco de 3 px en el visor. |
| Error en un campo | Borde de 2 px, icono ✕ y mensaje en negrita debajo, asociado al campo. |
| Celda seleccionada | Doble anillo negro y blanco, más su número resaltado en las dos reglas. |
| Celda bajo el puntero | Contorno fino y posición en la barra de estado. |
| Figura elegida | Botón de opción marcado, fondo y texto en negrita. |
| Botón conmutador activo | Fondo, subrayado grueso y negrita (`aria-pressed`). |
| Opción de menú activa | ✓ o ● delante. |
| No disponible | Acciones: atenuadas y anunciadas como no disponibles (`aria-disabled`). Opciones del formulario que no admite la figura: ocultas. |
| Cambios sin exportar | «•» y «(sin exportar)» en el título; insignia con icono de aviso y texto. |

---

## 12. Criterio 8 · Mensajes de confirmación, advertencia y error

### 12.1 Pautas de redacción

1. **Qué ha pasado y qué hacer**, en una o dos frases: «Ese archivo no es un diseño de Orange Circle Generator. Elige un archivo .ocg creado con «Exportar diseño».»
2. **Lenguaje de la persona usuaria**, sin códigos. El detalle técnico va en «Detalles técnicos», plegado.
3. **Nombrar el objeto afectado**: «Se ha importado «Torre» desde «Torre.ocg».»
4. **Botones con verbo de acción** («Exportar», «No exportar», «Vaciar historial», «Entendido»).
5. **Nunca se pierde trabajo por un error**: el formulario conserva lo escrito y el diseño anterior sigue en pantalla.
6. **El canal depende de la gravedad**: junto al campo (validación), barra de estado (resultado, no bloquea) y diálogo modal (solo si hay que decidir algo o si ha fallado la acción).
7. **Corrección lingüística**: «Prueba con 9 u 11» (conjunción «u» delante de números que se leen empezando por «o»).

### 12.2 Catálogo de mensajes (extracto de `messages.js`)

| Tipo | Situación | Mensaje | Canal |
|---|---|---|---|
| ✓ Confirmación | Generar | «El diseño se ha generado correctamente. Total: 56 bloques.» | Barra de estado |
| ✓ Confirmación | Exportar diseño | «Se ha exportado el diseño: «Torre.ocg» está en tu carpeta de descargas. Para seguir editándolo, usa Archivo › Importar diseño.» | Barra de estado + insignia «Exportado en Torre.ocg» |
| ✓ Confirmación | Exportar | «Se ha exportado el diseño como PNG: «Torre.png» está en tu carpeta de descargas.» | Barra de estado + historial |
| ✓ Confirmación | Importar | «Se ha importado «Torre» desde «Torre.ocg».» | Barra de estado + insignia |
| ✕ Error de campo | Vacío | «Este campo es obligatorio.» | Debajo del campo |
| ✕ Error de campo | Fuera de rango | «Introduce una dimensión válida: un número entero de 1 bloque o más.» | Debajo del campo |
| ✕ Error de campo | Paridad del hueco | «Con un diámetro impar el hueco también debe ser impar para quedar centrado. Prueba con 9 u 11.» | Debajo del campo |
| ✕ Error de campo | Ángulos iguales | «El ángulo final debe ser distinto del inicial. Para un círculo completo usa 0 y 360.» | Debajo del campo |
| ✕ Resumen | Generar con errores | «Introduce una dimensión válida para generar la figura. (2 campos marcados)» | Sobre el botón (`role="alert"`) + barra de estado; el foco va al primer error |
| ⚠ Aviso | Grosor que llega al centro | «Con un grosor de 5 bloques el contorno llega al centro y la figura queda rellena.» | Sobre el botón + barra de estado (sí genera) |
| ⚠ Aviso | Regenerar con retoques | «… Se han sustituido 3 retoques manuales; usa Deshacer (Ctrl+Z) si quieres recuperarlos.» | Barra de estado |
| ✕ Error de importación | Archivo ajeno | «Ese archivo no es un diseño de Orange Circle Generator. Elige un archivo .ocg creado con «Exportar diseño».» | Diálogo + barra de estado; el diseño en pantalla no cambia |
| ⚠ Confirmación | Importar o crear con cambios | ««Torre» tiene cambios sin exportar. La aplicación no guarda los diseños: si no lo exportas, se perderán. ¿Quieres exportarlo antes de continuar?» — [Cancelar] [No exportar] [Exportar] | Diálogo (y aviso del navegador al cerrar la pestaña) |
| ✕ Error de importación | Archivo dañado | «El archivo está dañado: la cuadrícula de bloques no es válida. Prueba con otra copia del diseño o vuelve a exportarlo.» (también: parámetros fuera de rango, versión más nueva, archivo de más de 2 MB) | Diálogo + barra de estado |
| ⚠ Confirmación destructiva | Nombre repetido | «Ya existe un diseño llamado «Torre». Si continúas, se sustituirá por el diseño actual…» — [Cancelar] [Reemplazar] | Diálogo |
| ⚠ Confirmación destructiva | Vaciar historial | «¿Vaciar el historial de esta sesión? … Esta acción no se puede deshacer.» — [**Cancelar**] [Vaciar historial] | Diálogo (foco inicial en Cancelar) |
| ✕ Error de sistema | Exportar | «No se ha podido exportar el diseño. Comprueba que el navegador permite descargas y vuelve a intentarlo.» + detalles técnicos | Diálogo + barra de estado |
| ℹ Información | Acción sin selección | «Selecciona primero una celda: haz clic en el visor o usa las flechas del teclado.» | Barra de estado |

### 12.3 Feedback al exportar e importar

- **Exportar diseño:** mensaje con el nombre del archivo y cómo recuperarlo; la insignia pasa a «Exportado en Torre.ocg» con ✓; desaparece el «•» del título y se añade una entrada a la actividad y al historial de la sesión.
- **Exportar como PNG, TXT o CSV:** el navegador descarga el archivo y el mensaje da su **nombre y formato** e indica que está en la carpeta de descargas. Una página web no puede saber la ruta exacta; si el navegador pregunta dónde guardar, es su propio diálogo.
- **Importar:** confirmación con el nombre del diseño y del archivo; si el archivo no es válido, un diálogo explica por qué y el diseño en pantalla no se toca.
- **Imprimir:** se abre el diálogo del navegador y se recuerda que puede elegirse «Guardar como PDF» si no hay impresora.

---

## 13. Accesibilidad transversal

| Requisito del encargo | Implementación |
|---|---|
| Navegación previsible | La misma estructura siempre; diálogos con un único patrón; Esc siempre cancela; orden de tabulación igual al visual; enlace para saltar al visor. |
| Uso completo con teclado | Menús (Tab y Alt+Mayús+letra), barra de herramientas (Tab + flechas), formulario (Tab, flechas en números e Intro), visor (flechas, Espacio, + y −, 0, 1, C, X, Inicio, Fin, Esc, Mayús+F10), importar con el selector de archivos (Ctrl+O) y diálogos. **Verificado** en las pruebas de interfaz (apartado 14.2). |
| Foco visible | Apartado 11.4. |
| Etiquetas asociadas | `label for` en todos los campos, también en los diálogos; `fieldset`/`legend`; `aria-describedby` hacia la pista y el error; `aria-label` en los botones con solo icono. |
| Prevención de errores | Filtro de dígitos, pasos acotados, solo los campos que admite la figura, acciones desactivadas, aviso de cambios sin exportar (también al cerrar la pestaña), validación del archivo importado y deshacer. |
| Feedback claro | Barra de estado `role="status"` con icono, color y prefijo hablado; resumen del formulario `role="alert"`. |
| No depender solo del color | Apartados 5.2 (1.4.1) y 11.4. |
| Texto ampliable | Texto grande (+19 %), zoom del navegador respetado y diseño adaptable. |

**Limitación conocida:** el contenido del `canvas` no se puede recorrer con un lector de pantalla. Se compensa con la región viva del visor y con la zona de información (la celda seleccionada, su fila y su columna se leen como texto). La lectura fila a fila es una mejora propuesta (apartado 14.5).

---

## 14. Criterio 9 · Evaluación de usabilidad y accesibilidad

La evaluación tiene tres partes: **inspección** durante el desarrollo (14.1), **pruebas automáticas** ejecutadas (14.2) y **prueba con usuarios** (14.3 y 14.4), cuyos resultados están **pendientes**.

### 14.1 Revisión heurística y técnica durante el desarrollo

Inspección hecha por la propia autoría con las heurísticas y pautas de los apartados 5.1 y 5.2. **No sustituye a una prueba con usuarios.** Problemas detectados y su corrección:

| # | Problema detectado | Pauta | Corrección |
|---|---|---|---|
| R1 | El naranja de los bloques del tema claro, la impresión y el PNG daba 2,99:1 sobre blanco. | WCAG 1.4.11 | `#CF6B12` (3,64:1) más el relieve oscuro (7,03:1). |
| R2 | Con `<input type="number">`, el texto no válido deja el valor vacío y el error no se puede explicar. | Nielsen 9, WCAG 3.3.1 | Campo de texto numérico propio que conserva lo escrito. |
| R3 | Al leer el formulario con `FormData`, los campos desactivados (alto, grosor) se perdían y, tras deshacer, el formulario recuperaba valores por defecto. | Nielsen 3 | Se lee cada campo directamente; hoy esos campos se ocultan en vez de desactivarse y sus valores se conservan igualmente. |
| R4 | Los estilos `display: flex` de los mensajes anulaban el atributo `hidden` y quedaban cajas de error vacías a la vista. | Nielsen 8 | Regla global `[hidden] { display: none !important; }`. |
| R5 | El visor entraba en un **bucle de redimensionado**: el `canvas` estaba dentro del contenido desplazable, su tamaño hacía aparecer las barras, al aparecer encogían el visor y vuelta a empezar; la figura no llegaba a dibujarse. Lo detectaron las capturas y una medición en el navegador. | Nielsen 1 | El `canvas` se colocó fuera del contenido desplazable, bajo una capa transparente que se desplaza; se añadió una prueba que comprueba que su tamaño no oscila. |
| R6 | Un anillo con diámetro impar y hueco par no queda centrado. | Nielsen 5 | El validador lo impide y propone los dos valores válidos más cercanos. |
| R7 | Capturar Ctrl++, Ctrl+− y Ctrl+0 para el zoom del diseño anularía el zoom de la página. | WCAG 1.4.4 | El zoom del diseño usa + y − con el visor enfocado y Ctrl+rueda sobre el visor. |
| R8 | Alt+letra abre los menús del navegador en lugar de los de la aplicación. | Nielsen 4 | Alt+Mayús+letra, con la letra subrayada. |
| R9 | Pedir confirmación en cada regeneración entorpecía la tarea más frecuente. | Nielsen 3 y 7 | Deshacer y aviso con el número de retoques sustituidos. |
| R10 | Con la acción destructiva como opción por defecto, un Intro accidental vaciaría el historial. | Nielsen 5, WCAG 3.3.4 | En las acciones destructivas, el foco inicial está en «Cancelar». |
| R11 | Un archivo ajeno o dañado podría sustituir el diseño en pantalla al importarlo. | Nielsen 5 y 9 | Se valida todo antes de abrirlo; si falla, se explica qué ocurre y no se toca nada. |
| R12 | «Prueba con 9 o 11» es incorrecto en español. | Calidad del mensaje | Conjunción «u» delante de números que empiezan por «o». |
| R13 | Al quitar el límite de diámetro, un archivo `.ocg` con medidas que no coincidían con su cuadrícula se habría importado sin aviso. Lo detectaron las pruebas de interfaz. | Nielsen 5 y 9 | Al importar se comprueba que ancho y alto coinciden con la cuadrícula; si no, se explica y no se abre. |

### 14.2 Pruebas automáticas (ejecutadas)

| Prueba | Qué comprueba | Resultado |
|---|---|---|
| `tests/ui.html` (interfaz, 81 comprobaciones en el navegador) | Botón «Generar figura» visible sin desplazarse con el formulario más largo; Diseños sin límite de diámetro (300 y 400 válidos, números desbordados, círculo de 1000 visible entero, confirmación con 5000 y cancelar sin cambios, deshacer con presupuesto de memoria, reglas a cualquier zoom, medidas que no coinciden al importar); opciones visibles de cada figura (círculo, semicírculo, arco, óvalo, anillo) y al marcar o desmarcar «Rellenar»; geometría (círculo, macizo, semicírculo, óvalo, anillo, simetría, arco) y validación; desglose en stacks y shulkers (casos límite, singular, 1728 bloques, material fuera) y su actualización en la interfaz con una figura grande; error junto al campo, foco al error, conservación del diseño, filtro de dígitos y flechas; óvalo y anillo con su campo; teclado en el visor (flechas, Mayús, Espacio, simetría cuádruple, zoom, coordenadas); visor estable con zoom grande, desplazamiento y ajuste; Ctrl+Z y Ctrl+Y; exportar diseño con nombre vacío y válido; contenido del `.ocg`; título e insignia de cambios; aviso Exportar / No exportar / Cancelar; importar el archivo exportado (con sus retoques); importar un archivo ajeno, uno dañado y uno con parámetros fuera de rango; menús con flechas, Esc y Alt+Mayús+V; tema claro; historial de la sesión; foco en «Cancelar» al vaciarlo; exportar TXT; vista de impresión. | **81/81 correctas** en dos ejecuciones seguidas (Chrome, 27/11/2026) |

### 14.3 Protocolo de prueba con usuarios

El protocolo completo está en [`evaluacion/protocolo-evaluacion.md`](evaluacion/protocolo-evaluacion.md). En resumen:

- **Participantes:** 5, al menos 1 por perfil del apartado 3 y, si es posible, 1 que use solo el teclado, el tema claro o el texto grande.
- **Método:** observación con pensamiento en voz alta, sin ayuda y con cronómetro; al final, cuestionario SUS y 3 preguntas abiertas.
- **Tareas:**

| Id | Tarea | Éxito si… | Tiempo objetivo |
|---|---|---|---|
| E1 | Generar un círculo de 21 bloques | En el visor hay un círculo de 21 × 21 y la barra confirma la generación. | ≤ 60 s |
| E2 | Cambiar el grosor del contorno a 2 y volver a generar | El total cambia y el contorno es doble. | ≤ 45 s |
| E3 | Crear un óvalo de 31 × 15 | El lienzo indica 31 × 15. | ≤ 60 s |
| E4 | Activar las coordenadas y decir cuántos bloques hay en la fila 3 | Lo activa y responde con el valor de «En su fila». | ≤ 60 s |
| E5 | Exportar el diseño a PNG y decir dónde está el archivo | El archivo existe y la persona lo localiza. | ≤ 60 s |
| E6 | Exportar el diseño como «Prueba», crear uno nuevo y volver a importar «Prueba» | «Prueba» aparece con sus medidas. | ≤ 90 s |
| E7 | Dejar vacío el diámetro, generar y corregirlo | Lee el mensaje y lo corrige sin ayuda. | ≤ 45 s |
| E8 | Generar un círculo de 15 bloques solo con el teclado | Lo completa sin usar el ratón. | ≤ 90 s |

- **Métricas:** éxito (completada / con ayuda / no completada), tiempo, errores, dudas, gravedad (0–4) y SUS (objetivo ≥ 70).
- **Registro:** [`evaluacion/plantilla-registro.csv`](evaluacion/plantilla-registro.csv), una fila por persona y tarea.

### 14.4 Resultados con usuarios

> **Pendiente.** Todavía no se han hecho pruebas con usuarios, así que **no hay resultados**. Se completará esta tabla con los datos de la plantilla, sin redondear ni omitir los fallos.

| Tarea | Éxito (n/5) | Tiempo medio | Errores | Dudas observadas |
|---|---|---|---|---|
| E1 | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ |
| E2 | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ |
| E3 | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ |
| E4 | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ |
| E5 | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ |
| E6 | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ |
| E7 | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ |
| E8 | _pendiente_ | _pendiente_ | _pendiente_ | _pendiente_ |
| **SUS medio** | _pendiente_ | | | |

### 14.5 Mejoras propuestas

Proceden de la revisión del apartado 14.1 y de las limitaciones del apartado 15, no de pruebas con usuarios; las pruebas pueden confirmarlas, descartarlas o añadir otras.

| Prioridad | Mejora | Motivo |
|---|---|---|
| Alta | Recorrer el visor fila a fila con el lector de pantalla («Fila 3: 7 bloques, tramos 2 · 3 · 2») | El `canvas` no expone su contenido; daría acceso completo sin ver la pantalla. |
| Alta | Vista previa automática opcional («Actualizar al escribir», con un pequeño retardo) | Acelera T2; hay que comprobar en las pruebas si el botón «Generar» resulta lento. |
| Media | Orientación del semicírculo (arriba, abajo, izquierda o derecha) | Ahora siempre es la mitad superior. |
| Media | Impresión en varias hojas para diseños grandes | Ahora todo cabe en una hoja; por encima de unos 150 bloques las celdas quedan pequeñas. |
| Media | Opciones de exportación PNG (tamaño de bloque y tema) | Ahora el tamaño se calcula solo y las coordenadas siguen lo que se ve en pantalla. |
| Baja | Importar y exportar diseños completos como archivo | Para llevar diseños a otro equipo. |
| Baja | Importar también desde CSV o TXT | Para recuperar un plano aunque solo se conserve la exportación en texto. |

---

## 15. Estado de las funciones y limitaciones conocidas

| Función | Estado |
|---|---|
| Generar círculo, óvalo, semicírculo, arco y anillo | Implementada y probada |
| Dimensiones, grosor, relleno, contorno macizo y simetría de edición | Implementadas y probadas |
| Visor con zoom, desplazamiento, reglas, líneas cada 5, ejes y selección | Implementado y probado |
| Información del diseño y del bloque seleccionado | Implementada y probada |
| Diseños sin límite de diámetro | Implementado y probado (1000 y 2000 bloques en el navegador). El único tope es la memoria; el PNG llega hasta unos 8000 bloques de lado y la impresión dibuja diseños de cualquier tamaño a 1 px por bloque o avisa si no caben. |
| Total en stacks y shulkers (enteros, con material fuera de los shulkers) | Implementado y probado; también en el TXT y en la hoja de impresión |
| Retoque manual, deshacer y rehacer | Implementados y probados |
| Exportar e importar el diseño (`.ocg`, también arrastrando el archivo) | Implementados y probados (incluidos archivos no válidos) |
| Historial de actividad de la sesión | Implementado y probado. No se guarda: desaparece al cerrar o recargar la página. |
| Exportar PNG, TXT y CSV; copiar como texto | Implementados. TXT probado; PNG y CSV comparten el mismo mecanismo de descarga. «Copiar» necesita una conexión segura o `localhost`; si el navegador no lo permite, se avisa y se propone exportar a TXT. |
| Vista de impresión e imprimir | Implementadas. Imprime el diálogo del navegador (con «Guardar como PDF»); todo el diseño va en **una sola hoja**. |
| Tema claro y oscuro; texto grande | Implementados y probados |
| Ayuda: guía rápida, atajos y «Acerca de» | Implementada |
| Semicírculo con otra orientación | **No implementado.** La interfaz no lo ofrece. |
| Guardar en el servidor o en el navegador | **No existe por diseño**: el archivo exportado es la única copia. El navegador solo recuerda las preferencias de aspecto. |

---

## 16. Referencias

- Nielsen, J. (1994, rev. 2020). *10 Usability Heuristics for User Interface Design*. Nielsen Norman Group. <https://www.nngroup.com/articles/ten-usability-heuristics/>
- W3C (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. <https://www.w3.org/TR/WCAG22/>
- W3C. *WAI-ARIA Authoring Practices Guide* (patrones Menubar, Toolbar, Dialog y Grid). <https://www.w3.org/WAI/ARIA/apg/>
- W3C. *Accessible Rich Internet Applications (WAI-ARIA) 1.2*. <https://www.w3.org/TR/wai-aria-1.2/>
- ISO 9241-110:2020. *Ergonomía de la interacción persona-sistema. Parte 110: Principios de interacción.*
- ISO 9241-11:2018. *Ergonomía de la interacción persona-sistema. Parte 11: Usabilidad: definiciones y conceptos.*
- UNE-EN 301549. *Requisitos de accesibilidad para productos y servicios TIC.*
- Brooke, J. (1996). *SUS: A "quick and dirty" usability scale.* En *Usability Evaluation in Industry*.
- MDN Web Docs. *`<dialog>`*, *`:focus-visible`*, *`prefers-color-scheme`*, *`forced-colors`*. <https://developer.mozilla.org/es/>

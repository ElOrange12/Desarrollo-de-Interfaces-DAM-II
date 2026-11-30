# Orange Circle Generator

Aplicación web, hecha con **PHP, HTML, CSS y JavaScript** sin bibliotecas externas, para generar patrones de bloques (**círculos, óvalos, semicírculos, arcos y anillos**) que sirven de plano para construir en Minecraft. Cada celda de la cuadrícula es un bloque.

Es el proyecto de la **UD4 · Diseño de interfaces gráficas usables y accesibles**. La memoria que justifica los criterios de evaluación está en [`docs/memoria.md`](docs/memoria.md), y el resumen por criterios en [`resultado-aprendizaje.md`](resultado-aprendizaje.md).

## Qué permite hacer

- Generar círculos, óvalos, semicírculos, arcos (entre dos ángulos) y anillos (con un hueco de diámetro exacto).
- El formulario solo muestra las opciones que se pueden editar con la figura elegida, y el botón **«Generar figura» está siempre a la vista** al pie del panel, sin desplazarse.
- **Sin límite de diámetro**: desde 1 bloque hasta lo que admita la memoria del navegador. Por encima de 16 millones de celdas (unos 4000 × 4000) se pide confirmación, porque puede tardar; si se agota la memoria, se avisa y el diseño anterior sigue en pantalla.
- Configurar las dimensiones, el grosor del contorno, el relleno, el contorno macizo (sin uniones en diagonal) y la simetría de la edición manual.
- Ver el resultado en una cuadrícula con aspecto de bloque: zoom, desplazamiento, reglas de columnas y filas, líneas cada 5 bloques y ejes de simetría.
- Ver el total de bloques y su **equivalencia en stacks y shulkers** en números enteros (1 stack = 64 bloques; 1 shulker = 27 stacks): por ejemplo, «34 stacks y 32 bloques» o «1 shulker completo + 7 stacks y 32 bloques fuera».
- Seleccionar un bloque para consultar su posición, su distancia al centro, los bloques de su fila (con los tramos seguidos) y los de su columna.
- Colocar y quitar bloques a mano, con simetría opcional, y deshacer o rehacer cualquier cambio.
- **Exportar el diseño** a un archivo `.ocg` e **importarlo** después para seguir editándolo (desde el menú o arrastrando el archivo al visor).
- Exportar también a **PNG** (hasta unos 8000 bloques de lado, por el límite de imagen de los navegadores), **TXT** (plano en texto con números de fila) y **CSV** (matriz 0/1 separada por punto y coma), y abrir una **vista de impresión**.
- Consultar el historial de acciones de la sesión.
- Elegir tema oscuro o claro y texto normal o grande. Todo se puede usar con el teclado.

## La aplicación no guarda nada

Los diseños **no se guardan** en el servidor ni en el navegador. Para conservar uno hay que **exportarlo** (Archivo › Exportar diseño, Ctrl+S): se descarga un archivo `.ocg`, que es la única copia. Para recuperarlo, **impórtalo** (Archivo › Importar diseño, Ctrl+O) o arrástralo al visor.

- Antes de empezar otro diseño, importar uno o cerrar la pestaña, la aplicación avisa si hay **cambios sin exportar**.
- Al importar se comprueba el archivo (formato, versión, parámetros y cuadrícula). Si no es válido, se explica por qué y el diseño en pantalla no cambia.
- El historial de actividad es solo de la sesión: desaparece al cerrar o recargar la página.
- Lo único que recuerda el navegador (`localStorage`) son las **preferencias de aspecto**: tema, tamaño del texto y opciones de vista.

El formato `.ocg` es JSON legible: `format`, `version`, `name`, `params` (figura y medidas), `manualEdits` y `rows` (una cadena por fila, `#` = bloque y `.` = vacío).

## Requisitos

- **PHP 8.1** o superior, solo para servir la página.
- Un navegador actual (Firefox, Chrome, Edge o Safari).

## Iniciar la aplicación

Con el servidor integrado de PHP, desde esta carpeta:

```bash
php -S localhost:8000
```

Abre <http://localhost:8000>. Con Apache basta con servir la carpeta.

## Pruebas de interfaz

Con el servidor en marcha, abre <http://localhost:8000/tests/ui.html>. La página carga la aplicación en un marco, simula lo que haría una persona y muestra `PASS` o `FAIL` en cada una de sus **81 comprobaciones**, sin instalar nada:

- Geometría, validación y desglose en stacks y shulkers.
- Errores de formulario.
- Teclado y zoom del visor.
- Menús y diálogos.
- Exportar y volver a importar un diseño, e importar archivos no válidos.
- Historial, exportar TXT e impresión.

Las pruebas descargan `Prueba.ocg` y un TXT a tu carpeta de descargas.

## Estructura del proyecto

```
UD4-Diseño de Interfaces graficas/
├── index.php            Página: tres zonas, menús, barra de herramientas, barra de estado y diálogos
├── .htaccess            Apache: no servir archivos ocultos
├── assets/
│   ├── css/styles.css   Temas oscuro y claro (variables), estados, foco, impresión
│   └── js/
│       ├── geometry.js    Generación geométrica pura (sin DOM)
│       ├── validation.js  Validación del formulario y del nombre (sin DOM)
│       ├── design-file.js Formato .ocg: exportar e importar con validación
│       ├── materials.js   Equivalencia en stacks y shulkers (enteros, sin DOM)
│       ├── messages.js    Todos los textos de confirmación, aviso y error
│       ├── grid-view.js   Visor de bloques (canvas, zoom, reglas, teclado)
│       ├── menu.js        Barra de menús y menú contextual accesibles (WAI-ARIA)
│       ├── dialogs.js     Confirmaciones, errores y petición de nombre
│       ├── exporters.js   PNG, TXT, CSV y hoja de impresión
│       ├── undo.js        Deshacer y rehacer
│       └── app.js         Coordinación de la página
├── tests/ui.html        Pruebas de interfaz en el navegador
└── docs/
    ├── memoria.md       Memoria: diseño, criterios, referencias y evaluación
    └── evaluacion/      Protocolo de prueba con usuarios y plantilla de registro
```

## Estado de la verificación

- [x] `tests/ui.html`: 81 de 81 comprobaciones correctas, en dos ejecuciones seguidas (Chrome, 27/11/2026).
- [ ] Pruebas con usuarios: **pendientes**. Los resultados se anotarán en `docs/evaluacion/plantilla-registro.csv` y en el apartado 14.4 de la memoria.

## Créditos

- Iconos dibujados para este proyecto (SVG de trazo).
- Minecraft es una marca de Mojang Studios. Este proyecto no está afiliado a Mojang ni a Microsoft.

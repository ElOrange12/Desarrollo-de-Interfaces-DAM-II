# orange-duck-components

Componentes web reutilizables de **Orange Duck Factory**: diseñar, fabricar y coleccionar patitos de goma, y aprender código Morse mientras se montan.

- **Tecnología**: Custom Elements + Shadow DOM estándar, módulos ES. **Sin dependencias en tiempo de ejecución** (funcionan con cualquier framework o sin ninguno).
- **Encapsulación**: el estado se guarda en campos privados (`#campo`) y los controles internos viven en el Shadow DOM. Desde fuera solo se usan **atributos, propiedades, métodos y eventos** documentados aquí. El Shadow DOM es `open` para poder probarlo, pero **su contenido no forma parte de la API**.
- **Lógica separada**: el catálogo, la validación, el dibujo SVG y el motor de fabricación están en `src/core/`, sin DOM, y pueden usarse en Node.

| Etiqueta | Clase | Responsabilidad |
|---|---|---|
| `<duck-preview>` | `DuckPreview` | Dibuja un patito a partir de su diseño |
| `<duck-color-selector>` | `ColorSelector` | Elige un color (cuerpo, pico o cualquier paleta) |
| `<duck-accessory-selector>` | `AccessorySelector` | Elige un accesorio |
| `<duck-expression-selector>` | `ExpressionSelector` | Elige una expresión |
| `<duck-production-machine>` | `ProductionMachine` | Controla y representa la fabricación |
| `<duck-production-progress>` | `ProductionProgress` | Muestra el avance y el estado de la producción |
| `<duck-collection>` | `DuckCollection` | Muestra y gestiona los patitos fabricados |
| `<duck-conveyor>` | `ConveyorBelt` | Cinta transportadora con las estaciones de la fábrica y el patito viajando sobre ella |
| `<duck-assembly-line>` | `AssemblyLine` | Cadena de montaje: una máquina añade al patito una pieza por fase, de la masa al patito terminado |
| `<morse-keypad>` | `MorseKeypad` | Ejercicio de Morse: letra o palabra objetivo, botones punto/raya y respuesta inmediata |

---

## Instalación y uso

### Opción A: paquete npm (equivalente al JAR)

```bash
# en esta carpeta
npm run package                       # → ../dist/orange-duck-components-1.0.0.tgz
# en el otro proyecto
npm install /ruta/a/orange-duck-components-1.0.0.tgz
```

```js
import 'orange-duck-components';                        // registra todas las etiquetas
import { BODY_COLORS, validateName } from 'orange-duck-components';
import { ProductionEngine } from 'orange-duck-components/core'; // solo lógica, sin DOM (Node, pruebas…)
```

### Opción B: un solo archivo, sin herramientas

Copia `dist/orange-duck-components.min.js` (se genera con `npm run build`) y cárgalo como módulo:

```html
<script type="module" src="orange-duck-components.min.js"></script>
<duck-preview body-color="#7dc9bd" accessory="crown" expression="wink" interactive></duck-preview>
```

### Registro

Importar el paquete llama a `defineComponents()`, que registra las etiquetas por defecto si están libres. También puedes registrar una clase con otro nombre: `DuckPreview.define('mi-patito')`. Los componentes compuestos (`<duck-production-machine>` y `<duck-collection>`) usan internamente `<duck-preview>` y `<duck-production-progress>` con sus etiquetas por defecto.

### Tema

Todos los componentes leen estas variables CSS (con valores por defecto):

`--odf-ink`, `--odf-muted`, `--odf-accent`, `--odf-accent-strong`, `--odf-surface`, `--odf-soft`, `--odf-line`, `--odf-success`, `--odf-danger`, `--odf-focus`, `--odf-radius`, `--odf-font`, `--odf-font-display`.

Además: `--duck-preview-size` (ancho de `<duck-preview>`), `--odf-swatch-size` (muestras de color), `--odf-option-gap` (separación de opciones) y `--odf-card-min` (ancho mínimo de las tarjetas). Para retoques finos se exponen `::part()`: `group`, `option`, `option-selected`, `caption`, `frame`, `art`, `bubble`, `machine`, `title`, `message`, `lamp`, `stations`, `progress`, `actions`, `wrap`, `track`, `bar`, `percent`, `status`, `grid`, `card` y `empty`.

### Convenciones comunes

- **Propiedad inválida → excepción** (`TypeError` para tipo incorrecto, `RangeError` para valor fuera de catálogo o de rango), y el componente no cambia.
- **Atributo inválido → se ignora** y se restaura el último valor válido (el HTML nunca rompe la página).
- **Asignar por código no lanza eventos de cambio** (igual que un `<input>` nativo). Los eventos indican **acciones del usuario** o hitos del proceso.
- Todos los eventos son `CustomEvent` con `bubbles: true` y `composed: true`; los datos van en `event.detail`.

---

## `<duck-preview>` · `DuckPreview`

Dibuja el patito. Por defecto es una imagen (`role="img"`) con una descripción accesible generada automáticamente.

| Atributo | Propiedad | Tipo / valores | Por defecto |
|---|---|---|---|
| `body-color` | `bodyColor` | `#rrggbb` | `#ffb52e` |
| `beak-color` | `beakColor` | `#rrggbb` (pico y patas) | `#f17e36` |
| `accessory` | `accessory` | `none` · `glasses` · `hat` · `bow` · `float` · `crown` · `cap` · `flower` · `scarf` | `none` |
| `expression` | `expression` | `happy` · `surprised` · `sleepy` · `wink` · `grumpy` | `happy` |
| `name` | `name` | texto (solo para la descripción accesible) | `''` |
| `size` | `size` | `xs` (64 px) · `sm` (130 px) · `md` (210 px) · `lg` (270 px) | `md` |
| `interactive` | `interactive` | booleano: responde a clic, Intro o Espacio | `false` |
| `stage` | `stage` | fase de fabricación de 0 (masa) a 5 (terminado), ver `DUCK_STAGES`. Al avanzar, la pieza nueva aparece con una animación. Fuera de rango → `RangeError` | `5` |
| — | `design` | objeto con los campos anteriores; **asignación atómica** (si un campo es inválido, no se aplica ninguno). Al leerlo devuelve una copia congelada | — |
| — | `description` *(solo lectura)* | texto accesible | — |

| Método | Devuelve | Descripción |
|---|---|---|
| `bounce()` | `Promise<void>` | Salto corto (por ejemplo, al cambiar un rasgo) |
| `celebrate()` | `Promise<void>` | Animación de celebración |
| `quack()` | `void` | Muestra «¡Cuac!» y lanza `duck-quack` |

| Evento | Cuándo | `detail` |
|---|---|---|
| `duck-quack` | Al hacer clic, Intro o Espacio (si es `interactive`) o al llamar a `quack()` | `{ design }` |

Las animaciones respetan `prefers-reduced-motion` y se resuelven al momento si no hay animaciones disponibles.

```js
const duck = document.querySelector('duck-preview');
duck.design = { bodyColor: '#8e91d7', accessory: 'bow', expression: 'sleepy' };
duck.addEventListener('duck-quack', () => console.log('¡Cuac!'));
```

---

## Selectores: `<duck-color-selector>`, `<duck-accessory-selector>`, `<duck-expression-selector>`

Los tres comparten la misma API (heredan de una base común) y siguen el patrón ARIA **radiogroup**: un único punto de tabulación, flechas ←→↑↓ para moverse (con vuelta al principio), **Inicio/Fin**, y clic, Espacio o Intro para seleccionar.

| Atributo | Propiedad | Descripción | Por defecto |
|---|---|---|---|
| `value` | `value` | Valor seleccionado. Si no existe en `options` → `RangeError` | primera opción |
| `label` | `label` | Nombre accesible del grupo | `Color` · `Accesorio` · `Expresión` |
| `disabled` | `disabled` | Bloquea clic y teclado | `false` |
| — | `options` | Lista `{ value, label, icon? }`. Se asigna por propiedad. Devuelve una copia. Si la lista está vacía, tiene valores repetidos o una opción mal formada → `TypeError` (y no cambia nada). Si el valor actual desaparece, se selecciona la primera opción | catálogo de la fábrica |
| — | `selectedOption` *(solo lectura)* | Copia de la opción elegida | — |

| Método | Descripción |
|---|---|
| `focus()` | Enfoca la opción seleccionada |

| Componente | Evento | `detail` |
|---|---|---|
| `<duck-color-selector>` | `color-change` | `{ value, previousValue, option }` |
| `<duck-accessory-selector>` | `accessory-change` | igual |
| `<duck-expression-selector>` | `expression-change` | igual |

Particularidades: `ColorSelector` exige `value` con formato `#rrggbb`, compara sin distinguir mayúsculas y muestra el nombre del color elegido debajo (no depende solo del color). Los selectores de fichas aceptan `icon` opcional y escapan todos los textos.

```js
import { BEAK_COLORS } from 'orange-duck-components';
const beak = document.querySelector('#beak');
beak.options = BEAK_COLORS;                 // reutilizamos el mismo componente para el pico
beak.addEventListener('color-change', (e) => preview.beakColor = e.detail.value);
```

---

## `<duck-production-progress>` · `ProductionProgress`

Barra de progreso **puramente presentacional**: no lanza eventos, solo reacciona a sus atributos y propiedades. Expone `role="progressbar"` con `aria-valuenow` y `aria-valuetext`.

| Atributo | Propiedad | Descripción | Por defecto |
|---|---|---|---|
| `value` | `value` | 0–100. Se recorta al rango y se redondea. Si no es un número finito → `TypeError` | `0` |
| `status` | `status` | `idle` · `running` · `finalizing` · `completed` · `failed` · `cancelled` (cambia color y texto) | `idle` |
| `label` | `label` | Nombre accesible | `Progreso de fabricación` |
| — | `statusText` *(solo lectura)* | «Fabricando…», «¡Completado!»… | — |

| Método | Descripción |
|---|---|
| `reset()` | Vuelve a 0 % y `idle` |

---

## `<duck-production-machine>` · `ProductionMachine`

Cadena de montaje con estaciones (Moldeado → Pintura → Estilo → Control), cinta animada con el patito, `<duck-production-progress>` y botones propios. La lógica vive en `ProductionEngine` (ver *Núcleo*).

**Estados**: `idle → running → finalizing → completed | failed`, y `running → cancelled`. La **tarea final** (por ejemplo, guardar en el servidor) solo se ejecuta al llegar al 100 %, así que **cancelar nunca deja un patito guardado a medias**. Durante `finalizing` ya no se puede cancelar.

| Atributo | Propiedad | Descripción | Por defecto |
|---|---|---|---|
| `duration` | `duration` | ms que tarda la cinta (0–60000). Fuera de rango → `RangeError` | `3000` |
| — | `state`, `progress`, `stage`, `stages`, `design`, `busy`, `error` *(solo lectura)* | Estado actual | — |

| Método | Devuelve | Descripción |
|---|---|---|
| `start(design, task?)` | `Promise<resultado>` | Fabrica. `task(design)` puede ser asíncrona; su resultado llega en la promesa y en `production-complete`. Se rechaza con `ProductionError` de código `INVALID_DESIGN`, `BUSY`, `CANCELLED`, `TASK_FAILED` o `TIMEOUT` (10 s) |
| `cancel()` | `boolean` | Detiene la cinta (solo en `running`) |
| `retry()` | `Promise` | Repite la última fabricación fallida o cancelada (`NOTHING_TO_RETRY` si no hay ninguna) |
| `reset()` | `boolean` | Vuelve a `idle` (no hace nada mientras está ocupada) |
| `focus()` | `void` | Enfoca el primer botón visible (Detener, Reintentar o Vaciar) o, si no hay ninguno, la máquina |

Botones internos, que llaman a esos mismos métodos: **Detener cinta** (solo en `running`), **Reintentar** (en `failed` y `cancelled`) y **Vaciar cinta** (en `failed`, `cancelled` y `completed`). Cuando un botón desaparece, el foco pasa al siguiente botón visible o, si no queda ninguno, a la propia máquina. Los cambios de estación y los resultados se anuncian en una región `aria-live`.

| Evento | Cuándo | `detail` |
|---|---|---|
| `production-start` | Arranca (o se reintenta) | `{ design }` |
| `production-stage` | Entra en una estación (se emiten todas, aunque el progreso avance a saltos) | `{ index, stage }` |
| `production-progress` | Avanza el progreso | `{ progress, stage }` |
| `production-statechange` | Cambia el estado | `{ state, previousState }` |
| `production-complete` | Termina con éxito | `{ design, result }` |
| `production-error` | Falla la tarea o se agota el tiempo | `{ design, error, message }` |
| `production-cancel` | Se detiene | `{ design, progress }` |

```js
machine.addEventListener('production-complete', (e) => collection.add(e.detail.result.duck));
machine.start(design, (d) => fetch('api.php', { method: 'POST', body: JSON.stringify(d), headers: { 'Content-Type': 'application/json' } }).then((r) => r.json()))
  .catch(() => {}); // el resultado ya llega por eventos
```

---

## `<duck-collection>` · `DuckCollection`

Estanque con tarjetas (dibujo, rareza, nombre, rasgos y fecha) y estado vacío personalizable.

| Atributo | Propiedad | Descripción | Por defecto |
|---|---|---|---|
| `max` | `max` | Capacidad (entero de 1 a 1000) | `60` |
| `selectable` | `selectable` | Muestra el botón **Reutilizar** en cada tarjeta | `false` |
| `label` | — | Nombre accesible de la lista | `Colección de patitos` |
| — | `ducks` | Lista de patitos `{ id, name, bodyColor, beakColor, accessory, expression, createdAt }`. Si no es una lista → `TypeError`. Descarta entradas inválidas o con id repetido y acepta el formato antiguo con `color`. Al leerla devuelve una copia | `[]` |
| — | `count`, `isFull` *(solo lectura)* | | — |

| Método | Devuelve | Descripción |
|---|---|---|
| `add(duck)` | patito normalizado | Lo añade el primero y lo resalta. Lanza `TypeError` si es inválido, `Error` si el id está repetido y `RangeError` si está lleno |
| `remove(id)` | `boolean` | Lo quita (el foco pasa a la tarjeta vecina) |
| `clear()` | `void` | Vacía el estanque |
| `has(id)` / `get(id)` | `boolean` / patito o `null` | |
| `setPending(id, pending)` | `boolean` | Marca la tarjeta como ocupada (`aria-busy`, botones desactivados) |

| Evento | Cuándo | `detail` |
|---|---|---|
| `duck-remove-request` | El usuario confirma **Sí, sacar** (tras **✕ Sacar**). **Cancelable**: si nadie llama a `preventDefault()`, el componente quita el patito él mismo; si se llama, la aplicación decide (por ejemplo, tras borrarlo en el servidor) | `{ id, duck }` |
| `duck-select` | Pulsa **Reutilizar** (requiere `selectable`) | `{ duck }` |
| `collection-change` | Tras `add`, `remove`, `clear` o asignar `ducks` | `{ action, duck, count, isFull }` |

**Slot** `empty`: contenido propio para el estado vacío. **Teclado**: **Escape** cierra la confirmación.

```html
<duck-collection selectable max="30">
  <p slot="empty">Aún no hay patitos. ¡Fabrica uno!</p>
</duck-collection>
```

---

## `<duck-conveyor>` · `ConveyorBelt`

Cinta transportadora que recorre la fábrica. Cada estación es una máquina con un icono y un estado visual:

- **actual**: iluminada, con flecha ▼ y `aria-current="step"`;
- **completada**: verde, con ✓;
- **visitada**: se puede volver a ella;
- **bloqueada**: gris, con 🔒.

El patito (un `<duck-preview>`) viaja por la cinta hasta la estación actual con una animación de paseo. El componente es **presentacional**: qué estación toca lo decide quien lo usa (por ejemplo, con `FactoryFlow`).

| Atributo | Propiedad | Descripción | Por defecto |
|---|---|---|---|
| `current` | `current` | Índice de la estación actual (entero de 0 a n-1; fuera de rango → `RangeError`). Al cambiarlo, el patito viaja | `0` |
| `reached` | `reached` | Estación más lejana alcanzada: hasta ella se puede pulsar. Nunca es menor que `current` | `0` |
| `locked` | `locked` | Desactiva la selección de estaciones | `false` |
| `status` | `status` | `idle` · `working` (la máquina tiembla y la cinta corre) · `done` (brillo de éxito) | `idle` |
| `label` | — | Nombre accesible de la lista de estaciones | `Estaciones de la fábrica` |
| — | `stations` | Lista `{ id, label, icon? }` (al menos 2; si no → `TypeError`). Devuelve una copia | `FACTORY_STATIONS` |
| — | `design` | Diseño del patito que viaja (ver `DuckPreview.design`) | clásico |
| — | `moving` *(solo lectura)* | `true` mientras el patito se desplaza | — |

| Método | Devuelve | Descripción |
|---|---|---|
| `celebrate()` | `Promise<void>` | Destellos y salto del patito sobre la cinta |

| Evento | Cuándo | `detail` |
|---|---|---|
| `station-select` | El usuario pulsa una estación alcanzada (ni la actual ni las bloqueadas) | `{ index, station }` |
| `station-arrive` | El patito termina de llegar a la estación actual | `{ index, station }` |

La llegada a cada estación se anuncia en una región `aria-live`. En pantallas estrechas solo se muestra el nombre de la estación actual.

```js
const belt = document.querySelector('duck-conveyor');
belt.addEventListener('station-select', (e) => { belt.current = e.detail.index; });
belt.current = 2;          // el patito viaja hasta «Expresión»
belt.status = 'working';
```

---

## `<duck-assembly-line>` · `AssemblyLine`

Escena de fábrica de juguetes: banderines, una máquina con pantalla («Siguiente: Patas») y una cinta con el patito. Debajo, las seis fases (`DUCK_STAGES`) marcadas como hechas, siguiente o pendientes. Es **presentacional**: quien lo usa decide cuándo se añade cada pieza.

| Atributo | Propiedad | Descripción | Por defecto |
|---|---|---|---|
| `stage` | `stage` | Fase actual (0 masa · 1 forma · 2 patas · 3 alas · 4 pico · 5 ojos y detalles). Asignarla no anima la máquina | `0` |
| `status` *(reflejado)* | `status` *(solo lectura)* | `idle` · `working` (la máquina trabaja) · `done` (patito terminado, con brillo) | `idle` |
| `fill` | — | Pantalla completa: la línea ocupa toda la altura de su contenedor, el panel de la máquina crece para alojar el contenido de `slot="panel"` y el patito usa el espacio restante (con *container queries*). Las fases se ven sobre el suelo de la escena | sin `fill` |
| — | `design` | Diseño del patito (ver `DuckPreview.design`) | clásico |
| — | `busy`, `complete`, `stages` *(solo lectura)* | Animación en curso · patito terminado · copia de `DUCK_STAGES` | — |

| Método | Devuelve | Descripción |
|---|---|---|
| `advance()` | `Promise<number>` | La máquina baja, añade la siguiente pieza (con destellos y etiqueta «¡Patas!») y sube. Devuelve la nueva fase |
| `nextDuck(design)` | `Promise<void>` | El patito actual sale por la derecha y llega una masa nueva con `design` |
| `jam()` | `void` | Atasco: la máquina tiembla con la luz roja (por ejemplo, tras un fallo) |
| `celebrate()` | `Promise<void>` | Destellos y salto del patito |

| Evento | Cuándo | `detail` |
|---|---|---|
| `stage-change` | Cambia la fase | `{ stage, info }` (`info` = `{ id, label, icon, part }`) |
| `duck-arrive` | Una masa nueva termina de llegar | `{ design }` |

**Hueco `panel`**: lo que se ponga con `slot="panel"` aparece dentro del panel de control de la máquina, bajo su pantalla («Siguiente: …» / «¡Terminado!»). Pensado para el modo `fill`, por ejemplo con un `<morse-keypad compact>`. Partes CSS: `scene`, `machine`, `panel`, `belt`, `rider`, `steps`, `step`.

Los tiempos los marcan temporizadores (las animaciones son decorativas), así que las promesas siempre se resuelven, también con `prefers-reduced-motion` (al momento). Cada pieza se anuncia en una región `aria-live`. Variable CSS: `--assembly-duck-size` (por defecto 230 px; 160 px en móvil).

```js
const line = document.querySelector('duck-assembly-line');
await line.nextDuck({ bodyColor: '#43c1c9', beakColor: '#f7c948', accessory: 'cap', expression: 'wink' });
await line.advance(); // de masa a forma
```

---

## `<morse-keypad>` · `MorseKeypad`

Muestra la letra o palabra objetivo en fichas y recibe puntos y rayas con dos botones grandes, el teclado (<kbd>.</kbd> punto, <kbd>-</kbd> raya, <kbd>Retroceso</kbd> borra) o por código. La respuesta es **inmediata**: cada símbolo se comprueba al momento; si no encaja, la ficha tiembla en rojo y la letra vuelve a empezar. Al completar una letra pasa sola a la siguiente (no hay que separar letras).

| Atributo | Propiedad | Descripción | Por defecto |
|---|---|---|---|
| `target` | `target` | Letra o palabra. Se normaliza (mayúsculas, sin tildes, conserva la Ñ, sin espacios) y reinicia el ejercicio. Caracteres sin código → `RangeError` | `''` |
| `hint` | `hint` | `always` (se ve el código de cada letra) · `on-demand` (el código está oculto y se muestra solo al pulsar «💡 Pista», que sigue disponible después de cada fallo; nunca se revela automáticamente) | `on-demand` |
| `disabled` | `disabled` | Bloquea la entrada | `false` |
| `global-keys` | `globalKeys` | Escucha el teclado en toda la página (salvo campos de texto y diálogos) | `false` |
| `sound` | `sound` | Pitido de telégrafo con Web Audio: corto (punto), largo (raya) y grave (fallo) | `false` |
| `compact` | — | Versión reducida para paneles pequeños. Si el componente mide 560 px o más, las fichas van a la izquierda y los botones a la derecha | sin `compact` |
| — | `index`, `typed`, `expected`, `errors`, `hintsUsed`, `complete` *(solo lectura)* | Estado del ejercicio | — |

| Método | Devuelve | Descripción |
|---|---|---|
| `input('.' \| '-')` | `'partial'` · `'letter'` · `'complete'` · `'wrong'` · `'ignored'` | Procesa un símbolo. Otro símbolo → `RangeError` |
| `dot()` / `dash()` / `backspace()` | `void` | Atajos |
| `revealHint()` | `void` | Muestra el código de la letra actual (cuenta como pista) |
| `reset()` | `void` | Vuelve a empezar el ejercicio |
| `focus()` | `void` | Enfoca el botón de punto |

| Evento | Cuándo | `detail` |
|---|---|---|
| `morse-symbol` | Símbolo correcto | `{ symbol, char, index, typed }` |
| `morse-error` | Símbolo que no encaja | `{ char, index, typed, expected }` |
| `morse-letter` | Letra completada | `{ char, index, code }` |
| `morse-complete` | Ejercicio completado | `{ target, errors, hintsUsed }` |
| `morse-hint` | Se pide una pista | `{ char, index, code }` |

```js
const pad = document.querySelector('morse-keypad');
pad.hint = 'always';
pad.target = 'sos';
pad.addEventListener('morse-complete', (e) => console.log('¡Bien!', e.detail.errors, 'fallos'));
```

---

## Núcleo (`orange-duck-components/core`)

| Exportación | Descripción |
|---|---|
| `BODY_COLORS`, `BEAK_COLORS`, `ACCESSORIES`, `EXPRESSIONS` | Catálogos congelados `{ value, label, icon? }` |
| `DEFAULT_DESIGN`, `NAME_MIN_LENGTH` (1), `NAME_MAX_LENGTH` (24) | Valores iniciales y límites |
| `validateName(text)` | `{ valid, value, length, error }`. Recorta, colapsa espacios, cuenta emojis como un carácter y rechaza `<` y `>` |
| `validateDesign(obj)` | `{ valid, errors, design }`, con un error por campo |
| `normalizeDesign(obj)` / `normalizeDuck(obj)` | Rellenan valores por defecto sin lanzar errores; `normalizeDuck` devuelve `null` si falta id o nombre |
| `describeDuck`, `accessibleDescription`, `rarityOf` | Textos y rareza (de Común a Legendario) |
| `renderDuckSvg(design, { stage })` | SVG como texto. Los valores inválidos se dibujan con los valores por defecto. `stage` (0-5) dibuja solo las piezas de esa fase; cada pieza va en un `<g data-part>` |
| `DUCK_STAGES`, `FINAL_STAGE`, `normalizeStage` | Fases de fabricación: masa, forma, patas, alas, pico, ojos y detalles |
| `MORSE_CODE`, `toMorse`, `fromMorse`, `codeOf`, `checkSequence`, `normalizeTarget`, `normalizeSymbols`, `prettyMorse` | Código Morse internacional (con Ñ). `checkSequence(esperado, escrito)` → `complete` · `partial` · `wrong` |
| `lessonFor(level)`, `lettersOf(lesson)`, `ITEMS_PER_LESSON`, `BASE_LESSON_COUNT`, `WORD_POOL`, `ALPHABET`, `LESSON_SECTIONS`, `firstLevelOf(section)` | Plan de aprendizaje por secciones: 6 niveles con el abecedario completo en orden (A–Z con Ñ), 10 de letras mezcladas con dificultad creciente, 8 de palabras y práctica libre. Cada nivel tiene 5 respuestas, una por pieza. Desde el nivel 25 se alternan letras y palabras generadas de forma determinista |
| `lookForLevel(level)` | Pato propio de cada nivel: siempre el mismo para ese nivel y generado con `generateDuckLook` teniendo en cuenta los 8 niveles anteriores, así que no se repite en niveles cercanos |
| `generateDuckLook({ random, recent })`, `allLooks`, `isCoherentLook`, `lookSimilarity`, `PALETTE_PAIRS`, `ACCESSORY_CLASHES` | Variedad: aspectos aleatorios con colores que combinan, siempre con un complemento, y sin repetir color ni accesorio de los 3 anteriores, expresión del anterior ni parecerse (3+ rasgos) a los 8 últimos |
| `createRandom(seed)`, `pick`, `shuffle` | Azar con semilla (para pruebas y niveles deterministas) |
| `shadeColor`, `relativeLuminance`, `readableTextColor` | Utilidades de color |
| `ProductionEngine`, `ProductionState`, `ProductionError`, `PRODUCTION_STAGES` | Máquina de estados de la fabricación. Su temporizador se puede inyectar (`{ timer }`) para probarla sin esperas |
| `FactoryFlow`, `FACTORY_STATIONS` | Recorrido por las estaciones de diseño (ver abajo) |
| `xpForDuck(design)`, `progressionOf(ducks)`, `XP_PER_LEVEL`, `LEVEL_TITLES` | Progresión de juego. Cada patito da 10 XP más 10 por nivel de rareza; se sube de nivel cada 50 XP |

### `FactoryFlow`

Decide en qué estación está el patito y qué hace falta para avanzar. No depende del DOM. Las estaciones pueden exigir un requisito para salir: `requires: 'name'` (nombre válido) o `requires: 'built'` (patito fabricado).

| Miembro | Descripción |
|---|---|
| `index`, `station`, `reached`, `design`, `built`, `locked`, `editable`, `isFirst`, `isLast` | Estado (solo lectura) |
| `update(changes)` | Cambia rasgos del diseño. Devuelve `false` si no se puede editar (bloqueado o ya fabricado). Lanza `RangeError` o `TypeError` si un valor es inválido |
| `next()` | Avanza si se cumple el requisito: `{ ok, error }` |
| `back()` / `goTo(i)` | Retrocede, o salta a una estación ya alcanzada, comprobando los requisitos intermedios |
| `lock()` / `unlock()` | Bloquea la navegación y la edición mientras se fabrica |
| `markBuilt()` | Marca el patito como fabricado y avanza a la salida |
| `restart({ design?, keepDesign? })` | Empieza un patito nuevo en la primera estación |
| Eventos | `change` `{ design }`, `stationchange` `{ index, previousIndex, station }`, `blocked` `{ index, station, error }` |

---

## Desarrollo

```bash
npm install      # herramientas de desarrollo: jsdom (pruebas) y esbuild (bundle)
npm test         # pruebas unitarias con node:test + jsdom
npm run build    # dist/orange-duck-components.min.js (+ .map)
npm run package  # ../dist/orange-duck-components-1.0.0.tgz (ejecuta build antes)
```

Abre `demo/index.html` desde un servidor (por ejemplo, `php -S localhost:8000 router.php` en la raíz del proyecto y luego `/components/demo/`) para probar cada componente por separado y ver sus eventos en directo.

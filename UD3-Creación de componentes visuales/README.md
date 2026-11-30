# Orange Duck Factory · Escuela Morse

Aprende **código Morse fabricando patitos de goma**. La fábrica ocupa toda la pantalla: arriba, el panel de control de la máquina con el ejercicio de Morse; abajo, la cinta transportadora con una masa de material sin forma. Cada respuesta correcta hace que la máquina le añada una pieza:

1. 🫧 **Masa** sin forma (al empezar el nivel).
2. 🔨 **Forma** básica de pato.
3. 🦶 **Patas**.
4. 🪶 **Alas**.
5. 🔶 **Pico**.
6. 👀 **Ojos y detalles** (expresión y complemento): el patito está terminado.

### Cómo se juega

- Cada nivel es un ejercicio de **5 respuestas**, una por pieza. Los niveles se organizan en cuatro secciones de dificultad creciente: **El abecedario** (niveles 1 a 6: las 27 letras de la A a la Z, con la Ñ, en orden y cinco por nivel), **Letras mezcladas** (niveles 7 a 16: letras desordenadas, de códigos cortos a largos, letras que se confunden y repaso de todo el abecedario; cada nivel prioriza letras poco vistas y comparte como mucho dos con el anterior), **Palabras** (niveles 17 a 24, cada vez más largas) y **Práctica libre** (desde el nivel 25, se alternan letras y palabras al azar).
- Se escribe con los botones **• Punto** y **— Raya**, o con el teclado (<kbd>.</kbd>, <kbd>-</kbd> y <kbd>Retroceso</kbd>). Cada símbolo se comprueba al momento: si no encaja, la ficha tiembla en rojo, la máquina se atasca y la letra vuelve a empezar. En las palabras se pasa sola a la letra siguiente.
- En los primeros niveles se ve el código de cada letra; después está oculto y se puede pedir con **Pista** en cualquier momento, también después de fallar. La respuesta **nunca se revela sola** por acumular fallos: la idea es descubrirla con las pistas y la chuleta. La **chuleta** plegable muestra solo las letras del nivel y se cierra sola a los 5 segundos (una barra naranja marca el tiempo; al reabrirla, empieza de nuevo).
- El ejercicio (letra o palabra, botones • y —, pista y 📖 chuleta) está en el **panel de la máquina**, así que el patito y sus fases se ven siempre mientras se escribe. La chuleta se despliega bajo el panel sin tapar los botones.
- Al terminar, el panel muestra el nombre del pato, las estrellas (según fallos y pistas) y los botones para seguir, repetir o ir a los niveles.
- **Niveles** abre el selector: muestra **todos los niveles desde el principio**, agrupados por secciones numeradas con su avance. Cada tarjeta enseña **su propio pato** (terminado y con estrellas si ya se completó, solo la forma si no), el título y las letras o palabras del nivel. Todos se pueden jugar; el siguiente recomendado queda resaltado.
- **Cada nivel tiene un pato diferente** (`lookForLevel`): siempre el mismo para ese nivel, con colores que combinan, sin repetir el color ni el complemento de los tres niveles anteriores ni parecerse a los ocho últimos.
- Los patos terminados **no** se guardan en ninguna colección. El progreso (nivel en curso y mejores estrellas de cada nivel) se guarda en el navegador. 🔊 activa o silencia el pitido del telégrafo.

El proyecto se divide en dos partes:

1. **`components/`**: el paquete reutilizable **`orange-duck-components`** (Web Components estándar, sin dependencias en tiempo de ejecución). Su API completa está en [`components/README.md`](components/README.md).
2. **Aplicación de muestra** (`index.php`, `assets/`, `api.php`, `lib/`): una web PHP que usa esos componentes **solo a través de su API pública**. El progreso se guarda en el navegador; el backend de la colección (`api.php`, `lib/`) sigue en el proyecto pero la app ya no lo usa.

```
UD3-/
├── index.php            Aplicación de muestra (fábrica a pantalla completa + selector de niveles)
├── api.php              API JSON de la colección (ya no la usa la app)
├── router.php           Enrutador para `php -S` (oculta data/, lib/, tests/, node_modules/)
├── assets/app.js        Lógica de la app: niveles, ejercicios, pato de cada nivel, progreso y selector
├── assets/styles.css    Maquetación de la página y tema (--odf-*)
├── lib/                 Backend: DuckCatalog, DuckValidator, DuckRepository (flock), DuckApi, config
├── tests/run.php        Pruebas del backend (sin dependencias)
├── data/ducks.json      Colección del backend (ya no la usa la app)
├── dist/                Paquete generado (.tgz)
└── components/          Paquete orange-duck-components
    ├── src/core/        Lógica sin DOM: modelo, SVG por fases, Morse, lecciones, variedad, motor de producción
    ├── src/components/  Los 10 custom elements
    ├── test/            Pruebas unitarias (node:test + jsdom) y paridad JS⇄PHP
    ├── demo/            Banco de pruebas interactivo de cada componente
    └── README.md        Documentación de propiedades, métodos y eventos
```

## Requisitos

- PHP 8.1 o superior (con `mbstring`). Solo hace falta permiso de escritura en `data/` para usar `api.php`.
- Node.js 18.19 o superior y npm: **solo** para las pruebas y el empaquetado. La aplicación funciona sin Node.

## Iniciar la aplicación de muestra

```bash
php -S localhost:8000 router.php      # o: npm start
```

Abre <http://localhost:8000>. Con Apache basta con servir la carpeta; los `.htaccess` bloquean `data/`, `lib/`, `tests/` y `node_modules/`.

> **Permisos de `data/`** (solo para `api.php`): el servidor debe poder escribir en `data/ducks.json`. Si el archivo lo creó Apache (`www-data`) y luego usas `php -S` con tu usuario, la API responderá con error. Soluciones: `sudo chown $USER data/ducks.json`, ejecutar con el mismo usuario que lo creó o usar otro archivo con `ODF_DATA_FILE=/ruta/ducks.json php -S localhost:8000 router.php`.

Banco de pruebas de componentes: <http://localhost:8000/components/demo/>.

## Cómo usa la app los componentes

| Componente / núcleo | Uso en la app (siempre mediante su API pública) |
|---|---|
| `lessonFor(level)` | Ejercicio del nivel: sección, título, tipo (letras o palabras), 5 objetivos y modo de pista |
| `LESSON_SECTIONS`, `firstLevelOf(section)` | Secciones del selector (abecedario, letras mezcladas, palabras, práctica libre) y primer nivel de cada una |
| `lookForLevel(level)` | Pato propio de cada nivel, en la cinta y en el selector de niveles |
| `renderDuckSvg(look, { stage })` | Dibujo del pato de cada tarjeta del selector (terminado o solo la forma) |
| `<duck-assembly-line fill>` | Ocupa la pantalla; el ejercicio va en su `slot="panel"`. `nextDuck(look)` al empezar un nivel; `advance()` por cada respuesta correcta; `jam()` en cada fallo; `celebrate()` al terminar |
| `<morse-keypad compact>` | `target` = objetivo actual, `hint` según el nivel, `global-keys` y `sound`. Escucha `morse-complete`, `morse-error` y `morse-hint` |

La aplicación ya no usa `api.php` ni `data/ducks.json`: el backend (`api.php`, `lib/`, `tests/run.php`) y `<duck-collection>` siguen en el proyecto con sus pruebas, pero la app no guarda patitos.

Los componentes del diseño anterior (`<duck-conveyor>`, selectores, `<duck-production-machine>`, `FactoryFlow`…) siguen en el paquete, con sus pruebas y su banco de pruebas, aunque la app ya no los usa.

## Pruebas

```bash
npm --prefix components install   # una vez (jsdom y esbuild)
npm test                          # JS (node:test + jsdom) + PHP (tests/run.php)
```

- `components/test/*.test.js`: modelo, SVG por fases, Morse, lecciones, variedad de patitos (sin repeticiones en niveles cercanos), motor de producción (con temporizador falso), los 10 componentes, el recorrido de la fábrica (FactoryFlow) y la progresión (valores iniciales, eventos, teclado, foco, límites, entradas inválidas) y paridad del catálogo y la validación entre JS y PHP.
- `tests/run.php`: validador (límites 0, 1, 24 y 25, multibyte, HTML, UTF-8 inválido), repositorio (JSON corrupto, duplicados, migración del formato antiguo, estanque lleno, sin permisos) y API (201, 400, 404, 405, 409, 415, 422).

## Empaquetar y reutilizar los componentes

La aplicación usa JavaScript en el cliente, así que un **JAR no encaja** (es un formato de la JVM y aquí no hay Java). El equivalente en este ecosistema es un **paquete npm**: un `.tgz` versionado con `package.json` (nombre, versión, puntos de entrada) que se instala en otro proyecto igual que se añade un JAR al classpath. También se genera un **bundle de un solo archivo** para proyectos sin herramientas.

```bash
npm run package     # → dist/orange-duck-components-1.0.0.tgz (genera antes el bundle)
npm run build       # → components/dist/orange-duck-components.min.js (+ .map)
```

En otro proyecto:

```bash
npm install /ruta/a/orange-duck-components-1.0.0.tgz
```

```js
import 'orange-duck-components';                                  // registra las etiquetas
import { validateName, ProductionEngine } from 'orange-duck-components/core'; // solo lógica (también en Node)
```

Sin npm: copia `orange-duck-components.min.js` y usa `<script type="module" src="orange-duck-components.min.js"></script>`.

## Herramientas utilizadas

| Herramienta | Para qué |
|---|---|
| Custom Elements + Shadow DOM (estándar web) | Componentes encapsulados y reutilizables en cualquier proyecto |
| `node:test` (incluido en Node) | Ejecutar las pruebas unitarias sin dependencias extra |
| jsdom | DOM de navegador en Node para probar los componentes |
| Runner PHP propio (`tests/run.php`) | Pruebas del backend (Composer y PHPUnit no estaban disponibles) |
| esbuild | Bundle minificado de un solo archivo con sourcemap |
| npm pack | Empaquetado distribuible (`.tgz`), el equivalente al JAR |
| `components/demo/` | Banco de pruebas visual: cada componente aislado con registro de eventos |
| Chrome headless (Puppeteer) | Verificación manual de extremo a extremo durante el desarrollo (no forma parte del proyecto) |

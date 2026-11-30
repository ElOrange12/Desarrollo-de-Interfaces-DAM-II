# Protocolo de evaluación de usabilidad y accesibilidad

**Aplicación:** Orange Circle Generator 1.0
**Objetivo:** comprobar si personas que no conocen la aplicación completan las tareas principales sin ayuda, cuánto tardan, dónde se equivocan o dudan y qué satisfacción declaran. Los resultados se anotan en [`plantilla-registro.csv`](plantilla-registro.csv) y se resumen en el apartado 14.4 de la [memoria](../memoria.md).

> Estado: **pendiente de realizar.** No hay resultados todavía.

---

## 1. Participantes

| Perfil (memoria, apartado 3) | Número | Requisito |
|---|---|---|
| P1 · Juega y construye | 2 | Ha jugado a Minecraft en el último año. |
| P2 · Hace proyectos grandes | 1 | Ha planificado construcciones con papel u hoja de cálculo. |
| P3 · Accesibilidad | 1 o 2 | Usa solo teclado, texto ampliado o tiene alguna dificultad visual (por ejemplo, daltonismo). |

Total recomendado: **5 personas** (con 5 participantes se detectan la mayoría de los problemas de usabilidad importantes, según Nielsen). A cada una se le asigna un código (U1…U5); no se guardan nombres.

## 2. Preparación

1. Servir la aplicación con una carpeta de datos limpia, para que todos partan del mismo estado:
   `php -S localhost:8000` y abrir <http://localhost:8000> en una ventana privada (para que no se arrastren preferencias de otra sesión). Vaciar antes la carpeta de descargas de los archivos de la persona anterior.
2. Navegador maximizado, zoom al 100 %, tema oscuro y texto normal (salvo que la persona pida otra cosa: en ese caso, anotarlo).
3. Tener a mano un cronómetro, la plantilla CSV abierta y este guion impreso.
4. Pedir consentimiento verbal para tomar notas (no se graba la pantalla salvo autorización expresa).

## 3. Guion de la sesión (unos 20 minutos)

1. **Introducción (2 min).** «Vamos a probar la aplicación, no a ti. Si algo no sale, es un fallo de la aplicación. Piensa en voz alta: di lo que buscas y lo que esperas que pase. No puedo ayudarte durante las tareas, pero al final hablamos.»
2. **Tareas (12 min).** Leer cada tarea en voz alta, tal como está escrita. Iniciar el cronómetro al terminar de leerla y pararlo cuando la persona diga «ya» o se cumpla el criterio de éxito. Si pasan **3 minutos** o la persona se rinde, la tarea se marca como no completada y se pasa a la siguiente (dejando la aplicación en un estado válido).
3. **Cuestionario SUS (3 min).** Las 10 afirmaciones del apartado 6.
4. **Preguntas abiertas (3 min).** Apartado 7.

## 4. Tareas

| Id | Enunciado que se lee | Criterio de éxito | Tiempo objetivo | Qué se observa |
|---|---|---|---|---|
| E1 | «Genera un círculo de 21 bloques de diámetro.» | Hay un círculo de 21 × 21 en el visor y la barra de estado confirma la generación. | ≤ 60 s | ¿Encuentra el campo? ¿Usa Intro o el botón? ¿Ve la confirmación? |
| E2 | «Haz que el contorno tenga 2 bloques de grosor.» | El contorno es doble y el total de bloques ha cambiado. | ≤ 45 s | ¿Sabe que hay que volver a generar? |
| E3 | «Crea un óvalo de 31 bloques de ancho y 15 de alto.» | La zona de información indica un lienzo de 31 × 15. | ≤ 60 s | ¿Entiende por qué el alto estaba desactivado? |
| E4 | «Activa las coordenadas y dime cuántos bloques hay en la fila 3.» | Responde con el valor de «En su fila». | ≤ 60 s | ¿Encuentra las coordenadas (menú o barra)? ¿Selecciona una celda? |
| E5 | «Guarda el diseño como imagen PNG y dime dónde ha quedado el archivo.» | El archivo existe y la persona lo localiza (carpeta de descargas). | ≤ 60 s | ¿Busca en Archivo › Exportar o en la barra? ¿Lee el nombre del archivo en el mensaje? |
| E6 | «Exporta el diseño con el nombre “Prueba”, crea un diseño nuevo y vuelve a abrir “Prueba”.» | «Prueba» se ve en pantalla con sus medidas. | ≤ 90 s | ¿Entiende que «Exportar diseño» es la forma de conservarlo? ¿Encuentra «Importar diseño» o arrastra el archivo? |
| E7 | «Borra el número del diámetro y pulsa Generar. Después, arréglalo.» | Lee el mensaje y genera correctamente sin ayuda. | ≤ 45 s | ¿Ve el mensaje junto al campo? ¿Lo entiende? |
| E8 | «Sin usar el ratón, genera un círculo de 15 bloques.» | Lo completa solo con el teclado. | ≤ 90 s | ¿Ve siempre dónde está el foco? ¿Usa Tab, el enlace «Saltar al visor» o Intro? |

## 5. Qué se anota en la plantilla

Una fila por persona y tarea, con estas columnas:

| Columna | Valores |
|---|---|
| `participante` | U1…U5 |
| `perfil` | P1, P2 o P3 |
| `configuracion` | Por ejemplo, «tema oscuro, texto normal, ratón» |
| `tarea` | E1…E8 |
| `resultado` | `completada`, `con_ayuda` o `no_completada` |
| `tiempo_s` | Segundos (entero) |
| `errores` | Número de acciones erróneas (clic en un sitio equivocado, valor incorrecto, deshacer…) |
| `descripcion_errores` | Qué hizo mal, con sus palabras o las del observador |
| `dudas` | Dónde se paró o qué preguntó en voz alta |
| `cita` | Frase literal relevante, si la hay |
| `gravedad` | 0 = ninguna · 1 = cosmético · 2 = menor · 3 = mayor · 4 = catastrófico (escala de Nielsen) |
| `observaciones` | Cualquier otro dato |

## 6. Cuestionario SUS

Escala de 1 (totalmente en desacuerdo) a 5 (totalmente de acuerdo):

1. Creo que me gustaría usar esta aplicación con frecuencia.
2. La aplicación me ha parecido innecesariamente compleja.
3. Me ha parecido fácil de usar.
4. Creo que necesitaría ayuda de una persona experta para usarla.
5. Las funciones de la aplicación están bien integradas.
6. He encontrado demasiadas incoherencias en la aplicación.
7. Creo que la mayoría de la gente aprendería a usarla muy rápido.
8. La aplicación me ha resultado muy incómoda de usar.
9. Me he sentido con confianza al usarla.
10. He tenido que aprender muchas cosas antes de poder usarla.

**Cálculo:** en las preguntas impares se resta 1 a la respuesta; en las pares, se resta la respuesta a 5. Se suman los resultados y se multiplica por 2,5 (puntuación de 0 a 100). Objetivo: **≥ 70**. Anotar la puntuación en la fila `SUS` de la plantilla.

## 7. Preguntas abiertas

1. ¿Qué es lo que más te ha costado?
2. ¿Has echado algo en falta?
3. ¿Hay algún texto o mensaje que no hayas entendido?

## 8. Análisis

1. Calcular, por tarea, la **tasa de éxito** (completadas / participantes), el **tiempo medio** (solo de las completadas) y el **total de errores**.
2. Agrupar las dudas y los errores repetidos en **problemas de usabilidad**, asignar a cada uno su gravedad (máxima observada) y la heurística o pauta afectada.
3. Pasar los problemas de gravedad 3 o 4 a la lista de mejoras de la memoria (apartado 14.5) con prioridad alta.
4. Copiar el resumen en la tabla del apartado 14.4 de la memoria. **No se redondea a favor ni se omiten fallos.**

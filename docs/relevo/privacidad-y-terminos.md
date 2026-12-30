# Privacidad y términos: cómo seguir

> **Para qué sirve este archivo:** que otra cuenta termine y publique el [PR 303](https://github.com/estebancuentas140892-star/Finko/pull/303) sin leer el chat. Rama `claude/project-thread-539ubl`. El porqué, en el [ADR 398](../DECISIONS/398-privacidad-y-terminos-por-preguntas.md). Se borra al publicar.
> Revisado: 2026-12-30, 9:40 a. m.

## Qué escogió Astrid

- Tres documentos, por preguntas, en esmeralda, de día y de noche.
- Las preguntas, **seguidas**; la que se abre se pone verde. No en tres grupos ni con toda la hoja verde.
- El título verde es la primera casilla y encaja con las de abajo: mismo ancho, sin líneas, sin tocar los lados. De día, el fondo es claro.
- **Publicar sin los datos de quien responde.** Los textos dicen "está por definir". Ella los da después.
- **Ver la ventana "Actualizamos nuestras políticas" antes de publicar.** Nada se publica sin eso.

## Qué ya está, subido

- Los tres documentos, "Lo que aceptas" y sus estilos: bloque "EL SELLO FINKO", al final de `styles/saludo.css`.
- Los textos sin espacios vacíos, y la prueba que lo vigila (`tests/unit/legal-al-dia.test.js`).
- `main` traído hasta el PR 312. El SW va en v1192: al unir se toma el siguiente a `main`.

## Siguiente paso, exacto

1. **Rehacer "Actualizamos nuestras políticas"**, sin empezar. Astrid: "no se parece en nada a Finko". La ve todo el que ya usa Finko.
   - Está en `initAceptacionLegal()`, en `modules/ui/aceptacion-legal.js`; su ventana, `#aceptacion-legal`, en `index.html`.
   - El mismo estilo: título verde con el logo, unido a lo de abajo; la casilla (`.pu-aceptar`) y el botón (`.pu-boton`) de "¿Cómo te llamas?"; un botón para cada documento, como en "Lo que aceptas". Sin líneas, en claro y en oscuro.
   - El texto, corto: qué cambió para la persona (`CAMBIO_LEGAL`, en `config/legal.js`). En esta rama ya no nombra los documentos viejos; ella vio la versión publicada.
   - `renderBloqueAceptacion()` también lo usa `telefono-adulto.js`: se revisa junto.
   - No se cierra sin aceptar, y conserva `name="acepto"`, `#form-aceptacion-legal` y `#aceptacion-legal-cambio`, que miran las pruebas (`smoke` LEG.3 y `leer-documentos`).
2. **Mostrársela a Astrid,** de día y de noche, y ponerla en el lienzo, en "Leer lo que aceptas".
3. Pasar todas las pruebas, sellar, unir y mirar Vercel (skill `cerrar-tarea`).
4. Avisar al hilo de Primera impresión (rama `claude/project-thread-qj7g1a`), que espera ese cambio y quita el tablero del lienzo.

## En qué van las pruebas

- **De unidad:** 9.294 en verde con la hoja toda verde; con el diseño final, solo las de estilos, textos, peso y documentos, en verde.
- **Del navegador:** la vuelta completa **no terminó** con el diseño final. Se paró en 423 de 1.587, sin fallas hasta ahí. Hay que repetirla entera.
- **A mano:** 320, 360, 393, acostado y computador, en claro y oscuro. Falta repetir letra al 130 %, 430, sin internet y los tres niveles con el diseño final.

## Lo que falta fuera del código

- Quién responde: nombre, dirección, correo y teléfono. La ley lo pide.
- **No lo ha revisado un abogado.** La lista, en [`legal/README.md`](../legal/README.md).
- La casilla de crear cuenta no pregunta si la persona es mayor de edad.
- El CHANGELOG y el HANDOFF de esta rama ya hablan como si estuviera publicado: se corrige la fecha si se une otro día, también en los tres documentos.

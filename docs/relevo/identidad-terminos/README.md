# Privacidad con más identidad Finko

> Bocetos de "Tus datos", en pausa junto con el PR 303. La app no se tocó.

- Astrid rechazó los primeros: casillas, lista, [tres charlas con Tino](tres-ideas-tino.jpg) y [tres formas de otras pantallas](tus-datos.jpg).
- Pidió (2027-01-02) **la conversación aprobada en Gasté** o ideas totalmente distintas.
- Hecho así: [la conversación](como-gaste.jpg), con la forma de [Gasté](../../aprobado/registrar-conversacion.jpg). En claro va con fondo claro, no verde.
- Dijo "por ahí vamos bien" y pidió ideas totalmente distintas: [tres](distintas.jpg) (A el viaje, recomendada; B tú mandas; C historias), con `node ideas.mjs <salida>`.
- La conversación se dibuja con `node armar.mjs <salida>`.
- **Le gusta "El viaje"** (2027-01-02) y pidió mejorar su diseño: [tres formas](viaje.jpg) (1 el camino, recomendada; 2 por dentro; 3 tiquetes), con `node viaje.mjs <salida>`.
- Prefirió **el primer "El viaje"** (la A de las ideas distintas) y pidió cambiar su diseño: [tres aspectos](aspecto.jpg) (A color, recomendada; B cielo; C una sola pieza), con `node viaje-aspecto.mjs <salida>`.
- **Falta:** que escoja. Después, "No hay internet" con la misma forma.

## Muestra para tocar (2027-01-02)

A Astrid le gusta el sistema de El viaje, pero no veía que se pareciera a Finko ni que fuera novedoso.

- `muestra.mjs` arma una página que se toca, con piezas aprobadas. Imagen: `muestra.jpg`.
- Formas: **1. Anota** (recomendada: la de "Anota dónde está tu dinero"), **2. Tarjetas** (como "Otro lugar") y **3. Charla** (como Gasté).
- Falta: que escoja. Después, "No hay internet" con la misma forma.

## El viaje por paradas (2027-01-02)

Astrid prefiere el viaje que lleva poco a poco, donde la persona decide si seguir, y que la ventana se vea más Finko.

- `paradas.mjs`, imagen `paradas.jpg`. Sin cuenta son 3 paradas; con cuenta, 4. "Hasta aquí" la deja parar y volver.
- Aspectos: **1. Con Tino** (recomendado), **2. Tarjeta** y **3. Camino**.
- Falta: que escoja el aspecto. Después, "No hay internet" con la misma forma.

## El viaje con el diseño de "¿Cómo te llamas?" (2027-01-02)

Astrid escogió **Con Tino** y pidió: Tino con identidad según el lugar, o no siempre, y mucho más diseño Finko, como donde se pregunta el nombre.

- `viaje-finko.mjs`, imagen `viaje-finko.jpg`. Es la muestra que vale hoy.
- Logo, saludo y pregunta; paisaje con sol o luna; cuadro y franjas de borde a borde; "Seguir el viaje" se llena parada a parada.
- Tino solo al empezar y al terminar, con la mano en el borde. En cada parada, la pieza del lugar viajando desde el celular.
- Falta: su visto. Si quiere a Tino en cada parada, hacen falta dibujos nuevos (los hace ella). Después, "No hay internet".

### Segunda vuelta (2027-01-02)

- Astrid: mucho mejor y más Finko. Pidió paisaje que no distraiga, ordenar las piezas, sin cuadritos ni cápsulas, Sin y Con cuenta de colores distintos, y más información.
- Quedó: paisaje tenue; piezas centradas con su nombre debajo; Sin cuenta cobre, Con cuenta azul y cada parada con el color de su cosa; un dato más y un consejo a la vista; parada final "Tú mandas"; "Leer todo" con las preguntas de `docs/legal/tus-datos.md`.
- Falta su visto. "Leer todo" sin íconos: los de la app ya significan otra cosa; si los quiere, son diez nuevos.

### Tercera vuelta (2027-01-02)

- Astrid: el logo casi tocaba arriba, dudaba de los íconos y el fondo no era el escogido. Preguntó si cada pregunta tiene su camino.
- Quedó: más aire arriba; fondo crema con durazno (406) y azul y piedra (405), sin paisaje; íconos de la familia (396): Celular, Guardar una copia, Leer documento, Hablar y Ajustes, cada parada con el color del suyo (Sin cuenta azul, Con cuenta verde); cada pregunta con "Siguiente pregunta", que se llena.
- Leer documento y Hablar aún no están en la app: llegan con el PR 281.
- Falta su visto.

### Cuarta vuelta (2027-01-02)

- Astrid: va mejorando, pero le faltan cosas para convencerse del todo, y el fondo blanco cansa.
- Quedó: cuadro en crema, sin blanco (el marfil del 406 es la tarjeta de toda la app; aquí, que se lee largo, va crema: si lo quiere en toda la app, es regla para todos). Lista en tres grupos con su pieza y su color.
- Se le preguntó qué falta: Tino según el lugar (dibujos suyos), tocar para ver qué viaja, o descargar y borrar desde "Tú mandas".

### En el lienzo (2027-01-02)

- Astrid pidió llevarlo. Está en "1 Primera impresión · Leer lo que aceptas", de día y de noche. Lo de Términos quedó rotulado "diseño anterior". La anterior, guardada en `project/antes/leer-lo-que-aceptas/`.
- Falta su visto. Nada está en la app.

### "No hay internet" (2027-01-02)

- Astrid seguía viendo la de antes. En el lienzo ("Mejoras por decidir", "Sin internet, abre los términos") quedó con la forma del viaje: `viaje-finko.mjs` con `#sin-internet`, ícono Internet y TV apagado y "Intentar otra vez".
- La anterior, en `project/antes/sin-internet/`. **Ojo:** esas dos imágenes las arma `scripts/lienzo/primera-impresion.mjs` desde la app: si se regenera "Mejoras por decidir", se vuelve a poner esta.
- Falta su visto.

### Términos y "Lo que cambió" (2027-01-02)

- Astrid los seguía viendo como antes. En "Leer lo que aceptas", los cuatro cuadros que quedaban ("Lo que aceptas", "Términos de uso", su pregunta y "Lo que cambió") pasaron a la forma del viaje. Salen de `viaje-finko.mjs` con `#aceptas`, `#terminos`, `#terminos-q` y `#cambio`.
- La anterior, en `project/antes/terminos/`. Falta su visto.

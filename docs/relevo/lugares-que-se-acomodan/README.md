# Los lugares que se acomodan a cada celular

> Lo pidió Carlos Mario el 2026-12-30, sobre "Dime dónde está tu dinero" y sobre Inicio después de "Lo hago después". **Dibujado en el lienzo, sin aprobar y sin poner en la app.** Lo programa la cuenta de Astrid, que lleva la ventana 1.
> Se borra cuando esté en la app.

## Qué pidió y cómo quedó

| Pidió | Quedó |
|---|---|
| Celular muy pequeño: el saludo centrado, sin hueco, y que "Lo hago después" no se pierda | Todo cabe, con Tino y las seis casillas |
| Aire entre "Dime dónde está tu dinero" y Tino | Margen arriba y a los lados |
| Letra al doble: no se ve nada | **Escogió "Sin agrandar la letra"** (2026-12-30): en estas dos pantallas la letra se queda en su tamaño normal |
| Celular acostado: las casillas chocan arriba | Margen en los cuatro lados |
| Inicio, con las casillas viejas de color | Casillas claras con el logo suelto e íconos nuevos en la barra. Arriba, **escogió "Con el paisaje"** (2026-12-30); con el primer lugar puesto, pasa al verde de siempre |
| Inicio acostado: la barra cortaba a Tino (Carlos Mario) | Sin Tino, con el saludo en el centro de su lado |
| Mucho espacio encima de "¡Mucho gusto, Laura!" (Astrid) | El saludo, a la altura de la flecha, centrado y sin tocarla; Tino crece un poco |

Imágenes: [los cuatro tamaños](lugares-cuatro-tamanos.webp), [Inicio en los demás celulares](inicio-otros-tamanos.webp).

## Cómo se pone en la app

Los estilos son un parche sobre la rama de PR 302 (`ca3e17c2`). Se reparten en sus archivos, no se copian como archivo aparte. Tienen medidas escritas a mano: pasan a `--fk-*` donde exista la medida.

1. [`donde-esta-tu-dinero.css`](donde-esta-tu-dinero.css).
2. [`inicio-con-paisaje.css`](inicio-con-paisaje.css).
3. **La letra que no crece:** en estas dos pantallas, los tamaños van en px o topados, no en `rem`. Se descartaron la lista y las casillas de a dos.
4. En `modules/ui/primeros-pasos.js`, `htmlPreguntaLugares` de Inicio: `llenas: true` pasa a `false`. Después, revisar si `llenas` queda sin uso.

## Qué se miró

Solo dibujado, de día y de noche: 320x568, 320x640, 360x640, 360x780, 393x873, 430x932, 780x360 y 568x320, con letra normal y con un nombre largo. Falta mirar en un celular de verdad que la letra no crezca. Todo se ve sin deslizar. **No se pasó ninguna prueba.**

## Al traer `main`

El PR 298 quitó `cantos.js` y funciones de `tonos.js`. Hay que conservar `colorDeNoche` en `modules/infra/tonos.js`, que usa `logo-suelto.js`, y los dibujos `i-suelto-*` con sus degradados en `index.html`.

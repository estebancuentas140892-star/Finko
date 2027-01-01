# Los lugares que se acomodan a cada celular

> **Desde el 2026-12-31** la primera dice "Anota dónde está tu dinero", con la libreta, e Inicio, "¿Dónde tienes tu dinero?", con el carriel vacío (405 D20).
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
| Mucho espacio encima de "¡Mucho gusto, Laura!" (Astrid) | El saludo, a la altura de la flecha. **Cambió el 2026-12-31:** en "Anota dónde está tu dinero" baja junto a la frase ([cómo](../../DECISIONS/409-anota-donde-esta-tu-dinero-en-la-app.md)) |

Imágenes: [los cuatro tamaños](lugares-cuatro-tamanos.webp), [Inicio en los demás celulares](inicio-otros-tamanos.webp).

## Los lugares, solo con el logo (Esteban, 2026-12-31)

Escogido entre tres. Reemplaza las casillas claras. **En la app, los seis de la primera vez (409); falta en los demás.** Imagen: [la referencia](../../aprobado/la-referencia.jpg).

**Acostado, de día** (Esteban, 2026-12-31): entre el paisaje y el fondo crema van los 9 px de separación (405 D3), nunca una línea suelta. Parado va sin separación, con sombra suave ([cómo](../franjas/README.md)). El fondo de día (`claro.css`, PR 322) pinta el `.pu-cuadro` completo y la tapa: acostado, el cuadro va sin fondo y `var(--fondo)` pasa a su `::before`, que es la mitad curva.

- **Dónde:** los seis lugares, la lista de "Otro lugar", los que faltan por poner e Inicio sin cuentas.
- **Cómo:** sin fondo, borde ni sombra. Solo el logo y, debajo, su nombre.
- **Tamaño del logo:** el alto de la casilla menos 38 px, 74 px como máximo. Da 74 en 393 y 430; 70 en 360x780; 55 en 360x640 y 49 en 320x568. En la fila corta de los que faltan, el de hoy.
- **Se toca igual:** el área mide lo mismo que la casilla. Se hunde al tocarlo y muestra el foco del teclado.
- El lugar ya puesto y las casillas donde se escribe siguen con su fondo.
- **Descartado** (Esteban, 2026-12-31): una frase de ayuda bajo la pregunta, el banco con + en "Otro lugar", que sigue con las tarjetas, un solo cuero de fondo y bolsillos de billetera.
- **De paso:** las reglas de puntas de casillas (397) dejan de aplicar en estos lugares.

## Los últimos ajustes (Esteban, 2026-12-31)

Aprobados, de día y de noche. **En el lienzo, en todos los tamaños; falta en la app.** Medidas en 393x873:

1. **Tino sube 14 px,** a la escala de su dibujo en cada celular (8 en 320x568). Así el polvito y las rayitas del carriel casi no caen sobre el cuadro. No más: con 18 se ve el corte recto de su barriga. Acostado no cambia.
2. **"Lo hago después", sin la rayita clara de arriba:** la separan el tono y la sombra por dentro. Con contraste alto sí lleva línea.
3. **Los lugares suben 8 px,** para que el aire de arriba y el de abajo se parezcan. Solo donde la pregunta va sobre el paisaje: en 320x568, 360x640 y acostado, no.
4. **Daviplata, 10 % más grande** que los demás logos, también en Inicio: su dibujo se veía más pequeño.

## "Lo hago después", una franja al pie (Esteban, 2026-12-31)

Escogió "Más suave" entre tres franjas rectas. Reemplaza al botón verde. **En el lienzo; falta en la app.** Estilos: [`lo-hago-despues.css`](lo-hago-despues.css).

- **Cómo es:** recta, hundida apenas, de borde a borde y hasta abajo. En el centro, el pocillo, la frase y una flechita. Un tono más hondo que el fondo, de día y de noche.
- **El texto, en la mitad de la franja,** parado y acostado (Esteban, 2026-12-31): el botón llega hasta el borde de abajo, sin relleno, y centra lo suyo.
- **Acostado,** solo en la mitad derecha, con la curva de su esquina.
- **Con contraste alto,** una línea la separa, porque el tono desaparece.
- **Se toca completa:** 62 px de alto en 393 y 51 en 320x568. Falta programar que se hunda al tocarla y que el foco del teclado se vea.
- **"Cerrar",** en la lista de "Otro lugar", sigue como botón.
- **Descartado:** botón verde o azul, la frase sola, pestaña, etiqueta de cuero, pocillo de metal o como un lugar más, paisajes, y la franja curva, cosida, tejida o verde. Le gusta limpio, sin adornos.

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

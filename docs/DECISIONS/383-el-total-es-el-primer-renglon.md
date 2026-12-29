# ADR 383: El total es el primer renglón, y "Otro lugar" siempre se lee completo

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Reemplaza el D4 del [ADR 378](378-la-primera-vez-sin-tropiezos.md).
- **Alcance:** "¿Dónde tienes tu dinero?", en la primera vez y al registrar sin cuentas.

## Contexto

Con cinco lugares o más, "Suman" iba fijo abajo, junto al botón, y cortaba a "Otro lugar". El usuario pidió el total arriba y que ese texto no se perdiera.

## Decisión

- **D1. El total es el primer renglón del cuadro,** en esmeralda: "En total tienes" y la cifra. Sale desde dos lugares, también mientras se llena el segundo, para que nada salte al escribir.
- **D2. "Otro lugar" va fijo encima de "Ver mi dinero",** cerca del pulgar. Los bancos que faltan siguen en su cuadrícula y se deslizan por detrás.
- **D3. Los renglones son más bajos** (52 px), para que quepan más sin deslizar.
- **D4. El ícono de cada lugar es el mismo de Mis cuentas y de Inicio** (Astrid, 2026-12-28): 40 px y las cuatro puntas suaves (30 %), en cualquier renglón y también en los de "Otro lugar". Queda a 6 px del borde. Antes conservaba las puntas de su casilla, como pidió Carlos Mario: la punta de Nu chocaba con la esquina del renglón y no era la forma de Finko.
- **D5. Los que faltan miden igual entre sí,** debajo de la lista: cuatro o tres van en una fila, cuadrados. Cuatro de a dos se veían estirados; solo quedan así donde el nombre no cabe (320 px o letra grande). Si quedan dos o uno, son renglones. En la fila, las curvas van en las dos de los lados, que arriba empiezan en punta para seguir el renglón de encima. Las del centro son cuadradas, con las cuatro puntas suaves: 22 px si son cuatro y 28 si son tres (Astrid la escogió entre tres, el 2026-12-28; con puntas pequeñas no parecían de Finko). La cuadrícula de la primera pantalla no cambia. Antes Efectivo quedaba estirado de lado a lado.
- **D6. "Ver mi dinero" cierra el conjunto:** recto arriba y curvo abajo, al revés de "En total tienes". "Otro lugar" va en la mitad: el mismo alto y las mismas puntas de los renglones de los bancos.
- **D7. Un solo lugar lleva todo el color de su banco** (Astrid, 2026-12-28), con el logo sin caja, como los cuadros de abajo: el renglón claro, solo, no combinaba. **Con dos o más, los renglones son claros,** con el ícono de D4: tanto color puede cansar la vista. El cambio nunca ocurre a la vista: entre uno y otro se abre el lugar que se llena o se quita. La letra da 4,5 a 1 o más en los catorce.

## Alternativas rechazadas

El usuario escogió entre tres, con imágenes y una muestra para tocar:

- **El total sobre el verde, y los dos botones en un renglón.** Era la recomendada.
- **El total sobre el verde, y los lugares de a dos.**

Para el lugar ya lleno: el color con el ícono en su caja, y el color en todos los renglones.

Después, Carlos Mario vio la flecha y la pregunta en un mismo renglón, sobre el verde, y prefirió dejarlas como estaban: la flecha arriba y la pregunta dentro del cuadro.

## Lo que se apartó de la muestra

En la muestra, "Otro lugar" era el último renglón de la lista. En un celular pequeño se habría vuelto a cortar: por eso va fijo.

## Consecuencias

- `textoSuma()` cuenta el lugar abierto aunque no tenga valor todavía.
- Pruebas: `primer-uso.test.js`, en las unitarias y en el navegador (320, 360 al 130 % y 393 px, con siete lugares).

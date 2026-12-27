# ADR 354: La inversión por cumplirse dice cuánto recibes, y los botones de Inicio van en metal

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta el [ADR 345](345-la-tarjeta-de-un-pago.md) (el color de los botones) y completa el [ADR 350](350-piezas-de-color-y-botones-que-se-aprietan.md).
- **Alcance:** las tarjetas de Inicio en el teléfono, en los tres niveles. El modo niño no cambia.

## Contexto

"Tu CDT" pedía decidir sin decir cuánto dinero era ni qué día. Y en Inicio "Ya lo pagué" iba del color de su sección, mientras en las ventanas y en Fijos ya iba en esmeralda.

## Decisión

- **D1. El valor va al lado del nombre,** como en un pago: lo que recibe al cumplirse, con "Cerca de", porque es un cálculo con la tasa y el plazo anotados (`proyectarInversion`; en un CDT, sin la retención). Sin tasa va lo que puso, y lo dice.
- **D2. El texto dice el día y qué pasa si no hace nada.** En un CDT: "Si no le avisas al banco, puede renovarse solo".
- **D3. Los botones de Inicio usan los metales:** esmeralda el que resuelve, plata "Ahora no", acero otra opción ("Otro valor"). La sección se ve en el filo y en el ícono de la tarjeta.

## Alternativas rechazadas

- **El valor en un cuadro celeste:** la tarjeta quedaba más alta y la barra de abajo tapaba los botones.
- **Los metales solo en esta tarjeta:** el mismo botón cambiaría de color entre una tarjeta y otra.

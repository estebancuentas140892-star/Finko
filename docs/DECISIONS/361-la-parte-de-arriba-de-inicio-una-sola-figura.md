# ADR 361: La parte de arriba de Inicio es una sola figura

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta el [ADR 308](308-el-total-y-lo-que-puedes-gastar.md) (la figura del dinero) y el [ADR 333](333-los-grupos-de-inicio-en-metal.md) (los cuadros sobre el borde de la portada).
- **Alcance:** el teléfono, en los tres niveles y los dos temas. El computador y el modo niño no cambian.

## Contexto

"Ver opciones", el total con sus cuentas, y Urgente, Pendientes y Consejos eran tres figuras con anchos, puntas y espacios distintos. Se pidió que tuvieran armonía entre sí y que se siguiera distinguiendo que cada una es algo diferente.

## Decisión

- **D1. Una sola figura, del mismo ancho.** Arriba "Ver opciones", en medio el dinero y abajo los cuadros. Redonda por fuera (26 px), casi recta por dentro (5 px), con 5 px entre pieza y pieza.
- **D2. El color dice qué es cada cosa:** esmeralda la acción, vidrio verde el dinero, y cada grupo el suyo. Todas llevan el mismo relieve (`--fk-ini-relieve` en las del dinero).
- **D3. La figura se cierra donde termina.** Sin "Ver opciones", empieza en el total. Con "Estás al día", o con otra tarjeta antes de los cuadros, termina en las cuentas y vuelve a ser redonda abajo.
- **D4. Cómo se dice en el código.** Un contenedor de fichas que sigue en otra pieza cambia `--redonda-arriba` o `--redonda-abajo` (`aspecto.css`, 1b). `por-resolver.css` decide cuándo los cuadros van pegados (`--pegados`).

## Alternativas rechazadas

- **Dos figuras,** el dinero y los cuadros, con más aire en medio: era la recomendada, porque separa lo que tienes de lo que hay que resolver. Se escogió la única por más unida, y el color ya hace esa separación.
- **Cambiar solo el ancho de "Ver opciones":** dejaba el hueco antes de los cuadros.

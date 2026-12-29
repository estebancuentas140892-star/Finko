# Cada renglón, con el color de su banco

> Lo pidió Astrid el 2026-12-28: con un solo lugar, el renglón claro no combina con los cuadros de color. Espera a que escoja. Al publicarse, se borra esta carpeta.
> Revisado: 2026-12-28.

Se ve [con un lugar](con-1-lugar.jpg), [con dos y tres](con-2-y-3-lugares.jpg) y [con seis](con-6-lugares.jpg).

1. **Opción 1 (recomendada).** El renglón lleva el metal de su cuadro y el logo va sin caja, como en los cuadros de abajo.
2. **Opción 2.** El mismo metal, con el ícono de Mis cuentas encima.
3. **Quedarse con el renglón claro.**

La letra da 4,6 a 1 o más en los seis. "Otro lugar" va en acero. Mis cuentas y las demás listas no cambian.

El fondo de `.pu-listo`, con los tonos de `_tonos()` (`infra/marcas.js`) y `--v` en 16 % si la letra es blanca:

```css
background:radial-gradient(60% 120% at 6% -10%,color-mix(in srgb,var(--marca-luz),transparent 45%),transparent 70%),radial-gradient(40% 90% at 96% -20%,color-mix(in srgb,var(--marca-luz),transparent 65%),transparent 70%),linear-gradient(180deg,color-mix(in srgb,var(--marca-base),black var(--v)) 35%,color-mix(in srgb,var(--marca-hondo),black var(--v)));
color:var(--marca-tinta);
box-shadow:inset 0 1.5px 0 rgb(255 255 255/.4),inset 0 -2px 3px rgb(0 0 0/.2),0 5px 12px rgb(0 0 0/.24)
```

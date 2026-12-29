# La barra de Registrar, hundida y sin línea

> **Para qué sirve este archivo:** lo que escogió Astrid el 2026-12-29 y cómo se pone. Lo hace la cuenta de Carlos Mario, que tiene la barra en el PR 281. Al quedar en la app, se borra.

[Con línea y sin línea, en claro y en oscuro](../../aprobado/registrar-volver.jpg)

## Qué cambia

- La barra oscura, con el logo y el nombre dorado, se queda (ADR 381 D23, en el PR 281).
- **Sale la línea dorada de la barra y la de las esquinas.** La barra se separa con su sombra.
- **Volver y cerrar van hundidos,** más oscuros que la barra. Reemplaza el tono claro del D23 y la curva dorada del D21.
- **Se queda la línea de abajo,** donde se apoya Tino (D22).
- Es la misma receta de hundido del PR 287, en Primera impresión. Allá ya es una pieza: `--fk-esquina-honda`, en `tokens.css`. Se usa esa; para volver, falta la que lleva la sombra al otro lado.

## Dónde

En todas las ventanas de Registrar que llevan esa barra: "Apunte rápido", la de cada forma ("Cuéntame tu gasto" y las demás), Hablar, las preguntas y el + de una sección.

**También la X de la factura,** hundida, aunque va sin barra. No salió en la primera muestra: Astrid la ve por primera vez en el lienzo.

## Cómo se hizo

Sobre la app del PR 281. Los valores pasan a `tokens.css`.

```css
/* la barra, sin la línea */
.ent__barra, .mano .anotar__cab[data-es] { box-shadow: var(--fk-ent-barra-sombra); }
/* la factura: sin la línea de arriba de la ventana */
.fsel > .fsel__hoja { box-shadow: none; }

/* cerrar, también en la factura */
:is(.ent, .anotar__cab[data-es], .fsel__cab) .ent-punta { background: rgba(0, 0, 0, 0.3); box-shadow: inset 0 6px 12px rgba(0, 0, 0, 0.5), inset 7px -7px 12px -6px rgba(0, 0, 0, 0.45); }
/* volver, con la sombra al otro lado */
:is(.ent, .anotar__cab[data-es]) .ent-punta:not(.ent-punta--cerrar) { box-shadow: inset 0 6px 12px rgba(0, 0, 0, 0.5), inset -7px -7px 12px -6px rgba(0, 0, 0, 0.45); }
/* la X de "¿Qué fue?" y "¿Qué quieres cambiar?": esa ventana conserva la línea de su borde */
.mano[data-pantalla="preguntas"] .mini-hoja__cerrar { background: rgba(0, 0, 0, 0.3); box-shadow: inset 0 2px 0 var(--fk-barra-aqui), inset 0 8px 12px rgba(0, 0, 0, 0.5), inset 7px -7px 12px -6px rgba(0, 0, 0, 0.45); }
```

Se miró en 393 px, en claro y en oscuro: las 12 pantallas de Gasté y las 11 de Recibí, hasta la factura. Falta en los otros anchos. [`muestra.html`](muestra.html) ya la lleva.

## Siguiente paso, para la cuenta de Carlos Mario

Ya está en el lienzo, en los cuadros 2, 5, 6, 7 y 8 de Registrar. Falta la app:

1. Leer otra vez [METODO](../../METODO.md), sección 3. Después, traer `main` y ponerlo en el PR 281, con el ADR 381 (D21 y D23) al día.
2. Si los cuadros 7 y 8 se vuelven a dibujar por otro cambio, que lleven esta barra.
3. Aprobados por su número, todas las pruebas y publicar con lo demás de ese PR.

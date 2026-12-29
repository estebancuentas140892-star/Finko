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

**También la X de la factura,** hundida, aunque va sin barra. No salió en la muestra: Astrid la ve por primera vez en el lienzo.

## Cómo se hizo la muestra

Sobre `styles/entrada.css` y `styles/tres-preguntas.css` del PR 281. Los valores pasan a `tokens.css`.

```css
/* la barra, sin la línea */
.ent__barra, .mano .anotar__cab[data-es] { box-shadow: var(--fk-ent-barra-sombra); }

/* cerrar */
:is(.ent, .anotar__cab[data-es]) .ent-punta { background: rgba(0, 0, 0, 0.3); box-shadow: inset 0 6px 12px rgba(0, 0, 0, 0.5), inset 7px -7px 12px -6px rgba(0, 0, 0, 0.45); }
/* volver, con la sombra al otro lado */
:is(.ent, .anotar__cab[data-es]) .ent-punta:not(.ent-punta--cerrar) { box-shadow: inset 0 6px 12px rgba(0, 0, 0, 0.5), inset -7px -7px 12px -6px rgba(0, 0, 0, 0.45); }
```

La muestra se miró en 393 px, en claro y en oscuro. Falta en los otros anchos.

## Siguiente paso

1. Leer otra vez [METODO](../../METODO.md), sección 3: nada se publica sin aprobar su cuadro. Después, traer `main` y ponerlo en el PR 281, con el ADR 381 (D21 y D23) al día.
2. Rehacer con esta barra los cuadros 7 y 8 de Registrar en el lienzo, con la factura, para aprobarlos por su número.
3. Aprobado, todas las pruebas y publicar con lo demás de ese PR.

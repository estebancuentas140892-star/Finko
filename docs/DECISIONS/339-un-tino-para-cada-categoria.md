# ADR 339 - Un Tino para cada categoría

**Estado:** Aceptada (2026-12-27, SW v1121). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (los dibujos y la regla). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **amplía** el [332](332-tino-asomado-en-las-hojas.md) y el [336](336-tino-en-buscar-y-en-el-lector.md).

---

## Decisión

- **D1. Al tocar una categoría en Día a día,** Tino se asoma por encima de su hoja haciendo algo de esa categoría. Están Mercado, Restaurantes, Café, Antojos, Bus y Cuidado personal.
- **D2. La categoría sin dibujo no lleva a Tino.** Uno prestado no contaría de qué trata. Al llegar el suyo se suma una línea a `TINO_DE_CATEGORIA`.
- **D3. Al terminar de pagar una deuda,** Tino lanza un avioncito hecho con el recibo. También con la tarjeta en ceros.
- **D4. La ventana hace el corte** (regla del usuario, 2026-12-27): va por encima de Tino, que baja un poco detrás de ella, y empieza después de la curva de la esquina (40 px). También en Buscar. Un dibujo entero se apoya a ras de la línea. Única excepción: `asomado`, que pone las manos sobre el borde.
- **D5. Lo que se sale del dibujo sigue hasta el borde de la pantalla:** la baranda del bus continúa con los mismos colores.

## Alternativas descartadas

- **Tino dentro de la hoja, junto al total:** baja la lista, que es lo que la persona fue a ver.
- **Tino en la lista de categorías:** repetiría los íconos y serían muchos en una pantalla.

## Consecuencias

- La hoja le deja su espacio arriba. Con 600 px de alto o menos Tino no sale y la hoja usa todo el alto.
- Falta ponerlo en las reservas de cada categoría.

## Verificación

320 x 568 al 115 %, 360 x 640 al 130 % y 393 x 800; claro y oscuro. Falta un iPhone real.

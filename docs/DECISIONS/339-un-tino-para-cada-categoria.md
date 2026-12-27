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
- **D4. De la cintura para arriba:** el borde de la hoja le tapa el corte. Lo que cuelga (el carriel, la arepa) queda por delante.

## Alternativas descartadas

- **Tino dentro de la hoja, junto al total:** baja la lista, que es lo que la persona fue a ver.
- **Tino en la lista de categorías:** repetiría los íconos y serían muchos en una pantalla.

## Consecuencias

- La hoja le deja su espacio arriba. Con 600 px de alto o menos Tino no sale y la hoja usa todo el alto.
- Falta ponerlo en las reservas de cada categoría.

## Verificación

320 x 568 al 115 %, 360 x 640 al 130 % y 393 x 800; claro y oscuro. Falta un iPhone real.

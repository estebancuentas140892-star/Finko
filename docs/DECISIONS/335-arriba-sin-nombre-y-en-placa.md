# ADR 335: Arriba, sin nombre y con las secciones en una placa

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia la barra del [ADR 327](327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md), el ojo y la lupa del encabezado del [ADR 273](273-ubicarse-mas-y-buscar.md) (D3 y D4) y del 205, y el botón de ayuda del [ADR 215](215-orientacion-vacios-y-tino-en-el-telefono.md) (D2).
- **Alcance:** el teléfono, en los tres niveles. En el computador solo sale la lupa del encabezado, que ya no se veía.

## Contexto

El encabezado repetía lo que la barra de abajo y la pestaña abierta ya dicen, y gastaba un renglón en cada pantalla. El usuario pidió quitar el nombre, llevar el ojo junto al valor y la lupa a donde se necesite; y que las pestañas se vieran parte de la portada, no puestas encima.

## Decisión

- **D1. Sin nombre a la vista** en Gastos, Ahorro y Mis cuentas. Sigue para el lector de pantalla. Lo que se abre desde Más conserva el suyo hasta que su primera frase lo diga.
- **D2. Las pestañas van en una placa** pegada al borde de arriba, del color oscuro de la sección y con filo dorado. La abierta es una pieza dorada.
- **D3. El ojo va junto a la cifra que tapa,** como en Inicio. Donde no hay cifra (Movimientos, Me deben, Análisis) sigue junto al nombre. Al tocarlo, el foco se queda en él.
- **D4. Se busca desde Más.** Movimientos conserva su propio buscador.
- **D5. La explicación va al final de la sección,** como "¿Cómo funciona Fijos?". Está una sola vez y no compite con lo principal.

## Alternativas rechazadas

- **Que el botón Más tome el nombre de la pantalla abierta.** Se perdería la puerta a lo demás.
- **La barra hundida, y las pestañas con íconos o en verde.** El usuario escogió la pieza dorada.
- **Quitar el nombre también en lo de Más.** Ahí ninguna pestaña dice dónde se está.

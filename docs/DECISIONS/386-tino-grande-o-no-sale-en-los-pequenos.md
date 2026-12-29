# ADR 386: Tino, grande o no sale, en los celulares pequeños

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Cambia D7 y D10 del [ADR 324](324-registrar-y-la-primera-vez-como-inicio.md) y el saludo del [ADR 348](348-tino-saluda-sin-cuadro.md) en los celulares bajitos.
- **Alcance:** las dos pantallas de la primera vez, en el teléfono y de pie, con 740 px de alto o menos.

## Contexto

Regla del usuario del 2026-12-28: Tino va grande o no sale. En los celulares pequeños se encogía hasta cerca de un tercio del ancho. Escogió la primera de tres opciones ([imagen](../aprobado/primera-impresion-tino-pequenos.jpg)).

## Decisión

- **D1. El saludo sube** al renglón del logo o de la flecha de volver. La frase de debajo ya no se ve, pero la sigue diciendo el lector de pantalla. Tino toma ese alto: en 360 x 640 pasa del 37 % al 58 % del ancho en el nombre, y del 44 % al 67 % en los lugares.
- **D2. Sin la frase, Tino se presenta en el saludo:** "¡Hola, soy Tino!". Al escribir el nombre dice "¡Hola, Laura!", como siempre.
- **D3. En el nombre, con 610 px de alto o menos, no sale.** Saluda Finko, y las casillas crecen y toman su lugar.
- **D4. Con la letra muy grande** tampoco sale si no llega al 45 % del ancho.
- **D5. Al registrar sin un lugar, la frase se queda:** dice para qué se pregunta, y ahí Tino ya salía grande.

## Lo que se apartó de la muestra

- El corte es 740 px y no 700: en 360 x 720 Tino también se encogía, al 48 %.

## Lo que falta

- Inicio sin cuentas usa las mismas piezas y Tino sigue pequeño ahí (37 % en 360 x 640). Se decide en el turno de Inicio.

## Alternativas rechazadas

- **Quitarlo de todos los pequeños:** se pierde quién saluda en la primera impresión.
- **Dejarlo pequeño:** contradice la regla.

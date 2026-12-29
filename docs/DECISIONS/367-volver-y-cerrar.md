# ADR 367: Volver y cerrar, con aro de metal

- **Fecha:** 2026-12-27
- **Estado:** Vigente. En las ventanas con casilla de color arriba, lo cambia el [ADR 381](381-llenar-facil-y-la-factura-al-final.md) D21. Cambia D4 del [ADR 363](363-un-lugar-a-la-vez.md).
- **Alcance:** el teléfono, en los tres niveles y los dos temas. El computador y el modo niño conservan los suyos.

## Contexto

El botón de volver era un texto con una flecha fina, y la X, un ícono suelto. Se veían planos al lado de los cuadros y botones de metal, y cada ventana los pintaba a su manera.

## Decisión

- **D1. Un redondo de 46 px:** aro de plata delgado, centro abombado con brillo y la figura en metal, con cortes rectos como los del logo.
- **D2. Volver y cerrar son un par.** Es la misma pieza en toda la app; solo cambia la figura.
- **D3. Sin texto al lado.** El destino queda para el lector de pantalla.
- **D4. El centro toma el color de la parte** donde se está; en las ventanas, el verde de Finko.
- **D5. Al apretarlo se hunde.**

## Alternativas rechazadas

- **Con el nombre al lado:** en plata, en una pieza verde o en una placa con filo dorado.
- **Sin caja o en dorado:** una pestaña desde el borde, una flecha dorada o una con los colores del logo.
- **Redondo, de vidrio:** más moderno, pero se perdía sobre el verde.
- **Aro ancho con centro hundido:** a tamaño real el aro le quitaba espacio a la flecha.

## Consecuencias

- Un botón nuevo de volver o de cerrar entra en la regla de `styles/botones-y-ventanas.css`; no lleva estilo propio.
- La figura es un fondo: con colores forzados del sistema vuelve el ícono de siempre.

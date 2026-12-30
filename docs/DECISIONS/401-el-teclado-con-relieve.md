# ADR 401: El teclado de los valores, con relieve y sobre color

- **Fecha:** 2026-12-30
- **Estado:** En curso, sin publicar: de día (D2) escogió el [verde de las lomas](../relevo/teclado-de-dia/README.md) y descartó el verde intenso; falta su visto. Carlos Mario lo aprobó el 2026-12-30, viéndolo en el lienzo: "excelente, aplícalo en todas".
- **Relación:** cambia los colores del [387](387-el-teclado-hace-cuentas.md), no sus teclas ni sus cuentas. Reemplaza los de "Entrar con tu familia" ([394](394-la-primera-vez-con-paisaje.md) D11, D20 y D24) y la parte del [381](381-llenar-facil-y-la-factura-al-final.md) D37 que dejaba las teclas de día como estaban.
- **Alcance:** el teléfono, en los tres niveles y en los dos temas, en todo lugar donde se escribe un valor, una tasa, unos meses o el código familiar. El de letras no cambia: se quita ([APROBADO](../APROBADO.md)).

## Contexto

De noche el teclado era de un solo verde y se veía plano. Las teclas gustaron con degradado y relieve; faltaba que el fondo también lo tuviera y que combinara con Finko, de día y de noche.

## Decisión

- **D1. Las teclas llevan degradado, brillo arriba y sombra abajo.** De noche, gris piedra, y los signos, un tono más claro. De día, blancas, y los signos, en verde suave.
- **D2. Detrás va un color con luz arriba.** De noche, el azul del cielo. De día, el verde de Finko, aclarado.
- **D3. Uno solo en toda la app.** Los colores viven en `--fk-kp-*` (`tokens.css` y `themes.css`); ninguna pantalla los cambia.
- **D4. El color cubre las teclas, no la pregunta.** Donde la bandeja lleva la pregunta arriba, el fondo empieza en las teclas y llega hasta abajo.
- **D5. "Borrar" y "Pegar", azul noche; "Listo" y "Siguiente", verde.** Apagado, el botón es una tecla de su mismo gris o verde grisoso, y responde.

## Alternativas rechazadas

- **De noche:** los otros dos fondos que se vieron al lado.
- **De día, azul:** no gustó. **Verde muy claro, verde de las lomas o crema:** se vieron al lado. **El verde oscuro:** gustó, pero parece del tema oscuro. **El mismo verde más suave:** las teclas resaltan menos.

## Consecuencias

- Salen `--fk-tecla-signo`, `--fk-tecla-sombra`, `--fk-tecla-activa` y los `--fk-teclas-*` y `--fk-noche-tecla*` que eran de una sola ventana. `--fk-tecla-bg` se queda: la usan las casillas de los formularios.
- `teclado-colores.test.js` cuida que cada letra se lea sobre su tecla.
- De paso: acostado, en Gasté, "Borrar" y "%" ya miden lo mismo que "000".

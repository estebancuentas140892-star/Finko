# ADR 391: El aviso es la pieza del lugar del que habla

- **Fecha:** 2026-12-29
- **Estado:** Vigente, con el visto de Astrid. Cambia la caja del aviso de [301](301-el-estilo-nuevo.md) D7 y [349](349-el-aviso-de-un-pago-y-los-logos-en-claro.md).
- **Alcance:** el aviso que sale al guardar, pagar, quitar o fallar (`ui/toast.js`), en el teléfono. El computador solo cambia el chulo por el logo.

## Contexto

El aviso era una caja blanca con línea dorada, un chulo verde y la X suelta. No se parecía a lo demás, y el chulo no decía qué se había quitado. Astrid pidió que luciera como Finko y escogió entre tres opciones ([imagen](../aprobado/aviso-del-lugar.jpg)).

## Decisión

- **D1. Piezas que encajan, sin caja ni contorno:** arriba, qué pasó; en medio, cómo quedó cada lugar; abajo, qué se puede hacer.
- **D2. Del color del lugar.** Si habla de una sola cuenta, la pieza de arriba lleva su logo y su metal, como su casilla (383 D7): quitarla, guardarla, archivarla o reactivarla.
- **D3. Sin un lugar, en verde.** También si nombra varios, o "Otro lugar" sin dibujo. Ámbar y rojo siguen siendo cuidado y error.
- **D4. Cerrar es la esquina de la pieza,** con la forma de la caneca (385 D17).
- **D5. No tapa volver ni cerrar.** Al empezar a anotar, el aviso espera debajo de la barra.

## Alternativas rechazadas

- **Siempre verde, con línea dorada en la X:** sobre el fondo verde de una ventana se distingue menos.
- **Un renglón, con Deshacer en la esquina y sin X:** no caben las cifras ni un segundo botón, y no se puede cerrar antes.

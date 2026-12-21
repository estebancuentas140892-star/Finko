# ADR 255 - El mensaje de cualquier empresa, no solo del banco

**Estado:** Aceptada y aplicada (2026-12-21, SW v1013).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("en alguna parte está la opción de un mensaje del banco, pero puede ser de cualquier entidad, no solamente del banco, porque puede ser un mensaje de texto de Claro, EPM, etc."); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Extiende** el [ADR 231](231-los-pagos-que-avisa-tu-banco.md) (pegar el mensaje que avisa un pago) a los mensajes de cualquier empresa, y sigue la regla del [ADR 254](254-cada-casilla-dice-para-que-sirve.md): cada opción dice para qué sirve. Usa `empresaDicha()` del [ADR 243](243-cuentale-a-finko-en-cada-apartado.md) D5. Sin migración.

---

## Contexto

La opción se llamaba "Un mensaje del banco". Un SMS de Claro, EPM o Tigo con el valor de la factura también sirve, pero el nombre decía que no. Y en ese mensaje la empresa va al empezar ("EPM te informa: ... $187.450"), no después del valor como en un mensaje del banco ("Compraste $45.000 en Éxito"): el lector tomaba "Pago" o nada como lugar.

## Decisión

### D1. El nombre dice que sirve para cualquiera

- Registrar: "Un mensaje que te llegó", con "El SMS o el correo de tu banco, Claro, EPM u otra empresa".
- La hoja: título "Un mensaje que te llegó"; el botón del escáner, "Pegar un mensaje que te llegó"; la guía nombra al banco, Claro, EPM u otra empresa; los avisos dicen "el mensaje", sin "del banco".

### D2. La empresa que manda el mensaje es quien cobra

`interpretarMensaje()` busca la empresa en todo el texto con `empresaDicha(texto, { documento: true })` (el catálogo `MARCAS`, solo servicios, telefonía y similares; los bancos no entran). Si el lugar no tiene marca, o es la misma, el lugar es la empresa con su nombre ("EPM", "Claro"). El mensaje de un banco sigue diciendo su comercio.

**Alternativas descartadas:** una opción aparte para mensajes de empresas (dos entradas para lo mismo, contra la fuente única); dejar el nombre y explicarlo en la guía (quien no lo abre no se entera).

## Consecuencias

- `documentos/mensajes.js` importa `empresaDicha` de `documentos/apartado.js` (mismo dominio); el lector de mensajes carga también `apartado.js` y `dictado.js`, que el SW ya precachea.
- "Pago a EPM" desde el banco ahora dice "EPM" (antes "Epm").
- El vencimiento de la factura ("fecha límite de pago") sigue leyéndose como la fecha del mensaje.

## Pruebas

- Unitarias (`mensajes-banco.test.js`, "ADR 255"): Claro, EPM y Tigo con su valor y su empresa; el mensaje de un banco con su comercio; la hoja sin "del banco".
- E2E: `mensajes-banco`, `registrar-destinos` con el nombre nuevo.

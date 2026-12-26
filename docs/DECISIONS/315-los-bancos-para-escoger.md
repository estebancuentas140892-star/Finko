# ADR 315 - Los bancos para escoger: los más usados primero, con Mercado Pago y PayPal

**Estado:** Aceptada y aplicada (2026-12-26, SW v1092).
**Fecha:** 2026-12-26
**Autores:** el usuario (aprobó los grupos con los más usados primero, Mercado Pago, PayPal y que Scotiabank Colpatria salga de las opciones, el 2026-12-25) y Claude Opus 5.6.
**Relación:** en el teléfono, **lleva** a los bancos los grupos del [312](312-fijos-se-escoge-en-vez-de-escribir.md) D4. **Cambia** el orden y los lugares del [304](304-la-portada-de-inicio-verde-noche.md) y el [271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md), la lista de "La semana, en una tarjeta" del [310](310-dia-a-dia-con-el-estilo-nuevo.md) D3 y quita la barra de abajo del detalle de un pago fijo, que venía del [293](293-el-mas-pregunta-lo-de-la-seccion.md). La lista de bancos es una sola: también cambia en el computador.

---

## Contexto

- Escoger el banco era una lista larga, en el orden en que se habían agregado. Los más comunes quedaban en medio.
- Mercado Pago y PayPal son lugares donde la gente guarda dinero, y Finko solo los conocía como la marca de un cobro.
- Scotiabank Colpatria se fue de Colombia: sus clientes pasaron a Davivienda el 1 de noviembre de 2026.
- En Deudas había otra lista de bancos, aparte, que se podía desordenar de la primera.

## Decisión

### D1. Una sola lista, con los más usados primero

- El orden: Nequi, Daviplata, Bancolombia, Davivienda y Nu; después BBVA, Bogotá, Popular, AV Villas, Occidente, Lulo Bank, PayPal y Mercado Pago. Es el mismo en toda la app (`BANCOS_CO`).
- En el + salen los cinco primeros y "8 más", que se abre ahí mismo. "Efectivo" y "No está aquí" van aparte, debajo.
- Bajo el logo va el nombre corto: "Bogotá", "Occidente", "Popular". En el resto de la app, el completo.
- La lista propia de Deudas se quitó.

### D2. En una deuda, primero donde la persona ya tiene cuenta

Lo más probable es deberle al banco que ya se usa. PayPal no sube aunque se tenga: en Colombia no presta.

### D3. Mercado Pago y PayPal son cuentas

- Son billeteras y se anotan en pesos. El saldo en dólares de PayPal es otra tarea.
- PayPal no paga 4x1000 ni lo pregunta: no es una cuenta en Colombia. Mercado Pago lo pregunta, como Nu.
- También son la marca de un cobro. "Almuerzo 30 mil con Mercado Pago" sale de esa cuenta; "PayPal 40 mil" y "en el mercado pagó 50 mil" conservan su nombre. En un extracto, "MERCADOPAGO*TIENDA" no dice de qué banco es.

### D4. Un banco que se va sale de las opciones, no de lo guardado

Scotiabank Colpatria tiene `retirado`: no se ofrece, pero quien ya tenga esa cuenta, deuda o inversión la conserva con su logo, y la ve al corregirla. Con otro banco que se vaya se hace igual.

### D5. Las listas de Día a día, en casillas juntas

"Esta semana" y las semanas anteriores eran renglones separados por una línea, dentro de una tarjeta. Ahora cada gasto es una casilla, y las de un día forman una sola figura, como en Fijos. Igual en la hoja de una categoría y en la de un límite.

### D6. Un pago fijo abierto cubre la barra de abajo

La barra estaba ahí para pagar desde el +, y el [298](298-el-mas-solo-registra.md) quitó ese uso. Solo tapaba "Ya lo pagué", "Pausar" y "Borrar". La hoja de una deuda la conserva hasta que se rehaga Deudas.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Ordenar por lo que usa cada persona | cambiaría de sitio cada vez. Solo pasa en una deuda, donde ayuda a encontrarlo |
| Pasar solas las cuentas de Colpatria a Davivienda | Finko no sabe si ya cambió el número o el saldo. La persona la corrige si quiere |
| PayPal en dólares desde ya | pide decidir con qué valor del dólar se suma al total |

## Cómo se verifica

- `tests/unit/bancos.test.js`, `gmf.test.js`, `anotar-entender.test.js`, `documentos-extracto.test.js` y `primer-uso.test.js`: el orden, el retirado, el 4x1000 y las frases.
- `tests/e2e/mano.test.js`: escoger el banco de una cuenta y de una deuda. `boton-central.test.js`: un pago abierto no deja nada tapado.

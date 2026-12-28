# ADR 380: Distribuir paga cada fijo desde su cuenta

- **Fecha:** 2026-12-28
- **Estado:** Propuesta. Rige cuando el usuario la apruebe y se una a `main`. Cambia R2 del [ADR 018](018-asistente-distribuir-ingreso.md).
- **Alcance:** "Distribuir mi ingreso", en el teléfono y el computador. Solo de dónde sale cada pago; la ventana no se rediseña.

## Contexto

El ADR 018 decidió que todo lo marcado sale de la cuenta donde entró el ingreso. Es anterior a que cada fijo guardara la suya ([ADR 277](277-fijos-se-pagan-contandolo.md)). Con el arriendo pagado desde Nequi y el sueldo en Bancolombia, Finko bajaba Bancolombia: las dos cuentas quedaban distintas a las del banco (BUG-063). Pagarlo desde su ficha sí usaba Nequi.

## Decisión

- **D1. Un pago con cuenta guardada sale de ella:** la del descuento automático o la que la persona escogió. El dinero baja de esa cuenta, con su 4x1000, y el gasto queda a su nombre.
- **D2. Ese pago no gasta el ingreso.** No suma en "Asignado" y deja más por repartir, porque ese dinero no salió de ahí.
- **D3. Si su cuenta no alcanza, sale del ingreso,** como antes. Ninguna queda en negativo, y dos pagos de una misma cuenta no cuentan dos veces el mismo dinero.
- **D4. Se dice en la fila:** "Sale de Nequi", o "Nequi no alcanza: sale de este ingreso". Lo que sale del ingreso no dice nada. Al terminar, "1 pago desde Nequi" va en su renglón.
- **D5. Sin saber a dónde entró el ingreso, se pregunta antes de aplicar.** Si con la respuesta falta dinero, el asistente lo muestra y no vuelve a preguntar.

## Alternativas rechazadas

- **Pasar el dinero del sueldo a la otra cuenta y pagar desde ahí:** anota una transferencia que la persona quizás no hizo.
- **Usar la cuenta del último pago cuando no hay una guardada:** Distribuir ya había anotado pagos en la cuenta equivocada, y ese error se repetiría.
- **Preguntar la cuenta en cada pago:** ya la descartó el ADR 018, por lento.

## Consecuencias

- "Deshacer" devuelve las dos cuentas, como siempre.
- Los pagos que Distribuir anotó antes no se corrigen solos.
- Lo que sale del ingreso sigue sin calcular el 4x1000, como antes de este cambio.
- El diseño nuevo de Mis cuentas, que redibuja Distribuir, debe incluir de qué cuenta sale cada pago.

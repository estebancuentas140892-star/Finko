# ADR 279: Un gasto pasa a Fijos, o un fijo a Día a día, sin mover el dinero

> Estado: Aceptado
> Fecha: 2026-12-22
> Amplía: [276](276-dia-a-dia-por-piezas.md), [277](277-fijos-se-pagan-contandolo.md). Reemplaza en el teléfono la sugerencia "¿Es un gasto fijo?" de REC.1 ([223](223-integraciones-por-una-sola-puerta.md)). Solo el teléfono.

## Contexto

Quien empieza no distingue un gasto fijo de uno del día a día, y anota Netflix como un gasto suelto. La sugerencia que había abría un formulario y dejaba el gasto en los dos lados. Y un pago marcado como fijo por error solo se podía borrar.

## Decisión

### D1. Se pregunta al anotar, solo si el nombre suena a fijo

"¿Lo pagas cada mes?" sale debajo de la tarjeta con Netflix, el arriendo o el internet; nunca con mercado, gasolina o ropa, que se repiten sin fecha. No frena: sin responder, queda en Día a día. La lista vive en `infra/suele-ser-fijo.js`.

### D2. Lo que ya se repitió sale en una tarjeta, una por vez

"Pasarlo" crea el fijo y mueve **solo el pago de este mes**. Los de meses anteriores se quedan en Día a día: moverlos cambiaría cifras que la persona ya vio. Si el de este mes no se ha pagado, el fijo queda pendiente.

### D3. En los dos recibos hay un camino de vuelta

"Pasar a Fijos" en el gasto, con lo que cambia a la vista antes de aceptar; "Era solo esta vez" en un fijo con un único pago. El gasto es el mismo registro: conserva su foto, su cuenta y su fecha, y recuerda en `eraGasto` su categoría. El saldo no se toca.

### D4. Si ese fijo ya existe y falta por pagar, el gasto es su pago

No se crea un segundo "Internet".

### D5. Una respuesta basta

"No es fijo" y "No, solo esta vez" quedan en `config.noSonFijos`: ni la tarjeta ni la pregunta vuelven con ese nombre. La frase que explica la diferencia sale en Principiante hasta la primera respuesta. En Avanzado no se pregunta ni se propone: solo está la opción del recibo.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Que Finko lo pase solo | Cambiaría el total del mes sin que la persona lo pida |
| Pasar también los pagos anteriores | Cambia meses cerrados |
| Preguntar en todos los gastos | Una pregunta más en cada café |
| Borrar el gasto y crear un pago nuevo | Pierde la foto y mueve el saldo dos veces |

## Límites

- No se pasa una compra con tarjeta (va en Deudas), un gasto repartido entre cuentas ni uno tan viejo que dejaría meses vencidos.
- "Era solo esta vez" no sale en cuotas, en otra moneda ni en un pago que reúne varios servicios.

## Cómo se verifica

`tests/unit/suele-ser-fijo.test.js` y `tests/e2e/gastos-recurrentes.test.js`: la pregunta, la tarjeta, los dos recibos y Deshacer, con el saldo quieto.

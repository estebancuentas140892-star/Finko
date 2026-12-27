# ADR 340: La tarjeta de crédito empieza en $0

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cierra "Lo que falta" del [ADR 334](334-la-tarjeta-no-se-agrega-en-deudas.md) y completa el [ADR 051](051-tarjeta-de-credito-producto-integrado.md): la tarjeta sigue siendo un producto con cupo, pero ya no exige una deuda para existir.
- **Alcance:** crear la tarjeta en Mis cuentas y desde el +, en los tres niveles. Lo que cuenta como deuda, en toda la app.

## Contexto

El usuario pidió que la tarjeta se cree en Mis cuentas y que su deuda aparezca sola al pagar con ella. La app lo impedía: para guardarla había que escribir una deuda y una cuota, y quien aún no la tenía no la encontraba en "¿De dónde salió?" al anotar un gasto. El 334 esperaba el dibujo de [la tarjeta como medio de pago](../relevo/tarjeta-de-credito.md); esto se hizo con las piezas que ya existen.

## Decisión

- **D1. Al crearla se puede decir "No debo nada".** Entonces no se pregunta la cuota, solo qué día se paga. Dejar la cifra vacía no vale como cero.
- **D2. En $0 no es una deuda.** No sale en Deudas, ni como deuda terminada, ni pide pago, ni suma en lo que se debe. Sigue en Mis cuentas con su cupo y en "¿De dónde salió?". Vale igual para la que se terminó de pagar. Una tarjeta sin cupo sigue siendo una deuda como cualquiera.
- **D3. Al usarla, su deuda sale sola en Deudas,** y se empieza a pagar el mes siguiente a la compra. Los días de pago anteriores no cuentan como vencidos, aunque la tarjeta lleve meses guardada.
- **D4. "Agregar tarjeta de crédito" en "¿De dónde salió?",** solo en un gasto. Al guardarla o cerrarla se vuelve al gasto, que no pierde nada, con la tarjeta ya escogida.
- **D5. El logro de terminar una deuda** cuenta una tarjeta en $0 solo si se le hizo un pago.

## Alternativas rechazadas

- **Guardarla como una cuenta con saldo 0.** Su cupo es dinero prestado: aparecería como propio.
- **Preguntar la cuota aunque no deba nada.** No existe todavía: la dice la primera compra.
- **Crearla sola al decir "con tarjeta de crédito".** Faltarían el banco, el cupo y el día de pago.

## Lo que falta

Día de corte, pagar un fijo con ella, devoluciones, cuota de manejo e intereses como gasto. Esperan el dibujo.

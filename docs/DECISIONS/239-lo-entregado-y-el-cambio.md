# ADR 239 - Lo entregado y el cambio

**Estado:** Aceptada. D1 a D3 aplicadas en LEC.7 (2026-12-18).
**Fecha:** 2026-12-18
**Autores:** Esteban (pedido: "salió 12.000 ya sea de una cuenta o efectivo, pagué 10.800 y se me devuelve 1.200 a alguna de estas cuentas, esto es importantísimo poder apuntarlo"; eligió en una tarjeta de decisión "Gasto y cambio a donde elijas"); Claude Opus 5.5 (diseño e implementación).
**Relación:** **Desarrolla** el D9 del [ADR 228](228-lector-de-documentos-en-el-telefono.md): nada se registra sin confirmación. Reusa las transferencias entre cuentas propias (MC.17, [ADR 171](171-transferir-y-retirar-a-donde-fue-el-dinero.md)) sin importar su dominio (ADN 10). No toca el schema de `fk_v1` (sigue en v60).

---

## Contexto

Muchos recibos pagados en efectivo dicen cuánto se entregó y cuánto se devolvió ("EFECTIVO 12.000 / CAMBIO 1.200"). Finko ya ignoraba esas líneas para no tomarlas como total, pero no las mostraba. Esteban quiere anotar el caso completo: el dinero salió de una cuenta o del efectivo, la compra costó menos y el cambio volvió a alguna de sus cuentas.

## Decisiones

### D1. Leer lo entregado y el cambio, sin calcular lo que falta

En un recibo (no en una cuenta por pagar ni en un comprobante):

- **Lo entregado** sale de las líneas "Efectivo", "Entregado", "Recibido", "Paga con" o "Su pago".
- **El cambio** sale de "Cambio", "Vuelto", "Vueltas" o "Devuelta".
- **No son cambio:** "Tasa de cambio", "TRM", la política de cambios ni un cambio en cero.

La confianza depende de cuánto dice el recibo:

- **Con los tres valores** (total, entregado y cambio), si la resta cuadra exacta al peso, los tres quedan confirmados. El total también, aunque el lector dudara de él.
- **Si no cuadra,** lo entregado y el cambio piden revisar. Un 0 leído como 7 da 7 pesos de diferencia, y la tolerancia de redondeo del total lo habría escondido.
- **Con solo el cambio,** su confianza es media.

Lo que el recibo no dice no se calcula: sin la línea del cambio no hay cambio.

### D2. El gasto es el total; el cambio, si quedó en otra cuenta, es una transferencia

"Registrar como gasto" sigue proponiendo el total ($10.800), que sale de la cuenta que la persona elige. Si el cambio volvió a la misma cuenta, no hay nada más que anotar. Si quedó en otra (pagó desde Nequi y recibió el cambio en efectivo), el cambio es una transferencia de la cuenta del gasto a esa otra.

Rechazadas:

- **Tres movimientos** (salen $12.000, gasto de $10.800, entran $1.200): el saldo termina igual pero la salida de $12.000 no es un gasto ni una transferencia, y Finko no tiene dónde anotarla.
- **Solo el gasto, sin el cambio:** era lo que pasaba, y Esteban pidió poder anotarlo.

### D3. El cambio se ofrece después de registrar, y se confirma en "Transferir"

El resultado del escáner muestra "Entregaste" y "Cambio" y avisa: "Si el cambio de $1.200 quedó en otra cuenta, después te ofrezco pasarlo".

Cuando el gasto queda registrado, un aviso dice "Te devolvieron $1.200 de cambio" y ofrece "Pasar el cambio". Ese botón abre "Transferir" con el monto escrito, saliendo de la cuenta del gasto y entrando a la de mayor saldo entre las otras. Nada se mueve hasta que la persona confirma allá, y puede cambiar la cuenta de destino o el monto. Si el cambio no cuadra, el aviso pide revisar el valor.

El aviso no aparece en estos casos:

- hay una sola cuenta;
- el gasto se pagó con tarjeta de crédito;
- pasan 15 minutos sin que se registre el gasto.

El mismo camino sirve para el abono a una deuda y el pago de un gasto fijo hechos desde un recibo.

Rechazadas:

- **Preguntar la cuenta del cambio en el resultado del escáner,** antes del gasto: agrega un selector a una hoja que ya es larga, y la cuenta de origen todavía no se conoce (se elige en el gasto).
- **Registrar la transferencia sola,** sin confirmar: rompe el D9 del ADR 228.

## Consecuencias

- `abrir-transferencia` acepta `data-monto` y `data-origen`, como `abrir-avance` acepta `data-monto` (MC.20c). En el teléfono, "Transferir" empieza en el monto ya escrito ("Siguiente") y sigue a la revisión.
- El aviso dura lo de un aviso con botón (8 s, y se detiene si se toca). Si la persona no alcanza a tocarlo, la transferencia se hace a mano desde "Transferir".
- Con el tiquete real de la notaría, el lector leyó el cambio como $1.207: el aviso pide revisar el valor y la persona lo corrige en "Transferir".

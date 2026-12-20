# ADR 247 - La cuota de la tarjeta baja sola cuando terminas de pagar una compra

**Estado:** Aceptada y aplicada (2026-12-20, SW v999).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("que Finko te avise y baje la cuota cuando termines de pagar una compra"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Cierra** el primer punto de "Fuera de alcance" del [ADR 244](244-compras-a-cuotas-dichas-y-a-la-vista.md). **Respeta** el [ADR 051](051-tarjeta-de-credito-producto-integrado.md) D2: la tarjeta sigue siendo una sola deuda. Suma un tipo al motor de avisos del [ADR 066](066-motor-unico-de-avisos.md) y lo manda a Novedades ([ADR 149](149-inicio-centro-de-atencion-rapida.md) D2). No toca el ADN.

---

## Contexto

1. Desde MC.16d cada compra a cuotas sube la `cuotaMensual` de su tarjeta en `monto / cuotas`, y nada la bajaba al terminar: la cuota que ven Deudas, el Calendario y los recordatorios quedaba inflada para siempre, salvo que la persona la editara a mano.
2. Desde CUO.1 la hoja de la tarjeta ya sabe en qué mes termina cada compra (`comprasACuotas`, mismo supuesto: la primera cuota el mes siguiente a la compra).

## Decisión

### D1. Al abrir la app, la compra pagada sale de la cuota

Desde el mes que sigue a su última cuota (`compraTerminada()`), la parte de la compra se resta de la `cuotaMensual` de la tarjeta (acotada en cero) y el gasto guarda `cuotaTerminada` con el día en que pasó. Corre al abrir Finko y cuando cambia el mes con la app abierta (`vigilarCambioDeMes`), en el dominio de Gastos, que ya es dueño de sincronizar la cuota (MC.16d).

Con la marca, `efectoEnCuotaMensual()` vale 0: borrar o deshacer esa compra no vuelve a bajar la cuota. Al editarla, si sigue pagada conserva la marca; si deja de estarlo (más cuotas, otra fecha), la pierde y vuelve a sumar. Una compra registrada cuando ya se pagó entera entra marcada con su fecha: no sube la cuota ni avisa.

### D2. La primera vez no toca lo viejo

`config.cuotasAlDiaDesde` guarda el mes en que esto empezó a correr. Lo que terminó antes del mes anterior a ese no se baja: el ADR 244 dejaba la baja a mano, y restar otra vez dejaría la cuota corta, que es peor que una cuota alta (la persona pagaría de menos). Lo que terminó el mes anterior sí entra.

### D3. El aviso va a Novedades una semana

Tipo `cuota-terminada`, severidad baja (nunca despierta el teléfono), sección `compromisos`: "Terminaste de pagar Nevera. La cuota de Visa bajó $200.000: ahora es de $X", con "Ver" a Deudas. Dura `DIAS_CUOTA_TERMINADA` (7) días desde `cuotaTerminada`, como la meta alcanzada; se va sola. Es novedad y no atención de hoy: la cuota ya bajó, no hay nada que hacer.

## Alternativas rechazadas

1. **Avisar y que la persona confirme la baja.** Pidió que Finko la baje; un botón más para algo que siempre se responde igual es trabajo evitable. Si algo no cuadra, la cuota se edita como siempre.
2. **Derivar la cuota de las compras en vez de guardarla.** Cambia qué es `cuotaMensual` para toda la app (lo edita la persona, lo suben los avances con intereses). Fuera de proporción para este pedido.
3. **Bajar también lo que terminó hace meses.** Ver D2.

## Fuera de alcance

- Las compras a una sola cuota (pago único) también suben la cuota y tampoco bajan solas. Es comportamiento de MC.16d; cambiarlo movería la cuota de quien ya la ajustó.
- Los intereses: la cuota baja en la parte sin intereses, el mismo supuesto de la hoja (ADR 244 D3).

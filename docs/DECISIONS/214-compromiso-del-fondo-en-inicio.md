# ADR 214 - El compromiso del fondo avisa en Inicio

**Estado:** Aceptada y aplicada el 2026-12-04 (AHO.3).
**Fecha:** 2026-12-04
**Autores:** el pedido de Esteban al cerrar AHO.2: llevar a Inicio el aviso del compromiso del fondo, lo único de "Pide tu atención" que la lente Todo decía y que Inicio no.
**Relación:** Cierra la consecuencia que dejó el [ADR 213](213-ahorro-sin-todo-como-gastos.md) (el compromiso del fondo sin aviso fuera de su lente). Suma una fuente al motor del [ADR 066](066-motor-unico-de-avisos.md) sin detectar nada nuevo (D3): la medida es la del medidor del compromiso (`progresoCompromiso`, `aportadoEnPeriodo`, [ADR 049](049-fondo-de-emergencia-v2.md) D4). Respeta "hoy es hoy" y "Esta semana" del [ADR 099](099-inicio-movil-hoy-en-una-lista.md) D2 y D5, y las filas de "Atención hoy" del [ADR 184](184-inicio-dos-fichas-en-la-banda-y-atencion-hoy-en-filas.md) D2.

---

## Contexto

La lente Todo listaba en "Pide tu atención" tres cosas: la reserva que vence pronto, la reserva lista para usar y el compromiso del fondo que falta en el período. El ADR 213 la retiró porque los avisos van en Inicio. Revisado contra Inicio, las dos primeras ya estaban (`apartado-proximo` en "Esta semana" y, el día, en "Atención hoy"; `apartado-listo` en "Novedades"). La tercera solo seguía a la vista en la tarjeta del compromiso de la lente Fondo.

## Decisión

### D1. Una fuente más del motor: `fondo-compromiso`

`avisoCompromisoFondo()` en `infra/avisos.js` avisa cuando el fondo está activo, hay compromiso y el período de la frecuencia de cobro no está cumplido, desde `DIAS_FONDO_COMPROMISO` (7) días antes de su cierre: la misma semana que `apartado-proximo`. Trae lo que falta (`monto`), los días al último día del período (`dias`, 0 el último) y la frecuencia (`extra`). Severidad media: no despierta el teléfono. Sección `fondo`, sin interruptor propio en Ajustes, como la meta alcanzada: lo apaga quitar el compromiso. `avisosDeHoy` le pasa `S.ahorro`; las notificaciones no lo piden.

### D2. En el teléfono: "Atención hoy" el día del cierre y "Esta semana" antes

El día que cierra el período es una fila de "Atención hoy" (bajo "También necesita tu atención" si hay pagos): "Tu compromiso de esta quincena" (o "de diciembre", como lo nombra la tarjeta del Fondo), "Cierra hoy" y lo que falta, con la teja de Ahorro; tocarla abre "Aportar al fondo" (`ahorro-nuevo-aporte`). Antes del cierre va en "Esta semana", en el día que cierra: "Compromiso del fondo" con lo que falta, sin signo y sin sumar a "Entra" ni a "Sale", como una reserva: es dinero tuyo que va a tu fondo.

### D3. En escritorio: entre lo próximo de "Lo que tienes que pagar"

Donde ya van las reservas de la semana, con la teja de Ahorro, incluido el día del cierre. La pastilla de lo que cierra o vence hoy dice "hoy", no "en 0 días" (pasaba ya con la reserva de hoy). El panel de avisos de escritorio no lo repite.

## Consecuencias

- Todo lo que la lente Todo avisaba está en Inicio.
- Con cobro diario el período cierra cada día: el aviso sale todos los días hasta cumplir. Es lo que pide un compromiso diario.
- El pie de "Lo que tienes que pagar" ("N pagos · suman $X") cuenta la fila del fondo como ya contaba las reservas. Si algún día el ahorro se separa de los pagos en ese pie, es para las dos.

## Alternativas

- **Avisar todo el período, como Todo.** No: la mayor parte del mes no pide nada y llenaría Inicio todos los días (el mismo argumento de `DIAS_APARTADO_PROXIMO`).
- **Severidad alta, con notificación.** No: es una promesa propia, no una deuda (ADR 066 D5).
- **Ponerlo en "Novedades".** No: pide hacer algo (aportar), no enterarse.
- **Un interruptor propio en Ajustes.** No por ahora: bajar o quitar el compromiso es el control. Si se pide, entra en `SECCIONES_AVISO`.

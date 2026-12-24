# Ficha de contexto: Gastos fijos, sus etapas

> Revisado: 2026-12-20 (ADR 254).

> La vida de un gasto fijo en el tiempo: pausarlo, reactivarlo y su último pago. Nace aparte de [`gastos.md`](gastos.md), que ya pasaba el techo de 40 KB; el motor de vencimientos que comparten está allí (GAS.12, GAS.14). Reglas de uso en [`README.md`](README.md).

---

## Gastos fijos por etapas: pausar, reanudar y un último pago (ETP.1, ETP.2 y PAU.1, ADR 236 y 252)

- **Objetivo**          : el pedido directo ([ADR 236](../DECISIONS/236-gastos-fijos-por-etapas.md)): pausar, saltar un pago, reactivar y ponerle un último pago a un fijo sin borrarlo.
- **Estado actual**     : ETP.1 y ETP.2 cerradas; PAU.1 ([ADR 252](../DECISIONS/252-pausar-un-fijo-sin-fechas.md)) quitó las fechas del alta y puso "Pausar", "Ya no lo pago" y "Reanudar" a la vista. Sin pendientes.
- **Verificado contra** : ADR 254 (2026-12-20). Antes: PAU.1.

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| El filtro del motor | `modules/infra/vencimientos.js` | `ocurrenciasEnMes()`, `pausasDelFijo()`, `etapaDelFijo()`, `pausaQueCubre()`, `proximaVezDePausa()`, `vezDePausa()` | junto al filtro de `fechaInicio`; `_diasDelCiclo()` sigue crudo (lo usa `estadoDelFijoEnMes`) |
| Los valores nuevos | `compromisos/logic/etapas.js` | `pausasConNueva()`, `proximoPagoParaSaltar()`, `pausasAlReactivar()`, `pausasSinLa()`, `validarFechaFin()` | puro; las pausas que se tocan se juntan, salvo las de cada año |
| Lo que cuesta al mes | `compromisos/logic/modelo.js` | `calcularCompromisoMensual(c, hoyISO)` | 0 en pausa o terminado hoy |
| La ficha | `compromisos/views/detalle.js` | `_htmlEtapas()` (`.ficha-fijo__etapas`, `#fijo-pausa-cada-anio`) | activo, en pausa o terminado; las fechas, plegadas en "Programar con fechas" |
| El alta | `compromisos/views/formularios.js`, `logic/modelo.js` | `_syncCuandoGastoFijo()` (`#gfijo-inicio`), `normalizarCompromiso()` | sin fechas desde PAU.1; `fechaFin` solo se escribe si viene |
| Las acciones | `compromisos/index.js` | `_cambiarEtapa()`, `fijo-saltar`, `fijo-pausar-ya`, `fijo-terminar`, `fijo-pausar`, `fijo-reactivar`, `fijo-quitar-pausa`, `fijo-fin`, `fijo-quitar-fin` | cada una con "Deshacer" |
| Por pagar | `compromisos/views/lista.js` | `g.pausados` en `_agruparPorUrgencia()`, `textoEtapaFijo()`, `_renderFila()` (`.porpagar-pagar--reanudar`) | grupo "En pausa" al final con "Reanudar"; no suma a lo que falta |
| El fijo dicho | `documentos/apartado.js` | `diaSinDecir()` | sin día: quincena 15, lo demás hoy |

**Riesgos**: una pausa no borra lo vencido antes de ella (se sigue debiendo, D2). Las deudas no se pausan. Cortar una pausa de cada año (reactivar o quitar) tiene que dejar sus veces pasadas como pausas de una sola vez: si no, lo de años anteriores vuelve a vencer.

**Cambios realizados**:

- 2026-12-18 ETP.1 (ADR 236 D1 a D7): pausas y último pago en el motor, la sección "Pausar o terminar" en la ficha y el grupo "En pausa".
- 2026-12-20 ETP.2 (ADR 236 D8 y D9): la pausa que se repite cada año y el último pago desde el alta.
- 2026-12-20 PRU.1: en el alta sin fecha de primer pago, el último no puede caer antes del próximo vencimiento (`primerPagoTrasElFin`).
- 2026-12-20 PAU.1 (ADR 252): el alta sin fechas, Pausar y Ya no lo pago en un toque, Reanudar desde la fila y el fijo dicho sin día.
- 2026-12-20 ADR 254 D2: "Pago automático" con interruptor también en lo que se cobra solo (antes "Se cobra solo a").

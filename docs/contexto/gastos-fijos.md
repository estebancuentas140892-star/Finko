# Ficha de contexto: Gastos fijos, sus etapas

> Revisado: 2026-12-18 (ETP.1).

> La vida de un gasto fijo en el tiempo: pausarlo, reactivarlo y su último pago. Nace aparte de [`gastos.md`](gastos.md), que ya pasaba el techo de 40 KB; el motor de vencimientos que comparten está allí (GAS.12, GAS.14). Reglas de uso en [`README.md`](README.md).

---

## Gastos fijos por etapas: pausar, reactivar y un último pago (ETP.1, ADR 235)

- **Objetivo**          : el pedido de Linay ([ADR 235](../DECISIONS/235-gastos-fijos-por-etapas.md)): pausar, saltar un pago, reactivar y ponerle un último pago a un fijo sin borrarlo.
- **Estado actual**     : ETP.1 cerrada (D1 a D7). Sigue ETP.2 ([`board/gastos.md`](../board/gastos.md)).
- **Verificado contra** : ETP.1 (2026-12-18).

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| El filtro del motor | `modules/infra/vencimientos.js` | `ocurrenciasEnMes()`, `pausasDelFijo()`, `etapaDelFijo()` | junto al filtro de `fechaInicio`; `_diasDelCiclo()` sigue crudo (lo usa `estadoDelFijoEnMes`) |
| Los valores nuevos | `compromisos/logic/etapas.js` | `pausasConNueva()`, `proximoPagoParaSaltar()`, `pausasAlReactivar()`, `pausasSinLa()`, `validarFechaFin()` | puro; las pausas que se tocan se juntan |
| Lo que cuesta al mes | `compromisos/logic/modelo.js` | `calcularCompromisoMensual(c, hoyISO)` | 0 en pausa o terminado hoy |
| La ficha | `compromisos/views/detalle.js` | `_htmlEtapas()` (`.ficha-fijo__etapas`) | sin "Registrar el pago" en pausa |
| Las acciones | `compromisos/index.js` | `_cambiarEtapa()`, `fijo-saltar`, `fijo-pausar`, `fijo-reactivar`, `fijo-quitar-pausa`, `fijo-fin`, `fijo-quitar-fin` | cada una con "Deshacer" |
| Por pagar | `compromisos/views/lista.js` | `g.pausados` en `_agruparPorUrgencia()`, `textoEtapaFijo()`, `_renderFijoItem()` | grupo "En pausa" al final; no suma a lo que falta |

**Riesgos**: una pausa no borra lo vencido antes de ella (se sigue debiendo, D2). Las deudas no se pausan.

**Cambios realizados**:

- 2026-12-18 ETP.1 (ADR 235 D1 a D7): pausas y último pago en el motor, la sección "Pausar o terminar" en la ficha y el grupo "En pausa".

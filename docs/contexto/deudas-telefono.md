# Ficha de contexto: Deudas en el teléfono

> Revisado: 2026-12-23.

> Las deudas en el celular ([ADR 283](../DECISIONS/283-deudas-dice-por-cual-empezar.md)).
>
> **Qué NO buscar acá:** los formularios, la tarjeta de crédito y el computador ([`deudas.md`](deudas.md)); los pagos fijos ([`fijos-telefono.md`](fijos-telefono.md)); el dinero que le deben a la persona ([`me-deben.md`](me-deben.md)).

- **Objetivo**       : saber qué pagar este mes y por cuál deuda empezar.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px), etapa 1.
- **Verificado contra**: ASP.1 (2026-12-23, SW v1055).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Cuánto baja un pago | `modules/infra/interes-deuda.js` | puro: `interesDelPago()`, `loQueBaja()`; lo usa todo el que paga o devuelve |
| Las cuentas | `modules/dominio/compromisos/logic/deudas-plan.js` | puro: `planDeDeudas()`, `queConviene()`, `comoVa()`, `cuotasDelMes()` |
| Cómo se dice | `modules/dominio/compromisos/deudas-textos.js` | puro |
| La lista | `modules/dominio/compromisos/views/deudas-telefono.js` | la llama `views/lista.js`; la tabla `_VE` dice qué ve cada nivel |
| Pagar, corregir, elegir, pasar | `modules/dominio/compromisos/acciones-deuda.js` | cada una devuelve `deshacer` |
| Las hojas | `modules/ui/recibo-deuda.js`, `modules/ui/deuda-vista.js` | `#modal-deuda` y su mini-hoja `#deuda-mini` |
| Estilos | `styles/deudas.css` | capa `captura` |

**Riesgos**:

- El saldo baja solo por `loQueBaja(gasto)`. Restar `monto` al pagar, editar o deshacer descuadra la deuda.
- El orden de la lista no es siempre el de la estrategia: lo vencido va primero (D2). "Acabas primero" sale de la simulación, no de la primera fila.
- El extra tiene como techo lo libre este mes: con poco dinero, el plan se ve sin abono de más.
- Una deuda abierta desde Mis cuentas usa la ficha anterior (cupo y avances), no `#modal-deuda`.
- Sin usura vigente no hay aviso del máximo: no es un fallo.

**Cambios pendientes**: ninguno. Una deuda o un abono se llenan desde el + ([`mano.md`](mano.md)).

**Cambios realizados**: 2026-12-22 DEU.3: la sección, el interés de cada pago y el orden según la estrategia (detalle en CHANGELOG). 2026-12-23 ASP.1: Principiante ve una frase y "Ver mi plan" (`htmlPlanCorto()`, `enUnaFrase()`).

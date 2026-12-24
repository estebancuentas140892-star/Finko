# Ficha de contexto: Regreso (volver después de varios días)

> Revisado: 2026-12-23 (ADR 295).

> La tarjeta "Qué bueno verte" de Inicio y la hoja "Ponte al día". Reglas de uso en [`README.md`](README.md).

- **Objetivo**          : que quien dejó Finko a medias vuelva sin culpa y quede al día en un minuto ([ADR 268](../DECISIONS/268-regreso-sin-regano.md)).
- **Estado actual**     : estable, solo en el teléfono.
- **Verificado contra** : ADR 295 (2026-12-23), a 320 y 390 px. Antes: REG.1 (2026-12-22, SW v1036), a 320, 360 y 390 px en los dos temas.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Cuándo sale | `modules/infra/regreso.js` | `regresoPendiente()`, `DIAS_REGRESO`, `DIAS_REGRESO_LARGO` |
| De qué cuenta sale cada pago y qué ajuste queda | `modules/infra/regreso.js` | `planDelRegreso()`, `fraseDelRegreso()` |
| El sueldo que debió llegar | `modules/infra/regreso.js` | `cobrosSinAnotar()` |
| La tarjeta, la hoja y el cierre | `modules/ui/regreso.js` | `htmlTarjetaRegreso()`, `htmlPonteAlDia()`, `htmlRegresoListo()` |
| Contenedores | `index.html` | `#panel-regreso`, `#modal-regreso` |
| Estilos | `styles/identidad.css` | bloque "REG.1 (ADR 268)" |
| Pruebas | `tests/unit/regreso.test.js`, `tests/e2e/regreso.test.js` | |

**Dependencias**: `pagosPendientesDelMes()` (mismo conjunto que Atención hoy), `gastoDePagoCompromiso()`, `ajustesSaldo` y `S.config.regresoVisto`. "Cuéntaselo a Finko" y el extracto se invocan por nombre (`gasto-elegir-forma`, `escanear-abrir`).

**Riesgos**

- El orden de `_guardar()` importa: primero los ingresos, después los pagos y al final el ajuste sobre el saldo que queda.
- Un ingreso que el saldo ya traía se guarda con `sinEfectoSaldo`; sin eso, la cuenta queda por encima de lo que la persona dijo.
- La fecha de un pago es la de su vencimiento. Con varias fechas atrasadas de un fijo, queda un pago por cada una y no se pregunta el día.
- Una colección nueva con registros de la persona se suma a `_COLECCIONES`, o Finko creerá que no anotó nada.
- El borrador vive en memoria.

**Cambios pendientes**: ninguno.

**Cambios realizados**: 2026-12-22 REG.1. 2026-12-23 [ADR 295](../DECISIONS/295-errores-pequenos-de-la-revision.md) D4 y D5: cada pago en su día, la pregunta del sueldo, y la tarjeta sale aunque haya un solo gasto.

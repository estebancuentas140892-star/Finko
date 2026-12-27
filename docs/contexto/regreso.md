# Ficha de contexto: Regreso (volver después de varios días)

> Revisado: 2026-12-27 (ADR 341).

> La ventana "Qué bueno verte" y la hoja "Ponte al día". Reglas de uso en [`README.md`](README.md).

- **Objetivo**          : que quien dejó Finko a medias vuelva sin culpa y quede al día en un minuto ([ADR 268](../DECISIONS/268-regreso-sin-regano.md)).
- **Estado actual**     : estable, solo en el teléfono.
- **Verificado contra** : ADR 337 (2026-12-27, SW v1122), a 320, 393 y 430 px, en claro y oscuro, con la letra al 130 %.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Cuándo sale | `modules/infra/regreso.js` | `regresoPendiente()`, `regresoDesde()`, `DIAS_REGRESO`, `DIAS_REGRESO_LARGO` |
| De qué cuenta sale cada pago y qué ajuste queda | `modules/infra/regreso.js` | `planDelRegreso()`, `fraseDelRegreso()` |
| El sueldo que debió llegar | `modules/infra/regreso.js` | `cobrosSinAnotar()` |
| La ventana, y cuándo se abre | `modules/ui/regreso.js`, `bootstrap.js` (`_gatesTrasCandado()`) | `htmlVerte()`, `saludarAlVolver()` |
| "Sigue donde ibas", la hoja y el cierre | `modules/ui/regreso.js` | `htmlTarjetaRegreso()`, `htmlPonteAlDia()`, `htmlRegresoListo()` |
| Contenedores | `index.html` | `#modal-verte`, `#panel-regreso`, `#modal-regreso` |
| Estilos | `styles/identidad.css` | bloque "REG.1 (ADR 268)" |
| Pruebas | `tests/unit/regreso.test.js`, `tests/e2e/regreso.test.js` | |

**Dependencias**: `pagosPendientesDelMes()` (mismo conjunto que Atención hoy), `gastoDePagoCompromiso()`, `ajustesSaldo` y `S.config.regresoVisto` con `regresoDesde` (ADR 341). "Cuéntaselo a Finko" y el extracto se invocan por nombre (`gasto-elegir-forma`, `escanear-abrir`).

**Riesgos**

- El orden de `_guardar()` importa: primero los ingresos, después los pagos y al final el ajuste sobre el saldo que queda.
- Un ingreso que el saldo ya traía se guarda con `sinEfectoSaldo`; sin eso, la cuenta queda por encima de lo que la persona dijo.
- La fecha de un pago es la de su vencimiento. Con varias fechas atrasadas de un fijo, queda un pago por cada una y no se pregunta el día.
- Una colección nueva con registros de la persona se suma a `_COLECCIONES`, o Finko creerá que no anotó nada.
- El borrador y la hoja a medias viven en memoria.
- Una prueba con registros de hace cinco días o más abre la ventana en Inicio y tapa lo demás: sembrar algo reciente o `config.regresoVisto`.

**Cambios pendientes**: ninguno.

**Cambios realizados**: 2026-12-27 REG.3 ([ADR 341](../DECISIONS/341-que-bueno-verte-hasta-ponerse-al-dia.md)): vuelve cada día hasta "Listo". 2026-12-27 REG.2 ([ADR 337](../DECISIONS/337-que-bueno-verte-en-una-ventana.md)): el saludo pasa a una ventana. 2026-12-22 REG.1. 2026-12-23 [ADR 295](../DECISIONS/295-errores-pequenos-de-la-revision.md) D4 y D5: cada pago en su día, la pregunta del sueldo, y la tarjeta sale aunque haya un solo gasto.

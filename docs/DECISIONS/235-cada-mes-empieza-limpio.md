# ADR 235 - Cada mes empieza limpio: los ingresos de una vez y el reloj del mes

**Estado:** Aceptada. D1 a D3 aplicadas en MES.1 (2026-12-18, SW v964).
**Fecha:** 2026-12-18
**Autores:** la persona que usa Finko (pedido: en diciembre seguían apareciendo sus ingresos de noviembre; quiere que al empezar cada mes se vea solo lo del mes, y lo anterior en Movimientos; delegó las decisiones de detalle); Claude Opus 5.5 (diseño e implementación).
**Relación:** **Acota** el [ADR 098](098-finko-movil-2-primera-entrega.md) D7: la lista de ingresos de una vez de Mis cuentas ya no es "completa en escritorio", es la del mes. **Desarrolla** el [ADR 069](069-bloque-gastos-en-la-barra-movil.md) D8 (el reloj del bloque Gastos). Sin cambio de schema (`fk_v1` sigue en v60).

---

## Contexto

"Tu ingreso" en Mis cuentas listaba **todos** los ingresos de una vez, de cualquier mes. Era el único lugar de la app donde lo de meses pasados seguía a la vista sin pedirlo: Gastos, Por pagar y Límites ya van por mes.

Además, el mes del bloque Gastos se fijaba una sola vez, al primer render. En el teléfono la app instalada queda abierta días enteros: si pasaba del 30 de noviembre al 1 de diciembre sin cerrarse, el bloque seguía en noviembre, y lo pintado no cambiaba hasta que la persona tocara algo.

## Decisiones

### D1. "Tu ingreso" muestra solo los ingresos de una vez del mes en curso

`puntualesDelMes()` (puro, `tesoreria/logic/ingresos.js`) los parte en los del mes y el número de los anteriores. Lo fechado en un mes futuro cuenta como del mes: no es historia.

- Con meses anteriores, al pie va "Ver meses anteriores en Movimientos" (`ingresos-ver-historial`, el mismo filtro de ingresos), en los dos anchos. En el teléfono cubre también a los que pasan de 5.
- Sin meses anteriores, sigue el "Ver los N en Movimientos" del ADR 098 D7, solo en el teléfono.
- Con solo ingresos de meses pasados, "Tu ingreso" no dice que no hay ingresos: el vacío mira todos.

Los ingresos fijos no cambian: son reglas, no movimientos de un mes.

Rechazadas:

- Una pestaña o un selector de mes en Mis cuentas: duplica lo que Movimientos ya hace con su buscador y su filtro.
- Esconder también lo del mes pasado durante los primeros días del mes: una regla más que explicar, y Movimientos lo da en un toque.

### D2. El reloj del bloque Gastos vuelve solo al mes corriente cuando cambia el calendario

`infra/mes-bloque.js` recuerda en qué mes del calendario se fijó. Si el calendario ya está en otro, el bloque vuelve al mes corriente, aunque la persona hubiera elegido otro mes a mano. Dentro del mismo mes, lo que eligió se respeta.

### D3. Al volver a la app en otro mes, se repinta todo

`vigilarCambioDeMes(renderAll)` (en `bootstrap.js`) escucha `visibilitychange` y `pageshow`; si el mes cambió desde la última vez, llama a `renderAll()` una sola vez.

Rechazada: un temporizador que despierte a medianoche. Gasta batería con la app oculta, y el navegador lo congela igual en segundo plano.

## Consecuencias

- Un ingreso de una vez registrado el 30 deja de verse en Mis cuentas el 1. Sigue en Movimientos, en Análisis y en el saldo de su cuenta.
- La distribución del ingreso no cambia: el salario del 30 de noviembre se sigue repartiendo en diciembre, porque es el dinero con el que se vive ese mes.

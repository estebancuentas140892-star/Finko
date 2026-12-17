# ADR 224 - Valores al día: lo que cambia con el tiempo, sin escribirlo

**Estado:** Aceptada. Aplicada en IND.1 (2026-12-17). D4 lo decide el [ADR 225](225-inflacion-y-usura-al-dia.md) (base en IND.2a; usura automática en IND.2b; la inflación no se muestra mientras no haya API, y sin respaldo a mano).
**Fecha:** 2026-12-17
**Autores:** el pedido del usuario (2026-12-16: "si seguimos absteniéndonos tanto a implementar cosas que le faciliten al usuario no tener que estar modificando tantas cosas [...] la idea de integrar las APIs es a lo que se realiza cambios constantemente, como el precio del dólar"); Claude Opus 5.5 (implementación).
**Relación:** **Extiende** el [ADR 223](223-integraciones-por-una-sola-puerta.md): toda consulta sigue por `infra/fuentes.js` y el mismo interruptor. **Extiende** el [ADR 222](222-gastos-en-cualquier-moneda.md): la TRM que usan los fijos en dólares es la misma que se muestra. **Propone reabrir** el [ADR 004](004-eliminar-tasa-usura.md) (ver D4). Respeta las reglas 2, 3, 9, 10 y 12 de `CLAUDE.md`. Sin migración.

---

## Contexto

El informe de integraciones dejó la inflación como constante anual, la usura fuera por el ADR 004 y el dólar solo para quien tiene fijos en otra moneda. El usuario pidió lo contrario: que los valores que cambian cada cierto tiempo se mantengan solos, para que la persona no tenga que corregirlos.

## Decisión

### D1. `infra/indicadores.js`: un solo lugar decide qué valor se pone al día

`actualizarIndicadores()` corre al abrir la app y al volver la conexión, sin frenar el arranque y sin lanzar nunca. Las secciones solo leen lo guardado. Cada valor tiene respaldo: lo último guardado o la constante con fecha de `core/constants.js`.

### D2. El dólar de hoy para todos

La TRM del Banco de la República (por Frankfurter, proveedor `BANREP`) se pide una vez al día aunque no haya fijos en dólares, por `cotizaciones.js`: la misma cotización que usan los fijos, sin copia. El pedido lleva solo el código de la moneda. Se lee con `dolarHoy()`.

### D3. El salario mínimo se pone al día solo

Al abrir, un ingreso "Salario mínimo" cuyo monto es exactamente el que Finko le puso con los valores de un año anterior (con o sin auxilio, para su frecuencia) pasa al del año vigente y se avisa una vez. Un monto escrito a mano no se toca. Lo ya recibido no cambia. La fuente sigue siendo el decreto anual en `LEGAL_POR_ANIO`: no hay API oficial del salario mínimo y una tabla con su decreto es más confiable que cualquier tercero.

### D4. Inflación y tasa de usura automáticas (pendiente)

Siguiente paso de IND.1: la inflación (variación anual del IPC, mensual) para la rentabilidad real de Inversiones, y la tasa de usura (certificación mensual de la Superfinanciera) para avisar una deuda por encima del tope legal, desde datos.gov.co o las series del Banco de la República, con la constante como respaldo. Con una fuente automática desaparece el costo de mantenimiento que motivó el ADR 004; reabrirlo se dice aquí y se decide con el usuario antes de aplicarlo. Falta verificar el formato y el CORS de esas fuentes desde un entorno con acceso a ellas.

### D5. Ajustes, "Valores al día"

La sección "Tasas de cambio" del ADR 223 D2 pasa a "Valores al día": el dólar de hoy con su fecha y fuente, el salario mínimo del año y el interruptor ("Consultar estos valores en internet", mismo `S.config.serviciosExternos`). En el teléfono, la fila dice el dólar de hoy o "Consultas apagadas".

## Alternativas rechazadas

- **Pedir el dólar al abrir Ajustes:** cada componente consultaría por su cuenta; el usuario lo prohibió en el pedido del ADR 223.
- **Una copia aparte de la TRM en `S.config.indicadores`:** duplicaría la cotización USD que ya guardan los fijos.
- **Actualizar cualquier ingreso con el porcentaje del aumento:** un salario de $3.000.000 no sube por decreto; solo el salario mínimo exacto.

## Consecuencias

- **Positivas:** el dólar del día visible y al día para todos; en enero, el salario mínimo cambia sin que nadie lo edite.
- **Negativas:** una consulta diaria a Frankfurter por dispositivo, también para quien no usa otra moneda. Los tests E2E bloquean Frankfurter en el navegador (`--host-resolver-rules`) para no consultarla en cada prueba.
- **Riesgo:** si la persona escribió a mano un monto igual al del salario mínimo de un año anterior, Finko lo toma por salario mínimo y lo sube; el aviso lo hace visible.

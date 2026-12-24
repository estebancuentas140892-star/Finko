# ADR 253 - Finko llena y la persona corrige: lo que no se dijo sale con un valor sensato

**Estado:** Aceptada y aplicada (2026-12-20, SW v1011).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("la idea es que la persona no llene datos y solo cambie, cuando la app no haya entendido bien lo que se le pidió"; "así quedará en todo, siempre y cuando sea necesario"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Extiende** el [ADR 248](248-de-lo-dicho-a-la-factura-en-un-paso.md) (de lo dicho a la factura; D3 ya lo hizo con el gasto) al ingreso fijo y a la deuda nueva. **Supera** la regla del [ADR 243](243-cuentale-a-finko-en-cada-apartado.md) D2 "lo que no se reconoce queda en null: el formulario lo pregunta" para esos dos apartados. El gasto fijo dicho lo resuelve el ADR 252 (pausar y reanudar, gastos fijos) con la misma función `diaSinDecir()`. No toca el ADN ni el modelo: sin migración.

---

## Contexto

Al contarle a Finko "me pagan el sueldo cada quincena" la factura del ingreso salía sin día y el formulario preguntaba el día; "me pagan 2 millones al mes" preguntaba el tipo; "me llega la pensión" preguntaba cada cuánto aunque la colilla ya decía "Cada mes". En las deudas, "le debo 300 mil a mi mamá" preguntaba cómo le vas a pagar, y "saqué un préstamo en Bancolombia de 5 millones a 24 cuotas" preguntaba la cuota y el día. Cada pregunta es un dato que la persona tiene que llenar en vez de corregir.

## Decisión

### D1. El ingreso fijo dicho sale completo

- Sin tipo: Salario, con nombre "Sueldo" (el ingreso que se repite más común).
- Sin cada cuánto: cada mes.
- Sin día: `diaSinDecir(frecuencia, hoy, { finDeMes })`. Cada quincena es el 15 (la factura lo lee "el 15 y el 30"); el sueldo o la pensión de cada mes, el 30; lo demás, el día de hoy.

### D2. La deuda nueva dicha sale completa

- Con una entidad: sin tipo, Libre inversión. Sin cuota, lo que se debe entre las cuotas, redondeado hacia arriba a mil; sin cuotas, 12. Sin día, el de hoy. Una cuota dicha no inventa cuotas.
- Con una persona: sin relación, "Otro". Sin cuota ni día, "Cuando pueda" (`forma: 'cuando'`); con cuota o día, "Una cuota cada mes" con el día de hoy si no se dijo.

### D3. Lo dicho manda y todo se puede cambiar

Lo que la frase dice siempre gana. Lo que Finko pone va en la colilla y en la factura como cualquier otro dato, y se cambia tocándolo. Nada se guarda sin confirmar. Lo que no se puede deducir (con qué entidad, a quién se le debe, cuánto) sigue preguntándose.

**Alternativas descartadas:** dejar el valor vacío y marcarlo para revisar (la persona igual tiene que escribirlo); preguntar todo en una sola pantalla (sigue siendo llenar); calcular la cuota con interés (no se sabe la tasa, y una tasa supuesta engaña más que la división simple, que la persona corrige con su extracto).

## Consecuencias

- `documentos/apartado.js`: `diaSinDecir()` (pura, exportada) y `apartadoDelDictado({ hoy })`. La deuda trae `forma`.
- `documentos/view.js`: la colilla dice "El 15 y el 30 de cada mes" en la quincena y "Cómo le pagas: Cuando pueda".
- `compromisos/index.js`: `_nuevaDeudaConDatos` marca la forma dicha.
- La cuota calculada no lleva interés: en un crédito real es más alta. La persona la corrige en la factura.

## Pruebas

- Unitarias (`apartado.test.js`, "lo que no se dijo sale lleno para corregir"): `diaSinDecir`, el ingreso fijo (quincena, sueldo sin tipo, pensión, arriendo, día dicho), la deuda con entidad (cuota calculada, 12 cuotas, cuota dicha) y con persona ("Cuando pueda", cuota con día de hoy).
- E2E (`dictado-apartados.test.js`): la deuda con mamá abre en la factura y se guarda; el sueldo de cada quincena abre la factura con el día 15 y se guarda Quincenal.

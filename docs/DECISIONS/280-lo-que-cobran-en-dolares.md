# ADR 280: Lo que cobran en otra moneda se cuenta en pesos, y al final vale lo que cobró el banco

> Estado: Aceptado
> Fecha: 2026-12-22
> Amplía: [222](222-gastos-en-cualquier-moneda.md), [275](275-una-sola-pantalla-para-anotar.md), [276](276-dia-a-dia-por-piezas.md), [277](277-fijos-se-pagan-contandolo.md) y [279](279-fijo-o-del-dia-a-dia.md). Solo el teléfono.

## Contexto

"ChatGPT US$20" pedía los pesos antes de guardar, y un fijo en dólares se veía como "USD 20" en una lista en pesos: nadie sabía cuánto le iba a costar. El valor exacto solo se conoce cuando el banco cobra.

## Decisión

### D1. Los pesos van en grande; la otra moneda explica de dónde salen

"Cerca de $35.000" y debajo "USD 10, con el dólar a $3.500 de hoy". Las cuentas y los totales siguen siempre en pesos. "TRM" solo se dice en Avanzado, con su explicación.

### D2. En Registrar no se pregunta: se calcula

Un gasto se guarda con los pesos calculados y `cobroEstimado: true`. "Poner lo que cobró el banco" lo corrige cuando la persona quiera y quita la marca. Si la frase, el mensaje o la factura ya dicen los pesos, valen esos.

### D3. La tasa se pide sola y su falta no frena

Se consulta una vez por moneda al abrir la pantalla. Con una tasa vieja se usa y se dice de qué día es. Sin ninguna, un gasto pide los pesos y un fijo nuevo se guarda sin ellos: se calculan cuando se sepa. Nunca hay una tasa de respaldo escrita en el código.

### D4. Pagar un fijo en otra moneda pregunta "¿Cuánto te cobraron?"

Con el estimado puesto: si coincide, es un toque. De la cuenta sale lo que cobró el banco. El fijo conserva su valor en su moneda y su tasa de referencia. Un valor muy lejos del estimado (más de 1,5 veces o menos de 0,6) se pide revisar una vez; el segundo toque lo acepta.

### D5. Lo pagado no cambia si el dólar sube o baja

Cada gasto guarda `moneda`, `montoOriginal`, `montoEstimado` y la tasa de ese día. El recibo muestra a cómo salió; en Avanzado, cuánto cobró el banco por encima de la TRM.

### D6. La moneda viaja con el gasto

Pasar a Fijos crea el fijo en su moneda y "Era solo esta vez" la conserva (sustituye el límite del 279). Un fijo en pesos pasa a otra moneda desde Corregir, y al revés.

### D7. "Cada 15" es cada quincena

Se toma así y se corrige con un toque. "Cada 15 de mes" sigue siendo el día 15.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Seguir pidiendo los pesos antes de guardar | La persona no los sabe hasta que llega el cobro |
| Recalcular lo pagado con la tasa de hoy | Cambia cifras y saldos ya cerrados |
| Cuentas en dólares | Pide cambiar todos los totales, y casi nadie las tiene |
| Una tasa fija de respaldo | Contradice la regla 12 del proyecto |

## Límites

- Un ingreso y una compra a cuotas en otra moneda todavía piden los pesos.
- No se ofrece otra moneda en arriendo, administración, servicios públicos, internet ni celular.
- El computador conserva su hoja de cobro del ADR 222.

## Cómo se verifica

`tests/unit/cobro-otra-moneda.test.js`, `tests/e2e/anotar.test.js` y `tests/e2e/fijos-telefono.test.js` ("en dólares").

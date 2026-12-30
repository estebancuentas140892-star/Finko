# Cuenta de ahorros y cuenta corriente

> **Para qué sirve este archivo:** en qué se diferencian, qué hace Finko hoy con cada una y qué falta. Lo pidió Esteban el 2026-12-30. **Estado:** comprobado; Esteban escogió la forma ese día y falta el sobregiro. Nada está programado.

**La tarjeta débito no es otra cuenta:** es la forma de usar el dinero de una cuenta de ahorros o corriente. En Finko va una sola tarjeta por cuenta, y no se agrega aparte.

## 1. En qué se diferencian

| | Ahorros | Corriente | Fuente |
|---|---|---|---|
| Para qué | guardar y usar el dinero | mover dinero seguido, también con cheques | [BBVA](https://www.bbva.com.co/personas/blog/educacion-financiera/cuentas/diferencia-cuenta-ahorros-y-corriente.html) |
| Si se acaba el dinero | BBVA: el sobregiro no aplica | el banco puede prestar: se llama **sobregiro**. No está obligado y depende de cada persona | BBVA; [Superfinanciera](https://www.superfinanciera.gov.co/publicaciones/18690/normativaconceptos-y-jurisprudencia-conceptoshistorico-doctrina-y-conceptos-anteriores-superintendencias-bancaria-y-de-valores-doctrina-y-conceptos-financieros-indice-generalsobregiro-18690/) |
| Qué cuesta ese préstamo | | intereses. Se debe desde el día siguiente, salvo que el banco acuerde otra cosa. BBVA da hasta 7 días de gracia, según el saldo promedio | Superfinanciera; [BBVA](https://www.bbva.com.co/personas/productos/cuentas/corriente/tradicional.html); [reglamento del Banco Popular](https://www.bancopopular.com.co/wps/wcm/connect/bancopopular/1bace7ff-a088-416e-be4e-a54dbc11f6bf/Reglamento-Universal-de-Productos-y-Servicios-Persona-Natural-011025.pdf?MOD=AJPERES&CVID=pCw8FIK), cláusula 23 |
| Intereses a favor | sí: por ley, una tasa mínima con cualquier saldo | casi nunca. Hay excepciones: una de BBVA paga desde $1.000.000 | [Superfinanciera](https://www.superfinanciera.gov.co/preguntas-frecuentes/9/9-cuentas-y-depositos-electronicos/) (Ley 1793 de 2016); [BBVA](https://www.bbva.com.co/personas/productos/premium/cuentas/corriente/con-intereses.html) |
| 4x1000 | una puede estar exenta, hasta 350 UVT al mes | lo paga: la exención de 350 UVT nombra ahorros, depósitos electrónicos y tarjetas prepago, no corrientes | artículo 879, numeral 1, citado por la [DIAN](https://www.dian.gov.co/atencionciudadano/contactenos/Annimos%20PQRS/2026DP000009450.pdf) |
| Entre cuentas propias | desde 2027 no se paga | igual | [ADR 403](../../DECISIONS/403-entre-cuentas-propias-no-hay-4x1000.md) |
| Cheques | no es lo habitual | sí, si la persona pide chequera | BBVA; [Bancolombia](https://www.bancolombia.com/personas/productos/cuentas/corriente) |
| Cuota de manejo | depende del banco y del plan | depende del banco y del plan. En el Popular, $19.000, según el convenio | [tarifario 2027 del Popular](https://www.bancopopular.com.co/wps/wcm/connect/bancopopular/57ef2648-fdb7-435d-b803-055931d9805d/Tarifario-2027.pdf?MOD=AJPERES&CVID=q9CztKI) |

**Sin comprobar:** cuánto cobra hoy cada banco por el sobregiro, y si alguno lo permite en ahorros. No se escribe en la app.

## 2. La app de hoy, revisada en el código

**Está bien:**

- Pregunta si es de ahorros o corriente, y lo dice en la tarjeta.
- La corriente dice "Lo paga" en el 4x1000, y no pregunta si es exenta (`regimenGMF()`, `infra/gmf.js`).
- La cuota de manejo se agrega en las dos.

**Falta o está mal:**

1. **No existe el sobregiro.** Ninguna cuenta baja de $0 ([ADR 163](../../DECISIONS/163-ninguna-cuenta-por-debajo-de-cero.md)). Quien lo usa de verdad no puede anotarlo.
2. **Una corriente de un banco que no está en la lista** queda como "Otro": Finko le pregunta si es exenta del 4x1000 y no debería (`TIPOS_POR_CLASE.otro`, `core/constants.js`). Riesgo: si dice que sí, no se lo descuenta. Arreglo: sumar "Corriente" a "Otro".

## 3. Lo que propone Claude, falta su visto

- **El sobregiro, solo en una corriente y solo si la persona dice que lo tiene.** Al crearla: "¿Tu banco te deja usar más de lo que tienes?": "Sí", "No" o "No sé, lo miro después". Si dice que sí, cuánto.
- **Es dinero prestado:** nunca suma a "Tienes" ni a "Puedes gastar". Al usarlo, la cuenta queda en $0 y dice cuánto debe.
- Lo que entre a la cuenta paga primero el sobregiro.
- Sin sobregiro, todo sigue como hoy: no baja de $0. Es una excepción al ADR 163, y necesita su sí.

## 4. El dibujo

![Ahorros y corriente](../../aprobado/mis-cuentas-ahorros-y-corriente.jpg)

**Lo que escogió Esteban** (2026-12-30): **dos caras,** como la de crédito, con "Mi dinero" y "Mi cuenta".

- **Mi dinero:** cuánto tiene y su llave.
- **Mi cuenta:** el 4x1000, la cuota de manejo, el cupo de sobregiro si es corriente y "¿Qué me cobra esta cuenta?".
- Si falta un dato, el botón lo dice: "Falta 1 dato".

**Propone Claude, falta su visto:** "¿Qué me cobra esta cuenta?", igual que en la de crédito, y una billetera digital sin chip, porque no es una tarjeta.

**Descartado:** todo a la vista en una sola cara, y la palabra "Débito" en lugar del chip.

Cómo rehacer las imágenes: [README](README.md).

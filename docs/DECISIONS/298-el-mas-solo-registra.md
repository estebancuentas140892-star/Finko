# ADR 298 - En el teléfono, el + solo registra: lo que ya existe se paga en su sección

**Estado:** Aceptada y aplicada (2026-12-24, MANO.5).
**Fecha:** 2026-12-24
**Autores:** pedido directo del usuario. Claude Opus 5.6 (propuesta e implementación).
**Relación:** **supera** la D2 y la D4 del [293](293-el-mas-pregunta-lo-de-la-seccion.md) (pagar antes que crear; el + de una deuda o un pago fijo ya elegido), **cambia** lo que va debajo de la caja en Fijos y Deudas (293 D1) y cómo se lee ahí una frase (293 D3). **Supera** la D4 del [288](288-un-solo-formulario-desde-el-mas.md), salvo en el fondo. **Extiende** al + la D4 del [289](289-la-seccion-no-repite-el-mas.md): actuar sobre algo que ya existe no es agregar.

---

## Contexto

El + de Fijos abría en "pagar el que falta" y el de Deudas, en "abonar". "Llenar a mano" ofrecía además dinero para una meta o una reserva y "Me pagaron". Todo eso ya se hace en cada sección con un toque, así que había dos lugares para lo mismo y la pregunta del + se volvía larga.

El usuario lo dijo así: el + es para llenar los datos de un registro, a mano, por voz o con el lector; pagar está en cada apartado.

## Decisión

### D1. Tres lugares, tres oficios

| Lugar | Para qué |
|---|---|
| **Inicio** | Alerta de lo importante y lleva a donde se resuelve |
| **Cada sección y apartado** | Guarda el historial de lo que se hizo ahí. En ella se paga, se abona, se aporta, se cobra y se corrige |
| **El +** | Llena los datos de un registro nuevo, que queda en el historial de su sección |

Es el criterio para todo lo que se diseñe después. Vive en [DISENO](../DISENO.md), sección 4.

### D2. El + no ofrece nada que mueva algo que ya existe

- **Fijos:** qué se quiere crear (servicio, suscripción, arriendo, otro).
- **Deudas:** a quién se le debe.
- **Metas, Reservas y Me deben:** directo lo nuevo, sin preguntar antes cuál de las dos.
- **Dentro de una deuda o de un pago fijo** abierto, el + es el de su sección. Pagar o abonar ese está en la misma hoja.

**Excepción, el fondo:** "Guardar" y "Sacar" siguen. Sacar del fondo no existe en ningún otro lugar de la app; cuando esté en su sección, sale del +.

### D3. Si se dice, se escribe o se sube un pago, no se pierde

El + no lo ofrece, pero lo entiende. Lo que cambia es que ya no supone que algo se pagó:

| En el + de Fijos o de Deudas | Qué hace Finko |
|---|---|
| "Pagué la luz", un comprobante o el mensaje del banco | Lo marca en el pago que ya existe, sin crear otro |
| "Luz 95 mil" o la factura de la luz | Guarda cuánto llegó, **sin pagarla** |
| "Internet, 120 mil cada 6" o una factura de algo que no está | Un pago fijo nuevo, lleno |
| Una factura con varios servicios | Guarda el valor de cada uno; el que falta se crea. Nada se paga |
| "Aboné 200 mil a Davivienda" | El abono a esa deuda |
| "Un crédito de 5 millones a 24 cuotas" | Una deuda nueva, aunque la persona tenga tarjeta |
| Un papel que no dice las cuotas | La deuda sin cuotas: Finko no las supone |

### D4. Lo que no cambia

"Apunte rápido" en Inicio, Día a día, Límites, el computador, y pagar desde el detalle de un pago fijo, con su factura.

## Lo que se aparta del lienzo

El lienzo aprobado dibuja "Pagar" y "Abonar" primero en el + de Fijos y Deudas, y el + de un detalle con la cuota puesta. Se corrige en el siguiente pedido ([correcciones](../relevo/correcciones-del-lienzo.md), "El + solo registra").

## Alternativas rechazadas

- **No reconocer un pago dicho en el +.** La persona que escribe "pagué la luz" terminaría con dos Luz o con un gasto suelto.
- **Llevarla a la sección a pagarlo.** Ya lo dijo: pedirle que lo repita es hacerle llenar datos.
- **Un botón "Ya la pagué" junto a "Guardar el valor".** Vuelve a poner pagar dentro del +.
- **Quitar también "Sacar" del fondo.** Hoy dejaría a la persona sin cómo sacarlo.
- **Dar una pantalla propia a Ahorro, Mis cuentas y Me deben.** Tiene sentido con este reparto, pero necesita su diseño.

## Consecuencias

- Pagar lo que falta queda a un toque en Fijos y en "Por resolver" de Inicio, no en el +.
- Salen del código los tipos `metas-aporte` y `apartados-aporte`. Aportar sigue en cada meta y reserva.
- Una segunda opción nueva en el + (`caminos` en `mano-tipos.js`) solo se justifica si no hay otro lugar donde hacerlo.
- Si parte de una factura con varios servicios ya estaba pagada, se guarda como pago: corrige lo anotado.

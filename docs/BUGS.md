# Registro de errores

> Revisado: 2026-12-24 (quedan seis errores de la revisión de la app como tres personas y tres nuevos).

**Para qué sirve este archivo**

- Guarda los errores **verificados** contra el código: archivo, función y línea.
- Una sospecha sin verificar no va aquí: es una tarjeta de investigación en [`BOARD.md`](BOARD.md).
- Al solucionar un error, se **borra** de aquí y el arreglo queda en el [`CHANGELOG.md`](CHANGELOG.md) con su ID.

**Error que se repite: fechas fijas en los tests**

- **Síntoma:** un test se pone rojo según el día en que se corre, casi siempre a principio de mes.
- **Causa:** fechas escritas a mano, o un día calculado con `% 28`.
- **Regla:** derivar las fechas del reloj y **fijar el reloj** (`vi.setSystemTime`) cuando el test mide una distancia exacta.
- Ha pasado 5 veces (3 el 2026-08-01 y 2 el 2026-10-16).

---

## Cómo registrar un error

```markdown
### BUG-NNN - <título corto>
- Estado    : pendiente | en proceso | solucionado
- Prioridad : alta | media | baja
- Problema  : qué se ve mal, con pasos para reproducirlo
- Causa     : causa raíz, si ya se identificó (si no, "sin investigar")
- Archivo   : ruta completa desde la raíz del proyecto
- Función   : función, componente o módulo afectado
- Líneas    : rango aproximado
- Secciones : secciones de la app afectadas
```

- Numerar `BUG-001`, `BUG-002`... de forma consecutiva.
- No reutilizar un número aunque su error se haya borrado. El último usado es `BUG-055`.

---

## Pendientes

Vistos en la app con datos inventados y confirmados en el código el 2026-12-23 (revisión como tres personas). Ninguno tiene dueño: Esteban elige cuáles se hacen y en qué orden.

### BUG-041 - "Te faltan" en Inicio no cuenta el ingreso que llega antes del pago
- Estado    : pendiente
- Prioridad : alta
- Problema  : Ingreso quincenal el 15 y el 30, hoy día 10: Inicio dice "Te faltan $74.500 para tus pagos hasta el 31" y Calendario "Te queda en diciembre $1.656.200".
- Causa     : la cuenta suma los pagos hasta fin de mes y ningún ingreso. Corregirlo cambia los ADR 230, 270 y 286: necesita ADR.
- Archivo   : `modules/infra/estado-obligacion.js`, `modules/infra/inicio.js`
- Función   : `cuantoPuedesGastar()`
- Líneas    : 269
- Secciones : Inicio, Calendario, Anotar

### BUG-044 - La salud de tu dinero cambia de extremo a extremo al empezar el mes
- Estado    : pendiente
- Prioridad : alta
- Problema  : El día 2, sin gastos en el mes, Liquidez marca 0 y Control 100. Con un gasto de $2.500 pasan a 100 y 0.
- Causa     : divide por lo gastado en el mes en curso.
- Archivo   : `modules/dominio/analisis/logic.js`
- Función   : `calcularScoreSalud()`
- Líneas    : 327-400
- Secciones : Análisis

### BUG-046 - Invertir desde una cuenta no deja fila en Movimientos
- Estado    : pendiente
- Prioridad : media
- Problema  : Registrar una inversión que salió de una cuenta baja el saldo y Movimientos no lo explica (R-HF2 del ADR 091).
- Causa     : no hay una fuente `movimientosDesdeInversiones()`.
- Archivo   : `modules/dominio/movimientos/logic.js`, `modules/dominio/inversiones/index.js`
- Función   : fuentes del registro
- Líneas    : 257-491
- Secciones : Movimientos, Inversión

### BUG-047 - Un CDT vencido no avisa
- Estado    : pendiente
- Prioridad : media
- Problema  : Al día siguiente de vencer, la fila sigue en "vence el 10 de feb", e Inicio y Calendario no lo nombran. La única salida es eliminarlo.
- Causa     : `fechaVencimientoInversion()` solo la usan las vistas de Inversión.
- Archivo   : `modules/dominio/inversiones/logic.js`
- Función   : `fechaVencimientoInversion()`
- Líneas    : 591
- Secciones : Inversión, Inicio, Calendario

### BUG-051 - Retirar del cajero suma a otra cuenta, y Distribuir ignora la cuenta de un fijo
- Estado    : pendiente
- Prioridad : media
- Problema  : "retiré 200 mil del cajero de Bancolombia" llega a Nequi, no a Efectivo. Y Distribuir paga un fijo desde la cuenta del ingreso aunque el fijo tenga otra elegida.
- Causa     : el formulario no recibe `retiro` y toma la primera cuenta distinta; `distribucion.js` no lee `cuentaPagoId`.
- Archivo   : `modules/ui/mano.js`, `modules/ui/mano-datos.js`, `modules/dominio/tesoreria/acciones/distribucion.js`
- Función   : `_completar()`, `deLaAnotacion()`
- Líneas    : 89-91, 366-376
- Secciones : Anotar, Mis cuentas, Fijos

### BUG-052 - El plan de deudas cree que la cuota de la tarjeta sube para siempre
- Estado    : pendiente
- Prioridad : media
- Problema  : una compra a cuotas sube la cuota de la tarjeta, y el plan promete terminar antes de lo real. Era la segunda parte del BUG-043; va con el diseño nuevo de la tarjeta.
- Causa     : el plan toma `cuotaMensual` de hoy para todos los meses, sin ver cuándo termina cada compra.
- Archivo   : `modules/dominio/compromisos/logic/estrategia.js`, `motor-deudas.js` y `deudas-plan.js`, en la misma carpeta
- Función   : `simularPagoDeuda()` y las que le pasan `cuotaMensual`
- Líneas    : 33, 81-101 y 53
- Secciones : Deudas

### BUG-053 - "Almuerzo con Bancolombia" va a la tarjeta si también hay una de ese banco
- Estado    : pendiente
- Prioridad : media
- Problema  : con la cuenta Bancolombia y la tarjeta "Visa Bancolombia", "gasté 30 mil en almuerzo con Bancolombia" sube la deuda de la tarjeta. Se ve antes de guardar y se puede cambiar.
- Causa     : la tarjeta se busca por cualquier palabra de su nombre y gana sobre la cuenta (ADR 244 D1).
- Archivo   : `modules/dominio/documentos/dictado.js`, `modules/dominio/documentos/entender.js`
- Función   : `tarjetaDelDictado()`, `_enPesos()`
- Líneas    : 696, 446
- Secciones : Anotar, Deudas

### BUG-054 - "Debo 2 millones de la tarjeta de crédito" se guarda como un gasto
- Estado    : pendiente
- Prioridad : media
- Problema  : con una tarjeta en Finko, le suma $2.000.000 como compra; sin tarjeta, los descuenta de una cuenta. "Me aprobaron una tarjeta de crédito de 2 millones" hace lo mismo.
- Causa     : "tarjeta de crédito" cuenta como medio de pago y eso manda sobre "debo".
- Archivo   : `modules/dominio/documentos/apartado.js`
- Función   : `apartadoDelDictado()`, regla 2
- Líneas    : 559
- Secciones : Anotar, Deudas

### BUG-055 - El mensaje del banco por pagar la tarjeta queda como un gasto
- Estado    : pendiente
- Prioridad : media
- Problema  : pegar "Bancolombia le informa pago de Tarjeta de Credito por $250.000" fuera de Deudas propone el gasto "Tarjeta De Credito": sale de la cuenta y la deuda no baja. Dentro de Deudas sí es un abono.
- Causa     : lo leído de un mensaje solo se mira como abono si la sección es Deudas; no pasa por `pagoDeTarjeta()`.
- Archivo   : `modules/ui/anotar.js`
- Función   : la que lee el mensaje pegado, y `_abonoDeLoLeido()`
- Líneas    : 760-796
- Secciones : Anotar, Deudas

# Registro de errores - Finko Claude

> Revisado: 2026-12-23 (entran BUG-040 a BUG-051, de la revisión de la app como tres personas).

> Errores detectados durante el desarrollo, con toda la información necesaria para resolverlos sin tener que volver a buscar dónde están.
> Al solucionarse, el error se **elimina** de este archivo y el fix queda documentado en [`CHANGELOG.md`](CHANGELOG.md) con referencia al ID.
> Solo entra lo **verificado** contra el código (archivo, función, línea). Una sospecha no es un error: es una tarjeta de investigación en [`BOARD.md`](BOARD.md).
> Última actualización: 2026-10-17 (iniciativa HF, [ADR 091](DECISIONS/091-un-hecho-financiero-se-informa-una-vez.md)): entran BUG-029 a BUG-031; HF.0a cierra BUG-028, HF.0b cierra BUG-030 y abre BUG-032, HF.0h cierra BUG-032; entran BUG-033 y BUG-034 (Distribuir no identifica qué ocurrencias acredita); HF.0c cierra BUG-029; HF.0i cierra BUG-033 y BUG-034; HF.0d cierra BUG-031; HF.0e cierra BUG-025. 2026-10-18: el banco de perfiles de HF.0f encuentra BUG-035 a BUG-038, cada uno con su caso mínimo en `tests/integration/perfiles-reversas.test.js`; se cierra BUG-037. 2026-11-04: se cierran BUG-035, BUG-036 y BUG-038 (5c97b98). 2026-11-13: entra BUG-039 (poda del tablero, [ADR 138](DECISIONS/138-la-poda-del-tablero-del-13-de-noviembre.md)) y se cierra el mismo día. **1 abierto.**
>
> **Patrón recurrente que conviene vigilar (cerrado 3 veces el 2026-08-01 y 2 el 2026-10-16, BUG-028 y un test de Inversión):** tests con **fechas fijas** o con un día derivado a módulo 28 se ponen rojos según el día en que se corran, casi siempre los primeros días del mes. La regla es derivar las fechas del reloj, y **fijar el reloj** (`vi.setSystemTime`) cuando el test afirma una distancia exacta o necesita un día ya pasado dentro del mes.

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

Numerar `BUG-001`, `BUG-002`... de forma consecutiva y sin reutilizar números aunque un error se elimine.

---

## Pendientes

Vistos en la app con datos inventados y confirmados en el código el 2026-12-23 (revisión como tres personas). Falta que Esteban elija cuáles se hacen y en qué orden.

### BUG-040 - Una reserva o una meta completa deja de contar en lo que tienes
- Estado    : pendiente
- Prioridad : alta
- Problema  : Completar una reserva que no se repite la saca de Reservas; completar una meta la pasa a "Cumplidas". En las dos, Análisis baja "Lo que tienes" por ese monto, aunque el dinero ya salió de la cuenta. Al pagar lo que era, la cuenta baja otra vez.
- Causa     : `calcularActivos()` suma solo las activas, y completa cuenta como inactiva. Es el riesgo 7 del [ADR 091](DECISIONS/091-un-hecho-financiero-se-informa-una-vez.md).
- Archivo   : `modules/dominio/analisis/logic.js`, `modules/dominio/apartados/logic.js`, `modules/dominio/metas/logic.js`
- Función   : `calcularActivos()`, `apartadosActivos()`, `metasActivas()`
- Líneas    : 95-112, 138, 49
- Secciones : Análisis, Reservas, Metas

### BUG-041 - "Te faltan" en Inicio no cuenta el ingreso que llega antes del pago
- Estado    : pendiente
- Prioridad : alta
- Problema  : Ingreso quincenal el 15 y el 30, hoy día 10: Inicio dice "Te faltan $74.500 para tus pagos hasta el 31" y Calendario "Te queda en diciembre $1.656.200".
- Causa     : la cuenta suma los pagos hasta fin de mes y ningún ingreso. Corregirlo cambia los ADR 230, 270 y 286: necesita ADR.
- Archivo   : `modules/infra/estado-obligacion.js`, `modules/infra/inicio.js`
- Función   : `cuantoPuedesGastar()`
- Líneas    : 269
- Secciones : Inicio, Calendario, Anotar

### BUG-042 - "Pagué la tarjeta de crédito" se guarda como compra con la tarjeta
- Estado    : pendiente
- Prioridad : alta
- Problema  : "pagué la tarjeta de crédito 250 mil" sube la deuda $250.000 en vez de bajarla. "pagué la tarjeta 250 mil" queda como "Gasto sin nombre". Con el nombre ("pagué nubank") sí es un abono.
- Causa     : `_CON_TARJETA` toma "tarjeta de credito" suelto como medio de pago.
- Archivo   : `modules/dominio/documentos/dictado.js`
- Función   : `_CON_TARJETA`
- Líneas    : 625
- Secciones : Anotar, Deudas

### BUG-043 - Comprar con la tarjeta después de pagarla marca vencido el pago del mes
- Estado    : pendiente
- Prioridad : alta
- Problema  : Cuota de $180.000 pagada con $250.000 el 16; el 22, una compra de $90.000 con la tarjeta. Inicio dice "El pago mínimo de la tarjeta venció el miércoles 16", $20.000.
- Causa     : la compra sube `cuotaMensual` enseguida, y lo pagado este mes se compara contra la cuota nueva. El plan de deudas usa esa misma cuota para siempre y promete terminar antes.
- Archivo   : `modules/dominio/gastos/index.js`, `modules/dominio/compromisos/logic/abonos.js`
- Función   : `_ajustarCuotaMensual()`, `estadoPagoMes()`
- Líneas    : 1075-1080, 230-242
- Secciones : Inicio, Calendario, Deudas, Más

### BUG-044 - La salud de tu dinero cambia de extremo a extremo al empezar el mes
- Estado    : pendiente
- Prioridad : alta
- Problema  : El día 2, sin gastos en el mes, Liquidez marca 0 y Control 100. Con un gasto de $2.500 pasan a 100 y 0.
- Causa     : divide por lo gastado en el mes en curso.
- Archivo   : `modules/dominio/analisis/logic.js`
- Función   : `calcularScoreSalud()`
- Líneas    : 327-400
- Secciones : Análisis

### BUG-045 - "Ponte al día" guarda un pago vencido con la fecha de hoy
- Estado    : pendiente
- Prioridad : alta
- Problema  : Un arriendo del 26 de diciembre, marcado como pagado el 4 de enero, queda en enero. El sueldo que faltaba queda como ajuste de saldo.
- Causa     : `fecha: hoy()` al crear el pago; no pregunta por los ingresos esperados.
- Archivo   : `modules/ui/regreso.js`
- Función   : al guardar los pagos
- Líneas    : 240-256
- Secciones : Inicio, Análisis, Fijos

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

### BUG-048 - La compra con tarjeta resta dos veces en Movimientos y en Más
- Estado    : pendiente
- Prioridad : media
- Problema  : El neto del mes resta la compra y también el pago de la tarjeta. El informe en PDF la cuenta una vez.
- Causa     : las dos sumas toman la compra con tarjeta (`consumoTC`) como salida de dinero.
- Archivo   : `modules/dominio/movimientos/logic.js`, `modules/ui/menu-mas.js`
- Función   : `sumaDeMovimientos()`, `gastosDelMes()`
- Líneas    : 765, 37
- Secciones : Movimientos, Más

### BUG-049 - "Qué bueno verte" queda tapada con un solo gasto anotado
- Estado    : pendiente
- Prioridad : alta
- Problema  : Con un gasto y 12 días sin entrar, Inicio sigue en "Tu primer gasto". Con dos gastos la bienvenida sí sale.
- Causa     : la regla de los primeros pasos (ADR 271) oculta todo lo demás de Inicio, también la tarjeta del ADR 268.
- Archivo   : `styles/inicio.css`, `modules/ui/primeros-pasos.js`
- Función   : `#sec-dash[data-llegada]`, `llegada()`
- Líneas    : 455
- Secciones : Inicio

### BUG-050 - Escritorio dice "sin actividad" de deudas pagadas este mes
- Estado    : pendiente
- Prioridad : baja
- Problema  : "2 deudas llevan tiempo sin actividad" al lado de "Pagado este mes".
- Causa     : solo mira la fecha de creación de la deuda, nunca los pagos.
- Archivo   : `modules/dominio/compromisos/logic/alertas.js`
- Función   : `detectarDeudasDurmiendo()`
- Líneas    : 154-190
- Secciones : Por pagar (escritorio)

### BUG-051 - Retirar del cajero suma a otra cuenta, y Distribuir ignora la cuenta de un fijo
- Estado    : pendiente
- Prioridad : media
- Problema  : "retiré 200 mil del cajero de Bancolombia" llega a Nequi, no a Efectivo. Y Distribuir paga un fijo desde la cuenta del ingreso aunque el fijo tenga otra elegida.
- Causa     : el formulario no recibe `retiro` y toma la primera cuenta distinta; `distribucion.js` no lee `cuentaPagoId`.
- Archivo   : `modules/ui/mano.js`, `modules/ui/mano-datos.js`, `modules/dominio/tesoreria/acciones/distribucion.js`
- Función   : `_completar()`, `deLaAnotacion()`
- Líneas    : 89-91, 366-376
- Secciones : Anotar, Mis cuentas, Fijos

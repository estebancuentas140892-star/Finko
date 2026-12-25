# Registro de errores

> Revisado: 2026-12-25 (ocho abiertos: tres de anotar, dos de Inversión, uno del plan de deudas, uno de Distribuir y uno de los casos al límite).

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
- No reutilizar un número aunque su error se haya borrado. El último usado es `BUG-066`.

---

## Pendientes

Vistos en la app con datos inventados y confirmados en el código el 2026-12-23 (revisión como tres personas). Ninguno tiene dueño: Esteban elige cuáles se hacen y en qué orden.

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

### BUG-052 - El plan de deudas cree que la cuota de la tarjeta sube para siempre
- Estado    : pendiente
- Prioridad : media
- Problema  : una compra a cuotas sube la cuota de la tarjeta, y el plan promete terminar antes de lo real. Era la segunda parte del BUG-043; va con el diseño nuevo de la tarjeta.
- Causa     : el plan toma `cuotaMensual` de hoy para todos los meses, sin ver cuándo termina cada compra.
- Archivo   : `modules/dominio/compromisos/logic/estrategia.js`, `motor-deudas.js` y `deudas-plan.js`, en la misma carpeta
- Función   : `simularPagoDeuda()` y las que le pasan `cuotaMensual`
- Líneas    : 33, 81-101 y 53
- Secciones : Deudas

### BUG-057 - "Con tarjeta de crédito", con dos tarjetas, sale de una cuenta
- Estado    : pendiente
- Prioridad : media
- Problema  : con dos tarjetas en Finko, "almuerzo 30 mil con tarjeta de crédito" descuenta de la cuenta de siempre. Se ve antes de guardar y se puede cambiar. Con una sola tarjeta va bien.
- Causa     : no elige entre dos (ADR 244 D1), y en vez de preguntar pone la cuenta de siempre.
- Archivo   : `modules/dominio/documentos/entender.js`, `modules/ui/mano.js`
- Función   : `_enPesos()`, y la de "Apunte rápido" que pone la cuenta dicha
- Secciones : Anotar, Deudas

### BUG-060 - "Tarjeta Davivienda, 800 mil" en el + de Deudas se guarda como un crédito
- Estado    : pendiente
- Prioridad : media
- Problema  : en el + de Deudas, una tarjeta dicha con su valor queda como crédito de un banco, así que no sirve para pagar con ella ni avisa si ya está. En Inicio, "debo 800 mil de la tarjeta" va bien. Va con el diseño nuevo de la tarjeta.
- Causa     : sin "debo" no se reconoce como tarjeta, y queda "Libre inversión".
- Archivo   : `modules/dominio/documentos/apartado.js`
- Función   : `apartadoDelDictado()`, `categoria` de la deuda
- Líneas    : 537-539
- Secciones : Anotar, Deudas

### BUG-063 - Distribuir paga un fijo con otra cuenta
- Estado    : pendiente. Lo decide el usuario: cambia el [ADR 018](DECISIONS/018-asistente-distribuir-ingreso.md) (R2), que saca todo de la cuenta del ingreso
- Prioridad : media
- Problema  : "Distribuir mi ingreso" paga los fijos marcados desde la cuenta donde llegó el sueldo, aunque el fijo se pague con otra o el banco lo descuente solo de otra. Pagarlo desde su ficha sí usa la suya.
- Causa     : el ADR 018 es anterior a la cuenta de cada fijo (ADR 277): `_aplicarNecesidad()` no lee `cuentaPagoId` ni `cuentaDebitoId`.
- Archivo   : `modules/dominio/tesoreria/acciones/distribucion.js`
- Función   : `_aplicarNecesidad()`, `_confirmarDistribucion()`
- Líneas    : 877-887, 1073
- Secciones : Mis cuentas, Fijos. Va con el diseño nuevo de Mis cuentas, que redibuja Distribuir

### BUG-065 - "Saqué 100 mil de la meta" se entiende como un retiro del cajero
- Estado    : pendiente
- Prioridad : baja
- Problema  : sacar de una meta, una reserva, una inversión o un fondo de afuera (pensiones, empleados), dicho con una frase, propone pasar el dinero de una cuenta a Efectivo. Se ve antes de guardar.
- Causa     : `_RETIRO` calza con "saqué" sin mirar de dónde, y esas partes no tienen un formulario para sacar.
- Archivo   : `modules/dominio/documentos/entender.js`
- Función   : `otraParteDicha()`
- Líneas    : 258-300
- Secciones : Anotar, Ahorro. Va con el diseño nuevo de Ahorro, que dibuja cómo se saca

### BUG-066 - Un valor muy grande o un nombre pegado se sale de su sitio
- Estado    : pendiente
- Prioridad : media
- Problema  : en el teléfono, con 10 cifras ($9.850.000.002) la cifra de arriba se parte en dos renglones en Mis cuentas, Metas y Calendario, y se corta en Me deben y Análisis. Con 12 también se corta en Reservas, Inversión y las piezas de Día a día. Un nombre sin espacios se sale en "Qué pagar primero" (Deudas) y en la fila de Calendario. Inicio, Fijos y Límites aguantan. Visto a 320, 360 y 393 px, en los tres niveles.
- Causa     : esas cifras no llevan `data-cabe`, así que `cifra-que-cabe.js` no las achica; y esos dos textos no llevan `overflow-wrap: anywhere`.
- Archivo   : `modules/dominio/tesoreria/views/cuentas.js:129`, `metas/view.js:200`, `agenda/telefono.js:125`, `apartados/view.js:145`, `inversiones/detalle.js:189`, `analisis/telefono.js:1168`, `personales/telefono.js:168`, `gastos/dia.js:89`
- Función   : la cifra de arriba de cada sección. La regla: [`contexto/telefonos.md`](contexto/telefonos.md), "Casos al límite"
- Líneas    : las de cada archivo
- Secciones : Mis cuentas, Metas, Reservas, Inversión, Me deben, Calendario, Análisis, Deudas, Día a día

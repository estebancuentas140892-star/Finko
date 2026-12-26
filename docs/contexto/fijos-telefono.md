# Ficha de contexto: Fijos en el teléfono

> Revisado: 2026-12-26.

> Los pagos fijos en el celular ([ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md), con la forma del [312](../DECISIONS/312-fijos-se-escoge-en-vez-de-escribir.md)) y la factura con varios servicios ([278](../DECISIONS/278-una-factura-con-varios-servicios.md)).
>
> **Qué NO buscar acá:** pausas, etapas y último pago ([`gastos-fijos.md`](gastos-fijos.md)); el motor de vencimientos y el computador ([`gastos.md`](gastos.md)); la pantalla de anotar ([`anotar.md`](anotar.md)).

- **Objetivo**       : ver cuánto falta este mes y pagar sin llenar nada.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px).
- **Verificado contra**: BAN.1 (2026-12-26, SW v1092).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Las cuentas | `modules/dominio/compromisos/logic/fijos-mes.js` | puro: `fijosDelMes()`, `situacionDelPago()`, `cambiosDeCuando()`, `fondoQueUsa()` |
| Cómo se dice | `modules/dominio/compromisos/fijos-textos.js` | puro: artículo, fechas y cada cuánto |
| La lista | `modules/dominio/compromisos/views/fijos.js` | la llama `views/lista.js` en el lente de fijos. `_tarjeta()`, lo que toca; `_renglon()`, lo demás |
| Pagar, corregir, crear | `modules/dominio/compromisos/acciones-fijo.js` | cada una devuelve `deshacer` |
| Las hojas | `modules/ui/recibo-fijo.js`, `modules/ui/fijo-vista.js` | `#modal-fijo` y su mini-hoja `#fijo-mini` |
| Escoger al crear | `modules/ui/mano-cual.js`, `modules/ui/cuadricula.js` | qué se ofrece, y la cuadrícula con "5 más" y los grupos recogidos; la cuadrícula sirve para cualquier lista de logos |
| Qué empresa cobra qué | `modules/infra/marcas.js` (`empresasDelPago`), `modules/infra/servicios-publicos.js` | el orden de los más usados, en `MAS_USADOS` (`core/constants.js`) |
| El nombre como se escribió | `modules/infra/nombre-escrito.js` | puro: `nombreArreglado()` y `servicioParecido()` |
| Contarlo | `modules/ui/anotar-fijo.js` | las pantallas de pago fijo dentro de `anotar.js` |
| A cuál corresponde | `modules/dominio/documentos/pago-dicho.js` | puro: `pagoDicho()` por frase, `pagoLeido()` por factura o mensaje |
| Varios servicios | `modules/ui/reparto.js`, `reparto-vista.js`, `anotar-reparto.js` | el reparto y guardarlo, su HTML y sus toques dentro de `anotar.js` |
| Leer cada servicio | `modules/dominio/documentos/servicios.js` | puro: solo si suman el total |
| A cuál fijo va cada parte | `modules/dominio/compromisos/logic/reparto.js` | puro |
| De un lado al otro | `modules/ui/pasar-a-fijos.js` | [ADR 279](../DECISIONS/279-fijo-o-del-dia-a-dia.md); guarda con `pasarGastoAFijo()` y `pasarFijoAGasto()` |
| El contrato del arriendo | `modules/infra/arriendo.js`, `fijo-vista.js` (`htmlContrato`) | [ADR 297](../DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md); la ficha "Contrato", su hoja y la nota del tope cerca de la fecha |
| En otra moneda | `modules/infra/cobro-textos.js`, `modules/ui/en-moneda.js` | [ADR 280](../DECISIONS/280-lo-que-cobran-en-dolares.md); `pagarFijo({ enMoneda })` guarda la tasa en el pago, nunca en el fijo |
| Estilos | `styles/fijos.css`, `styles/reparto.css` | capa `captura` |

**Riesgos**

- El logo de la empresa sale de `infra/fila-pago.js` y va con `aria-hidden` ([ADR 281](../DECISIONS/281-el-logo-de-la-empresa.md)); con iniciales suma letras al `textContent`.
- La empresa de un fijo se lee solo con `marcaDePago()`: el nombre va antes que `marcaId`, porque se puede corregir.
- `escogido` recuerda lo que se tocó en la cuadrícula: si el nombre sigue siendo ese, su categoría manda. Sin él, el nombre es de la persona y no se le vuelve a preguntar.
- La cuadrícula deja en la página los dos estados de un grupo lleno: buscar un logo solo en `:not([hidden])`.
- `factura` de un fijo es la que llegó y falta pagar. Su foto cuenta como usada (`fichasSueltas()`), y al pagar pasa al gasto.
- `montoVariable` sin valor significa "según la categoría": no convertirlo a `false` al guardar.
- `anotar.js` marca `firme` cuando la persona elige el tipo a mano; sin eso, "Pagué el arriendo" vuelve a ser el fijo.
- Un pago repartido entre cuentas comparte `operacionId`: contarlo con `pagosHechos()`, nunca con `gastos.length`.
- Un fijo con `dentroDe` está inactivo pero no archivado: vuelve si se borra el que lo reúne (`soltarLosDeAdentro()`).
- `corregirPago()` rehace el gasto: lo que cuelgue de él (`cobro`, `servicios`, la moneda y su tasa) hay que volverlo a poner.
- Los avisos de Finko solo salen al abrir la app: ningún texto debe prometer una fecha de aviso.
- Un gasto pasado a Fijos conserva su `id` y guarda su categoría en `eraGasto`: es el mismo registro, no uno nuevo.
- `fechaInicio` de un fijo que nace pagado sale de `elQueCubre()`: con la fecha de hoy, ese pago cubriría el mes que viene.
- El tope del arriendo sale de lo último que se pagó antes de la fecha (`pagadoAntesDe()`), no del valor anotado: si el valor ya cambió, el tope no crece con él.

**Cambios pendientes**: ninguno.

**Cambios realizados**: 2026-12-22 FIJ.1: la sección (detalle en CHANGELOG). 2026-12-22 FIJ.2: la factura con varios servicios. 2026-12-22 FIJ.3: pasar un gasto a Fijos y al revés. 2026-12-22 MON.3: otra moneda en pesos. 2026-12-22 REG.3: contar un pago pasa al botón Registrar. 2026-12-23: el logo sigue al nombre corregido. 2026-12-24 ARR.1: la ficha del contrato del arriendo y su tope. 2026-12-26 FIJ.4: el estilo nuevo, escoger al crear y la factura que espera.

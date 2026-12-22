# Ficha de contexto: Fijos en el teléfono

> Revisado: 2026-12-22.

> Los pagos fijos en el celular ([ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md)).
>
> **Qué NO buscar acá:** pausas, etapas y último pago ([`gastos-fijos.md`](gastos-fijos.md)); el motor de vencimientos y el computador ([`gastos.md`](gastos.md)); la pantalla de anotar ([`anotar.md`](anotar.md)).

- **Objetivo**       : ver cuánto falta este mes y pagar sin llenar nada.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px).
- **Verificado contra**: FIJ.1 (2026-12-22, SW v1046).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Las cuentas | `modules/dominio/compromisos/logic/fijos-mes.js` | puro: `fijosDelMes()`, `situacionDelPago()`, `cambiosDeCuando()`, `fondoQueUsa()` |
| Cómo se dice | `modules/dominio/compromisos/fijos-textos.js` | puro: artículo, fechas y cada cuánto |
| La lista | `modules/dominio/compromisos/views/fijos.js` | la llama `views/lista.js` en el lente de fijos |
| Pagar, corregir, crear | `modules/dominio/compromisos/acciones-fijo.js` | cada una devuelve `deshacer` |
| Las hojas | `modules/ui/recibo-fijo.js`, `modules/ui/fijo-vista.js` | `#modal-fijo` y su mini-hoja `#fijo-mini` |
| Contarlo | `modules/ui/anotar-fijo.js` | las pantallas de pago fijo dentro de `anotar.js` |
| A cuál corresponde | `modules/dominio/documentos/pago-dicho.js` | puro: `pagoDicho()` por frase, `pagoLeido()` por factura o mensaje |
| Estilos | `styles/fijos.css` | capa `captura` |

**Riesgos**

- `montoVariable` sin valor significa "según la categoría": no convertirlo a `false` al guardar.
- `anotar.js` marca `firme` cuando la persona elige el tipo a mano; sin eso, "Pagué el arriendo" vuelve a ser el fijo.
- Un pago repartido entre cuentas comparte `operacionId`: contarlo con `pagosHechos()`, nunca con `gastos.length`.
- Los avisos de Finko solo salen al abrir la app: ningún texto debe prometer una fecha de aviso.

**Cambios pendientes**: la factura con varios servicios; pasar un gasto del día a día a Fijos.

**Cambios realizados**: 2026-12-22 FIJ.1: la sección (detalle en CHANGELOG).

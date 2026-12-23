# Ficha de contexto: "¿Qué anotamos?" (Registrar en el teléfono)

> Revisado: 2026-12-23.

> La pantalla única para anotar en el celular ([ADR 275](../DECISIONS/275-una-sola-pantalla-para-anotar.md)).
>
> **Qué NO buscar acá:** el motor del lector y la hoja de voz de Fijos, Deudas y Por pagar ([`documentos.md`](documentos.md)); el formulario completo del gasto ([`gastos-registro.md`](gastos-registro.md)); Registrar en el computador ([`captura.md`](captura.md)).

- **Objetivo**       : contar algo como salga, ver qué entendió Finko, corregir lo que esté mal y guardar.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px). El computador conserva su hoja de tejas.
- **Verificado contra**: REG.2 (2026-12-22, SW v1044) y REG.3 (SW v1051).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| La puerta | `modules/ui/anotar-puerta.js` | envuelve las acciones que abrían la hoja anterior; en el teléfono carga `anotar.js` a demanda |
| La pantalla | `modules/ui/anotar.js` | estado `_e` (texto, tipo elegido, correcciones, archivo leído), `_pantalla*` decide qué se ve y `_guardar*` guarda |
| Lo que se pinta | `modules/ui/anotar-vista.js`, `styles/anotar.css` | la capa es `captura`, para ganarle a la mini-hoja |
| Qué propone y qué revisa | `modules/ui/anotar-datos.js` | puro: lo repetido, la cuenta de siempre, no alcanza, ya anotado, límite |
| Las clases de cosas | `modules/ui/anotar-tipos.js` | título y ejemplos; lo que no se guarda aquí se termina en [`mano.md`](mano.md) |
| Entender | `modules/dominio/documentos/entender.js` | puro: frase a lista de anotaciones, sobre `dictado.js` y `apartado.js` |
| Nombres cortos | `modules/infra/marcas.js` | `nombreDelServicio()` y `servicioPorNombre()`. Un nombre corto nuevo va en `MARCAS`: `aliases`, o `aSolas` si también es otra cosa ([ADR 291](../DECISIONS/291-el-servicio-por-su-nombre-corto.md)) |
| Pagos fijos | `modules/ui/anotar-fijo.js`, `documentos/pago-dicho.js` | pagar uno que existe o crear uno ([`fijos-telefono.md`](fijos-telefono.md)) |
| ¿Lo pagas cada mes? | `modules/infra/suele-ser-fijo.js` | puro: qué nombres suenan a fijo. La respuesta vive en `_e.cadaMes` y `_e.antes` guarda cómo volver |
| En otra moneda | `modules/infra/cobro-textos.js`, `modules/ui/en-moneda.js` | [ADR 280](../DECISIONS/280-lo-que-cobran-en-dolares.md): el estimado y cómo se dice; "¿Cuánto te cobraron?" y "¿En qué moneda?", también en los recibos |
| Colilla | `modules/dominio/documentos/colilla.js` | puro: neto, ganado, descuentos y fecha |
| Oír | `modules/ui/voz.js` | la comparte la hoja de dictar |
| Llenar un formulario | `modules/ui/formulario-sabido.js` | `ponerSabido(form, valores)` antes de abrirlo |

**Reglas de uso**

- En el teléfono ninguna sección lleva su propia caja de voz o foto: el botón central abre esta pantalla y sugiere lo de la sección ([ADR 282](../DECISIONS/282-registrar-es-la-puerta-para-contar.md) y [288](../DECISIONS/288-un-solo-formulario-desde-el-mas.md)).
- Guardar pasa siempre por la función del dominio (`anotarGastos`, `anotarIngreso`, `anotarPagoPersonal`, `anotarDelExtracto`): devuelven `deshacer`.
- Lo corregido a mano se guarda aparte de lo leído: seguir escribiendo no borra una corrección.
- `bancoNuevo` en un gasto solo avisa; en un ingreso crea la cuenta al guardar.

**Riesgos**

- Un valor en otra moneda llega con `monto: null`, `moneda` y `montoOriginal`: nunca pasar `montoOriginal` como pesos. `_enPesos()` lo calcula en `a.enMoneda`; antes de copiar `a` al estado, `_sinEstimado()`, o el estimado pasa por lo que cobraron.
- `_pintar()` reemplaza el HTML. Repintar en un `change` se come el toque que sacó a la persona del campo: por eso el valor espera `ESPERA_TOQUE`.
- En iPhone la voz puede fallar con la app instalada: queda escribir, y el micrófono del teclado.

**Cambios pendientes**: un ingreso y una compra a cuotas en otra moneda (hoy piden los pesos); repartir una factura en varias categorías; probar voz y cámara en un iPhone y un Android reales.

**Cambios realizados**: 2026-12-22 REG.2: la pantalla (detalle en CHANGELOG). 2026-12-22 FIJ.3: "¿Lo pagas cada mes?". 2026-12-22 MON.3: otra moneda. 2026-12-23 MANO.1: "Llenar a mano" en lugar de las tejas. 2026-12-23 MK.7: nombres cortos.

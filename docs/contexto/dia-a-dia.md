# Ficha de contexto: Día a día en el teléfono

> Revisado: 2026-12-29.

> La portada de Gastos en el celular ([ADR 276](../DECISIONS/276-dia-a-dia-por-piezas.md), forma del [310](../DECISIONS/310-dia-a-dia-con-el-estilo-nuevo.md) los dos cuadros del [317](../DECISIONS/317-dia-a-dia-en-dos-cuadros.md) y su forma del [327](../DECISIONS/327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md)).
>
> **Qué NO buscar acá:** las otras pestañas y Día a día en el computador ([`gastos.md`](gastos.md)); el formulario completo ([`gastos-registro.md`](gastos-registro.md)); anotar uno nuevo ([`anotar.md`](anotar.md)).

- **Objetivo**       : ver de un vistazo en qué se va el dinero y corregir un gasto sin formulario.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px).
- **Verificado contra**: MANO.10 (2026-12-29, SW v1177).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Las cuentas | `modules/dominio/gastos/dia-datos.js` | puro: `piezasDelMes()`, `acomodo()`, `semanasDelDia()`, `ritmoDelMes()`, `limiteDeLaCategoria()` |
| Lo que se pinta | `modules/dominio/gastos/dia.js` | `htmlArriba()` (la cifra y los cuadros) y `htmlAbajo()` (lo del cuadro abierto); los llama `view.js` en vez de lo del computador |
| Qué cuadro está abierto | `dia.js`: `abrirCuadro()`, `pedirCuadro()` y `entrarADia()` | en memoria. Las acciones `dia-cuadro` y `gastos-ver-en-que`, en `gastos/index.js`; lo anotado con el + pasa por `ui/quedo-en.js` |
| Lo que se abre | `modules/ui/recibo-gasto.js` | una hoja (`#modal-dia`) para la categoría, "Otras", el mes y corregir un gasto; tocar un gasto abre su factura ([`mano.md`](mano.md)), y Corregir llega acá. Las hojas pequeñas salen de `anotar-vista.js` |
| Lo que ya se repitió | `gastos/logic.js` `repetidos()`; se avisa en Inicio ([`por-resolver.md`](por-resolver.md)) | pasarlo o decir que no: `modules/ui/pasar-a-fijos.js` ([ADR 279](../DECISIONS/279-fijo-o-del-dia-a-dia.md)) |
| Guardar y borrar | `modules/dominio/gastos/index.js` | `corregirGasto(id, cambios)` y `borrarGasto(id)`; las dos devuelven `deshacer` |
| Los meses | `infra/mes-bloque.js`: `htmlOpcionMes()` y `htmlMeses()` | la misma lista en Día a día, Fijos y Límites |
| Los cuadros y la barra de secciones | `infra/cuadros.js` `htmlCuadros()` y `styles/piezas-metal.css` | sirven para cualquier sección; los colores, en `--cuadro-*` |
| Estilos | `styles/dia.css` | capa `captura`; también el ámbar de Límites y `.dia-tarjeta`, que usan las hojas de Límites |

**Riesgos**

- El banco de un gasto va junto al valor, no sobre el dibujo ([ADR 353](../DECISIONS/353-las-categorias-con-grosor.md) D6).
- El logo de la empresa sale de `infra/fila-pago.js` y va con `aria-hidden` ([ADR 281](../DECISIONS/281-el-logo-de-la-empresa.md)); con iniciales suma letras al `textContent`.
- `cobroEstimado` dice que `monto` se calculó con la tasa: cualquier otro valor lo quita ([ADR 280](../DECISIONS/280-lo-que-cobran-en-dolares.md) D2).
- `_pintarDia` no toca el DOM si el HTML no cambió: así la animación de entrada no se repite en cada `renderAll`. Las piezas crecen al abrir su cuadro.
- Un enlace que deba abrir "En qué se va" necesita `data-action="gastos-ver-en-que"`: `#gast` solo abre Historial.
- `irAMesDelBloque()` solo cambia el mes: quien la llame debe llamar `renderAll()`.
- `gasto-detalle` se envuelve en el teléfono y abre la factura; con `data-desde="movimientos"`, solo si es del día a día.
- `.con-mini` en un overlay trae los estilos de la hoja pequeña: sin esa clase sale sin forma.
- `.dia-piezas` recorta sus esquinas (`overflow: clip`): una pieza no puede llevar sombra ni foco por fuera.
- `.dia-tarjeta` lleva su etiqueta en el selector (`:is(div, ul)`) porque `.con-mini ul` le quitaba el espacio; una variante necesita dos clases.
- `.dia-ritmo` ya no es de esta ventana: la usan Fijos y Deudas.
- Un límite pasado usa `--fk-pz-limite-paso` (ámbar), nunca el rojo de lo vencido.

**Cambios pendientes**: guardar los productos de una factura para listarlos en el recibo.

**Cambios realizados**: 2026-12-22 DIA.1: la pantalla y el recibo (detalle en CHANGELOG). 2026-12-22 FIJ.3: la tarjeta y "Pasar a Fijos". 2026-12-22 MON.3: el recibo de un gasto en otra moneda. 2026-12-25 DIA.2: el estilo nuevo, los sellos y corregir con "Deshacer". 2026-12-26 DIA.3: los dos cuadros. 2026-12-27 DIA.4: los cuadros sobre el borde y la barra de metal. 2026-12-29 MANO.10: tocar un gasto abre su factura.

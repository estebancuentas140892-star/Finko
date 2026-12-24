# Ficha de contexto: Papel y teclado en Gastos

> Revisado: 2026-12-20 (ADR 254).

> Ver reglas de uso y plantilla en [`README.md`](README.md). El motor (`ui/preguntas.js`, modo `data-papel`) vive en [`captura.md`](captura.md); el papel de la deuda, en [`deudas.md`](deudas.md). Esta ficha junta lo de cada formulario de Gastos que pasa a papel y teclado con el [ADR 209](../DECISIONS/209-un-papel-para-cada-operacion.md).

---

## Un papel para cada operación (GAS.20, ADR 209)

- **Objetivo**          : llevar papel y teclado a los nueve formularios de Gastos (la "Propuesta 3" del lienzo "Finko · Formularios de deuda"): cada operación con su sello, su color, su cifra y sus renglones; una pregunta abajo y el papel que crece arriba.
- **Estado actual**     : GAS.20a (el motor y las deudas), GAS.20b (el gasto fijo), GAS.20c (abonar), GAS.20d (el límite y los gastos hormiga), GAS.20e (el nuevo gasto), GAS.20f (pagar un fijo y pagar varios) y GAS.20g (las fichas del gasto y de la deuda) cerradas: GAS.20 completa.
- **Verificado contra** : GAS.20g (2026-12-01).

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| El papel del fijo | `modules/dominio/compromisos/views/formularios.js` | `_htmlPapelFijo()`, `htmlSePagaPapel()`, `htmlCifraPapel(…, { caret, sufijo })` | renglones `#gfijo-papel-monto`, `-que`, `-cat`, `-cuando` y la teja `#gfijo-papel-teja` |
| Quién pinta el papel del fijo | `modules/dominio/compromisos/index.js` | `_pintarPapelFijo(form)` | corre con cada `change`, `input`, el ícono de la categoría nueva y `preguntas:ir`; decide si el primer renglón dice la empresa (`data-papel-de="empresa"`) o la categoría (`"que nueva"`) |
| La teja ancha | `modules/ui/tejas.js` | `medirTejasAnchas(lista)` sobre `[data-tejas-ancha]` | marca `.teja--ancha` (toma la fila) en la teja cuya palabra más larga no cabe en su nombre; la mide `medirTejas` al mostrar la pregunta y el `ResizeObserver` al cambiar de ancho |
| El CSS | `styles/components/captura.css` | bloques "GAS.20b", "GAS.20c" y "GAS.20d" al final | las familias se aplanan (`display: contents`) en dos columnas; el riel de cada cuánto; los logos de 44; el medidor del límite; las fichas sobre el teclado |
| Las piezas que comparten los dominios | `modules/ui/papel.js` | `htmlRenglonPapel`, `htmlCifraPapel`, `htmlFilaPapel`, `fechaPapel` | `views/formularios.js` las reexporta para no mover sus importadores |
| El papel del abono | `compromisos/views/formularios.js` + `index.js` | `_htmlPapelAbono()`, `quienPapelDeuda()`; `_pintarPapelAbono(form, deuda)` | renglones `#abono-papel-*`; "Sale de" y "Fecha" con `data-papel-resumen`; las fichas en el `data-atajos` de la cifra |
| El papel del límite | `presupuesto/view.js` + `index.js` | `renderFormLimiteTelefono({ categoria, modo, sub, paso, monto })`, `htmlMedidorLimite()`; `_cambiarHojaNueva()` | arma su papel a mano (sin el motor); `paso`: `1`, `2`, `'alcance'` o `'listo'`; `monto: null` es la propuesta del motor |
| El nuevo gasto | `gastos/telefono.js` + `index.js` | `_htmlPapelGasto()`, `_htmlRevisarPapel()`, `_pintarPapelGasto(form)`, `_pintarCompleta()`; `_completaDelGasto()` (index.js) | `data-gasto-papel` en el formulario; renglones `#gasto-papel-*`; la tira `[data-gasto-tira]` y "Sigues en" `[data-gasto-sigues]`; `_pintarRecibo` delega en el papel |
| La ficha del gasto | `gastos/telefono.js` + `index.js` | `_htmlFichaPapel(gasto)`; `renderFormGastoTelefono({ ficha })` | el mismo papel con `data-ficha`; en "revisar", la pista, el límite, "Repetir este gasto" y la salida; `pintar()` guarda al volver al papel si cambió la firma de `FormData` |
| La ficha de la deuda | `compromisos/views/detalle.js` + `index.js` | `htmlFichaDeuda(c, { prefijoMes, monto })`; `_abrirEnPaso(form, paso)` | renglones con `data-target-action="editar-compromiso"` y `data-paso` (id de la pregunta o rótulo de lo opcional); sin renglón propio, `irAPreguntaDesdeResumen` |
| Pagar un fijo | `infra/cuenta-helper.js` + `agenda/index.js` | `resolverPagoConSelector(…, { papel })` → `_mostrarSelectorPreferida`; `htmlPapelPago()` y `saleDePapel()` de `ui/papel.js` | `papel: { titulo, pintar(cuenta) }`; solo bajo 1024 px y con dos o más cuentas (`.modal--pago-papel`) |
| Pagar varios | `compromisos/views/lote.js` + `index.js` | `renderFormPagoLote(…, { papel })`, `_htmlLotePapel()`; `_pintarPapelLote()`, `_cuentaDelLote()`, acción `compromisos-lote-cuenta` | "Sale de" abre la hoja de la cuenta; "Pagar N pagos" paga directo si alcanza |
| El papel de los gastos hormiga | `presupuesto/view.js` + `index.js` | `renderFormHormiga()`, `textoMesHormiga()`; `_pintarPapelHormiga(form)` | por el motor; "Máximo al mes" es su opcional |

**Riesgos**:

- **El primer pago se muda**: en el papel, `_syncCuandoGastoFijo` lleva `#gfijo-inicio` a `#gfijo-ranura-inicio` (el opcional "Primer pago") salvo con "Una sola vez" o "Todos los días", donde queda en la pregunta; escritorio no lo mueve. El rótulo de lo opcional es su `data-resumen` ("Número de contrato") o su `data-opcional`.
- **La empresa no tiene campo obligatorio**: el motor pregunta lo que no tiene respuesta (`respondido`), no solo lo que tiene un `required` vacío; sin eso, tras elegir "Servicios públicos" se saltaba a cuándo.
- **"Una sola vez" espera su fecha**: su chip lleva `data-no-avanza` y elegir la fecha despacha `preguntas:elegido` desde el dominio. El resto de cada cuánto sigue si el día ya está.
- **Las fichas no siguen** (`data-atajos`): escriben la cifra y despachan `input`; se confirma con "Listo". El motor las lee cada vez que muestra la pregunta: el dominio puede cambiarlas.
- **Lo que va al final** (`data-papel-resumen`) se esconde mientras haya otra pregunta en pantalla; lo opcional también espera al final cuando lo obligatorio viene puesto desde el principio (el abono).
- **El límite no usa el motor**: su hoja se repinta entera en cada paso (`_cambiarHojaNueva`), con el foco en `#limite-pregunta`; las reglas que esconden lo que no es la pregunta van con `.form-preguntas` para no tocarlo.
- **El gasto no usa el motor**: sus etapas son las de ADR 156 (`irA`); la tira se mide en `ajustarTira` y se abre en `abrirPapel`, con las mismas clases que el motor (`form-papel--tira`, `--abierta`). `_pintarRecibo` delega en `_pintarPapelGasto` cuando el formulario lleva `data-gasto-papel`: la ficha (`data-ficha`) sigue con la factura.
- **Completar reparte el gasto**: la cuenta elegida pone su saldo y la de `completa` lo que falta (`_completaDelGasto` comprueba que lo cubra); sin eso, `_gastoSinSaldo` sigue frenando.
- **La ficha del gasto y la tira**: `irA` quita `form-papel--tira` antes de mover el papel; si no, al volver a aparecer el papel conserva el desplazamiento de la tira y empieza cortado (320 x 568).
- **El día de la deuda no tiene renglón en su papel** (va en el de la cuota): desde la ficha se abre con `irAPreguntaDesdeResumen`, que marca `desdeResumen` para volver al papel completo al seguir.
- **Un `data-role` dentro de un botón de la hoja de la cuenta lo rompe**: su clic busca `closest('[data-role]')`; el texto del botón va en `[data-texto]` (GAS.20f).
- **El lote en papel tiene dos botones con acción**: "Sale de" (`compromisos-lote-cuenta`) y el principal (`.lote-pie__pagar`, `compromisos-confirmar-lote`); `_actualizarTotalLote` apaga solo el segundo.
- **Las reglas del fijo con pasos** (`#form-gasto-fijo.form-preguntas` de GF.2 a GAS.15i) siguen en `captura.css`: las que solo valen con pasos van con `:not(.form-papel)`.

**Cambios pendientes**:

- La factura del gasto quedó sin uso en el teléfono (GAS.20g): sus reglas en `captura.css` e `identidad.css` (`#form-gasto[data-ficha] .factura`, `.recibo__fila` del gasto, la banda bosque `[data-etapa-cab="ficha"]` con `.modal__marca`) y el parámetro `papel` de `_htmlMonto`, `_htmlCategoria` y `_htmlDetalle` (siempre `true`). Se podan con la próxima rebanada que toque el gasto.
- `montosSugeridosLimite` (`presupuesto/view.js`) quedó sin uso en la app con GAS.20d: solo lo prueba `limites-subcategoria.test.js`. Se borra con la próxima rebanada que toque el límite.

**Cambios realizados**:

- 2026-12-20 ADR 254 D1: cada casilla de "Agrega si quieres" dice para qué sirve (`paraQueSirve()` en `core/constants.js`, lo leen `ui/preguntas.js` y las fichas).
- 2026-12-01 GAS.20g (ADR 209 D13): las fichas del gasto y de la deuda son su papel; cierra GAS.20.
- 2026-12-04 ORI.1g ([ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D5): mientras la cuenta no alcance, "Elegir otra cuenta" (`.recibo__otra`, abre `#gasto-mini-cuenta`) es el primario; `_pintarCompleta()` la muestra y la esconde.
- 2026-12-01 GAS.20e (ADR 209 D6): el nuevo gasto en papel, en coral, con la tira y completar con otra cuenta.
- 2026-12-01 GAS.20f (ADR 209 D12): pagar un fijo y pagar varios en papel, en índigo.
- 2026-12-01 GAS.20d (ADR 209 D10 y D11): el nuevo límite y los gastos hormiga en papel, en girasol.
- 2026-12-01 GAS.20c (ADR 209 D9): abonar a una deuda en papel, con las fichas sobre el teclado.

- 2026-12-01 GAS.20b (ADR 209 D4 y D7): el gasto fijo en papel y teclado, con la teja ancha.
- 2026-12-01 GAS.20a (ADR 209 D2, D3 y D8): el motor y las deudas (ver `captura.md` y `deudas.md`).

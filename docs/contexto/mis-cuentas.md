# Ficha de contexto: Mis cuentas

> Revisado: 2026-12-17 (IND.1).

> Ver reglas de uso y plantilla en [`README.md`](README.md).

---

## Cuentas (dominio `tesoreria`, subsistema cuentas)

- **Objetivo**          : registro de las cuentas del usuario (banco, billetera digital, efectivo, otro) con saldo, cuota de manejo opcional (genera un Compromiso fijo mensual vinculado), GMF (4x1000) opcional, datos de transferencia opcionales para consulta rápida (MC.14) y, desde MC.17b, transferencias reales entre cuentas propias (con rastro en el ledger de Movimientos y deshacer, MC.17c/f). Es la fuente de verdad del saldo total mostrado en Inicio.
- **Estado actual**     : estable. **MCD.1 (2026-12-02, [ADR 210](../DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md))**: en el teléfono Mis cuentas sigue el lienzo "Finko · Mis cuentas y Me deben": la vista (1a: la frase y el "+", el total con bancos y efectivo, "+ Agregar cuenta", "Transferir o retirar" en una fila, las tarjetas bajo las cuentas, "Solo informativo" al pie), la ficha en papel (1b), agregar por tipo con "Guardaste" y "Nueva" (1c), la cuota y los datos para recibir desde el papel (1d) y la tarjeta dibujada en su ficha y en su alta, que pregunta primero el cupo (1e). Escritorio no cambia. Siguen 1f a 1i, en Me deben. **MV2.30 (2026-11-13, [ADR 135](../DECISIONS/135-mis-cuentas-y-me-deben-en-el-telefono.md) D1 a D3)**: en el teléfono, pastilla de cuentas en la tarjeta de identidad; la línea de cada cuenta dice qué es ("aplica 4x1000" solo en la fila), "Tu ingreso" con `cuandoLlegaIngreso()` y "Reparte tus $X" frente a la referencia. Base: la ficha 06 de la auditoría móvil ([ADR 080](../DECISIONS/080-mis-cuentas-un-primario-y-lo-informativo-al-pie.md), acota el [ADR 075](../DECISIONS/075-mis-cuentas-dos-trabajos-a-la-vista.md) D1 y D5): hero, cuentas, transferir, fuentes de ingreso, reparto y la banda "Solo informativo" al pie (tarjetas de crédito y 4x1000); un solo primario, "Nueva cuenta". Las tres iniciativas cerradas: **MC.18** (visual, [ADR 035](../DECISIONS/035-mis-cuentas-v2.md)), **MC.17** (transferencias) y **MC.13** (distribución), con bloque propio abajo. Contrato de **MC.16c** (ADR 051 D6): las tarjetas de crédito son **solo lectura y fuera del total disponible**; `tarjetasCredito()` duplica el filtro de `gastos/logic.js` sin importar el dominio (ADN 10) y "Ver en Por pagar" emite `porPagar:ver-deuda` (ADR 080 D5).
- **Verificado contra** : IND.1 (2026-12-17): `salarioMinimoAlDia` (`tesoreria/logic/ingresos.js`) y `ponerSalarioMinimoAlDia` (`tesoreria/acciones/ingresos.js`). Antes: ING.1 (2026-12-16): `_htmlPreguntaAuxilio` y `conAuxilioDe` (`tesoreria/views/ingresos.js`). Antes: MCD.1e (2026-12-02, ADR 210 D7): `compromisos/views/detalle.js` (`htmlFichaDeuda` con la tarjeta), `compromisos/views/formularios.js` (`_htmlPapelDeuda` con `tarjeta`, el cupo como pregunta), `compromisos/index.js` (`_wireDeudaLienzo`), `ui/papel.js` (`htmlTarjetaPapel`, `htmlMedidorPapel`). Antes: MCD.1a a 1d (2026-12-02, ADR 210; sus archivos en "Dónde vive"). Antes: MC.20 (2026-11-19, ADR 171), MC.19 (2026-11-18, ADR 170), MV2.30 (2026-11-13, ADR 135), la ficha 06 (2026-08-20, ADR 080), DSK.6 (2026-08-18), MC.13e-2g (f755c40) y el subsistema contra MC.16c (1e0e143).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| MCD.1a en el teléfono: cabecera, orden de bloques (`order`), total en bosque, filas, "+ Agregar cuenta", tarjetas, ingreso, "Reparte" y el vacío | `styles/identidad.css` | bloque "MIS CUENTAS Y ME DEBEN EN PAPEL (MCD.1, ADR 210)" | lo de solo teléfono se oculta fuera del media query |
| Pastillas del total (bancos y efectivo, MCD.1a) | `modules/dominio/tesoreria/views/cuentas.js` | `renderHeroTesoreria()` con `repartoBancosEfectivo()`, `.hero-tesoreria__parte` | |
| Vacío con los tipos en tejas de 2 x 2 (ORI.1c, [ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md)) y la lista con "+ Agregar cuenta" (MCD.1a) | `modules/dominio/tesoreria/views/cuentas.js` | `_vacioTelefono()` (`.cuentas-vacio` con el vacío corto, solo bajo 1024px), `_renderEmptyState()` (escritorio), `_htmlTiposAgregar()` (la hoja), `.cuentas-mas` | |
| "Transferir o retirar" en una fila (MCD.1a) | `views/transferencias.js` + `modules/ui/registrar.js` | `.transferir-accion`, acción `registrar-transferir` (abre la hoja en "¿A dónde fue el dinero?") | |
| Línea corta del ingreso y "Reparte" en una fila (MCD.1a) | `logic/ingresos.js`, `views/ingresos.js`, `views/distribucion.js` | `lineaLlegaIngreso()`, `.ingreso-fijo__corto` (`data-solo-fila`), `.distribuir-accion` | |
| La ficha de la cuenta en papel y eliminar con efectos (MCD.1b) | `views/cuentas.js` + `acciones/cuentas.js` | `htmlDetalleCuenta()` (renglones `editar-cuenta` con `data-paso`), `htmlEfectosEliminarCuenta()`, `_editarCuenta()` → `abrirEnPaso()`, `_eliminarCuenta()` | CSS en `captura.css`, bloque "MCD.1b"; color `data-papel-color="azul"` |
| Agregar en papel: el papel de la cuenta, el efectivo de una pregunta, "Guardaste" y "Nueva" (MCD.1c) | `views/cuentas.js` + `acciones/cuentas.js` | `_htmlPapelCuenta()`, `_pintarPapelCuenta()` (sello, quién, "Tienes hoy", 4x1000, `data-seguir-guarda`), `marcarCuentaNueva()`, `_guardarCuenta()` (aviso con "Ver" a `_abrirFichaCuenta`) | CSS en `captura.css`, bloque "MCD.1c"; `.cuenta-card--nueva` en `identidad.css` |
| La cuota (dos preguntas) y los datos para recibir en el papel (MCD.1d) | `views/cuentas.js` + `acciones/cuentas.js` + `ui/preguntas.js` | `#cuenta-cuota-opcional` y `#cuenta-transferencia-opcional` con `data-opcional-abre`; preguntas `cuota`, `cuotaDia`, `llaves` (ocultas sin su interruptor); renglones `#cuenta-papel-cuota`, `#cuenta-papel-llaves` | CSS en `captura.css`, bloque "MCD.1d" |
| La tarjeta en su papel: la ficha y el alta (MCD.1e) | `compromisos/views/detalle.js`, `views/formularios.js`, `index.js`, `ui/papel.js` | `htmlFichaDeuda()` (dibujo, disponible, medidor, "Pagar"), `_htmlPapelDeuda(true, { tarjeta })`, pregunta `cupo`, `htmlTarjetaPapel()`, `htmlMedidorPapel()` | CSS en `captura.css`, bloque "MCD.1e" |
| El 4x1000 nombra la cuenta (MCD.1a) | `logic/cuentas.js` + `views/cuentas.js` | `cuentasConGastoGMF()`, `_renderGMFInsight()` | |
| Composición de escritorio: dos columnas 7 + 5, transferir dimensionado, párrafo del 4x1000 acotado (DSK.6a, ADR 075 D1/D3/D6) | `styles/responsive.css` | bloque "MIS CUENTAS EN ESCRITORIO" | desde 1440px; los envoltorios `.tesoreria-fila` y `.tesoreria-col` viven en `index.html` |
| Separación entre tarjetas de cuenta y rótulos de bloque (DSK.6a D2, DSK.6b D4) | `styles/components/domain.css` | `#lista-tesoreria`, `.tesoreria-lb` | la separación vale en todos los anchos; el rótulo se ve desde 1440 |
| Schema de la cuenta | `modules/core/state.js` | `@typedef Cuenta`, `@typedef DatosTransferencia` (MC.14) | ~19 |
| Consultas (activas, total) | `modules/dominio/tesoreria/logic/cuentas.js` | `cuentasActivas()`, `calcularTotalCuentas()` | ~30, ~40 |
| Composición y resumen para el hero (MC.18a) | `modules/dominio/tesoreria/logic/cuentas.js` | `composicionCuentas()`, `resumenCuentas()` | ~53, ~75 |
| Hero con total en cuentas (MC.18a) | `modules/dominio/tesoreria/views/cuentas.js` | `renderHeroTesoreria()`, contenedor `#tesoreria-hero` | ~40 |
| Ojo de privacidad de la sección (MC.18a) | `modules/dominio/tesoreria/acciones/cuentas.js` | acción `tesoreria-saldo-visibilidad` | ~530 |
| Validación del formulario | `modules/dominio/tesoreria/logic/cuentas.js` | `validarCuenta()` | ~53 |
| Cuota de manejo (opcional, genera Compromiso vinculado) | `modules/dominio/tesoreria/logic/cuentas.js` | `parseCuotaManejo()`, `compromisoDesdeCuotaManejo()`, `compromisoCuotaManejoDeCuenta()` | ~116, ~165 |
| GMF / 4x1000 (lógica) | `modules/dominio/tesoreria/logic/cuentas.js` | `calcularCostoGMF()`, `detectarNudgeGMF()` | |
| GMF / 4x1000, tarjeta insight (MC.18c) | `modules/dominio/tesoreria/views/cuentas.js` | `renderGMFIndicador()`, `_renderGMFInsight()`, contenedor `#tesoreria-gmf`; la pregunta de la marcada, en `#tesoreria-gmf-marcada` bajo Transferir (VIS.1a, ADR 168 D2) | ~427, ~452 |
| Tarjetas de crédito, solo lectura (MC.16c, ADR 051 D6) | `modules/dominio/tesoreria/logic/cuentas.js` + `views/cuentas.js` | `tarjetasCredito()`, `renderTarjetasTC()`, contenedor `#tesoreria-tarjetas` | |
| Datos de transferencia (MC.14; llaves de Bre-B desde MC.19, ADR 170) | `modules/dominio/tesoreria/logic/cuentas.js` | `parseDatosTransferencia()`, `erroresTransferencia()`, `limpiarLlave()`, `pareceTarjeta()`, `textoLlave()` | |
| Normalización (form crudo → shape de `S.cuentas`) | `modules/dominio/tesoreria/logic/cuentas.js` | `normalizarCuenta()` | ~133 |
| Lista de cuentas + tarjeta individual (MC.18b: `.cuenta-card`) | `modules/dominio/tesoreria/views/cuentas.js` | `renderListaCuentas()`, `_renderCuentaItem()`, `_tipoLabel()` | ~103, ~137, ~123 |
| "Para recibir" y el chip que copia (MC.19, ADR 170 D4 y D5) | `modules/dominio/tesoreria/views/cuentas.js`, `acciones/cuentas.js`, `modules/infra/portapapeles.js` | `datosParaRecibir()`, las filas "Para recibir" de `htmlDetalleCuenta()` (MCD.1b), `_primerDatoTransferencia()`, `htmlFilaLlave()`; acciones `cuenta-llave-copiar`, `cuenta-llave-ver`, `cuenta-llave-agregar`, `cuenta-llave-quitar`; `copiarTexto()` | |
| Formulario del modal (crear/editar) | `modules/dominio/tesoreria/views/cuentas.js` | `renderFormCuenta()` | ~98 |
| Handlers de guardar/editar/eliminar | `modules/dominio/tesoreria/acciones/cuentas.js` | `_guardarCuenta()`, `_editarCuenta()`, `_eliminarCuenta()` | ~72, ~144, ~215 |
| Toggle de campos condicionales según clase de banco | `modules/dominio/tesoreria/acciones/cuentas.js` | `_toggleCamposPorClase()`, `_toggleCuotaFieldset()`, `_toggleTransferenciaFieldset()` (MC.14) | ~287 |
| Wiring del form (submit, toggles, bank-picker) | `modules/dominio/tesoreria/acciones/cuentas.js` | `inyectarFormCuenta()` | ~246 |
| Catálogos: tipos de cuenta, tipos por clase, tipos de llave (MC.14) | `modules/core/constants.js` | `TIPOS_CUENTA`, `TIPOS_POR_CLASE`, `TIPOS_LLAVE` | ~371, ~387, ~394 |
| Fuentes de ingreso agrupadas (MC.18d) | `modules/dominio/tesoreria/views/ingresos.js` | `renderListaIngresos()`, `renderListaIngresosPuntuales()`, `_renderIngresoItem()`, `_renderIngresoPuntualItem()`, encabezado único en `index.html` | ~24, ~181 |
| Tarjeta de entrada "Distribuir mi ingreso" (MC.18e, `.distribuir-card`) | `modules/dominio/tesoreria/views/distribucion.js` | `_construirDatosDistribucion()`, `renderDistribucionIngreso()`, `_renderTarjetaDistribuir()`, contenedor `#ingresos-distribucion` (al final de la sección) | ~91, ~186, ~515 |
| Asistente por pasos, lanzado como modal (MC.18e) | `modules/dominio/tesoreria/views/distribucion.js` (contenido) + `modules/dominio/tesoreria/acciones/distribucion.js` (apertura/cierre) | `renderAsistenteDistribucion()`, `_renderContenidoAsistente()`, `_renderPanelDistribuir()`; `abrirAsistenteDistribucion()` (único punto de entrada); modal `#modal-distribuir` / `#modal-distribuir-body` en `index.html` | ~215, ~592, ~361; ~143 |
| Bloque educativo y accesos por paso (MC.13e-2g, ADR 061) | `modules/dominio/tesoreria/views/distribucion.js` | `_REFERENCIA_EXPERTOS` (cifras del preset `50-30-20`), `_renderBloqueEducativo()`, `_PASO_DE_CTA`, `_ctasDelPaso()` | |
| Lógica pura de transferencias (MC.17a) | `modules/dominio/tesoreria/logic/transferencias.js` | `validarTransferencia()`, `saldoSuficiente()`, `normalizarTransferencia()`, `calcularTransferencia()` (apply atómico puro) | todo el archivo |
| GMF del retiro, lógica pura (MC.17d) | `modules/dominio/tesoreria/logic/transferencias.js` | `costoGMFRetiro()` (monto × 4x1000, redondeado), `origenSujetoAGMF()`; `calcularTransferencia()` descuenta `monto + costoGMF` del origen; `normalizarTransferencia(datos, costoGMF)` guarda `costoGMF` si > 0 | todo el archivo |
| Schema de transferencia (MC.17a/d) | `modules/core/state.js` | `@typedef Transferencia`, colección `S.transferencias`; campo opcional `costoGMF` (MC.17d, sin migración) | |
| Botón de entrada + form + widget de par + sección GMF (MC.17b/d) | `modules/dominio/tesoreria/views/transferencias.js` | `renderBotonTransferir()`, `renderFormTransferencia()`, `renderParTransferencia()`, `renderSeccionGMF()` (checkbox del 4x1000 en `#transferencia-gmf-slot`), contenedor `#tesoreria-transferir` | todo el archivo |
| Acción de transferir + GMF en vivo (MC.17b/d) | `modules/dominio/tesoreria/acciones/transferencias.js` | `_abrirTransferencia()`, `_invertirTransferencia()`, `_guardarTransferencia()`, `_origenActualId()`, `_refrescarSeccionGMF()`, `_actualizarHintGMF()`, modal `#modal-transferencia` en `index.html` | todo el archivo |
| Teja "Transferir" en la hoja Registrar (MC.17e) | `modules/ui/registrar.js` | `cuentasActivasParaTransferir()`, teja en `_construirTejasDinamicas()` (`data-target-action="abrir-transferencia"`) | ~90, ~147 |
| Selector de cuenta reutilizable, extendido para 2 radiogroups (MC.17b) | `modules/infra/cuenta-helper.js` | `renderSelectorCuenta()`, parámetro `name` nuevo (opcional, default `'cuentaId'`) | ~37 |
| Transferencia en el ledger (MC.17c/d) | `modules/dominio/movimientos/logic.js` | `movimientosDesdeTransferencias()`, typedef `Movimiento` (`direccion: 'neutro'`, `tipo: 'transferencia'`, `dominio: 'tesoreria'`, `cuentaOrigenId`/`cuentaDestinoId`, `costoGMF`) | ~113 |
| Descripción "Origen → Destino" en vivo + render sin signo + nota GMF (MC.17c/d) | `modules/dominio/movimientos/view.js` | `_descripcionMovimiento()`, subtítulo "incluye $X de 4x1000" en `_renderMovimientoItem()`, ajustes en `renderActividadReciente()` | ~130 |

**Recursos**: estilos en `styles/components/*.css` (`.cuenta-card`, `.hero-tesoreria`, `.bank-picker__*`, `.distribuir-card`, `.transferir-par`, `.transferir-entrada`); avatares de banco en `infra/bancos.js`; catálogo `BANCOS_CO` en `core/constants.js` (su `clase` decide qué campos muestra el form); iconos en `assets/svg/iconos/simbolos/` vía `scripts/sync-sprite.py`. Sin emojis desde DIS.9.

**Dependencias y relaciones**: `tesoreria/logic/cuentas.js` es puro (sin `S`, sin DOM). `acciones/cuentas.js` usa `infra/crud.js` (`guardar`/`editar`/`eliminar`) para `S.cuentas` y, cuando hay `cuotaManejo`, sincroniza un `Compromiso` fijo vinculado en `S.compromisos` (`_sincronizarCuotaManejo`, único cruce de dominio permitido aquí, vía `infra/crud.js` no vía import directo de `compromisos/logic.js`). Otros dominios leen `S.cuentas` para acreditar/descontar saldo (`compromisos` D.14, `tesoreria` ingresos NAV.A1, `gastos`, abonos) siempre vía `editar('cuentas', ...)` de `infra/crud.js`, nunca importándose entre sí (ADN 10).

**La ficha de la cuenta** (`htmlDetalleCuenta()`) es su papel desde MCD.1b (ADR 210 D6): el único lugar donde se ve una cuenta fuera del formulario.

**Riesgos**:


- **Cada tarjeta de cuenta sale a su historial** (2026-08-21, ficha 15, [ADR 089](../DECISIONS/089-movimientos-la-quinta-fuente-y-cuatro-puertas.md) D3). `cuenta-ver-movimientos` emite `movimientos:ver` con el `cuentaId`, mismo reparto que `tc-ver-en-por-pagar`: el emisor nombra su cuenta y la pantalla destino pone el filtro. En Movimientos, **una transferencia cuenta para sus dos cuentas** y el aporte al fondo para ninguna.
- **Las llaves (MC.19, v57)**: `datosTransferencia.llaves`; la migración convirtió `llave`, `tipoLlave` y `alias` sin reformatear nada, así que puede haber llaves viejas que no cumplen el formato de D3: se revisa solo la que se escribe o se cambia. El dato enmascarado no va en el HTML: los botones llevan `data-llave` (índice o 'numero') y la acción lo busca en `S`. En el iPhone, la app instalada solo copia dentro del toque: probar con REV.3b.
- **`datosTransferencia` se oculta completo para cuentas tipo Efectivo** (`_toggleCamposPorClase()`, MC.14): el efectivo no tiene número de cuenta ni llave a la que consignar. Si el usuario cambia el banco/billetera de una cuenta que YA tenía datos de transferencia guardados hacia una entidad de clase `efectivo`, el toggle se desmarca y el fieldset se oculta en el form, pero los datos anteriores no se borran del objeto guardado hasta que el usuario guarde el formulario (mismo comportamiento que `cuotaManejo` ya tenía, no es una regresión nueva).
- **`parseDatosTransferencia()` devuelve `null` si el toggle está activo pero todos los campos quedan vacíos tras el `trim()`**: evita guardar un objeto de referencia inútil (`{}` o con solo espacios). El toggle en sí no se persiste, solo su efecto (el objeto o `null`).
- **La regla `llave` requiere `tipoLlave`, pero `numeroCuenta`/`alias` no exigen nada entre sí**: si se agrega un campo nuevo a `DatosTransferencia` en el futuro, decidir explícitamente si necesita esa misma clase de validación cruzada o si es independiente, no asumir.
- **`#distribuir-ingreso-panel` (MC.18e) ya no existe en el DOM desde el primer render**: solo se inyecta dentro de `#modal-distribuir-body` cuando `abrirAsistenteDistribucion()` lo abre. Cualquier código nuevo que asuma que ese elemento está siempre presente (como sí lo estaba antes de MC.18e, con `hidden`) fallará; usar siempre `abrirAsistenteDistribucion()` como punto de entrada, nunca `document.getElementById('distribuir-ingreso-panel')` directo sin haber abierto el modal primero.

**Cambios pendientes**: cuatro cosas que la auditoría de diseño dejó abiertas y **no** se ejecutaron en DIS.9, cada una con su razón.

- **El orden de la sección** (H12 del informe, decisión V1). Propone bajar la tarjeta del 4x1000 al cierre y subir "Distribuir mi ingreso" bajo las fuentes de ingreso, para que el orden siga la pregunta del usuario ("qué tengo, cómo lo muevo, de dónde entra, qué hago con lo que entró"). **Revisa la decisión D6 del [ADR 035](../DECISIONS/035-mis-cuentas-v2.md)**, que puso la distribución al final a propósito: la regla 2.7 prohíbe revertirla en silencio. Medido: la tarjeta de distribución nace a 1.787,5px de una página de 2.260,3px.
- **La máscara del ojo en los selectores de cuenta** (H5, decisión V4). `renderSelectorCuenta()` en `infra/cuenta-helper.js` y `_filaParCuenta()` imprimen `f(c.saldo ?? 0)` sin consultar `S.config.ocultarSaldo`, y el `aria-label` del picker llega a leer la cifra. Con el ojo activo, abrir "Transferir" o "+ Puntual" muestra todos los saldos exactos. **Es una violación de la regla R20 ya escrita** ("el ojo no tiene excepciones"), no una regla nueva, y el arreglo se ve en Gastos, Deudas, Abonos y Registrar: fuera del alcance de una tarea acotada a esta sección.
- **La anatomía de fila de las dos listas de ingreso** (H2). El saldo de la tarjeta de cuenta va en el primer renglón a la derecha y el monto del ingreso, tres bloques más abajo, en el segundo a la izquierda. Lo causa `.list-item:has(.list-item__meta)` en `styles/responsive.css`, `@media (max-width: 539px)`: la misma regla ordena las filas de Gastos, Deudas, Personales y Metas, así que cambiarla toca cinco secciones a la vez.
- **El alto del formulario de cuenta** (H10, decisión V2). Con los dos fieldsets desplegados mide 1.270,4px en una hoja de 776px. El informe **no propone solución**: lo agrupa con los formularios de Gastos y Calendario, que tienen el mismo problema, para decidir una vez cuándo un formulario pasa a pasos.

Además: rediseño visual ADR 035 completo. Ver "Transferencias" y "Distribución v2" abajo, y **MC.16** (tarjeta de crédito integrada) en `docs/BOARD.md`, rebanadas MC.16a a MC.16e. Su dueño es el [ADR 051](../DECISIONS/051-tarjeta-de-credito-producto-integrado.md), **aceptado el 2026-07-27**: la tarjeta es un producto de Deudas, no un tipo de cuenta, así que `TIPOS_CUENTA` no cambia y ninguna tarjeta será una `Cuenta`. Lo que esta sección gana es un bloque de solo lectura, fuera del total de dinero disponible (MC.16c).

**Cambios realizados**:

- 2026-12-17 IND.1 ([ADR 224](../DECISIONS/224-valores-al-dia.md) D3): al abrir, un ingreso "Salario mínimo" con el monto exacto de un año anterior (con o sin auxilio, por frecuencia) pasa al del año vigente y lo avisa; un monto escrito a mano no se toca.
- 2026-12-16 ING.1: el salario mínimo pregunta "¿Tu salario incluye el auxilio de transporte?" (Sí o No) en el teléfono y en escritorio; editar trae la respuesta según el monto (`conAuxilioDe`, `tesoreria/views/ingresos.js`).
- 2026-12-04 ORI.1c ([ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D1): el vacío sin banner ni total en $0; los cuatro tipos en tejas de 2 x 2 con "Tuyo" o "Prestado".
- 2026-12-02 MCD.1e ([ADR 210](../DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D7): la tarjeta dibujada en su ficha y en su alta, que pregunta primero el cupo.
- 2026-12-02 MCD.1d ([ADR 210](../DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D3): la cuota de manejo y los datos para recibir se agregan desde el papel.
- 2026-12-02 MCD.1c ([ADR 210](../DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D3 a D5): agregar en papel por tipo; el efectivo guarda de un toque; "Guardaste" y la fila "Nueva".
- 2026-12-02 MCD.1b ([ADR 210](../DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D6): la ficha de la cuenta es su papel; eliminar dice qué cambia.
- 2026-12-02 MCD.1a ([ADR 210](../DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D1, D2 y D13): la vista del lienzo en el teléfono; "Solo informativo" se ve bajo 1440 px.
- 2026-11-19 MC.20c ([ADR 171](../DECISIONS/171-transferir-y-retirar-a-donde-fue-el-dinero.md) D3): las tarjetas con cupo en "Sale de" de Retirar efectivo abren Sacar un avance con el monto (`_irAlAvance`, `abrir-avance` con `data-monto`); cierra MC.20.
- 2026-11-19 MC.20b ([ADR 171](../DECISIONS/171-transferir-y-retirar-a-donde-fue-el-dinero.md) D2): "Transferir o retirar" en la hoja de registrar (`ui/registrar.js`, `opcionesTransferirORetirar`, picker `transferir`).
- 2026-11-19 MC.20a ([ADR 171](../DECISIONS/171-transferir-y-retirar-a-donde-fue-el-dinero.md) D3 a D6): "Retirar efectivo" (`renderFormRetiro`, `data-modo="retiro"`, `abrir-retiro`), `Transferencia.comision` en el cálculo, el efecto y deshacer, la cuenta Efectivo creada al guardar (`EFECTIVO_NUEVO`) y "Retiro de ..." en Movimientos (`esRetiro`).
- 2026-11-18 MC.19 ([ADR 170](../DECISIONS/170-tus-llaves-a-un-toque.md)): varias llaves con los tipos de Bre-B y su formato, la migración v57, "Para recibir" con Copiar y el enmascarado; sale Alias.
- 2026-11-17 GMF.1a ([ADR 165](../DECISIONS/165-el-4x1000-segun-la-cuenta.md)): `infra/gmf.js` deduce el régimen de cada cuenta; "¿Es tu cuenta marcada exenta del 4x1000?" (una sola, `exenta4x1000`) reemplaza la casilla; las de antes sin definir no pagan y Mis cuentas lo pregunta.
- 2026-11-15 HF.1d-1: editar el saldo de una cuenta guarda un ajuste en `ajustesSaldo` (schema v49), que Movimientos muestra (ADR 143 D3).
- 2026-11-13 (**REV.2c**, texto del [ADR 135](../DECISIONS/135-mis-cuentas-y-me-deben-en-el-telefono.md) D5): la nota de Transferir suma la frase de la DIAN cuando el destino es una cuenta y la calla al pasar a efectivo (`notaTransferencia()` en `logic/transferencias.js`; la acción la rehace al cambiar el destino o invertir).
- 2026-11-13 (**MV2.30 Mis cuentas tanda 3**, [ADR 135](../DECISIONS/135-mis-cuentas-y-me-deben-en-el-telefono.md) D6): Distribuir con "entró a", el paso en pregunta con lo recomendado, puntos de progreso, filas de necesidades y "Siguiente: ...".
- 2026-11-13 (**MV2.30 Mis cuentas tanda 2**, [ADR 135](../DECISIONS/135-mis-cuentas-y-me-deben-en-el-telefono.md) D4 y D5): la hoja propia de la cuenta (`htmlDetalleCuenta()`, `cuenta-detalle`) y Transferir con "Sale de", "Entra a", "Cambiar" y el monto en el botón.
- 2026-11-13 (**MV2.30 Mis cuentas tanda 1**, [ADR 135](../DECISIONS/135-mis-cuentas-y-me-deben-en-el-telefono.md) D1 a D3): la pastilla de cuentas, "Tus cuentas" a la vista, la línea de cada cuenta, "Tu ingreso" con cuándo llega, "Ingreso fijo" y "De una vez", el vacío en tarjeta y "Reparte tus $X".

- 2026-07-11 a 2026-10-30: MC.14 (primer análisis, ficha nueva), MC.15a a 15d, MC.18a a 18d, DIS.9, ficha 06 (ADR 080) y MV2.9 (ADR 109), resumidos el 2026-12-02 para el techo de la ficha. Detalle en [2026-07](../changelog/2026-07.md), [2026-08](../changelog/2026-08.md) y [2026-10](../changelog/2026-10.md).

---

## Transferencias entre cuentas propias (MC.17, diseño 2026-07-12)

> Bloque de diseño escrito en la fase de análisis, **antes de codificar**. Las 5 rebanadas (MC.17a a MC.17e) cerraron el 2026-07-12 y MC.17f el 2026-08-12: qué hizo cada una está en "Cambios realizados", al final del bloque.

- **Objetivo**: mover dinero entre dos cuentas propias en un paso, con las dos actualizadas y rastro en Movimientos.
- **Invariante crítico**: una transferencia NO es ingreso ni gasto. El patrimonio neto no cambia; no entra a `S.gastos` (Análisis, Límites, resumen y renta no la ven). En el ledger es dirección **neutra**.
- **Modelo**: `S.transferencias` (v26), `{ id, cuentaOrigenId, cuentaDestinoId, monto, fecha, nota?, costoGMF?, comision?, fechaCreacion }`. Se valida antes de tocar saldos y los dos `editar('cuentas', ...)` caen en el mismo flush de `save()`.
- **GMF del retiro**: `costoGMF` en la transferencia, no un `Gasto`; desde GMF.1a sale solo según el régimen de la cuenta (ADR 165 D3).
- **Historial = el ledger** (`movimientosDesdeTransferencias()`); "Origen → Destino" se resuelve en vivo en `view.js`. Una tarjeta nunca es `Cuenta` (ADR 051): no puede ser extremo de una transferencia.

**MC.17f - Deshacer una transferencia**: `_eliminarTransferencia()` revierte los deltas exactos de `calcularTransferencia()` (el `costoGMF` vuelve completo) y borra el registro. Deshacer = eliminar + revertir, sin editar y sin fila de reversa, como `eliminar-gasto`. Si una cuenta ya no existe, revierte solo la otra.

**Cambios realizados**:

- 2026-07-12 a 2026-08-12: MC.17a a MC.17f (colección y lógica pura, botón y modal, ledger, GMF del retiro, teja en Registrar, deshacer). Detalle en [2026-07](../changelog/2026-07.md) y [2026-08](../changelog/2026-08.md).

---

## Distribución v2 y motor de vencimientos (MC.13, diseño 2026-07-14)

> Bloque de diseño escrito en la fase de análisis (Opus 4.8), **antes de codificar** (regla 2.6). Fuente formal: **[ADR 041](../DECISIONS/041-motor-vencimientos-y-distribucion-v2.md)**: Esteban aprobó el motor (D1) y sus dos rebanadas (MC.13a y MC.13b) ya están en producción; las decisiones (a) y (b) siguen abiertas y solo bloquean MC.13e.

- **Objetivo**: el asistente "Distribuir mi ingreso" (MC.7) muestra hoy TODAS las obligaciones/aportes del mes y satura. Distribución v2 responde "¿qué toca con ESTE cobro?" usando una ventana derivada de la fecha y frecuencia del ingreso.
- **Por qué un motor compartido**: las ocurrencias por frecuencia y el aporte por período estaban duplicados en `agenda/logic.js`, `tesoreria/logic/distribucion.js`, `metas/logic.js` y `apartados/logic.js`; un cuarto motor era el anti-patrón de la regla 2.7.
- **Decisión (ADR 041)**: motor único `modules/infra/vencimientos.js` (puro, sin dominio, ADN #10 intacto, mismo hogar que `estimarSalarioMensual` en `infra/financiero.js`). Dos mitades:
  - **A - vencimientos**: `ocurrenciasEnRango(item, inicioISO, finISO)` (generaliza `_diasParaCompromiso` de mes a ventana; Agenda pasa a consumirla), `ventanaDelCobro(frecuencia, fechaCobroISO)` (ventana del cobro para TODAS las frecuencias).
  - **B - aportes**: `frecuenciaPrincipalIngresos`, `diasPorPeriodo`, `etiquetaPeriodo`, `aportePorPeriodo(faltante, fechaObjetivoISO, frecuencia, hoy)` (una sola copia; Metas y Apartados borran las suyas y re-importan).
  - **Composición**: `obligacionesYAportesDelCobro({cobro, compromisos, gastos, metas, apartados, fondo, hoy})` → `{ ventana, vencidas, enVentana, aportes }`. Solo lo del cobro, con vencidas separadas de por-vencer (copy de los puntos 9-10). Absorbe MC.7g (todas las frecuencias).
- **Consumidores** (un motor, no cuatro): asistente v2, checklist de Necesidades (ex MC.7g), Metas (`calcularAhorroPorPeriodo` → `aportePorPeriodo`, MT.6), Apartados (prellenar Aportar, AP.5), fondo en la distribución (AH.5), pagos automáticos (PA.1, `vencidas` en catch-up).
- **Schema (D5)**: campo opcional `cuentaId` en `@typedef Ingreso` (hoy NO lo tiene; `IngresoPuntual` sí). Bump v26→v27, migración aditiva idempotente (ausente → comportamiento actual; sin backfill: adivinar la cuenta sería inventar el dato). Registrar la cuenta NO implica crédito automático (ese era el conflicto (b), resuelto en **PA.1b**, 2026-08-14: reusa este mismo `cuentaId` como destino, no crea una FK nueva).
- **Decisiones del brief**: (a) sin oferta automática de distribución tras un ingreso esporádico (MC.13e-1); (b) el crédito automático del ingreso fijo vive en PA.1b, ver `contexto/calendario.md`.
- **Rebanadas**: MC.13a a MC.13e-2g cerradas (2026-07-14 a 2026-08-05). Detalle en el CHANGELOG, el ADR 041 y el [ADR 061](../DECISIONS/061-educacion-antes-de-repartir.md).
- **Forma final del asistente (ADR 061)**: `#modal-distribuir-body` son **dos bloques del mismo scroll**, no dos pasos paginados. Arriba la educación (referencia 50/30/20 con el porcentaje real del usuario al lado, qué entra en cada grupo, la razón del cálculo propio y los chips de método); abajo el shell paginado de siempre, prellenado. Los accesos cruzados (`ctas`) se reparten uno por paso según su categoría y el que no tiene paso se descarta.

**Dónde vive (MC.13a + MC.13b): el motor está completo**

| Pieza | Archivo | Ancla |
|---|---|---|
| Motor mitad A (ocurrencias + ventana) | `modules/infra/vencimientos.js` | `ocurrenciasEnMes`, `ocurrenciasEnRango`, `ventanaDelCobro` |
| Motor mitad B (frecuencia + aporte) | `modules/infra/vencimientos.js` | `FRECUENCIAS_APORTE`, `frecuenciaPrincipalIngresos`, `normalizarFrecuenciaAporte`, `diasPorPeriodo`, `etiquetaPeriodo`, `aportePorPeriodo` |
| Composición "qué toca con este cobro" | `modules/infra/vencimientos.js` | `obligacionesYAportesDelCobro` |
| Datar el último cobro, todas las frecuencias con día (MC.13c-3) | `modules/infra/vencimientos.js` | `ultimoVencimientoHasta`, `FRECUENCIAS_DATABLES`, `_candidatosDelMes`; envoltorio `ultimoPagoHasta` en `tesoreria/logic/ingresos.js` |
| La checklist consume el motor (MC.13c-2) | `modules/dominio/tesoreria/logic/distribucion.js`, `views/distribucion.js` | `construirDesgloseNecesidades` (4.º param `cobro`), armado del cobro en `construirContextoDistribucion` |
| Confirmar un cobro no datable (MC.13f) | `modules/dominio/tesoreria/logic/distribucion.js`, `views/distribucion.js`, `acciones/distribucion.js` | `estadoDistribucion` (4.º param `cobroConfirmadoPeriodo`, estado `'por-confirmar'`), `_preguntaCobroRecibido`, `_confirmarCobroRecibido` |
| Cuenta de destino del ingreso fijo (MC.13d) | `modules/core/state.js`, `modules/core/storage.js` | `@typedef Ingreso` → `[cuentaId]`; `SCHEMA_VERSION = 27` (migración no-op) |
| Captura de la cuenta en el form | `modules/dominio/tesoreria/views/ingresos.js`, `logic/ingresos.js` | `_renderGrupoCuentaIngreso`, `normalizarIngreso` |
| Agenda consume el motor | `modules/dominio/agenda/logic.js` | `eventosDelMes`, `eventosIngresosDelMes` (import de `ocurrenciasEnMes`) |
| Metas consume el motor | `modules/dominio/metas/logic.js` | `calcularAhorroPorPeriodo` (envoltorio), `FRECUENCIAS_AHORRO` y `etiquetaPeriodoAhorro` (alias re-exportados) |
| Apartados consume el motor | `modules/dominio/apartados/logic.js` | `calcularAporteSugerido` (envoltorio), `FRECUENCIAS_APORTE`/`etiquetaPeriodo`/`frecuenciaPrincipalIngresos` (re-exports) |
| Un cobro se acredita y se reparte una vez (HF.0b, HF.0h, HF.0i) | `tesoreria/logic/distribucion.js`, `acciones/distribucion.js`, `views/distribucion.js` | `_ocurrenciasDelCobro` (identidad única), `ocurrenciasPorDistribuir`, `resolverCobroDistribuido`, `acumularCobrosDistribuidos`; `_seccionRecibido` y `_actualizarBloqueRecibido` ("¿qué recibiste?") |

**Trampa de MC.13f**: los tres estados que NO son `'listo'` no son intercambiables y cada uno tiene su motivo. `'sin-fecha'` deja la acción disponible (no hay guard que aplicar); `'por-confirmar'` la reemplaza por la pregunta; `'distribuido'` la cierra. Y `periodoISO` en `'por-confirmar'` **no es informativo**: es la llave que `_confirmarDistribucion` sella en `ultimaDistribucionPeriodo`. Un cambio futuro que habilite el botón en ese estado sin pasar por la confirmación (o que devuelva `periodoISO: null` ahí) reabre la puerta a distribuir el mismo periodo dos veces, que es justo lo que el descarte por creación tardía protegía.

**Trampa para el futuro**: el motor habla un vocabulario neutro (`montoPorPeriodo`, `etiqueta`) y cada dominio conserva el suyo en la frontera (Metas: `montoPorPeriodo`/`etiqueta`; Apartados: `aportePorPeriodo`/`etiquetaPeriodo` + `dias`). Los envoltorios existen para traducir esos nombres, no por ceremonia: si se borran, cambia la API pública que ya consumen las vistas y sus tests.

---

**Trampa de MC.13c-3**: `ultimoPagoHasta` recibe el **ingreso entero**, no su frecuencia y su día sueltos. Sin el objeto no viaja `fechaCreacion`, que es la única forma de saber en qué mes cae el ciclo de una frecuencia larga; pasarle escalares vuelve a dejar Bimestral a Anual sin datar. La divergencia de quincena que MC.13c-3 declaró aquí ya no existe: **BUG-017 se arregló el 2026-08-02** y `ocurrenciasEnMes` es de nuevo la única regla de frecuencias.

**Cambios pendientes**: ninguno propio. MC.13 cerró completa el 2026-08-05 (motor + asistente). Lo que quedó fuera y **no es de esta funcionalidad**: la propuesta de la auditoría de reducir el asistente a un solo toque (rechazada en MC.13e-2g como reordenamiento y derivada a triaje, ver ADR 061) y el logro por distribución saludable sostenida (candidato a tarjeta de Logros, nunca fue parte de la rebanada). El conflicto (b) del brief (crédito automático del ingreso fijo) ya se resolvió en **PA.1b**, ver `contexto/calendario.md`.

**Trampas del asistente** (las que no se deducen leyendo la función, agrupadas acá para no repetirlas en cada línea de abajo):

- **MC.13e-2g, la barra educativa**: sus tres porcentajes salen del preset `50-30-20` de `PRESETS_DISTRIBUCION` y su ancho se escribe como propiedad JS tras el `innerHTML`. Pasarlos a anchos fijos en CSS deja que la referencia y el chip del mismo nombre divergan sin que nadie lo note.
- **MC.13e-2g, el foco de apertura**: ya **no** es `#distribuir-monto`, lo fija `abrirModal`. Ese campo quedó debajo del bloque educativo y enfocarlo con `preventScroll` dejaba el foco fuera de la vista: volver a enfocarlo reintroduce el problema de a11y, no lo arregla.
- **MC.13e-2f-2, el remanente**: sin fila de ahorro ni de meta el bloque no se renderiza (una pregunta de una sola respuesta es fricción, no decisión), y elegir destino marca `data-editado` en la fila del fondo **aunque no sea la receptora**, o el automático de R3 le descontaría lo que se acaba de sumar a otra fila.
- **MC.13e-2e, el déficit**: se mide contra el **monto del cobro**, no contra el saldo de la cuenta. El aporte al fondo entra en la cuenta y no la descuenta (ADR 009), así que un déficit que venga solo del fondo igual trae dinero a la cuenta de origen, que es donde el fondo vive.
- **HF.0b, el doble crédito**: lo que el crédito automático ya acreditó de este cobro no se vuelve a sumar. La identidad es `IngresoPuntual.ingresoId` + la fecha exacta del cobro (`ultimoPagoHasta`, la misma que escribe la hoja porque las dos salen de `ocurrenciasEnMes`), nunca monto, descripción ni cuenta. Lo ya acreditado se queda en la cuenta donde entró: con dos ingresos del cobro en cuentas distintas, el asistente sigue descontando todo de la de origen, como antes. Una frecuencia sin día datable no se reconoce. El sentido inverso es la trampa siguiente.
- **HF.0h, HF.0i y HF.1d-2, ocurrencias identificadas**: el monto propuesto es lo que falta repartir del cobro (`ocurrenciasPorDistribuir`: sin lo ya repartido; sin ninguna marca por ocurrencia, el sello de periodo cubre lo anterior a HF.0h). Lo de la hoja se reparte sin sumarse. Con dos o más ingresos hay lista de "¿qué recibiste?"; un monto distinto de lo marcado exige aclararlo (`'valor'` con un solo ingreso, `'parte'`), nunca se adivina. **Desde HF.1d-2 (ADR 143 D6)** lo repartido es el `IngresoPuntual` de la ocurrencia con `repartido: true`: Distribuir escribe uno por ocurrencia recibida (`origen: 'distribucion'`, en su fecha, `registrosDelCobroDistribuido`) y marca el de la hoja; lo que mueve entre cuentas queda en `transferencias` (`transferenciasDeLaDistribucion`). "Deshacer" quita las filas con el saldo. `config.cobrosDistribuidos` ya no se escribe: se sigue leyendo para lo repartido antes. Sin fecha datable, una sola fila de hoy ligada al ingreso principal (si no, la renta lo contaría dos veces).

**Cambios realizados**:

- 2026-11-15 (**HF.1d-2**, ADR 143 D6): Distribuir deja el cobro como `IngresoPuntual` y lo movido como `transferencias`; se deja de escribir `cobrosDistribuidos`.
- 2026-07-12 a 2026-11-04: MC.13a a 13f, MC.13e-1 a 13e-2g (ADR 061), MC.18e, BUG-014, HF.0b, HF.0e, HF.0h, HF.0i (BUG-025, 030, 032 a 034), MV2.19 (ADR 110) y BUG-036, resumidos para el techo de la ficha. Detalle en el CHANGELOG de cada mes ([2026-07](../changelog/2026-07.md), [2026-08](../changelog/2026-08.md), [2026-10](../changelog/2026-10.md), [2026-11](../changelog/2026-11.md)).

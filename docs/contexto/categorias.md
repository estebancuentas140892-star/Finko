# Ficha de contexto: Categorías

> Revisado: 2026-12-17 (MEJ.3).

> La taxonomía que comparten todas las secciones (CAT.1) y las categorías que crea el usuario (TX.9b, CAT.3). Partida de [`transversal.md`](transversal.md) el 2026-08-14 (DOC.3). Reglas de uso y plantilla en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el selector compacto de ícono con el que se elige el glifo de una categoría nueva (en [`captura.md`](captura.md)); el formulario de gasto y su lista (en [`gastos.md`](gastos.md)).

---

## Taxonomía global de categorías (CAT.1, iniciativa transversal)

- **Objetivo**          : una sola clasificación de categorías entre secciones (Gastos↔Fijos y Apartados↔Metas), decidida una vez y consumida por los catálogos de cada sección, los límites (LIM.1 punto 8) y el catálogo de marcas (ADR 029 D3). Criterios: **fijo** = recurrente con frecuencia definida, parte de la rutina; **gasto** = día a día variable; **apartado** = gasto esporádico previsible que se olvida presupuestar; **meta** = objetivo grande de mediano/largo plazo.
- **Estado actual**     : **iniciativa CAT.1 COMPLETA** (decisión validada con Esteban el 2026-07-13, ADR 014 sección "Validación 2026-07-13"). **CAT.1a** (Gastos↔Fijos): `CATEGORIAS_GASTO_USUARIO` ya no ofrece Vivienda ni Servicios públicos, hint retirado por completo (revisa la decisión 4 del ADR 014, ratificado por Esteban). **CAT.1b** (Apartados↔Metas): `PLANTILLAS_APARTADO` pasa de 17 a 20; sale Vacaciones (vive en Metas), "Matrícula o semestre" se divide en "Matrícula escolar" (el semestre universitario es Meta), "Útiles escolares" se amplía a "Útiles y uniformes", entran Veterinario/Mantenimiento del hogar/Seguro del hogar/Reparaciones inesperadas. **CAT.1c** (Metas): `CATEGORIAS_META_USUARIO` es el catálogo del formulario y ya no ofrece Cumpleaños ni Vacaciones. Fijos no esenciales (para LIM.1 punto 8) = **Streaming y Suscripciones** (Gimnasio y Telefonía esenciales, decisión explícita). ADR 029 D3 validada tal cual (su Fase 0 queda desbloqueada). **Sin bump de schema en ninguna rebanada**: precedente "Alimentación" v15 (CAT.1a), catálogo de plantillas sin referencia inversa (CAT.1b) y catálogo base intacto (CAT.1c), ver Riesgos.
- **Verificado contra** : GF.2 (2026-11-18): `GRUPOS_CATEGORIA_AGENDA`. Antes, GF.1 (2026-11-18): `CATEGORIAS_AGENDA`, `CATEGORIAS_AGENDA_RETIRADAS`, `RENOMBRES_CATEGORIA_AGENDA`, `esCategoriaAgenda`, `TAGS_CATEGORIA_AGENDA` y la migración v55. Antes, `28468b5` (2026-07-27, CAT.1c).
- **Gastos fijos desde GF.1** ([ADR 167](../DECISIONS/167-gastos-fijos-categorias-de-colombia.md), cambia la D2 del ADR 014): fijo = pago con fecha cuyo valor casi no cambia. 16 categorías; Mercado, Transporte y Mascotas solo en Día a día (retiradas: válidas al leer y editar, su chip vuelve solo al editar un fijo que la tiene); entran Medicina prepagada, Seguridad social, Impuestos y Servicio doméstico; "Internet y TV", "Celular" y "Otros" reemplazan a Internet, Telefonía y Otro. Educación sigue en las dos secciones. **Desde GF.2** ([ADR 177](../DECISIONS/177-el-gasto-fijo-en-cuatro-pasos-con-nombre.md) D2) el formulario las muestra en familias (`GRUPOS_CATEGORIA_AGENDA`: Casa, Conexión y entretenimiento, Salud y bienestar, Estudio, banco e impuestos, y Otros); las propias y la retirada que se edita van en "Tus categorías", y crear una ya no pide descripción.

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Catálogo de Gastos + filtro del formulario (CAT.1a cerrada) | `modules/core/constants.js` | `CATEGORIAS_GASTO`, `CATEGORIAS_GASTO_USUARIO` | ~414 |
| Catálogo de gastos fijos (GF.1) | `modules/core/constants.js` | `CATEGORIAS_AGENDA`, `GRUPOS_CATEGORIA_AGENDA` (GF.2: cada una en una familia, lo vigila un unitario), `CATEGORIAS_AGENDA_RETIRADAS`, `RENOMBRES_CATEGORIA_AGENDA`, `esCategoriaAgenda`, `CATEGORIA_AGENDA_ICONO`, `TAGS_CATEGORIA_AGENDA` | ~800 |
| Empresas por categoría de fijo (GF.1, ADR 167 D5) | `modules/core/constants.js` | `MARCAS` (tags `servicios`, `tv`, `internet`, `salud`, `seguros`, `gimnasio`) | ~380 |
| Renombres y "Otro" con nombre propio en datos guardados | `modules/core/storage.js` | migración v54 → v55 | ~760 |
| Plantillas de Apartados (CAT.1b cerrada) | `modules/dominio/apartados/logic.js` | `PLANTILLAS_APARTADO` | ~54 |
| Catálogo de Metas + filtro del formulario (CAT.1c cerrada) | `modules/core/constants.js` | `CATEGORIAS_META`, `CATEGORIAS_META_USUARIO`, `CATEGORIA_META_ICONO` | ~690 |
| Opciones del selector de meta (reinyecta la categoría retirada al editar) | `modules/dominio/metas/view.js` | inline en `renderFormMeta()`, sobre `CATEGORIAS_META_USUARIO` | ~355 |

**Dependencias y relaciones**: la decisión desbloquea CAT.3 (a qué sección pertenece una categoría personalizada), AP.5 (catálogo de la filosofía redefinida de Apartados), LIM.1 punto 8 (fijos no esenciales) y la Fase 0 del ADR 029 (etiquetado del catálogo de marcas).

**Riesgos**:

- **Una propia de Día a día con el nombre de una nativa nueva de fijos (GF.1)**: la migración v55 solo retira las propias de sección `fijo`. Una propia de Gastos llamada "Impuestos" o "Celular" sigue viva, pero `iconoDeCategoriaGasto` resuelve antes `CATEGORIA_AGENDA_ICONO` y su teja toma el glifo nativo. Raro y solo visual; si aparece, la salida es renombrarla.
- **Registros viejos con categorías retiradas (Gastos)**: gastos con "Vivienda"/"Servicios públicos" siguen mostrando su ícono vía `CATEGORIA_ICONO`, que conserva la entrada aunque el formulario ya no la ofrezca. La regla es filtrar solo el FORMULARIO, nunca borrar la entrada del mapa de íconos al retirar una categoría del catálogo visible.
- **`PLANTILLAS_APARTADO` no tiene esta trampa (hallazgo de CAT.1b)**: a diferencia de `CATEGORIA_ICONO`, un apartado ya creado NO referencia el catálogo de plantillas en su render; guarda su propio `nombre`/`icono` en el momento de crearlo (`_aplicarPlantilla()` copia el valor una sola vez). Retirar o renombrar una plantilla (Vacaciones, Matrícula o semestre, Útiles escolares) es seguro: los apartados existentes creados desde esas plantillas conservan su nombre e ícono guardados sin cambios, y la plantilla retirada simplemente deja de ofrecerse para apartados nuevos.
- **El guardarraíl de consistencia de TX.4** (misma etiqueta ⇒ mismo emoji entre catálogos) debe seguir verde tras cada rebanada: al renombrar o retirar, revisar que no queden etiquetas compartidas divergentes. TX.4 lee `CATEGORIA_META_ICONO`, que sigue cubriendo el catálogo base completo: retirar una categoría del formulario no la saca de ese guardarraíl.
- **Retirar una categoría de un catálogo que se puede editar (hallazgo de CAT.1c)**: filtrar el formulario no basta cuando la sección permite editar el registro (EDIT.1). Si el selector no ofrece la categoría guardada, al editar cae en la primera opción y una corrección de nombre borra la categoría y cambia el ícono. Regla: el selector reinyecta la categoría retirada **solo cuando ya estaba elegida**. Aplica a cualquier retiro futuro (CAT.3) en Metas y en las secciones que EDIT.1 vaya abriendo.

**Cambios pendientes**: ninguno de CAT.1 (iniciativa completa; la tarjeta sale del BOARD). **CAT.3 completa (2026-08-11, [ADR 058](../DECISIONS/058-categorias-personalizadas-globales.md))**, sus cuatro rebanadas cerradas: ver el bloque "Categorías personalizadas del usuario" más abajo. **CAT.4 cerrada (2026-07-31)**: sin hallazgos.

**Cambios realizados**:

- 2026-12-30 ICO.9 ([ADR 396](../DECISIONS/396-una-sola-familia-de-iconos.md)): la familia nueva de `p-*`: una figura llena, sin cuadro ni líneas negras. Su metal, de día y de noche, y su canto los escribe `scripts/metal-iconos.js` desde `COLORES`. "Carro o moto", de lo ya anotado, usa el de Carro.
- 2026-12-27 COL.1 ([ADR 365](../DECISIONS/365-un-color-una-sola-idea.md)): lo pagado en Fijos y en Deudas tiene tono propio (`fijos`, `deudas`) y `tejaCategoria()` lo pinta con el sello de su parte.
- 2026-12-27 ICO.8 ([ADR 353](../DECISIONS/353-las-categorias-con-grosor.md)): los `p-*` con canto de su color y tonos nuevos en Antojos y Mascotas.
- 2026-12-27 ICO.7 ([ADR 323](../DECISIONS/323-los-logos-vivos-y-el-metal-en-fijos.md) D3): las que solo están en Fijos también son `p-*`.
- 2026-12-26 ICO.5 ([ADR 322](../DECISIONS/322-el-metal-de-los-bancos-en-los-iconos-propios.md)): los `p-*` llevan el metal de los bancos en su color. Las líneas negras salieron con el ADR 396.
- 2026-12-26 ICO.3 ([ADR 318](../DECISIONS/318-la-barra-con-los-iconos-llenos.md) D3): Cuidado personal estrena el dibujo del usuario; los suyos no se simplifican.
- 2026-12-26 ICO.2 ([ADR 319](../DECISIONS/319-los-iconos-propios-y-moto-aparte-de-carro.md)): íconos propios `p-*` y un tono por categoría; Moto y Carro reemplazan a "Carro o moto", que queda para lo ya anotado; migración v62.
- 2026-12-21 CAT.5 ([ADR 259](../DECISIONS/259-las-categorias-que-finko-reconoce.md)): Tecnología y 9 subcategorías en Gastos; 4 fijos (Donaciones no esencial); Negocio y Jefe o empresa en Deudas; Natillera pasa de Deudas a Metas; migración v61.
- 2026-11-18 GAS.6 y MK.3a ([ADR 173](../DECISIONS/173-videojuegos-en-entretenimiento.md) y [172](../DECISIONS/172-las-marcas-que-faltaban.md)): Entretenimiento > Videojuegos (gusto); tags `movil`, `software` e `inversion` en `MARCAS`, con los operadores móviles, Microsoft 365, McAfee, Roblox, ViX, trii y Wenia.
- 2026-11-18 GF.2 ([ADR 177](../DECISIONS/177-el-gasto-fijo-en-cuatro-pasos-con-nombre.md)): las categorías del fijo en familias; crear una no pide descripción.
- 2026-11-18 GF.1 ([ADR 167](../DECISIONS/167-gastos-fijos-categorias-de-colombia.md)): Gastos fijos con las categorías y las empresas de Colombia; "Otros" sin ícono ni nombre propio; schema v55.
- 2026-11-15 SUS.2a ([ADR 147](../DECISIONS/147-gusto-o-necesidad-hormiga-sin-adivinar.md)): Gastos suma Mecato y un segundo nivel opcional (`SUBCATEGORIAS_GASTO`, forma del ADR 064) con el carácter de cada categoría y subcategoría (necesidad, gusto o depende). Solo Gastos: Metas conserva el suyo.

- **CAT.4 (2026-07-31)**: auditoría de las dos reglas (categoría/tipo antes que descripción, fecha por defecto = hoy en creación) sobre los ~8 formularios en alcance (Gastos, Ingresos fijos y puntuales, Transferencias, Deuda nueva, Abono a deuda, Gasto fijo, Inversiones, Personales/préstamos, Ahorro/aporte): las dos reglas ya se cumplían en todos. `fechaObjetivo` (Apartados) y `fechaLimite` (Metas) quedan fuera de alcance: son fecha meta futura opcional, no fecha de registro/movimiento. Cierre sin cambios de código.

- **CAT.1a (2026-07-13)**: `CATEGORIAS_GASTO_USUARIO` excluye Vivienda y Servicios públicos (además de Deudas/Ahorro/Alimentación, ya excluidas); `CATEGORIAS_GASTO` (catálogo base) las conserva para `CATEGORIA_ICONO` y la validación de límites existentes. `CATEGORIAS_TIPICAMENTE_FIJAS` eliminada de `constants.js`; `#hint-categoria-fija` eliminado de `renderFormGasto()`; su listener de `change` eliminado de `_montarFormGasto()`. Sin bump de schema.
- **CAT.1c (2026-07-27)**: `CATEGORIAS_META_USUARIO` (nueva, filtra `CATEGORIAS_META`) excluye Cumpleaños y Vacaciones; el catálogo base y `CATEGORIA_META_ICONO` los conservan para el render legado. El armado de opciones de `metas/view.js` (inline, no es función propia) lee el catálogo curado y reinyecta la categoría retirada cuando la meta editada ya la tenía. Sin bump de schema.
- **CAT.1b (2026-07-13)**: `PLANTILLAS_APARTADO` (`apartados/logic.js`) 17→20 plantillas. Sale Vacaciones ✈️. "Matrícula o semestre" 🎓 → "Matrícula escolar" 🎓. "Útiles escolares" 📚 → "Útiles y uniformes" 🎒. Entran Veterinario 🩺, Mantenimiento del hogar 🛠️, Seguro del hogar 🛡️, Reparaciones inesperadas 🧰. Sin cambios en `_aplicarPlantilla()`/`renderFormApartado()` (agnósticos al contenido del catálogo). Sin bump de schema.

---

## Categorías personalizadas del usuario (TX.9b, y su extensión CAT.3)

- **Objetivo**          : el usuario crea sus propias categorías con nombre e ícono, y valen igual que las nativas. **CAT.3** las extendió a Gastos fijos con la sección como campo del objeto, oferta filtrada por sección y resolución de ícono global ([ADR 058](../DECISIONS/058-categorias-personalizadas-globales.md), 5 decisiones).
- **Estado actual**     : **TX.9b, CAT.3 y MEJ.3 en producción.** **MEJ.3 ([ADR 229](../DECISIONS/229-tu-letra-y-tus-categorias.md) D3 a D5)** las administra en Ajustes, "Tus categorías": crear, renombrar (los registros pasan al nombre nuevo), cambiar el ícono, archivar (`archivada: true`, deja de ofrecerse pero sigue pintando) y borrar pasando sus gastos, fijos y límite a otra de la misma sección, con Deshacer. Las reglas sin DOM viven en `infra/categorias-propias.js` (el validador se mudó ahí; `gastos/logic.js` lo reexporta). Las nativas no se tocan. `S.categoriasPersonalizadas` es `{id, nombre, icono, fechaCreacion, seccion, archivada?}[]` (`seccion: 'gasto' | 'fijo'`, D1, migración v30 a v31; existentes backfilleadas a `'gasto'`); la clave funcional sigue siendo el **`nombre`**, que es lo que se guarda en `Gasto.categoria`/`Compromiso.categoria` igual que una nativa. `id` y `fechaCreacion` los inyecta el helper genérico `guardar()` de `infra/crud.js`. La **resolutora** (D2) fusiona `CATEGORIA_ICONO` y `CATEGORIA_AGENDA_ICONO` antes de caer a la personalizada, e ignora `seccion` a propósito. El **validador** (D4) compara contra los dos catálogos nativos completos. El formulario de gasto fijo (`renderFormGastoFijo()`) ofrece las personalizadas de `seccion: 'fijo'` y un chip sentinela propio (`'__nueva__'`, distinto del `'__nueva__'` de Gastos: son sentinelas locales a cada form, nunca se comparan entre sí) porque `'Otro'` ya es miembro literal del catálogo de Agenda y no puede reusarse como disparador. `validarCompromiso()`/`normalizarCompromiso()` reciben `personalizadasFijo` (tercer parámetro, default `[]`, retrocompatible con Deudas que no lo pasa). Antes de MEJ.3 no había edición ni borrado.
- **Verificado contra** : MEJ.3 (2026-12-17): `infra/categorias-propias.js`, `config/categorias.js`, `propiasParaElegir()` en `presupuesto/view.js` y `renderFormGastoFijo()`, `data-archivada` en `gastos/view.js` y `gastos/telefono.js`. Antes: `db81eee` (2026-08-11, CAT.3c/CAT.3d).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| El array en el estado (contrato en JSDoc) | `modules/core/state.js` | `categoriasPersonalizadas` | ~421 |
| Migración v30 a v31 (`seccion`) | `modules/core/storage.js` | idempotente, backfill `'gasto'` | ~447 |
| **Resolutora, punto único** | `modules/core/constants.js` | `iconoDeCategoriaGasto(categoria, personalizadas)` | ~529 |
| Catálogo de íconos elegibles (29, cerrado) | `modules/core/constants.js` | `ICONOS_CATEGORIA_PERSONALIZADA` | ~487 |
| Validador del alta (D4: dos catálogos nativos) | `modules/dominio/gastos/logic.js` | `validarCategoriaPersonalizada()` | ~314 |
| Alta desde Gastos (estampa `seccion: 'gasto'`) | `modules/dominio/gastos/index.js` | `_guardarGasto()`, chip sentinela `'__nueva__'` | ~66 |
| Chips del formulario de gasto | `modules/dominio/gastos/view.js` | nativas, personalizadas, sentinela | ~612 |
| Alta desde Gastos fijos (CAT.3c, estampa `seccion: 'fijo'`) | `modules/dominio/agenda/index.js` | `_guardarGastoFijo()`, chip sentinela `CATEGORIA_NUEVA_VALUE_FIJO` | ~237 |
| Chips del formulario de gasto fijo (CAT.3c) | `modules/dominio/agenda/view.js` | `renderFormGastoFijo()`: nativas, personalizadas de `seccion: 'fijo'`, sentinela | ~907 |
| Gate de escritura de Gastos fijos (CAT.3c) | `modules/dominio/compromisos/logic/modelo.js` | `validarCompromiso()`, `normalizarCompromiso()`, `_categoriaFijoConNombreAuto()`: tercer parámetro `personalizadasFijo` | ~55, ~252, ~417 |

**Las 7 superficies que leían el mapa crudo, cerradas por CAT.3b**: las tres últimas fallaban con una personalizada de Gastos antes del cierre (D3 del ADR 058). Las 7 pasan ahora por `iconoDeCategoriaGasto()`:

| # | Archivo | Qué pinta |
|---|---|---|
| C1 | `modules/dominio/agenda/view.js` (`_renderDetalleItem`) | detalle del día del calendario |
| C2 | `modules/dominio/agenda/view.js` (`renderFormGastoFijo`) | chips del formulario de gasto fijo |
| C3 | `modules/dominio/gastos/logic.js` (`iconoPorOrigen`, 3er parámetro `personalizadas`) | gasto nacido de un fijo |
| C4 | `modules/dominio/tesoreria/views/distribucion.js` (`_iconoNecesidad`) | checklist de Necesidades |
| C5 | `modules/dominio/presupuesto/view.js` (`_renderEnvelope`) | envelope de un límite |
| C6 | ~~`modules/dominio/presupuesto/view.js` (`renderPanelLimites`)~~ | retirado con INI.1 (ADR 149): el límite en Inicio va en "Novedades" con la teja de Límites, sin ícono de categoría |
| C7 | `modules/dominio/resumen/view.js` (`renderPanelResumen`) | categoría top de la semana, en Inicio |

**Los 3 gates de escritura de Gastos fijos, cerrados por CAT.3c**: `compromisos/logic/modelo.js:276` (rechazo duro), `:414` (descarte a `null` en silencio) y `:55` (auto-nombre de AG.4) ya aceptan una personalizada de `seccion: 'fijo'`, no solo `CATEGORIAS_AGENDA`. Los dos espejos de la UI, cerrados igual: `agenda/index.js` prefill al editar y `_syncCategoriaGastoFijo()` (toggle de nombre-auto y de los campos de categoría nueva).

**Dependencias y relaciones**: `iconoDeCategoriaGasto()` es pura (recibe las personalizadas por parámetro, el caller lee `S`) y está cableada en 7 sitios del lado Gastos y Presupuesto. `validarPresupuesto` es el **único** validador que ya recibe las personalizadas (`presupuesto/logic.js:558`, cableado en `presupuesto/index.js:97`). **TX.4 sube de guardarraíl a dependencia** con el ADR 058 D2: la resolución global se apoya en que dos catálogos nativos nunca den símbolos distintos a la misma etiqueta, y las 5 etiquetas compartidas (Servicios públicos, Mercado, Educación, Transporte, Mascotas) hoy coinciden.

**Riesgos**:

- **Colisión de nombre con el catálogo de Agenda: cerrada por CAT.3a.** `validarCategoriaPersonalizada` ya compara también contra `CATEGORIAS_AGENDA`. Una personalizada creada **antes** de CAT.3a con un nombre que hoy colisiona (ej. "Arriendo") conserva su categoría y sus gastos: D4 valida altas nuevas, nunca reescribe lo guardado (misma regla que CAT.1a).
- **Sin validación de longitud ni de cantidad**: el input no tiene `maxlength` y no existe ningún tope de cuántas personalizadas se pueden crear.
- **El roundtrip de CSV no recrea la entrada**: `import/logic.js:176` acepta cualquier texto como categoría, así que exportar e importar conserva el **nombre** pero no vuelve a crear la personalizada en `S`; el gasto importado queda sin ícono asociado.
- **Una archivada sigue en los registros viejos**: los formularios la esconden (`propiasParaElegir()`, `[data-archivada]` en `styles/utils.css`) salvo que el registro que se edita ya la tenga.
- **Precedencia de `iconoPorOrigen`**: un gasto nacido de un fijo o de un abono hereda el ícono del compromiso y la personalizada nunca se consulta (`gastos/view.js:441`).

**Cambios pendientes**: ninguno de CAT.3 (iniciativa completa, sale del BOARD). Renombrar y eliminar, que el ADR 058 dejó fuera, los cerró MEJ.3. Esconder las nativas quedó fuera (alternativa del ADR 229). Fuera de alcance por decisión del ADR 058: Apartados y Metas (catálogos de otra naturaleza), Ingresos, roundtrip de CSV (riesgo ya documentado arriba).

**Cambios realizados**: `TX.9b`: creación de la funcionalidad (detalle en el CHANGELOG). `2026-07-31 (ADR 058)`: mapeo completo de origen y destino, sin cambios de código. `2026-08-01 (CAT.3a)`: campo `seccion`, migración v30 a v31, resolutora global, validador D4 (detalle en el CHANGELOG). `2026-08-03 (CAT.3b)`: los 7 accesos crudos pasan por la resolutora, incluidos los 3 que ya fallaban (detalle en el CHANGELOG). `2026-08-11 (CAT.3c/CAT.3d)`: Gastos fijos ofrece y acepta personalizadas (chip sentinela propio, tres gates de escritura + dos espejos de UI); CAT.3d verificó end-to-end que las 3 superficies ya resueltas por CAT.3b pintan correcto con una personalizada real de `seccion: 'fijo'`, sin cambios de código adicionales. `2026-12-17 (MEJ.3, ADR 229)`: renombrar, cambiar el ícono, archivar y borrar pasando los registros, desde Ajustes.

# Arquitectura - Finko Claude

> Revisado: 2026-12-18.

> Documento vivo: se actualiza cuando cambia una capa, entra un dominio o se introduce un patrón nuevo. Historial: `git log -- docs/ARCHITECTURE.md`.
>
> **Dos mitades:** las secciones 1 a 12 responden **cómo está construido** el sistema. La 13 responde **dónde está cada cosa**: si vienes a arreglar algo y no sabes por dónde empezar, ve directo a la 13.

## Índice

| Sección | Responde |
|---|---|
| [1. Visión general](#1-visión-general) | qué tipo de aplicación es y cómo se reparte en carpetas |
| [2. Capas y responsabilidades](#2-capas-y-responsabilidades) | qué hace cada archivo de `core/`, `infra/` y `ui/`, y los 19 dominios |
| [3. Flujo de datos](#3-flujo-de-datos) | la secuencia invariante desde el clic hasta el re-render |
| [4. Estado - Singleton `S`](#4-estado---singleton-s) | cómo se lee y se muta el estado, y qué está prohibido |
| [5. Persistencia](#5-persistencia---storagejs) | `localStorage`, el debounce de `save()` y el patrón de migración |
| [6. Sistema de eventos](#6-sistema-de-eventos---eventbus) | los 12 eventos reales, quién los emite y quién los escucha |
| [7. HTML - contrato de eventos](#7-html---contrato-de-eventos) | por qué no hay `onclick` y cómo funciona `data-action` |
| [8. CSS - capas `@layer`](#8-css---capas-layer) | el orden de cascada, el sistema de íconos SVG y la tipografía |
| [9. PWA y Service Worker](#9-pwa-y-service-worker) | qué se precachea y cuándo hay que bumpear `CACHE_NAME` |
| [10. Reglas innegociables](#10-reglas-innegociables-adn-del-proyecto) | las 12 reglas del ADN (fuente única en `CLAUDE.md`) |
| [11. Convenciones de naming](#11-convenciones-de-naming) | cómo se nombra un dominio, un token, un evento, un commit |
| [12. Árbol de dependencias](#12-árbol-de-dependencias-entre-módulos) | qué puede importar a qué, y la regla de no acoplar dominios |
| **[13. Mapa operativo](#13-mapa-operativo-dónde-vive-cada-cosa)** | **dónde tocar por sección visible, estilos, tests y síntoma → dónde mirar** |

---

## 1. Visión general

Finko es una **PWA offline-first de página única (SPA)**. No hay servidor propio: todo vive en el dispositivo, que es la copia que manda; con la cuenta opcional, Supabase sincroniza una copia (ADR 096).

```
Navegador
  │
  ├─ index.html          → Shell (estructura, modales, navegación, sprite SVG)
  ├─ service-worker.js   → Cache-first (offline garantizado)
  ├─ styles/main.css     → Design system vía @layer
  └─ modules/            → ES6 modules (sin bundler)
       ├─ core/          → Estado + persistencia + constantes
       ├─ infra/         → Utilidades transversales
       ├─ ui/            → Navegación + eventos + shell
       └─ dominio/       → Lógica financiera por área (19 dominios)
```

---

## 2. Capas y responsabilidades

### 2.1 `modules/core/`

La capa más baja. Ningún otro módulo puede importar desde acá hacia arriba.

| Archivo | Responsabilidad |
|---|---|
| `state.js` | Singleton `S` mutable (`createInitialState()`) + `EventBus` pub/sub |
| `storage.js` | Persistencia en `localStorage` (clave `fk_v1`) + migraciones idempotentes (`SCHEMA_VERSION`) |
| `constants.js` | Constantes legales colombianas (SMMLV, UVT, GMF, `LEGAL_POR_ANIO`), catálogos de categorías por dominio, mapeo sección → grupo financiero |

### 2.2 `modules/infra/`

Utilidades transversales sin dependencias de dominio.

| Archivo | Responsabilidad |
|---|---|
| `utils.js` | Formateo de moneda (`f()`), fechas, diálogos (`dialogo()`) |
| `render.js` | `renderSmart()`, `programarRender()`, `updSaldo()`, `updateBadge()`, `renderAll()`, `registrarRender()` |
| `a11y.js` | `announce()` para lectores de pantalla, `trapFocus()`/`releaseFocus()` para modales |
| `crud.js` | Helper genérico: `guardar()`/`editar()`/`eliminar()` sobre `S`, emite `state:change` |
| `router.js` | Hash routing con hashes abreviados que no coinciden con la sección (`#dash`, `#gast`; tabla `SECTIONS`) |
| `financiero.js` | Fórmulas financieras puras compartidas: `calcularCDT`, `calcularCredito` (sistema francés), `calcularInteresCompuesto`, `calcularRegla72`, `calcularRentabilidadReal`, `validarCampos` |
| `cuenta-helper.js` | Patrón compartido "0/1/varias cuentas": `renderSelectorCuenta()` + `resolverPagoConPreferida()`, usado por Gastos, Deudas, Apartados y Metas |
| `distribuir-pago.js` | `distribuirPago()`: reparte un monto entre varias cuentas cuando ninguna alcanza sola |
| `icons.js` | `icon(id)` y `emptyArt(id)`: helpers que referencian el sprite SVG inline de `index.html` |
| `svg.js` | Gráficos SVG generados: `sparkline`/`donut` para Análisis, `progressRing`/`arcoProgreso` y `siluetaMeta` (silueta que se llena por altura, DIS.19) |
| `bolsas.js` | El plan de aportes de una bolsa con fecha: `diasHastaFecha`, `planDeReferencia`, `estadoDeBolsa`. Lo lee Apartados (ARQ.1) |
| `portafolio.js` | Lo invertido, su proyección al vencimiento y la geometría del gráfico de dos columnas: de `esProyectable` a `columnasPortafolio`. Lo lee Inversión |
| `taxonomia.js` | La estructura de dos niveles, una sola vez ([ADR 064](DECISIONS/064-estructura-de-dos-niveles.md)): `hijosDeCategoria`, `hijoPorId`, `categoriasConHijos`. Recibe el catálogo por parámetro |
| `csv.js` | Parser/serializador CSV para importar/exportar gastos |
| `notificaciones.js` | Web Notifications API para recordatorios |
| `fuentes.js` | La única puerta a datos externos ([ADR 223](DECISIONS/223-integraciones-por-una-sola-puerta.md)): `pedirFuente()` con interruptor, tope, pausa y tiempo límite. Ninguna pantalla llama a `fetch` de un tercero |
| `indicadores.js` | Los valores que cambian con el tiempo, al día ([ADR 224](DECISIONS/224-valores-al-dia.md)): `actualizarIndicadores()` al abrir (hoy, la TRM por `cotizaciones.js`) y `dolarHoy()` para leer. |
| `form-errors.js` | Mensajes de error en formularios |
| `bancos.js` | Catálogo de bancos colombianos + resolución de ícono por banco |
| `animate.js` | Animación (count-up, llenado) con `prefers-reduced-motion` |
| `sw-register.js` | Registro del Service Worker; avisa de versión nueva, no recarga (ADR 097) |
| `avisos.js` | Motor único de avisos: arma la lista y la filtra por preferencia de sección ([ADR 066](DECISIONS/066-motor-unico-de-avisos.md)) |
| `vencimientos.js` | Motor compartido de vencimientos: ocurrencias de una obligación o ingreso según su periodicidad ([ADR 041](DECISIONS/041-motor-vencimientos-y-distribucion-v2.md)) |
| `naturaleza.js` | Qué es cada gasto (consumo, con tarjeta, pago de fijo, pago de deuda) y sus dos lentes: consumo y lo que sale del ingreso ([ADR 139](DECISIONS/139-la-naturaleza-de-un-gasto.md)). Toda suma de gastos elige una |
| `pago-compromiso.js` | Registrar el pago o abono de un compromiso, un solo camino para todas las superficies (ARQ.2) |
| `credito-ingreso.js` | Registrar el cobro de un crédito automático de ingreso fijo, espejo de `pago-compromiso.js` desde el otro lado (PA.1b, ADR 052) |
| `sugerencias-categoria.js` | Motor único de sugerencia por categoría ([ADR 044](DECISIONS/044-motor-unico-de-sugerencia-por-categoria.md)) |
| `memo.js` | Memoización de derivaciones puras, invalidada por `state:change` |
| `marcas.js` | Resolución de identidad de marca desde texto libre ([ADR 025](DECISIONS/025-logotipos-de-marca-y-tejas.md) D4) |
| `lector-pesos.js` | Montos, fechas, horas y NIT en un texto leído (puro, ADR 228) |
| `adjuntos.js` | El único almacén de archivos: IndexedDB `fk_adjuntos` (ADR 228 D10, [ADR 232](DECISIONS/232-guardar-documentos-en-el-telefono.md)) |
| `icon-picker.js` | Selector compacto de ícono para categorías y entidades personalizadas (CAT.2) |
| `markdown.js` | Conversor mínimo de Markdown a HTML, solo el subconjunto que usan los documentos legales |
| `hormiga.js` | Criterio único de gasto hormiga (tope y resumen del mes) |
| `ruta-aprende.js` | Catálogo de la ruta de Aprende y su conteo (lo leen Aprende y Logros) |

### 2.3 `modules/ui/`

Bootstrap y orquestación de la interfaz.

| Archivo | Responsabilidad |
|---|---|
| `bootstrap.js` | Entry point: `loadData()` → registra dominios → `initAcciones()` → `initShell()` → `initRouter()` → `initOnboarding()` → `renderAll()` |
| `shell.js` | Sidebar, toggle de tema, navegación entre secciones |
| `actions.js` | Delegador central de `data-action` - único lugar con `addEventListener('click', ...)` en `document` |
| `modales.js` | Factory de modales: `abrirModal()` (trapFocus + `inert` en el fondo), `cerrarModal()` (releaseFocus), `resetModal()` |
| `confirm.js` | Overlay de confirmación (reemplaza `confirm()` nativo) |
| `onboarding.js` | Wizard de bienvenida para usuario nuevo (`!S.onboarded`) |
| `proposito.js` | Banner de "propósito de sección" (qué resuelve cada sección), patrón de [ADR 016](DECISIONS/016-banner-proposito-de-seccion.md). Desde la revisión del ADR ya no colapsa: es divulgación progresiva, sin acciones de colapsar/expandir |
| `comparador.js` | Columnas comparables de varias bolsas contra la marca de su plan: `htmlComparador()` + `pieComparador()`. Puro, sin DOM. Lo usa la lista de Apartados |
| `menu-mas.js` | Menú "Más" (secciones que no caben en la bottom nav móvil) |
| `bloque-gastos.js` | Franja de lentes del bloque Gastos en móvil ([ADR 069](DECISIONS/069-bloque-gastos-en-la-barra-movil.md)): inyecta las pestañas "Lo que gastaste" / "Por pagar" / "Límites" en las tres secciones y pinta su estado. Navegación por hash, sin contenedor de estado nuevo |
| `bloque-ahorro.js` | Barra de lentes de Ahorro en móvil (ADR 104): la de Gastos, en las cuatro secciones; sin casa es la única forma de recorrer el bloque (ADR 125). Orden: `MODALIDADES_AHORRO` |
| `install-prompt.js` | Prompt de instalación de la PWA (`beforeinstallprompt`) |
| `bloqueo-acceso.js` | Candado de acceso local: gate de PIN al abrir y `confirmarPin()` para acciones críticas ([ADR 063](DECISIONS/063-candado-de-acceso-local.md)) |
| `aceptacion-legal.js` | Aceptación obligatoria versionada del paquete legal (LEG.2) |
| `registrar.js` | Contenido dinámico de la hoja "Registrar" ([ADR 024](DECISIONS/024-reorganizacion-navegacion-movil.md)) |
| `novedades.js` | Resumen de novedades tras actualizar, contra `S.config.ultimaVersionVista` (UPD.1) |
| `sw-aviso.js` | Aviso de versión nueva con el botón Actualizar |
| `toast.js` | Aviso visual efímero genérico de la app (GAS.2a); `.logro-toast` es el caso previo y propio de Logros |

### 2.4 `modules/dominio/`

Cada dominio vive en su propia carpeta. Los dominios simples tienen 3 archivos; los que crecieron dividen `view.js` en una carpeta `views/` (barrel).

```
dominio/nombre/
  ├─ logic.js         → Cálculos puros. SIN DOM. Testeable en Node/Vitest.
  ├─ view.js          → Genera HTML (innerHTML). Importa logic.js.
  │    (o views/*.js  → sub-módulos + barrel, cuando view.js supera ~300 líneas)
  └─ index.js         → API pública: wiring de acciones, registro de render, EventBus.
```

Cuando el dominio entero crece (caso `tesoreria/`, N.3 2026-07-05), el mismo corte se aplica a las tres capas, con un archivo por subsistema funcional:

```
dominio/nombre/
  ├─ logic.js          → barrel: re-exporta la API pública de logic/*.js
  ├─ view.js           → barrel: re-exporta views/*.js (+ render completo del dominio)
  ├─ index.js          → coordinador: llama a los init de acciones/, EventBus, primer render
  ├─ logic/<sub>.js    → funciones puras por subsistema
  ├─ views/<sub>.js    → HTML por subsistema
  └─ acciones/<sub>.js → handlers data-action por subsistema
```

Los barrels mantienen la API estable: tests y consumidores siguen importando de `logic.js`/`view.js` sin enterarse del corte. Los archivos nuevos deben agregarse al precache de `service-worker.js`.

21 carpetas bajo `dominio/` (algunas sin `logic.js` porque son de solo lectura o coordinación):

| Dominio | Área funcional | Notas |
|---|---|---|
| `agenda/` | Calendario de pagos: la vista de fechas sobre `compromisos` (sección visible "Calendario") | desde la ficha 05 (ADR 069) ya no crea ni edita gastos fijos; conserva "Marcar pagado" (depende del mes visible, BUG-015) y los pagos automáticos de PA.1 |
| `ahorro/` | Fondo de emergencia + hábito de aportar, y `MODALIDADES_AHORRO` (orden y etiquetas de las cuatro lentes) | el fondo vive en `#fondo` desde DIS.18; `#ahorro` redirige ahí desde que se retiró la casa ([ADR 125](DECISIONS/125-ahorro-abre-en-el-fondo.md)) |
| `aprende/` | Ruta de nueve unidades y lección a pantalla completa ([ADR 092](DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md)) | contenido en `lecciones/*.js`, cargado con `import()` |
| `analisis/` | Salud financiera, patrimonio neto, gráficos, comparaciones | |
| `apartados/` | Sobres para gastos previsibles (SOAT, impuestos, etc.) | |
| `compromisos/` | Gastos fijos + deudas (Avalancha/Bola de nieve) + pago en lote (sección visible "Por pagar") | `view.js` partido en `views/` (alertas, dashboard, estrategia, estrategia-impacto, formularios, lista, lote); `logic.js` partido en `logic/` (modelo, alertas, estrategia, abonos), ambos con barrel |
| `documentos/` | Lector de recibos (ADR 228) | `imagen.js` y `logic.js` puros; `motor.js` llega con `import()` |
| `config/` | Ajustes, perfil, exportar/importar backup completo | sin `logic.js` propio; suma `bloqueo.js` (candado con PIN) y `legal.js` (aceptación versionada) |
| `export/` | Serialización de gastos a CSV (`gastosACSV`) | solo `logic.js`, sin UI propia (se invoca desde `config`) |
| `gastos/` | Gastos variables, categorías, detector de hormigas | |
| `import/` | Importación de gastos desde CSV con preview y detección de duplicados | |
| `informes/` | "Tu informe": un periodo en PDF o Excel ([ADR 233](DECISIONS/233-informes-en-excel-y-pdf.md)); PDF tipo extracto (ADR 240) | `extracto.js`, `excel.js` y `pdf.js` puros, con `import()`; sobre `infra/zip.js`, `xlsx.js` y `pdf.js` |
| `inversiones/` | Portafolio real (CDT, fondo, cripto, acciones) | |
| `logros/` | Sistema de logros y rachas (gamificación) | `view.js` llena la lente `#progreso` (APR.1d) |
| `metas/` | Objetivos de ahorro con fecha límite | |
| `movimientos/` | Ledger unificado: deriva la actividad de gastos, ingresos puntuales, aportes y transferencias | sin colección propia, es una vista derivada; las acciones de cada fila las delega al dominio dueño según `m.tipo` |
| `personales/` | Préstamos que el usuario otorga a terceros ("Me deben") | |
| `presupuesto/` | Límites de gasto (envelope budgeting) por categoría y por grupo financiero | |
| `resumen/` | Card de resumen semanal en Inicio (agregación de solo lectura) | |
| `tesoreria/` | Cuentas bancarias, ingresos, "Distribuir mi ingreso" (sección visible "Mis cuentas") | dividido por subsistema: `logic/`, `views/` y `acciones/` con `cuentas.js`, `ingresos.js`, `distribucion.js` y `transferencias.js` cada una; `logic.js`/`view.js` son barrels |

---

## 3. Flujo de datos

```
Usuario interactúa
  │
  ▼
data-action (delegado en actions.js)
  │
  ▼
Handler del dominio
  │  mutación de S (directa o vía infra/crud.js)
  ▼
save()          → localStorage (debounced 200ms) + flush inmediato en visibilitychange/pagehide
  │
  ▼
EventBus.emit('state:change', { section })
  │
  ▼
render.js       → programarRender(fn) → cola dedupada, vaciada en microtask (PERF.6)
  │                 renderSmart(fn, key) → solo pinta si la sección es visible
  ▼
view.js del dominio → innerHTML actualizado
```

**Regla invariante:** toda mutación de `S` debe seguir esta secuencia exacta.
Nunca mutar `S` sin `save()`. Nunca renderizar sin que `S` esté actualizado.

**Reactivo vs. directo (PERF.6).** Un listener de `state:change` que pinta un panel **agenda** con `programarRender(fn)`, y `fn` es una función de módulo (el dedup es por identidad). Navegación, arranque y `renderAll` siguen síncronos. Consecuencia: tras emitir, el DOM del panel no está actualizado en la línea siguiente.

---

## 4. Estado - Singleton `S`

`state.js` exporta un único objeto `S` mutable, creado por `createInitialState()`. Toda la app comparte la misma referencia.

```js
// state.js
export const S = createInitialState();

export const EventBus = {
  on(event, fn) { ... },
  off(event, fn) { ... },
  emit(event, data) { ... },  // nunca lanza: excepciones de listeners se loguean y se ignoran
};
```

**Reglas:**
- `S` es el único source of truth.
- No se permite reactivity, proxies ni observers sobre `S`.
- Toda lectura de `S` es síncrona y directa (`S.gastos`, `S.compromisos`, `S.cuentas`, etc.).
- Los tipos de cada slice (`Cuenta`, `Gasto`, `Compromiso`, `Meta`, `Apartado`, `Personal`, `Ahorro`, `Inversion`, `Config`...) están documentados con JSDoc en `state.js`.

---

## 5. Persistencia - `storage.js`

- Clave en localStorage: **`fk_v1`** (`STORAGE_KEY`).
- Los documentos guardados (fotos y PDF) no van en `fk_v1`: viven en IndexedDB `fk_adjuntos` (`infra/adjuntos.js`, [ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md) D10); `fk_v1` guarda a lo sumo su id.
- `loadData()` aplica todas las migraciones en orden al cargar, hasta `SCHEMA_VERSION` (bump con cada migración; ver el archivo para el valor actual).
- `save()` está debounced 200ms para no saturar escrituras.
- `initFlushOnHide()` (registrado en `bootstrap.js`) fuerza un flush inmediato en `visibilitychange` (hidden) y `pagehide`, para no perder el último cambio si la pestaña se cierra antes de que corra el debounce.
- Cada bump de schema crea una nueva función de migración idempotente.

```js
// Patrón de migración
function migrate_vN_to_vNplus1(data) {
  if (data._version >= N + 1) return data;
  // ... transformación ...
  data._version = N + 1;
  return data;
}
```

---

## 6. Sistema de eventos - EventBus

El EventBus en `state.js` desacopla dominios entre sí. Ningún dominio importa a otro dominio directamente.

```js
// Emitir desde un dominio
EventBus.emit('state:change', { section: 'gastos' });

// Escuchar desde render.js
EventBus.on('state:change', ({ section }) => renderSmart(renderGastos, section));
```

Los eventos del sistema (verificados el 2026-10-24):

| Evento | Quién lo emite | Quién lo escucha |
|---|---|---|
| `state:change` | `infra/crud.js` tras cualquier mutación genérica; también dominios con lógica propia (`tesoreria/`, `ahorro/`) | `render.js` (re-render inteligente por sección) |
| `state:save` | `storage.js` tras cada guardado exitoso | feedback UI opcional |
| `theme:change` | `ui/shell.js` al alternar modo oscuro/claro | listeners de tema |
| `onboarding:completado` | `ui/onboarding.js` al cerrar el wizard | `bootstrap.js` |
| `distribucion:aplicar` | `tesoreria/index.js` al confirmar "Distribuir mi ingreso" | `ahorro/`, `metas/`, `apartados/`, `inversiones/`, `compromisos/` (cada uno aplica su porción de `items`) |
| `distribuir:abrir` | `agenda/index.js` y `tesoreria/acciones/distribucion.js` | `tesoreria/index.js` (abre el asistente de distribución desde otra sección sin importarla) |
| `cuenta:crear` | `infra/cuenta-helper.js` y `ui/actions.js` cuando una acción necesita una cuenta y no hay ninguna | `tesoreria/acciones/cuentas.js` (abre el formulario de cuenta nueva) |
| `indicadores:actualizados` | `ui/bootstrap.js` cuando terminan de llegar el dólar, la inflación y la usura | `config/index.js` (repinta solo las filas de Valores al día) |
| `storage:cuota` | `core/storage.js` cuando el uso de `localStorage` deja el nivel `ok` | `config/index.js` (aviso de cuota en Ajustes) |
| `storage:error` | `core/storage.js` cuando un guardado falla | `config/index.js` (aviso de error de persistencia) |
| `bloqueo:abierto` | `ui/bloqueo-acceso.js` o `ui/quien-usa.js` cuando el PIN libera la app | `bootstrap.js` (encadena el gate legal detrás del candado) |
| `legal:aceptado` | `ui/aceptacion-legal.js` al aceptar la versión vigente de los documentos | `bootstrap.js` (cierra el gate y sigue el arranque) |
| `hormiga:limite` | `aprende/index.js` (Aplícalo, APR.1b) | `presupuesto/index.js` (pone el límite de gastos pequeños) |
| `seccion:pintada` | `ahorro/index.js` (Fondo, APR.2a) | `aprende/index.js` (llena la oferta de lección) |
| `perfil:cambio` | `infra/perfiles.js` (`entrarComo()`, APR.3a) | `ui/quien-usa.js` (piel) y `nino/index.js` (pinta) |
| `familia:agregar` | `ui/quien-usa.js` ("Agregar un niño") | `config/familia.js` (abre el alta) |
| `nino:vista` | `aprende/index.js` (cierre del niño) | `nino/index.js` (cambia de pantalla) |
| `gasto:registrar` | `config/familia.js` (mesada, premio) | `gastos/index.js` (guarda y descuenta) |
| `nivel:cambio` | `infra/nivel.js` (`elegirNivel()`, NIV.1) | `analisis/index.js` (vista del nivel) |

`distribucion:aplicar` es el ejemplo canónico de orquestación cross-dominio sin acoplar dominios: `tesoreria` no importa `metas` ni `apartados`, solo emite un evento con la lista de `items`; cada dominio destino decide si le corresponde algo y lo aplica.

---

## 7. HTML - contrato de eventos

**0 `onclick=""` en HTML estático.** Toda interacción usa atributos `data-action`:

```html
<!-- Correcto -->
<button data-action="guardar-gasto" data-arg-id="123">Guardar</button>

<!-- Incorrecto - NO hacer -->
<button onclick="guardarGasto(123)">Guardar</button>
```

`actions.js` tiene un único listener en `document`:
```js
document.addEventListener('click', e => {
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (action) dispatch(action, e);
});
```

---

## 8. CSS - capas `@layer`

```css
@layer reset, base, tokens, layout, components, modals, themes, a11y, responsive, identidad, inicio, captura, utils;
```

| Capa | Contenido |
|---|---|
| `reset` | Normalización cross-browser |
| `base` | Tipografía base, box-sizing, focus visible global |
| `tokens` | Variables CSS (paleta, tipografía, espaciado, radii, sombras, colores por dominio `--fk-dom-*`) |
| `layout` | Shell de app, sidebar, main content, Bento Grid |
| `components` | `.btn`, `.card`, `.input`, `.chip`, `.modal`, `.list-item`... Barrel `styles/components.css` → 8 sub-módulos en `styles/components/` (`atoms`, `buttons`, `forms`, `domain`, `analysis`, `charts`, `config`, `nudges`) |
| `modals` | Overlay, animaciones de apertura/cierre |
| `themes` | Modo oscuro (default) y claro (`body.light-theme`) |
| `a11y` | `prefers-reduced-motion`, alto contraste, `forced-colors` |
| `responsive` | Breakpoints: 1680px / 1440px / 1024px / 768px / 540px / 360px |
| `inicio` | Inicio en el teléfono, entero (`styles/inicio.css`, [ADR 270](DECISIONS/270-inicio-por-niveles-en-el-telefono.md)); va después de `identidad` |
| `utils` | `.sr-only`, `.visually-hidden`, helpers de display |

### 8.1 Sistema de íconos SVG

Lenguaje de iconografía **propio**, "Finko Icons v2: trazo cálido con chispa" ([ADR 023](DECISIONS/023-lenguaje-de-iconografia-propio.md); geometría y chispa en DESIGN_SYSTEM). Las marcas usan su logotipo monocromo sobre teja de color corporativo ([ADR 025](DECISIONS/025-logotipos-de-marca-y-tejas.md)); las categorías, su glifo sobre teja teñida por dominio. Los emojis quedan solo en momentos expresivos (logros, celebración): el tono cálido es ADN (regla 11), no se elimina.

- **Fuente de verdad de diseño:** `assets/svg/` (biblioteca oficial, [ADR 026](DECISIONS/026-biblioteca-de-recursos-graficos.md)): un archivo SVG por recurso, estándar completo en [`assets/svg/README.md`](../assets/svg/README.md). La carpeta define el prefijo del symbol (`iconos/*` → `i-`/`c-`, `logos/**` → `b-`).
- **Entrega:** sprite inline, un `<svg>` oculto al inicio de `<body>` en `index.html` con cada recurso como `<symbol id="..." viewBox="0 0 24 24">`. Cero peticiones, offline atómico. (BR.2 automatizará biblioteca → sprite; hasta entonces el sprite se mantiene a mano y la biblioteca es su espejo.)
- **Uso:** `icon('home')`, `iconoCategoria('c-mercado')`, `tejaCategoria()` (`infra/icons.js`) y `tejaMarca()` (`infra/marcas.js`) generan `<svg class="icon"><use href="#..."/></svg>` y sus tejas. Funciona desde HTML estático y desde HTML generado en JS.
- **Presentación:** la clase `.icon` (en `styles/components/forms.css`) aplica `fill: none; stroke: currentColor; stroke-width: 2.35` (2.5 en `--sm`, 1.8 en `--lg`). Como usa `currentColor`, el ícono **hereda el color del contexto** (ej: nav activa = acento; tejas tintadas por dominio con `--fk-dom-*`).
- **Regla:** todo recurso nuevo entra como archivo a `assets/svg/` + `<symbol>` al sprite + fila de catálogo si aplica (`MARCAS`, `BANCOS_CO`, `CATEGORIA_*_ICONO`); nunca se hardcodea `<path>` suelto ni se reintroduce emoji en UI estructural. El guardarraíl TX.4 verifica que todo id referenciado exista en el sprite.

### 8.2 Tipografía

Una sola fuente: **Inter Variable**, self-hosted (`assets/fonts/inter-variable.woff2`, pesos 100-900 en un archivo). Los montos usan `font-variant-numeric: tabular-nums` con Inter, no una fuente monoespaciada aparte. Detalle completo en [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md).

---

## 9. PWA y Service Worker

- **Cache-first.** Precachea HTML, CSS, JS, íconos y manifest; `vendor/` va a `fk-lector-*` al pedirse (ADR 228 D5).
- **Regla crítica:** cada cambio de JS, CSS o HTML sube `CACHE_NAME`.

---

## 10. Reglas innegociables (ADN del proyecto)

Ver [`/CLAUDE.md`](../CLAUDE.md) sección 4, fuente única de las reglas ADN (aquí no se repiten: la copia se desactualizaba).

Cambiar cualquiera de estas reglas requiere crear un ADR en `docs/DECISIONS/`.

---

## 11. Convenciones de naming

| Elemento | Convención | Ejemplo |
|---|---|---|
| Dominios | Español neutro | `gastos`, `compromisos`, `tesoreria` |
| Infra y UI | Inglés | `state`, `storage`, `render`, `actions` |
| Archivos CSS | kebab-case | `tokens.css`, `main.css` |
| Variables CSS | `--fk-*` | `--fk-accent`, `--fk-space-4` |
| Eventos EventBus | `dominio:acción` | `state:change`, `distribucion:aplicar` |
| `data-action` | kebab-case verbo-sustantivo | `guardar-gasto`, `editar-deuda` |
| Commits | `tipo(área): descripción` | `feat(gastos): agregar detector de hormigas` |

---

## 12. Árbol de dependencias entre módulos

```
core/constants.js   (sin dependencias)
core/state.js       ← constants.js
core/storage.js     ← state.js, constants.js

infra/utils.js       ← state.js
infra/a11y.js         (sin dependencias de dominio)
infra/crud.js        ← state.js, storage.js
infra/render.js      ← state.js
infra/router.js      ← state.js, EventBus
infra/financiero.js   (sin dependencias de dominio, funciones puras)
infra/cuenta-helper.js ← infra/utils.js
infra/icons.js         (lee el sprite de index.html)

ui/shell.js         ← infra/render.js, infra/router.js
ui/modales.js       ← infra/a11y.js
ui/actions.js       ← (registra handlers de todos los dominios)
ui/bootstrap.js     ← todo lo anterior + todos los dominios

dominio/*/logic.js  ← core/state.js, core/constants.js, infra/utils.js, infra/financiero.js
dominio/*/view.js   ← logic.js, infra/render.js, infra/icons.js, infra/cuenta-helper.js
dominio/*/index.js  ← logic.js, view.js, EventBus
```

**Regla:** ningún `dominio/X` importa de `dominio/Y`. La comunicación cross-dominio va por `EventBus` (ver sección 6).

---

## 13. Mapa operativo: dónde vive cada cosa

Las secciones 1 a 12 explican **cómo está construido**; esta responde **dónde está** y **qué mirar primero**. Absorbe el ex `docs/MAPA.md` (2026-07-24).

### 13.1 Sección visible → carpeta real

En la app, el nombre visible de una sección casi nunca coincide con el nombre de su carpeta:

| Ves en la app | Carpeta real |
|---|---|
| Inicio | `dash` (no tiene dominio propio, ver 13.2) |
| Gastos | `gastos` |
| Calendario | `agenda` |
| Por pagar | `compromisos` (los tres tipos: gastos fijos y las dos clases de deuda) |
| Mis cuentas | `tesoreria` |
| Me deben | `personales` |

### 13.2 "Inicio" no es un dominio

El dashboard (`#dash`) no tiene carpeta propia: compone widgets de otros dominios (`resumen/`, `movimientos/`, alertas de `presupuesto/`, vencidos de `compromisos/` + `agenda/`, nudge de distribución de `tesoreria/`). Si algo se ve mal en Inicio, mirar el dominio dueño del dato: no hay un archivo "dash".

### 13.3 Dónde tocar por sección: archivos, estilos y test

**"Archivos clave":** "los 3 estándar" son `logic.js`, `view.js` e `index.js` (sección 2.4). La columna dice **qué abrir primero**; cómo está partido cada dominio vive en la tabla de la 2.4.

| Sección visible | Carpeta (`modules/dominio/`) | Archivos clave | Estilos (`styles/components/`) | Test unitario |
|---|---|---|---|---|
| Inicio | *(sin carpeta propia, ver 13.2)* | `ui/bootstrap.js`, `infra/render.js` | `domain.css` (hero-saldo, vencidos-card, prioridades-card, resumen-card, balance-tira) | `resumen.test.js`, `render.test.js` |
| Gastos (portada del bloque; sus otras dos lentes son Por pagar y Presupuesto) | `gastos/` | los 3 estándar; la franja de pestañas es `ui/bloque-gastos.js` (ADR 069) | `domain.css` (mes-nav, filtros-bar/chip, gastos-resumen), `layout.css` (`.bloque-tabs`) | `gastos.test.js`, `bloque-gastos.test.js` |
| Calendario | `agenda/` | los 3 estándar | `config.css` (bloque AGENDA, línea 449) | `agenda.test.js` |
| Por pagar (lente del bloque Gastos) | `compromisos/` | entrar por `logic/` o `views/` según el corte de la 2.4; `index.js` es el wiring. Desde la ficha 05 (ADR 069) también viven acá el alta de gasto fijo y el pago en lote (`views/lote.js`) | `charts.css` (estrategia de pago), `domain.css` (deuda-card, cal-lote, lote-row) | `compromisos.test.js`, `estrategia-pago.test.js` (e2e) |
| Mis cuentas | `tesoreria/` | entrar por `logic/`, `views/` o `acciones/` según el subsistema (ver 2.4); `index.js` es el coordinador | `domain.css` (ingresos-card, distribuir-card, distribuir-edu, distribucion-clasicos), `forms.css` (bloque `.distribuir__*` del asistente) | `tesoreria.test.js`, `cuenta-helper.test.js`, `distribuir-pago.test.js` |
| Apartados | `apartados/` | los 3 estándar | `domain.css` (bloques APARTADOS y form de apartados) | `apartados.test.js` |
| Ahorro (abre en `#fondo`; `#ahorro` redirige, ADR 125) | `ahorro/` | los 3 estándar; la barra es `ui/bloque-ahorro.js` | `analysis.css` (J.1/J.1b), `responsive.css` (`.bloque-tabs--ahorro`) | `ahorro.test.js`, `bloque-ahorro.test.js`, `hub-ahorros.test.js` y `ahorro-inversion.test.js` (e2e) |
| Presupuesto | `presupuesto/` | los 3 estándar | `analysis.css` (D.5 envelope budgeting, MC.8b) | `presupuesto.test.js` |
| Metas | `metas/` | los 3 estándar | `analysis.css` | `metas.test.js` |
| Me deben | `personales/` | los 3 estándar | `domain.css` (personales-resumen) | `personales.test.js` |
| Inversiones | `inversiones/` | los 3 estándar | `analysis.css` (bloque J.2a/J.2b/J.2c) | `inversiones.test.js` |
| Análisis | `analisis/` | los 3 estándar | `analysis.css` (panel completo: bento, métricas, salud, patrimonio, proyección) | `analisis.test.js` |
| Configuración | `config/` | `index.js`, `view.js`, `bloqueo.js`, `legal.js` (sin `logic.js` propio) | `config.css` (bloques CONFIGURACION y AGENDA) | `config.test.js`, `bloqueo.test.js` |
| Escanear (hoja Registrar) | `documentos/` | `index.js`, `view.js`, `logic.js`, `motor.js`, `imagen.js` | `domain.css` (ESCÁNER) | `documentos-*.test.js` |
| Tu informe (Análisis y Ajustes) | `informes/` | los 3 estándar + `extracto.js`, `excel.js`, `pdf.js` | `domain.css` (TU INFORME), `analysis.css` (`.informe-entrada`) | `informes.test.js`, `informes-extracto.test.js` |
| *(sin sección propia)* | `export/` | `logic.js` (invocado desde `config`) | | `export.test.js` |
| *(sin sección propia)* | `import/` | los 3 estándar | `charts.css` (bloque IMPORT CSV) | `import.test.js` |
| Aprende (`#aprende` y `#modal-leccion`) | `aprende/` | los 3 estándar + `lecciones/` | `aprende.css`; overlay en `modals.css` | `aprende.test.js` |
| Logros (se calculan y se guardan en silencio, ADR 101) | `logros/` | `index.js` + `logic.js` | `nudges.css` (bloque LOGRO TOAST) | `logros.test.js` |
| Panel de avisos de Inicio | `resumen/` | `index.js` + `view.js` | `domain.css` | `render.test.js` |
| Movimientos (card "Actividad reciente" en Inicio + ruta `#movimientos` sin ícono de nav) | `movimientos/` | los 3 estándar (TX.8a panel, TX.8b vista completa, [ADR 028](DECISIONS/028-inicio-centro-de-control.md)) | `domain.css` (ACTIVIDAD-RECIENTE, MOVIMIENTOS), `atoms.css` (`.list-item__amount--ingreso`) | `movimientos.test.js` |

### 13.4 Índice de estilos por widget (`styles/components/`)

Estos archivos **no están organizados por dominio**, sino por tipo de widget o patrón visual, y varios widgets se comparten entre secciones a propósito (evita duplicar CSS). Antes de buscar a ciegas, revisar esta tabla:

| Archivo | Qué agrupa |
|---|---|
| `atoms.css` | Chips, badges, list items, empty state, spinner, divisor, progress bar, toggle, teja de categoría (`cat-teja`, ID.3) |
| `buttons.css` | Botones y cards genéricas |
| `charts.css` | Sparkline + donut, modal de importar CSV, chooser entidad/personal, estrategia de pago de deudas |
| `config.css` | Configuración (perfil, notificaciones, datos, acerca de), install PWA, Agenda/Calendario |
| `domain.css` | Grupo grande y heterogéneo: calculadoras (posible código muerto, ver nota abajo), herramienta-inline, ingresos-card, mes-nav, filtros-bar/chip, distribución de ingreso, gastos-resumen, apartados, abono a deudas, cuenta-picker/multi/sel, widgets de Inicio, personales-resumen, form de apartados, casa de Ahorro, banner-propósito, escáner de documentos (ADR 228) |
| `forms.css` | Sistema de íconos SVG de línea, inputs/formularios |
| `nudges.css` | Sistema de nudges (5 niveles), logro toast, bank avatar/picker, badges de dominio |
| `analysis.css` | Todo el panel de Análisis: bento, métricas, salud financiera, presupuesto, ahorro, inversión, gastos, patrimonio |
| `aprende.css` | Ruta de Aprende y lección a pantalla completa |

Capas base (sin agrupar por widget, aplican a toda la app): `reset.css`, `base.css`, `tokens.css`, `layout.css`, `modals.css`, `themes.css`, `a11y.css`, `responsive.css`, `utils.css`. Ver el orden de cascada en [`styles/main.css`](../styles/main.css) y la tabla de `@layer` en la sección 8.

**Nota:** `.calc-*` en `domain.css` (líneas 7-190) puede ser código muerto desde que se retiraron las Calculadoras (2026-06-07). Verificar antes de borrar.

### 13.5 Síntoma → dónde mirar

| Síntoma | Mirar primero |
|---|---|
| Un dato no se guarda o desaparece al recargar | `core/storage.js` (persistencia + migraciones), `core/state.js` (singleton `S`) |
| Un botón no responde al clic | `ui/actions.js` (único lugar con `data-action` delegado) |
| Un modal no abre, no cierra, o el foco se pierde | `ui/modales.js`, `infra/a11y.js` (`trapFocus`/`releaseFocus`) |
| La navegación entre secciones no cambia la vista | `infra/router.js` |
| Un cálculo financiero da un número raro | `infra/financiero.js` (fórmulas puras: CDT, crédito, interés compuesto, regla 72) o `logic.js` del dominio afectado |
| El selector de cuenta no aparece o elige mal | `infra/cuenta-helper.js` (patrón 0/1/varias cuentas, usado por Gastos/Deudas/Apartados/Metas) |
| Un pago se reparte mal entre cuentas | `infra/distribuir-pago.js` |
| Falta un ícono o aparece el símbolo genérico | `infra/icons.js`, sprite SVG inline en `index.html` |
| El banco no se detecta o el logo no aparece | `infra/bancos.js`, `infra/marcas.js` |
| Un formulario no valida o no muestra el error | `infra/form-errors.js` |
| Falta una notificación de compromiso próximo | `infra/notificaciones.js` |
| El CSV de gastos no importa/exporta bien | `infra/csv.js`, `dominio/import/`, `dominio/export/` |
| Algo se ve mal visualmente | usar la tabla de 13.4 para ubicar el archivo CSS, luego buscar la clase por nombre (`grep -n "\.clase-buscada" styles/components/*.css`) |
| El Service Worker sirve una versión vieja | `service-worker.js`, revisar el número de versión de cache (runbook 3 de [`OPERACION.md`](OPERACION.md)) |

### 13.6 Cómo agregar un dominio nuevo

1. Crear `modules/dominio/<nombre>/` con los 3 archivos del patrón estándar de la sección 2.4. Ver un dominio existente como referencia, ej. `gastos/`.
2. Si la vista supera ~300 líneas, o si el dominio entero crece, aplicar el corte que describe la sección 2.4 (`views/` con barrel, o las tres capas por subsistema) y sumar los archivos nuevos al precache de `service-worker.js`.
3. Estilos: los del dominio, en un bloque nuevo del archivo de `styles/components/` que mejor encaje (13.4); antes de un patrón nuevo, buscar si ya existe.
4. Registrar el dominio en `ui/bootstrap.js` y la navegación en `index.html`.
5. Crear `tests/unit/<nombre>.test.js`.
6. Actualizar la tabla de dominios de la sección 2.4 y las tablas 13.3 y 13.4 de este documento.

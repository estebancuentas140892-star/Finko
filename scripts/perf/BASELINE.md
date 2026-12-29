# Línea base de rendimiento (PERF.0)

> Generada con `pnpm perf` ([bench.perf.js](bench.perf.js) + [seed.js](seed.js)).
> Fecha: 2026-07-06. Entorno: happy-dom (Node), no navegador real.
> Cifras en ms, formato `mediana / p95`. Reproducibles (estado sembrado con semilla fija).

## Cómo leer estas cifras

Son costo de **JavaScript** (cómputo + `JSON.stringify` + construcción de `innerHTML`), no el paint real del navegador. Sirven para lo que necesitamos en F0: **comparar antes y después** de cada optimización. El paint real en un móvil de gama media será distinto en valor absoluto, pero el orden de magnitud y la tendencia con el volumen se conservan.

## Resultados

| gastos | Inicio | Análisis | Movimientos | stringify | save | nodos Movs |
|---|---|---|---|---|---|---|
| 1.000  | 4.5 / 7.8   | 4.4 / 5.8   | 327.8 / 354.3    | 0.4 / 0.5 | 0.5 / 0.5  | 1.100  |
| 5.000  | 47.5 / 56.5 | 9.3 / 15.1  | 1.752.9 / 2.078.1 | 2.3 / 2.6 | 2.4 / 2.6  | 5.500  |
| 10.000 | 95.0 / 106.2| 20.4 / 29.5 | 3.875.2 / 4.197.8 | 4.8 / 7.0 | 4.8 / 11.6 | 11.000 |

## Qué mide cada columna

- **Inicio**: `renderPanelResumen` + `renderActividadReciente` (los widgets del dashboard que barren todo el historial en cada cambio). Es lo que se recomputa cada vez que registras algo estando en Inicio.
- **Análisis**: `renderAnalisis` completo (~15 pasadas sobre `S.gastos`).
- **Movimientos**: `renderMovimientosCompletos` (lista sin ventana: construye un nodo por movimiento).
- **stringify**: `JSON.stringify(S)` aislado (el costo puro de serializar el estado).
- **save**: `_flushNow()` real (stringify + `localStorage.setItem` + emit).
- **nodos Movs**: cuántos `.list-item` quedan en el DOM (gastos + ingresos + aportes).

## Lectura (qué confirma la auditoría)

1. **Movimientos es, con diferencia, el peor cuello (P3).** ~3,9 s de construcción de DOM a 10.000, y crece lineal con el historial. La lista sin ventana domina todo lo demás por dos órdenes de magnitud. Windowing sube a prioridad máxima.
2. **Inicio escala peor que lineal (P2):** 4,5 ms a 1.000 pero 47,5 ms a 5.000 (10x por 5x de datos). Ordenar todo el historial para mostrar 5 filas + los barridos del resumen. Memoización + no ordenar todo para 5 filas.
3. **Análisis (P2):** más suave (crece ~lineal), pero 20 ms a 10.000 por render, y se repite en cada `state:change` relevante mientras la sección está abierta. Memoización lo aplana.
4. **Persistencia (P1):** modesta en happy-dom (~5 ms a 10.000), pero es costo por cada save y crece lineal con el estado total. Confirma partir la persistencia por colección como decisión estructural (ADR).

## Objetivo de las fases siguientes

Cada optimización (PERF.1+) debe volver a correr `pnpm perf` y comparar contra esta tabla. Meta: que la columna que ataca baje de forma clara sin que suba ninguna otra, y que el crecimiento con el volumen deje de ser el que se ve acá.

---

## PERF.1 (2026-07-06): windowing de Movimientos

**Cambio:** `renderMovimientosCompletos()` ([movimientos/view.js](../../modules/dominio/movimientos/view.js)) ya no pinta todo el historial de una sola vez. Pinta un primer lote de 50 ítems (contando solo movimientos reales; los divisores de mes no restan cupo) y agrega el resto bajo demanda con `cargarMasMovimientos()`, disparada por un botón accesible "Cargar más movimientos" (`data-action`, operable 100% por teclado) y, como mejora progresiva, por un `IntersectionObserver` sobre ese mismo botón (auto-carga al hacer scroll hasta él).

| gastos | Movs 1er lote (antes → después) | nodos 1er lote (antes → después) |
|---|---|---|
| 1.000  | 327.8 ms → **24.6 ms** (13x) | 1.100 → **50** |
| 5.000  | 1.752.9 ms → **33.0 ms** (53x) | 5.500 → **50** |
| 10.000 | 3.875.2 ms → **47.6 ms** (81x) | 11.000 → **50** |

El primer lote queda plano en 50 nodos sin importar el volumen de historial (antes crecía 1:1 con él). El costo de un lote adicional (`Movs +1 lote`, render + un `cargarMasMovimientos()`) también se mantiene acotado: 38.7 → 50.4 → 58.6 ms.

**Nota honesta:** el tiempo del primer lote todavía crece un poco con N (24.6 → 33.0 → 47.6 ms), porque `movimientosCompletos()` sigue derivando y ordenando **todo** el historial antes de paginar (el corte solo aplica a la construcción de DOM). Ese residuo es exactamente el problema P2 de la auditoría (memoización de derivaciones) y queda para PERF.2, no para esta fase.

**Riesgo de medición descubierto:** el harness original intentaba "cargar todos los lotes" en un loop apretado para verificar el costo total; eso creaba cientos de `IntersectionObserver` en segundos y saturaba la heap de happy-dom (`FATAL ERROR: JavaScript heap out of memory`). Es un artefacto del entorno de test (en uso real nunca hay más de un observer vivo a la vez, uno por sesión de scroll), no un bug de producción. El harness se ajustó para medir el costo de un lote adicional de forma aislada en vez de recorrer todo el historial de una sentada.

Verificado: 2209/2209 unit (8 tests nuevos de paginación) + 151/151 E2E en Chromium real. SW v330 → v331.

---

## PERF.2 (2026-07-06): memoización de Inicio y Análisis

**Cambio:** `modules/infra/memo.js` (nuevo), `memoizar()`: caché de 1 entrada que invalida contra dos señales (identidad de referencia de los argumentos, o un contador de revisión por sección alimentado por `EventBus`). Aplicado a `resumenSemanal()` ([resumen/view.js](../../modules/dominio/resumen/view.js)), `movimientosRecientes()`/`movimientosCompletos()` ([movimientos/view.js](../../modules/dominio/movimientos/view.js)) y al bundle consolidado `_calcularDatosAnalisis()` (nuevo, junta las ~7 llamadas de primer nivel de `renderAnalisis()` en una sola unidad, [analisis/view.js](../../modules/dominio/analisis/view.js)).

**Nota metodológica importante:** llamar a la misma función N veces sin cambiar `S` entre medidas (como hacía `medir()` hasta ahora) convierte casi todas las repeticiones en cache hits tras esta fase. Eso mide un escenario real (re-render redundante) pero no el costo de un recálculo genuino. Por eso cada hot path memoizado se mide dos veces:

- **Frío**: `invalidar()` fuerza un `state:change` antes de cada muestra → cache miss garantizado → costo de un recálculo genuino, comparable contra PERF.0/PERF.1.
- **Caché**: sin invalidar → el beneficio real de PERF.2.

| gastos | Inicio frío | Inicio caché | Análisis frío | Análisis caché |
|---|---|---|---|---|
| 1.000  | 4.3 / 6.5   | **2.2 / 3.0**  | 4.3 / 5.4   | **2.9 / 3.7** |
| 5.000  | 48.3 / 52.0 | **8.3 / 12.2** | 9.7 / 13.9  | **4.1 / 5.5** |
| 10.000 | 97.4 / 130.7| **16.9 / 20.3**| 16.3 / 26.7 | **4.6 / 5.9** |

**Lectura:**

1. **Frío no regresó** respecto a la línea base de PERF.0/PERF.1 (4.5→48.5→98.8 en Inicio, 4.4→9.9→20.4 en Análisis originalmente; los valores actuales están dentro del ruido normal de medición). Confirma que envolver con `memoizar()` no le agrega costo perceptible a un recálculo genuino.
2. **Caché es la ganancia real de PERF.2**: Inicio baja de un rango 4-97 ms a 2-17 ms; Análisis baja de 4-16 ms a un rango **casi plano de 3-5 ms**, sin importar el volumen de historial. Esto es lo que el usuario siente en la práctica: navegar de vuelta a una pantalla sin cambios, o que `renderAll()` repinte el dashboard tras una acción en otra sección.
3. **Movimientos** (`Movs 1er lote`/`Movs +1 lote`, no listados arriba por brevedad) también se beneficia un poco de la memoización de `movimientosCompletos()` (el residuo de crecimiento que PERF.1 dejó documentado se aplana), pero el harness no separa frío/caché para esas dos columnas: siguen midiendo el escenario "repetido sin cambios", consistente con cómo se reportaron en la sección de PERF.1.

Verificado: 2219/2219 unit (10 tests nuevos de `infra/memo.js` en `tests/unit/memo.test.js`) + 151/151 E2E en Chromium real. SW v331 → v332.

---

## PERF.3 (2026-07-06): cómputo diferido del grupo colapsable de Análisis

**Cambio:** el grupo colapsable "Más detalle de tus gastos" ([analisis/view.js](../../modules/dominio/analisis/view.js)) calculaba `calcularComparacionCategorias()` (recorre el mes actual + el anterior) y `detectarPatronGastoSemanal()` (recorre 90 días) en cada `renderAnalisis()`, aunque el usuario nunca abriera el `<details>`. Se sacaron esas dos derivaciones del bundle memoizado de PERF.2 a `_calcularDetalleGastos()` (nuevo, memoizado con `['gastos']`) y se difirió su render al evento `toggle`: `renderAnalisis()` dibuja el grupo con el cuerpo vacío y lo calcula la primera vez que el usuario lo abre. Las hormigas no se difirieron (ya vienen dentro de `generarResumen()`).

| gastos | Análisis frío (PERF.2 → PERF.3) | Análisis caché (sin regresión) |
|---|---|---|
| 1.000  | 4.3 → **4.4** (ruido)        | 2.9 → 3.5 |
| 5.000  | 9.7 → **7.4** (~24 % menos)  | 4.1 → 3.7 |
| 10.000 | 16.3 → **11.1** (~31 % menos)| 4.6 → 4.4 |

**Lectura:** el ahorro (median) crece con el volumen de historial, como se espera de saltarse ~3 barridos O(gastos) por render (2 de la comparación, 1 del patrón semanal). A 1.000 gastos el efecto queda dentro del ruido de medición; a 10.000 es una baja clara de ~31 %. La ruta "caché" (re-render redundante sin cambios) no regresa: sigue plana en ~3,5-4,4 ms. Las demás columnas (Inicio, Movimientos, stringify, save) no cambian.

**Cómo se preserva el comportamiento:** con gasto este mes la comparación siempre tiene contenido (invariante `totalGastosMes > 0` ⇒ comparación no vacía), así que el grupo se muestra con el cuerpo diferido; sin gasto este mes (caso menos común) el detalle se calcula en el render para no dibujar un grupo que resultaría vacío. El escenario que mide el harness (semilla con gastos repartidos en 10 años, ~1/120 caen en el mes actual) toma la ruta diferida, que es la que baja.

Verificado: 2233/2233 unit (5 tests nuevos del grupo diferido en `tests/unit/analisis.test.js`) + 151/151 E2E en Chromium real. SW v333 → v334.

---

## PERF.7a (2026-07-07): Intl.DateTimeFormat cacheado

**Cambio:** `fechaLegible()` ([utils.js](../../modules/infra/utils.js)), `_mesAnioLabel()` ([movimientos/view.js](../../modules/dominio/movimientos/view.js)) y `fechaCorta()` ([tesoreria/views/ingresos.js](../../modules/dominio/tesoreria/views/ingresos.js)) construían un `Intl.DateTimeFormat` nuevo (vía `toLocaleDateString`) en cada llamada, o sea **una vez por ítem** de lista: 50 por lote en Movimientos, el mes entero en Gastos. Construir el formatter es la parte cara; formatear con uno ya construido es barato. Se agregó `formateadorFecha(locale, opciones)` (nuevo, en `utils.js`): cachea la instancia por firma (locale + opciones) en un `Map`, así toda la app construye cada combinación una sola vez. `format()` produce texto idéntico a `toLocaleDateString` con los mismos argumentos: cero cambio de comportamiento (test de equivalencia incluido).

| gastos | Movs 1er lote (PERF.1 → PERF.7a) |
|---|---|
| 1.000  | 24.6 ms → **8.4 ms** |
| 5.000  | 33.0 ms → **8.2 ms** |
| 10.000 | 47.6 ms → **8.2 ms** |

**Lectura:** el primer lote deja de crecer con el volumen (antes 24→48 ms, ahora **plano ~8,2 ms**). Los 50 formatters por lote eran el residuo que PERF.1 dejó documentado. Las demás columnas no cambian (Inicio frío 93.5 ms vs 97.4 previo, Análisis frío 10.5 vs 11.1: dentro del ruido; `stringify`/`save` iguales). Es una ganancia **incondicional**: toda lista con fechas la recibe, no depende de la sección activa.

Verificado: 2257/2257 unit (5 tests nuevos: `formateadorFecha` + equivalencia de `fechaLegible` en `tests/unit/utils.test.js`) + 155/155 E2E en Chromium real + `pnpm perf`. SW v336 → v337.

---

## PERF.7b (2026-07-07): fold de `hayResumen` en el bundle memoizado de resumen

**Cambio:** `renderPanelResumen()` ([resumen/view.js](../../modules/dominio/resumen/view.js)) llamaba a `hayResumen(gastos, hoyISO)` (barrido propio de `S.gastos`, sin memoizar) para decidir si mostrar el panel, y **después** llamaba a `_resumenSemanalMemo()` (memoizada, PERF.2) para el contenido. `resumenSemanal()` ya calcula `registros` (gastos en los últimos 7 días) internamente: la condición de "sin actividad" se deriva de ese campo en vez de repetir el barrido. Se llama al bundle memoizado una sola vez.

**Hallazgo de alcance (importante):** la otra mitad prevista de PERF.7b, memoizar `calcularEstadoRenta()` (Análisis, K.3), se descartó tras el análisis: depende de `S.config.datosFiscales`, que `config/index.js` **muta sin emitir `state:change`** (handler de `#form-datos-fiscales`, guarda directo + `save()` + `renderPanelConfig()`). Memoizarla contra `gastos`/`cuentas`/`inversiones` habría servido un resultado **obsoleto** tras editar "Datos de renta" y navegar a Análisis sin pasar por un `renderAll()` completo: un bug de datos, no solo una optimización perdida. Se deja sin memoizar; el arreglo correcto (emitir `state:change` en ese handler) es un cambio de comportamiento fuera del alcance de esta tarea de rendimiento.

| gastos | Inicio frío (7a → 7b) | Inicio caché (7a → 7b) |
|---|---|---|
| 1.000  | 4.3 → **8.5** (regresión, ver lectura) | 2.1 → **0.7** |
| 5.000  | 46.8 → **39.5** (~16 % menos) | 8.1 → **0.9** |
| 10.000 | 93.5 → **79.8** (~15 % menos) | 15.2 → **0.8** |

**Lectura (con la regresión reportada, no escondida):**

1. **Ruta caché: mejora uniforme y grande a todos los volúmenes**, queda **plana en ~0,7-0,9 ms**. Es la ganancia principal: `hayResumen()` era la única llamada del panel que NO pasaba por el memo, así que corría un barrido completo de `S.gastos` en **cada** render sin importar si había cache hit. Esto es lo que se paga en cada `renderAll()` redundante (ej. registrar un gasto repinta Inicio, o cualquier `state:change` de otra sección que dispare el dashboard sin que `gastos` cambiara).
2. **Ruta fría a 5.000/10.000: mejora ~15-16 %.** Antes: 1 barrido de `hayResumen` + 5 barridos de `resumenSemanal` (cuando había actividad esta semana que mostrar). Ahora: solo los 5 de `resumenSemanal`, siempre.
3. **Ruta fría a 1.000: regresión real de ~4 ms** (4.3 → 8.5), no ruido de medición (reproducida en 2 corridas). Causa: con la semilla de 10 años y solo 1.000 gastos, la ventana de "últimos 7 días" muy seguido no tiene ningún gasto (dato disperso). Antes, `hayResumen()` (1 barrido barato) devolvía `false` y el panel se ocultaba **sin llegar a llamar** a `resumenSemanal()` (5 barridos). Ahora `resumenSemanal()` se llama siempre para leer `.registros`, así que ese camino "sin actividad" pasó de pagar 1 barrido a pagar 5. Se acepta el trade porque: (a) en frío solo se paga una vez por mutación real de `gastos`, no por cada render; (b) el costo absoluto es ~4 ms, imperceptible; (c) a medida que el historial crece (el escenario que le preocupa a Esteban, años de datos), la ventana semanal casi siempre tiene actividad, así que el caso "sin resumen" se vuelve raro y el patrón se invierte a mejora clara (5.000/10.000 ya lo muestran).

**Validación:** 2261/2261 unit (4 tests nuevos de `renderPanelResumen()` en `tests/unit/resumen.test.js`: sin contenedor no revienta, oculta sin gastos en la ventana, oculta sin ningún gasto, muestra con actividad) + 155/155 E2E en Chromium real + `pnpm perf`. SW v337 → v338.

---

## PERF.7d (2026-07-07): memoizar `calcularEstadoRenta` sin necesidad de tocar `config/index.js`

**Cambio:** `_renderEstadoRenta(anio)` ([analisis/view.js](../../modules/dominio/analisis/view.js)) llamaba a `calcularEstadoRenta(S, anio)` (barrido de `patrimonioBruto` + `totalGastosAnio`) **sin memoizar**, en cada `renderAnalisis()`. Se agregó `_calcularEstadoRentaMemo`, memoizada contra `['gastos', 'cuentas', 'inversiones']` con un `extraerClave` propio que además lee `state.config?.datosFiscales?.[anio]` directamente.

**Por qué esto es seguro sin la mitad de PERF.7b que se había descartado** (emitir `state:change` desde `config/index.js`): el handler de "Datos de renta" (`#form-datos-fiscales`) siempre **reemplaza** `S.config.datosFiscales[anio]` con un objeto nuevo (`entrada = {}` en cada submit, o lo borra con `delete`), nunca lo muta en el lugar. Como `extraerClave` lee ese valor directo (no el objeto contenedor `datosFiscales`, que sí se muta en el lugar y no cambiaría de referencia), su identidad cambia en cada guardado real, y la comparación por referencia de `memoizar()` detecta el cambio sola. No hace falta tocar `config/index.js` ni sumar `'config'` a `SECCIONES_OBSERVADAS` de `analisis/index.js`: el arreglo queda contenido en `analisis/view.js`, con menos riesgo y menos superficie de cambio que lo planteado originalmente en la tarjeta.

**Prueba de la corrección (no solo del rendimiento):** se agregaron 4 tests nuevos en `tests/unit/analisis.test.js` que renderizan Análisis dos veces seguidas con `S.config.datosFiscales` editado entre medio (simulando exactamente lo que hace el handler, sin pasar por `EventBus`), y verifican que el segundo render **no sirve el resultado obsoleto**. Con una memoización ingenua (clave por defecto, sin este `extraerClave`), el test "editar datosFiscales entre dos renders refleja el valor nuevo" habría fallado mostrando el badge "Sin datos en Finko" en vez del monto nuevo.

**Medición (`pnpm perf`):** el efecto en "Análisis caché" es pequeño y está dentro del ruido de medición (3,4-4,6 ms antes → 3,4-3,9 ms ahora, a 1.000/5.000/10.000 gastos): `calcularEstadoRenta` ya era barata frente al resto del bundle memoizado de PERF.2 con los datos de la semilla de este harness (`patrimonioBruto` es chico, `totalGastosAnio` filtra por un solo año dentro de 10 de historial). El valor de esta tarea es principalmente de **corrección de cobertura de caché** (cierra el único barrido sin memoizar que quedaba en el render de Análisis) más que de velocidad medible en este escenario sintético; en un caso real con más cuentas/inversiones o un año con más actividad, el ahorro sería mayor.

**Validación:** 2265/2265 unit (4 tests nuevos en `tests/unit/analisis.test.js`) + 155/155 E2E en Chromium real + `pnpm perf`. SW v338 → v339.

---

## PERF.7c (2026-08-01): warm-up en idle del bundle de Análisis y `movimientosCompletos`

**Cambio:** `bootstrap.js`, tras `renderAll()`, agenda un `requestIdleCallback` (fallback `setTimeout` para navegadores sin soporte, ej. Safari) que llama a dos funciones nuevas: `precalentarAnalisis()` ([analisis/view.js](../../modules/dominio/analisis/view.js)) y `precalentarMovimientos()` ([movimientos/view.js](../../modules/dominio/movimientos/view.js)). Ambas solo invocan los memos ya existentes de PERF.2 (`_calcularDatosAnalisisMemo`, `_movimientosCompletosMemo`) con los mismos argumentos que sus respectivos renders reales; no tocan el DOM. Cierra **PERF.7** completo.

**Por qué no hacía falta infra nueva:** los memos de PERF.2/PERF.7a-d ya cachean 1 entrada por firma de argumentos. Llamar a la función memoizada una vez en idle, con los mismos argumentos que el render real usará después, deja la caché tibia sin duplicar lógica: si el usuario navega a Análisis o a Movimientos antes de que el idle callback corra, el render real paga el cómputo frío una sola vez igual (no hay condición de carrera dañina, solo se pierde el warm-up de esa navegación puntual).

**Medición:** no aplica una fila nueva a la tabla de `bench.perf.js`: el harness mide llamadas directas a los renders (sin pasar por `bootstrap.js`), así que no ejercita el `requestIdleCallback`. El beneficio es de latencia percibida en la primera navegación real (evita el costo frío ya documentado en PERF.2/PERF.7a: hasta ~11-48 ms a 10.000 gastos antes de esas optimizaciones), no un número nuevo de este harness.

**Validación:** 3583/3583 unit (6 tests nuevos: 3 en `tests/unit/analisis.test.js` para `precalentarAnalisis()`, 3 en `tests/unit/movimientos.test.js` para `precalentarMovimientos()`; cubren no-throw sin contenedor, que no tocan el DOM, y que precalentar antes de renderizar no cambia el resultado) + 253/253 E2E en Chromium real + `pnpm perf` sin regresión. SW v467 → v470 (bump compartido con DV.2b/DV.2c, en curso en paralelo).

---

## PERF.6 (2026-08-13): coalescer de renders reactivos por microtask

**Por qué se reabrió la tarjeta.** Estaba decidida en "no se hace" (2026-08-05) con una estimación de exposición baja: "los paneles de Inicio se repintan 2-3 veces durante una acción multi-sección". La condición de reapertura que la propia tarjeta fijó era evidencia de costo real medido (disciplina [ADR 030](../../docs/DECISIONS/030-persistencia-diferir-rewrite-salvaguarda-cuota.md)). El escenario nuevo del harness la produjo y la estimación estaba corta por un orden de magnitud: el contrato de `infra/crud.js` emite **un `state:change` por mutación**, así que una distribución del ingreso emite 12 veces en un solo tick y cada emisión repinta los paneles que observan esa sección.

**Escenario nuevo:** `bench.perf.js`, bloque "ráfaga de una acción multi-sección". Cablea los listeners **reales** de los paneles de Inicio (`initResumen()` + `initMovimientos()`), pone `location.hash = '#dash'`, emite las 12 secciones de una distribución realista en el mismo tick y mide hasta que los paneles quedan pintados (incluido el microtask posterior, para que las dos rutas entren en la misma ventana). Va después del bloque de hot paths a propósito: esos listeners quedan vivos en el EventBus y contaminarían las columnas "Inicio frío".

**Cambio:** `programarRender(fn)` y `vaciarRendersProgramados()` en [`infra/render.js`](../../modules/infra/render.js). Cola `Set` (dedup por identidad de la función), vaciada en `queueMicrotask`, cada render aislado con try/catch igual que `renderAll`. Los 8 listeners de `state:change` que repintan paneles agendan en vez de pintar directo: resumen, movimientos, compromisos (sección + dashboard), presupuesto, ahorro, tesorería, análisis y agenda. Cada uno pasa una función de módulo con identidad estable, que es lo que permite deduplicar. Los renders **directos** (navegación por `hashchange`, arranque, `renderAll`) siguen síncronos: ahí no hay ráfaga que colapsar y el usuario espera el resultado en el mismo tick.

| gastos | ráfaga Inicio (antes → después) |
|---|---|
| 1.000  | 42.0 ms → **9.7 ms** (4,3x) |
| 5.000  | 198.7 ms → **47.5 ms** (4,2x) |
| 10.000 | 398.3 ms → **94.5 ms** (4,2x) |

**Lectura:**

1. La ganancia es **~4,2x a todos los volúmenes** y crece en valor absoluto con el historial: a 10.000 gastos, una sola distribución del ingreso pasa de ~398 ms de JavaScript a ~95 ms. Con la app en un móvil de gama media ese rango era jank visible durante la acción más pesada del producto.
2. El valor de "después" coincide con la columna **Inicio frío** de la tabla de hot paths (94.3 ms a 10.000): es la prueba de que la ráfaga quedó colapsada a **un solo pintado**, no a "menos pintados".
3. **Ninguna otra columna cambia** (Inicio frío/caché, Análisis frío/caché, Movimientos, stringify, save, arranque: todo dentro del ruido). El coalescer no le agrega costo al camino de un render único.
4. Lo que NO arregla: el número de emisiones. Sigue habiendo 12 `state:change` por distribución, con sus 12 vueltas de contadores de revisión de `infra/memo.js` (baratas, O(secciones)). Reducir las emisiones sería cambiar el contrato de `crud.js`, que es otra tarea y otro riesgo.

**Riesgo aceptado:** los renders reactivos pasan de síncronos a microtask. El microtask corre antes del paint, así que no hay parpadeo intermedio; lo que cambia es que un `state:change` ya no deja el DOM actualizado en la línea siguiente. Los renders directos no se tocaron justamente para que las rutas donde eso importa (navegar, arrancar) sigan siendo síncronas.

**Validación:** 4066/4066 unit (8 tests nuevos de `programarRender()` en `tests/unit/render.test.js`: no pinta en el mismo tick, colapsa 12 agendas en 1, renders distintos corren todos, agendar en un tick posterior vuelve a pintar, un render que lanza no deja sin pintar a los demás, un render que agenda otro no entra en bucle, ignora lo que no es función, la cola queda vacía) + 266/266 E2E en Chromium real + `pnpm perf`. SW v523 → v524.

---

## PERF.9 (2026-08-14): peso serializado real del estado

**Por qué.** El argumento de cuota de todo el proyecto ([ADR 030](../../docs/DECISIONS/030-persistencia-diferir-rewrite-salvaguarda-cuota.md)) descansaba en un estimado nunca medido ("~1.5-3 MB"). El [ADR 068](../../docs/DECISIONS/068-perf5-sale-del-tablero-disparadores-verificables.md) midió a mano que un gasto sembrado serializaba a 95 caracteres contra ~283 de uno real (con `id` UUID y `fechaCreacion` ISO), factor 2,98x: la semilla subestimaba el peso real en el cupo declarado por casi 3 veces. Esta tarjeta convierte esa medición manual en columna del harness, para que T1 (cuota medida, D3 del ADR 068) tenga instrumento propio.

**Cambio:** [seed.js](seed.js), `S.gastos` ahora replica la forma real de un registro: los campos que `normalizarGasto()` (`dominio/gastos/logic.js`) siempre deja presentes (`nota`, `compromisoId`, `consumoTC`, `cuotas`, `avanceTC`), más `id` (`genId()`, UUID vía `crypto.randomUUID()`) y `fechaCreacion` ISO que agrega `infra/crud.js:guardar()`. Antes el gasto sembrado solo tenía 4 campos e `id` corto (`g-0`).

[bench.perf.js](bench.perf.js): columna nueva `caracteres` (`JSON.stringify(S).length`, el mismo string que ya medía `stringify ms`) y `% cupo` (contra `LIMITE_LOCALSTORAGE_CHARS`, importado de `storage.js`). Al final de la corrida, una extrapolación lineal (dos puntos medidos, `TAMANOS[0]` y `TAMANOS[TAMANOS.length - 1]`) reporta a qué volumen de gastos se cruza el 80 % del cupo.

| gastos | caracteres | % cupo |
|---|---|---|
| 1.000  | 265.049   | 5,89 %  |
| 5.000  | 1.288.767 | 28,64 % |
| 10.000 | 2.568.242 | 57,07 % |

**Resultado de la extrapolación:** ~255,9 caracteres por gasto real (consistente con el ~283 medido a mano en el ADR 068; la diferencia es que el harness incluye el ahorro de no repetir `descripcion`, casi siempre vacía en la semilla). El 80 % de `LIMITE_LOCALSTORAGE_CHARS` (4.500.000) se cruza en **~14.032 gastos**, no en los ~47.000 que sugería la semilla vieja. Es el dato que hace verificable a T1: mientras un usuario real esté por debajo de ese volumen, el aviso de cuota no debería dispararse; por encima, sí.

**Traducir a años (nota aparte, no la mide el harness):** a un ritmo activo de referencia de ~300 gastos/año (~25/mes), 14.032 gastos son **~47 años** de historial; a un ritmo alto de ~1.000/año (~3/día), son **~14 años**. El harness reporta el volumen, no el tiempo: convertirlo a años exige asumir un ritmo de uso que Finko no mide (sin telemetría, ADN 3), así que cualquier cifra de "años" es una referencia orientativa, no una medición.

**Lo que esto no resuelve:** `LIMITE_LOCALSTORAGE_CHARS` sigue siendo una suposición con comentario (code units vs. UTF-16 real de un navegador), tal como dejó anotado el ADR 068. Este harness mide el numerador (peso serializado), no el denominador (cupo real del navegador).

Verificado: `pnpm perf` sin regresión en las demás columnas (Inicio/Análisis/Movimientos/stringify/save/arranque, dentro del ruido de medición habitual).

---

## PERF.11 (2026-10-28): fluidez medida en un navegador

**Por qué.** "La app se siente lenta y con tirones al hacer scroll y al tocar, sobre todo en el celular." Las columnas de arriba no podían ver la causa: happy-dom no tiene estilo, layout, paint ni compositor (el "punto ciego" de [AUDITORIA-JANK-MOVIL-2026-07-29.md](AUDITORIA-JANK-MOVIL-2026-07-29.md)).

**Instrumento nuevo:** [fluidez.js](fluidez.js) (`pnpm perf:fluidez`). Chromium de Playwright emulando un Pixel 5 (393x727, DPR 2,75, táctil), CPU frenada 4x por CDP, la semilla de este harness con 3.000 gastos en 3 años, 5 rondas. Por interacción: **INP** (Event Timing, del toque al cuadro pintado tras el handler), **respuesta** (del toque al cuadro siguiente a aquel en que la pantalla ya cambió: incluye el render del `hashchange`, que INP no ve) y **peor cuadro** del segundo siguiente. Scroll: gesto de rueda de 2.400 px ida y vuelta con traza; se cuentan render passes y quads por cuadro (no dependen del hardware) y el tiempo de dibujo (raster por software en headless: proporcional, no absoluto). `--trazas <carpeta>` guarda las trazas para DevTools.

**Causas encontradas, con su evidencia:**

1. **Los 36 overlays de modal cerrados se seguían pintando.** Tenían `opacity: 0` pero seguían en el árbol de pintura, a pantalla completa y con `backdrop-filter: blur(4px)`: **36 render passes y ~256 quads en cada cuadro**, en cualquier sección. Es el G1 de la auditoría, más grande de lo que ella estimaba (miraba el overlay abierto, no los 36 cerrados). Arreglo: `visibility: hidden` con transición retardada al cerrar, y sin blur también abierto (`styles/modals.css`).
2. **`inert` en `.app-shell` re-estiliza todo lo visible.** Abrir una hoja con la lista de Gastos a la vista recalculaba **3.384 elementos** (948 sin `inert`, medido anulándolo). Arreglo: `abrirModal()` lo aplica un cuadro después; la hoja entra animada en el compositor mientras tanto. El router ya no mueve el foco a la sección si hay un modal abierto: `ir-a-crear-cuenta` navega y abre un modal en el mismo tick.
3. **El arranque abría una View Transition** (`initShell()` → `applyTheme()` → `startViewTransition`): el tema claro llegaba un cuadro tarde y, con la página oculta, la transición se abortaba con `InvalidStateError`/`TimeoutError` en consola. Arreglo: tema directo al arrancar; `conFundido()` no funde con la página oculta y atrapa el rechazo de `ready`.
4. **La cascada `cardIn` animaba todo el mes de Gastos.** Cuenta los primeros 6 por lista y cada día es su propia lista: 68 filas animadas por entrada. Arreglo: solo el primer día (`styles/components/domain.css`).
5. **El indicador activo de la barra inferior animaba `width`**: layout y paint del documento en cada cuadro de los 200 ms que siguen a cada cambio de sección. Arreglo: `transform: scaleX()` (`styles/responsive.css`).
6. **Nube: cada pasada huellaba el estado entero**, también la de cada minuto sin cambios locales (80 % de su costo). Arreglo: `marcarCambios()` solo si hubo `state:save` (o `storage:error`) desde la última marca, o si no hay libro (`dominio/config/nube.js`). Medido en Node, pasada sin cambios: **8,8 → 1,9 ms** a 1.000 gastos, **27,4 → 6,5** a 3.000, **91,0 → 22,3** a 10.000 (en un teléfono de gama media, unas 4 veces más).

**Interacciones** (ms, medianas de 5 rondas, CPU 4x):

| Interacción | INP antes | INP después | respuesta antes | respuesta después | peor cuadro antes | peor cuadro después |
|---|---|---|---|---|---|---|
| tab Gastos (primera vez) | 64 | 32 | 455 | 276 | 383 | 233 |
| tab Ahorro | 80 | 48 | 227 | 178 | 150 | 117 |
| tab Inicio | 72 | 32 | 125 | 78 | 83 | 33 |
| tab Gastos (otra vez) | 64 | 32 | 411 | 229 | 350 | 183 |
| abrir Registrar | 232 | 96 | 194 | 78 | 167 | 117 |
| Registrar → form Gasto | 376 | 208 | 326 | 194 | 300 | 167 |
| cerrar form | 240 | 160 | 194 | 145 | 167 | 117 |
| abrir Más | 224 | 88 | 176 | 78 | 150 | 100 |
| Más → Análisis | 216 | 144 | 428 | 295 | 250 | 133 |
| tab Inicio (otra vez) | 72 | 32 | 160 | 95 | 100 | 50 |

**Scroll** (2.400 px ida y vuelta, primera ronda):

| Pantalla | cuadros antes → después | render passes / cuadro | quads / cuadro | dibujo ms / cuadro |
|---|---|---|---|---|
| Inicio | 36 → 66 | 36 → 1 | 259 → 14 | 31,8 → 0,9 |
| Gastos | 101 → 184 | 36 → 1 | 256 → 11 | 29,9 → 0,7 |
| Movimientos | 93 → 183 | 36 → 1 | 256 → 11 | 32,7 → 0,7 |
| Análisis | 98 → 183 | 36,3 → 1,3 | 256 → 11 | 30,3 → 0,8 |
| Fondo | 100 → 184 | 36 → 1 | 257 → 12 | 30,1 → 0,4 |

**Lectura:**

1. El scroll pasa de ~36 superficies de pantalla completa por cuadro a una. En la GPU de un teléfono (tile-based) cada una era una lectura del framebuffer; el mismo gesto entrega casi el doble de cuadros en el compositor por software de headless.
2. Abrir una hoja deja de esperar el recálculo de todo el fondo: **INP 232 → 96 ms** en Registrar y **224 → 88** en Más.
3. Cambiar de sección baja **35 a 45 %** en respuesta, pero sigue en 180 a 300 ms a 4x: lo que queda es reconstruir la sección por `innerHTML` y estilizar lo recién mostrado. Va a la tarjeta **PERF.12**.
4. **El arranque no se movió** (bloqueo 623 → 616 ms, cuadro más largo 561 → 547): lo domina el layout del contenido (~410 ms a 4x). Se descartó con medición que fueran los modales (con `display: none` el layout no cambia) o la fuente Inter (con fuente de sistema o precargada, tampoco). Va a la tarjeta **PERF.13**.
5. Consola: cero errores en las dos corridas.

**Validación:** `pnpm test` (tests nuevos: `nube-pasada.test.js`, `router.test.js`, `inert` diferido en `modales.test.js`), lint, E2E en Chromium real. `pnpm perf` sin cambios en sus columnas: este cambio no toca ningún camino que mida.

---

## PERF.12 (2026-10-28): cambiar de sección sin estilizar el mes entero

**Por qué.** Tras PERF.11, entrar a Gastos seguía en 230 a 325 ms de respuesta a 4x. La tarjeta suponía que pesaba reconstruir la sección por `innerHTML`.

**Diagnóstico.** Se cronometró cada listener de `hashchange` por separado (parche de `addEventListener` inyectado antes de cargar la app, misma semilla, CPU 4x). Los renders de dominio pesan 16 a 42 ms; el listener del router, 85 a 155, y casi todo es el `focus()` sobre la sección (84 a 149 ms): obliga a estilizar y maquetar en el acto lo recién mostrado. En Gastos son 3.428 elementos (27 días de ~22 nodos por fila, más sus `::before` y `::after`). Después, `markActiveNav` cambiaba clases y el cuadro volvía a estilizar 906 elementos. El JS de los renders era la quinta parte; el estilo y el layout, el resto. Las selector stats de Chrome descartaron selectores caros (22 ms de matching en total, ninguno dominante).

**Arreglos:**

1. `infra/router.js`: el foco a la sección va al final del `hashchange`, después de `onNavigate`. Una sola pasada de estilo en vez de dos.
2. `styles/components/domain.css`: `content-visibility: auto` en los días de Gastos desde el segundo, con `contain-intrinsic-size: auto 360px` (alto medio medido). Al entrar se estilizan 282 elementos en vez de 3.428; sin freno, estilo 14,7 → 5,7 ms y layout 11,6 → 5,0. La contención rompía el colapso del margen de la última fila (8 px de más entre días): `:last-child` sin margen. `overflow-clip-margin` deja pasar la sombra y el anillo de foco.

**Interacciones** (ms, medianas de 3 rondas, CPU 4x; "antes" es el commit de PERF.11 medido en la misma sesión):

| Interacción | INP antes | INP después | respuesta antes | respuesta después | peor cuadro antes | peor cuadro después |
|---|---|---|---|---|---|---|
| tab Gastos (primera vez) | 32 | 32 | 325 | 190 | 283 | 150 |
| tab Ahorro | 64 | 32 | 191 | 145 | 117 | 100 |
| tab Inicio | 32 | 32 | 93 | 95 | 50 | 50 |
| tab Gastos (otra vez) | 32 | 32 | 245 | 112 | 200 | 67 |
| abrir Registrar | 96 | 56 | 93 | 44 | 100 | 33 |
| Registrar → form Gasto | 216 | 136 | 210 | 126 | 183 | 100 |
| cerrar form | 176 | 88 | 160 | 78 | 133 | 50 |
| abrir Más | 112 | 48 | 92 | 44 | 83 | 33 |
| Más → Análisis | 160 | 64 | 327 | 193 | 133 | 117 |
| tab Inicio (otra vez) | 32 | 32 | 109 | 94 | 67 | 50 |

**Lectura:**

1. "tab Gastos (otra vez)" baja de 245 a 112 ms: cumple la aceptación de la tarjeta (bajo 150).
2. Las hojas abiertas con Gastos a la vista también bajan (Registrar 93 → 44, form Gasto 210 → 126): el `inert` y el estilo del modal recorren menos elementos, porque los días fuera de pantalla no se estilizan.
3. Scroll: render passes, quads y dibujo por cuadro iguales. El hilo principal durante el gesto en Gastos sube de 237 a 546 ms, porque cada día se estiliza al acercarse al viewport; con LoAF, cero cuadros largos (> 50 ms) a 1.600 y 3.200 px/s, con y sin el cambio.
4. Capturas de Gastos comparadas píxel a píxel con y sin la regla, en claro y oscuro, tras recorrer la lista: mismo alto de documento; diferencias solo subpíxel (≤ 1 px CSS) dentro de los días contenidos; el anillo de foco de una fila no se recorta.
5. Comprobación independiente de PERF.11 en la misma máquina: `main` previo a PERF.11 daba 469 y 408 ms en las dos entradas a Gastos y 36 render passes por cuadro de scroll; el commit de PERF.11, 325 y 245, y 1.
6. No se hizo lo demás que proponía la tarjeta (saltar el render si nada cambió, `content-visibility: hidden` en las secciones inactivas): la aceptación quedó cumplida sin eso y los dos tienen riesgo propio (datos viejos, lector de pantalla).

**Validación:** `pnpm test` (`router.test.js`: el foco llega después de `onNavigate`), lint, E2E en Chromium real.

---

## MV2.28 (2026-11-15): medir lo publicado

**Por qué.** Desde PERF.12 entraron 140 commits (el adulto en el teléfono, FORM.2, HF) sin volver a medir. La tarjeta pedía tres umbrales: el INP de abrir una hoja y de cambiar de sección no empeora, el arranque baja de 400 ms bloqueados y Lighthouse queda en 100.

**Instrumento.** [fluidez.js](fluidez.js) acepta `--url` y mide una dirección publicada (la semilla va a un navegador limpio); [lighthouse.js](../lighthouse.js) acepta un puerto o una dirección. La primera corrida contra producción quedó colgada tres horas: el tab Ahorro lleva hoy a Fondo (ADR 125) y el script esperaba `sec-ahorro`; la expresión lanzaba dentro del bucle de `requestAnimationFrame` y `page.evaluate` no tiene tope. Ahora una expresión que lanza cuenta como "todavía no", cada interacción tiene tope de 15 s y, si la pantalla no cambia, el error lo dice.

**Método.** Tres corridas en la misma sesión y la misma máquina (5 rondas, CPU 4x, 3.000 gastos): producción, el árbol actual en local y el commit de PERF.12 (`a0f1dc2f`) en local. Las cifras de PERF.12 escritas arriba no se comparan directo: ese commit dio hoy 787 ms de bloqueo en el arranque, no los 616 de octubre.

**Causas encontradas, con su evidencia:**

1. **Cambiar de sección reestilizaba la página entera.** `html:has(.section.active .bloque-tabs)` (MV2.20, ADR 113 D4) le cambiaba el `scroll-padding-top` a la raíz al navegar, y el navegador recalculaba **2.295 elementos en vez de 260** en el `focus()` del router. No era el `:has()`: con un atributo en `<html>` puesto desde JS daba lo mismo; lo caro es que cambie el estilo de la raíz. Arreglo: el margen queda fijo en móvil, también en las secciones sin barra de lentes (`styles/responsive.css`).
2. **Abrir "Más" recorría el historial en el toque** (MV2.21, ADR 108: cada destino dice cómo está). El último movimiento y la salud van memoizados y se precalientan en idle al arrancar (`ui/menu-mas.js`); los tres precalentados van cada uno en su turno de idle.
3. **Dos lecturas obligaban a maquetar en pleno arranque**: `initTeclado()` leía `visualViewport` (148 ms a 4x de un layout que el primer cuadro repetía) y el tema leía `getComputedStyle` para el color de la barra (40 ms). Las dos esperan un cuadro. El JS de `bootstrap.js` baja de 429 a 249 ms.

**Interacciones** (INP / respuesta, ms, medianas de 5 rondas, CPU 4x):

| Interacción | PERF.12 hoy, local | antes, local | después, local | producción antes | producción después |
|---|---|---|---|---|---|
| tab Gastos (primera vez) | 32 / 189 | 32 / 274 | 32 / 189 | 32 / 320 | 32 / 174 |
| tab Ahorro | 40 / 193 | 32 / 295 | 40 / 359 | 32 / 343 | 32 / 344 |
| tab Inicio | 32 / 93 | 48 / 193 | 48 / 109 | 48 / 209 | 48 / 109 |
| tab Gastos (otra vez) | 32 / 126 | 32 / 161 | 32 / 111 | 32 / 177 | 32 / 111 |
| abrir Registrar | 64 / 59 | 56 / 44 | 64 / 43 | 64 / 44 | 64 / 43 |
| Registrar → form Gasto | 144 / 143 | 168 / 161 | 192 / 177 | 184 / 161 | 200 / 177 |
| cerrar form | 96 / 77 | 64 / 60 | 72 / 60 | 64 / 60 | 64 / 60 |
| abrir Más | 64 / 43 | 104 / 93 | 72 / 59 | 128 / 126 | 64 / 60 |
| Más → Análisis | 80 / 243 | 64 / 244 | 80 / 210 | 80 / 309 | 80 / 210 |
| tab Inicio (otra vez) | 32 / 110 | 32 / 77 | 40 / 97 | 40 / 92 | 32 / 95 |

**Arranque** (ms bloqueados / cuadro más largo): PERF.12 hoy 787 / 672; antes, local 672 / 518; después, local 675 / 521; producción antes 918 / 806; producción después (SW v713) 852 / 819.

**Lighthouse** (escritorio, sin freno): producción 91 en Performance y 100 en Accessibility, Best Practices y SEO. Lo único bajo es el Speed Index (4,7 s; FCP 0,1 s, LCP 0,2 s, TBT 10 ms, CLS 0). En local da 66, y el commit de PERF.12 da 67 en la misma máquina: no es una regresión de estos commits. El LCP es el texto de la guía del Inicio vacío.

**Lectura:**

1. **Cambiar de sección vuelve a PERF.12**: Gastos 274 → 189 ms de respuesta, Inicio 193 → 109, Gastos otra vez 161 → 111. En producción, 320 → 174, 209 → 109 y 177 → 111. El INP de cambiar de sección nunca se movió (32 a 48): la regresión estaba en el render, que el INP no ve.
2. **Abrir "Más" vuelve a su cifra**: 104 / 93 → 72 / 59 (PERF.12: 64 / 43); en producción, 128 / 126 → 64 / 60. Abrir Registrar no empeoró.
3. **El arranque no baja de 400.** Sacar las lecturas forzadas no movió el bloqueo (672 → 675): el layout que se evitó dentro del script lo hace igual el primer cuadro, en su propia tarea. Quedan tres tareas largas: el layout del HTML estático antes del JS (~230 ms), el script de arranque (~250) y el layout tras `renderAll` (~240). Producción suma la red (DCL 2.249 ms contra 1.187). Va a la tarjeta **PERF.16**.
4. **El tab Ahorro no es comparable**: en PERF.12 abría una pantalla liviana y hoy abre Fondo con tres años de aportes (2.986 elementos estilizados, 262 ms de paint). Va a PERF.16.
5. **El formulario de gasto pesa más** (INP 144 → 192 en local, 200 en producción): es el de FORM.2b, con el teclado de Finko y el recibo. Está en el borde de los 200 ms que cuentan como buenos (criterio del ADR 138 D4): no se tocó acá y se vuelve a mirar en PERF.16.
6. Scroll: 2 render passes por cuadro (PERF.12: 1), con menos quads (10 contra 15) y los mismos cuadros entregados. Inicio ya no desplaza 2.400 px en móvil: entrega 11 cuadros porque cabe casi entero.
7. Consola: el único error es `[SW] Error al registrar`, del propio instrumento, que bloquea el service worker.

**Validación:** `pnpm test` (`menu-mas.test.js`: memo y precalentado; `teclado.test.js`: la primera lectura espera un cuadro), lint, E2E en Chromium real.

---

## PERF.16 (2026-11-15): el arranque bajo 400 ms y entrar a Fondo

**Por qué.** MV2.28 dejó tres cifras sobre su umbral: el arranque (675 ms bloqueados en local, 852 en producción, contra 400), el tab Ahorro (359 ms de respuesta) y el Performance de Lighthouse (91 en producción).

**Diagnóstico.** Se midió el bloqueo del arranque (LoAF, CPU 4x, 3.000 gastos) inyectando una regla antes de cargar la app:

| Variante | Bloqueo (ms) |
|---|---|
| como estaba | 672 |
| overlays cerrados con `display: none` | 358 |
| overlays cerrados con `content-visibility: hidden` | 368 |
| secciones con `display: none` | 524 |
| las dos primeras juntas | 236 |

Los 40 overlays cerrados, con sus formularios, eran ~310 ms: `visibility: hidden` (PERF.11) los saca de la pintura, no del estilo ni del layout. PERF.11 había descartado los modales; esta medición dice lo contrario.

**Arreglos:**

1. **Un overlay cerrado y sin abrir nunca no se maqueta por dentro**: `.modal-overlay:not([data-vivo]):not([data-open]) { content-visibility: hidden }` (`styles/modals.css`). `despertarOverlay()` (`infra/a11y.js`) pone `data-vivo` y lee el estilo del panel antes de `data-open`; lo llaman `abrirModal()` y los seis lugares que abren un overlay a mano. Queda vivo: reabrir no paga nada y la salida anima como antes. Se probó solo con CSS (`transition-behavior: allow-discrete`) y la hoja perdía la animación de entrada y la de salida: descartado.
2. **Registrar, "Más" y el formulario de gasto se despiertan en idle** tras el arranque, de a uno y con un cuadro entre cada uno (`despertarOverlaysEnIdle()`). Sin esto la primera apertura pagaba su estilo y su layout en el toque (abrir Registrar: INP 64 → 96). Despertarlos todos metía una tarea de 120 ms en el arranque (la hoja de reservas: 206 elementos con su selector de íconos), así que el resto se despierta al abrirse.
3. **Los aportes de Fondo desde el noveno llevan `content-visibility: auto`** (`styles/components/analysis.css`), como los días de Gastos en PERF.12. El alto reservado es el del contenido (46 px), no el de la fila (71): con 64 el documento medía 14.073 px en vez de 11.553.
4. **`lighthouse.js` audita `127.0.0.1`, no `localhost`**: en Windows, `python -m http.server` tardaba 5 s por archivo y el Performance local caía a 66 sin que la app tuviera que ver.

**Cifras** (local, medianas de 5 rondas, CPU 4x; "antes" es el commit de MV2.28 medido en la misma sesión):

| Medida | antes | después |
|---|---|---|
| Arranque, ms bloqueados | 675 | 350 |
| Arranque, cuadro más largo | 521 | 398 |
| Arranque, layout (traza) | 442 | 218 |
| tab Ahorro, INP / respuesta | 40 / 359 | 32 / 194 |
| abrir Registrar, INP / respuesta | 64 / 43 | 56 / 43 |
| Registrar → form Gasto, INP / respuesta | 192 / 177 | 184 / 176 |
| abrir Más, INP / respuesta | 72 / 59 | 64 / 60 |
| tab Gastos (primera vez), INP / respuesta | 32 / 189 | 32 / 188 |

**Producción** (SW v714 contra v713, mismas condiciones): arranque 852 → 434 ms bloqueados (cuadro más largo 819 → 512); tab Ahorro 32 / 344 → 32 / 195; abrir Registrar 64 / 43 → 56 / 44; abrir Más 64 / 60 → 64 / 60; form Gasto 200 / 177 → 184 / 177. El arranque publicado queda 34 ms sobre los 400: con la red de por medio (DCL 1.579 ms contra 844 en local) los módulos llegan repartidos y arman más tareas largas que en local.

**Lighthouse** (escritorio, sin freno). Producción, tres corridas seguidas: 91, 100 y 100 en Performance; 100 en las otras tres categorías. La primera paga la conexión en frío desde esta máquina (el documento tardó 7,7 s y bajó el Speed Index a 4,5 s); con la conexión tibia el Speed Index es 0,8 s. El 91 de MV2.28 era eso, no la app. Local, contra `127.0.0.1`: 98 (LCP 1,1 s: el texto de la guía del Inicio vacío llega con el render).

**Lectura:**

1. **El arranque cumple en local** (675 → 350 ms bloqueados) **y en producción se queda en 434**. Queda una sola tarea larga, el script de arranque (~340 ms de bloqueo a 4x).
2. **El tab Ahorro cumple por poco**: 359 → 194 ms de respuesta (entre 177 y 210 según la corrida).
3. **El scroll de Fondo trabaja más el hilo principal** (469 → 1.350 ms durante el gesto de 2.400 px): cada aporte se estiliza al acercarse al viewport. Con LoAF, cero cuadros largos (> 50 ms) a 1.600 y 3.200 px/s en 6.000 px de ida y vuelta, con y sin la regla. Mismo intercambio que Gastos en PERF.12.
4. **El formulario de gasto sigue en el borde** (INP entre 160 y 192 según la corrida): no se tocó. Lo que pesa es su `_handleClick` (~165 ms a 4x), que arma el teclado de Finko y el recibo.
5. La primera apertura de una hoja que no sea Registrar, "Más" o gasto paga su estilo una vez: entre 4 y 44 ms a 4x, salvo la de reservas (120).

**Validación:** `pnpm test` (`modales.test.js`: despertar antes de preparar y de abrir, idempotente, las tres hojas en idle), lint, E2E en Chromium real (476). La animación de entrada y de salida se muestreó cuadro a cuadro en teléfono y escritorio: igual que antes.

---

## PERF.17 (2026-12-19): la actualización y el arranque, medidos de nuevo

**Por qué.** Pedido general: que la app cargue y corra más rápido sin cambiar funciones. Se midió antes de tocar nada.

**Arranque** (Chromium, Pixel 5, CPU 4x, 3.000 gastos, medianas de 5 a 7 rondas; `pnpm perf:fluidez` ya no corre: el selector de Registrar en el sidebar no aparece, queda para quien lo retome):

| Medida | sin SW | con SW, segunda carga |
|---|---|---|
| DOMContentLoaded (ms) | 1.069 a 1.192 | 849 a 967 |
| bloqueo LoAF (ms) | 422 a 469 | 317 a 352 |
| recursos pedidos | 250 | 250 |

Del hilo principal (traza, sin SW): estilo y layout ~380 ms, módulos (`v8.evaluateModule`) ~340, HTML ~70, CSS ~36. Compilar JS: 24 ms. El JS propio del arranque suma ~200 ms (`renderAll` 81, avisos 32, rieles 34 por un `clientWidth`). Pesar menos JS (4,8 MB con comentarios) no movería el arranque: compilar es perezoso y barato.

**Lo que se aplicó:** el precache de `install` con `cache: 'no-cache'` en vez de `reload`. Simulado con `python -m http.server` y `CACHE_NAME` subido sin cambiar archivos: antes 333 respuestas 200 (8,5 MB); después 1 de 200 (el SW) y 332 de 304. Tocando `core/state.js`, ese vuelve 200.

**Medido y descartado:**

1. Abrir el caché de la versión una vez en `fetch` en vez de `caches.match()`: DCL 849 y 948 contra 876 y 867. Ruido.
2. Sacar el sprite de íconos del HTML (267 KB de 407): DCL 1.064 y 1.088 contra 1.153 y 1.189 (~8 %), bloqueo -15 a -40 ms. No se aplicó: `<use>` a un archivo externo tiene fallos conocidos en Safari con degradados y máscaras, y quien usa la app usa iPhone.

---

## PERF.18 (2026-12-23): publicar una versión

**Por qué.** En Android la app tardaba en abrir, sobre todo después de publicar.

**Cómo se midió.** Chromium como Pixel 7, con toda la CPU del navegador limitada (cgroup, 0,4 de un núcleo: también el SW y el disco, no solo la página), 20 Mbps y 60 ms, HTTP/2 y ETag como Vercel. 600 gastos.

| Al llegar una versión nueva | antes | después |
|---|---|---|
| peticiones | 417 | 6 (3 archivos cambiados) |
| instalar en segundo plano (s) | 9,9 | 2,1 |

Abrir mientras el SW se activa espera a que termine (4,2 s contra 2,7): por eso el traspaso lee el caché nuevo una vez y no archivo por archivo.

**Lo que esto no arregla:** abrir la app instalada cuesta unos 3 s en ese teléfono, haya versión nueva o no. Son los ~330 archivos leídos uno por uno: con los mismos módulos en un solo archivo baja a 1,1 s. Precargar todos (`modulepreload`) baja a 2,7 pero pinta más tarde (1,1 a 2,5 s), y quitar comentarios baja a 2,7.

---

## PERF.19 (2026-12-23): abrir la app instalada

**Por qué.** Lo que PERF.18 dejó dicho: abrir costaba unos 3 s, con o sin versión nueva ([ADR 294](../../docs/DECISIONS/294-los-archivos-se-juntan-al-publicar.md)).

**Cómo se midió.** Igual que PERF.18, con la app ya instalada y el navegador recién abierto en cada ronda (5 rondas, medianas).

| Abrir la app (ms) | suelta | junta |
|---|---|---|
| archivos leídos | 250 | 13 |
| primer texto en pantalla | 712 | 520 |
| lista para usar (DCL) | 3.509 | 1.118 |

**Cuánto comprimir** (lista para usar, otra corrida): tal cual, 1.314; sin comentarios ni espacios, 1.190; con nombres cortos además, 1.201. Los nombres cortos no abren antes y vuelven ilegible un error, así que no se usan.

**En producción** (SW v1065): 931 KB el código y 194 KB los estilos, como los comprime Vercel. Abre sin red después de la primera visita.

---

## PERF.20 (2026-12-25): un toque en un celular limitado

**Por qué.** Finko se sentía peor en un Redmi Note 11 que en un iPhone, y se temía que el diseño nuevo lo empeorara ([ADR 313](../../docs/DECISIONS/313-completo-y-sencillo.md)).

**Cómo se midió.** `perf:fluidez` sobre lo publicado (`scripts/publicar.js`), CPU 6x, 3.000 gastos, 3 rondas. La causa salió de la traza con `invalidationTracking`: `BODY | Affected by :has()`, y de dejar viva una sola regla a la vez.

| Interacción (ms) | INP antes | INP después | respuesta antes | respuesta después |
|---|---|---|---|---|
| tab Gastos | 64 | 80 | 614 | 329 |
| tab Ahorro | 56 | 72 | 554 | 267 |
| tab Inicio | 48 | 56 | 539 | 303 |
| tab Gastos (otra) | 48 | 56 | 506 | 220 |
| abrir Registrar | 656 | 232 | 634 | 216 |
| cerrar Registrar | 184 | 136 | 175 | 120 |
| abrir Más | 56 | 48 | 590 | 174 |
| Más a Análisis | 48 | 56 | 623 | 318 |
| tab Inicio (otra) | 56 | 56 | 622 | 241 |

**Arranque** (ms bloqueados): 2737 antes, 1865 después.

**Elementos recalculados** al cambiar de ventana (600 gastos): de 1.920 a 3.811, tres o cuatro veces por toque; después, menos de 300 una vez. Movimientos, 1.931: son sus propias filas.

**Con "Quitar animaciones"** (estilo por toque, ms, 600 gastos): Gastos 1.285, Inicio 775 y Registrar 1.058. Solo con el arreglo de `:has()`, 471, 1.004 y 1.061. Con `transition: none`, 40, 58 y 118.

**Cuánto pesa el diseño** (pintar la ventana, ms, sin freno y sin tarjeta gráfica, medianas de 4):

| Variante | Inicio nuevo | Gastos con los logos nuevos |
|---|---|---|
| completo | 21,5 | 31,6 |
| sin sombras | 21,2 | 30,9 |
| sin degradados | 16,5 | 24,9 |
| todo plano | 8,0 | 16,3 |

Pintar corre en otro hilo y no frena el toque. Estilo, en la misma máquina sin freno, eran unos 60 ms por toque en el hilo principal; quedó en unos 15.

**El diseño sencillo** (estilo por toque, ms, CPU 6x): Gastos de 107 a 49, Inicio de 148 a 79, Registrar de 123 a 114.

---

## PERF.21 (2026-12-27): un toque, después del estilo nuevo

**Por qué.** Finko se sentía lenta en todas partes en un Redmi Note 11 ([ADR 373](../../docs/DECISIONS/373-la-app-responde-al-toque.md)).

**Cómo se midió.** `perf:fluidez` sobre lo publicado, CPU 6x, 600 gastos, 2 rondas. La causa salió de `SelectorStats` (`disabled-by-default-blink.debug`): cuántas reglas se le prueban a todos los elementos.

| Respuesta (ms) | 26 de diciembre | v1161 | con PERF.21 |
|---|---|---|---|
| tab Gastos | 373 | 365 | 247 |
| tab Ahorro | 206 | 239 | 214 |
| tab Inicio | 205 | 258 | 189 |
| tab Gastos (otra) | 163 | 169 | 155 |
| abrir Registrar | 171 | 253 | 212 |
| cerrar Registrar | 120 | 163 | 130 |
| abrir Más | 188 | 226 | 205 |
| Más a Análisis | 286 | 328 | 278 |
| tab Inicio (otra) | 214 | 285 | 223 |

| | 26 de diciembre | v1158 | con PERF.21 |
|---|---|---|---|
| reglas probadas a todos los elementos | 18 | 298 | 127 |
| comparar reglas, seis toques (ms, sin freno) | 66 | 82 | 47 |

**Lo que no se recuperó:** el + abre hoy la factura completa, que es más grande que la hoja del 26. Pintar (en otro hilo) sigue en unas tres veces lo de ese día: son los relieves aprobados.

## PERF.22 (2026-12-28): abrir, y un tope para no volver atrás

**Por qué.** Que funcione bien en cualquier celular y no se frene con cada cambio ([ADR 379](../../docs/DECISIONS/379-la-app-rapida-en-cualquier-celular.md)).

**Abrir la app ya instalada.** Navegador recién abierto, con Service Worker, CPU 6x, 600 gastos, mediana de 5.

| ms | v1165 | con PERF.22 |
|---|---|---|
| aparece lo primero | 692 | 564 |
| bloqueo | 889 | 571 |
| cuadro más largo | 776 | 486 |
| estilo | 519 | 352 |
| todo el trabajo | 1.908 | 1.581 |

**Tocar.** Las dos versiones alternadas en la misma corrida, CPU 6x, 600 gastos, promedio de dos corridas de 4.

| Respuesta (ms) | v1165 | con PERF.22 |
|---|---|---|
| tab Gastos | 216 | 215 |
| tab Ahorro | 184 | 178 |
| tab Inicio | 172 | 159 |
| tab Gastos (otra) | 152 | 148 |
| abrir Registrar | 262 | 257 |
| cerrar Registrar | 89 | 92 |
| abrir Más | 174 | 166 |
| Más a Análisis | 236 | 246 |
| tab Inicio (otra) | 180 | 172 |

**Lo que no mejoró:** la mayoría de los toques queda dentro del ruido (cerca de 5 %). Lo que se lleva ese tiempo es pintar la sección completa.

## PERF.23 (2026-12-28): cambiar de claro a oscuro

CPU 6x, 600 gastos, mediana de 3, sobre lo publicado. El cuadro más largo es lo que la persona espera.

| ms | v1170 | v1171 |
|---|---|---|
| Inicio, a claro | 383 | 167 |
| Inicio, a oscuro | 250 | 133 |
| Ajustes, a claro | 383 | 183 |
| Ajustes, a oscuro | 267 | 117 |

**Pasar entre secciones,** revisado de nuevo: el tiempo se va en pintar la sección que se abre. No quedó un arreglo que no quite algo de la pantalla.

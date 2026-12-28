# Ficha de contexto: Transversal

> Revisado: 2026-11-20 (GAS.12b).

> Infraestructura que atraviesa varias secciones y no es visual: persistencia y cuota, el pipeline de render, el CTA de cuenta, el motor único de avisos, la infra compartida, el aviso de versión nueva, la guía por navegación y la aceptación legal. Reglas de uso y plantilla en [`README.md`](README.md).
>
> **Qué NO buscar acá.** Partido el 2026-07-24: el lenguaje de formularios y el selector de ícono están en [`captura.md`](captura.md); la identidad de color, las tejas de marca y la navegación, en [`sistema-visual.md`](sistema-visual.md). Partido de nuevo el 2026-08-14 (DOC.3, por techo): la taxonomía de categorías y las personalizadas del usuario están en [`categorias.md`](categorias.md); el sistema de logros, en [`logros.md`](logros.md); el shell de escritorio (INT.1), en [`escritorio.md`](escritorio.md).

---

## Persistencia y salvaguarda de cuota (localStorage)

- **Objetivo**          : todo el estado vive en `localStorage` bajo la clave única `fk_v1` (ADN 3). `save()` está debounced 200 ms; `_flush()` serializa `S` entero y escribe. Una salvaguarda avisa antes de llenar la cuota y evita que un guardado fallido se pierda en silencio (ADR 030).
- **Estado actual**     : estable. **PERF.4** ([ADR 030](../DECISIONS/030-persistencia-diferir-rewrite-salvaguarda-cuota.md)) no reescribió la persistencia: agregó la salvaguarda de cuota. **IndexedDB** es la dirección futura y su fuente única es el [ADR 068](../DECISIONS/068-perf5-sale-del-tablero-disparadores-verificables.md): el mismo blob JSON en un registro, **no** un store por colección, con dos disparadores verificables (**T1** cuota medida, **T2** decisión de producto). Partir `localStorage` por clave sigue **rechazado**. El harness mide arranque y peso (~256 caracteres por gasto: el 80 % del cupo llega con ~14.000 gastos, PERF.9, el dato de T1). La clave se nombra en dos sitios: `storage.js` y `tests/e2e/helpers/estado.js`, que la importa (PERF.10).
- **Verificado contra** : `153b9f0` (2026-08-14, PERF.9).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Guardado debounced + flush | `modules/core/storage.js` | `save()`, `_flush()`, `_flushNow()` | ~430 |
| Evaluación de cuota (pura) | `modules/core/storage.js` | `evaluarCuota()`, `LIMITE_LOCALSTORAGE_CHARS` | |
| Estado de cuota actual (mide S) | `modules/core/storage.js` | `estadoCuota()` | |
| Aviso en Ajustes | `modules/dominio/config/view.js` | `_renderAvisoAlmacenamiento()` (en `_renderDatos`) | |
| Escucha de eventos + anuncio | `modules/dominio/config/index.js` | `EventBus.on('storage:error')`, `on('storage:cuota')` | |
| Fachada de escrituras que no pasan por `save()` (PERF.10a) | `modules/core/storage.js` | `restaurarBlob()`, `borrarTodo()`, `_cancelarPendiente()` | ~736 |
| Siembra y lectura del estado en los tests E2E (PERF.10b) | `tests/e2e/helpers/estado.js` | `sembrar()`, `sembrarSiVacio()`, `parchar()`, `leerEstado()`, `estadoBase()` | |
| Medición de escritura y arranque | `scripts/perf/bench.perf.js` | columnas `stringify ms`, `save ms`, `arranque ms` | |

**Dependencias y relaciones**: `_flush()` emite `state:save` (éxito), `storage:cuota` (al cruzar de nivel de uso) y `storage:error` (guardado rechazado). `config/` los escucha para avisar. `infra/memo.js` (PERF.2) escucha `state:change`, no estos. Exportar backup (`config/_exportarDatos`) usa `JSON.stringify(S)` en memoria: es independiente del layout de storage.

**Riesgos**: `LIMITE_LOCALSTORAGE_CHARS` (4.5 M chars) es un piso conservador, no el cupo exacto (varía por navegador); por eso `falloUltimoGuardado` (fallo real) manda sobre la estimación. Si algún día se migra a IndexedDB (ADR 068), `loadData()` pasa a async y el bootstrap con él: sigue siendo el cambio de mayor riesgo del proyecto, pero **PERF.10 le quitó la parte más cara**, que era reescribir el sembrado a mano de 13 suites; ahora el sembrado se cambia en un archivo. `page.addInitScript()` corre su función en el navegador: la clave viaja como argumento, nunca en el closure. Una función local de una suite con el nombre de una del helper la sombrea (TX.12: `RangeError: Maximum call stack size exceeded`).

**Cambios realizados**: `2026-07-06 (PERF.4, ADR 030)`: salvaguarda de cuota. `2026-08-13/14 (PERF.5, PERF.8 a PERF.10, ADR 068)`: arranque y peso en el harness, fachada `restaurarBlob()` / `borrarTodo()` y un solo helper de tests con la clave. Detalle en el changelog de agosto.

---

## Pipeline de render: directo vs. agendado (PERF.6)

- **Objetivo**          : hay dos rutas de render y la diferencia importa. **Directo y síncrono**: `renderAll()` (arranque), los listeners de `hashchange` (navegación) y los handlers que pintan su propia vista tras una acción. **Reactivo y agendado**: los listeners de `state:change` que repintan paneles pasan por `programarRender(fn)`, que los colapsa a un solo pintado por tick.
- **Estado actual**     : estable. `infra/crud.js` emite **un `state:change` por mutación**, así que una acción multi-sección emite muchas veces en un solo tick (una distribución del ingreso: 12). Antes de PERF.6 cada emisión repintaba: **~398 ms** de JavaScript con 10.000 gastos estando en Inicio. Con la cola, **~94,5 ms**, que es exactamente el costo de un render único (4,2x, medido a 3 volúmenes en [`BASELINE.md`](../../scripts/perf/BASELINE.md)). Ocho listeners agendan; los que no pintan paneles (logros evalúa, gastos actualiza el saldo, metas regenera planes) siguen directos a propósito.
- **Verificado contra** : `9d40e00` (2026-08-13, PERF.6).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Cola, dedup y vaciado en microtask | `modules/infra/render.js` | `programarRender()`, `vaciarRendersProgramados()` | ~78 |
| Render condicional por sección visible | `modules/infra/render.js` | `renderSmart()` | ~74 |
| Orquestador síncrono del arranque | `modules/infra/render.js` | `renderAll()`, `registrarRender()` | ~415 |
| Los 8 listeners que agendan | `modules/dominio/{resumen,movimientos,compromisos,presupuesto,ahorro,tesoreria,analisis,agenda}/index.js` | `_renderReactivo` / `_renderTodo` / `_renderSegunSeccion` | |
| Medición de la ráfaga | `scripts/perf/bench.perf.js` | bloque "ráfaga de una acción multi-sección" | |

**Dependencias y relaciones**: el dedup es **por identidad de la función**, así que un listener que agende una flecha creada en el propio callback no se deduplica nunca (pinta una vez por emisión, como antes). De ahí la regla: agendar siempre una función de módulo. La cola es independiente de `infra/memo.js`: memo evita **recalcular** lo mismo, la cola evita **pintar** lo mismo, y se necesitan las dos (dentro de una ráfaga cada emisión invalida el memo de su sección, así que sin la cola cada repintado era un recálculo genuino).

**Riesgos**: un `state:change` ya no deja el DOM actualizado en la línea siguiente. Cualquier código nuevo que emita y después lea el DOM que ese render produce tiene que agendar su lectura igual, o pintar directo. Los renders de navegación y arranque quedaron síncronos justamente para no arrastrar ese contrato a las rutas donde el usuario espera ver el resultado ya. En tests, `vaciarRendersProgramados()` da un punto de vaciado síncrono; en E2E no hace falta (Playwright auto-espera y el microtask corre antes del paint).

**Cambios realizados**: `2026-08-13 (PERF.6)`: cola de renders reactivos, 8 listeners migrados y escenario de ráfaga en el harness (cifras en `BASELINE.md`).

---

## Fluidez medida en el navegador (PERF.11 a PERF.16)

- **Objetivo**          : que el scroll, las hojas y el cambio de sección no den tirones en un teléfono de gama media, medido en un navegador y no en happy-dom.
- **Estado actual**     : `pnpm perf:fluidez` mide del toque al cuadro pintado, el scroll por render passes y el arranque (cifras en [`BASELINE.md`](../../scripts/perf/BASELINE.md)). Lo sostienen: un overlay cerrado no se pinta (`visibility: hidden`, sin blur); `inert` del fondo llega un cuadro después de abrir; el arranque no abre View Transition; el indicador de la barra anima `transform`; el router enfoca la sección al final del `hashchange`; los días de Gastos desde el segundo llevan `content-visibility: auto`; el estilo de `<html>` no cambia al navegar; "Más" lee memos precalentados en idle; un overlay sin abrir nunca es `display: none` (`data-vivo`); `unaPorVuelta()` hace una vez por pintada las cuentas que piden varias piezas; el tope de `rendimiento.test.js` (PERF.22); los aportes de Fondo llevan `content-visibility: auto`.
- **Verificado contra** : commit de PERF.16 (2026-11-15).

**Dónde vive**: `styles/modals.css` (`.modal-overlay`), `modules/ui/modales.js` (`abrirModal`), `modules/infra/router.js` (`initRouter`, `enfocarSeccion`), `modules/ui/shell.js` (`initShell`, `conFundido`), `styles/responsive.css` (`.nav-item::before`), `styles/components/domain.css` (`.gastos-dia`), `scripts/perf/fluidez.js`.

**Riesgos**: entre abrir un modal y su `inert` hay un cuadro: un `focus()` al fondo en ese tick saca el foco del modal (por eso el router no enfoca con un modal abierto). Un descendiente con `visibility: visible` propio se vería con el modal cerrado. Un día con `content-visibility` contiene layout y paint: sus márgenes no colapsan con los del día y lo que desborde más de 12 px se recorta (un menú en una fila debe salir del día). Cambiar el estilo de `<html>` según la sección reestiliza la página entera. Quien ponga `data-open` a mano llama antes a `despertarOverlay()` (`infra/a11y.js`) o la hoja entra sin animación; hasta entonces lo de adentro mide cero.

**Cambios realizados**: `2026-10-28 (PERF.11)`: las seis causas y sus cifras, en `BASELINE.md`. `2026-10-28 (PERF.12)`: foco al final del `hashchange` y días de Gastos con `content-visibility`. `2026-11-15 (MV2.28, PERF.16)`: raíz sin `:has()`, memos de "Más", overlays y aportes con `content-visibility`. `2026-12-28 (PERF.22)`: [ADR 379](../DECISIONS/379-la-app-rapida-en-cualquier-celular.md).

---

## CTA "necesitas una cuenta" (registro bloqueado por falta de cuenta)

- **Objetivo**          : cuando el usuario intenta registrar un ingreso, un gasto o un abono sin ninguna cuenta activa, el mensaje no se limita a informar el requisito: ofrece una acción única que lo lleva directo a crear la cuenta (cierra el modal actual, navega a Mis cuentas y abre el formulario de nueva cuenta). Reduce la fricción del onboarding: si falta un requisito, se guía a resolverlo, no solo se avisa.
- **Estado actual**     : unificado (2026-07-06). Un solo mecanismo: `data-action="ir-a-crear-cuenta"` → EventBus `'cuenta:crear'` → `_nuevaCuenta` abre `#modal-cuenta`. Copy común "Crear una cuenta" en las **cuatro superficies** que lo ofrecen hoy: los tres empty states de la tabla más el modal guiado de 0 cuentas (que usa `data-role="ir"`, no la acción, porque vive en `infra/`). El sello viejo decía "5 puntos de entrada": ya no coincide con el código, el conteo verificado es 4. Antes cada surface hacía algo distinto: ingreso puntual solo cerraba el modal (bug: no navegaba), gastos navegaban sin abrir el form, el abono era un callejón sin salida ("Cerrar").
- **Verificado contra** : `7e11afe` (2026-08-14, DOC.3: anclas re-verificadas una por una).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Acción unificada (cierra modal + navega + emite evento) | `modules/ui/actions.js` | `registrarAccion('ir-a-crear-cuenta', ...)` | ~170 |
| Suscripción que abre el form de nueva cuenta | `modules/dominio/tesoreria/acciones/cuentas.js` | `EventBus.on('cuenta:crear', _nuevaCuenta)` en `initAccionesCuentas()` | ~573 |
| Modal guiado de flujos de un clic (0 cuentas) | `modules/infra/cuenta-helper.js` | `_mostrarGuiadoCero()` (botón `data-role="ir"`), emite `'cuenta:crear'` | ~321, ~366 |
| Empty state Nuevo ingreso | `modules/dominio/tesoreria/views/ingresos.js` | `renderFormIngresoPuntual()` (rama `cuentas.length === 0`) | ~331 |
| Empty state Gasto | `modules/dominio/gastos/view.js` | `renderFormGasto()` (rama `cuentas.length === 0`) | ~584 |
| Empty state Abono a deuda | `modules/dominio/compromisos/views/formularios.js` | `renderFormAbono()` (rama `cuentas.length === 0`) | ~41 |

**Recursos**: ninguno gráfico propio; reusa `#modal-cuenta` (form de nueva cuenta, estático en `index.html`), la clase `.form-empty`/`.empty-state` y los botones estándar.

**Dependencias y relaciones**: `ir-a-crear-cuenta` vive en el shell (`ui/actions.js`), que no importa dominios; se comunica con tesorería por EventBus (ADN 10). `cuenta-helper.js` (infra) emite el mismo evento tras navegar, sin importar `ui` (evita invertir el layering infra→ui). El helper `_mostrarGuiadoCero` lo disparan `resolverCuenta`/`resolverPago*` cuando un flujo de un clic (Marcar pagado, confirmar gasto multi-cuenta, aportar a meta/apartado) detecta 0 cuentas: todos esos flujos heredan la mejora sin tocarlos. La regla de cuenta única (patrón 0/1/varias) sigue viviendo en `cuenta-helper.js`.

**Riesgos**:

- El evento `'cuenta:crear'` abre `#modal-cuenta`, que es estático en `index.html`: funciona aunque la sección tesorería aún no se haya renderizado. Si ese modal se moviera o renombrara, el CTA quedaría mudo (solo navegaría). `_nuevaCuenta` usa guardas `if (el)`, así que con el DOM incompleto no rompe, solo no abre.
- Orden en `ir-a-crear-cuenta`: cerrar el modal actual (libera foco + quita `inert`) ANTES de abrir `#modal-cuenta` (atrapa foco + `inert`), mismo patrón que `registrar-abrir`. El `navigate('tesoreria')` dispara `hashchange` async; el router no mueve el foco a `#sec-tesoreria` porque hay un modal abierto (PERF.11: el `inert` llega un cuadro después).
- Los `<a href="#tesoreria">` de los empty states conservan el href como fallback semántico, pero `dispatch()` hace `preventDefault()`: la navegación real la hace la acción, no el href.

**Cambios pendientes**: ninguno.

**Cambios realizados**:

- 2026-11-17 SAL.1 ([ADR 163](../DECISIONS/163-ninguna-cuenta-por-debajo-de-cero.md)): con una sola cuenta que no alcanza, los nueve flujos que confirmaban el sobregiro (pagos, abonos, aportes, inversión, préstamo, transferencia) avisan con `mensajeSinSaldo` (`cuenta-helper.js`) y no registran.
- 2026-08-14 (DOC.3, sin código): sello re-verificado contra el código. Las 6 anclas siguen vivas y el mecanismo no cambió; se corrigieron las 6 líneas orientativas (habían corrido entre 4 y 200 líneas) y el conteo de superficies, que era 5 y hoy es 4.
- 2026-07-06: unificacion del CTA. Accion `ir-a-crear-cuenta` y evento `cuenta:crear` nuevos; los empty states y modales convergen en el mismo copy y comportamiento.

**Observaciones**: el mismo principio ("no informar un requisito sin ofrecer la acción para resolverlo") aplica a futuros bloqueos; si aparece otro requisito duro (ej. registrar un abono sin deudas, aportar sin metas), replicar el patrón antes que dejar un mensaje muerto.

---

## Motor único de avisos (CFG.3, iniciativa transversal)

- **Objetivo**          : responder "de todo lo que le pasa al usuario hoy, qué merece avisarle", mirando todas las secciones a la vez. Los `nudge` de cada sección son la señal en contexto dentro de su pantalla y no se comparan entre sí; este motor es el único que puede decir si va primero un arriendo vencido o un tope excedido.
- **Estado actual**     : **CFG.3 completa (2026-08-13, [ADR 066](../DECISIONS/066-motor-unico-de-avisos.md))**: el motor (`infra/avisos.js`), la notificación al abrir (CFG.3a), el panel "Avisos" de Inicio (CFG.3b, [`inicio.md`](inicio.md)) y la preferencia por sección con el sello del día (CFG.3c, [`configuracion.md`](configuracion.md)). Las fuentes reciben `hoyISO` (HF.0a) y los compromisos fechan con la regla del Calendario (HF.0d, ver Riesgos). **HF.3e (2026-11-15, [ADR 144](../DECISIONS/144-lo-que-finko-muestra-fuera-de-la-app.md))**: con candado la notificación dice solo "Tienes N avisos en Finko" (con el ojo, sin la cifra), el ícono instalado lleva el número de lo que interrumpe, tocarla abre la sección del aviso y el ícono ofrece cuatro accesos directos.
- **Verificado contra** : HF.2b (2026-11-15, `debito-sin-saldo`). Antes: HF.3e (ADR 144), HF.0d (BUG-031), HF.0a (BUG-028) y CFG.3c.

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Motor: recolecta, clasifica y ordena | `modules/infra/avisos.js` | `recolectarAvisos()` | ~250 |
| Filtro de lo que justifica interrumpir | `modules/infra/avisos.js` | `avisosQueInterrumpen()`, `SEVERIDADES_QUE_INTERRUMPEN` | ~300, ~60 |
| Umbrales del motor (3 días, 7 días) | `modules/infra/avisos.js` | `DIAS_COMPROMISO_PROXIMO`, `DIAS_APARTADO_PROXIMO`, `DIAS_PRESTAMO_PROXIMO` | ~63 |
| Recolector por fuente (uno por dominio) | `modules/infra/avisos.js` | `_deCompromisosVencidos()` ... `_deDiaDePago()` | ~110 |
| Superficie: notificación del sistema | `modules/infra/notificaciones.js` | `verificarYNotificar()`, `avisosQueNotifican()` | |
| Copy de esa superficie, con candado y ojo (ADR 144 D1) | `modules/infra/notificaciones.js` | `formatearAvisoSistema(aviso, total, { candado, oculto })`, `_frase()` | |
| Número del ícono (ADR 144 D2) | `modules/infra/notificaciones.js` | `actualizarInsignia()`, `initInsignia()` | |
| Sección al tocar la notificación (D3) | `notificaciones.js` `rutaDeAviso()`; `service-worker.js` | listener `notificationclick`, `_rutaDeNotificacion()` | |
| Accesos directos (D4) | `manifest.json` `shortcuts`; `modules/ui/accion-arranque.js`; `service-worker.js` | `ACCIONES_DE_ARRANQUE`, `tomarAccionDeArranque()`; navegación con query en `fetch` | |
| Disparo al arrancar (detrás del primer render) | `modules/ui/bootstrap.js` | `verificarYNotificar()`, `initInsignia()`, `_gatesTrasCandado()` | |
| Superficie: panel "Avisos" en Inicio (CFG.3b) | `modules/dominio/resumen/view.js` | `renderPanelAvisos()`, `_TIPOS_SIN_PANEL_PROPIO` | ~155 |
| Preferencia por sección + sello del día (CFG.3c) | `modules/infra/avisos.js` | `SECCIONES_AVISO`, `LABEL_SECCION_AVISO`, `filtrarPorPreferencia()` | ~78 |
| Interruptor en Ajustes (CFG.3c) | `modules/dominio/config/view.js` / `index.js` | `_renderPreferenciasAvisos()`, `_toggleAvisoSeccion()` | |
| Migración v39 → v40 | `modules/core/storage.js` | bloque `< 40` en `_migrate` | ~592 |

**Las siete fuentes y quién detecta cada una** (el motor no reimplementa ninguna regla de fecha ni de umbral):

| Tipo | Función | Dónde vive |
|---|---|---|
| `compromiso-vencido` | `vencidosSinPagar` (atraso >= 1 día, ocurrencias del mes según la frecuencia) | `dominio/compromisos/logic.js` |
| `compromiso-proximo` | `compromisosProximos` (0 a 3 días, sin pagar, recibe `gastos`) | `dominio/compromisos/logic.js` |
| `limite-excedido`, `limite-alerta` | `alertasLimites` | `dominio/presupuesto/logic.js` |
| `apartado-proximo`, `apartado-listo` | `apartadosProximos`, `estaListoParaReiniciar` | `dominio/apartados/logic.js` |
| `fondo-compromiso` (ADR 214) | `progresoCompromiso`, `aportadoEnPeriodo` | `dominio/ahorro/logic.js` |
| `prestamo-vencido`, `prestamo-proximo` | `estadoPrestamo` | `dominio/personales/logic.js` |
| `dia-de-pago` | `ocurrenciasEnMes` sobre los ingresos activos | `infra/vencimientos.js` |

**Dependencias y relaciones**: `infra/avisos.js` importa cinco `logic.js` de dominios, solo lectura y nunca un `index.js`/`view.js` ([ADR 060](../DECISIONS/060-lectura-cross-domain-de-solo-lectura.md)); el precedente ya existía en `infra/notificaciones.js`. Es puro: no lee `S`, no toca el DOM, la fecha entra como `hoyISO`. Quien lee `S` es `verificarYNotificar()`, que le pasa las seis colecciones. Desbloquea **PA.1c** (aviso de débito sin saldo o crédito sin cuenta, [ADR 052](../DECISIONS/052-pagos-automaticos.md); PA.1a y PA.1b ya cerradas) y los recordatorios de préstamos del [ADR 047](../DECISIONS/047-me-deben-v2-intereses-e-historial.md): entran como una fuente más de la tabla de arriba.

**Riesgos**:

- **Con la app cerrada no hay aviso, y no es una limitación temporal**: un service worker no puede leer `localStorage`, donde vive todo `fk_v1`, así que no tiene con qué calcular un vencimiento (ADR 066 D1). El copy de Ajustes no debe prometer lo contrario. Único disparador de revisión: mudar la persistencia a IndexedDB ([ADR 068](../DECISIONS/068-perf5-sale-del-tablero-disparadores-verificables.md), ya no es tarjeta). Resolvería el **acceso al dato**, no la **ejecución**: sin push server (ADN 3) y con `periodicsync` solo en Chromium con PWA instalada, el worker igual no corre con la app cerrada.
- **`DIAS_APARTADO_PROXIMO` es 7, no el `DIAS_PROXIMO` (30) del dominio**: son dos preguntas distintas (listar en la sección contra avisar hoy) y a propósito no comparten constante. Bajarlas a una sola volvería a llenar el aviso todos los días.
- **La fecha de referencia entra a las siete fuentes** (HF.0a): `proximoVencimiento()`, `urgencia()` y `compromisosProximos()` aceptan un `Date` con default hoy, y el motor les pasa `_fechaRef(hoyISO)`. Una fuente nueva que lea `new Date()` rompe el contrato; el test de BUG-028 fija el reloj meses después de `hoyISO` para atraparlo cualquier día, no solo algunos.
- **Una sola regla de vencimiento (HF.0d)**: Calendario, Inicio, "Por pagar" y este motor fechan con `ocurrenciasEnMes`/`ocurrenciasEnRango` (ADR 041) y leen el pago con `estadoPagoMes`. `proximoVencimiento()` y `vencimientosDesde()` (`compromisos/logic/modelo.js`) dan la fecha; `compromisosProximos()` y `vencidosSinPagar()` (`logic/alertas.js`) cruzan los pagos. Un mes 'completo' no avisa y su siguiente fecha sale de la frecuencia; una deuda saldada no vence aunque su último abono fuera menor que la cuota. `tests/unit/vencimiento-unico.test.js` compara las cuatro superficies contra las piezas del Calendario.
- **El estado de pago de un fijo es por vencimiento** (ADR 187 D2; antes, por mes): cada pago salda el más viejo; cada quincena es un pago. Con un vencimiento del mes pasado y sin cubrir, lo que cae después en el mismo mes no es un `compromiso-proximo` (ADR 091). Dos meses distintos sí son dos avisos. Las deudas siguen por mes.
- **Lo que vence hoy nunca es `compromiso-vencido`**: el motor le pide a `vencidosSinPagar` un `umbralDiasAtraso: 1` para que el día del vencimiento lo cubra solo `compromiso-proximo` con `dias: 0`. Si alguien baja ese umbral a 0, el mismo compromiso genera dos avisos el mismo día.
- **Los préstamos personales nunca pasan de severidad `media`**, ni con un año de atraso: el [ADR 047](../DECISIONS/047-me-deben-v2-intereses-e-historial.md) fija que esa sección recuerda y no presiona, y una notificación del sistema por dinero que le deben al usuario es justo esa presión. Interrumpir queda para lo que él debe.
- **El motor no recorta la lista** (ADR 066 D4): si una superficie nueva muestra solo tres avisos, el `slice` va en la superficie. Recortar en el motor se lo esconde a todas a la vez.
- **`nombre` es dato del usuario, nunca copy**: hay un test que verifica que no contenga palabras como "vence" u "hoy". Meter una frase ahí rompe la separación que hace testeable al motor sin fijar el copy.
- **El sello de "ya avisó hoy" (CFG.3c) reemplazó el flag de sesión, no lo sumó**: `S.config.ultimoAvisoISO` es lo único que decide si `verificarYNotificar()` avisa; ya no existe un flag en memoria ni su reset de test (`_resetNotificadoEstasSesion` se eliminó de `notificaciones.js`). Cualquier test que necesite reabrir el día siguiente debe mutar `S.config.ultimoAvisoISO` directo, no llamar a una función de reset.
- **La preferencia por sección (CFG.3c) es por `SECCIONES_AVISO` (cinco), no por los nueve `TIPOS_AVISO`**: decisión y alternativa rechazada en la nota del 2026-08-13 del ADR 066. Un tipo nuevo que se agregue al motor hereda automáticamente la preferencia de su sección; no hace falta tocar el interruptor de Ajustes.
- **Apagar una sección en Ajustes no repinta el panel de Inicio al instante**: `_toggleAvisoSeccion()` solo re-renderiza `#panel-config` (mismo patrón que el resto de toggles de esa pantalla, ninguno emite `state:change`). El panel de Inicio respeta la preferencia en su próximo render, no en vivo.
- **La notificación y el número del ícono cuentan con `avisosQueNotifican()`** (ADR 144 D2): sin `distribucion` ni nube, a diferencia de `avisosDeHoy()` de Inicio. Si una lleva otra lista, el número deja de coincidir con lo que interrumpe.
- **Una navegación con query la sirve el shell de `/`** (`fetch` del SW, ADR 144 D4): guardar `/?accion=...` como entrada propia la haría sobrevivir vieja al traspaso de `activate`. `?accion=` es lista cerrada y se ejecuta tras los gates, antes de novedades y débitos.

**Cambios pendientes**: ninguno propio.

**Cambios realizados**:

- 2026-11-15 HF.2b: `debito-sin-saldo` (alta, a tres días; reemplaza al `compromiso-proximo` del pago).
- 2026-11-15 HF.3e: candado y ojo en la notificación, número del ícono, `notificationclick` y cuatro accesos directos (ADR 144).
- 2026-10-17 (HF.0d, BUG-031): `compromiso-proximo` recibe `gastos` y fecha por frecuencia; `compromiso-vencido` respeta el ciclo. Detalle: CHANGELOG.
- 2026-10-16 (HF.0a, BUG-028): `_deCompromisosProximos()` recibe `hoyISO` y lo pasa como fecha a `compromisosProximos()`. Detalle: CHANGELOG.
- 2026-08-13 CFG.3c: interruptor por sección y sello `config.ultimoAvisoISO` (schema v40). Detalle: [`configuracion.md`](configuracion.md).
- 2026-08-13 CFG.3b: panel "Avisos" en Inicio con los tres tipos sin superficie propia. Detalle: [`inicio.md`](inicio.md).
- 2026-08-13 CFG.3a: motor `infra/avisos.js` y `notificaciones.js` consumiéndolo (ADR 066).

---

## Infra compartida: qué se consolidó y qué se dejó duplicado a propósito

- **Objetivo**          : dónde vive el cálculo compartido entre dominios, y **cuáles duplicaciones son decisión, no descuido**. Nace del patrón P7 de la auditoría de UX/producto (2026-07-21).
- **Estado actual**     : **ARQ.1 y ARQ.2 cerradas (2026-08-02).** Ninguna tarjeta viva. El relato de cada rebanada vive en el CHANGELOG; acá queda solo lo que hay que saber para no rehacer el análisis.
- **Verificado contra** : MV2.6 (2026-10-29, `fechaLegible`). Antes: HF.0e (2026-10-17), `87b6b04`, `bc25fe9` (ARQ.1a/b) y el cierre de ARQ.2.

**Fuentes únicas que dejó ARQ.1/ARQ.2**

| Cálculo | Vive en | Lo consumen |
|---|---|---|
| Progreso, plan y estado de una bolsa | `infra/bolsas.js`: `progresoDeBolsa()`, `diasHastaFecha()`, `planDeReferencia()`, `estadoDeBolsa()` | Fondo, Metas, Apartados, Inversión (cada uno conserva su envoltorio y su vocabulario: `completado` vs. `completada`) |
| Si una bolsa descuenta saldo | `infra/bolsas.js`: `descuentaSaldo()`, tabla del [ADR 053](../DECISIONS/053-invariante-de-patrimonio.md) I2 | Análisis. `calcularActivos()` **no** la llama a propósito (I4: la regla de suma no se toca de forma retroactiva), y un test documenta esa brecha aceptada |
| Etapa del portafolio | `infra/portafolio.js`: `etapaDePortafolio()` (número de etapa, cero copy) | `momentoInversion()` (el carril de la casa de Ahorro lo leía hasta el ADR 125) |
| "Hoy" en ISO | `infra/utils.js`: `hoy()`, con getters locales de `Date` (correcta en UTC-5) | los 5 sitios que antes usaban `new Date().toISOString().slice(0,10)` y devolvían mañana desde las 7 p.m. (BUG-018) |
| Día local de una fecha guardada | `infra/utils.js`: `fechaLocalISO()` (HF.0e, BUG-025): instante ISO al día local del entorno, fecha `YYYY-MM-DD` tal cual, lo demás `null` | ciclo y "Única vez" de `infra/vencimientos.js`, inicio del plan de `infra/bolsas.js`, `estadoDistribucion()`, alta y antigüedad en `compromisos/logic/alertas.js` |
| Fecha escrita ([ADR 102](../DECISIONS/102-fechas-con-el-ano-solo-si-no-es-el-de-hoy.md)) | `infra/utils.js`: `fechaLegible()` (el año solo si no es el de hoy) y `fechaDiaMes()` (sin año, listas agrupadas por mes) | toda fecha en texto, salvo las que nombran el día de la semana |
| Factor de periodicidad de un ingreso | `infra/financiero.js`: `FACTOR_MENSUAL_INGRESO`; `tesoreria/logic/ingresos.js` lo reexporta como `FACTOR_MENSUAL` | Distribución. Sin cambio de valores ni de callers |
| Registrar el pago o abono de un compromiso | `infra/pago-compromiso.js`: `gastoDePagoCompromiso()`, `bajarSaldoDeuda()` | Compromisos (×2), Agenda y la Distribución v2: cuatro copias, no las tres del hallazgo original |

**Duplicaciones intencionales: no volver a proponerlas sin decisión nueva**

- **Handlers de "aportar"** (`_guardarAbonoMeta` en `metas/index.js`, `_guardarAporte` en `apartados/index.js`) siguen casi idénticos. Decisión de Esteban, 2026-08-02: el cálculo ya está unificado; lo que queda es orquestación de UI (`confirmar()`, DOM, `announce()`), y `infra/bolsas.js` se declara "sin DOM" a propósito. `_ajustarSaldoCuenta` ya se repite igual en 7 dominios: unificarla solo acá sería una excepción arbitraria.
- **Las tablas de periodicidad de 9 entradas** (`compromisos/logic/modelo.js`, `ahorro/index.js`) no se fusionan con `FACTOR_MENSUAL_INGRESO`: son otra tabla (suman Bimestral, Trimestral, Semestral, Anual y Única vez).
- **`totalesDelMes`/`totalDia`** (`agenda/logic.js`) vs. **`_obligacionesEnRango`** (privada, `infra/vencimientos.js`): ya divergieron antes del refactor, porque la segunda topa el monto de una deuda a `saldoTotal` (BUG-004) y Agenda no. Consolidarlas cambiaría lo que el hero de Agenda muestra en una deuda casi saldada: es cambio de comportamiento, no refactor mecánico. Sin tarjeta.
- **El descuento de la cuenta de origen** se queda en cada caller de `pago-compromiso.js`: inmediato por split en Compromisos, acumulado por cuenta en Agenda, fusionado con el crédito del ingreso en la Distribución v2. El helper compartido no toca `cuentas`.
- **`isoFecha(d)`** (`tesoreria/logic/ingresos.js`) y **`_iso(d)`** (privada, `infra/vencimientos.js`) no subieron a `infra/utils.js`: formatean una fecha cualquiera, no "hoy", y ya son locales. `fechaCobertura` (`ahorro/logic.js`) usa `toISOString()` a propósito, sobre un `Date` construido en UTC a mediodía.
- **`fechaCreacion` se lee con `fechaLocalISO()`, nunca cortando diez caracteres** (HF.0e): el sello de `crud.guardar()` es un instante UTC y no se toca ni se migra (P3 del ADR 091). Fuera a propósito: la migración v34 de `core/storage.js`, que recorta `fechaCreacion` para fechar un abono agrupado de un respaldo anterior a v34; es escritura de una sola vez y `core/` no importa `infra/`. Un fixture de test con `T00:00:00.000Z` cambia de día según la zona: usar mediodía UTC o fijar `process.env.TZ`, como `tests/unit/fecha-creacion-local.test.js`.

---

## Ojo de privacidad, uno por sección (OJO.1, [ADR 166](../DECISIONS/166-un-ojo-por-seccion.md))

- **Estado actual**     : `infra/privacidad.js`: `montosOcultos(seccion)` y `alternarMontosOcultos(seccion)` sobre `config.ocultarPorSeccion` (clave: id de la sección en la URL). Sin valor propio, sigue a `ocultarSaldo`. Hojas y formularios abiertos desde cualquier lado siguen a la sección a la vista.
- **Riesgo**            : leer `ocultarSaldo` directo vuelve al ojo único; usar `montosOcultos('<id>')`.
- **Verificado contra** : OJO.1 (2026-11-18).

---

## Aviso de actualización del Service Worker + novedades (UPD.1, UPD.3)

- **Objetivo**          : que una versión nueva llegue sin desinstalar la app ni borrar la caché, y sin perder datos. UPD.1 sumó el aviso con botón (solo cuando la recarga automática no era segura) y el resumen de novedades. UPD.3 ([ADR 097](../DECISIONS/097-version-nueva-con-boton.md)) quita la recarga silenciosa: el aviso sale siempre, y Ajustes busca a pedido y repara.
- **Estado actual**     : **cerrada (2026-10-28, UPD.3)**. `sw-register.js` nunca recarga; avisa. "Acerca de" muestra el número instalado de `CACHE_NAME`.
- **Verificado contra** : commit de PERF.19 (2026-12-23).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Señal de versión nueva (marca en `<html>` + `CustomEvent`; sin controlador previo no avisa) | `modules/infra/sw-register.js` | listener `controllerchange` | ~47 |
| Aviso con Actualizar y Ahora no; vuelve a salir al regresar a la app | `modules/ui/sw-aviso.js` | `initSwAviso()`, `mostrarAvisoActualizacion()`, `versionNuevaLista()` | ~20, ~40 |
| Buscar a pedido, número instalado, reparar sin tocar `localStorage` | `modules/infra/actualizacion.js` | `buscarActualizacion()`, `versionInstalada()`, `repararArchivos()` | ~113, ~83, ~163 |
| Bloque "Actualizar app" (grupo La app) y número en "Acerca de" | `modules/dominio/config/view.js` | `_renderActualizar()`, `#config-version-instalada` | ~222 |
| Handlers y copy de cada resultado | `modules/dominio/config/index.js` | `_buscarActualizacion()`, `_repararApp()`, `_pintarVersion()` | ~568 |
| CSS del aviso y de la fila botón + estado | `styles/components/nudges.css`, `styles/components/config.css` | `.sw-aviso`, `.config-actualizar` | ~404, ~218 |
| Catálogo de novedades por versión (clave = número de `CACHE_NAME`) | `modules/core/constants.js` | `NOVEDADES_POR_VERSION` | ~901 |
| Marca persistida de hasta dónde ya vio el usuario | `modules/core/state.js` | `config.ultimaVersionVista` | ~412 |
| Modal de novedades | `modules/ui/novedades.js` | `mostrarNovedadesSiHay()` | ~18 |
| Wiring en el arranque | `modules/ui/bootstrap.js` | `initSwAviso()`, `mostrarNovedadesSiHay()` | ~116 |

**Dependencias y relaciones**: `sw-register.js` (clásico, sin imports) es el único puente entre el ciclo real del SW y la app. Cruza la frontera con dos señales sin romper ADN 8: el `CustomEvent` avisa en el momento y la marca `data-sw-actualizacion` queda puesta para quien llegue después (el aviso al arrancar, Ajustes al buscar). El resumen de novedades es independiente del aviso: corre en cada arranque. `NOVEDADES_POR_VERSION` está desacoplado de `CACHE_NAME` a propósito: no todo bump amerita una entrada.

**Riesgos**:

- **El SW solo corre en un host `*.localhost`**, no en `localhost`: ahí lo prueba `tests/e2e/publicado.test.js`, con `dist/` y dos versiones. Los botones de Ajustes se prueban con dobles.
- **Al activarse no se borra el caché anterior** (ADR 294 D3): `caches.match()` solo empieza por él. El SW busca con `_guardado()`.
- **`NOVEDADES_POR_VERSION` depende de disciplina manual** y su copy es decisión de producto.

**Cambios pendientes**: ninguno.

**Cambios realizados**:

- 2026-08-02 UPD.1: aviso con botón para el caso bloqueado, resumen de novedades una sola vez, `config.ultimaVersionVista` (schema v32).
- 2026-10-28 UPD.3: aviso siempre, sin recarga silenciosa; "Actualizar app" en Ajustes (buscar y reparar) y número de versión en "Acerca de" (ADR 097).
- 2026-11-16 UPD.4: `.js` y `.css` con `max-age=0` en `vercel.json`.
- 2026-12-19 PERF.17: el precache de `install` revalida (`cache: 'no-cache'`) en vez de bajar todo (`reload`): lo que no cambió vuelve como 304.
- 2026-12-23 PERF.18: `huellas.js`: lo que no cambió se copia del caché anterior, y el registro espera a `load`.
- 2026-12-23 PERF.19: `dist/` con un archivo de código y uno de estilos, con huella en el nombre; el caché anterior se queda una versión.

---

## Sistema de guía por navegación (GU.1, auditoría GU.1a cerrada 2026-08-03)

- **Objetivo**          : principio "aprender usando, no leyendo": el usuario descubre la app guiado en el momento de necesidad, no leyendo texto permanente. Ya se aplica en varios puntos (CTA de cuenta lleva a crearla, CAL.1 ofrece distribuir al llegar el ingreso, el fondo recomienda su aporte en la distribución) y se adopta como principio transversal.
- **Estado actual**     : **[ADR 016](../DECISIONS/016-banner-proposito-de-seccion.md) auditado y vigente sin desviaciones.** GU.1a se adelantó a su recomendación original ("después de las v2 grandes") por instrucción directa: alcance acotado a lo ya en producción, con el único hallazgo cruzado marcado para que su sección v2 lo resuelva al rediseñar (no antes).
- **Inventario verificado** (17 secciones de dominio + `index.html` + `shell.js`):
  - Las 11 secciones del ADR (`modules/ui/proposito.js`) tienen su banner, cero código muerto de EP.1-EP.6 (`propositoColapsado`, toggles, bloque de Ajustes: ningún rastro en `modules/`), y sus empty states quedaron recortados sin repetir el banner (verificado contra la tabla de EP.7 más abajo).
  - El único `section__subtitle` que queda en `index.html` (Mis cuentas, "Fuentes de ingreso") es título de sub-bloque, no descripción de propósito: encaja en la excepción que el propio ADR ya declara para "Mis ingresos fijos".
  - Las 6 secciones sin banner (Dashboard, Ajustes, Movimientos, Accesos, Import, Logros) siguen fuera con motivo propio: Dashboard/Ajustes ya excluidas por el ADR; Movimientos y Accesos son autoevidentes (listado/tiles); Import tiene su instrucción funcional fija, no de propósito; Logros ya aplica el principio "aprender usando" en su propio idioma (hint de "cómo conseguirlo" por logro) y no necesita el patrón del banner encima.
  - **Único hallazgo:** Ahorro apila dos preguntas gancho cuando el fondo está vacío (banner + hero, detalle en [`contexto/ahorro.md`](ahorro.md)). Cae dentro de **AH.5 D3** (rediseño del hero), no se toca acá por la regla anti-doble-trabajo.
- **Conclusión formal**: no hace falta re-cortar GU.1a en tarjetas por sección; el sistema transversal está sano y el ADR no se revisa de fondo, solo se confirma.

**Regla anti-doble-trabajo**: esta tarjeta define el principio y audita el sistema transversal (banners, hints); los rediseños internos de cada sección viven en sus propias iniciativas v2, que aplican el principio en vez de duplicarlo.

---

## Aceptación legal versionada (LEG.2)

- **Objetivo**          : aceptación expresa del paquete legal antes de usar la app (onboarding, usuario nuevo) y re-aceptación cuando la versión vigente cambie (usuario existente). No espera al checklist de contenido de [`legal/README.md`](../legal/README.md) (responsable, contacto, licencia, revisión de abogado): eso bloquea el paso a v1.0, no el mecanismo, que corre sobre `VERSION_LEGAL` vigente (`Borrador v0.1`).
- **Estado actual**     : cerrada (2026-08-04). Onboarding gana paso 2 (checkbox único + 3 enlaces al Centro Legal); gate standalone `#aceptacion-legal` para `S.onboarded === true` con `legalAceptado` ausente o de otra versión, bloqueante (Escape lo ignora vía `data-bloqueante`). Usuario existente con datos ya guardados queda **grandfathered** en la migración v33 (versión histórica `Borrador v0.1`, hardcoded a propósito): no se le exige aceptar retroactivamente el día del despliegue.
- **Verificado contra** : `53becc8` (2026-08-04).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Registro de aceptación en el estado | `modules/core/state.js` | `config.legalAceptado` | ~425 |
| Migración v32 a v33 (grandfather) | `modules/core/storage.js` | `SCHEMA_VERSION = 33` | ~21, ~485 |
| Bloque compartido + gate standalone | `modules/ui/aceptacion-legal.js` | `faltaAceptarLegal()`, `renderBloqueAceptacion()`, `registrarAceptacion()`, `initAceptacionLegal()` | |
| La casilla del primer uso (ADR 271 D2) | `modules/ui/onboarding.js` | `htmlPasoNombre()`, `_enviarNombre()` | |
| Escape ignora overlays bloqueantes | `modules/ui/actions.js` | `_handleKeydown()`, `data-bloqueante` | ~54 |
| Overlay del gate | `index.html` | `#aceptacion-legal` | |
| Wiring de arranque | `modules/ui/bootstrap.js` | `initAceptacionLegal()`, tras `initOnboarding()` | |

**Dependencias y relaciones**: reusa la acción global `abrir-legal` (registrada por `config/index.js`, LEG.1) para los 3 enlaces del checkbox, sin importar el dominio config desde `ui/`. `bootstrap.js` difiere `mostrarNovedadesSiHay()` mientras el gate esté pendiente, para no abrir dos modales encima (`trapFocus` no apila).

**Riesgos**:

- **El checklist de contenido sigue abierto** (`legal/README.md`): responsable, correo de contacto y licencia del código sin decidir; revisión de abogado colombiano pendiente (trabajo externo). El paquete sigue en v0.1 borrador; cuando suba a v1.0 (o cualquier cambio importante), el gate de re-aceptación se activa solo con el bump de `VERSION_LEGAL`.
- **La versión hardcoded `Borrador v0.1` en la migración v33 no debe seguir a `VERSION_LEGAL`** si ese texto cambia: es un hecho histórico de esa migración, mismo precedente que `REMAPEO_TIPO_DEUDA` (v18 a v19).
- **Evidencia solo local** (limitación honesta ya documentada en `legal/README.md`): sin servidor, `legalAceptado` vive únicamente en el dispositivo del usuario.

**Cambios pendientes**: ninguno de código. El paso a v1.0 depende del checklist de contenido, que es trabajo de Esteban/abogado, no de esta tarjeta.

**Cambios realizados**:

- **2026-08-04 (LEG.2)**: onboarding de 2 pasos, gate de re-aceptación, migración v33 grandfathered. Detalle en el CHANGELOG.


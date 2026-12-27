# Ficha de contexto: Perfil niño y Familia

> Revisado: 2026-11-15 (APR.5b).

> Los perfiles de niño en el mismo dispositivo, "¿Quién usa Finko?", lo que ve el niño y lo que administra el tutor desde Ajustes, Familia. Decisiones: [ADR 093](../DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md). Tarjetas: iniciativa APR, Fase 3, en [`board/transversal.md`](../board/transversal.md). Reglas de uso y plantilla en [`README.md`](README.md).
>
> **Qué NO buscar acá:** la ruta y la lección del adulto ([`aprende.md`](aprende.md)); el candado y el resto de Ajustes ([`configuracion.md`](configuracion.md)).

---

## Perfiles, "¿Quién usa Finko?" y la piel del niño

- **Objetivo**          : que un tutor y niños de 7 a 12 años compartan el teléfono sin que el niño vea las finanzas del adulto (D1).
- **Estado actual**     : en evolución (Fase 3 de APR). Cerradas **APR.3b** (sistema visual), **APR.3a** (perfiles, selector, alta paso 1, PIN de niño a adulto, candado obligatorio, P1), **APR.3c** (barra, ruta en orden como camino, lección con Frai, celebración, unidad 1) **APR.3d** (Guardé, Gasté, Compartí, mover, una meta con semanas y fecha) y **APR.3e** (alta en dos pasos con mesada, "Entregada" como un solo hecho, premio por ahorrar, progreso del niño). **APR.3f**: las ocho unidades escritas y la ubicación desde los 10 años; falta su revisión pedagógica. **APR.4b**: riel desde 768 px, Inicio en dos columnas desde 1024 px y "Cambiar de perfil" al pie de la barra lateral del adulto. **APR.5a**: Tino, un guatín, reemplaza a Frai ([ADR 095](../DECISIONS/095-tino-en-el-sprite.md)). **MV2.29** (el tablero de niños, [ADR 124](../DECISIONS/124-el-nino-en-el-telefono.md)): aplicado completo en cinco tandas; el HTML del tablero se borró y manda el ADR.
- **Verificado contra** : APR.5b (2026-11-15): la ronda 2 de Tino por unidad (`poseTinoDeUnidad()`) y los dos hitos. Antes: ADR 131, frascos sin líquido (2026-11-05, sobre `b1a7ef6`). Antes: MV2.29 tanda 5 (`efb8e85`, ADR 124). Antes: APR.6b (`f09b213`, 2026-10-29).

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Modelo del niño, validación del alta y quién usa Finko ahora (sesión, no se guarda) | `modules/infra/perfiles.js` | `normalizarPerfil()`, `validarNino()`, `crearNino()`, `ninos()`, `hayNinos()`, `perfilActivo()`, `entrarComo()` |
| Estado y migración | `modules/core/state.js` / `storage.js` | `perfiles` (schema v48) |
| "¿Quién usa Finko?" (con la piel del niño, `.kid-piel`, ADR 124 D9), PIN del adulto y cambio de piel con fundido | `modules/ui/quien-usa.js` / `index.html` | `initPerfiles()`, `abrirQuienUsa()`, `htmlQuienUsa()`, `_aplicarPiel()`, `data-action="perfil-cambiar"`, `#quien-usa.kid-piel` |
| "Cambiar de perfil" al pie de la barra lateral del adulto, solo con niños | `modules/ui/quien-usa.js` / `index.html` | `_pintarAccesoPerfil()`, `#sidebar-perfil` |
| Fundido compartido con el cambio de tema (CFG.7) | `modules/ui/shell.js` | `conFundido()` |
| "Olvidé mi PIN" con y sin niños (P1) | `modules/ui/bloqueo-acceso.js` | `olvideMiPin()`, `PALABRA_BORRAR`, `intentarPin()` |
| Confirmación con palabra escrita | `modules/ui/confirm.js` | opción `palabra` |
| El niño empieza solo: su nombre con la casilla de quien lo cuida, y su edad y dibujo (APR.6a, ADR 100; ADR 271 D6; con su piel a toda la pantalla, ADR 124 D9) | `modules/ui/onboarding.js`, `modules/ui/onboarding-nino.js`, `modules/ui/aceptacion-legal.js` | `htmlPasoNombre({ nino })`, `htmlNino()`, `empezarCaminoNino()`, `manejarFormNino()`, `perfilNinoSolo()`, `registrarAvisoNino()` |
| "Este teléfono es de un adulto": confirmación, nombre y PIN, documentos (APR.6b, ADR 100 D5) | `modules/ui/telefono-adulto.js`, `modules/dominio/nino/view.js` | `ofrecerTelefonoAdulto()`, `validarDatosAdulto()`, acción `telefono-adulto`, `.knino-adulto`, `.kid-vinculado` |
| Bloque Familia (filas que abren el progreso, ADR 124 D10), alta en dos pasos, mesada, premio y progreso | `modules/dominio/config/familia.js`, `familia-view.js`, `index.html` (`#modal-familia-teja`, `#modal-familia-sub`) | `initFamilia()`, `abrirAlta()`, `_pintar(titulo, html, foco, { sub, teja })`, `_entregada()`, `_pagarPremio()`, `htmlFamilia()`, `htmlMesada()`, `htmlDiaMesada()`, `htmlSumaReparto()`, `htmlPremio()`, `htmlProgresoNino()`, `avatarFamilia()`, `data-action="familia-*"` |
| Calendario de la mesada y premio (sin DOM, lo leen tutor y niño) | `modules/infra/mesada.js` | `repartoPorDefecto()`, `validarMesada()`, `mesadaPendiente()`, `proximaMesada()`, `guardadoTodoElMes()`, `premioPendiente()`, `proximoPremio()` |
| El gasto Familia del tutor | `modules/dominio/gastos/index.js` | `_registrarGastoExterno()`, evento `gasto:registrar` |
| Candado obligatorio con niños | `modules/dominio/config/view.js` / `index.js` | `_renderBloqueo()`, `_quitarCandado()` |
| La app del niño: cuatro pantallas y su barra (riel desde 768 px, con su dibujo y "Cambiar") | `modules/dominio/nino/index.js` / `view.js` | `initNino()`, `_irA(vista, borrador)`, `htmlBarraNino(vista, perfil)`, `htmlInicioNino()`, `htmlRutaNino()`, `htmlAlcanciaNino()`, `htmlYoNino()`, `data-action="nino-vista"`, evento `nino:vista` |
| "Lo último que anotaste" (sin DOM): una fila por hecho, la mesada y mover agrupados | `modules/dominio/nino/logic.js` | `ultimasAnotaciones(perfil, n)` |
| La ruta en orden (sin DOM) y su línea en Aprender (la unidad actual abierta, ADR 124 D6) | `modules/dominio/nino/logic.js` / `view.js` | `estadoRutaNino()`, `siguienteLeccionNino()`, `unidadesHechasNino()`, `sinEmpezarNino()` (Tino se presenta), `_unidadActual()` |
| Catálogo de la ruta del niño | `modules/infra/ruta-aprende.js` | `UNIDADES_NINO` |
| Saldos de los frascos, avance y cambios del niño | `modules/infra/perfiles.js` | `saldosFrascos()`, `guardarAprendeNino()`, `actualizarNino()`, `FRASCOS` |
| Alcancía y meta (sin DOM): validar y crear movimientos, plan de la meta, llenado de cada frasco | `modules/dominio/nino/logic.js` | `validarMovimiento()`, `crearMovimientos()`, `metaActiva()`, `planMeta()`, `validarMeta()`, `llenadoFrasco()`, `frascoConHuecos()`, `puedeMover()` |
| Hoja para anotar y pantalla de la meta ("Cambiar el plan" reusa la pantalla con `borrador.id`; tres cantidades por semana, ADR 124 D8) | `modules/dominio/nino/view.js` / `index.js` | `htmlMovimientoNino()`, `textoBotonMovimiento()`, `BILLETES`, `htmlMetaNino()`, `SEMANALES`, `htmlTarjetaMeta(perfil, hoy, { acciones })`, `_reflejarMonto()`, `data-action="nino-mov"`, `nino-monto`, `nino-meta-*` (`nino-meta-cambiar`, `nino-meta-semana` con `data-valor`), `#modal-nino` |
| La lección del niño: mismo motor, su avance y su cierre | `modules/dominio/aprende/index.js` / `view.js` | `_progreso()`, `_guardarProgreso()`, `ctx.nino`, `_cierreNino()`, `data-action="leccion-salir-a"` |
| Contenido del niño (solo datos) y su ubicación desde los 10 | `modules/dominio/aprende/lecciones/nino/kN.js`, `nino/ubicacion.js` | `'k1-l1'`, `ofreceUbicacionNino()`, `EDAD_UBICACION_NINO` |
| Dibujos, Tino, frasco y destellos | `modules/infra/ilustraciones.js` | `DIBUJOS`, `htmlDibujo()`, `POSES_TINO`, `htmlTino()`, `htmlFrasco()`, `granosFrasco()`, `GRANOS_FRASCO`, `htmlDestellos()` |
| Markup | `index.html` | `#quien-usa`, `#modal-familia`, `#nino-app`, `#nino-main`, `#nino-nav` |

**Recursos**: Tino, con las imágenes de `assets/tino/` ([ADR 325](../DECISIONS/325-tino-con-luz-volumen-y-pelaje.md)), `il-balon` a `il-patineta`, `il-frasco`, `il-frasco-borde`, `il-cafe` (el grano que llena los frascos, tokens `--fk-cafe-*`), `il-cafe-hueco` (el hueco punteado de un grano usado, `--fk-cafe-hueco` por tema, ADR 131; `assets/svg/ilustraciones/`, ver su README 2.2); `il-insignia` deja apagar su estrella con `--fk-insignia-estrella` (Yo la cambia por el ícono de la unidad); `i-lock` e `i-clock` (`assets/svg/iconos/simbolos/`). CSS: `styles/components/nino.css` (base visual y sección "PERFILES"); tokens del niño en `tokens.css` y `themes.css` (`body.kid`, `body.light-theme.kid`); fondo opaco del selector en `modals.css`.

**Dependencias y relaciones**: `entrarComo()` emite `perfil:cambio` (`{ id }`), que escuchan `ui/quien-usa.js` (piel) y `dominio/nino` (pinta). Entrar al adulto emite `bloqueo:abierto` (bootstrap.js encadena gate legal, novedades y débitos). "Agregar un niño" desde el selector emite `familia:agregar`, que abre el alta en config. Con niños, `bootstrap.js` llama `initPerfiles()` en vez de `initBloqueoAcceso()`. `modales.js` usa `#nino-app` como fondo inerte en el perfil niño.

**Riesgos**:

- **El perfil activo vive solo en memoria.** Guardarlo en `fk_v1` dejaría a un niño dentro del adulto al recargar; con niños, Finko siempre abre en el selector (D1).
- **El candado no cifra.** Quien abra `fk_v1` lee todos los perfiles; el selector y Ajustes lo dicen.
- **La piel se decide al aplicarse**, no al pedirse: con View Transitions el cambio corre un cuadro después y dos cambios seguidos pueden llegar en desorden.
- **El aviso de logro del adulto** se oculta mientras el candado o el selector están abiertos y en el perfil niño (`modals.css`, `nino.css`): es un dato del adulto.
- **La alcancía solo anota** (D3): cada acción es un movimiento del perfil; el saldo de un frasco es la suma de los suyos y nunca baja de cero. "Lo compré" es una salida de Ahorrar con `tipo: 'meta'`.
- **La pantalla de la meta no se repinta** con `state:change` mientras está abierta: borraría lo que el niño escribe.
- **Los huecos miden contra la mesada vigente** (ADR 131): si el tutor la cambia, lo que se ve usado en Gastar y Compartir cambia con ella, aunque el dinero haya entrado con la mesada anterior. Un saldo mayor que su parte de la mesada se ve lleno, sin huecos.
- **"Entregada" nace una vez**: `mesadaPendiente()` solo devuelve la última fecha que tocaba si no está en `entregas`. Si el tutor borra el gasto Familia, los frascos del niño no se tocan (cada lado se corrige en su lugar).
- **El gasto Familia no pregunta por sobregiro**: el dinero ya se entregó. Necesita una cuenta elegida en la mesada; sin ella, el premio se suma al niño sin gasto.
- **Quitar el candado con niños** no se ofrece y el handler lo rechaza: primero hay que eliminar sus perfiles.
- **Tino pesa unos 12 KB por pose** en el sprite de `index.html`, también para el adulto (095 D1). Un test pone el tope en 16 KB; la ronda 2 entra por el conversor que vive junto a los dibujos fuente (095 D4), no en el repo.
- **"Cambiar" vive en dos lugares**: en el teléfono va en Inicio y en Yo; desde 768 px, en el riel. La alcancía de Inicio ya va una sola vez (ADR 124 D2).
- **La Alcancía "vacía"** (Tino explica los frascos) sale solo si el niño nunca anotó nada; si gastó todo, es la de siempre con los frascos en $0.

**El niño empieza solo (APR.6a, [ADR 100](../DECISIONS/100-el-nino-empieza-solo.md))**: "Es para un niño", en la primera pantalla, pregunta su nombre, y quien lo cuida acepta por él (ADR 271 D6). El camino del niño crea su perfil (`teNombra: 'Tu familia'`), marca el teléfono como suyo (`dispositivoNino`) y guarda el aviso legal con `via: 'nino'`, que no es un contrato aceptado: la aceptación de verdad la da un adulto cuando aparece (APR.6b o el código). No emite `onboarding:completado` (logros e instalar son del adulto). Sin tutor no hay mesada ni premio. La salida es "Este teléfono es de un adulto" (APR.6b, D5): nada se guarda hasta aceptar los documentos, y no se ofrece si el teléfono está unido a la nube (`.kid-vinculado`, que pone `ui/telefono-adulto.js` al arrancar).

**Su propio teléfono (NUBE.3)**: con `S.config.dispositivoNino`, Finko entra directo a ese perfil, sin adulto ni "Cambiar de perfil" (`ui/quien-usa.js`, `.kid-propio`). Cómo se vincula y qué sincroniza: [`nube.md`](nube.md).

**Cambios pendientes**: el selector usa el campo de PIN de siempre, no el teclado numérico del diseño.

**Cambios realizados**:

- 2026-11-15 (APR.5b, nota del ADR 095): cuatro poses nuevas en el sprite. Tino explica cada unidad con la suya (k2 pensando, k6 compartir, k7 reserva, k8 sembrar; las demás, explica), piensa con las tres preguntas de ubicación y siembra en el premio por ahorrar. Los hitos: la meta lograda y la ruta terminada celebran en grande con destellos.
- 2026-11-05 (ADR 131): frascos sin líquido: vidrio sin tinte, el color en la tapa, y Gastar y Compartir con el hueco de cada grano usado contra la mesada.
- 2026-11-05 (ADR 128): los frascos se llenan con los granos de café de Tino sobre el tinte de su color.
- 2026-11-05 (MV2.29 tanda 5, ADR 124): Familia en Ajustes como filas que abren el progreso, "Se la entregué" en la fila, y las hojas del tutor (progreso, mesada con días en botones y la suma que se rehace, premio y agregar) con teja, línea y pie fijo.
- 2026-11-05 (MV2.29 tanda 4, ADR 124): la piel del niño fuera de su app (`.kid-piel`): "¿Quién usa Finko?" con Tino y los niños primero, y la primera vez a toda la pantalla con Tino en cada paso.
- 2026-11-05 (MV2.29 tanda 3, ADR 124): la hoja para anotar con el monto en grande, billetes y el botón que dice cuánto; la meta como pantalla de paso, sin barra, con tres cantidades por semana y Tino que responde.
- 2026-11-05 (MV2.29 tanda 2, ADR 124): Aprender como una línea con la unidad actual abierta, "Seguir donde ibas"; la lección con la pista al pie, "¡Casi!" en tarjeta que flota y la unidad terminada con la insignia de su unidad.
- 2026-11-05 (MV2.29 tanda 1, ADR 124): barra con píldora en el ícono, Inicio con la lección y la alcancía en tejas, la meta alcanzada se celebra, Alcancía con "Lo último que anotaste" y "Cambiar el plan", Yo con datos e insignias por unidad.
- 2026-10-29 (APR.6b, ADR 100 D5): "Este teléfono es de un adulto" desde "Yo": el adulto se crea con nombre, PIN y documentos, y el niño queda como su perfil.
- 2026-10-29 (APR.6a, ADR 100): el niño empieza solo, en tres pantallas, desde "¿Quién va a usar Finko?"; el teléfono queda como suyo. El atajo del avatar de Inicio a Familia lo trajo MV2.15c (ADR 099 D6).
- 2026-10-29 (MV2.1, ADR 098 D13): el camino de Aprender ya no desborda (alejaba la página a 390); frascos del inicio en filas bajo 400 px; zona segura arriba; la barra del sistema toma el fondo de la piel.
- 2026-10-27 (APR.5a): Tino reemplaza a Frai en el sprite y en las siete pantallas, celebra en grande la unidad terminada y se presenta en Inicio.
- 2026-10-25 (ADR 094): Frai pasa a Tino, un guatín; k1-l3, k4-l1 y k7-l1 cuentan la metáfora de la semilla.
- 2026-10-25 (APR.4b): riel del niño en tableta y escritorio, Inicio en dos columnas, "Cambiar de perfil" en la barra lateral del adulto.
- 2026-10-25 (APR.3f): unidades 2 a 8 y ubicación desde los 10 años; lo sabido cuenta en la ruta en orden.
- 2026-10-25 (APR.3e): alta con mesada, "Entregada" con gasto Familia, premio por ahorrar, progreso del niño.
- 2026-10-25 (APR.3d): alcancía con Guardé, Gasté, Compartí y mover; una meta con semanas y fecha.
- 2026-10-25 (APR.3c): app del niño con barra, ruta en orden, lección con Frai, celebración y unidad 1.
- 2026-10-25 (APR.3a): perfiles (v48), "¿Quién usa Finko?", alta paso 1 con PIN obligatorio, Familia en Ajustes, P1.
- 2026-10-25 (APR.3b): `.kid` y sus tokens con AA medido, Frai, catálogo de dibujos y frasco en el sprite.

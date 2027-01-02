# Ficha de contexto: Sistema visual

> Revisado: 2026-11-16 (GAS.4a).

> Identidad visual transversal: color por sección, tejas de marca y biblioteca gráfica, y navegación. Partida de `transversal.md` el 2026-07-24. Reglas de uso y plantilla en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el lenguaje de los formularios y el selector de ícono (en [`captura.md`](captura.md)); los tokens con sus valores exactos (en `styles/tokens.css`, fuente de verdad).

---

## Tejas de marca y biblioteca gráfica (logos de bancos y marcas)

- **Objetivo**          : mostrar el logotipo oficial de cada banco/billetera/marca en una teja de color, con fallback de iniciales, en Mis cuentas, Gastos, Deudas, fijos y suscripciones. `assets/svg/` es la fuente de verdad de diseño (ADR 026); el sprite de `index.html` es artefacto generado.
- **Estado actual**     : BR.3 completa (2026-07-05). Hoy `BANCOS_CO` tiene **14 entradas**: 12 bancos/billeteras con glifo a color (un `.svg` con `data-fullcolor="true"` por entidad en `assets/svg/logos/bancos/`), Efectivo con el ícono estructural `i-saldo` y solo **"Otro"** (no es una entidad real) con fallback de iniciales, la única sin campo `simbolo`. El sello viejo decía 11: el catálogo creció desde entonces. BR.5 (normalización automática de exports crudos) y BR.4 (ADR 027, excepción de logo a color) cerradas. Iniciativa Biblioteca de recursos gráficos completa. En `MARCAS`, las filas sin `simbolo` van con iniciales hasta tener su archivo (MK.6, 2026-12-22, trajo trece). **Desde BR.7 todo logo llena su teja**: la retícula de 24 es la teja, el fondo va de borde a borde y el logo, centrado, ocupa la superficie de un cuadrado de 16x16 sin pasar de 20 de lado (los macizos, un poco menos; README de assets/svg, sección 6); `tejaMarca()` pinta los `b-*` al 100 % (`.bank-avatar__glifo--logo`) y los `i-*` siguen al 62 %. Así medido, todo logo cabe también en un cuadro redondo. **Desde ASP.4 los archivos de los bancos no traen fondo** ([ADR 304](../DECISIONS/304-la-portada-de-inicio-verde-noche.md) D5): lo pone la teja con `fondoDeMarca()`, y un fondo casi blanco o casi negro lleva un borde fino.
- **Verificado contra** : ASP.8 (2026-12-25), los 53 logos y `tejaMarca()`. Antes BR.7 (2026-11-16): los 40 archivos de `logos/` y `tejaMarca()`. Antes BR.6c (2026-11-15). Antes `7e11afe` (2026-08-14, DOC.3).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Catálogo de bancos CO (id, color, texto, simbolo, aliases) | `modules/core/constants.js` | `BANCOS_CO` | ~285 |
| Catálogo de marcas globales | `modules/core/constants.js` | `MARCAS`, justo después de `BANCOS_CO` | ~330 |
| Render de la teja (glifo o iniciales sobre color) | `modules/infra/marcas.js` | `tejaMarca()` | ~90 |
| Detección de marca en texto libre | `modules/infra/marcas.js` | `resolverMarca()`, `normalizarAlias()` | ~66, ~34 |
| Avatar de banco (delega en tejaMarca; guard de forma del id de sprite) | `modules/infra/bancos.js` | `bancoAvatar()` | ~42 |
| Sprite generado (símbolos `b-*`) | `index.html` | marcadores `INICIO/FIN bloque generado por scripts/sync-sprite.py` | |
| Pipeline biblioteca → sprite | `scripts/sync-sprite.py` | `normalizar_export_illustrator()` (paso 0, BR.5), `validar_y_convertir()`, `_validar_fullcolor()`, `orden_final()` | |
| Archivos de diseño | `assets/svg/logos/**` | 1 archivo = 1 símbolo (`<slug>.svg` → `b-<slug>`) | |
| Estándar técnico y flujo de trabajo | `assets/svg/README.md` | secciones 6, 6b (logos a color), 7 (export), 9 (flujo en pareja) | |
| CSS de la teja | `styles/components/nudges.css` | `.bank-avatar`, `.bank-avatar__glifo` | ~453, ~474 |
| CSS base de iconos (fuente de la herencia de stroke) | `styles/components/forms.css` | `.icon` | ~15 |

**Recursos**: símbolos `b-*` del sprite; `i-saldo` (Efectivo usa un icono estructural como glifo); tokens `--fk-teja-*` (tamaños de teja); campos `color`/`texto` del catálogo pintan la teja vía estilo inline.

**Dependencias y relaciones**: `tejaMarca()` es el único render de teja (bancoAvatar delega); consumidores en tesorería (cuentas), gastos, compromisos (deudas/fijos), agenda. `sprite-sync.test.js` vigila biblioteca ↔ sprite ↔ catálogos; `TX.4` vigila categorías. El sync corre manual: tocar un `.svg` sin correr `python scripts/sync-sprite.py` no cambia la app.

**Riesgos**:

- **Herencia CSS a través de `<use>` (la trampa grande):** `.icon` pone `fill:none; stroke:currentColor; stroke-width:2.35` en el `<svg>` anfitrión y eso SE HEREDA hacia adentro del `<use>`. Todo elemento pintable de un logo a color debe declarar `fill` y `stroke` explícitos o recibe un contorno fantasma del color `texto` de la teja (pasó con Banco de Bogotá y Nequi, 2026-07-05; fix en `0f143f9`). Validador y guardarraíl lo exigen desde entonces.
- Logos a color (`data-fullcolor="true"`): el cuerpo se conserva byte a byte; su teja se pinta del color del propio fondo del logo; `texto` no pinta el glifo (solo el fallback de iniciales). El atributo vive **solo en el archivo fuente** de `assets/svg/logos/`: el sync lo consume para decidir cómo validar y el sprite generado de `index.html` no lo lleva, así que buscarlo ahí da cero y no significa que no haya logos a color.
- IDs internos de gradiente deben ser únicos en todo el sprite (prefijo del slug, ej. `bbog-g0`); el sync lo verifica.
- `BANCOS_CO[].id` se guarda en `localStorage` (datos del usuario): **nunca renombrar ids**. Renombrar un archivo `.svg` publicado rompe el campo `simbolo` (breaking change; ver `ID_ANTERIOR` en el sync para preservar posición).
- El sync aborta sin escribir (`ErrorProduccion`) si un símbolo publicado perdería su archivo fuente; un archivo a medio pulir se excluye sin bloquear (`ErrorRecurso`).
- El sync (BR.5) reescribe archivos de `assets/svg/` en el disco cuando normaliza un export crudo (declaración XML, `id="Capa_1"`, comentario, `xlink:href`, `<g>` bare, IDs de degradado genéricos): correrlo puede dejar cambios sin commitear en la biblioteca, revisar `git status` después.
- Una `<image>` incrustada NUNCA se borra en silencio (ni en la normalización ni en la validación): se rechaza con error explicando la causa probable (capa de calco de Illustrator).
- No editar a mano el bloque generado de `index.html`.
- Todo cambio de assets en producción bumpea `CACHE_NAME` en `service-worker.js`.

**Cambios pendientes**: ninguno activo (iniciativa Biblioteca de recursos gráficos completa).

**Cambios realizados**:

- 2026-12-27 (**ICO.7**, [ADR 323](../DECISIONS/323-los-logos-vivos-y-el-metal-en-fijos.md)): `tonosDeMarca()` deja cada logo en su color y sube los muy oscuros. Una marca nueva no necesita nada; `tonos.test.js` avisa si lo de encima no se lee.
- 2026-12-25 (**ASP.8**, [ADR 311](../DECISIONS/311-los-logos-parejos-y-con-brillo.md)): en el teléfono, cada logo con su medida (`_ESCALA`), su cuadro con luz en cuatro tonos (`infra/tonos.js` los saca de su color; el aspecto, en `aspecto.css`) y lo blanco, plateado. Ningún archivo trae fondo. SW v1089.
- 2026-12-25 (**ASP.4**, ADR 304 D5): los logos van sobre el degradado de su marca y su cuadro toma la forma de su lugar en la lista. SW v1083.
- 2026-12-22 (**MK.6**): EPM, ETB, DirecTV, Starlink y nueve empresas más con su logo; HBO Max, el completo. SW v1052.
- 2026-11-16 (**BR.7b**): los archivos pesan lo mismo (superficie de 16x16, tope de 20, corrección por tinta). SW v733.
- 2026-11-16 (**BR.7**): todo logo llena su teja (fondo de borde a borde, logo a 20 de 24); ChatGPT y Apple TV+ pasan a fondo negro con el logo en blanco. SW v732.
- 2026-11-15 (**BR.6** a **BR.6c**): doce logos a color de Esteban reemplazan plantillas o siluetas (conversión de lienzo grande a 24x24 fuera del sync, README de assets/svg sección 8); el `color` de la teja es el fondo del archivo. SW v726 a v729.
- 2026-11-13 (**REV.1**, [ADR 137](../DECISIONS/137-revision-del-13-de-noviembre-tanda-1.md) D4): sin el resaltado del navegador al tocar (`reset.css`), `:active` con opacidad para los botones que no son `.btn` (`buttons.css`) y el anillo de foco que ya no cambia el radio del control (`a11y.css`).
- 2026-08-14 (DOC.3, sin código): sello re-verificado; `MARCAS` va después de `BANCOS_CO` y las entidades con glifo eran 12 sobre 14.
- 2026-07-05: 8 hitos resumidos el 2026-11-15 para que la ficha quepa en su techo (BR.4, BR.3, BR.5, BR.2, BR.1). Detalle en [2026-07](../changelog/2026-07.md).

**Observaciones**: regla de fidelidad absoluta (2026-07-05, orden directa de Esteban): todo SVG que él entrega es la versión oficial; cero contornos, sombras o efectos en el archivo (la luz la pone la app); si un logo necesita contraste se ajusta el contenedor, nunca el logo; recrear solo por motivos técnicos y visualmente idéntico. Formato de entrega: SVG siempre (fuente de verdad); PNG 512×512 de referencia opcional para logos a color (vara de comparación en la revisión en pareja). ADRs relacionados: 023 (iconografía), 025 (logos y tejas), 026 (biblioteca).

---

---

## Ubicarse en el teléfono: Más, la lupa y el color de cada parte

- **Objetivo**          : que cualquiera encuentre cada parte tocando o escribiendo ([ADR 272](../DECISIONS/272-un-color-para-cada-parte.md) y [273](../DECISIONS/273-ubicarse-mas-y-buscar.md)).
- **Estado actual**     : Más es la sección `#mas`, solo bajo 1024px, con el dibujo propio de cada parte ([ADR 320](../DECISIONS/320-los-dibujos-propios-en-mas.md)). Las secciones por dentro conservan sus colores de dominio hasta su rediseño.
- **Verificado contra** : SW v1043 (2026-12-22).

| Pieza | Archivo | Ancla |
|---|---|---|
| Nombre, para qué, ícono y palabras de cada parte | `modules/infra/partes.js` | `PARTES`, `parte()` |
| Las líneas por nivel y las figuras | `modules/ui/menu-mas.js` | `lineasMas()` (pura), `htmlMas()`, `_FIGURA` |
| Entender lo que se escribe | `modules/infra/buscar.js` | `partesDe()`, `pagosDe()`, `movimientosDe()`, `valorDicho()` |
| El diálogo de buscar | `modules/ui/buscar.js`, `index.html` | `#modal-buscar`, acción `buscar-abrir` |
| Guardar una copia y recuperarla ([ADR 274](../DECISIONS/274-guardar-una-copia-y-recuperarla.md)) | `modules/ui/copia.js`, `modules/dominio/config/index.js` | `#modal-copia`, `#modal-recuperar`, `guardarCopia()`, `recuperarCopia()` |
| Colores | `styles/tokens.css`, `styles/themes.css`, `styles/ubicarse.css` | `--fk-parte-<id>`, `-fuerte`; `[data-parte]` |
| El encabezado común | `styles/ubicarse.css`, `index.html` | `.section__lupa`, `.section__tema` |

**Riesgos**: una sección nueva del teléfono se suma a `PARTES`, a los tokens de los dos temas y a la regla `[data-parte]` (lo vigila `tokens-partes.test.js`). El "+" del encabezado se oculta con CSS pero sigue en el DOM: el botón central lo pulsa. Buscar tiene que enfocar el campo dentro del mismo toque o en iPhone no abre el teclado. El ojo de Más, mientras no se toque, sigue al de cada sección (`_PADRE`).

---

## Navegación v2: barra inferior y capa global (NAV2.1, ADR 040, DIS.6)

- **Objetivo**          : la barra inferior, el botón central y la capa global del teléfono. La hoja agrupada de Más del ADR 040 pasó a ser la pantalla de arriba (ADR 273).
- **Estado actual**     : **iniciativa COMPLETA el 2026-07-14** (las 3 rebanadas el mismo día). NAV2.1a: hoja agrupada + tejas + tile activo + toggle de tema. NAV2.1b: marca "F" con degradado de acento reemplaza el 💚 del sidebar y el grupo de uso diario pierde el rótulo visible "Diario" (conserva `aria-label="Uso diario"`). NAV2.1c: el botón central "Registrar" pasa de círculo 46px a pastilla 50x38 con el degradado de acento, y el indicador activo del bottom nav pasa de 44% a 22px fijos. Badges de notificación diferidos (ADR 040 D6, decisión de producto pendiente de Esteban). **DIS.6 (2026-07-26)** cierra la auditoría de diseño de la capa global: el botón "Más" **nombra** la sección donde estás, Movimientos gana entrada propia, el wizard de bienvenida deja de ser la única pantalla sin CSS y su hero pasa del 💚 a la marca "F", la marca entra a Inicio y suben a 44px el cierre de la hoja y las pestañas del hub. **La ficha 01 de la auditoría móvil (2026-08-15, [ADR 069](../DECISIONS/069-bloque-gastos-en-la-barra-movil.md)) revierte ese C3**: el botón vuelve a llamarse siempre "Más" y quien dice el lugar es el encabezado de sección (R33). En la misma ficha la hoja pasa a dos grupos ("Consultar": Calendario, Movimientos, Análisis; "Tu dinero": Mis cuentas, Me deben) y "Gastos" pasa de sección a bloque con tres lentes.
- **Verificado contra** : commit de la ficha 01 de la auditoría móvil (2026-08-15).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Presentación de hoja inferior (reutilizable) | `styles/modals.css` | `.modal-overlay--sheet`, `.modal--sheet` | ~207 |
| Marcado del tile activo, y despliegue del sub-nivel de Ahorro en escritorio (INT.1b/AH.7a; desde DSK.10b también por ancho) | `modules/ui/shell.js` | `markActiveNav()` (selector `.nav-item`), `GRUPO_AHORRO`, `_syncSubnavAhorro()` | ~85 |
| Sincronización de TODOS los toggles de tema | `modules/ui/shell.js` | `_syncThemeButton()` (`querySelectorAll`, swap `#i-moon`/`#i-sun`) | ~58 |
| Resaltado del botón "Más" por sección | `modules/ui/shell.js` | `MAS_SECTIONS` (6 secciones; AH.7a sacó el grupo Ahorro y sumó Agenda, la ficha 01 sacó Deudas y Límites) | ~13 |
| Franja de lentes del bloque Gastos (ficha 01) | `modules/ui/bloque-gastos.js` + `index.html` | `LENTES_BLOQUE_GASTOS`, `initBloqueGastos()`, slots `#tabs-gast`/`#tabs-compromisos`/`#tabs-presupuesto` | ~28 |
| Barra de lentes, una receta para Gastos y Ahorro ([ADR 104](../DECISIONS/104-una-sola-barra-para-ir-de-lado.md), solo bajo 1024px) | `styles/responsive.css` (bloque MV2) | `.bloque-tabs`, `.bloque-tabs__tab`, `.bloque-tabs__badge--punto` | |
| Resaltado de la entrada de Gastos en las tres lentes (ficha 01) | `modules/ui/shell.js` + `styles/responsive.css` | `GRUPO_GASTOS`, `.nav-item--bloque-activo` | ~29, ~217 |
| Barra del bloque Ahorro (ficha 04, ADR 104) | `modules/ui/bloque-ahorro.js` | `MODALIDADES_BLOQUE_AHORRO`, `htmlBarraBloqueAhorro()`, `.bloque-tabs--ahorro` | |
| Isotipo del sidebar ([ADR 103](../DECISIONS/103-el-isotipo-de-finko.md); antes la "F" de NAV2.1b) | `styles/layout.css` + `index.html` | `.sidebar__logo-mark`, `.marca-isotipo`, `#id-isotipo` | ~41 |
| La familia de íconos ([ADR 396](../DECISIONS/396-una-sola-familia-de-iconos.md)): categorías, Más y el buscador | `assets/svg/iconos/propios/` (la figura), `scripts/metal-iconos.js` (el color; escribe los degradados de `index.html` y `styles/iconos.css`), `styles/aspecto.css` (al principio) | `.icono-propio`, `iconoCategoria()`, `--metal`, `--metal-noche`, `--canto-*` | |
| La barra y el + ([ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md), íconos llenos en el [318](../DECISIONS/318-la-barra-con-los-iconos-llenos.md)) | `styles/aspecto.css`, sección 4 | `.sidebar`, `.nav-item__fab` | |
| Estilos del primer uso (ADR 271 y 411) | `styles/primer-uso.css`, `styles/tarjetas-de-lugares.css` | `.primer-uso`, `.pu*`, `.tl-*` | |
| Isotipo del wizard (DIS.6/C2; ADR 103) | `modules/ui/onboarding.js`, `infra/icons.js` | `htmlPasoNombre()`, `.pu__marca`, `isotipo()` | ~80 |
| Isotipo en el perfil de Inicio (DIS.6/C4; ADR 103) | `styles/components/domain.css` + `index.html` | `.perfil-inicio__marca` | ~870 |
| Zonas táctiles de 44px de la capa (DIS.6/C5) | `styles/modals.css` | `.modal__close.mas-sheet__close` | ~242 (la mitad de `.hub-tabs__tab` se fue con DIS.18) |

**Dependencias y relaciones**: `.menu-mas__*` es el lanzador vertical de la hoja "Registrar" (NAV.A2), no de Más. `.modal-overlay--sheet`/`.modal--sheet` son la hoja común.

**Riesgos**:

- **El bloque "MODAL EN MÓVIL: BOTTOM SHEET" de `modals.css` (≤480px) ya convertía TODOS los modales en hoja**: a ese ancho sus reglas (max-width 100%, translateY(100%) de entrada) pisan por orden a las de `.modal--sheet` en empate de especificidad, lo cual es deseado (full width y slide completo en teléfonos). Las reglas propias de `.modal--sheet` gobiernan de 481px hacia arriba. Si se ajusta una, revisar la otra.
- `_syncThemeButton` sincroniza por `querySelectorAll`: cualquier toggle futuro debe ser checkbox o botón con `<use>` interno para que el swap de glifo funcione.
- **Al sumar una sección al menú "Más" hay que tocar un solo sitio**: `MAS_SECTIONS` (resaltado). Desde la ficha 01 ([ADR 069](../DECISIONS/069-bloque-gastos-en-la-barra-movil.md) D5) el botón ya no cambia de nombre ni de ícono, así que `SECCION_NAV` y `_rotularMas()` dejaron de existir.
- **La franja del bloque Gastos repite tres enlaces por lente**: `[href="#gast"]`, `[href="#compromisos"]` y `[href="#presupuesto"]` dejaron de ser únicos en el DOM. Todo selector nuevo declara su contexto (`.nav-item[...]` o `.bloque-tabs__tab[...]`), igual que el ADR 065 obligó a hacer con `#ahorro`.
- **La franja se inyecta antes que el router** (`bootstrap.js`): `markActiveNav` corre en la primera pasada de `initRouter` y necesita las pestañas ya en el DOM para marcar la activa. Mover esa llamada más abajo deja la portada sin pestaña encendida hasta la primera navegación.
- **`.modal__close` (32x32) se declara después de `.mas-sheet__close` en `modals.css` y con la misma especificidad**: el 44px del cierre de la hoja vive en el selector compuesto `.modal__close.mas-sheet__close` para no perder por orden (corolario de R23).

**Cambios realizados**:

- 2026-11-13 (**REV.2b**, [ADR 141](../DECISIONS/141-el-gasto-fijo-empieza-por-el-monto.md) D4): con el teclado abierto, el campo enfocado de una hoja sube al centro del área visible si quedó tapado (al abrirse el teclado y al pasar de campo, no al desplazar).
- 2026-11-03 (**MV2.3 tanda 3**, ADR 118): toda hoja se cierra también deslizándola y con el atrás de Android, por el mismo camino que Escape.
- 2026-11-03 (**MV2.5**, [ADR 115](../DECISIONS/115-el-pie-se-apoya-sobre-el-teclado.md)): con el teclado abierto, la hoja se pega al área visible (`ui/teclado.js`, `html[data-teclado]`) y su pie queda encima.
- 2026-11-03 (**MV2.20**, [ADR 113](../DECISIONS/113-las-lentes-quedan-a-la-vista.md)): al bajar, la barra de lentes queda pegada arriba; única excepción a R31.
- 2026-10-29 (**MV2.21**, [ADR 108](../DECISIONS/108-mas-dice-como-esta-cada-destino.md)): una línea de estado por destino y lista en vez de rejilla.
- 2026-10-29 (**MV2.12**, [ADR 104](../DECISIONS/104-una-sola-barra-para-ir-de-lado.md)): una sola barra para ir de lado en Gastos y Ahorro; columnas iguales, nunca se desliza, el estado en la esquina. El punto medía 20px porque `.badge` le ganaba a la capa layout.
- 2026-11-03 (**MARCA.2**, [ADR 114](../DECISIONS/114-el-isotipo-flota-donde-se-puede.md)): el isotipo flota sin teja en los íconos `any`, el favicon y el arranque; en la pantalla de inicio va sobre blanco (`maskable` aparte). La teja de la app no cambia.
- 2026-10-29 (**MARCA.1**, [ADR 103](../DECISIONS/103-el-isotipo-de-finko.md)): el isotipo de tres piezas reemplaza a la "F" en su teja de fondo fijo (`--fk-marca-fondo`); íconos, favicon y splash salen de `assets/svg/identidad/isotipo.svg`.
- 2026-08-15 (**ficha 03 de la auditoría móvil**, [ADR 069](../DECISIONS/069-bloque-gastos-en-la-barra-movil.md) D6): la hoja queda como la dejó la ficha 01 y gana lo que le faltaba, que no era orden sino resistencia. Detalle en el CHANGELOG.
- 2026-08-15 (ficha 01 de la auditoría móvil, [ADR 069](../DECISIONS/069-bloque-gastos-en-la-barra-movil.md)): "Gastos" pasa de sección a bloque con tres lentes (Lo que gastaste, Por pagar, Límites), servidas por la franja `.bloque-tabs` que inyecta `ui/bloque-gastos.js`. Detalle en el CHANGELOG.
- 2026-07-14 a 2026-07-26: 4 hitos resumidos el 2026-11-15 para que la ficha quepa en su techo (DIS.6, NAV2.1c, NAV2.1b, NAV2.1a). Detalle en [2026-07](../changelog/2026-07.md).

**Observaciones**: ADR [040](../DECISIONS/040-navegacion-v2-visual.md); revisa el D5 del [ADR 024](../DECISIONS/024-reorganizacion-navegacion-movil.md), cuyo D4 (pestañas y consolidado repetido) lo supersede el [ADR 056](../DECISIONS/056-la-casa-de-ahorro.md): desde DIS.18 no hay pestañas y el grupo "Ahorros" de la hoja "Más" es una sola teja.

---

---

## Navegación móvil 2: volver con memoria y filas de una línea (MV2.1, ADR 098)

- **Objetivo**          : que volver no reinicie la pantalla y que la primera pantalla de cada lista muestre contenido. Solo bajo 1024px.
- **Estado actual**     : primera entrega cerrada (2026-10-29). Volver contextual y memoria de altura por fila (`ui/volver.js`); hoja de detalle de fila en Gastos, Movimientos y Mis cuentas (`ui/detalle-fila.js`, `#modal-detalle-fila`; Mis cuentas desde MV2.9, [ADR 109](../DECISIONS/109-mis-cuentas-en-filas-con-hoja.md)); cabecera del bloque Gastos con lupa (el primario espejo salió con GAS.4a, [ADR 157](../DECISIONS/157-gastos-encabezados-sin-registro-y-lista-del-mes.md)); Ahorro en cuatro columnas sin la casa; pie pegado en formularios y en Distribuir ([ADR 110](../DECISIONS/110-distribuir-sin-salir-de-donde-estas.md), que además se abre donde estás); zona segura y `theme-color`. Segunda entrega en **MV2.2** (`board/transversal.md`).
- **Verificado contra** : GAS.4a (2026-11-16). Antes: MV2.20, commit `778e684` (2026-11-03).

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Origen y altura de cada entrada | `modules/ui/volver.js` | `clasificarLlegada()`, `_anotarAncla()`, `_restaurar()` |
| Hoja de detalle | `modules/ui/detalle-fila.js`, `index.html` | `htmlDetalleFila()`, `datosDeFila()` (`.list-item` y `.cuenta-card`, notas), `#modal-detalle-fila` |
| Cabecera del bloque en una fila: nombre, pastilla del mes, lupa y ojo (GAS.4a, ADR 157 D1) | `modules/ui/bloque-gastos.js`, `infra/mes-bloque.js`, `styles/identidad.css` (bloque GAS.4a, al final) | `htmlBloqueGastos()`, `irABuscar()` |
| Fila del título: teja, nombre y ojo ([ADR 106](../DECISIONS/106-un-encabezado-tres-niveles.md) D1 y D3; sin crear ni frase desde ADR 157 D2) | `styles/responsive.css` (final del bloque MV2), `styles/identidad.css` (GAS.4a), `index.html`, `ui/shell.js` | `.section > .section__header` en rejilla; el primario sigue en el DOM, oculto, con `data-barra` para la barra de escritorio y como fuente del botón central (ADR 148); el ojo: `.section__ojo`, acción `bloque-saldo-visibilidad` (en Inicio va al lado de la cifra, ADR 304 D3) |
| Botón que mueve dinero ([ADR 107](../DECISIONS/107-el-peso-de-cada-cosa.md) D1, todos los anchos) | `styles/components/buttons.css` | `.btn-dominio` + `data-dom` |
| Avisos sin filete, ícono en caja tintada (ADR 107 D4) | `styles/components/nudges.css` | `.nudge__icon` + `--nudge-tono` por nivel |
| Un vacío, un mensaje (ADR 107 D5) | `ui/proposito.js`, `styles/components/domain.css` | `partirProposito()`, `.section:has(.banner-proposito) .empty-state` |
| Barra de lentes fija al bajar ([ADR 113](../DECISIONS/113-las-lentes-quedan-a-la-vista.md)) | `styles/responsive.css` (bloque MV2) | `.bloque-tabs` en `sticky`; `#tabs-*`, `#chips-*` y `.bloque-gastos` en `display: contents` |
| La hoja sobre el teclado ([ADR 115](../DECISIONS/115-el-pie-se-apoya-sobre-el-teclado.md)) y el campo enfocado a la vista ([ADR 141](../DECISIONS/141-el-gasto-fijo-empieza-por-el-monto.md) D4) | `modules/ui/teclado.js`, `styles/responsive.css` (D8) | `areaConTeclado()`, `initTeclado()`, `llevarCampoALaVista()`, `html[data-teclado]`, `--fk-vv-alto` |
| Toda hoja se cierra deslizando y con el atrás ([ADR 118](../DECISIONS/118-el-dia-en-hoja-y-las-hojas-se-cierran-de-tres-formas.md)) | `modules/ui/hojas.js`, `infra/a11y.js` (`observarTrap`), `styles/modals.css` | `CloseWatcher` por hoja, `arrastreCierra()`, `cerrarComoEscape()`; Escape cierra la de arriba |
| Estilos | `styles/responsive.css` | bloque "MV2 · FINKO MÓVIL 2" al final |

**Riesgos**: un encabezado nuevo lleva teja, título y ojo (ADR 157 D2); su primario va igual en `.section__header > .btn-primary[data-action]` (lo dispara el botón central y lo copia la barra de escritorio, con `data-barra` si el texto es corto), aunque en el teléfono no se vea. `volver.js` escucha `click` en captura sobre `document` (anota el origen, no despacha). La navegación principal se reconoce por `RAIZ_NAVEGACION`: una barra nueva que no esté ahí dejará un "‹ origen" donde no corresponde. Un envoltorio nuevo alrededor de `.bloque-tabs` la suelta: `sticky` solo pega dentro de su padre (ADR 113).

---

## Identidad de color por sección: nav + tejas de encabezado (IV.1/IV.2a/IV.2d, ADR 031)

- **Objetivo**          : la sección activa se identifica por el color de SU dominio (nav sidebar/bottom-nav, tejas de la hoja "Más") y cada encabezado de sección lleva una teja con el icono y el acento del dominio, para reconocer dónde se está sin leer el texto.
- **Estado actual**     : IV.1 (tokens `--fk-dom-*`) cerrada 2026-07-07. **IV.2a cerrada 2026-07-09**: despliegue en nav + encabezados (su capa de pestañas del hub la retiró DIS.18). **IV.2d, IV.2b e IV.2c cerradas el 2026-07-10** (misma jornada): migración `-text`, franja de modales + progreso por dominio, y calendario/Inicio (fijo→índigo, fondo teñido en vez de franja lateral, etiqueta de tipo en Inicio). **IV.2 completa.** Sigue IV.3 (números y estados) e IV.4 (iconografía dirigida post-color, condicionada a revisión visual), ver BOARD. **DV.1 cerrada el 2026-07-10** y **DV.2a cerrada el 2026-07-31** ([ADR 033](../DECISIONS/033-direccion-visual-premium.md) D1+D2, aceptado en P1/P2/P3/P5 el 2026-07-30): escala de elevación de 4 niveles (`.card`/`.bento__cell`/`.list-item` ganan sombra en reposo en ambos temas, doble capa tintada en claro) y `--fk-grad-identity` consolidado sobre el mismo mapeo `[data-dom]`/`[data-section]`: las 6 superficies que copiaban la fórmula a mano la redeclaran vía `--fk-section-color`/`--fk-grad-identity-stop`. **DV.2b cerrada el 2026-08-01** (D3 del ADR 033): pipeline de `scripts/sync-sprite.py` extendido a `assets/svg/decoracion/` (prefijo `d-`, viewBox propio), clase `.decor` teñida por `--fk-section-color`, patrón `--fk-pattern-dots`; piloto en 2 heroes (`.hero-inicio`, `.hero-tesoreria`) y 2 empty states (Metas, Deudas). **DV.2c cerrada el 2026-08-01** (D4 del ADR 033): cascada acotada de listas (`cardIn`, primeros 6 `.list-item`), resaltado de fila nueva (`.list-item--nuevo`) y retiro de `empty-orbit`/`empty-float`; catálogo cerrado de animación documentado en DESIGN_SYSTEM.md. **DV.2d, riel técnico + lote completo el 2026-08-12**: `scripts/sync-sprite.py` extendido a `assets/svg/ilustraciones/` (prefijo `il-`, viewBox 120x120, color solo por rol: `currentColor` o `var(--fk-*)`). **P4 del ADR 033 resuelto**: el lote son las 8 superficies que ya usan `emptyArt()` geométrico. 8 plantillas draft (`data-placeholder="true"`, excluidas del sprite). **Cableado del consumidor cerrado el 2026-08-14**: `emptyArt()` ya busca `il-<id>` en el sprite y cae al dibujo geométrico mientras el placeholder siga fuera de él. Único bloqueo restante: el reemplazo real en Illustrator.
- **Verificado contra** : commit pendiente (DV.2d, cableado, 2026-08-14).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Mapeo `--fk-nav-bg`/`--fk-nav-text` por sección | `styles/layout.css` | bloque `[data-section="X"]` | ~198 |
| Nav activo (sidebar + bottom-nav) teñido | `styles/layout.css` | `.nav-item.active`, `.nav-item[aria-current="page"]` | ~134 |
| Acento por sección, incluida la ruta nueva del fondo (DIS.18) | `styles/layout.css` | `[data-section="fondo"]`, mapeo `--fk-nav-bg`/`--fk-nav-text` | ~230 |
| Teja de encabezado de sección (reusa `.cat-teja`) | `styles/components/atoms.css` | `.section__icon.cat-teja` | ~249 |
| `.cat-teja` con color de texto correcto (`-text`) | `styles/components/atoms.css` | `.cat-teja`, `[data-dom="X"]` | ~221 |
| Iconos del launcher `.menu-mas__*` con color correcto (`-text`; desde NAV2.1a lo usan Registrar y accesos de Inicio, ya no el menú "Más") | `styles/modals.css` | `.menu-mas__item[data-section="X"] .icon` | ~144 |
| Markup de los 11 encabezados con teja | `index.html` | `.section__title-group` + `.section__icon` por sección | ~490-777 |
| Iconos/textos de Análisis (fondo, inversión) con `-text` (IV.2d) | `styles/components/analysis.css` | `.fondo-hero__icon`, `.fondo-hero__sub--ok`, `.fondo-hero__banner`, `.ahorro-habito__compromiso strong`, `.inversion-hero__icon`, `.inversion-hero__tipo-pct`, `.inversion-item__tipo` | ~604-885 |
| Iconos del tile de Registrar con `-text` (IV.2d) | `styles/modals.css` | `.registrar__tile[data-kind="X"] .icon` | ~220 |
| Título de nudge alto con `-text` (IV.2d) | `styles/components/nudges.css` | `.nudge-high .nudge__title` | ~91 |
| Badges de dominio: `-text` + fondo 6% en vez de 12% (IV.2d) | `styles/components/nudges.css` | `.dom-badge--*` | ~429 |
| Franja superior de 3px por dominio en modales de registro (IV.2b) | `styles/modals.css` | `.modal-overlay[data-dom] .modal::before` | ~68 |
| `--fk-section-accent` por dominio (compartida: franja de modal + progreso), variante `-text` (IV.2b) | `styles/modals.css` | `[data-dom="X"] { --fk-section-accent: var(--fk-dom-X-text) }` | ~80 |
| `data-dom="X"` en los 15 modales de registro con dominio propio | `index.html` | `.modal-overlay#modal-*` | ~812-1084 |
| Barra/anillo de progreso: estado por defecto teñido por sección, semántico intacto (IV.2b) | `styles/components/atoms.css` | `.progress-bar`, `.progress-ring-wrap` (no sus modificadores `--near`/`--complete`/`--warn`/`--danger`) | ~433, ~485 |
| `data-dom` en anillos/barras de progreso por vista | `modules/dominio/metas/view.js`, `apartados/view.js`, `ahorro/view.js`, `personales/view.js` (2), `analisis/view.js` (3 factores) | atributo `data-dom="X"` en el wrapper del anillo/barra | |
| Calendario: "fijo" en índigo propio (no amarillo prestado de Límites) | `styles/components/config.css` | `.cal-dot--fijo`, `.cal-detail__item--fijo`, `.cal-detail__icon--fijo` (todos `--fk-dom-agenda`) | ~774 |
| Calendario: tarjetas de evento con fondo teñido (reemplaza franja lateral AG.7) | `styles/components/config.css` | `.cal-detail__item--*` (`background: color-mix(..., 8%, --fk-bg-elevated)`) | ~910 |
| Inicio: etiqueta de tipo (`.dom-badge`) en Pendientes/Prioridades + fix del bug apartado→fijo | `modules/dominio/compromisos/views/dashboard.js` | `_tipoBadge()`, `cal-dot--apartado` (nuevo) | ~13 |
| `.dom-badge--agenda`/`.dom-badge--ahorro` (variantes nuevas, consumidas por Inicio) | `styles/components/nudges.css` | `.dom-badge--*` | ~429 |
| Forma decorativa `.decor` + patrón `.pattern-dots` (DV.2b) | `styles/components/atoms.css` | `.decor`, `.decor--top-right`, `.decor--bottom-right`, `.pattern-dots` | ~326 |
| Formas orgánicas draft, símbolos `d-*` (DV.2b) | `assets/svg/decoracion/` | `blob.svg`, `arco.svg`, `onda.svg` | |
| Piloto de `.decor` en los 2 heroes (DV.2b) | `index.html`, `modules/dominio/tesoreria/views/cuentas.js` | `<svg class="decor decor--top-right"><use href="#d-blob"/>` (hero-inicio), `d-onda` (hero-tesoreria) | |
| Piloto de `.pattern-dots` en los 2 empty states (DV.2b) | `modules/dominio/metas/view.js`, `compromisos/views/lista.js` | `_renderEmptyState()`, clase en `.empty-state` | |
| Cascada acotada de listas: primeros 6 `.list-item`, paso 35ms (DV.2c) | `styles/components/atoms.css` | `.list-item:nth-child(-n+6 of .list-item)` | ~90 |
| Resaltado de fila nueva: pseudo-elemento con tinte de dominio (DV.2c) | `styles/components/atoms.css`, `styles/base.css` | `.list-item--nuevo::after`, `@keyframes rowHighlightOut` | ~113, ~212 |
| Helper JS del resaltado, no-op bajo reduced-motion (DV.2c) | `modules/infra/animate.js` | `resaltarFilaNueva(el, dominio)` | |
| Sync extendido a ilustraciones, prefijo `il-` (DV.2d) | `scripts/sync-sprite.py` | `prefijo_de()`, validación color-por-rol en `validar_y_convertir()` | ~131, ~397 |
| Plantillas draft de ilustraciones, símbolos `il-*` (DV.2d, lote completo) | `assets/svg/ilustraciones/` | `ahorro.svg`, `apartados.svg`, `cuentas.svg`, `deudas.svg`, `inversion.svg`, `metas.svg`, `personales.svg`, `recurring.svg` (`data-placeholder="true"`) | |

**Recursos**: tokens `--fk-dom-X`/`-bg`/`-text` de los 11 dominios (`tokens.css`, overrides de `-text` en `themes.css`). Apartados comparte la familia menta de Ahorro (`--fk-dom-ahorro`, ADR 031 P4); Inicio y Ajustes no son dominios financieros (ADR 025 D6) y quedan monocromos (acento genérico).

**Dependencias y relaciones**: el mapeo de acento vive en selectores de atributo `[data-section="X"]` puros (sin acoplar a `.nav-item`), así que cualquier elemento futuro con ese atributo hereda el color automáticamente. `shell.js` (`markActiveNav`) sigue siendo el único que asigna `.active`/`aria-current`; esta funcionalidad es 100% CSS + markup estático, sin JS nuevo.

**Riesgos**:

- **Contraste texto vs. gráfico son estándares distintos** (hallazgo real de esta rebanada): un glifo (icono dentro de teja) es "graphical object" (WCAG 1.4.11, umbral 3:1); un nombre de sección en el nav es texto real (WCAG 1.4.3, umbral 4.5:1). Mezclarlos hace fácil pasar el umbral equivocado. La teja usa 14% de tinte (glifo, 3:1 de sobra); el nav activo usa **6%**, no el 12% de `--fk-dom-X-bg` (con 12%, el texto sobre su propio tinte caía a 4.22-4.46:1 en tema claro para varios dominios, verificado con la fórmula WCAG real, no a ojo: mismo método que IV.1). No reusar `--fk-dom-X-bg` para fondos que llevan el propio `-text` encima sin volver a medir.
- **Nunca usar el token crudo `--fk-dom-X` como `color` de texto o glifo significativo**: falla contraste en tema claro (el hueco que IV.1 ya había detectado y esta rebanada corrigió en `.cat-teja` y `.menu-mas__item .icon`, preexistente a IV.2a). Usar siempre `-text`.
- **`data-section="apartados"` mapea a `--fk-dom-ahorro`**, no a un token propio (no existe `--fk-dom-apartados`, decisión ADR 031 P4). Si se le da color propio en el futuro, es una decisión de producto, no un bug a "corregir".
- **`.dom-badge--*` llevaba texto real sobre un tinte de 12%** (IV.2d): con `-text` encima, ese fondo caía a 4.22-4.46:1 en tema claro (mismo hallazgo que el nav de IV.2a). Se bajó a 6%, verificado en el navegador: `.dom-badge--gastos` en claro resuelve `color: rgb(209,59,0)` (`--fk-dom-gastos-text`) sobre fondo al 6%. Regla para toda superficie nueva: si el contenido encima del tinte es texto, 6%; si es solo un icono/glifo, 12-14% está bien.
- **`--fk-nudge-high-accent`/`-bg`/`-border` (tokens.css) siguen apuntando al token crudo `--fk-dom-gastos`** a propósito (border/acento, no texto: 3:1 de sobra) y NO se tocaron en IV.2d; solo se corrigió `.nudge-high .nudge__title` (el único uso de ese color como texto). Si se agrega otro uso de `--fk-nudge-high-*` como `color` de texto, debe ir con `-text`, no con el token crudo.
- **Presupuesto/Límites (`_renderGrupoCard`, `presupuesto/view.js`) NO tiene `data-dom` a propósito**: su barra ya sigue un esquema de color por rol del ADR 019 (Necesidades = neutro siempre, nunca alarma; Ahorro = celebra al completar; Estilo de vida = alerta ámbar/rojo vía `_claseProgreso`). Agregar `data-dom="presupuesto"` tiñe TAMBIÉN el estado neutro de Necesidades con el ámbar de Límites, rompiendo esa neutralidad deliberada. Cualquier cambio aquí es una decisión de producto (coincide con LIM.1), no un "falta migrar".
- **El fondo de un progreso teñido por dominio necesita `-text`, no el token crudo**: a diferencia de una franja/borde decorativo (exento del umbral no textual porque no es la única vía de información), el relleno de una barra/anillo SÍ es la información y debe pasar WCAG 1.4.11 (3:1) en serio. El token crudo de varios dominios falla ese umbral contra el fondo del track en tema claro (medido: ahorro 1.88:1, personales 2.39:1, tesorería 2.65:1). Cualquier superficie nueva que use `--fk-section-accent` (o cualquier variable de dominio) como relleno de una barra/anillo/gráfico debe usar `-text`, reservando el token crudo para acentos puramente decorativos (franjas, bordes finos).
- **Verificación de `color-mix()` en tema claro: no alternar `body.classList` en caliente para medir, cargar la página ya con el tema puesto.** Alternar `document.body.classList.add('light-theme')` y leer `getComputedStyle(...).backgroundColor` en el mismo script (incluso separado por `requestAnimationFrame`) puede devolver un valor stale/incorrecto para propiedades que dependen de `color-mix()` con variables CSS (se observó `oklab()` con luminancia de tema oscuro justo después de alternar a claro), aunque las variables CSS en sí (`getPropertyValue('--fk-bg-elevated')`) sí se lean correctamente en el mismo instante. Esto NO afecta a producción (el tema se fija antes de que corra JS de la app, o se alterna vía un botón real con reflow de por medio, no de scripts de automatización síncronos); es una trampa solo para verificación en este entorno. Forma confiable de medir: `localStorage.setItem('fk_theme', 'light')` ANTES de `navigate()`, nunca alternar la clase después de cargada la página.
- **Entorno de desarrollo: el navegador cachea agresivamente los `.css`/`.js` servidos por `python -m http.server`** (sin `Cache-Control` explícito, cachea por heurística) y esto sobrevive a `Ctrl+Shift+R` vía automatización, a desregistrar el service worker, a limpiar `caches.keys()` y hasta a reiniciar el servidor y abrir una pestaña nueva. Si al verificar un cambio de CSS/JS en el navegador el resultado no refleja el archivo editado, antes de sospechar del código: `fetch(url, {cache:'reload'})` sobre los archivos tocados (fuerza revalidación real con el servidor) y RECIÉN DESPUÉS navegar/recargar. Confirmar con `document.styleSheets` recorriendo `rule.styleSheet.cssRules` en las `CSSImportRule` (los `@import` no aparecen en `cssRules` de primer nivel).
- **IV.2d excluyó a propósito Calendario e Inicio** (`.cal-dot--*`, `.cal-detail__icon--*` en `config.css`; `.vencidos-card__icon--*` en `domain.css`; `.prioridades-card__dot` en `compromisos/dashboard.js`, que reutiliza `cal-dot--*` para colorear su icono): esas superficies tienen el mismo patrón de token crudo sin migrar, pero viven en el alcance de **IV.2c** (calendario/inicio), que probablemente las rediseñe (teja + etiqueta de tipo). Migrarlas ahora sería trabajo duplicado si IV.2c cambia el markup.

**Cambios pendientes**: ninguno de IV.2, DV.2a, DV.2b ni DV.2c (completas). IV.3 (números y estados) e IV.4 (iconografía post-color) siguen en BOARD. **DV.2d** con riel técnico, lote de 8 plantillas draft y el cableado de `emptyArt()` ya listos: único bloqueo restante es el arte final de Esteban en Illustrator. **DV.2c dejó el helper `resaltarFilaNueva()` listo pero sin consumidor**: ninguna vista todavía lo llama al guardar un registro; lo conecta la iniciativa v2 de cada sección cuando le toque (regla anti-sistema-paralelo del ADR 033). El teja de "Movimientos" (sub-vista de Inicio, sin dominio propio) y "Inicio"/"Ajustes" quedan deliberadamente sin teja/tinte. Presupuesto/Límites (`_renderGrupoCard`) quedó sin tinte de dominio en sus barras a propósito (ver riesgo abajo); si más adelante se decide integrarlo, coordinar con LIM.1.

**Cambios realizados**:

- 2026-08-14 (DV.2d, cableado de consumidor): `emptyArt()` en `modules/infra/icons.js` ahora busca el symbol `il-<id>` en el sprite antes de componer la ilustración geométrica; mientras el placeholder siga fuera del sprite (sin arte final), sigue cayendo al dibujo actual. Detalle en el CHANGELOG.
- 2026-07-07 a 2026-08-12: 9 hitos resumidos el 2026-11-15 para que la ficha quepa en su techo (DV.2d, DV.2c, DV.2b, DV.2a, IV.2c, IV.2b, IV.2d, IV.2a, IV.1). Detalle en [2026-07](../changelog/2026-07.md), [2026-08](../changelog/2026-08.md).


**Observaciones**: ADR relacionado: [031](../DECISIONS/031-identidad-de-color-por-seccion.md). Metodología de verificación de contraste (heredada de IV.1, reforzada aquí): nunca aprobar un color "seguro" solo por inspección visual; calcular luminancia relativa y ratio WCAG real contra el fondo efectivo (incluyendo mezclas `color-mix`), y elegir el umbral correcto según si el contenido es texto (4.5:1) o gráfico (3:1).

---

## Transición de tema claro/oscuro (CFG.7, cerrada 2026-08-05)

- **Objetivo**          : Esteban percibe el cambio de tema como brusco ("parece que la página recarga"). La transición suave previa (`theme-transitioning`, 280 ms, `styles/themes.css`) seguía viva como fallback; su alcance acotado (~30 contenedores, no `*`) sigue siendo deliberado por rendimiento (animar `*` causaba lag en móvil) y se conserva.
- **Solución implementada**: `applyTheme()` (`modules/ui/shell.js`) usa `document.startViewTransition()` cuando el navegador lo soporta y no hay `prefers-reduced-motion`: crossfade de snapshot en un solo paint, 220 ms (`styles/themes.css`). Mejora progresiva: sin soporte (Firefox, navegadores viejos) o con `reduced-motion` activo, cae al fallback anterior sin regresión. No se abrió la brecha de "verificar en dispositivo real primero": la naturaleza progresiva del cambio no arriesga nada donde la transición ya funcionaba, así que no bloqueaba avanzar.
- **Cambios pendientes** : ninguno.

**Archivos**: `modules/ui/shell.js` (`applyTheme`), `styles/themes.css`.

**Cambios realizados**:

- 2026-08-05: 1 hito resumido el 2026-11-15 para que la ficha quepa en su techo (CFG.7). Detalle en [2026-08](../changelog/2026-08.md).

**Verificado contra**: commit `4a7eda0`.

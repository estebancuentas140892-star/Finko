# Biblioteca oficial de recursos gráficos de Finko

> **Fuente única de verdad del sistema visual.** Todo icono, logotipo o ilustración
> de la app nace aquí como un archivo SVG individual, diseñado en Illustrator y
> exportado bajo este estándar. Definida en el [ADR 026](../../docs/DECISIONS/026-biblioteca-de-recursos-graficos.md).
> Última revisión: 2026-11-16 (BR.7).

**Contenido**

1. [Cómo se conecta con la app (leer primero)](#1-cómo-se-conecta-con-la-app-leer-primero)
2. [Estructura de carpetas](#2-estructura-de-carpetas)
3. [Nomenclatura (los nombres son API)](#3-nomenclatura-los-nombres-son-api)
4. [Estándar técnico común (todo archivo de `iconos/` y `logos/`)](#4-estándar-técnico-común-todo-archivo-de-iconos-y-logos)
5. [Iconos Finko (lenguaje v2 "trazo cálido con chispa", ADR 023)](#5-iconos-finko-lenguaje-v2-trazo-cálido-con-chispa-adr-023)
6. [Logos de terceros](#6-logos-de-terceros)
7. [Exportar desde Adobe Illustrator](#7-exportar-desde-adobe-illustrator)
8. [Plantillas pendientes (`data-placeholder`)](#8-plantillas-pendientes-data-placeholder)
9. [Flujo de trabajo del equipo de diseño](#9-flujo-de-trabajo-del-equipo-de-diseño)
10. [Agregar un recurso nuevo (recetas)](#10-agregar-un-recurso-nuevo-recetas)
11. [Por qué no hay un `catalog.json`](#11-por-qué-no-hay-un-catalogjson)

---

## 1. Cómo se conecta con la app (leer primero)

La app **no** carga estos archivos en tiempo de ejecución. El mecanismo de entrega
sigue siendo el sprite inline de `index.html` (`<symbol id="...">`): cero peticiones
de red, offline garantizado y theming vía `currentColor` que atraviesa `<use>`.

- **Hoy (BR.1):** la biblioteca es un espejo fiel del sprite. Los 100 símbolos
  fueron extraídos byte a byte; regenerar el sprite desde estos archivos produce
  el mismo resultado.
- **Con BR.2 (siguiente tarea):** la relación se invierte. `python scripts/sync-sprite.py`
  leerá esta biblioteca, validará el estándar y regenerará el bloque del sprite.
  A partir de ahí, **reemplazar un archivo aquí + correr el script = la app usa
  el nuevo dibujo en todas partes**, sin tocar código ni rutas.

> ⚠️ Mientras BR.2 no exista, sobrescribir un SVG de esta carpeta **no cambia la
> app todavía**. Puedes ir diseñando y reemplazando archivos con confianza: nada
> se rompe, y todo se integrará al correr el sync.

En producción aplica la rutina de siempre: el service worker es cache-first, así
que cada release que cambie recursos bumpea `CACHE_NAME` (`service-worker.js`).

## 2. Estructura de carpetas

```
assets/svg/
├── README.md              → este estándar
├── iconos/                → identidad Finko: monocromos, theming por CSS
│   ├── secciones/         → 35 símbolos de navegación (home, gastos, metas...); los 4 `barra-*`, figuras llenas, son los de la barra del teléfono (ADR 318) y los 17 `sello-*`, los de los apartados y los grupos de Inicio (ADR 309)
│   ├── simbolos/          → 13 símbolos semánticos (alert, info, trophy, saldo...)
│   ├── utilitarios/       → 28 glifos monolínea (x, edit, trash, search, eye, ver...); los 6 `boton-*`, de trazo grueso, son los de los botones llenos de Inicio (ADR 309 D6)
│   └── categorias/        → 43 glifos de categorías (mercado, bus, salud...)
├── logos/                 → marcas de terceros: silueta monocroma, color en catálogo
│   ├── bancos/            → bancos y billeteras CO (nequi, nubank + 10 plantillas)
│   ├── streaming/         → netflix, spotify, youtube, hbomax, vix, winfutbol...
│   ├── ia/                → claude, gemini, chatgpt
│   ├── tecnologia/        → apple, icloud, google, playstation, xbox, microsoft365, mcafee
│   ├── pagos/             → paypal, mercadopago
│   ├── telecom/           → movistar, claro, tigo, etb, directv, starlink, móviles virtuales
│   ├── servicios/         → epm
│   ├── movilidad/         → uber, rappi
│   └── educacion/         → duolingo, platzi
├── decoracion/            → formas orgánicas de fondo (DV.2b, ADR 033 D3)
├── ilustraciones/         → ilustraciones spot y pictogramas (DV.2d, ADR 033 D3)
├── identidad/             → marca propia de Finko: el isotipo (ADR 103)
└── comprobante/           → piezas del comprobante de gasto (GAS.C, sección 2.4)
    ├── categorias/        → 10 ilustraciones de categoría (alimentacion, transporte...)
    └── campos/            → 5 íconos de campo con su teja (fecha, nota...)
```

**La carpeta define el prefijo del `<symbol>`** que genera el sync:

| Carpeta | Prefijo | Ejemplo | El color lo pone |
|---|---|---|---|
| `iconos/secciones`, `iconos/simbolos`, `iconos/utilitarios` | `i-` | `home.svg` → `i-home` | CSS (`.icon`: trazo `currentColor`, grosor 2.35) |
| `iconos/propios` | `p-` | `moto.svg` → `p-moto` | El propio archivo: el metal lo escribe `node scripts/metal-iconos.js` con el tono claro de su categoría o de su parte, y las líneas van en negro (ADR 322). Lienzo lleno hasta el borde y esquinas rectas |
| `iconos/categorias` | `c-` | `mercado.svg` → `c-mercado` | CSS (teja de dominio, `tejaCategoria`) |
| `logos/**` (cualquier subcarpeta) | `b-` | `bancos/nequi.svg` → `b-nequi` | Catálogo (`color` + `texto` de `MARCAS` / `BANCOS_CO`) |
| `decoracion/` | `d-` | `blob.svg` → `d-blob` | CSS (`.decor`, `currentColor` hereda `--fk-section-color` del hero anfitrión) |
| `ilustraciones/` | `il-` | `metas.svg` → `il-metas` | CSS (`currentColor` o `var(--fk-*)` por rol, nunca color absoluto) |
| `identidad/` | `id-` | `isotipo.svg` → `id-isotipo` | El archivo (siempre `data-fullcolor="true"`, viewBox propio) |
| `comprobante/**` (cualquier subcarpeta) | `cmp-` | `categorias/salud.svg` → `cmp-salud` | CSS (roles `var(--fk-cmp-*)`, reglas de `ilustraciones/`) |

Las subcarpetas de `logos/` son solo organización humana: mover un logo de
`streaming/` a `tecnologia/` **no cambia su id**. En cambio, mover un archivo entre
`iconos/categorias` y las demás carpetas de iconos SÍ cambia el prefijo (c- ↔ i-),
así que eso nunca se hace sin actualizar los consumidores.

### 2.1 `identidad/` (marca propia de Finko)

Carpeta para el isotipo, el logotipo (wordmark) y sus variantes. Se llama `identidad/` y no `marca/` para no chocar con el vocabulario del código, donde `MARCAS` significa marcas de terceros ([ADR 025](../../docs/DECISIONS/025-logotipos-de-marca-y-tejas.md)).

**Estado actual:** `isotipo.svg`, la "F" de tres piezas ([ADR 103](../../docs/DECISIONS/103-el-isotipo-de-finko.md)). Va a color (`data-fullcolor="true"`) con su viewBox propio y en la app se pinta sobre la teja de fondo fijo `--fk-marca-fondo` (helper `isotipo()` de `infra/icons.js`). Es la única fuente de la marca: `scripts/gen-icons.py` (íconos PWA, ícono de iOS y `assets/icons/favicon.svg`) y `scripts/gen-splash.py` lo leen con `scripts/isotipo.py`. Cambiar la marca es reemplazar este archivo y correr `sync-sprite.py`, `gen-icons.py` y `gen-splash.py`.

`isotipo-metal.svg` es la misma "F" con luz de metal, para ir sin teja sobre el verde de Finko: la portada de Inicio y la primera vez ([ADR 344](../../docs/DECISIONS/344-botones-dorados-y-ventanas-de-finko.md)). Si cambia la forma, se cambian los dos.

Pendiente, si llega: `wordmark.svg` e `isotipo-monocromo.svg`.

### 2.2 `ilustraciones/` (ilustraciones spot y pictogramas, DV.2d)

Carpeta para ilustraciones spot y pictogramas (onboarding, momentos de celebración, educación financiera). Definida en el [ADR 033](../../docs/DECISIONS/033-direccion-visual-premium.md) D3, integrada al sync en DV.2d.

- **`viewBox="0 0 120 120"` propio** (retícula de `emptyArt()`), no forzado a 24×24; el sync lo preserva tal cual, igual que `decoracion/`.
- **Color solo por rol:** `fill="currentColor"` o `fill="var(--fk-*)"`, nunca un valor absoluto. A diferencia de `decoracion/`, una ilustración puede combinar más de un rol de color (varias `--fk-*`) porque compone formas con jerarquía propia, no una sola mancha de fondo.
- **Primitivas y prohibiciones idénticas a `iconos/`**: `path`/`circle`/`rect`/`line`, cero `<image>`, cero `transform`/`class`/`style`.
- **P4 del ADR 033, resuelto 2026-08-12: el lote completo son las 8 superficies que hoy usan `emptyArt()` geométrico** (`ahorro`, `apartados`, `cuentas`, `deudas`, `inversion`, `metas`, `personales`, `recurring`/Movimientos). No las 6 "más visitadas" que sugería la pregunta abierta del ADR: Inicio, Gastos y Calendario todavía no tienen empty state propio (no llaman `emptyArt()`), así que agregarles uno es una decisión de UX nueva, no una superficie que ya exista para reemplazar. Diseñar esas 3 desde cero es una tarjeta aparte si Esteban la quiere.
- **Catálogo completo (8 piezas, borrador de Claude que Esteban sobrescribe en Illustrator, mismo principio "la biblioteca nace poblada" del ADR 026):** `ahorro.svg`, `apartados.svg`, `cuentas.svg`, `deudas.svg`, `inversion.svg`, `metas.svg`, `personales.svg` y `recurring.svg`, todas con `data-placeholder="true"` (el sync las excluye del sprite hasta que se reemplacen; el empty state sigue usando `emptyArt()` mientras tanto).
- **`insignia.svg` (APR.1b, [ADR 092](../../docs/DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md) D7):** primera ilustración final que entra al sprite (`il-insignia`): la insignia de unidad terminada de Aprende. Cuerpo y cintas en `currentColor` (el color de la unidad) y estrella en `var(--fk-bg-surface)`.
- **Catálogo del niño (APR.3b, [ADR 093](../../docs/DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md) D7 y D8):** los ocho dibujos de metas y avatares (`balon`, `libro`, `bici`, `tenis`, `cometa`, `colores`, `audifonos`, `patineta`, retícula 64, menos de 1 KB cada uno), el frasco (`frasco` y `frasco-borde`, retícula 88x104; la tapa va en `currentColor` y los granos los pone `infra/ilustraciones.js` entre los dos), el grano de café que lo llena (`cafe`, retícula 20x14, roles `var(--fk-cafe-*)`, [ADR 128](../../docs/DECISIONS/128-los-frascos-se-llenan-de-cafe.md)) y el hueco punteado de un grano usado (`cafe-hueco`, rol `var(--fk-cafe-hueco)`, [ADR 131](../../docs/DECISIONS/131-frascos-sin-liquido.md)) y Tino en cinco poses (abajo). Vienen de Claude Design con clases, `ellipse`, `<g>`, `<use>` y rotaciones: se hornearon a atributos de presentación y coordenadas absolutas para cumplir el estándar. Roles: contorno `var(--fk-il-line)`, papel `var(--fk-il-paper)`, sombra `var(--fk-il-shade)`, color propio `currentColor` (lo pone el anfitrión `.il` con `--il-a`) y segundo color `var(--fk-il-b, currentColor)`.
- **Tino, un guatín (APR.5a, [ADR 094](../../docs/DECISIONS/094-tino-el-guatin.md) y [095](../../docs/DECISIONS/095-tino-en-el-sprite.md)):** `tino-saluda`, `-explica`, `-celebra`, `-celebra-grande` y `-anima`, retícula 120, fondo transparente, solo `path`. Cada `fill` es uno de once roles `var(--fk-tino-*)` (contorno, cuero, pelo, sombra, panza, claro, rosado, amarillo, rojo, azul, blanco). Llegan como export de Image Trace de Illustrator y se convierten fuera del repo (095 D4): unos 12 KB por pose, tope de 16 KB medido por test.
- **Uso:** al reemplazar un placeholder por la pieza final, conecta el consumidor en `modules/infra/icons.js` (`emptyArt()`) para que la vista de dominio use el `<symbol>` `il-*` en vez de la composición geométrica generada.

### 2.3 `decoracion/` (formas orgánicas de fondo, DV.2b)

Catálogo neutro compartido de formas orgánicas estáticas (curvas suaves, arcos, blobs contenidos), definido en el [ADR 033](../../docs/DECISIONS/033-direccion-visual-premium.md) D3. A diferencia de `iconos/` y `logos/`, no comparte el estándar técnico de la sección 4:

- **`viewBox` propio, declarado, no forzado a 24×24.** Cada forma dibuja en el lienzo que necesite (el catálogo inicial usa 200×200); el sync lo preserva tal cual en el `<symbol>` generado.
- **Un solo rol de color:** `fill="currentColor"` en la raíz del path, sin roles centinela (nada de duotono ni chispa: son fondo, no glifo). El dominio la tiñe en runtime vía CSS (`.decor`, `styles/components/atoms.css`), heredando `--fk-section-color` del hero o empty state que la aloja.
- **Primitivas permitidas y prohibiciones idénticas a `iconos/`**: `path`/`circle`/`rect`/`line`, cero `<image>`, cero `transform`/`class`/`style`, IDs internos prefijados si algún día trae `<defs>` (hoy ninguna los necesita).
- **Catálogo inicial (3 formas, borrador de Claude que Esteban sobrescribe en Illustrator, mismo principio "la biblioteca nace poblada" del ADR 026):** `blob.svg` (mancha orgánica contenida), `arco.svg` (medialuna/arco), `onda.svg` (banda ondulada de esquina).
- **Uso en CSS:** clase `.decor` (posición absoluta en una esquina, `aria-hidden="true"`, `pointer-events: none`, opacidad 4-8%, `z-index: -1`); el contenedor que la usa necesita `overflow: hidden` propio y (recomendado) `isolation: isolate` para que el z-index negativo no se fugue de esa caja. Presupuesto: **máximo 1 forma por pantalla**, nunca debajo de un bloque de texto largo sin remedir contraste (D6 del ADR 033).

---

### 2.4 `comprobante/` (el comprobante de gasto, GAS.C)

Las piezas de Illustrator del comprobante de "Registrar gasto" en el teléfono (`gastos/telefono.js`). Llegaron como una sola plantilla (1920x1080, Image Trace, ~380 tonos y los rótulos trazados) y se partieron fuera del repo, como las poses de Tino (ADR 095 D4): una pieza por archivo, coordenadas horneadas sin `transform`, un decimal y solo `path`/`rect`/`circle`.

- **Reglas de `ilustraciones/`:** viewBox propio y **cada color es un rol** `var(--fk-cmp-*)` (`tokens.css`, fijos en los dos temas). El contorno es `--fk-cmp-contorno` (el bosque profundo), no el negro del trazado.
- **Piezas:** `pestana-carrito`, `decoracion-destellos`, `decoracion-hojas`, `decoracion-arbusto`, `codigo-barras` (solo adorna), `categorias/*` (retícula 120) y `campos/campo-*` (retícula 72, traen su teja menta).
- **Qué categoría usa qué ilustración:** `CATEGORIA_ILUSTRACION` (`constants.js`). La que no tiene (Café, Mascotas, una propia...) lleva su glifo `c-*` en una teja.
- **El borde troquelado no es un archivo:** se repite a cualquier ancho, así que es una máscara CSS con las medidas de la plantilla (`captura.css`). La sombra de la plantilla venía como PNG incrustado (prohibido): es un `drop-shadow` de CSS.
- **Reemplazar una pieza:** exportar con el mismo nombre y la misma retícula, usar los roles existentes (o agregar uno en `tokens.css`) y correr `python scripts/sync-sprite.py`.

## 3. Nomenclatura (los nombres son API)

- **kebab-case, solo ASCII:** minúsculas, dígitos y guion simple. Sin espacios,
  sin tildes, sin ñ: `educacion.svg`, nunca `educación.svg`.
- **El nombre de archivo es el id estable del recurso.** Nunca el nombre visible:
  el archivo es `banco-bogota.svg` aunque en pantalla diga "Banco de Bogotá S.A.".
  Si el nombre comercial cambia, se edita el catálogo; el archivo no se renombra.
- **Para marcas, el archivo se llama exactamente como `MARCAS.id`:** `chatgpt.svg`,
  `disneyplus.svg`, `primevideo.svg` (sin guiones, porque así son esos ids).
- **Renombrar un archivo publicado = breaking change:** rompe el `simbolo` del
  catálogo. Si de verdad hace falta, se hace junto con la línea del catálogo y
  el sync en el mismo commit.

Caso conocido: `logos/ia/gemini.svg` hoy corresponde al symbol `b-googlegemini`
(herencia de Simple Icons). BR.2 lo normaliza a `b-gemini` actualizando la línea
de `MARCAS`.

## 4. Estándar técnico común (todo archivo de `iconos/` y `logos/`)

| Aspecto | Regla |
|---|---|
| Documento | `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">`, **sin** `width`/`height` (responsive: el tamaño lo da el contexto) |
| Retícula | 24×24. Dibujar alineado a la retícula de píxel; decimales con máximo 2 cifras |
| Área viva | ~21×21 (margen óptico ~1.5px por lado). Compensación óptica: círculos y diagonales pueden tocar el área completa, cuadrados quedan algo más chicos |
| Primitivas permitidas | `path`, `circle`, `rect`, `line` (atraviesan `<use>` sin sorpresas) |
| Prohibido | `text`, `image`, `mask`, `clipPath`, `filter`, gradientes, `style`/clases CSS, `defs`, `transform` (coordenadas ya "horneadas") |
| Complejidad máxima | ~6 elementos por archivo y ~1 KB minificado. Si necesita más, la metáfora es demasiado compleja para 24px |
| Legibilidad | Reconocible a 16px. Separación mínima entre trazos: ~1.5px en la retícula de 24 |
| Retina / densidades | Garantizado por ser vectorial; la nitidez real sale de alinear a la retícula y verificar en los tamaños reales de uso |
| Modo claro/oscuro | Garantizado por diseño: los iconos son monocromos (`currentColor`) y los logos van sobre teja de color corporativo fijo, que funciona igual en ambos temas. **Nunca** colores absolutos en el archivo |

Tamaños reales de verificación antes de aprobar cualquier recurso: **16px**
(inline con texto), **20-22px** (botones y navegación), **32px** (teja densa),
**40px** (teja de lista) y **48px** (empty states), en tema oscuro Y claro.

## 5. Iconos Finko (lenguaje v2 "trazo cálido con chispa", ADR 023)

Resumen operativo; la teoría completa está en el [ADR 023](../../docs/DECISIONS/023-lenguaje-de-iconografia-propio.md).

1. **Trazo:** diseñar con grosor **2.35** para previsualizar, pero el archivo **no
   lleva `stroke-width` ni `stroke`**: el grosor y el color los pone la clase CSS
   `.icon` (2.35 base, 2.5 en `--sm`, 1.8 en `--lg`). Por eso **jamás se expanden
   los trazos** (nada de Objeto > Expandir): un trazo expandido queda congelado
   en un grosor y rompe las escalas.
2. **Redondez sistemática:** terminaciones y uniones redondeadas (las pone el CSS),
   radios ≥ 2.9 en contenedores, ápices con arco, curvas antes que diagonales
   rectas. Excepción "metáfora primero": vértices agudos solo donde la metáfora
   los exige (punta del avión, play de streaming, picos de montaña).
3. **Duotono al 22 %:** cuando la metáfora tiene "cuerpo" (casa, tarjeta, frasco),
   esa región lleva `fill="currentColor" fill-opacity=".22"` (y `stroke="none"` si
   es una región sin contorno propio).
4. **La chispa (firma de la familia):** exactamente **un** elemento sólido pequeño
   (`circle` r 1.2 a 1.65) integrado a la metáfora, con
   `fill="var(--fk-icon-dot, currentColor)" stroke="none"`. El contexto la enciende
   (nav → acento, tejas → color del dominio). Si la chispa compite con el
   reconocimiento del dibujo, se sacrifica la chispa, nunca la claridad.
5. **Utilitarios exentos:** los glifos de `iconos/utilitarios/` (x, chevron, check,
   edit, trash, search, eye...) son monolínea sin duotono ni chispa, **por diseño
   permanente**: son verbos, no identidad.

Roles de color dentro del archivo (los únicos tres permitidos):

| Rol | Cómo va en el SVG final |
|---|---|
| Trazo | Elemento "desnudo", sin atributos de color (los hereda de CSS) |
| Cuerpo duotono | `fill="currentColor" fill-opacity=".22"` |
| Chispa | `fill="var(--fk-icon-dot, currentColor)" stroke="none"` |

Referencia real (`iconos/secciones/home.svg`): cuerpo de la casa con duotono,
puerta como trazo desnudo, ventana como chispa.

## 6. Logos de terceros

- **Silueta monocroma del isotipo oficial**, idealmente **un solo path**
  (Buscatrazos > Unir en Illustrator). Aquí sí va todo como relleno:
  `fill="currentColor" stroke="none"`.
- **Cero color en el archivo.** El color corporativo (`color` de la teja) y el
  color del glifo encima (`texto`) viven en `MARCAS` / `BANCOS_CO`
  (`modules/core/constants.js`). Así el mismo archivo sirve en ambos temas.
- **La retícula de 24 es la teja** (BR.7): la app pinta el archivo a todo el
  tamaño de la teja, así que el margen lo trae el archivo. **Todos los logos
  pesan lo mismo** (BR.7b): el logo, centrado en (12, 12), ocupa la superficie
  de un cuadrado de **16x16** (su caja: ancho por alto igual a 256), sin pasar
  de **20 en su lado mayor**. Un logo cuadrado queda en 16x16; uno largo
  (Disney+, Paramount+) llega a 20 de ancho y queda más bajo. Los macizos
  (YouTube, Lulo, Netflix) se achican un poco más según cuánta superficie
  pintan (tinta sobre 22 %, a la potencia 0,35): con la misma caja pesan más
  que uno de trazo fino. Así ningún logo se acerca a las esquinas y todos se
  ven del mismo tamaño.
- **Fidelidad (ADR 025 D5):** el trazado se hace sobre el isotipo oficial vigente,
  sin distorsión ni reinterpretación. Uso nominativo: identificar los servicios
  del propio usuario; si un titular objeta, se retira el archivo y su fila del
  catálogo y el fallback de iniciales absorbe.
- **En el teléfono la app los achica y les da luz** ([ADR 311](../../docs/DECISIONS/311-los-logos-parejos-y-con-brillo.md)
  y [356](../../docs/DECISIONS/356-los-logos-del-mismo-tamano-a-la-vista.md)):
  el archivo no trae nada de eso. Cada logo lleva su medida en `_ESCALA`
  (`modules/infra/marcas.js`; sin ella va en 0,74): la menor entre
  10 / (√(ancho x alto) x lleno^0,25), 15,5 / ancho y 11,8 / alto, donde "lleno" es la
  parte de su caja que el dibujo pinta, de 0 a 1. Después se mira al lado de los demás:
  Nu, Lulo Bank, Colpatria y ChatGPT se acomodaron a ojo. Si el dibujo pesa más de un lado, se corre con `_CORRIDO`:
  el promedio entre el centro de su tinta y el de su silueta, solo si los dos caen al
  mismo lado y se alejan más de 0,6 y de 0,5, sobre 24. Los tonos del cuadro salen solos
  del `color` del catálogo (`infra/tonos.js`).

### 6b. Logos a color (`data-fullcolor="true"`, excepción al monocromo)

Para marcas cuya identidad ES el color (Bancolombia, Banco de Bogotá, Nequi) el
archivo es **autónomo**: trae sus `fill` propios y sus `<defs>` con
degradados. El sync lo conserva byte a byte (no convierte colores) y su teja de
catálogo se pinta del color del propio fondo del logo. Reglas duras:

- **El archivo va sin fondo** (ADR 304 D5 y 311 D3). El fondo es lo que solo
  rellena (un cuadrado o un círculo detrás del logo, liso o con degradado): su
  color va en `color`, en `MARCAS` o `BANCOS_CO`; el degradado de las casillas del
  primer uso, en `fondo`. Solo Duolingo llena el cuadro: su dibujo es la cara completa. El logo es lo que identifica la marca (letras, isotipo, curvas) y
  sigue la medida de arriba. Así la teja toma cualquier forma, le puede dar luz
  y la marca se puede usar en grande.
- **Fidelidad absoluta al original,** en el archivo: cero contornos, bordes, sombras, brillos,
  efectos o reinterpretaciones que no estén en el diseño oficial. Si el logo
  necesita contraste con el fondo de la app, se ajusta el **contenedor** (color
  de teja, espacio alrededor), nunca el logo.
- **Todo elemento pintable declara `fill` Y `stroke` explícitos** (aunque sea
  `stroke="none"`). Motivo: la clase CSS `.icon` pone `fill:none` y
  `stroke:currentColor` en el `<svg>` anfitrión y esas propiedades se heredan
  hacia adentro del `<use>`; un elemento sin `stroke` propio recibe un contorno
  fantasma del color `texto` de la teja (así apareció el contorno blanco en
  Banco de Bogotá y el morado que se comía el acento rosa de Nequi, 2026-07-05),
  y uno sin `fill` propio desaparece. El atributo de presentación en el elemento
  gana a la herencia. `sync-sprite.py` y `sprite-sync.test.js` lo verifican.
- **IDs internos con prefijo del slug** (`bbog-g0`...): el sprite es un solo
  documento y dos logos con el mismo id de gradiente se pisarían.

## 7. Exportar desde Adobe Illustrator

**Configuración del documento:** mesa de trabajo de 24×24 px, unidades en px,
"Alinear a retícula de píxel" activo.

**Colores centinela mientras diseñas** (para que el rol de cada elemento sea
inequívoco; BR.2 los convertirá automáticamente, y mientras tanto se ajustan a
mano con la tabla de la sección 5):

| Centinela en Illustrator | Rol | Se convierte en |
|---|---|---|
| Trazo negro `#000000` | Trazo | Elemento sin atributos de color |
| Relleno cian `#00FFFF` | Cuerpo duotono | `fill="currentColor" fill-opacity=".22"` |
| Relleno magenta `#FF00FF` | Chispa | `fill="var(--fk-icon-dot, currentColor)"` |
| Cualquier relleno (solo `logos/`) | Silueta de logo | `fill="currentColor" stroke="none"` |

**Exportación:** Archivo > Exportar > Exportar como... > SVG con:

- Estilo: **Atributos de presentación** (nunca CSS interno ni `<style>`).
- Fuente: convertir a contornos (aunque la regla es no usar texto).
- IDs de objeto: **Mínimo**.
- Decimales: **2**.
- Reducido (minify): ✓. Adaptable (responsive): ✓ (elimina `width`/`height`).

**Entrega el export tal cual sale de Illustrator, sin limpiarlo a mano** (BR.5):
`scripts/sync-sprite.py` normaliza automáticamente antes de validar, y reescribe
el archivo limpio de vuelta en `assets/svg/`:

- Declaración XML, `id="Capa_1"`, `version`, comentario del generador: se quitan.
- `xlink:href` → `href` (namespace `xlink` innecesario).
- `<g>` bare envolviendo los paths (sin `transform`/`class`/`style`): se desenvuelve.
- IDs de degradado por defecto (`linear-gradient`, `linear-gradient1`...): se
  renombran con el nombre del propio archivo como prefijo (`banco-bogota-g0`...).
  Un id ya prefijado a mano queda intacto (idempotente).

Lo que el sync **no** hace por ti, porque es una decisión de diseño:

- **`fill`/`stroke` explícitos en cada elemento pintable** de un logo a color
  (sección 6b): si falta, el sync excluye el recurso con el error puntual, no
  lo adivina.
- **`data-fullcolor="true"`**: marcarlo es tuyo (ver sección 6b vs. silueta
  monocroma de la sección 6).
- **Una `<image>` incrustada** (capa de calco/referencia olvidada): se rechaza
  con un error explicando la causa probable; nunca se borra en silencio.

**Checklist después de exportar** (lo de arriba ya lo resuelve el sync; solo
revisa a mano lo que sigue siendo decisión de diseño):

- [ ] Iconos: trazos desnudos (sin `stroke`, `stroke-width`, `fill="none"`);
      duotono y chispa con sus atributos exactos (sección 5).
- [ ] Logos monocromos: todo `fill="currentColor" stroke="none"`.
- [ ] Logos a color: `data-fullcolor="true"` + `fill`/`stroke` explícitos en
      cada elemento pintable (sección 6b).
- [ ] Sin texto, sin imágenes incrustadas (capas de calco olvidadas).
- [ ] Peso ≤ ~1 KB (los logos de Simple Icons pueden superarlo levemente).

## 8. Plantillas pendientes (`data-placeholder`)

Los archivos con `data-placeholder="true"` en la raíz son **plantillas**: marcan
el recurso que falta diseñar (hoy: ninguna en `logos/`; las ocho que quedan son
las ilustraciones de `ilustraciones/`). El sync de BR.2 los **excluye** del sprite,
así que la app sigue mostrando el fallback sin estados rotos. Para publicar el
recurso real basta sobrescribir el archivo (el atributo desaparece con él).

**Marcas del catálogo sin archivo todavía** (2026-11-15, BR.6b): YouTube Music
y Amazon Music. Están en `MARCAS` con iniciales y no tienen plantilla en `logos/`:
al llegar el vector va como `logos/streaming/<id>.svg` (`youtubemusic`,
`amazonmusic`) y su fila gana `simbolo: 'b-<id>'`.

**Exports de Illustrator en lienzo grande:** el sync exige `viewBox="0 0 24 24"` y
no escala coordenadas. Un export de 1920x1080 o 2500x2500 con clases CSS se
convierte antes de entrar: se escala a 24x24 (logo con la medida de la sección 6, fondo como
`rect` 24x24 si lo trae), se hornean las clases a atributos y se recalculan los
degradados sin `gradientTransform`. Las formas no se redibujan.

## 9. Flujo de trabajo del equipo de diseño

1. **Esteban diseña** el recurso en Illustrator sobre este estándar.
2. **Exporta** con la configuración de la sección 7 y **sobrescribe** el archivo
   en su carpeta (o crea uno nuevo si es un recurso nuevo). El SVG es siempre el
   formato de entrega: es la fuente de verdad y va tal cual a la app.
   *Opcional pero recomendado para logos a color o diseños con matices:* adjuntar
   también un **PNG de referencia** (512×512, exportado desde Illustrator) que
   muestre cómo debe verse el recurso. Ese PNG es la vara contra la que se
   compara el render real de la app en la revisión; habría atrapado de inmediato
   el contorno fantasma de 2026-07-05.
3. **Revisión en pareja (Claude):** cada entrega se audita contra criterios
   fijos antes de entrar a la biblioteca:
   - Legibilidad: ¿se reconoce a 16px sin leer texto? ¿silueta única en la familia?
   - Consistencia: ¿cumple trazo/redondez/duotono/chispa (iconos) o
     silueta fiel monocroma (logos)? ¿peso visual parejo con sus hermanos?
   - Técnica: checklist de la sección 7, complejidad, retícula.
   - Ambos temas: render a los 5 tamaños de verificación en oscuro y claro.
   El resultado es "aprobado" u "observaciones" con propuesta concreta de ajuste.
4. **Integración:** correr el sync (BR.2); si el recurso es nuevo, agregar su
   fila de catálogo (sección 10). Tests verdes, commit, push.
5. **Producción:** bump de `CACHE_NAME` en el release (rutina existente) y
   validación en el celular.

## 10. Agregar un recurso nuevo (recetas)

- **Marca global nueva** (ej. Perplexity): crear `logos/ia/perplexity.svg` +
  1 fila en `MARCAS` (`constants.js`) con `id: 'perplexity'`, aliases, `color`,
  `texto`, `iniciales` y `simbolo: 'b-perplexity'`. Nada más: `resolverMarca()`
  y todas las tejas la reciben solas.
- **Banco/billetera:** crear `logos/bancos/<slug>.svg` + agregar
  `simbolo: 'b-<slug>'` a su fila existente de `BANCOS_CO`. (Ojo: los `id` de
  `BANCOS_CO` son nombres visibles por herencia y viven en datos del usuario;
  el slug del archivo es el id estable nuevo, el campo `simbolo` es el puente.)
- **Categoría nueva:** crear `iconos/categorias/<slug>.svg` + entrada en el
  `CATEGORIA_*_ICONO` correspondiente con `'c-<slug>'`. El guardarraíl TX.4
  avisa si el id no existe en el sprite.
- **Solo se crean archivos para entidades que la app conoce** (catálogos de
  `constants.js`). Un SVG sin fila de catálogo no se usa nunca; primero la fila,
  después (o junto con) el archivo.

## 11. Por qué no hay un `catalog.json`

Los metadatos (nombre visible, aliases, colores, a qué categoría pertenece cada
cosa) **ya viven en `modules/core/constants.js`** (`MARCAS`, `BANCOS_CO`,
`CATEGORIA_*_ICONO`): crear un JSON paralelo sería duplicar la verdad y
desincronizarla. La ruta física se deriva por convención (carpeta + nombre =
prefijo + id), así que no hace falta registrarla en ningún lado. La coherencia
biblioteca ↔ sprite ↔ catálogos la vigilará un test guardarraíl (BR.2), igual
que hoy TX.4 vigila sprite ↔ catálogos.

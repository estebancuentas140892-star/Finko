# Ficha de contexto: la orientación del teléfono

> Revisado: 2026-12-21 (ADR 260).

> Cómo cada lugar del teléfono se explica solo y dice a dónde ir cuando lo que se busca vive en otro (iniciativa ORI.1, [ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md), lienzo "Finko · Orientación, vacíos y Tino (móvil)"). Transversal: cada vacío sigue en la ficha de su sección; acá van las piezas comunes y dónde viven. Reglas de uso en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el banner de escritorio (ADR 016, `ui/proposito.js`, en [`transversal.md`](transversal.md)); las reglas de ancho y letra de los teléfonos ([`telefonos.md`](telefonos.md)); las poses de Tino ([`identidad.md`](identidad.md)).

---

## El (?) y la hoja "¿Para qué sirve?"

- **Objetivo**          : que la explicación de cada lugar quede a un toque, con datos o sin ellos (ADR 215 D2).
- **Estado actual**     : estable. ORI.1 aplicada entera (1a a 1g, 2026-12-04); de los dibujos nuevos de Tino llegaron seis (ORI.2a) y cinco esperan en ORI.2b.
- **Verificado contra** : ADR 260 (2026-12-21), E2E a 320 x 480 que desplaza la hoja hasta el pie. Antes: ORI.1a, capturas a 393 px en los dos temas.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Los lugares, su ruta y su teja | `modules/ui/orientacion.js` | `LUGARES` |
| El texto de cada hoja | `modules/ui/orientacion.js` | `HOJAS_PARA_QUE`, `_GRUPO_AHORRO` |
| El lugar a la vista | `modules/ui/orientacion.js` | `lugarDeHash()`, `tituloParaQue()` |
| La hoja armada | `modules/ui/orientacion.js` | `htmlHojaParaQue()` |
| El (?) de los bloques Gastos y Ahorro | `modules/ui/orientacion.js` | `htmlBotonAyuda()`, usado en `bloque-gastos.js` y `bloque-ahorro.js` |
| El (?) de Movimientos, Calendario, Me deben, Mis cuentas y Análisis | `index.html` | `.section__ayuda` en cada `.section__header` |
| La hoja | `index.html` | `#modal-para-que`, `#para-que-body` |
| Abrir e ir | `modules/ui/orientacion.js` | `initOrientacion()`: `data-action="para-que-sirve"` y `"para-que-ir"` |
| Estilos | `styles/identidad.css` | bloque "ORI.1 (ADR 215)" al final: `.boton-ayuda`, `.para-que__*`, `.puente`, `.ver-para-que` |

**Recursos**: símbolo `i-ayuda` (`assets/svg/iconos/simbolos/ayuda.svg`, al sprite con `scripts/sync-sprite.py`). Tino `explica` de 48 px en la cabecera de la hoja.

**Dependencias y relaciones**: desde el ADR 260 el texto de la hoja es propio y corto (tope de 140 letras y dos "Bueno saber", lo mide `orientacion.test.js`); ya no copia `PROPOSITOS_SECCION`, que sigue siendo el banner de escritorio. La hoja usa `abrirModal`/`cerrarModal` y la cáscara de `ui/hoja-perfil.js`. Sin `data-lugar`, el (?) abre la hoja del hash actual; "Ver para qué sirve" la pide por `data-lugar`.

**Riesgos**: el (?) solo existe bajo 1024px (`display: none` fuera del media query). La hoja tiene tope de alto: lo que se desplaza es `.para-que__body` (ADR 260 D1); quitarle `min-height: 0` u `overflow-y` vuelve a cortar el pie sin scroll. El encabezado de las cinco secciones de Más pasa a columnas explícitas (título, (?), ojo, +): con columnas implícitas la línea de la sección no alcanzaba el ancho.

**Cambios realizados**: 2026-12-21 ADR 260: la hoja se desplaza y es corta; 2026-12-04 ORI.1a: el (?), la hoja y sus piezas (detalle en CHANGELOG).

---

## El puente y la primera visita

- **Objetivo**          : llevar al lugar correcto con una fila punteada (D3) y separar "es la primera vez" de "ya lo conoces y sigue vacío" (D4).
- **Estado actual**     : en uso en Ahorro (ORI.1b), Me deben (ORI.1c), Gastos (ORI.1d) y Movimientos (ORI.1e).
- **Verificado contra** : ORI.1d (2026-12-04), capturas a 393, 360 y 320 px. Antes: ORI.1a, pruebas unitarias.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| El puente | `modules/ui/orientacion.js` | `htmlPuente({ lugar, pregunta, destino, accion, datos })` |
| "Ver para qué sirve" | `modules/ui/orientacion.js` | `htmlVerParaQue(lugar)` |
| Los lugares vistos | `modules/ui/orientacion.js` | `lugaresVistos()`, `esPrimeraVisita()`, `alCambiarDeLugar()` |
| El dato | `modules/core/state.js` | `config.seccionesVistas` (sin bump de esquema) |
| Los puentes de Gastos | `modules/dominio/compromisos/views/lista.js`, `views/formularios.js`, `modules/dominio/presupuesto/view.js` | `_renderVacioFijos()`, `_renderVacioDeudas()`, `renderFormGastoFijo()` (`.gfijo-puente`), la deuda con una persona (`.deuda-puente`), `_renderPonleUnTope(conGastos)` |
| Los puentes que abren otro formulario | `modules/dominio/compromisos/index.js`, `modules/dominio/personales/index.js` | `comp-fijo-a-deuda` (la cuota), `prestamo-desde-deuda` (el nombre) |
| La dirección del dinero | `compromisos/views/formularios.js`, `personales/view.js` | `.deuda-direccion` ("Tú le debes a esta persona", "Esta persona te debe") |

**Riesgos**: `esPrimeraVisita()` anota y guarda solo si el lugar está a la vista, y sigue diciendo "primera" mientras no te vayas (un repintado no cambia la pantalla). El `hashchange` de `initOrientacion()` es el que la suelta. En un formulario de preguntas en papel, lo que no es la pregunta a la vista se esconde en `.papel-teclado` (`captura.css`, capa posterior a `identidad.css`): `.deuda-direccion` y `.deuda-puente` están exentas allí, y `identidad.css` decide cuándo se ven.

**Cambios realizados**: 2026-12-04 ORI.1d: los puentes de Gastos y la dirección del dinero; 2026-12-04 ORI.1a: las piezas (detalle en CHANGELOG).

---

## El vacío corto

- **Objetivo**          : que el vacío de cada lugar sea Tino, una frase de propósito y la acción, sin desplazar con la letra al 115 % (D1, D6). Tino va grande, detrás de la tarjeta ([ADR 328](../DECISIONS/328-tino-detras-del-cuadro.md)).
- **Estado actual**     : estable. Fondo, Reservas, Metas e Inversión desde ORI.1b; Mis cuentas y Me deben desde ORI.1c; Más, Movimientos, Calendario y Análisis desde ORI.1e; Deudas y Fijos con la letra grande desde ORI.1g.
- **Verificado contra** : ORI.1g (2026-12-04), pase de medidas de los trece vacíos a 320, 360, 393 y 430 px con la letra al 100, 115 y 130 %: la acción queda sobre la barra en los 156 casos. Antes: ORI.1e, 1c y 1b.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| El vacío | `modules/ui/orientacion.js` | `htmlVacioCorto()`, `_botonVacio()` |
| Fondo | `modules/dominio/ahorro/view.js` | `_vacioTelefono()` (los niveles en `.vacio-fondo__niveles`) |
| Reservas | `modules/dominio/apartados/view.js` | `_vacioTelefono()` |
| Metas | `modules/dominio/metas/view.js` | `_vacioTelefono()` |
| Inversión | `modules/dominio/inversiones/view.js` | `_vacioTelefono()` |
| Mis cuentas, suelto y sin botón | `modules/dominio/tesoreria/views/cuentas.js` | `_vacioTelefono()`, `_TIPOS_VACIO` (las tejas en `.vacio-cuentas`) |
| Me deben (no es vacío corto: el vale y Tino) | `modules/dominio/personales/view.js` | `_renderEmptyState()`, `.medeben-vacio__dibujo` |
| Movimientos (con su puente a Mis cuentas) | `modules/dominio/movimientos/view.js` | `_vacioTelefono()` (`.mov-vacio--telefono`) |
| Calendario, la semana de hoy | `modules/dominio/agenda/telefono.js` | `_htmlVacio()`, `_htmlSemanaVacia()` (`.cal-mes--semana`) |
| Análisis | `modules/dominio/analisis/telefono.js` | `_htmlNuncaGastos()` (pose `grafica`), `_htmlSinGastos()` |
| Para qué sirve cada parte: Más y el buscador ([ADR 273](../DECISIONS/273-ubicarse-mas-y-buscar.md)) | `modules/infra/partes.js`, `modules/ui/menu-mas.js`, `modules/ui/buscar.js` | `PARTES` (`para`), `lineasMas()`, `htmlFichas()` |
| Deudas y Fijos con la letra grande (ORI.1g) | `styles/identidad.css` | contenedores `deudasv` (16.5em y 14.5em) y `fijos` (19em y 15em) |
| Las poses de cada lugar y sus interinas | `modules/infra/ilustraciones.js` | `POSE_TINO_INTERINA` (`anota`, `separa`, `factura`, `ataja` y las de ORI.1b a 1e) |
| Estilos | `styles/identidad.css` | `.vacio-corto*`, contenedor `vacio` |

**Riesgos**: cada vista elige el vacío corto con `matchMedia` al pintar y se repinta al cruzar 1024px; llamar `htmlVacioCorto()` en escritorio anotaría la visita. Con `.vacio-corto` en la sección, `[id^="proposito-"]` se esconde bajo 1024px: una sección migrada no necesita tocar `renderBannerProposito`. Los tamaños de Tino van por consulta de contenedor en em (`vacio`): la letra grande cuenta como ancho menos. Sin `primaria` no hay botón y la acción va en `pie`; `suelto` quita la tarjeta y deja a Tino en 48 donde el vacío con tarjeta lo saca. Me deben pinta su vacío en los dos anchos y el CSS elige: no anota visita. Movimientos y Análisis bajan a Tino a 64 px con el contenedor `consulta` (17em): sin eso, a 320 px con la letra al 130 % la acción queda bajo la barra. La línea de propósito de Más va en el mismo `.mas-tile__estado` que la de estado: `--proposito` le deja dos renglones; la hoja a 360 px no debe pasar de 444 px.

**Cambios realizados**: 2026-12-04 ORI.1g: Deudas y Fijos con la letra grande, las poses que cuentan su lugar; 2026-12-04 ORI.1e: Más, Movimientos, Calendario y Análisis; 2026-12-04 ORI.1c: Mis cuentas y Me deben; 2026-12-04 ORI.1b: los cuatro vacíos de Ahorro (detalle en CHANGELOG).

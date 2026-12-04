# Ficha de contexto: la orientación del teléfono

> Revisado: 2026-12-04.

> Cómo cada lugar del teléfono se explica solo y dice a dónde ir cuando lo que se busca vive en otro (iniciativa ORI.1, [ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md), lienzo "Finko · Orientación, vacíos y Tino (móvil)"). Transversal: cada vacío sigue en la ficha de su sección; acá van las piezas comunes y dónde viven. Reglas de uso en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el banner de escritorio (ADR 016, `ui/proposito.js`, en [`transversal.md`](transversal.md)); las reglas de ancho y letra de los teléfonos ([`telefonos.md`](telefonos.md)); las poses de Tino ([`identidad.md`](identidad.md)).

---

## El (?) y la hoja "¿Para qué sirve?"

- **Objetivo**          : que la explicación de cada lugar quede a un toque, con datos o sin ellos (ADR 215 D2).
- **Estado actual**     : en evolución (ORI.1, siguen ORI.1b a 1g).
- **Verificado contra** : ORI.1a (2026-12-04, ADR 215), capturas a 393 px en los dos temas.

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

**Dependencias y relaciones**: el texto de diez lugares sale de `PROPOSITOS_SECCION` (`ui/proposito.js`); las pruebas comparan uno con otro para que no se separen. La hoja usa `abrirModal`/`cerrarModal` y la cáscara de `ui/hoja-perfil.js`. Sin `data-lugar`, el (?) abre la hoja del hash actual; "Ver para qué sirve" la pide por `data-lugar`.

**Riesgos**: el (?) solo existe bajo 1024px (`display: none` fuera del media query). El encabezado de las cinco secciones de Más pasa a columnas explícitas (título, (?), ojo, +): con columnas implícitas la línea de la sección no alcanzaba el ancho.

**Cambios realizados**: 2026-12-04 ORI.1a: el (?), la hoja y sus piezas (detalle en CHANGELOG).

---

## El puente y la primera visita

- **Objetivo**          : llevar al lugar correcto con una fila punteada (D3) y separar "es la primera vez" de "ya lo conoces y sigue vacío" (D4).
- **Estado actual**     : piezas listas en ORI.1a; los vacíos que las usan llegan con ORI.1b a 1e.
- **Verificado contra** : ORI.1a (2026-12-04), pruebas unitarias.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| El puente | `modules/ui/orientacion.js` | `htmlPuente({ lugar, pregunta, destino, accion, datos })` |
| "Ver para qué sirve" | `modules/ui/orientacion.js` | `htmlVerParaQue(lugar)` |
| Los lugares vistos | `modules/ui/orientacion.js` | `lugaresVistos()`, `esPrimeraVisita()`, `alCambiarDeLugar()` |
| El dato | `modules/core/state.js` | `config.seccionesVistas` (sin bump de esquema) |

**Riesgos**: `esPrimeraVisita()` anota y guarda solo si el lugar está a la vista, y sigue diciendo "primera" mientras no te vayas (un repintado no cambia la pantalla). El `hashchange` de `initOrientacion()` es el que la suelta.

**Cambios pendientes**: ningún vacío llama todavía a `esPrimeraVisita()` (ORI.1b).

**Cambios realizados**: 2026-12-04 ORI.1a: las piezas (detalle en CHANGELOG).

# Ficha de contexto: Inicio, Gastos y Movimientos en todos los teléfonos

> Revisado: 2026-12-25 (casos al límite).

> Cómo se adaptan las pantallas del teléfono al ancho, al alto y a la letra del sistema (iniciativa TEL.1, [ADR 199](../DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md)). Transversal a Inicio, Gastos y Movimientos: cada sección sigue en su ficha ([`inicio.md`](inicio.md), [`gastos.md`](gastos.md), [`movimientos.md`](movimientos.md)); acá van las reglas comunes y dónde viven. Reglas de uso en [`README.md`](README.md).
>
> **Qué NO buscar acá:** las opciones de las hojas de Gastos en una línea (GAS.16, en `gastos.md`); las zonas de toque y el contraste de las hojas (GAS.17, en `gastos.md`).

---

## Las reglas de adaptación

- **Objetivo**          : que nada se corte, se parta ni se salga en ningún teléfono de 320 a 440 px, con la letra del sistema al 100, 115 y 130 %.
- **Estado actual**     : TEL.1 aplicada entera (TEL.1a a 1c, el lienzo "en todos los teléfonos").
- **Verificado contra** : TXT.1 (2026-12-22, SW v1038).

**Reglas** (ADR 199): el contenido decide (CSS intrínseco); un texto baja de línea antes que achicarse; solo las cifras grandes se achican, de a 1 px y hasta 16 ([ADR 306](../DECISIONS/306-los-casos-al-limite.md) D2); ninguna palabra se parte (`overflow-wrap: normal`; un enlace o código de más de 20 letras sí, con `.fila__nombre--enlace`) y no hay puntos salvo en la barra de pasos; la letra de 22 px o más crece como mucho 15 %; zona de toque de 44 y 8 px entre controles con efectos distintos.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Zonas seguras con nombre, zona de toque y fin de las listas | `styles/tokens.css` | `--fk-zona-*`, `--fk-toque`, `--fk-fin-de-lista` |
| Filas de Día a día y Movimientos (el monto baja a su renglón) | `styles/responsive.css` | `.list-item--detalle .list-item__body` |
| Fijos: monto y "Pagar" juntos a la derecha | `modules/dominio/compromisos/views/lista.js`, `styles/identidad.css` | `.deuda-card__fin` |
| "Esta semana" y "Atención hoy" | `styles/responsive.css`, `styles/identidad.css` | `.esta-semana__fila`, `#sec-dash .fila-atencion__textos` |
| Deudas y Límites | `styles/identidad.css` | `.deuda-inv__top`, `.limite-fila--estado` |
| Leyenda de la tarjeta | `styles/identidad.css` | `.hero-gastos__leyenda` |
| Barra de abajo en cinco columnas, "Registrar" del ancho de su texto | `styles/identidad.css`, sección 10 | `.sidebar__nav > .nav-group:first-child > [role="group"]` |
| Saludo y nombre de Inicio | `styles/responsive.css` | `#sec-dash .perfil-inicio__nombre` |
| La letra del sistema a 1 rem | `index.html` | `<meta name="text-scale">` |
| Pestañas de Gastos y Ahorro en un riel de una fila (ORI.1g; antes, dos pares) | `modules/ui/shell.js`, `styles/identidad.css` | `ajustarRieles()`, `.bloque-tabs[data-sigue]` |
| Columnas por la palabra más larga (empresas, entidades) | `modules/ui/tejas.js`, `styles/components/captura.css` | `[data-tejas]`, `--palabra-larga` |
| Días del mes de 44 | `modules/ui/preguntas.js`, `styles/components/captura.css` | `.dias` (contenedor), `.dias__rejilla` |
| Cifras que caben con su ojo | `modules/infra/cifra-que-cabe.js`, `styles/tokens.css` | `[data-cabe]`, `data-cabe-final`, `--fk-cifra-*` |
| Hojas fuera de la isla; tinta sobre el rojo | `styles/tokens.css`, `styles/themes.css` | `--fk-hoja-arriba`, `--fk-on-danger` |
| Frenos del toque y "Guardar dos veces" | `modules/ui/toque.js` | `vigilarToques` (`nuevaPantalla`), `vigilarEnvios` |
| El aviso que espera | `modules/ui/toast.js`, `styles/components/nudges.css` | `pausar` / `seguir` |
| Texto de ayuda corto | `modules/ui/placeholder.js` | `data-placeholder-largo`, `data-placeholder-corto` |

**Cómo se prueba**: `tests/e2e/telefonos.test.js` recorre Inicio, las cuatro pestañas de Gastos y Movimientos en cinco combinaciones de tamaño y letra (raíz a 16, 18,4 y 20,8 px) y mide cada palabra con un Range: más de un rectángulo es una palabra partida; un rectángulo fuera de su caja o de la pantalla, un texto que se sale. Suma pestañas, cifras, entidades, días, hojas (la isla se simula con `--fk-zona-arriba`), teclas, ficha, búsqueda, tinta y un temblor con toques de dedo (`hasTouch`). Unitarias: `toque.test.js` (frenos con tiempo falso) y `toast-pausa.test.js`.

**Riesgos**
- Medir texto metiendo spans fuerza un reflujo por palabra y retrasa la pantalla: usar `measureText` de un lienzo (así miden `tejas.js` y `placeholder.js`).
- Los frenos del toque solo miran `pointerType` touch o pen: una prueba con mouse no los ve; la E2E del temblor usa `hasTouch` y `touchscreen.tap`.
- Un `min-width: 0` heredado en la columna de textos vuelve a dejar que la palabra se parta (pasó en Fijos: `.deuda-card__info` de `domain.css`). La columna de textos va con `min-width: auto`.
- Un texto con `white-space: nowrap` dentro de una celda del bento ensancha la portada entera (el mínimo de la columna es el de su contenido).
- El riel se ajusta al entrar a la sección, al cambiar el ancho y cuando una pestaña cambia de ancho (`ResizeObserver`): la fuente que llega tarde o la letra del sistema que cambia no disparan `resize`.
- `reset.css` deja `touch-action: pan-x pan-y` en `<html>` y `ui/sin-zoom.js` cancela el pellizco de Safari: la página no se amplía con los dedos (ADR 249).
- La cifra de la fila flota: `overflow-wrap: break-word` en todo nombre parte palabras comunes a su lado; por eso solo lo lleva el que trae un enlace (`traeEnlaceLargo()`, clase `--enlace`).
- `reset.css` deja `overflow-wrap: break-word` en párrafos: solo parte una palabra si su caja es más angosta que ella, así que basta con que la caja no baje de su palabra más larga.

**Cambios realizados**
- 2026-12-25 BUG-066 y BUG-067: los casos al límite en toda la app, y "Nuevo ingreso" se desliza en un teléfono bajito.
- 2026-12-22 TXT.1: un enlace largo baja de renglón en Día a día, Movimientos y la factura del gasto.
- 2026-12-20 ADR 249: sin pellizco ni doble toque para ampliar ([ADR 249](../DECISIONS/249-la-pantalla-no-se-agranda-con-los-dedos.md)).
- 2026-11-25 TEL.1a: filas, leyenda, barra de abajo y saludo sin puntos ni palabras partidas ([ADR 199](../DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D2 a D4).
- 2026-11-25 TEL.1b: `text-scale`, pestañas en pares, tejas por la palabra más larga, días de 44 y cifras que caben ([ADR 199](../DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D1, D5 a D10).
- 2026-12-04 ORI.1g: las pestañas pasan del 2 x 2 a un riel de una fila con la activa a la vista ([ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D6); `problemas()` de la E2E no cuenta como fuera lo que queda a la derecha del riel.
- 2026-11-25 TEL.1c: hojas fuera de la isla, teclas, papelera a 8 de la ✕, toques con frenos, aviso que espera, búsqueda corta, nombres y tinta sobre el rojo ([ADR 199](../DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D11 a D19).

**Cambios pendientes**
- Confirmar en el Redmi al 115 % que la letra del sistema llega a 1 rem con `text-scale` (D1).
- Un recorrido con TalkBack y con un iPhone instalado (la isla y el indicador de verdad).

---

## Casos al límite

- **Objetivo**          : que nada se corte, se monte ni empuje un botón cuando alguien pega un nombre larguísimo o escribe un valor exagerado. Vale para toda la app (regla del usuario, 2026-12-25).
- **Estado actual**     : aplicada en el teléfono, en las 16 pantallas y en lo que se abre desde ellas ([ADR 306](../DECISIONS/306-los-casos-al-limite.md)). El computador, no: BUG-068 ([`BUGS.md`](../BUGS.md)).
- **Verificado contra** : BUG-066, SW v1085, 2026-12-25.

**La regla**

| Caso | Qué pasa |
|---|---|
| Nombre de la persona, hasta 60 letras (`maxlength`) | Se ve completo y baja los renglones que necesite, sin puntos ([ADR 199](../DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D2) |
| Una palabra pegada de más de 20 letras | Se parte al llegar al borde. Es la única que puede |
| Nombre al lado de una cifra, un botón o el ojo | Nunca los tapa ni los empuja: si no caben juntos, la cifra baja a su renglón |
| Nombre dentro de una ficha | La ficha ocupa todo el renglón y crece hacia abajo |
| Valor de hasta 12 cifras (`DIGITOS_MAX`) | Cabe en un renglón, sin tocar el ojo ni el borde. La cifra grande se achica; la de una pieza no: la pieza ocupa todo el ancho |
| Barra o porcentaje | La barra no se sale aunque el límite se pase por mucho. Menos de 1 % dice "menos del 1 %" |
| Lista | Vacía, con una sola cosa y con treinta |
| Otros nombres | De una letra, con emojis y vacío ("Sin nombre"). Un valor de $0 |

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Cifra grande que se achica | `modules/infra/cifra-que-cabe.js` | `[data-cabe]`, `.papel__monto` |
| Pareja de fichas: dos por renglón o una debajo de otra | `modules/infra/utils.js` | `juntasSegun()`, `pideTodoElRenglon()` |
| "menos del 1 %" | `modules/infra/utils.js` | `parteEnPorciento()` |
| Iniciales que no parten un emoji | `modules/infra/render.js` | `inicialesDe()` |
| Datos de prueba y cómo se mide | `tests/e2e/helpers/limite.js` | `semillaAlLimite()`, `semillaRara()`, `problemasAlLimite()` |

**Datos de prueba,** siempre los mismos: `supermercadolaeconomiadelbarriosanantoniodepaduasucursal2026`, "Mantenimiento general de la motocicleta de mi hermana mayor" y $999.999.999.999.

**Cómo se prueba**: `tests/e2e/telefonos.test.js`, "casos al límite", siembra esos datos en todo lo que se puede anotar y recorre las 16 pantallas en los tres niveles, a 320, 360 y 393 px, y las ventanas que abre cada una a 320. Una pantalla nueva se agrega a `TODAS`.

**Riesgos**

- Una fila en flex baja su cifra si el nombre tiene `min-width: min-content`. Un nombre pegado la ensancharía: lleva también un `max-width` definido, que le pone techo a ese mínimo.
- Las fichas de "¿Con qué pagaste?" y otras cuadrículas van a un solo ancho si **alguna** no cabe: así todas quedan iguales.

---

## Cada dato en su sitio (SIT.1, ADR 202)

- **Objetivo**          : que cada dato tenga su renglón y su lugar en Inicio y Gastos del teléfono: las unidades no se parten, la cifra se queda arriba a la derecha y el nombre usa todo el ancho desde su segundo renglón.
- **Estado actual**     : SIT.1 aplicada entera (SIT.1a a 1d, el lienzo "cada dato en su sitio"). Los chips de categoría se quedaron (Esteban, 2026-11-26) hasta GAS.18, que los quitó de Día a día ([ADR 205](../DECISIONS/205-dia-a-dia-sin-filtro-y-el-ojo-junto-a-la-lupa.md)). SIT.2 (ADR 203, lo esencial en la fila) aplicada entera: SIT.2a a 2c.
- **Verificado contra** : MOV.5 (2026-11-27).

**Reglas** (R93 en `DESIGN_SYSTEM.md`): un dato por renglón; `.fk-unidad` no se parte; palabras en vez de " · "; la cifra flota arriba a la derecha antes del nombre en el DOM; nombres con `pretty`, titulares con `.fk-balance`.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| La fila de dato | `styles/identidad.css` (sección "Cada dato en su sitio") | `.fila__texto`, `.fila__der`, `.fila__cifra`, `.fila__nombre`, `.fila__estado`, `.fila__dato` |
| Unidades y balance (solo teléfono) | `styles/utils.css` | `.fk-unidad`, `.fk-balance` |
| La fila del gasto en el teléfono | `modules/dominio/gastos/view.js` | `_renderGastoItem(..., telefono)`, `textosFilaGasto` (`clasificacion`, `cuenta`) |
| El renglón de la cuenta (Día a día y Movimientos) | `modules/infra/cuenta-helper.js` | `htmlRenglonCuenta(c, { clase })` |
| La fila de Movimientos en el teléfono (MOV.5, ADR 204) | `modules/dominio/movimientos/view.js` | `_renderMovimientoItem` (`_enTelefono()`), `_datosTelefono` |
| Encabezado del día, lectura del mes y su vacío | `modules/dominio/gastos/view.js` | `complementoDiaGastos`, `_comparacionTelefono`, `_lecturaTelefono`, `_renderDiaNuevo` |
| Fila de Fijos y Por pagar, tarjeta de deuda, Entidades y personas | `modules/dominio/compromisos/views/lista.js` | `_renderFila` (`pagos`), `_metaDeuda` (renglones), `_proximaCuota`, `_renderFilaInventario` |
| Tarjetas de Fijos y Deudas | `modules/dominio/compromisos/views/hero.js` | `.hero-compromisos__linea--par` |
| Aviso de Tino en Deudas | `modules/dominio/compromisos/views/estrategia.js`, `logic/motor-deudas.js` | `htmlEntradaPlanSalida({ sugerencia })`, `analizarDeudas().crecen` |
| Fila de Atención hoy, "N pagos más" y Novedades | `modules/ui/atencion-hoy.js` | `_piezasFila`, `_htmlMas`, `_htmlFila`, `_htmlDetalle`, `_unidades` |
| Esta semana y sus totales | `modules/dominio/compromisos/views/dashboard.js` | `_filaSemana` (`.esta-semana__cuando--manana`, `.esta-semana__lector`), `.esta-semana__par` |
| Lista de bancos de la banda | `modules/infra/render.js` | `_filasCuentas` (`.hero-inicio__cuenta--fila`) |
| Fila de límite, "Sin límite" y la tarjeta de Límites | `modules/dominio/presupuesto/view.js` | `_renderFilaEstado` (`.lim-par`), `_renderHeroLimites` |
| Tu plan sin datos (solo teléfono) | `modules/dominio/presupuesto/view.js` | `_renderFranjaPlan` (`.plan-franja__vacio`) |
| Ficha del gasto | `modules/dominio/gastos/telefono.js` | `_fechaLargaGasto`, `.ficha__pista`, "Pagado con" (`.recibo__tipo`) |
| Vacíos de Inicio | `modules/ui/atencion-hoy.js`, `dashboard.js`, `index.html`, `infra/fila-pago.js` | `.atencion-hoy__ok--fila`, `_htmlSemanaSinPagos`, `.hero-guia__bienvenida--fila`, `diaDelProximo` |
| Tejas de Fijos la primera vez | `compromisos/views/lista.js` | `data-tejas=".fijos-vacio__nombre"`, `vigilarTejas` |

**Cómo se prueba**: `tests/e2e/cada-dato.test.js` (escenario largo del lienzo, cinco anchos por tres tamaños de letra): ninguna unidad, cifra ni estado en dos renglones, nada con " · ", el nombre en 2 renglones desde 360 y 3 a 320, la cifra en el primer renglón del nombre, nada con puntos suspensivos ni `hyphens: auto`. `SECCIONES` crece con cada rebanada.

**Riesgos**
- La vista decide la fila por ancho al pintar (como el pliegue por semanas): girar de escritorio a teléfono sin repintar deja la fila de escritorio hasta la siguiente acción.
- A 320 con la letra al 130 % una primera palabra larga no cabe junto a la cifra: el nombre empieza debajo (aceptado en el ADR 202).

**Cambios realizados**
- 2026-11-26 SIT.1a: fila del gasto, encabezado del día, tarjeta del mes y su vacío, sin guiones ([ADR 202](../DECISIONS/202-cada-dato-en-su-sitio.md) D1 a D5).
- 2026-11-26 SIT.1b: Fijos, Atención hoy y Deudas con la fila de dato; el aviso de Tino en lista (D6).
- 2026-11-26 SIT.1c: Esta semana, Novedades y la lista de bancos (D7).
- 2026-11-26 SIT.1d: Límites, ficha del gasto y los vacíos; cierra SIT.1 (D8 y D9).
- 2026-11-27 SIT.2a: lo esencial en la fila de Día a día, "Pagar" de 30 px y la factura del gasto ([ADR 203](../DECISIONS/203-lo-esencial-en-la-fila-el-resto-en-la-factura.md) D1 a D4).
- 2026-11-27 SIT.2b: Fijos sin "N pagos de $X", Deudas sin entidad ni día, total sin barra vacía y la factura del fijo (D5 a D7).
- 2026-11-27 SIT.2c: "N pagos más por $X" en un renglón, Esta semana con teja de 44 y totales en línea, Tu plan sin datos en una fila; cierra SIT.2 (D8 y D9).
- 2026-11-27 MOV.5: Movimientos con la fila de Día a día en el teléfono ([ADR 204](../DECISIONS/204-movimientos-con-la-fila-de-dia-a-dia.md)); `cada-dato.test.js` suma la sección.

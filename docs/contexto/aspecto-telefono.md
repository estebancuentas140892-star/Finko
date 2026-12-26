# Ficha de contexto: El aspecto del teléfono

> Revisado: 2026-12-25.

> La letra, la portada de color, la hoja, las tarjetas y los botones del celular ([ADR 285](../DECISIONS/285-el-aspecto-del-telefono.md) y [301](../DECISIONS/301-el-estilo-nuevo.md)).
>
> **Qué NO buscar acá:** qué muestra cada sección (su ficha); el computador y el niño, que no cambian.

- **Objetivo**       : que Finko se vea moderno sin perder rapidez ni contraste.
- **Estado actual**  : aplicado bajo 1024 px en Inicio, Gastos (cuatro pestañas), Más, Buscar, Registrar y Primer uso. La letra, las tarjetas y la barra, en todo el teléfono.
- **Verificado contra**: ASP.4 (2026-12-25, SW v1083).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Todo el aspecto | `styles/aspecto.css` | capa `aspecto`, después de todas las secciones; índice en su cabecera |
| Los colores | `--fk-portada-*`, `--fk-raya-*`, `--fk-ini-*` | `tokens.css` (oscuro) y `themes.css` (claro) |
| La letra | `--fk-font-telefono` (`tokens.css`), `assets/fonts/onest-variable.woff2` | `aspecto.css` la pone en las tres variables de letra |
| La forma de tarjetas y fichas | `--fk-forma-pieza`, `-compacta`, `-ficha`, `-icono` | al principio de `aspecto.css`; ninguna tarjeta escribe su medida |
| Las puntas según el lugar | clases `juntas`, `juntas-en-dos`, `alternan` y `alternan-sueltos`, en el contenedor | sección 1b de `aspecto.css` ([301](../DECISIONS/301-el-estilo-nuevo.md) D2) |
| La forma de cada ícono y cada logo de una lista | `--fk-forma-icono` y `--forma-logo`, según cuántos hay | misma sección; un logo solo, sin lista, lleva las cuatro esquinas iguales |
| El color de un logo | `fondo` en `BANCOS_CO` y `fondoDeMarca()` (`infra/marcas.js`) | el archivo del banco no trae fondo ([304](../DECISIONS/304-la-portada-de-inicio-verde-noche.md) D5) |
| La portada de Inicio | `--fk-barra-1` a `-3`, los de la barra | termina con la misma curva y la misma línea de la barra (`--barra-curva`), sin la hoja que sube ([308](../DECISIONS/308-el-total-y-lo-que-puedes-gastar.md) D4). `--fk-portada-inicio-1` y `-2` siguen en el primer uso y en la barra del sistema |
| La forma de cada casilla de marcar | clases `casillas` (la lista), `casilla` y `casilla--derecha` | misma sección; solo cuenta quien trae casilla. Sin lista, sale la forma de una sola |
| El primer uso en el teléfono | sección 11 de `aspecto.css` | `primer-uso.css` lo comparte con el computador |
| La hoja que sube | `--fk-ini-hoja`, `-ficha` y `-suave` | en oscuro, un tono más clara que la página |
| El aviso de lo que pasó | `modules/ui/toast.js`, sección 4b de `aspecto.css` | `detalle` recibe una lista: un dato por línea |
| Cuánto detalle lleva el equipo | `modules/infra/equipo.js`, `data-detalle` en `<html>`, `styles/a11y.css` | completo para todos; sencillo con 3 GB o menos ([313](../DECISIONS/313-completo-y-sencillo.md) D4) |
| Qué bloque dibuja la portada | clase `.portada` | el último bloque de arriba de cada sección |
| El color de la barra del sistema | `modules/ui/shell.js` | `sincronizarColorBarra()`; una pantalla completa lo pide con la clase `con-portada` |

**Poner la portada en otra sección**: dar `--portada-1` y `--portada-2` a la sección, `isolation: isolate`, y la clase `.portada` al último bloque de arriba. Se ajusta con `--portada-aire` (espacio antes de la hoja), `--hojas-suben` y `--degrada-antes`.

**Riesgos**

- No terminar un selector en `:is(…)`, `*` o `:not(…)`: se compara con toda la página y costó un 35 % más de estilo.
- Nunca `:is(.lista > :nth-child(6), …)`: con un hijo contado por dentro, Chrome 159 dejaba invisible una hoja recién abierta. Va la lista de selectores, sin el `:is()`. Lo cuida `estilos-rapidos.test.js`.
- Ningún `:has()` cuelga de `html`, `body`, `.app-shell` ni `#main-content`: cada toque recalculaba la página entera ([ADR 313](../DECISIONS/313-completo-y-sencillo.md) D1). Lo cuida `estilos-rapidos.test.js`.
- Un `:nth-child(n of …)` o un `:has()` también se compara con toda la página si no lleva primero algo que lo descarte (`:is(.alternan > *)…`). Se mide abriendo un formulario grande: `perf:fluidez` no pasa por ahí.
- axe no ve el degradado. Un color nuevo se agrega a `tests/unit/portadas.test.js`.
- Las reglas llevan `body:not(.kid)`: el niño tiene su propia piel.
- Los colores de tarjeta e ícono son degradados: van en `background`, nunca en `color` ni en `border-color`.
- Una lista nueva de fichas lleva su clase (`juntas`…). Sin ella, cada ficha sale toda redonda, como si estuviera sola.
- `juntas-en-dos` necesita que el ancho en que pasa a una columna esté en la sección 1b: si cambia la cuadrícula, cambia allá también. Se revisa de 320 a 430 px y con la letra al 130 %, no solo en 393: con un ancho mal puesto, dos fichas quedan con las esquinas de una sola columna.
- El ícono de una lista nueva solo cambia de forma si el contenedor lleva `alternan` o `juntas`, y usa `border-radius: var(--fk-forma-icono)`.
- La barra de abajo ([ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md)): lo que mide sale de `--barra-alto`, y de ahí el final de las listas y la altura de los avisos. Un ícono nuevo en ella se dibuja aparte (`assets/svg/iconos/secciones/barra-*.svg`), solo en línea, y entra con `.nav-item__trazo`. La marca cuenta con cinco puestos iguales.
- La hoja no es un elemento: es el fondo de la página. Lo que siga a la portada no debe llevar un fondo de lado a lado hasta pasar la curva.

**Pendiente**

- Ahorro, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes, cuando estén dibujadas.
- Verlo en un iPhone y un Android reales.

**Cambios realizados**

- 2026-12-25 PERF.20 (ADR 313): un toque ya no recalcula la página entera; el diseño sencillo, en equipos con poca memoria.
- 2026-12-25 ASP.7 (ADR 308): la parte de arriba de Inicio, con el verde y el metal de la barra.
- 2026-12-25 ASP.6 (ADR 307): íconos de metal, una moneda para Registrar y la marca que se desliza a la ventana abierta.
- 2026-12-25 ASP.5 (ADR 305): la barra de abajo de borde a borde, en verde noche, con lo abierto en dorado y el + en crema.
- 2026-12-25 ASP.4 (ADR 304): Inicio en verde noche; los logos sobre el color de su marca y con la forma de su lugar.
- 2026-12-24 ASP.2 (ADR 301): una sola letra, tarjetas blancas, íconos sobre degradado, la barra que flota, las puntas según el lugar, las casillas según cuántas hay y el primer uso a toda la pantalla.
- 2026-12-23: Límites deja el color de Día a día y usa el suyo.
- 2026-12-23 ASP.1 (ADR 285): portada, hoja, botones y Deudas corta en Principiante.

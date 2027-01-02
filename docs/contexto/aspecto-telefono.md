# Ficha de contexto: El aspecto del teléfono

> Revisado: 2026-12-31.

> La letra, la portada de color, la hoja, las tarjetas y los botones del celular ([ADR 285](../DECISIONS/285-el-aspecto-del-telefono.md) y [301](../DECISIONS/301-el-estilo-nuevo.md)).
>
> **Qué NO buscar acá:** qué muestra cada sección (su ficha); el computador y el niño, que no cambian.

- **Objetivo**       : que Finko se vea moderno sin perder rapidez ni contraste.
- **Estado actual**  : aplicado bajo 1024 px. La portada, la letra, las tarjetas y la barra, en todas las secciones; por dentro, en Inicio, Gastos, Más, Buscar, Registrar y Primer uso.
- **Verificado contra**: PI.7 (2026-12-31, SW v1197).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Todo el aspecto | `styles/aspecto.css` | capa `aspecto`, después de todas las secciones; índice en su cabecera |
| Los colores | `--fk-portada-*`, `--fk-raya-*`, `--fk-ini-*` | `tokens.css` (oscuro) y `themes.css` (claro) |
| El tema oscuro | `styles/oscuro.css`, última en la capa `aspecto`, espejo de `claro.css` | azul de fondo y piedra en tarjetas ([405](../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md)); solo el teléfono, sin el niño |
| La letra | `--fk-font-telefono` (`tokens.css`), `assets/fonts/onest-variable.woff2` | `aspecto.css` la pone en las tres variables de letra |
| La forma de tarjetas y fichas | `--fk-forma-pieza`, `-compacta`, `-ficha`, `-icono` | al principio de `aspecto.css`; ninguna tarjeta escribe su medida |
| Las puntas según el lugar | clases `juntas`, `juntas-en-dos`, `alternan` y `alternan-sueltos`, en el contenedor | sección 1b de `aspecto.css` ([301](../DECISIONS/301-el-estilo-nuevo.md) D2) |
| La forma de cada ícono y cada logo de una lista | `--fk-forma-icono` y `--forma-logo`, según cuántos hay | misma sección; un logo solo, sin lista, lleva las cuatro esquinas iguales |
| El color de un logo | `fondo` en `BANCOS_CO` y `fondoDeMarca()` (`infra/marcas.js`) | el archivo del banco no trae fondo ([304](../DECISIONS/304-la-portada-de-inicio-verde-noche.md) D5) |
| La portada de Inicio | `--fk-barra-1` a `-3` | un verde uniforme; la barra va en `--fk-barra-metal-*` ([330](../DECISIONS/330-la-barra-de-abajo-en-metal.md)); la curva y la línea son las de todas ([321](../DECISIONS/321-la-parte-de-arriba-como-inicio.md), [308](../DECISIONS/308-el-total-y-lo-que-puedes-gastar.md) D4). `--fk-portada-inicio-1` y `-2` siguen en el primer uso y en la barra del sistema |
| La forma de cada casilla de marcar | clases `casillas` (la lista), `casilla` y `casilla--derecha` | misma sección; solo cuenta quien trae casilla. Sin lista, sale la forma de una sola |
| El primer uso en el teléfono | sección 11 de `aspecto.css` | `primer-uso.css` lo comparte con el computador. En los celulares bajitos, Tino va grande o no sale ([ADR 386](../DECISIONS/386-tino-grande-o-no-sale-en-los-pequenos.md)). "¿Cómo te llamas?" del adulto va en `nombre.css` (colores `--fk-nom-*`), con su paisaje (`assets/paisaje/`), Tino en dos capas de fondo por tema (`assets/tino/tino-balcon-*.webp`), la mano que señala la casilla y, con el teclado abierto, sin Tino ([407](../DECISIONS/407-decir-tu-nombre-en-la-app.md)). "¿Cuánto tienes?" va en `valor.css` (colores `--fk-val-*`): comparte el marco de `nombre.css` con la clase `pu--paisaje`, y las teclas van encima, sin fondo ([408](../DECISIONS/408-cuanto-tienes-en-la-app.md)). "Anota dónde está tu dinero" son tarjetas que se voltean: `tarjetas-de-lugares.css` (colores `--fk-tar-*`), `lugares.js` y `tarjetas-lugares.js`, con ese mismo marco; las medidas salen de `--t`, `--alto` y `--logo` ([411](../DECISIONS/411-anotar-el-dinero-con-tarjetas.md)). La letra la acomodan `_acomodarNombre()`, `_acomodarSaludo()` y `_acomodarGusto()` en `onboarding.js`. `saludo.css` lleva lo del computador. El tema de quien llega lo pone `ponerTemaDeLlegada()` en `shell.js`; la del niño, no ([388](../DECISIONS/388-tino-saluda-de-cerca.md)). Inicio sin cuentas va en `carriel.css`, con los lugares en `.pu-sitio`. Al registrar sin cuentas salen las mismas tarjetas, con otro título |
| La hoja que sube | `--fk-ini-hoja`, `-ficha` y `-suave` | en oscuro, un tono más clara que la página |
| El aviso de lo que pasó | `modules/ui/toast.js`, sección 4b de `aspecto.css` | `detalle` recibe una lista: un dato por línea. `lugar` (una cuenta) lo pinta con su logo y su color, con `coloresDelLugar()` de `infra/bancos.js` ([ADR 391](../DECISIONS/391-el-aviso-del-color-del-lugar.md)). Va arriba en algunas ventanas del +: ahí espera debajo de la barra, para no tapar volver ni cerrar (`entrada.css`) |
| Cuánto detalle lleva el equipo | `modules/infra/equipo.js`, `data-detalle` en `<html>`, `styles/a11y.css` | completo para todos; sencillo con 3 GB o menos ([313](../DECISIONS/313-completo-y-sencillo.md) D4) |
| La placa de pestañas de Gastos y Ahorro | `.bloque-tabs` en `styles/piezas-metal.css`, `--fk-metal-placa*` | pegada al borde de arriba y por encima de la luz de `.section::before` ([335](../DECISIONS/335-arriba-sin-nombre-y-en-placa.md)) |
| El ojo junto a la cifra | `htmlOjoTarjeta(oculto, 'ojo-cifra')`, `.cifra-y-ojo` | si se repinta al tocarlo, con `repintarConElOjo()`; sin cifra, el ojo sigue junto al nombre |
| Qué bloque dibuja la portada | clase `.portada` | el último bloque de arriba de cada sección |
| Botones, ventanas que suben y lo que tapa el teclado | `styles/botones-y-ventanas.css`, `--fk-metal-rojo`, `--fk-ventana*` | va después de `aspecto.css`, en su misma capa ([344](../DECISIONS/344-botones-dorados-y-ventanas-de-finko.md)) |
| El color de la franja de la hora | `modules/ui/franja.js`, `--franja` en la sección 2 de `aspecto.css` | es también el de la primera línea de la portada o la placa ([342](../DECISIONS/342-la-franja-del-celular-es-finko.md)); una pantalla completa lo pide con la clase `con-portada` |

**Poner la portada en otra sección**: darle `--portada-1` y `--portada-2`, y la clase `.portada` al último bloque de arriba. Se ajusta con `--portada-aire` (cuánto baja del bloque). El color es `--portada-color`, siempre de izquierda a derecha y a todo el ancho: si cambia hacia abajo, aparece una línea entre un bloque y otro. Si el nombre y la cifra van en bloques separados, los dos la llevan y el de más abajo tapa al otro.

**Riesgos**

- No terminar un selector en `:is(…)`, `*` o `:not(…)`: se compara con toda la página y costó un 35 % más de estilo.
- Ningún `:has()` cuelga de `html`, `body`, `.app-shell` ni `#main-content`: cada toque recalculaba la página entera ([ADR 313](../DECISIONS/313-completo-y-sencillo.md) D1). Lo cuida `estilos-rapidos.test.js`.
- Un `:nth-child(n of …)` o un `:has()` también se compara con toda la página si no lleva primero algo que lo descarte (`:is(.alternan > *)…`). Se mide abriendo un formulario grande: `perf:fluidez` no pasa por ahí.
- axe no ve el degradado. Un color nuevo se agrega a `tests/unit/portadas.test.js`.
- Las reglas llevan `body:not(.kid)`: el niño tiene su propia piel.
- Los colores de tarjeta e ícono son degradados: van en `background`, nunca en `color` ni en `border-color`.
- Una lista nueva de fichas lleva su clase (`juntas`…). Sin ella, cada ficha sale toda redonda, como si estuviera sola.
- `juntas-en-dos` necesita que el ancho en que pasa a una columna esté en la sección 1b: si cambia la cuadrícula, cambia allá también. Se revisa de 320 a 430 px y con la letra al 130 %, no solo en 393: con un ancho mal puesto, dos fichas quedan con las esquinas de una sola columna.
- El ícono de una lista nueva solo cambia de forma si el contenedor lleva `alternan` o `juntas`, y usa `border-radius: var(--fk-forma-icono)`.
- La barra de abajo ([ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md)): lo que mide sale de `--barra-alto`, y de ahí el final de las listas y la altura de los avisos. Un ícono nuevo en ella se dibuja aparte (`assets/svg/iconos/secciones/barra-*.svg`), solo en línea, y entra con `.nav-item__trazo`. La marca cuenta con cinco puestos iguales.
- Una animación o un `z-index` en un bloque con `.portada` la pone encima de lo que sigue. Por eso el encabezado va sin su animación de entrada.

- Las tarjetas de los lugares se montan una sobre otra: una pieza nueva sobre ellas necesita que `.tl-pista` siga con `isolation`, o queda debajo y no se puede tocar.
- Una cara de tarjeta va con `overflow: clip`: con `hidden`, el campo enfocado la corría por dentro.

**Pendiente**

- La separación sin línea dorada y el celular acostado (405, D3 a D7) en lo que falta, con los PR 308 y 281.
- Ahorro, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes por dentro, cuando estén dibujadas.
- Verlo en un iPhone y un Android reales.

**Cambios realizados**

- 2027-01-02 PI.11 (ADR 411): "Anota dónde está tu dinero" con tarjetas; salen los seis lugares, la lista de bancos y "¿Dónde más tienes?".
- 2027-01-01 PI.10 (ADR 410): "¿Dónde tienes tu dinero?" en Inicio, con Tino y el carriel vacío.
- 2027-01-01 PI.9 (ADR 409): "Anota dónde está tu dinero", con la frase en dos líneas y los lugares sin casilla.
- 2027-01-01 PI.8 (ADR 408): "¿Cuánto tienes?" con las teclas en relieve, y el logo sin cuadro.
- 2026-12-31 PI.7 (ADR 407): "Decir tu nombre" en franjas, con el sol y la luna.
- 2026-12-31 ASP.21 (ADR 406): el fondo de día pasa de verde claro a crema con durazno, y lo blanco a marfil.
- 2026-12-31 OSC.1 (ADR 405): el tema oscuro "Azul y piedra".
- 2026-12-27 ASP.20 (ADR 360): fondo verde claro parejo (`--fondo` en `styles/claro.css`), plata sin filo, sello sobre metal y el fondo en una línea que compara.
- 2026-12-27 CON.4 (ADR 371): la línea del fondo usa los colores de "Por qué te lo decimos" (`--cons-*`); sobre un botón va en su placa.
- 2026-12-27 ASP.19 (ADR 357): el tema claro con luces verdes (`styles/claro.css`), la plata blanca y el valor con luz.
- 2026-12-27 ASP.18 (ADR 354): "Tu CDT" dice cuánto recibes, y los botones de Inicio van en metal.
- 2026-12-27 ASP.17 (ADR 352): Registrar es una tecla, los íconos de abajo con grosor y los botones de arriba del mismo ancho.
- 2026-12-27 ASP.16 (ADR 350): piezas de color sin línea, un metal para cada cosa que hace un botón y "Este pago usa tu fondo" en piezas.
- 2026-12-27 ASP.15 (ADR 349): el aviso de un pago en piezas que encajan; en claro, el borde y la sombra de los logos son de su propio color.
- 2026-12-27 ASP.14 (ADR 344): botones dorados, ventanas con filo, logo sin cuadro y globo de Tino.
- 2026-12-27 ASP.13 (ADR 342): la franja de la hora, del color de lo que tiene debajo.
- 2026-12-27 ASP.12 (ADR 335): sin nombre ni lupa arriba, las pestañas en placa y el ojo junto a la cifra.
- 2026-12-27 ASP.11 (ADR 331): la parte de arriba con la luz de metal de los botones, en `.section::before`.
- 2026-12-27 ASP.10 (ADR 330): la barra de abajo en metal, con filo dorado e íconos con volumen.
- 2026-12-26 ASP.9 (ADR 321): un solo color continuo en cada portada, sin la línea bajo las pestañas.
- 2026-12-26 ASP.8 (ADR 321): todas las portadas como Inicio, sin la figura blanca.
- 2026-12-25 PERF.20 (ADR 313): un toque ya no recalcula la página entera; el diseño sencillo, en equipos con poca memoria.
- 2026-12-25 ASP.7 (ADR 308): la parte de arriba de Inicio, con el verde y el metal de la barra.
- 2026-12-25 ASP.6 (ADR 307): íconos de metal, una moneda para Registrar y la marca que se desliza a la ventana abierta.
- 2026-12-25 ASP.5 (ADR 305): la barra de abajo de borde a borde, en verde noche, con lo abierto en dorado y el + en crema.
- 2026-12-25 ASP.4 (ADR 304): Inicio en verde noche; los logos sobre el color de su marca y con la forma de su lugar.
- 2026-12-24 ASP.2 (ADR 301): una sola letra, tarjetas blancas, íconos sobre degradado, la barra que flota, las puntas según el lugar, las casillas según cuántas hay y el primer uso a toda la pantalla.
- 2026-12-23: Límites deja el color de Día a día y usa el suyo.
- 2026-12-23 ASP.1 (ADR 285): portada, hoja, botones y Deudas corta en Principiante.

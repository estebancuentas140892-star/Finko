# Changelog - Finko Claude

> Revisado: 2026-12-27.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

### style(iconos): ICO.8, las categorías con grosor · 2026-12-27

SW v1148. [ADR 353](DECISIONS/353-las-categorias-con-grosor.md), ficha [categorias](contexto/categorias.md).

- `node scripts/metal-iconos.js` escribe también `modules/infra/cantos.js`: al llegar un dibujo o cambiar un color, se corre igual que antes.
- Un dibujo que deja un vacío por fuera entra solo a `CALADOS` y usa filtro en vez de `box-shadow`.
- El banco de un gasto va junto al valor (`.dia-gasto__banco`), ya no en la esquina del dibujo.
- `--canto-alto` es el grosor: 3px donde llena su cuadro, 2 en las fichas y 1,5 en los pequeños.
- `pnpm capturas` abre el buscador desde Más: en Inicio ya no está.

### fix(inicio): TIN.17, Inicio sin cuentas, fijo y completo · 2026-12-27

SW v1147. [ADR 359](DECISIONS/359-inicio-sin-cuentas-queda-fijo.md).

- `#sec-dash` con `data-llegada` "lugares" o "empezar" va fijo sobre la barra (`aspecto.css`, sección 11); salen las medidas con `dvh`.
- La ventana de los lugares ya no sube como hoja: el valor queda a la vista con el teclado abierto.

### feat(inicio): CON.2, "Guarda para una emergencia" muestra cuánto te queda · 2026-12-27

SW v1146. [ADR 358](DECISIONS/358-guardar-muestra-lo-que-te-queda.md), ficha [consejos](contexto/consejos.md).

- Un consejo puede traer `porcion: { parte, de }`: `htmlCosa()` pinta la barra y pone en negrita la cifra del dato.
- El título ya no lleva el valor: el botón lo dice con `largo`, menos con el ojo cerrado.

### style(aspecto): ASP.19, el tema claro con luz y "Te faltan" de un toque · 2026-12-27

SW v1145. [ADR 357](DECISIONS/357-el-tema-claro-con-luz-y-la-ventana-de-un-valor.md), fichas [aspecto-telefono](contexto/aspecto-telefono.md) e [inicio](contexto/inicio.md).

- `styles/claro.css` va de última en la capa `aspecto`. La luz de la página es un `::before` fijo del `body`; por eso `.app-shell` queda sin fondo en claro.
- Un botón de plata toma su sombra de `--metal-borde`: la blanca necesita filo, y los demás metales no.
- `opcionesParaPagar()` da `usa` y `queda`, y ya no recibe `vencido`. El plan se guarda con `inicio-plan-elegir`.
- `ajustarBarraDelFondo()` mide con la ventana abierta: antes de abrirla todo mide cero.

### fix(primer-uso): TIN.16, el logo y el nombre, al centro de su cuadro · 2026-12-27

SW v1144. [ADR 355](DECISIONS/355-los-cuadros-de-los-bancos-parejos.md) D7.

- Los tres "Banco..." llevan `cuadro` de un renglón y `aria-label` con el nombre completo; sale el espacio reservado de `.pu-otros`.

### style(marcas): TIN.15, los logos del mismo tamaño a la vista · 2026-12-27

SW v1143. [ADR 356](DECISIONS/356-los-logos-del-mismo-tamano-a-la-vista.md).

- `_ESCALA` (`infra/marcas.js`) se recalcula para todas las marcas: cuenta también cuánto pinta el dibujo. Sin medida propia, 0,74.
- "Otro" lleva el +, y `htmlCuadroOtro()` ya no recibe `dibujo`.

### style(primer-uso): TIN.14, los cuadros de los bancos, parejos · 2026-12-27

SW v1142. [ADR 355](DECISIONS/355-los-cuadros-de-los-bancos-parejos.md).

- `OTROS_LUGARES` lleva `cuadro`: cómo se lee en el cuadro, sin tocar el nombre de la cuenta. Un banco nuevo de dos renglones va con los otros.
- "Otro" sale de `htmlCuadroOtro()` (`infra/cuadros.js`), también en Fijos y Deudas vacíos.

### feat(anotar): VOZ.3, la factura de papel térmico · 2026-12-27

SW v1141. [ADR 347](DECISIONS/347-la-factura-de-papel-termico.md), ficha [anotar](contexto/anotar.md).

- Todo va en la factura: `htmlRenglones()` pinta también lo que falta, y salen `htmlPorLlenar()` y `htmlLoQueFalta()`.
- "¿Qué es?" pasa a Corregir, en seis cuadros. "Puedes decir" muestra dónde queda cada frase.
- Tokens `--fk-tiquete-*`; DM Mono se carga solo para la factura.

### style(inicio): ASP.18, la inversión dice cuánto recibes y los botones van en metal · 2026-12-27

SW v1140. [ADR 354](DECISIONS/354-la-inversion-dice-cuanto-recibes.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- `.res-boton` ya no lee `--tono` ni `--sello`: el que deja como está es de plata y el de en medio lleva `data-metal="acero"`.
- `cuidadosDeHoy` da `monto` y `cerca` para una inversión. El calendario conserva su texto.

### style(aspecto): ASP.17, la barra con relieve y los botones de arriba parejos · 2026-12-27

SW v1139. [ADR 352](DECISIONS/352-la-barra-con-relieve-y-la-placa-pareja.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- El reparto parejo es solo CSS (`--parte-ancho`): `shell.js` ya no escribe `data-filas`.
- La tecla de Registrar sale unos 5 px por encima de la barra; la prueba que lo prohibía ahora pide que salga menos de 8.

### style(primer-uso): TIN.13, la pantalla del nombre en piezas que encajan · 2026-12-27

SW v1138. [ADR 351](DECISIONS/351-la-pantalla-del-nombre-en-piezas.md).

- El reparto vive en `.pu--nombre`, con `--pu-curva` y `--pu-punta`; "¿Dónde tienes tu dinero?" no cambia.
- Colores: `--fk-pieza-nombre`, `--fk-pieza-escribir`, `--fk-pieza-suave`, `--fk-aceptar-*` y `--fk-aceptado*`.

### style(aspecto): ASP.16, piezas de color y botones que se aprietan · 2026-12-27

SW v1137. [ADR 350](DECISIONS/350-piezas-de-color-y-botones-que-se-aprietan.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Aceptar y continuar pasan del dorado al esmeralda: el oro queda para el + y para dónde estás.
- El metal de un botón se pide con `data-metal` (`cobre`, `acero`, `rojo`); sin nada, es de plata. En claro la plata es oscura.
- Un par de botones al pie de una ventana va en `.ano-dias`, el que resuelve de segundo: ahí toma solo la forma.
- Arreglado: cinco textos de color con poco contraste en las ventanas verdes, y "Siguiente" que se veía dorado sin haber escrito.
- La letra sobre lo elegido usa `--fk-tinta-elegida`: `--fk-bg-surface` cambia dentro de una ventana.

### style(primer-uso): TIN.12, aceptar los términos es una pieza que se toca completa · 2026-12-27

SW v1136. [ADR 348](DECISIONS/348-tino-saluda-sin-cuadro.md) D5 y D6.

- `.pu-aceptar` lleva solo el consentimiento; los documentos van en `.pu-leer`, fuera del `label`. Sus colores: `--fk-aceptar*` y `--fk-aceptado*`.
- El aviso reemplaza el texto de la pieza: conserva el id `onboarding-falta-casilla`.

### style(primer-uso): TIN.11, Tino saluda sin cuadro · 2026-12-27

SW v1135. [ADR 348](DECISIONS/348-tino-saluda-sin-cuadro.md).

- Con `data-teclado`, la casilla queda transparente y no con `display: none`: tiene que poder recibir el foco, que es lo que baja el teclado.
- El aviso del nombre reemplaza al rótulo y el campo no cambia de alto.

### style(aspecto): ASP.15, el aviso de un pago y los logos en claro · 2026-12-27

SW v1134. [ADR 349](DECISIONS/349-el-aviso-de-un-pago-y-los-logos-en-claro.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- `mostrarToast()` acepta `cifras`; quien avise de un pago las pide a `cifrasDelPago()` y no escribe el párrafo.
- El color de los logos en claro sale de `--marca-hondo`: una marca nueva lo toma sola.

### feat(inicio): INI.16, la tarjeta de un pago con el color de su sección · 2026-12-27

SW v1133. [ADR 345](DECISIONS/345-la-tarjeta-de-un-pago.md), ficha [por-resolver](contexto/por-resolver.md).

- El nombre de la sección queda `sr-only`: el filo y el ícono no dicen nada a un lector de pantalla.
- El trazo de Davivienda y Daviplata se cambia en `assets/svg/logos/bancos/` y en el sprite.

### style(aspecto): ASP.14, botones dorados y ventanas de Finko · 2026-12-27

SW v1133. [ADR 344](DECISIONS/344-botones-dorados-y-ventanas-de-finko.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Todo vive en `styles/botones-y-ventanas.css`; salen `--fk-pz-boton` y `--fk-pz-boton-tinta`.
- Arreglado: al bajar el teclado ya no se asoma la barra de abajo.

### fix(primer-uso): TIN.10, bajar el dedo no se salta el nombre · 2026-12-27

SW v1132. [ADR 346](DECISIONS/346-la-pantalla-del-nombre-queda-fija.md), D5.

- La primera vez es bloqueante mientras está abierta: el gesto de bajar, Escape y el atrás ya no la cierran.
- `data-atras` deja que una hoja bloqueante reciba el atrás del sistema para devolver un paso.

### feat(anotar): VOZ.2, solo para hablar, y corregir lo que oyó · 2026-12-27

SW v1131. [ADR 338](DECISIONS/338-la-persona-enciende-el-microfono.md) D7 y D8, ficha [anotar](contexto/anotar.md).

- La ventana de hablar queda sin el valor ni "Mejor lo escribo"; una flecha vuelve a las otras formas.
- "Finko oyó", sobre la factura, se toca para corregir la frase. Corregirla reemplaza lo cambiado a mano, salvo la factura adjunta.
- La factura de lo que se dijo cabe sin deslizar: qué es (gasto, ingreso) se cambia en ella misma (D9).

### fix(primer-uso): TIN.9, la pantalla del nombre queda fija · 2026-12-27

SW v1130. [ADR 346](DECISIONS/346-la-pantalla-del-nombre-queda-fija.md).

- La página de atrás no se mueve mientras se pregunta, y el fondo cubre toda la pantalla aunque el teclado achique la ventana.
- Sin `--fk-vv-alto`, `html[data-teclado]` ya no hace desaparecer ninguna ventana.

### fix(primer-uso): TIN.8, a Tino se le ven la cara y las manos · 2026-12-27

SW v1129. [ADR 343](DECISIONS/343-a-tino-se-le-ven-la-cara-y-las-manos.md).

- Su ancho sale del espacio que deja el cuadro (`container-type: size`), no del alto de la pantalla.
- 393 x 787 queda como medida fija en `primer-uso.test.js`, con tres tamaños de letra.

### style(portadas): ASP.13, la franja del celular es parte de Finko · 2026-12-27

SW v1127. [ADR 342](DECISIONS/342-la-franja-del-celular-es-finko.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- `ui/franja.js` sale de `shell.js` y lee `--franja`, registrada con `@property`: sin eso, un `color-mix()` llega como texto.
- Abrir y cerrar una mini-hoja también avisa con `modal:cambio`.

### feat(inicio): REG.3, "Qué bueno verte" vuelve hasta ponerse al día · 2026-12-27

SW v1126. [ADR 341](DECISIONS/341-que-bueno-verte-hasta-ponerse-al-dia.md), ficha [regreso](contexto/regreso.md).

- `config.regresoDesde` guarda desde cuándo falta ponerse al día; `null` es terminado y ausente es alguien de antes, que la vuelve a ver.

### feat(compromisos): TAR.1, la tarjeta de crédito empieza en $0 · 2026-12-27

SW v1125. [ADR 340](DECISIONS/340-la-tarjeta-empieza-en-cero.md), ficha [deudas](contexto/deudas.md).

- `tarjetaEnCero()` (`infra/interes-deuda.js`) decide en toda la app qué tarjeta no es deuda. `empiezaADeber()` mueve `fechaInicio` al mes siguiente con la primera compra o avance: sin eso, los días de pago viejos salían vencidos.
- `ui/agregar-tarjeta.js` abre el alta sobre el + y devuelve la tarjeta creada; el gasto a medias no se toca.

### feat(anotar): VOZ.1, empezar y terminar de hablar · 2026-12-27

SW v1124. [ADR 338](DECISIONS/338-la-persona-enciende-el-microfono.md), ficha [anotar](contexto/anotar.md).

- "Hablar" espera a "Empezar a hablar": antes encendía el micrófono al abrir.
- Una pausa ya no corta la frase, tampoco en el computador. Se apaga sola tras 20 segundos sin oír nada.

### feat(inicio): REG.2, "Qué bueno verte" en una ventana · 2026-12-27

SW v1122. [ADR 337](DECISIONS/337-que-bueno-verte-en-una-ventana.md), ficha [regreso](contexto/regreso.md).

- Sale del arranque (`_gatesTrasCandado()`), antes que los débitos automáticos, y se salta sola con otra ventana abierta.
- La tarjeta de Inicio queda solo para seguir una hoja empezada. `regresoVisto` se guarda al abrir la ventana, no al cerrarla.

### feat(identidad): TIN.7, un Tino para cada categoría · 2026-12-27

SW v1121. [ADR 339](DECISIONS/339-un-tino-para-cada-categoria.md), ficha [identidad](contexto/identidad.md).

- En Día a día, Tino se asoma en la hoja de Mercado, Restaurantes, Café, Antojos y Cuidado personal.
- Al terminar una deuda, lanza un avioncito.
- Bus, taxi y apps, en SW v1123. En v1128, la ventana hace el corte de Tino y la baranda llega hasta arriba.

### style(portadas): ASP.12, arriba sin nombre y en placa · 2026-12-27

SW v1120. [ADR 335](DECISIONS/335-arriba-sin-nombre-y-en-placa.md), fichas [aspecto-telefono](contexto/aspecto-telefono.md) y [orientacion](contexto/orientacion.md).

- El ojo va dentro de lo que se repinta: `repintarConElOjo()` le devuelve el foco, que antes no se perdía porque vivía en el encabezado.
- En Metas y Reservas el ojo se cerraba y los montos seguían a la vista: faltaba registrar su repintado en `renderAll()`.
- La cifra y su ojo van en `.cifra-y-ojo` cuando hay más texto en la tarjeta; sin eso, con la letra grande se montaban.
- "¿Cómo funciona?" es un solo botón por sección, puesto por `ponerComoFunciona()`: una sección nueva lo recibe sola si está en `LUGARES`.

### style(identidad): TIN.6, Tino escucha y cierra el carriel · 2026-12-27

SW v1119. [ADR 336](DECISIONS/336-tino-en-buscar-y-en-el-lector.md) D6 y D7.

- Dos dibujos nuevos: `oreja`, donde Finko escucha, y `cierra`, en Límites vacía.
- Al hablar, lo último que se dijo queda a la vista también en un teléfono bajito.

### style(identidad): TIN.5, Tino en Buscar y en el lector · 2026-12-27

SW v1118. [ADR 336](DECISIONS/336-tino-en-buscar-y-en-el-lector.md), ficha [identidad](contexto/identidad.md).

- Cuatro dibujos nuevos: `carriel`, `foto`, `enredado` y `despertando` (este, para "Qué bueno verte").
- El lector pone sus textos y botones en un cuadro, `.escaner__cuadro`.

### style(identidad): TIN.4, Tino asomado, celebra y con catalejo · 2026-12-27

SW v1117. [ADR 332](DECISIONS/332-tino-asomado-en-las-hojas.md), ficha [identidad](contexto/identidad.md).

- Cinco dibujos nuevos: `asomado`, `festeja`, `catalejo`, `grafica` y `piensa`. Metas y Análisis ya no usan una pose prestada.
- En "¿Para qué sirve?", las ayudas y Novedades, Tino se asoma por encima de la hoja.
- "Ya estás al día" y "Esto lo hiciste muy bien" llevan a Tino detrás del cuadro.
- En el teléfono, el plan de deudas lleva a Tino pensando por encima de la hoja.

### fix(deudas): DEU.5, la tarjeta no se agrega en Deudas · 2026-12-27

SW v1116. [ADR 334](DECISIONS/334-la-tarjeta-no-se-agrega-en-deudas.md), ficha [deudas-telefono](contexto/deudas-telefono.md).

- Sale de los cuadros y del + de Deudas. Dicha por voz o texto se sigue entendiendo.
- Entra Cooperativa, que abre una deuda con entidad y pregunta el nombre.

### style(inicio): INI.15, los grupos en cuadros de metal · 2026-12-27

SW v1116. [ADR 333](DECISIONS/333-los-grupos-de-inicio-en-metal.md), ficha [inicio](contexto/inicio.md).

- Urgente, Pendientes y Consejos usan los mismos cuadros de Día a día. Suben al borde de la portada solo si no hay nada antes.
- En 320 px con la letra grande siguen en un renglón; los de Día a día, no.

### style(portadas): ASP.11, la parte de arriba en metal · 2026-12-27

SW v1115. [ADR 331](DECISIONS/331-la-parte-de-arriba-en-metal.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Las luces van en `.section::before`, encima de todo: ese pseudo-elemento ya no está libre, y `.section` ahora es `position: relative` en el teléfono.
- En Gastos la sombra de abajo es más suave, para que no se vea un corte bajo las pestañas al bajar.

### style(identidad): TIN.3, Tino detrás del cuadro · 2026-12-27

SW v1114. [ADR 328](DECISIONS/328-tino-detras-del-cuadro.md), fichas [orientacion](contexto/orientacion.md) e [identidad](contexto/identidad.md).

- En los vacíos de Movimientos, Fondo, Reservas, Metas, Inversión y Análisis, Tino sale grande y el cuadro le tapa las patas. Mide según el alto del teléfono, y el botón sigue a la vista.
- Análisis vacío en Principiante mostraba dos Tinos: queda uno.
- Lo que falta dibujar, con su prompt: [`dibujos-de-tino.md`](relevo/dibujos-de-tino.md).

### style(barra): ASP.10, la barra de abajo en metal · 2026-12-27

SW v1113. [ADR 330](DECISIONS/330-la-barra-de-abajo-en-metal.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Los íconos de la barra usan degradados propios: los de siempre también pintan los sellos, los cuadros y las portadas.
- En un celular sencillo van sin sombras.
- Deudas vacía tiene seis cuadros iguales. "Un almacén" abre una compra a cuotas y pregunta el nombre, sin pasar por la lista de bancos.

### style(gastos): FIJ.8, Fijos y Deudas vacíos, en cuadros · 2026-12-27

SW v1112. [ADR 329](DECISIONS/329-para-empezar-en-cuadros.md), fichas [fijos-telefono](contexto/fijos-telefono.md) y [deudas-telefono](contexto/deudas-telefono.md).

- Por dónde empezar va en los cuadros de los bancos; "Otro pago" y "Otra deuda" son el último y reemplazan al botón verde.
- Fijos ya no promete un recordatorio: dice que el pago se verá en Inicio cuando se acerque la fecha.
- En un celular de hasta 760 px de alto los cuadros son más bajos, para que quepan sin mover la pantalla.

### style(gastos): DIA.4, la barra de metal y los cuadros sobre el borde · 2026-12-27

SW v1111. [ADR 327](DECISIONS/327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md), ficha [dia-a-dia](contexto/dia-a-dia.md).

- La barra cambia a la vez en Gastos y en Ahorro. Con la letra grande va en dos renglones, sin achicarse.
- En qué se va dice la categoría con más gasto, en vez de cuántas categorías hay. La frase que explica cada cuadro sale solo la primera vez.
- La lista de gastos ya no escribe la categoría si su dibujo la dice (`categoriaALaVista()`); en Otros y en las propias, sí. Va igual en los tres niveles y en Movimientos.
- Los cuadros de los bancos: Efectivo salía con dos puntas, porque la regla de dos columnas pesaba más que la de tres. Ahora manda el orden (`:where()`), con una prueba de uno a nueve cuadros.
- `infra/cuadros.js` y `styles/piezas-metal.css` son la pieza que usará Fijos. Por dentro, Fijos no cambió.

### feat(registrar): MANO.7, la factura se va llenando · 2026-12-27

SW v1110. [ADR 326](DECISIONS/326-la-factura-se-va-llenando.md), fichas [mano](contexto/mano.md) y [anotar](contexto/anotar.md).

- Cada dato que se escoge entra como un renglón. Lo que falta espera sobre Guardar y su botón se va al llenarlo.
- La misma pieza para gasto e ingreso a mano, por voz, por mensaje y por foto. En el + de Inicio, también préstamo, transferencia y retiro.
- El número, el NIT y los impuestos de una factura leída se ven desde Intermedio; antes, solo en Avanzado y sin el NIT.

### style(tino): TIN.2, Tino con luz, volumen y pelaje · 2026-12-27

SW v1109. [ADR 325](DECISIONS/325-tino-con-luz-volumen-y-pelaje.md), ficha [identidad](contexto/identidad.md).

- Las 20 poses se ven con relieve y pelo, en toda la app y en el perfil del niño. La forma, la pose y los colores son los del dibujo del usuario.
- El SVG sigue siendo el original: `scripts/tino.mjs` saca de él la imagen. Un dibujo nuevo pasa por ahí y sale igual a los demás.
- Las líneas oscuras son las que separan las partes: un dibujo nuevo sin contorno saldría casi plano.

### style(primer-uso): "¿Dónde tienes tu dinero?" como la pantalla del nombre · 2026-12-27

SW v1108. [ADR 324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md) D10, ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Tino pregunta con la libreta en la mano, y la pregunta y los bancos van en un cuadro que lo tapa de la cintura. La misma pieza sirve en la primera vez y en Inicio sin cuentas.
- Al tocar un banco sigue la pantalla compacta: con el teclado abierto no cabe Tino.

### style(categorias): ICO.8, los dibujos nuevos de cinco categorías · 2026-12-27

- El usuario cambió Mercado (una bolsa), Restaurantes, Cuidado personal y Salud, y dibujó Tecnología. Van tal como los hizo, sobre el mismo metal.
- En Restaurantes, el espacio entre la pizza y su pedazo queda vacío, como en el dibujo.
- Faltan Antojos, Familia y Otros ([plan](relevo/iconos-propios.md)).

### style(primer-uso): los cuadros de los bancos, parejos · 2026-12-27

SW v1106. [ADR 324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md) D8, ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Todos miden igual, también junto a un nombre de dos renglones: Nu ya no se ve aplastado. El logo y el nombre van juntos en el centro del cuadro.
- En "Otro lugar" y en Inicio recién llegado van de a tres y no se estiran. "Escribir otro" es el noveno cuadro, y caben todos sin bajar.

### feat(registrar): MANO.6, Registrar y la primera vez con el estilo de Inicio · 2026-12-27

SW v1102. [ADR 324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md), fichas [mano](contexto/mano.md), [anotar](contexto/anotar.md) y [aspecto-telefono](contexto/aspecto-telefono.md).

- El +: ejemplos de qué decir arriba, los campos en medio y, abajo, Hablar y Leer documento con el mismo peso, más Mensaje y Escribir. Las mismas formas en Inicio recién llegado.
- Retiro sale de Transferencia y es el quinto tipo. La categoría se escoge junto a "¿En qué fue?", sin escribir.
- Solo Inicio pregunta qué se va a anotar: Ahorro y Me deben ya preguntan lo suyo. En el computador, "Registrar" no se repite junto al botón de la sección.
- La primera vez: Tino saluda por el nombre, y los bancos van grandes, con su metal y las puntas de los cuadros.

### style(marcas): ICO.7, los logos vivos y el metal en las categorías de Fijos · 2026-12-27

SW v1100. [ADR 323](DECISIONS/323-los-logos-vivos-y-el-metal-en-fijos.md), fichas [sistema-visual](contexto/sistema-visual.md) y [categorias](contexto/categorias.md).

- Bancos, servicios, suscripciones y seguros: cada logo en su color, con menos sombra. Los oscuros, como Nequi y Vanti, ya no se ven negros. Las marcas negras siguen negras y las blancas no cambian.
- Las 18 categorías que solo están en Fijos llevan el metal, cada una con su color, mientras llega su dibujo.

### style(categorias): ICO.6, los íconos propios, más vivos y con filo de luz · 2026-12-26

SW v1100. [ADR 322](DECISIONS/322-el-metal-de-los-bancos-en-los-iconos-propios.md) D1, ficha [categorias](contexto/categorias.md). Categorías y Más: el mismo metal con colores más vivos, casi sin sombra, y un filo de luz junto a cada línea negra.

### style(aspecto): ICO.5, el metal de los bancos en los íconos propios, y el ojo con el $ · 2026-12-26

SW v1099. [ADR 322](DECISIONS/322-el-metal-de-los-bancos-en-los-iconos-propios.md), fichas [categorias](contexto/categorias.md) y [sistema-visual](contexto/sistema-visual.md).

- Categorías y Más: el metal de su color con las líneas en negro, igual en claro y en oscuro. Antes, en claro, parecían el negativo de una foto.
- Antojos, Familia, Tecnología y Otros estrenan el mismo cuadro mientras llega su dibujo.
- El ojo que tapa los valores lleva un $ en lugar del iris, en todas las secciones. El de la contraseña sigue igual.

### style(aspecto): ASP.9, la portada de un solo color · 2026-12-26

SW v1098. [ADR 321](DECISIONS/321-la-parte-de-arriba-como-inicio.md) D2, ficha [aspecto-telefono](contexto/aspecto-telefono.md). Solo el teléfono. El degradado va de izquierda a derecha en el nombre, las pestañas y la cifra: antes oscurecía hacia abajo y se veía una línea bajo las pestañas.

### style(categorias): ICO.4, el dibujo de Mascotas · 2026-12-26

SW v1097. [ADR 319](DECISIONS/319-los-iconos-propios-y-moto-aparte-de-carro.md), ficha [categorias](contexto/categorias.md). Mascotas estrena el dibujo del usuario. Faltan cuatro categorías: Antojos, Familia, Tecnología y Otros.

### style(aspecto): ASP.8, la parte de arriba de cada sección, como la de Inicio · 2026-12-26

SW v1096. [ADR 321](DECISIONS/321-la-parte-de-arriba-como-inicio.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md). Solo el teléfono.

- Salen la figura blanca translúcida de las portadas y los aros de las tarjetas verdes.
- Las quince ventanas abren igual: su color liso, la curva de la barra y todo a la izquierda. El dorado es más claro que el de Inicio porque aquel no se lee sobre naranja ni amarillo.
- En Mis cuentas y Calendario la cifra pasa a la portada. El encabezado va sin su animación de entrada: con ella tapaba la cifra.
- Las pestañas de Ahorro ya no se deslizan con la letra grande: quedan dos y dos, como las de Gastos.

### style(aspecto): ICO.3, los dibujos del usuario tal como los hizo · 2026-12-26

SW v1095. [ADR 318](DECISIONS/318-la-barra-con-los-iconos-llenos.md) D3, ficha [sistema-visual](contexto/sistema-visual.md).

- La barra lleva sus dibujos completos en Gastos y Ahorro, no la versión sencilla de ayer, y estrena el suyo en Inicio.
- Más lleva sus seis dibujos ([ADR 320](DECISIONS/320-los-dibujos-propios-en-mas.md)): plateados en oscuro y del color de cada parte en claro. Se van las figuras que cambiaban con los datos.
- Cuidado personal estrena su dibujo. Faltan cinco categorías y el de Más.

### feat(categorias): ICO.2, los íconos propios, y Moto aparte de Carro · 2026-12-26

SW v1094, esquema v62. [ADR 319](DECISIONS/319-los-iconos-propios-y-moto-aparte-de-carro.md), ficha [categorias](contexto/categorias.md).

- Once categorías estrenan su dibujo, del metal de su color y sin fondo. Las seis que faltan llevan el ícono de siempre, con su color.
- Cada categoría tiene su tono, igual en su ícono y su barra. Las tarjetas de "En qué se va" quedan neutras.
- Moto y Carro van aparte, con "Casco y equipo" en Moto y "Peajes" solo en Carro. Por voz, foto o mensaje, Finko escoge la que la persona usa, y si no sabe, pregunta.
- Lo anotado en "Carro o moto" no se pierde: Inicio pregunta una vez de cuál es, y se puede deshacer.

### style(aspecto): ICO.1, la barra de abajo con los íconos llenos · 2026-12-26

SW v1093. [ADR 318](DECISIONS/318-la-barra-con-los-iconos-llenos.md), ficha [sistema-visual](contexto/sistema-visual.md). Solo el teléfono.

- Gastos es un recibo y Ahorro, un frasco: los dibujos del usuario, en versión sencilla hasta que lleguen los finales.
- Los cuatro van llenos y plateados. El de la ventana abierta queda dorado, con una luz que cae de su marca.

### feat(gastos): DIA.3, Día a día en dos cuadros · 2026-12-26

SW v1092. [ADR 317](DECISIONS/317-dia-a-dia-en-dos-cuadros.md), ficha [dia-a-dia](contexto/dia-a-dia.md). Solo el teléfono.

- La ventana abre en "Historial", lo gastado día por día. "En qué se va" queda a un toque, con las categorías y "Ver más en Análisis".
- "Ver gastos", en un consejo de Inicio, llega directo a "En qué se va". Lo anotado con el + deja a la vista "Historial".
- Para qué sirve cada cuadro se dice siempre en Principiante, y una sola vez en los demás.

### fix(inicio): dos frases del consejo de guardar · 2026-12-26

SW v1091. Ficha [consejos](contexto/consejos.md). Solo el teléfono.

- "Ya sin lo que falta pagar" dice ahora "Al descontar tus pagos hasta el 31", con el último día del mes.
- "Finko los aparta en tu fondo" dice "En Finko cuentan como tu fondo": el dinero no se mueve de la cuenta.
- El usuario aprobó solo estas dos; el resto de la lista de frases sigue como propuesta.

### feat(inicio): ASP.9, en grande lo que puedes gastar · 2026-12-25

SW v1090. [ADR 314](DECISIONS/314-puedes-gastar-en-grande.md), ficha [inicio](contexto/inicio.md). Solo el teléfono.

- En grande va "Puedes gastar" o "Te faltan", en los tres niveles; debajo, "En total tienes" y dónde está.
- Cada frase dice de dónde sale el número y qué hacer. Ninguna da a entender que Finko pagó o descontó algo.
- Si no alcanza y hay un fondo que se puede usar, lo aconseja y dice cuánto cubre. "Ver opciones" da el mismo consejo.
- Sin pagos anotados, o sin su fecha, va el total y un toque para anotarlos.

### style(aspecto): ASP.8, los logos parejos y con brillo · 2026-12-25

SW v1089. [ADR 311](DECISIONS/311-los-logos-parejos-y-con-brillo.md), ficha [sistema-visual](contexto/sistema-visual.md). Solo el teléfono.

- Los 53 logos de empresas y bancos ocupan lo mismo y ninguno toca las esquinas.
- Su cuadro tiene luz y sombra del color de la marca, con borde brillante, y lo blanco del dibujo es plateado. McAfee, DirecTV y Duolingo cambian de dibujo.
- El archivo de un logo ya no trae fondo: el color lo pone el cuadro.

### feat(gastos): DIA.2, Día a día con el estilo nuevo · 2026-12-25

SW v1089. [ADR 310](DECISIONS/310-dia-a-dia-con-el-estilo-nuevo.md), ficha [dia-a-dia](contexto/dia-a-dia.md).

- Las categorías forman una sola figura: la que más lleva, a lo ancho y con cuánto queda de su límite. La que se pasó dice cuánto, en una franja ámbar.
- La semana es una tarjeta por días. Cada gasto muestra en qué fue y, en su esquina, con qué se pagó.
- Corregir un gasto también se puede deshacer, y se ve cómo queda la cuenta.
- Los recibos llevan el sello y los botones con el color de su apartado. En las cuatro ventanas de Gastos, el aviso sale arriba.
- "Gastos fantasma" sale del teléfono: ese consejo ya lo da Inicio. El computador no cambia.
- Un aviso ya leído da paso al de lo que se hizo después, sin esperar sus 8 segundos.

### perf(estilos): PERF.20, un toque ya no recalcula la página entera · 2026-12-25

SW v1088. [ADR 313](DECISIONS/313-completo-y-sencillo.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md), cifras en [BASELINE](../scripts/perf/BASELINE.md).

- No era el diseño: una regla con `body:has(...)` recalculaba todo tres veces por toque.
- "Quitar animaciones" la frenaba más.
- Diseño sencillo, solo con 3 GB o menos.

### feat(inicio): INI.14, tres grupos y una cosa a la vez · 2026-12-25

SW v1087. [ADR 309](DECISIONS/309-inicio-por-grupos.md), fichas [por-resolver](contexto/por-resolver.md), [consejos](contexto/consejos.md) e [inicio](contexto/inicio.md).

- Debajo del dinero salía todo junto. Ahora hay tres cuadros, Urgente, Pendientes y Consejos, con cuántas cosas trae cada uno, y una sola a la vista.
- Cada cuadro lleva su color y su ícono plateado; el abierto, la marca dorada de la barra.
- "Ahora no" pasa a la siguiente sin perder nada: lo pendiente vuelve al otro día y un consejo, en una semana. En Avanzado se ve la lista.
- Lo que tiene fecha lleva una franja arriba: roja si ya venció, ámbar si viene pronto. El valor va en grande, con el logo del banco o de la empresa.
- Los botones toman el color de su apartado, y "Ahora no" ya se lee también en claro.
- Cada apartado tiene su sello: ícono plateado sobre su color. El computador no cambia.

### feat(inicio): ASP.7, el total en grande y cuánto puedes gastar · 2026-12-25

SW v1087. [ADR 308](DECISIONS/308-el-total-y-lo-que-puedes-gastar.md), fichas [inicio](contexto/inicio.md), [aspecto-telefono](contexto/aspecto-telefono.md), [niveles](contexto/niveles.md) y [por-resolver](contexto/por-resolver.md).

- "Tu dinero disponible" contaba dinero que ya tenía dueño. Arriba va lo que tienes en total y, en una casilla dorada, lo que puedes gastar o lo que te falta.
- Bancos, efectivo y fondo forman una sola figura con la casilla. Un solo banco ya no repite el total: "Todo está en Nequi".
- El fondo que no está a la mano ahora cuenta en el total, con su nota. En lo que puedes gastar, nunca.
- El fondo de arriba lleva el verde de la barra y su misma curva en las puntas de abajo.
- Principiante lee también cuánto es para cada día. Salen los cuadros de los días.

### style(aspecto): ASP.6, la barra de abajo con la moneda dorada · 2026-12-25

SW v1086. [ADR 307](DECISIONS/307-la-barra-con-la-moneda-dorada.md), fichas [aspecto-telefono](contexto/aspecto-telefono.md) e [identidad](contexto/identidad.md).

- Va de borde a borde, con su curva en las puntas de arriba y una línea clara que la sigue. Los íconos son de metal, con cuatro dibujos propios.
- Registrar es una moneda. En Principiante mide 48 px y no 56, para que quepa su nombre.
- La ventana abierta lleva una marca y una luz que se corren al cambiar, y su ícono en dorado. Las otras no se apagan.
- En celulares pequeños, la barra tapaba el botón de Fijos, Deudas, Movimientos y Análisis cuando están vacías. Ahora cabe.
- Con "reducir movimiento", cada cambio de tamaño tarda cerca de un segundo en pintarse. Ya pasaba antes; queda sin tocar.

### fix(telefono): cinco errores: nombres largos, inversiones, CDT vencido, dos tarjetas e ingresos · 2026-12-25

Cierra BUG-046, 047, 057, 066 y 067. SW v1085. [ADR 306](DECISIONS/306-los-casos-al-limite.md). Fichas [telefonos](contexto/telefonos.md) ("Casos al límite"), [inversion](contexto/inversion.md), [movimientos](contexto/movimientos.md), [por-resolver](contexto/por-resolver.md), [anotar](contexto/anotar.md) y [mano](contexto/mano.md).

- **Nombres larguísimos y valores de 12 cifras (066):** las 16 pantallas del teléfono y sus ventanas los muestran completos. El nombre baja de renglón, la cifra baja entera y la grande se achica.
- También: un emoji salía partido en las iniciales, lo que pesa poco decía "0 %" y el círculo para elegir cuenta no se veía en claro.
- En el computador, a 1024 px, la página se corría de lado.
- **"Nuevo ingreso" (067):** en un teléfono bajito, "Cesantías" y "Otro" quedaban por debajo de la pantalla y no había cómo llegar.
- **Inversión en Movimientos (046):** poner dinero en una inversión bajaba la cuenta sin explicarlo. Tiene su fila, y lo que pone Distribuir, la suya. Lo que Distribuir puso **antes** de hoy no guardó su cuenta: va sumado en la fila del registro.
- Al eliminar una inversión, cada parte vuelve a la cuenta de donde salió. Antes todo volvía a la primera.
- **CDT vencido (047):** la fila dice "Venció el...", Inicio lo pone en Por resolver y el Calendario marca el día. Finko no sabe si se renovó: lo pregunta y se puede dejar para después.
- **Dos tarjetas de crédito (057):** "almuerzo 30 mil con tarjeta de crédito" salía de la cuenta de siempre. Ahora pide con cuál y no guarda sin eso. "La Visa Bancolombia" ya distingue entre dos tarjetas del mismo banco.
- Nuevo: BUG-068, los nombres larguísimos en el computador.

### style(aspecto): ASP.5, la barra de abajo en verde noche · 2026-12-25

SW v1084. [ADR 305](DECISIONS/305-la-barra-de-abajo-verde-noche.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Va de borde a borde, con el verde de la portada de Inicio en los dos temas. Lo abierto se marca en dorado, no con el color de su sección.
- El + deja de sobresalir y pasa de amarillo a crema. "Registrar" se lee debajo solo en Principiante; el lector de pantalla lo dice siempre.
- Había tres recetas de la barra, una encima de otra: queda una, en `aspecto.css`. Los estilos calculados se compararon antes y después de borrar las otras.
- `a11y-gastos` fallaba a ratos: axe medía el color de las iniciales mientras la pantalla aparecía. Ahora espera a que termine.

### style(inicio): ASP.4, el dinero junto y los logos con su color · 2026-12-25

SW v1083. [ADR 304](DECISIONS/304-la-portada-de-inicio-verde-noche.md), fichas [inicio](contexto/inicio.md) y [aspecto-telefono](contexto/aspecto-telefono.md).

- La parte de arriba de Inicio va en verde noche, sin figuras. El saludo queda junto al logo y el ojo, al lado de la cifra: ya no hay dos.
- Bancos, Efectivo y el fondo suben a esa parte y reemplazan "Dónde está tu dinero". El fondo dice "de ese dinero" porque no se suma aparte.
- Inicio ya no abre la lista de cuentas: tocar lleva a Mis cuentas o al Fondo. Las pruebas de esa lista se cambiaron por las de la figura nueva.
- Los logos van sobre el degradado de su marca. El archivo de un banco ya no trae fondo: quien agregue uno llena `fondo` en `BANCOS_CO`.
- Primer uso: cada lugar lleva el color de su banco y "Otro lugar" ofrece ocho más. Antes, Nu o BBVA quedaban guardados como "Otro", sin logo.
- Los casos extremos (nombres larguísimos, valores de billones, cero, negativo, oculto) son regla de revisión en [DISENO](DISENO.md), sección 6.

### fix(anotar): "saqué 100 mil del fondo" baja el fondo · 2026-12-24

Cierra BUG-064. SW v1082. Ficha [anotar](contexto/anotar.md).

- Se entendía como un retiro del cajero: proponía pasar dinero de un banco a Efectivo y el fondo quedaba igual. Ahora baja el fondo y las cuentas no cambian, porque ese dinero sigue en ellas.
- "Usé 100 mil del fondo para el médico" sigue siendo un gasto: dice en qué se fue. El fondo de pensiones o de empleados no es el de Finko.
- Con el fondo vacío lo dice y no guarda. Antes habría ofrecido "Usar todo" sobre $0.
- "Ayer guardé 100 mil en el fondo" guarda la fecha de ayer; antes, la de hoy.
- "Saqué la cédula" o "unas fotocopias" también pasaban por un retiro: son gastos. "Sacamos" y "retiramos" ya se entienden igual que "saqué".
- Metas, reservas e inversiones quedan en el BUG-065: todavía no hay dónde sacar de ellas.

### style(aspecto): ASP.2, el estilo nuevo en el teléfono · 2026-12-24

SW v1081. [ADR 301](DECISIONS/301-el-estilo-nuevo.md), ficha [aspecto-telefono](contexto/aspecto-telefono.md).

- Una sola letra (Onest), tarjetas blancas con sombra, botones redondos y la barra de abajo que flota, en todo el teléfono. Los íconos de Finko van sobre un degradado del color de su sección.
- Inicio: "Te faltan" sube a la portada, lo más urgente va en su propia tarjeta con el único botón lleno, y Calendario es el último renglón de "Por resolver".
- Cada dato va en su línea, también en los avisos de pagar, guardar y anotar.
- Las esquinas dependen del lugar: las fichas juntas forman una sola figura, y los íconos y las casillas de una lista cambian de forma según cuántos hay. Quien agregue una lista pone la clase en el contenedor, no en cada ficha.
- Primer uso: los lugares y las tarjetas de llegada llenan la pantalla. El monto que se escribe ya no queda tapado al aparecer "Suman".
- Un selector que termina en `*` o `:not(…)`, o que cuenta con `:nth-child(n of …)` sin empezar por la lista, se compara con toda la página: escoger la categoría de un gasto tardaba siete veces más hasta corregirlo.

### chore(vercel): las copias de prueba, solo para lo que se va a mirar · 2026-12-24

La app no cambia. Reglas en [METODO](METODO.md), sección 8, y [OPERACION](OPERACION.md), runbook 3.

- Vercel publica 100 veces al día y 92 de las últimas 100 eran copias de prueba de las ramas: el PR 138 se unió y no salió hasta un segundo intento.
- Una rama ya no crea copia al subir. Se pide agregando su nombre en `vercel.json`.
- Se descartó `ignoreCommand`: una publicación cancelada también gasta cupo.

### fix(anotar): el retiro del cajero llega a Efectivo y no es un gasto · 2026-12-24

Cierra BUG-051. SW v1080. Cumple el [ADR 171](DECISIONS/171-transferir-y-retirar-a-donde-fue-el-dinero.md) D3 en lo que se cuenta con el +. Fichas [anotar](contexto/anotar.md) y [documentos](contexto/documentos.md).

- "Retiré 200 mil del cajero" solo llegaba a Efectivo desde Inicio. En las demás secciones el formulario perdía ese dato y tomaba la primera cuenta distinta: el dinero aparecía en Nequi.
- El mensaje del banco de un retiro ("Retiraste $200.000") quedaba como gasto: el dinero se contaba dos veces al gastar ese efectivo. En el computador abre "Retirar efectivo".
- Un retiro nunca sale de Efectivo, aunque sea lo que más se usa. Si no se sabe de qué banco salió, se pregunta.
- "Ayer saqué 100 mil" ya guarda la fecha de ayer; antes, la de hoy.
- "Compraste en CC El Retiro" es una compra: el nombre del lugar no la vuelve un retiro.
- La otra mitad del BUG-051, la cuenta de un fijo en Distribuir, queda en el BUG-063: cambiarla toca el ADR 018. Nuevo: BUG-064.

### fix(analisis): la salud de tu dinero ya no salta al empezar el mes · 2026-12-24

Cierra BUG-044. SW v1079. [ADR 303](DECISIONS/303-la-salud-se-mide-con-meses-completos.md), ficha [analisis](contexto/analisis.md).

- Liquidez y Control se dividían por lo gastado en el mes en curso: el día 2 pasaban de 0 a 100 con un gasto de $2.500. Ahora salen del promedio de los meses completos.
- Quien empezó, volvió o dejó de anotar a mitad de mes no cuenta ese mes: parecería que gasta poco.
- Lo que aún no se puede medir dice qué falta, y el puntaje sale de lo demás.
- Dos errores del mismo cálculo: sin deudas y con las cuentas en cero, Deuda daba 0; y Control decía medir los límites, que nunca miró.

### fix(inicio): "Te faltan" cuenta el ingreso que llega antes del pago · 2026-12-24

Cierra BUG-041. SW v1078. [ADR 302](DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md), ficha [por-resolver](contexto/por-resolver.md).

- La cuenta iba contra todos los pagos del mes y ningún ingreso: a quien le pagan el 15 y el 30 "le faltaba" casi siempre. Ahora va día por día, y dice hasta qué día falta.
- "Puedes gastar" sigue siendo solo lo que ya se tiene. Si un ingreso cubre los pagos, lo dice la fila "Calendario".
- El ingreso que se anota desde el + ya no se espera otra vez.
- El débito automático sin saldo sigue avisando sin contar lo que va a llegar.

### docs: qué buscamos, cargado solo en cada sesión · 2026-12-24

[ADR 300](DECISIONS/300-el-contexto-se-carga-solo.md). La app no cambia.

- `CLAUDE.md` importa OBJETIVO (nuevo), METODO, RELEVO y DISENO.
- `docs/capturas/` tiene lo aprobado. `pnpm capturas` se reescribió: la mitad de sus pantallas ya no existía.
- `FK_AVANCE=1` sube un `wip` sin E2E; el commit que lo cierra la pide.

### fix(anotar): decir con qué banco se pagó no paga un fijo · 2026-12-24

Cierra BUG-059, 061 y 062 (los dos últimos se encontraron probando). SW v1077. Ficha: [anotar](contexto/anotar.md).

- "Mercado 50 mil con Bancolombia" salía como el pago de un fijo llamado "Seguro Bancolombia". El banco, Nequi o el efectivo con que se paga ya no nombra un fijo ni una deuda: solo desempata entre dos que ya nombró otra palabra. "Pagué Bancolombia" y "le pagué a Bancolombia" sí lo nombran.
- "Pagué el seguro de Bancolombia con Nequi" sale de Nequi, también en un gasto.
- En Inicio, un fijo pagado "con Nequi" salía de la cuenta de siempre (BUG-061).
- En Inicio, "Guardar pago" no hacía nada si el fijo de este mes ya estaba pagado, aunque Finko decía que quedaba como el que sigue (BUG-062).

### fix(anotar): Nu y Nubank son el mismo banco · 2026-12-24

Cierra BUG-058; abre BUG-059 y 060. SW v1076. Ficha: [anotar](contexto/anotar.md).

- "Pagué la tarjeta Nu" **subía** la deuda de la tarjeta guardada como "Nubank": quedaba como una compra con ella. Igual al revés, si se llama "Nu" y se dice "Nubank".
- "Debo 2 millones de la tarjeta (un banco)" también era una compra si esa tarjeta ya estaba: el BUG-054 solo se había corregido sin nombrar el banco.
- En "pagué el almuerzo 30 mil, Bancolombia" el banco es con qué se pagó: ya no abona a su tarjeta. "Le pagué a Bancolombia" sí.
- Pagar la tarjeta de un banco desde otro sale de la cuenta que se dijo.

### feat(anotar): MANO.5, el + solo registra · 2026-12-24

[ADR 298](DECISIONS/298-el-mas-solo-registra.md), fichas [anotar](contexto/anotar.md) y [mano](contexto/mano.md). SW v1075.

- Salen del + pagar, abonar, aportar y "Me pagaron": están en cada sección. Queda sacar del fondo, que no existe en otro lado.
- Una factura en el + de Fijos deja su valor sin pagarla, también con varios servicios. "Pagué", el mensaje del banco y un comprobante sí la marcan.
- Un papel leído en Deudas ya no llega con 12 cuotas supuestas.
- En Deudas, el mensaje del banco por una compra con la tarjeta de crédito es un gasto, no un abono.
- "Suscripción", "Arriendo" y "Almacén" ya no se parten en 320 y 360 px.

### fix(anotar): deber, pagar y comprar con la tarjeta de crédito, cada cosa donde va · 2026-12-24

Cierra BUG-053 a 056 (el 056 se encontró probando); abre BUG-057 y 058. SW v1074. Ficha: [anotar](contexto/anotar.md).

- "Con Bancolombia" es la cuenta; "con la Bancolombia", "la tarjeta Bancolombia" o a cuotas, la tarjeta (afina el D1 del [ADR 244](DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md)). La tarjeta débito, o la de otro banco, ya no va a la única que hay.
- "Debo 2 millones de la tarjeta" abre la deuda, y si la tarjeta ya está lo avisa. "Me aprobaron una tarjeta de 2 millones" no toma el cupo como deuda.
- El mensaje del banco por pagarla es un abono en cualquier parte, también pegado en "Apunte rápido": antes se cortaba a 60 letras y $250.000 quedaba en $250.
- El mensaje de una compra con tarjeta de crédito no sale de la cuenta de ese banco: va a su tarjeta o pregunta (BUG-056).

### feat(analisis): NIV.3a, Finko guarda el total de cada fin de mes · 2026-12-24

[ADR 299](DECISIONS/299-el-total-de-cada-fin-de-mes.md), ficha [`niveles.md`](contexto/niveles.md). SW v1073. Sin bump de esquema (`cierresMes` nace vacío).

- Una fila por mes: cuentas, metas, reservas, inversión, lo que te deben y lo que debes. La del mes en curso sigue a los datos; al cambiar de mes ya no se toca.
- En los tres niveles y sin mostrarse: es la historia de la gráfica "¿Crece lo que tengo?" de Avanzado, que espera el diseño de Análisis.
- Va en el respaldo y, con cuenta, cada mes viaja por separado. Un respaldo de antes abre igual.
- Pruebas: 16 unitarias y 4 de navegador, una por nivel.

### feat(niveles): NIV.2e, pagar en otra moneda desde Intermedio · 2026-12-24

[ADR 230](DECISIONS/230-niveles-de-experiencia.md) D17, ficha [`niveles.md`](contexto/niveles.md). SW v1072. Sin bump de esquema.

- Principiante la ve solo si ya tiene un gasto o un pago en otra moneda. "Netflix 10 dólares" se entiende en los tres niveles y se puede corregir ahí mismo.
- Ajustes la nombra en Intermedio, para que quien la busque sepa dónde está.
- **De paso, un error real:** desde Chrome 159, deslizar una hoja hacia abajo no la cerraba en ninguna pantalla. El navegador ahora le da otro nombre a "pegada abajo" y `ui/hojas.js` acepta los dos.
- El mes de Gastos se toca en sus 44 px completos (la cifra de abajo le tapaba 7). El ejemplo de "Crea tu categoría" ya no propone "Parqueadero", que Finko rechazaba porque ya existe.
- Pruebas: las 8 que fallaban en `main` quedan al día. Las de dólares salían a internet detrás de un proxy: `playwright.config.js` ya no lo usa.

### fix(anotar): pagar la tarjeta de crédito baja la deuda · 2026-12-24

Cierra BUG-042; abre BUG-053 a 055. SW v1071. Ficha: [anotar](contexto/anotar.md).

- También fallaba al revés: "pagué el almuerzo con la Nubank" bajaba la deuda, y con otro crédito anotado "pagué la tarjeta de crédito" le abonaba a ese.
- Con varias tarjetas que deben no elige: pregunta. Sin tarjeta que deba, es un gasto llamado "Tarjeta de crédito".
- El abono sale de la cuenta que se dice ("con Nequi"), y "Apunte rápido" reconoce la compra con tarjeta.

### feat(inicio): ARR.1, cuánto puede subir el arriendo · 2026-12-24

[ADR 297](DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md), fichas [`por-resolver`](contexto/por-resolver.md) y [`fijos-telefono`](contexto/fijos-telefono.md). SW v1070. Sin el dibujo del lienzo: el usuario eligió las piezas que ya existen.
- El IPC del año va a mano en `IPC_ARRIENDO_POR_ANIO` (2025: 5,10 %). El de 2026 entra en enero con la tarjeta E.2-2027.
- El tope sale de lo último que se pagó antes de la fecha: si el valor ya se cambió por otro lado, no crece con él, y si pasa el tope sale en ámbar.
- Un nombre con administración, local, oficina, bodega, parqueadero, garaje o consultorio no cuenta como vivienda.
- Las pruebas de `por-resolver.test.js` fijan `contratoDesde` en su fijo de ejemplo: sin él, cada arriendo pedía el mes del contrato.

### feat(legal): LEG.3, volver a aceptar la Política de privacidad · 2026-12-24

- `VERSION_LEGAL` "Borrador v0.2": el aviso sale una vez con `CAMBIO_LEGAL`; no en el teléfono de un niño. E2E: `conLegalAlDia`. SW v1069.

### fix(app): seis errores de la revisión como tres personas · 2026-12-23

[ADR 295](DECISIONS/295-errores-pequenos-de-la-revision.md). Cierra BUG-040, 043, 045, 048, 049 y 050; abre BUG-052. SW v1068. Sin bump de esquema (`usadaEl` nace vacío).

- Las metas y reservas completas de antes vuelven a contar en "Lo que tienes" hasta tocar "Ya la usé".
- Lo pagado con una meta o una reserva no sale del ingreso del mes: ni en Principiante, ni en la tasa de ahorro, ni en los límites por grupo.
- El gasto que deja una meta usada no se deshace desde Movimientos, como el de una reserva.
- "Más" mide el porcentaje contra el consumo, no contra lo que salió: con tarjeta podía pasar de 100 %.
- Con "Deudas sin actividad" salen `views/alertas.js`, `detectarDeudasDurmiendo()` y sus 15 pruebas.

### docs(repo): ORD.2, documentos fáciles de leer · 2026-12-24

Solo documentación, sin bump del SW. Puesto al día con `main`.
- README, HANDOFF, BOARD, BUGS, CONTRIBUTING, OPERACION, SECURITY, DESIGN_SYSTEM y ARCHITECTURE abren con "Para qué sirve este archivo"; pasos numerados, tablas y viñetas.
- Fuera la línea "Última actualización" de BOARD (de 36 a 15 KB) y de BUGS: era historia.
- La regla queda en [METODO](METODO.md), sección 7; `CLAUDE.md` sección 6 la enlaza.

### docs(proceso): REL.2, una sola forma de trabajar y de diseñar · 2026-12-23

[`METODO.md`](METODO.md), [`DISENO.md`](DISENO.md), [`contexto/niveles.md`](contexto/niveles.md). Sin cambios en la app.

- Las reglas de diseño vivían solo en la página "Contexto" del lienzo. Ahora manda `DISENO.md` y esa página es su copia.
- Todo cambio se prueba en los tres niveles (compuerta 6), y ningún pedido se aplica sin decir qué más toca.

### feat(anotar): MANO.3 y MANO.4, el + pregunta lo de la sección y "Apunte rápido" en Inicio · 2026-12-23

[ADR 293](DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md), fichas [`anotar.md`](contexto/anotar.md) y [`mano.md`](contexto/mano.md). SW v1067.

- En Día a día, Fijos, Deudas y Límites el + ofrece pagar lo que ya existe o crear lo nuevo. También dentro del detalle de una deuda o de un pago fijo, con la barra de abajo.
- En Inicio, "Apunte rápido" es la pantalla de "Llenar a mano" con menos, no otra: por eso avisa y guarda igual.
- Lo que suena a otra cosa se dice antes de guardar. "Pasé 100 mil a Nequi" ya no es un gasto si Nequi es una cuenta suya.
- El aviso "Anotaste ..." ahora dice "Quedó en ..." en todo lo del teléfono.
- El "No" a "¿Lo pagas cada mes?" se recuerda también aquí (`yaDijoQueNo()`, una sola para las dos pantallas).
- El límite de una sola parte se pone desde el +; sale la acción `limite-por-parte`.

### feat(agenda): MEJ.6c, tus recordatorios en el Calendario · 2026-12-23

[ADR 292](DECISIONS/292-tus-recordatorios.md), ficha [`contexto/calendario.md`](contexto/calendario.md). SW v1066. Sin bump de esquema (`S.recordatorios` nace vacío).

- Para lo que no es un pago: los pagos ya van al teléfono desde Ajustes (ADR 237). Por eso la hoja no pregunta "¿Es de un pago?", que traía la primera versión.
- El archivo sale de `calendarioICS()`, el de los pagos, con una fecha por evento del próximo año y `SEQUENCE`. `generarICS()` ahora lo usa: mismo texto, salvo el `PRODID`.
- `entregarArchivo()` (`infra/csv.js`) junta la entrega por Compartir en iPhone que vivía dentro de Ajustes.
- El permiso de notificaciones se pide con el primer recordatorio, solo si el navegador aún no preguntó (D5).
- Inicio: "Por resolver" en el teléfono y el panel de avisos en el computador. El aviso al abrir dice "Hoy: …", "Mañana: …" o "En N días: …".

### perf(publicación): PERF.19, los archivos se juntan al publicar · 2026-12-23

[ADR 294](DECISIONS/294-los-archivos-se-juntan-al-publicar.md), ficha [`contexto/transversal.md`](contexto/transversal.md) (aviso de actualización), medidas en [`BASELINE.md`](../scripts/perf/BASELINE.md). SW v1065.

- Abrir la app baja de 3,5 a 1,1 segundos en un Android lento simulado: lee 13 archivos y no 250.
- Vercel publica `dist/`, que arma `scripts/publicar.js`. En el repositorio nada cambia de forma: un archivo nuevo se suma a la lista del SW, como siempre. Tras traer `main`, `pnpm install` una vez (esbuild).
- El caché de la versión anterior se queda hasta la siguiente en vez de copiarse. Un HTML ya no puede quedar con el código de otra versión.
- `publicado.test.js` es la primera prueba del SW real en un navegador.

### docs(relevo): REL.1, un relevo entre las dos cuentas · 2026-12-23

[`RELEVO.md`](RELEVO.md). Sin cambios en la app, sin bump del SW.

- Las dos cuentas de Claude no ven los chats de la otra: el PR 21 repitió el PR 23, y un pedido a Claude Design se perdió. Ahora cada frente tiene un bloque con su cuenta, y los pedidos se guardan en [`relevo/`](relevo/) antes de pegarlos.
- El aviso de "esto lo estoy haciendo yo" es el PR en borrador, porque se ve sin esperar a unirlo.
- Se descartó un issue de GitHub (el repositorio es público y cualquiera puede comentarlo) y un documento aparte (Claude no lo lee solo al abrir el repositorio).

### perf(sw): PERF.18, publicar una versión no frena la app · 2026-12-23

Ficha [`contexto/transversal.md`](contexto/transversal.md) (aviso de actualización), medidas en [`BASELINE.md`](../scripts/perf/BASELINE.md). SW v1064.

- Cada publicación preguntaba por los 417 archivos, aunque cambiaran tres, y lo hacía mientras la app abría. Ahora copia del caché anterior lo que no cambió y empieza cuando la app ya abrió.
- `huellas.js` (nuevo, generado por `node scripts/huellas.js`) dice qué cambió. Va junto al bump de `CACHE_NAME`; un test falla si quedó viejo.
- El primer paso a esta versión todavía pregunta por todo: el caché anterior no trae huellas.

### feat(registrar): MK.7, el servicio por su nombre corto · 2026-12-23

[ADR 291](DECISIONS/291-el-servicio-por-su-nombre-corto.md), fichas [`contexto/anotar.md`](contexto/anotar.md) y [`contexto/mano.md`](contexto/mano.md). SW v1063. Sin cambio de esquema.

- "Win+", "prime", "netflis" o "espotifai" quedan con el nombre completo, el logo y la categoría, al contarlo y al llenarlo a mano.
- "Max", "Amazon", "Smart" y "Office" solo son el servicio en un pago fijo. Una compra en Amazon deja de llevar el logo de Prime Video.
- "¿Lo pagas cada mes?" sale también con esos nombres. "Claro" solo, en un pago fijo, ya trae su categoría.

### fix(limites): Límites tiene su propio color · 2026-12-23

Aplica el [ADR 285](DECISIONS/285-el-aspecto-del-telefono.md) D1 (cada portada, del color de su parte), ficha [`contexto/aspecto-telefono.md`](contexto/aspecto-telefono.md). SW v1062. Solo el teléfono.

- La portada, la pestaña y la barra de Límites usaban el durazno de Día a día. Pasan al amarillo de su parte, el que ya tenían sus íconos y el formulario del +.
- Lo que se pasó de un límite sigue en ámbar, con ícono y texto.

### feat(limites): LIM.3, Límites dice cuánto queda · 2026-12-23

[ADR 290](DECISIONS/290-limites-dice-cuanto-queda.md), ficha [`contexto/limites-telefono.md`](contexto/limites-telefono.md). SW v1061. La pantalla, solo en el teléfono; dos cuentas cambian en toda la app.

- Una cifra con lo que queda del mes, cada límite con su barra, lo que no tiene límite y los gastos pequeños. Intermedio ve cuánto puede gastar por día; Avanzado, las partes y tres meses.
- Un límite por dentro: en qué se va, sus gastos, los meses anteriores, cambiar y quitar con "Deshacer".
- "Cerca" pasa del 75 % al 80 % en toda la app. El límite de una parte ya no se suma además del de su categoría.
- Un límite que cambia guarda su valor anterior: los meses pasados se miden con el de entonces.
- El valor sugerido deja lo gastado por debajo del 80 %, y el formulario ya no promete avisar: "Lo verás en Inicio".
- Salen del teléfono el plan por grupos, el dinero extraordinario, la suscripción larga, la sugerencia con Tino, "Nuevo" y la hoja "Resumen · Límites".

### fix(fijos): el logo sigue al nombre corregido · 2026-12-23

Ficha [`contexto/fijos-telefono.md`](contexto/fijos-telefono.md). SW v1060. Sin cambio de esquema.

- Corregir el nombre de un fijo dejaba su `marcaId`: "Netflix" pasaba a "VIX" con el logo de Netflix. Ahora `cambiarFijo()` cambia los dos, y deshacer también.
- `marcaDePago()` lee primero el nombre: los fijos ya corregidos salen con su logo sin tocarlos. Un nombre sin empresa ("Plan familiar") conserva la guardada.
- Calendario, Movimientos, el lector y la factura con varios servicios usan esa misma función; antes cada uno repetía la regla.

### feat(inicio): INI.13, el límite en fila y dos consejos más · 2026-12-23

Sigue el [ADR 286](DECISIONS/286-finko-te-aconseja-en-inicio.md) y el [287](DECISIONS/287-inicio-es-un-cartel.md), fichas [`contexto/inicio.md`](contexto/inicio.md) y [`contexto/consejos.md`](contexto/consejos.md). SW v1059. Solo el teléfono.

- Un límite que se acerca deja de ser una tarjeta: es una fila más de "Ten cuidado", con su barra.
- Consejos nuevos: qué puede esperar antes de otro avance con tarjeta, y cuánto queda en una categoría cerca de su límite. El último día del mes no sale el del límite: ya no hay qué cuidar.
- Un pago que viene lleva el ícono del color del Calendario; el rojo y el ámbar siguen siendo de lo vencido y de los avisos.

### feat(registrar): MANO.1b, las secciones no repiten el + · 2026-12-23

[ADR 289](DECISIONS/289-la-seccion-no-repite-el-mas.md), ficha [`contexto/mano.md`](contexto/mano.md). SW v1058. Solo el teléfono.

- Salen los "Agregar" de Fijos, Metas, Reservas, Inversión, Me deben y los ingresos de una vez.
- Vacías, Metas, Reservas, Inversión y Me deben conservan su botón, que abre el mismo +.
- Se quedan los que hacen algo que el + todavía no hace: deudas, límites, cuentas, ingreso fijo y empezar el fondo (MANO.2).

### feat(registrar): MANO.1, el + llena todos los formularios · 2026-12-23

[ADR 288](DECISIONS/288-un-solo-formulario-desde-el-mas.md), ficha [`contexto/mano.md`](contexto/mano.md). SW v1057. Solo el teléfono. Cierra DEU.4.

- El + abre lo mismo en toda la app y sugiere lo de la sección. Antes abría el alta de cada una (supera el ADR 148).
- Un formulario para gasto, ingreso, entre cuentas, pago fijo, deuda, abono, límite, fondo, reserva, meta, inversión, me deben y cuenta. Se cambia de uno a otro sin perder lo escrito.
- Cada uno dice cómo queda antes de guardar, y al guardar dónde quedó, con "Ver" y "Deshacer".
- Cerrar a medias guarda un borrador en `config.borrador`.
- Se puede sacar dinero del fondo: queda como un aporte en negativo con su nota.
- Una deuda, un abono, una meta o un préstamo contados por voz se terminan aquí, no en la hoja anterior.

### feat(inicio): INI.12, Inicio es un cartel de lo importante · 2026-12-23

[ADR 287](DECISIONS/287-inicio-es-un-cartel.md), ficha [`contexto/inicio.md`](contexto/inicio.md). SW v1056. Solo el teléfono.

- Salen de Inicio los gastos del mes, el patrimonio, los indicadores y el saldo proyectado. Lo que solo estaba ahí (cuánta deuda se pagaría hoy, qué parte está en el fondo) pasa a Análisis.
- "Ten cuidado" junta lo que se sale de control: gastar más de lo que se recibe, avances seguidos, inversiones por vencer, reservas atrasadas y límites que se acercan.
- Gastar más de lo que se recibe cuenta también lo que entró una sola vez en el mes; el aviso del Fondo no lo hacía.
- Avanzado ve la misma fila "Calendario" que los demás, y "Te faltan $X" con su cifra.

### feat(inicio): CON.1, "Finko te aconseja" · 2026-12-23

[ADR 286](DECISIONS/286-finko-te-aconseja-en-inicio.md), ficha [`contexto/consejos.md`](contexto/consejos.md). SW v1056. Solo el teléfono; ninguna cifra cambia.

- Un consejo a la vez debajo de "Por resolver", con las cifras de cada sección: deudas, gastos pequeños, servicios de video, emergencia, lo que gastó de menos y el ritmo.
- "Ver por qué" muestra los números; "Ahora no" lo calla una semana y ese día no sale otro.
- Se guarda para una emergencia y se pone un límite sin salir de Inicio, con "Deshacer".
- Quien anota poco no recibe ritmos: se le dice qué falta.
- Sale "Un consejo" del final de Inicio: el límite cercano se ve con su barra también en Principiante.
- Inicio no repinta la lista si no cambió nada: el foco del lector de pantalla se queda donde estaba.

### style(telefono): ASP.1, portada de color y hoja clara en el celular · 2026-12-23

[ADR 285](DECISIONS/285-el-aspecto-del-telefono.md), ficha [`contexto/aspecto-telefono.md`](contexto/aspecto-telefono.md). SW v1055. Solo el teléfono; ninguna cifra cambia.

- Inicio, las cuatro pestañas de Gastos, Más, Buscar, Registrar y Primer uso abren con un degradado de su color. El resto espera su diseño.
- Todo está en una capa (`styles/aspecto.css`): quitar su línea de `main.css` devuelve el aspecto anterior.
- Principiante ve Deudas en corto: qué pagar, una frase con lo que le conviene y "Ver mi plan".
- La tarjeta de la semana muestra la fecha en grande y deja a Tino.
- La barra del sistema toma el color de la portada; en iPhone la hora ya se lee en el tema claro.
- Misma rapidez al cambiar de sección y la mitad de dibujo al deslizar. `fluidez.js` volvió a correr: usaba botones que ya no existen.

# Changelog - Finko Claude

> Revisado: 2026-12-05.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

### feat(ahorro): AHO.4c, la ficha de la meta y cambiar solo la fecha · 2026-12-05

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D2, D4, D9, D13 y D14. Fichas: [`contexto/metas.md`](contexto/metas.md). SW v913. Bajo 1024px, la ficha de una meta deja la libreta y es su tarjeta viva en grande.

- **La tarjeta**: la figura con lo reunido, "Reuniste" con la cifra, "80 % de $2.500.000" y el plan en una línea ("Te faltan $500.000 · 5 aportes de $100.000, uno por quincena").
- **Los datos son renglones que se tocan**: Necesitas, Para el, Es para, Guardado en y la nota abren el editar en su pregunta; lo que falta va con "+". "Tus aportes" dice el día, de dónde salió y cómo quedó la meta, y "Aportar $X" queda fijo abajo.
- **Cambiar solo la fecha**: "Para el" abre en la misma hoja solo el calendario. La tarjeta compara "Antes" (tachado) y "Ahora", el botón dice "Cambiar al 30 de enero" y un día que ya pasó no vale. Al volver, el aviso trae "Deshacer".
- **La lograda**: Tino, la tarjeta en verde y "La lograste el ...", sin "Aportar".
- **Pruebas**: `ahorro-ficha-meta.test.js` nueva; la ficha y el calendario a 320 px con la letra al 130 % y en axe con zonas de 44 px en los dos temas. El escritorio no cambia.

### feat(ahorro): AHO.4b, nueva meta y editar con la tarjeta viva · 2026-12-05

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D1 a D4, D9, D12 a D14. Fichas: [`contexto/metas.md`](contexto/metas.md), [`contexto/captura.md`](contexto/captura.md). SW v912. Bajo 1024px, crear y editar una meta deja la libreta y se arma en la tarjeta viva.

- **El nombre se escribe en la tarjeta**, grande, y baja de renglón si es largo. "¿Qué es?" con las siluetas en tejas le da su forma a la figura (antes, un cuadro punteado); "Otra" pide su ícono y "Prefiero no elegir" deja "Sin categoría".
- **"Necesitas"**: la cifra grande con su lectura en palabras mientras escribes cuánto, y con la fecha, el camino: un punto por aporte hasta la bandera y "6 aportes de $533.334 · uno por quincena · en 85 días". Sin fecha, la meta queda abierta; con la fecha pasada, la línea va en rojo y no hay plan.
- **La tarjeta completa** dice qué es, cuánto y cuándo en fichas que abren su pregunta; abajo, "Toca un dato de tu meta para cambiarlo", "Agrega si quieres" y "Empezar mi meta" (al editar, "Guardar cambios"). Desde la libreta, cada renglón abre la tarjeta en su pregunta.
- **El aviso** dice "Guardaste «Computador para estudiar»" con tu primer aporte y trae "Deshacer", que borra la meta nueva o devuelve la editada como estaba.
- **El motor de preguntas**: `textarea[data-enter-sigue]` (una línea que baja y Enter sigue); en la tarjeta viva la pregunta se queda abajo y "Agrega si quieres" puede ir en la bandeja. Los días del calendario miden 44 px aunque la pantalla sea baja.
- **Pruebas**: `ahorro-nueva-meta.test.js` reescrita (crear con Enter, "Otra", editar desde la libreta y deshacer), la meta nueva a 320 px con la letra al 130 % y en axe con zonas de 44 px en los dos temas. El escritorio no cambia.

### feat(ahorro): AHO.4a, aportar a una meta con la tarjeta viva · 2026-12-05

[ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md) D1 a D5, D9, D12 a D14. Fichas: [`contexto/metas.md`](contexto/metas.md), [`contexto/captura.md`](contexto/captura.md). SW v911. Primera rebanada del lienzo "Finko · Formularios de Ahorro": bajo 1024px el papel deja Ahorro y la vista previa es una tarjeta viva.

- **La tarjeta viva** (`ui/tarjeta-viva.js`): el tono profundo de la lente, igual en claro y en oscuro; la figura de la meta con lo que llevas lleno y lo que suma rayado; "Aportas" con la cifra grande, que se achica por su largo y nunca se parte; una línea de consecuencia ("80 % → 90 %" y "Después te faltan $245.000"). Si no cabe, se compacta y después se recoge en su tira.
- **Un toque para aportar**: la cuota viene puesta y "Sale de" (en la bandeja, con lo que le queda a la cuenta) ya elegida, así que el botón dice "Aportar $X" y aporta. Sin cifra se ve apagado y, tocado, dice lo que falta en ámbar sobre el teclado. Si la cuenta no alcanza, "Sale de" pasa a ámbar y el botón dice "Elegir otra cuenta".
- **El aviso trae "Deshacer"**: "Aportaste $245.000 a Viaje" y "Llevas el 90 % · te faltan $245.000"; "Deshacer" devuelve la meta, la cuenta y el registro del aporte. Si el aporte logra la meta, la hoja se vuelve la celebración con Tino, "Listo" y "Ver la meta", y el aviso de celebraciones no la repite.
- **El motor de preguntas** gana el botón que se rotula solo, el evento cancelable `preguntas:seguir` y la copia de la teja con ids propios para la tira. Con el ojo cerrado se esconden los pesos que ya existen, no el avance ni la cifra que escribes.
- **Pruebas**: `ahorro-tarjeta-viva.test.js` (320 x 640 con la letra al 130 % y una cifra de diez dígitos; axe y zonas de 44 px en los dos temas) y `ahorro-aportar-meta.test.js` reescrita. El escritorio no cambia.

### feat(orientacion): ORI.2a, seis dibujos de Tino en su lugar · 2026-12-05

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D7. Ficha: [`contexto/identidad.md`](contexto/identidad.md). SW v910. Llegan seis de los once SVG que dibuja Esteban; los otros cinco quedan en ORI.2b.

- **Las poses**: Día a día `anota` (en el teléfono y en el vacío de escritorio, el que pedía el [ADR 161](DECISIONS/161-dia-a-dia-tino-anota-sin-flecha.md) D1), Deudas `separa`, Fijos `factura`, Límites `ataja`, Reservas `frasco` y Mis cuentas `cuenta`. Salen de `POSE_TINO_INTERINA`; siguen como interinas `fantasma`, `sorpresa`, `sorpresa-cabeza`, `catalejo` y `grafica`.
- **Los archivos entran como los quince originales**, sin cambiar un trazo: solo sale el envoltorio de Illustrator (`<metadata>`, `id` y `data-name` de la capa). `tino-factura.svg` traía la mesa de trabajo más grande que el dibujo (el dibujo ocupaba el 21 %): su `viewBox` se ajustó a la caja del dibujo para que no salga diminuto en el sol.
- **Reservas es `frasco`, no `frascos`**: Esteban dibujó un frasco y así nombró el archivo; la clave de la pose sigue al archivo.
- **Lo demás no cambia**: cada lugar ya pedía su pose por nombre; tamaños y textos quedan iguales. `ataja` y `separa` son más anchos que altos y caen en el encaje de dibujo ancho. Visto a 393 px, a 360 px con la letra al 115 % y a 320 px al 130 %: nada se corta ni se sale de su celda.

### feat(orientacion): ORI.1g, el error de saldo, las poses y el riel · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D5 a D7. Fichas: [`contexto/orientacion.md`](contexto/orientacion.md), [`contexto/telefonos.md`](contexto/telefonos.md), [`contexto/papel.md`](contexto/papel.md). SW v909. Con esta rebanada ORI.1 queda aplicada entera; los dibujos nuevos de Tino pasan a ORI.2.

- **El error de saldo del gasto**: mientras la cuenta no alcance y nada complete lo que falta, el primario es "Elegir otra cuenta" (abre la hoja de "Sale de") y "Guardar gasto" queda al lado, apagado. Al elegir con qué completar, el primario vuelve a "Guardar gasto". A 320 px con la letra al 130 % los dos se apilan.
- **Las poses**: Día a día pide `anota`, Deudas `separa` (la lupa vuelve a ser solo de buscar), Fijos `factura` y Límites `ataja` (el paraguas queda en el Fondo). Mientras llegan los SVG, `explica` y `con-calendario` hacen de interinas. Tino de Fijos pasa de 112 a 104 px y cede a 64 con la letra al 115 % y a 48 al 130 %.
- **Las pestañas de Gastos y Ahorro son un riel de una fila** (antes, 2 x 2 si no cabían, TEL.1b): si no caben, se deslizan; `shell.js` (`ajustarRieles`) deja la activa a la vista al entrar, al cambiar de ancho y cuando llega la fuente o cambia la letra (un `ResizeObserver` por pestaña), y el borde derecho se desvanece mientras quede algo por ver (`data-sigue`).
- **Deudas y Fijos vacíos con la letra grande**: en Deudas, Tino va al lado del título a 320 px al 115 % y a 360 px al 130 %; a 320 px al 130 % quedan el título y las dos tarjetas, sin la frase ni los ejemplos. En Fijos, a 320 px al 130 %, el título y los chips. "Agregar" y el primer chip quedan sobre la barra en todos los anchos de 320 a 430 px con la letra al 100, 115 y 130 % (pase de medidas de los trece vacíos).
- Escritorio no cambia.
- Pruebas: E2E de `orientacion` (+6: las poses, el riel a 320 y 360 con la letra grande, Deudas y Fijos en tres tamaños); se ajustan `gastos-registro` (los dos botones), `telefonos` (una fila; el riel no cuenta como texto fuera), `hub-ahorros` (el riel en Inversión) y las unitarias de `presupuesto` y `gastos-telefono`.

### feat(orientacion): ORI.1f, Inicio no celebra antes de tiempo · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D5. Ficha: [`contexto/inicio.md`](contexto/inicio.md). SW v908.

- **La guía sin cuentas** dice "0 de 3" con su barra; Tino saluda a 56 px (antes 44). Los pasos se acortan: "Efectivo, bancos y billeteras.", "Con el botón + de abajo: cuánto y en qué." y el tercero pasa a "Anota lo que pagas cada mes" con "Fijos y deudas: Inicio te avisa antes de que venzan." Donde la guía mide menos de 16em (320 px con la letra al 130 %), los pasos 2 y 3 van en una línea cada uno.
- **"Tus primeros pasos"** (`ui/primeros-pasos.js`, nuevo): con la primera cuenta la guía no se va. Dice "1 de 3" o "2 de 3", los pasos hechos en una línea ("Agregaste Nequi"), el siguiente abierto en su caja con Tino (anima) y lo que falta con su ruta ("Gastos › Fijos y Deudas"). El paso abierto registra el gasto o lleva a Fijos. Con los tres hechos se va; el cierre ("3 de 3", "Completaste tus primeros pasos", Tino con su grano de café y "Listo") sale una sola vez y solo a quien vio la guía abierta.
- **La hamaca es un premio**: sale solo con un fijo o una deuda activa, todo al día y la guía completa; mientras sale el cierre, tampoco. Sin fijos ni deudas, "Atención hoy" dice en una línea "Aquí te avisaremos qué pagar hoy y esta semana, cuando anotes tus fijos y deudas.", sin Tino.
- Escritorio no cambia: la tarjeta queda oculta desde 1024 px.
- Pruebas: unitarias de `primeros-pasos` (+16); E2E de `orientacion` (+13: el hero en 0 de 3, la tarjeta en 1 y 2 de 3, el cierre una vez, la hamaca solo con pagos, escritorio, 360 y 320 con la letra grande, axe y 44 px en los dos temas); se ajustan las semillas de Inicio que esperaban la hamaca sin gastos.

### feat(orientacion): ORI.1e, las pantallas de consulta en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D1, D6 y D7. Ficha: [`contexto/orientacion.md`](contexto/orientacion.md). SW v907.

- **La hoja Más sin datos**: cada destino dice para qué sirve ("Tus pagos e ingresos con fecha", "Todo lo que mueve tu dinero, por fecha", "Qué pasa con tu dinero y por qué", "Dónde está tu dinero y de dónde viene", "Dinero que prestaste y te van a devolver") y cada grupo su regla: Consultar "se llena solo", Tu dinero "aquí anotas". Con datos vuelve la línea de estado. La línea toma dos renglones antes que cortarse; la hoja mide 439 px a 360 (techo 444).
- **Movimientos vacío** en el teléfono: "Aquí queda todo lo que registras", qué lo llena y "Registrar un movimiento" a todo el ancho; sin cuentas, el puente "Primero agrega dónde tienes tu dinero: Más › Mis cuentas". Escritorio sigue con "Todavía no hay movimientos"; la vista se repinta al cruzar 1024 px.
- **Calendario sin nada con fecha**: "Se llena solo con tus fijos, cuotas, ingresos y el plan de tus metas." y la rejilla se pliega a la semana de hoy, sin flechas, con "El mes completo aparece cuando haya algo con fecha."
- **Análisis**: sin gastos nunca, Tino lee una hoja de barras (pose `grafica`, interina `pensando`) y la línea dice "Se arma solo con tus gastos"; el día sin gastos cambia a Tino dormido por `pensando` de 56 px a la izquierda.
- **Letra grande**: a 320 px con la letra al 130 %, Movimientos y Análisis dejan a Tino en 64 px (consulta de contenedor `consulta` en em) y la acción de las tres pantallas queda sobre la barra.
- Pruebas: E2E de `orientacion` (+18: Más con y sin datos, Movimientos sin cuentas, con una y al cruzar 1024, la semana del Calendario, Análisis, la acción sobre la barra a 393, 360 y 320 con la letra al 115 y 130 %, axe y 44 px en los dos temas); se ajustan `menu-mas`, `agenda-telefono`, `analisis-lienzo`, `analisis-periodo`, `movil-mv2`, `movimientos-filtros` y `hub-ahorros`.

### feat(orientacion): ORI.1d, los puentes de Gastos en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D3 y D4. Ficha: [`contexto/orientacion.md`](contexto/orientacion.md). SW v906.

- **Fijos y Deudas**: Fijos vacía lleva al pie "¿Es la cuota de un crédito? Va en Gastos › Deudas". En el formulario del fijo, al final de "¿Qué pagas?", "¿Es la cuota de un crédito?" cierra el fijo y abre la deuda con una entidad con lo que escribiste como cuota. Deudas vacía cambia la calma por "¿Alguien te debe a ti? Eso va en Más › Me deben"; en pantallas bajas Tino cede 18 px más y el puente queda sobre la barra desde 360 x 640.
- **La deuda con una persona** dice arriba "Tú le debes a esta persona" y, en la pregunta del nombre, "¿Es al revés y te debe a ti?" abre el préstamo de Me deben con el nombre ya escrito; el préstamo dice "Esta persona te debe". El motor de preguntas en papel deja ver las dos piezas (`captura.css`).
- **Límites**: sin gastos, el puente "Un límite se mide con lo que anotas en Gastos › Día a día"; con gastos y sin topes, Tino pequeño y solo el título, porque "La que más usas" ya dice por dónde empezar. Día a día y Límites llevan "Ver para qué sirve" la primera vez.
- **"Por pagar" sale de lo que ve el teléfono**: los textos solo del teléfono nombran la ruta ("Gastos › Fijos", "Gastos › Deudas": la pista de Día a día, Calendario, Análisis, Movimientos y Registrar); los que comparten los dos anchos dicen "tus fijos" o "tus deudas" (Límites, Fondo, el plan del ingreso, los logros y Aprende). Escritorio sigue con "Por pagar", el nombre de su barra.
- Pruebas: E2E de `orientacion` (+11: los cinco puentes, la dirección del dinero, Límites con y sin gastos, axe y 44 px en los dos temas, escritorio); se ajustan las de Deudas vacía, la pista de Día a día, Límites, Calendario, el plan del ingreso, los logros y Registrar.

### feat(orientacion): ORI.1c, Mis cuentas y Me deben en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D1, D4 y D6. Ficha: [`contexto/orientacion.md`](contexto/orientacion.md). SW v905.

- **Mis cuentas vacía**: salen el banner y el total en $0. Tino al lado de "Empieza por dónde tienes tu dinero" y los cuatro tipos de "Agregar" suben a la primera pantalla en tejas de 2 x 2, cada una con su etiqueta "Tuyo" o "Prestado"; la tarjeta dice que también aparece en Deudas. Tocar una abre la hoja ya en ese tipo, como antes. A 320 px con la letra al 130 % cada teja queda en su dibujo y su nombre corto ("Ahorros", "Corriente") y la línea pasa a la hoja: los cuatro tipos terminan en 467 px, sobre la barra (580).
- **El vacío corto sin botón**: `htmlVacioCorto()` acepta `primaria: null` (la acción va en el pie) y `suelto` (sin tarjeta). El suelto deja a Tino en 48 a 320 px con la letra al 130 %.
- **Me deben vacía**: sale la pregunta del banner. El vale del ADR 210, más chico y al centro, con Tino pequeño (compartir) que lo entrega; el título y la línea al centro.
- **Escritorio no cambia**: Mis cuentas elige su vacío al pintar y se repinta al cruzar 1024 px. Pose nueva con interina: cuenta (explica; saluda sale de Mis cuentas).
- Pruebas: unitarias de `orientacion` y `mis-cuentas-papel` (+2); E2E de `orientacion` (+10: axe y 44 px en los dos temas, los cuatro tipos y el botón de Me deben sin desplazar a 393 y 360 con la letra al 115 % y a 320 con el 130 %, el cruce de 1024 px y escritorio); se ajustan las de Mis cuentas y Me deben vacías.

### feat(orientacion): ORI.1b, los vacíos de Ahorro en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D1, D4 y D6. Ficha: [`contexto/orientacion.md`](contexto/orientacion.md). SW v904.

- **El vacío corto** (`htmlVacioCorto()`): Tino al lado del título, una línea con un ejemplo y la acción; puentes y "Ver para qué sirve" al pie. Con él en la sección, el banner del ADR 016 no se pinta en el teléfono: su texto está en la hoja.
- **Primera visita y vuelta**: la primera vez trae la línea, Tino grande y "Ver para qué sirve", y anota el lugar en `seccionesVistas`; al volver queda el título, Tino pequeño y la acción más arriba.
- **Fondo**: "Tu colchón para imprevistos", los niveles en una barra de tres tramos apagada, la nota de que no descuenta saldo y, sin fijos, el puente "Anótalos en Gastos › Fijos" (antes "Ir a Por pagar"). Al 115 % el botón termina en 424 px (antes, bajo la barra).
- **Reservas, Metas e Inversión**: "Separa hoy lo que pagarás después" con el puente a Límites; "Ponle fecha a lo que quieres lograr" con el puente a Reservas en lugar del aviso de 13 px; "Haz crecer lo que no vas a necesitar pronto" con "Ir a mi fondo" y registrar como secundario, y la razón en la línea mientras el fondo no esté completo.
- **Tino según el ancho en em** (consulta de contenedor): 104, 64, 48 o sale la primera vez; 56, 48 o sale al volver. Poses nuevas con interina: frascos (explica) y catalejo (anima).
- Pruebas: `orientacion.test.js` unitaria (+4) y E2E (+8: axe y 44 px en los dos temas, la acción sin desplazar a 393 y 360 con la letra al 115 %); se ajustan las de Reservas, Metas e Inversión vacías.

### feat(orientacion): ORI.1a, el (?) y la hoja "¿Para qué sirve?" en el teléfono · 2026-12-04

[ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D2 a D4, lienzo "Finko · Orientación, vacíos y Tino (móvil)". Ficha nueva: [`contexto/orientacion.md`](contexto/orientacion.md). SW v903.

- **El (?)**: en el encabezado de Gastos, Ahorro, Movimientos, Calendario, Me deben, Mis cuentas y Análisis, antes del ojo, solo bajo 1024px. En Gastos y Ahorro explica la pestaña activa. Queda con datos: Tino se va, la explicación no.
- **La hoja**: el texto del ADR 016 tal cual (Fijos, Deudas y Movimientos estrenan uno), "Bueno saber", "Lo verás también en" y las filas que llevan al lugar correcto: en Ahorro los cuatro lugares con "estás aquí", en Gastos "No va aquí". Tocar una fila cierra la hoja y navega.
- **Encabezados**: los de Más pasan a columnas explícitas (título, (?), ojo, +), con la línea de la sección a todo el ancho. Con la letra grande en un teléfono angosto cede la teja, que es decorativa: el nombre no se parte y el ojo sigue de 44 (consulta de contenedor en em).
- **Piezas para las rebanadas que siguen**: `htmlPuente()` (la fila punteada con la ruta de la barra) y la primera visita en `config.seccionesVistas`, con lectura defensiva y sin subir el esquema.
- Pruebas: `orientacion.test.js` unitaria (17) y E2E (7, axe y zonas de 44 px en los dos temas).

### feat(ahorro): AHO.3, el compromiso del fondo avisa en Inicio · 2026-12-04

[ADR 214](DECISIONS/214-compromiso-del-fondo-en-inicio.md) (cierra la consecuencia del 213). Fichas: [`contexto/ahorro.md`](contexto/ahorro.md) e [`inicio.md`](contexto/inicio.md). SW v902.

- **Motor**: aviso `fondo-compromiso` (`avisoCompromisoFondo()`): fondo activo, compromiso y período sin cumplir, desde 7 días antes del cierre; trae lo que falta. Severidad media, sin interruptor propio.
- **Teléfono**: el día del cierre, "Tu compromiso de esta quincena · Cierra hoy" en Atención hoy, y tocarla abre "Aportar al fondo"; antes, "Compromiso del fondo" en Esta semana, sin signo, como una reserva.
- **Escritorio**: entre lo próximo de "Lo que tienes que pagar"; lo de hoy dice "hoy", no "en 0 días".
- Pruebas: `fondo-compromiso-inicio.test.js` (14).

### feat(ahorro): AHO.2, Ahorro sin Todo y con la cabecera de Gastos · 2026-12-04

[ADR 213](DECISIONS/213-ahorro-sin-todo-como-gastos.md) (revisa el 212 D1 y D2). Ficha: [`contexto/ahorro.md`](contexto/ahorro.md). SW v901.

- **Sin Todo**: Ahorro tiene cuatro lentes (Fondo, Reservas, Metas, Inversión). La entrada "Ahorro" abre el fondo y `#ahorro` redirige ahí, con la pestaña Fondo marcada. Sale `ui/ahorro-todo.js`. Lo que Todo avisaba de las reservas ya lo dice Inicio.
- **La cabecera es la de Gastos**: el nombre arriba (teja, "Ahorro" y el ojo) y debajo las cuatro pestañas en dos pares que se envuelven en 2 x 2 si no caben; ya no se deslizan ni llevan la línea de para qué. Las reglas de estilo de Gastos se comparten (`:is(.bloque-gastos, .bloque-ahorro)`).
- **Router**: con un hash redirigido, la navegación se marca con el destino, no con el hash viejo.
- Pruebas: `bloque-ahorro.test.js`, `router.test.js`, `hub-ahorros` y `movil-mv2` al ADR 213; sale `ahorro-todo.test.js`.

### feat(ahorro): AHO.1g, Fondo, Reservas e Inversión del lienzo · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D10 y D11. Ficha: [`contexto/ahorro.md`](contexto/ahorro.md), [`contexto/apartados.md`](contexto/apartados.md) y [`contexto/inversion.md`](contexto/inversion.md). SW v900.

- **Fondo**: "Tienes" y "Te faltan" en dos tarjetas; los aportes en una tarjeta, sin teja y con el día, tres a la vista y "Ver los N aportes".
- **Reservas**: "faltan $X" en la pastilla, la pista de la rayita al pie y "Nueva reserva" al final.
- **Inversión**: "Pusiste a crecer" con "+$X al vencer"; "Tu etapa" con lo que pusiste y lo que pone el tiempo en una barra; el aviso del fondo con cuánto lleva; las filas con la cifra a la derecha y "10,2% EA · vence el 3 de jun de 2027".
- **Nada cortado** (D11): capturas a 320 px con la letra al 130 % y a 430 px. **Cierra AHO.1: el lienzo "Finko · Ahorro" queda aplicado entero.**
- Pruebas: `ahorro.test.js`, `apartados.test.js`, `inversiones.test.js` y `movil-mv2` al día con el lienzo.

### feat(ahorro): AHO.1f, aportar al fondo en papel · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D9. Ficha: [`contexto/ahorro.md`](contexto/ahorro.md). SW v899.

- **"Aportar al fondo" en su libreta verde**: el sello "FONDO", "Hoy te cubre 1 mes de 3" y "Apartas" con el teclado de Finko y las fichas "Tu compromiso" y "Lo que falta". Viene con lo que te falta del compromiso.
- **Los días que ganas**: "Después cubres tus gastos fijos hasta el Sábado 16 de enero", "Antes, hasta el 11 de enero: 5 días más" y la barra partida en los meses de la meta, con lo que sumas rayado.
- **El compromiso con este aporte** ("Con esto lo cumples"), "No sale de tus cuentas" y la fecha ("Hoy, jueves 3 de diciembre"), que se toca para cambiarla. El botón dice la cifra: "Aportar $300.000".
- Pruebas: `ahorro.test.js` (`papelAporteFondo` y el formulario en papel) y el E2E nuevo `ahorro-aportar-fondo`.

### feat(metas): AHO.1e, aportar a una meta en papel · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D8. Ficha: [`contexto/metas.md`](contexto/metas.md). SW v898.

- **"Aportar a una meta" en su libreta**: el sello "APORTE", la meta con su silueta y "Llevas $2.010.000 de $2.500.000", y "Aportas" con el teclado de Finko y las fichas "Tu cuota" y "Lo que falta". Viene con tu cuota.
- **El antes y el después**: "Después llevas $2.255.000 de $2.500.000 · 90%", la barra con lo que tenías y lo que sumas (rayado) y "Antes 80% / Después 90%"; con el papel completo, "Después te faltan $245.000" o "Con este aporte logras tu meta".
- **"Sale de" al final**, con lo que le queda y "es donde la guardas, bolsillo Viaje"; se toca para cambiar la cuenta. El botón dice la cifra: "Aportar $245.000".
- Pruebas: `metas.test.js` (el formulario en papel y `papelAporteMeta`) y el E2E nuevo `ahorro-aportar-meta`.

### feat(metas): AHO.1d, nueva meta en papel y teclado · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D7. Ficha: [`contexto/metas.md`](contexto/metas.md). SW v897.

- **La libreta se arma con lo que respondes**: el nombre se escribe en el papel; "¿Qué es?" con las siluetas en tejas (Viajes, Vivienda, Vehículo... y "Otra: eliges su ícono") y "Prefiero no elegir"; la teja punteada toma su forma.
- **"¿Cuánto necesitas reunir?"** con el teclado de Finko: "Necesitas" grande con la cifra en palabras; **"¿Para cuándo la quieres?"** con el calendario y "Sin fecha": la fecha grande, "En 209 días" y el plan ("14 aportes de $200.000, uno por quincena").
- **Con todo respondido**, el héroe con la silueta de 96 ("Viajes · empieza en $0"), los renglones que se tocan, el plan, "Agrega si quieres" (Dónde lo guardas, Sé más específico, Nota, cada uno con su línea de debajo) y "Guardar meta".
- **Desde la libreta**, cada renglón abre el formulario en su pregunta. El motor gana `data-papel-mas` y `data-papel-mas-sub`; el calendario de Finko quita lo elegido con ''.
- Pruebas: `metas.test.js` (el formulario en papel, `papelNuevaMeta` y los pasos de la libreta), `preguntas.test.js` y el E2E nuevo `ahorro-nueva-meta`.

### feat(metas): AHO.1c, la libreta de una meta y la meta lograda · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D5 y D6. Ficha: [`contexto/metas.md`](contexto/metas.md). SW v896.

- **La libreta**: el papel con lomo morado y sello "META"; la silueta de 96 con "Reuniste" y el porcentaje; renglones que se tocan para cambiarlos (Necesitas, Para el, Guardado en, Es para) y el plan, que no; lo que falta en "Agrega si quieres".
- **Tus aportes**: la perforación y cada aporte con su día, de dónde salió ("Distribuir, desde Bancolombia") y el saldo que dejó; al final "Antes", lo que ya tenías al empezar a anotar.
- **La lograda**: Tino "Lograste tu meta", la silueta llena en verde, el sello "LOGRADA" con su fecha y "Necesitabas" en verde; sin "Aportar".
- Pruebas: `metas.test.js` (la libreta, "Agrega si quieres", los aportes con saldo, la lograda, el ojo y `libretaMeta`), `movil-mv2`, `smoke` y `guardado-en`.

### feat(metas): AHO.1b, Metas y Metas vacía del lienzo · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D3 y D4. Ficha: [`contexto/metas.md`](contexto/metas.md). SW v895.

- **La siguiente meta en grande**: la de plazo más cercano abre "Con plazo" con su silueta de 92 sobre la tabla, el porcentaje, "En 27 días", "Te faltan", lo reunido de cuánto, "Para el miércoles 30 de dic", el plan ("2 aportes de $245.000, uno por quincena") y "Aportar $245.000".
- **Las demás en fila**, sin barra: la silueta de 56, "30% · $1.140.000 de $3.800.000" y "30 de abr · 10 aportes de $266.000"; sin plazo, "Ponle fecha"; cumplidas, "Lograda el 30 de nov" con lo reunido a la derecha. "Nueva meta" al final; sale la pista.
- **La tarjeta morada** con la barra blanca y "25% de $31.300.000 · te faltan $23.400.000"; el aviso del fondo con "1 mes de 3" en negrita.
- **Metas vacía**: Tino en su sol, "¿Para qué quieres ahorrar?", "Crear mi primera meta" y el aviso de Reservas con su enlace.
- Pruebas: `metas.test.js` (la grande, las filas, el vacío, `cuandoMeta`), `smoke` y `movil-mv2` al ADR 212.

### feat(ahorro): AHO.1a, la cabecera del bloque y Todo · 2026-12-03

[ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D1 y D2, del lienzo "Finko · Ahorro" (pedido directo); revisa el ADR 125. Ficha: [`contexto/ahorro.md`](contexto/ahorro.md). SW v894.

- **Una cabecera para el bloque**: teja, "Ahorro" y el ojo de la lente en las cinco; el riel `Todo | Fondo | Reservas | Metas | Inversión` con la vigente en píldora y su rayita, y bajo el riel para qué sirve la lente. A 320 px el riel se desliza, con la vigente entera y un desvanecido del lado que tiene más.
- **Todo (`#ahorro`)**, que abre la entrada "Ahorro": "Tienes guardado" en el bosque con las cuatro píldoras; el estante de metas con su silueta y "Casi"; "Pide tu atención" (la reserva que vence, la lista para usar y el compromiso del fondo, cada una con su botón); y los tres últimos aportes con "Ver todos" hacia Movimientos.
- Pruebas: `ahorro-todo.test.js` (11) y `bloque-ahorro.test.js` con Todo; `router.test.js`, `hub-ahorros` y `movil-mv2` al ADR 212.

### feat(analisis): CYA.2c, Tu situación del lienzo · 2026-12-03

[ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D16; cierra CYA.2 y el lienzo "Finko · Calendario y Análisis", aplicado entero. Ficha: [`contexto/analisis.md`](contexto/analisis.md). SW v893.

- **La salud en una escala por tramos** (crítica, ajustada, buena y excelente, a su medida) con su marca en el puntaje, "De crítica a excelente" y "A 1 punto de Buena". Tonos propios en los dos temas (`--fk-escala-*`).
- **"De dónde sale el 59" en la tarjeta**: los cuatro factores en dos columnas con cifra, barra y lo que miden; el más bajo, en ámbar. Sale la hoja de los factores.
- **"Lo que realmente tienes"**: "Tienes" y "Debes" en barras de la misma escala y "Tus deudas pesan el 30% de lo que tienes."; las filas dicen todos los nombres, con la cifra en el renglón del título (ya no se corta la lista de deudas).
- **Accesibilidad medida**: `a11y-calendario-analisis.test.js` pasa axe (WCAG 2.2 AA) y mide zonas de 44 px tocando en el Calendario, el taco, Tus gastos, la hoja del periodo, el año, una categoría y Tu situación, en los dos temas.
- Pruebas: `analisis-lienzo.test.js` suma 3 (19); `analisis-telefono` y `movil-mv2` sin la hoja de los factores; `a11y-calendario-analisis.test.js` (4). Unitarias 6676/6676, E2E 717/717 (2 saltadas) con `--workers=2`.

### feat(analisis): CYA.2b, el detalle de una categoría del lienzo · 2026-12-03

[ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D15. Ficha: [`contexto/analisis.md`](contexto/analisis.md). SW v892.

- **La cabeza** dice "11% de tus gastos de noviembre, en 14 gastos" y la cifra se encoge con el ancho; **el límite** lleva su cifra en negrita y la barra del color de Gastos (ámbar si se pasa).
- **"En qué se va"**: cada subcategoría con su teja, su cifra, su barra y su parte; "Sin detalle", en gris, dice que junta "Otra cosa" y lo anotado antes de las subcategorías. Salen la barra apilada y su frase.
- **"Cómo ha cambiado"** dice de qué meses sale el promedio ("Tu promedio de junio a octubre"; con uno solo, "Lo de octubre", nunca "los 1 meses"); a 320 px con la letra al 130 % las cifras parten en dos renglones antes que pisarse.
- **"Tus gastos más grandes"**: la ficha con el día en mayúsculas y "Viernes 13, con Nequi" o "en efectivo" (la regla de Tesorería); en el año, con el mes.
- Pruebas: `analisis-lienzo.test.js` suma 5 (16). Unitarias 6673/6673, E2E 713/713 (2 saltadas) con `--workers=2`.

### feat(analisis): CYA.2a, Tus gastos del lienzo en el teléfono · 2026-12-03

[ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D10 a D14, del lienzo "Finko · Calendario y Análisis". Ficha: [`contexto/analisis.md`](contexto/analisis.md). SW v891.

- **El periodo en una fila**: "Mes" abre la hoja "¿Qué quieres mirar?" con las cuatro preguntas y la pastilla "‹ Noviembre ›" recorre; salen las cuatro pastillas y la del encabezado. La cabecera dice "Qué pasa con tu dinero y por qué".
- **El total en el bosque y gráficas que se consultan**: tocar, arrastrar o las flechas eligen un día o un mes y la caja dice qué pasó ("Llevabas $1.400.000; octubre al día 15: $1.500.000"); en la semana y el año, "Ver noviembre". La leyenda nombra los dos meses con su cifra y el mes en curso del año va rayado.
- **"Otras 8 categorías"** con sus nombres se despliega en su sitio (sale "Ver menos"). **El día** dice "en 3 gastos" y cada gasto trae lo anotado, su categoría y la cuenta.
- **El primer mes no compara** ("3 gastos desde el miércoles 2" y el aviso de cuándo podrá); un periodo sin gastos va en su tarjeta; sin ningún gasto, Tino y "Mientras tanto, mira tu situación de hoy".
- **A 320 px con la letra al 130 %** la cifra del total se encoge con la tarjeta y la cifra de una fila baja de renglón antes que pisar el nombre.
- Pruebas: `analisis-lienzo.test.js` (11); `analisis-periodo` y `analisis-categoria` a la fila nueva; E2E `movil-mv2` con la hoja del periodo y la consulta de la gráfica. Unitarias 6668/6668, E2E 713/713 (2 saltadas) con `--workers=2`.

### feat(agenda): CYA.1, el Calendario del teléfono en el lienzo · 2026-12-03

[ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D1 a D9, pedido directo con el lienzo "Finko · Calendario y Análisis". Ficha: [`contexto/calendario.md`](contexto/calendario.md). SW v890.

- **La banda del mes** en el bosque: "Te queda en diciembre", el ojo, "Entra" y "Sale" con sus íconos nuevos y lo próximo con la fecha entera; la sección vuelve a decir "Tus pagos e ingresos con fecha".
- **El mes con marcas** (entra, sale, pagado y meta, hasta tres y "+N"), el día que el lector oye entero ("Miércoles 2: dos pagos, dos vencidos") y la leyenda de lo que aparece.
- **La agenda**: "Vencido" con "Pagar los N" (el lote de Por pagar), lo que viene por día partido por tu ingreso ("Antes de tu ingreso", "Desde tu ingreso del 15") y "Ya pagaste N" plegado. Otro mes: "Volver a hoy"; enero desde el día 1; noviembre con lo que quedó vencido.
- **El día es una hoja de taco**: el número grande, "Hoy" o "Ayer", Entra, Sale y Falta pagar, cada cosa con su estado y los saltos al día anterior y siguiente con algo. Un día vacío lleva a lo siguiente con fecha.
- **Sin nada con fecha**, Tino con su calendario y "Agregar un pago fijo"; un mes sin nada, "está despejado". Sale `htmlListasMes()` y su CSS.
- Pruebas: `agenda-telefono.test.js` (18), `agenda` y `gastos-cifras-vencimientos` al calendario nuevo; E2E `movil-mv2` con el bloque CYA.1. Unitarias 6657/6657, E2E 712/712 (2 saltadas) con `--workers=2`.

### feat(personales): MCD.1i, "Me pagó" en el talón · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D12; cierra la iniciativa MCD.1. Ficha: [`contexto/me-deben.md`](contexto/me-deben.md). SW v889.

- **"Me pagó" es el vale "Devolución"**: quién y cuánto le prestaste, "Ya te pagó $200.000 en 2 pagos" y, en el talón, "Te paga hoy" con el teclado de Finko y la ficha "Todo lo que falta"; la barra crece y una línea dice qué queda ("Después te debe", "Con esto te pagó todo" en verde, "Solo te debe" si se escribe de más).
- **Completo**: "Entra a Bancolombia · Tendrás $2.600.000", los pagos de antes, "Te habrá devuelto el 80%" y "Registrar $200.000".
- Pruebas: E2E de punta a punta con el saldo y lo pagado (`mis-cuentas-papel.test.js`); `movil-mv2` al título "Me pagó". Unitarias 6639/6639 (2 saltadas por la fecha), E2E 708/708 (3 saltadas) con `--workers=2`.

### feat(personales): MCD.1h, registrar un préstamo en el vale · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D11. Ficha: [`contexto/me-deben.md`](contexto/me-deben.md). SW v888.

- **El formulario del préstamo es papel**: a quién se escribe en el vale (las personas a las que ya le prestaste, como fichas), cuánto con el teclado de Finko y el talón que repite "Te debe", y de dónde salió con su saldo o "No salió de una cuenta".
- **Completo**: "Salió de · Te quedan $1.900.000", la fecha y "Agrega si quieres" con cuándo te lo devuelve, para qué fue y si le cobras interés; "Guardar préstamo".
- **En todo papel que pregunta la cuenta**, el saldo baja a su renglón antes que pisar el nombre (320 px al 130 %).
- Pruebas: E2E del préstamo con cuenta (por ficha) y sin cuenta (`mis-cuentas-papel.test.js`); `smoke` (PE.7) con la opción nueva. Unitarias 6639/6639 (2 saltadas por la fecha), E2E 707/707 (3 saltadas) con `--workers=2`.

### feat(personales): MCD.1g, el vale del préstamo · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D10. Ficha: [`contexto/me-deben.md`](contexto/me-deben.md). SW v887.

- **La hoja del préstamo es un vale**: el cuerpo con quién y para qué fue, "Le prestaste", de dónde salió y lo pactado (en rojo si pasó); la perforación y el talón rosa con "Te debe", "Te devolvió el 40%" y cada pago. Abajo, "Me pagó"; la papelera, junto a la ✕.
- **Pagado**: el talón en verde con el sello "Pagado" y cuánto tardó ("antes del 30 de nov que acordaron").
- **Cada renglón abre "Editar préstamo" en su pregunta** (`abrirEnPaso`).
- **Borrar dice qué vuelve a cada cuenta** ("Vuelven a Bancolombia +$300.000") y lo prestado y devuelto a ella.
- Pruebas: E2E del vale, el pagado y borrar (`mis-cuentas-papel.test.js`); `personales-telefono`, `registro-saldo` y `movil-mv2` al vale. Unitarias 6639/6639 (2 saltadas por la fecha), E2E 705/705 (3 saltadas) con `--workers=2`.

### feat(personales): MCD.1f, la vista de Me deben del lienzo · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D8 y D9. Ficha: [`contexto/me-deben.md`](contexto/me-deben.md). SW v886.

- **La cabecera con su frase y el "+"**; el total en el bosque con lo devuelto y las iniciales de quienes te deben ("3 personas te deben").
- **Cada préstamo con sus iniciales**, lo devuelto en verde, la fecha pactada en rojo o ámbar, "Solo seguimiento" como etiqueta y "Me pagó" bajo el círculo; sale la nota "Toca el círculo".
- **"+ Registrar un préstamo" cierra la lista** y el puente "¿Tú le debes a alguien? Eso va en Gastos › Deudas" lleva a Deudas.
- **Nadie te debe**: bajo el banner, el vale vacío dibujado, "Nadie te debe dinero", un solo botón y el puente.
- Pruebas: E2E de la vista, el vacío y 320 px al 130 % (`mis-cuentas-papel.test.js`); `personales-telefono` y `movil-mv2` a la vista nueva (la del ojo de toda pantalla exime a Me deben vacío, que no tiene montos). Unitarias 6639/6639 (2 saltadas por la fecha), E2E 701/701 (3 saltadas; "dos dispositivos abiertos" de `nube` pasó al reintento; la del ojo de `movil-mv2` se ajustó al vacío y su archivo pasó entero) con `--workers=2`.

### feat(cuentas): MCD.1e, la tarjeta de crédito en su papel · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D7. Fichas: [`contexto/mis-cuentas.md`](contexto/mis-cuentas.md), [`contexto/deudas.md`](contexto/deudas.md). SW v885.

- **La ficha de la tarjeta** (en Mis cuentas y en Deudas): sello "Tarjeta de crédito", la tarjeta dibujada con su banco y su cupo, "Te queda disponible" con el medidor "Usaste $1.250.000 de tu cupo", "Pagar $350.000" y en par "Sacar un avance" y "Ver en Deudas".
- **Agregarla pregunta el cupo, lo que debes, la cuota y su día**: el papel dibuja la tarjeta y, bajo "Debes hoy", lo disponible o "Pasaste el cupo por" en rojo; "Guardar tarjeta" con la nota de que queda en Deudas.
- `ui/papel.js` gana `htmlTarjetaPapel` y `htmlMedidorPapel`; la cabecera de la ficha de toda deuda baja el nombre bajo la papelera a 320 px.
- Pruebas: E2E del alta de punta a punta y de la ficha (`mis-cuentas-papel.test.js`); `tarjeta-en-mis-cuentas` y `formularios-telefono` al papel de la tarjeta. Unitarias 6639/6639 (2 saltadas por la fecha), E2E 699/699 (3 saltadas; "dos dispositivos abiertos" de `nube` pasó al reintento) con `--workers=2`.

### feat(cuentas): MCD.1d, la cuota de manejo y los datos para recibir en el papel · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D3. Ficha: [`contexto/mis-cuentas.md`](contexto/mis-cuentas.md). SW v884.

- **"Cuota de manejo" pregunta cuánto y qué día** (teclado de Finko y la rejilla de días) y queda en su renglón: "$18.000 el día 5". "Quitar la cuota" la saca.
- **"Datos para que te consignen" pregunta la llave por tipo** en pastillas, con "+ Otra llave" y "+ N.° de cuenta"; el renglón dice "Tu llave de correo" o, con varios, cada uno.
- **El motor gana dos atributos**: `data-opcional-abre` (la ficha de un opcional prende su interruptor y recorre sus preguntas) y `data-saltar-quita` (saltar apaga ese interruptor). Desde la ficha, el renglón de la cuota y "Número de cuenta" abren su pregunta (`abrirEnPaso`).
- Escritorio no cambia: el interruptor y los campos de siempre (`smoke`, `llaves`).
- Pruebas: E2E de la cuota y la llave de punta a punta (con el gasto fijo de la cuota), "Quitar la cuota" y la ficha (`mis-cuentas-papel.test.js`); unitaria de las preguntas ocultas y sus renglones. Unitarias 6639/6639 (2 saltadas por la fecha), E2E 697/697 (3 saltadas) con `--workers=2`.

### feat(cuentas): MCD.1c, agregar una cuenta en papel · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D3 a D5. Ficha: [`contexto/mis-cuentas.md`](contexto/mis-cuentas.md). SW v883.

- **Retoma un borrador sin commitear** que la otra máquina dejó preparado en el `main` de OneDrive (11 h quieto): se llevó a un worktree, se revisó contra el lienzo y se completó.
- **"Agregar" sin pasos** y el formulario de la cuenta en papel azul: el sello dice qué es, quién con su logo, "Tienes hoy" y el 4x1000 con sus dos opciones explicadas.
- **El efectivo es una pregunta y su botón guarda**: `data-seguir-guarda` en `ui/preguntas.js` sirve a cualquier papel de una sola pregunta.
- **"Guardaste Banco de Bogotá"** con "Tu dinero en cuentas sube a" y "Ver" (abre la ficha); la fila nueva va arriba con "Nueva" hasta salir de la sección.
- **Todo aviso con acción** baja la acción y la ✕ a su renglón cuando no caben (320 px al 130 %): antes partía palabras.
- "Nueva" va en el `::after` del saldo: un `<span>` oculto entraba en el texto de la cifra en escritorio. Se poda `.guardado-aqui` (sin uso desde MCD.1b).
- Pruebas: unitarias del papel y de "Nueva" (`mis-cuentas-papel.test.js`); E2E de ahorros y efectivo de punta a punta (`mis-cuentas-papel.test.js`); `formularios-telefono`, `registrar-sheet` y `movil-mv2` al título "Agregar", sin pasos, y al papel. Unitarias 6638/6638 (2 saltadas por la fecha), E2E 694/694 (3 saltadas) con `--workers=2`.

### feat(cuentas): MCD.1b, la ficha de la cuenta es su papel · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D6. Ficha: [`contexto/mis-cuentas.md`](contexto/mis-cuentas.md). SW v882.

- **La hoja de la cuenta es el papel "Cuenta"** (o "Efectivo"), en azul: quién, "Tienes", el 4x1000, la cuota de manejo, "Para recibir" con "Copiar" y "Guardado aquí"; lo que falta, en "Agrega si quieres". Abajo, "Ver sus movimientos"; la papelera, junto a la ✕.
- **Cada renglón abre "Editar cuenta" en su pregunta** con el valor puesto: `abrirEnPaso` pasa a `ui/preguntas.js` y lo usan Mis cuentas y Deudas.
- **Eliminar dice qué cambia**: "Tu dinero en cuentas −$2.400.000" y, con cuota de manejo, que deja tus fijos.
- **"Guardado aquí" dice si está dentro del saldo o si ya salió**, con su bolsillo. El dato enmascarado de "Para recibir" se sigue viendo al tocarlo; la zona táctil del renglón no tapa "Copiar".
- Pruebas: unitarias de la ficha y de los efectos (`tesoreria.test.js`, `mis-cuentas-papel.test.js`); E2E de la ficha, el paso del saldo, eliminar y 320 px al 130 % (`mis-cuentas-papel.test.js`); `guardado-en`, `llaves` y `movil-mv2` al papel. `miles.test.js` toca "Tienes" (la ficha tiene varios renglones de editar). Unitarias 6636/6636 (2 saltadas por la fecha), E2E 692/692 (3 saltadas) con `--workers=2`.

### feat(cuentas): MCD.1a, la vista de Mis cuentas del lienzo · 2026-12-02

[ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D1, D2 y D13; abre la iniciativa MCD.1 (pedido directo con el lienzo "Finko · Mis cuentas y Me deben"). Ficha: [`contexto/mis-cuentas.md`](contexto/mis-cuentas.md), podada bajo su techo. SW v881.

- **La cabecera vuelve a tener la frase y el "+"** en esta sección (revisa el ADR 157 D2 solo aquí); sin cuentas, ni el ojo ni el "+".
- **El orden es del CSS**: la sección es una columna flexible y "Tus tarjetas" sube con `order` bajo "Transferir o retirar"; el marcado y escritorio no cambian. "Solo informativo" se ve por fin bajo 1440 px (`.tesoreria-lb` lo ocultaba desde el ADR 080).
- **"Transferir o retirar" abre la hoja de registrar en "¿A dónde fue el dinero?"** (acción `registrar-transferir`); escritorio sigue con sus dos botones.
- **La fila del ingreso dice cuándo llega y a qué cuenta**; la hoja de la fila sigue con cuántos días faltan (la parte corta es `data-solo-fila`).
- **"Reparte tus $X" es la tarjeta de siempre compactada**, con su botón cubriéndola: una fila aparte duplicaba la acción y los E2E de escritorio tocaban la oculta.
- **El 4x1000 nombra la cuenta** ("desde Davivienda") y pierde la frase de la nómina y la AFC: es el único texto que cambia también en escritorio.
- **Un nombre igual al banco no se repite ni se corta**; a 320 px con la letra al 130 % la cifra baja a su renglón.
- `pnpm capturas` saca Mis cuentas, sus fichas y sus formularios, y Me deben; `FK_COMPLETA=1` saca la página entera.
- Pruebas: unitarias nuevas en `mis-cuentas-papel.test.js`; E2E nuevo `mis-cuentas-papel.test.js` (la vista, sus dos salidas, el vacío y 320 px al 130 %); `tesoreria.test.js`, `detalle-fila.test.js`, `a11y.test.js` y `movil-mv2.test.js` al lienzo. Las E2E que tocaban "Transferir entre cuentas" o "Retirar efectivo" en el teléfono (`retiro`, `retiro-tarjeta`, `movil-mv2`) pasan por la fila; la de GAS.4a mira Metas; la del 4x1000 de `smoke.test.js`, el texto nuevo. Unitarias 6633/6633 (2 saltadas por la fecha), E2E 689/689 (3 saltadas) con `--workers=2`.

### feat(gastos): GAS.20g, las fichas del gasto y de la deuda son su papel · 2026-12-01

[ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md) D13; cierra GAS.20. Fichas: [`contexto/papel.md`](contexto/papel.md), [`contexto/gastos-registro.md`](contexto/gastos-registro.md) y [`contexto/deudas.md`](contexto/deudas.md). SW v880.

- **La ficha de un gasto** es su papel "Comprobante": la cifra, la categoría con su detalle y la pastilla, "Sale de" y "Fecha", la nota. Cada renglón se toca y vuelve su control con el valor puesto; al volver, el cambio se guarda solo con "Deshacer". Abajo, "Toca un renglón para cambiarlo.", "Repetir este gasto" y la salida a Movimientos; la papelera, junto a la ✕. Sale la factura del teléfono.
- **La ficha de una deuda** es su papel "Deuda": quién, "Te falta", la cuota del mes con su vencimiento (en ámbar si venció), "Se paga", la tasa y, en una tarjeta, el cupo; lo que falta, en "Agrega si quieres". Cada renglón abre "Editar deuda" en su pregunta. Abajo, "Abonar $410.000" y "Ver sus pagos"; la papelera, junto a la ✕.
- **A 320 x 568 el papel completo ya no empieza cortado** al volver de la tira (también en el gasto nuevo).
- `pnpm capturas` saca "Ficha de un gasto" y "Ficha de una deuda".
- Pruebas: unitarias de las dos fichas (`gastos-telefono.test.js`, `compromisos.test.js`, `tarjeta-en-mis-cuentas.test.js`); E2E nuevo `fichas-papel.test.js` (las dos fichas a 393 y a 320) y en `a11y-gastos.test.js` (axe y zonas de 44 en los dos temas); `movil-mv2.test.js` y `formularios-telefono.test.js` al papel. Unitarias 6617/6617 (2 saltadas por la fecha), E2E 683/683 (5 saltadas; el puntaje de Análisis de `smoke.test.js` pasó al reintentar) con `--workers=2`.

### feat(gastos): GAS.20e, el nuevo gasto en papel y teclado · 2026-12-01

[ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md) D6. Fichas: [`contexto/papel.md`](contexto/papel.md) y [`contexto/gastos-registro.md`](contexto/gastos-registro.md). SW v879.

- **El papel "Comprobante"**, en coral, crece con lo respondido: "Gastaste" con su lectura, "Falta la categoría", la categoría con su teja y lo que fue con la pastilla de necesidad o deseo, y al final "Sale de" y "Fecha" con "Agrega si quieres: Nota". Sin barra de pasos ni "Volver": cada renglón se toca para volver a su pregunta.
- **Abajo, la pregunta de ahora**: "¿Cuánto gastaste?" con los gastos de siempre como fichas y "Listo"; "¿En qué fue?" con todas las categorías en dos columnas (la que no cabe toma la fila); "¿Qué fue?" en pastillas y "¿Fue una necesidad o un deseo?" debajo; al final, "Guardar gasto".
- **Si no cabe, la tira** con la cifra y lo que falta; tocarla abre el papel con "Sigues en".
- **Si la cuenta no alcanza**, "Sale de" va en ámbar y la bandeja pregunta "¿Con qué completas los $15.000?" con las cuentas que lo cubren; el gasto se guarda repartido entre las dos y "Deshacer" quita las dos partes.
- **"Sale de" y "Fecha" se apilan** si un nombre no cabe en su mitad (`apilarParPapel`), también en el abono, donde a 320 "Bancolombia" se montaba sobre "Fecha".
- Los renglones del papel tienen el freno del toque (ADR 199 D15). La ficha de un gasto guardado sigue con su factura (GAS.20g).
- Pruebas: unitarias del gasto reescritas en papel (`gastos-telefono.test.js`: el recorrido, completar con otra cuenta, la cuenta, la fecha, la nota, el 4x1000, el detalle; las de la factura pasan a la ficha) y de `apilarParPapel`; E2E en `gastos-registro.test.js` (de principio a fin y a 320 x 568), `movil-mv2.test.js` y `telefonos.test.js` (D11 se mide en el tope de la hoja). Unitarias 6616/6616 (2 saltadas por la fecha), E2E 678/678 (5 saltadas) con `--workers=2`.

### feat(gastos): GAS.20f, pagar un fijo y pagar varios en papel · 2026-12-01

[ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md) D12. Fichas: [`contexto/papel.md`](contexto/papel.md) y [`contexto/deudas.md`](contexto/deudas.md). SW v878.

- **Pagar un fijo** ("Marcar pagado" en el teléfono, con dos o más cuentas): la hoja es el papel del pago ("Pagar Arriendo"), con el fijo y su mes, "Pagas" y "Sale de" con lo que le queda a la cuenta; abajo, "¿Desde qué cuenta pagas?" con cómo queda cada una ("No alcanza: tiene $342.500" en ámbar). Marcar otra cuenta la dice en el papel.
- **`cuenta-helper.js` no importa la interfaz**: recibe `papel: { titulo, pintar(cuenta) }` y el dominio arma el papel con `htmlPapelPago` y `saleDePapel` (`ui/papel.js`); el abono usa la misma "Sale de".
- **Pagar varios**: las filas del lote van en el papel, con "Pagas en total" y "Sale de" (la habitual si todos la comparten; si no, la de mayor saldo). "Pagar 3 pagos" paga sin otra hoja si esa cuenta alcanza; tocar "Sale de", o una que no alcanza, abre la hoja de la cuenta con "Volver" y "Completa el pago". El título sigue diciendo el estado ("Pagos vencidos").
- **Si no cabe**: el pago de un fijo se desliza entero con el botón abajo; en el lote, a 360 px o menos, la cifra de cada pago baja bajo su nombre.
- `pnpm capturas` saca "Pagar un fijo" y "Pagar varios".
- Pruebas: unitarias de `saleDePapel`, `htmlPapelPago`, la hoja de la cuenta en papel (también el toque en el texto del botón) y el lote en papel; E2E nueva `pagar-papel.test.js` (390 y 320 px), la hoja en papel en `a11y-gastos.test.js` y las de Inicio que abrían la hoja con el botón del lote, que ahora la abren con "Sale de". Unitarias 6614/6614 (2 saltadas por la fecha), E2E 677/677 con `--workers=2`, 5 saltadas por la fecha.

### feat(limites): GAS.20d, el nuevo límite y los gastos hormiga en papel · 2026-12-01

[ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md) D10 y D11. Fichas: [`contexto/papel.md`](contexto/papel.md) y [`contexto/limites.md`](contexto/limites.md). Va en el mismo commit que GAS.20c (SW v877).

- **El límite arma su papel a mano** (`renderFormLimiteTelefono`): su hoja ya se repintaba en cada paso, así que no pasa por el motor. Sin "Atrás": tocar la categoría en el papel vuelve a elegirla y tocar lo que abarca pregunta "¿Todo Restaurantes o solo una parte?".
- **Las categorías** en una rejilla con la teja ancha, sin áreas, con "Llevas $107.000" o "Sin gastos"; la que ya tiene límite, apagada.
- **El máximo viene propuesto** por el motor (LIM.1c) con su medidor ("Llevas", "Quedan" o "Te pasas por", `htmlMedidorLimite`); "El mes pasado gastaste" es la ficha y salen los tres montos sugeridos. "Listo" sin cifra no sigue.
- **Gastos hormiga** por el motor: el tope en el papel y "Este mes, con ese tope: 6 compras por $41.000"; el máximo al mes en "Agrega si quieres".
- Pruebas: unitarias del papel del límite (la tira, las categorías, lo que abarca, el medidor) y E2E reescritas en `gastos-pestanas.test.js` (solo una parte, la primera vez, gastos hormiga) y `a11y-gastos.test.js`.

### feat(deudas): GAS.20c, abonar a una deuda en papel · 2026-12-01

[ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md) D9. Fichas: [`contexto/papel.md`](contexto/papel.md) y [`contexto/deudas.md`](contexto/deudas.md). SW v877.

- **El papel del abono** (`_htmlPapelAbono`, lo pinta `_pintarPapelAbono`): la deuda con su teja, "Abonas" y "Después te faltan" (o "Saldas la deuda"); "Sale de" y "Fecha" vienen puestos y salen en el papel completo. El remate dice la cifra: "Abonar $410.000".
- **Las fichas sobre el teclado** (`data-atajos` en `ui/preguntas.js`): "La cuota" y "Toda la deuda" escriben su cifra sin seguir.
- **La cuenta que no alcanza** lo dice en ámbar en su renglón; tocar "Sale de" abre las cuentas desplegadas (`plegable: false` en `cuenta-helper.js`).
- **`ui/papel.js`**: el renglón y la cifra del papel salen de `views/formularios.js` (que los reexporta) junto a una fila nueva con ícono, para que el límite los use sin importar otro dominio.
- De paso, la unitaria de GAS.12d esperaba los opcionales del fijo sin "Primer pago" (cambio de GAS.20b).
- Pruebas: unitarias del motor (fichas, lo que va al final), de `ui/papel.js` y del papel del abono; E2E del abono en `formularios-deuda.test.js` y `registrar-destinos.test.js`. Unitarias 6608/6608 (2 saltadas por la fecha), E2E 673/673 con `--workers=2`, 5 saltadas por la fecha.

### feat(fijos): GAS.20b, el gasto fijo en papel y teclado · 2026-12-01

[ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md) D4 y D7. Ficha nueva: [`contexto/papel.md`](contexto/papel.md). SW v876.

- **El papel del fijo** (`_htmlPapelFijo`, lo pinta `_pintarPapelFijo`): "Pagas $85.000 cada mes", qué es (la empresa con su categoría debajo, o la categoría) con su teja, y "Se paga / El 15 de cada mes / El próximo, el 15 de diciembre". Sin pasos ni Revisar: el papel completo es el resumen, con débito automático, número de contrato y nota al final.
- **¿Qué pagas?**: las cuatro familias aplanadas en dos columnas (escritorio no cambia); el nombre baja a dos renglones equilibrados antes que cortarse.
- **La teja ancha** (`ui/tejas.js`, `[data-tejas-ancha]`): la teja cuya palabra más larga no cabe a media fila toma la fila entera.
- **La empresa** solo si es un servicio, con "¿Qué empresa es?", logos de 44 en cuatro columnas y "No está aquí" como una teja más.
- **¿Cada cuánto y qué día?** en una pregunta: el riel (Mensual, Quincenal, Anual, Otra) y los días; tocar el día sigue. El primer pago es parte de la pregunta solo con "Una sola vez" o "Todos los días"; para lo demás va en "Agrega si quieres" (ADR 187 D4 sigue en pie). Sin el aviso del calendario.
- **El motor** pregunta lo que no tiene respuesta (no solo lo que tiene un `required` vacío) y avisa al dominio al cambiar de pregunta (`preguntas:ir`); lo opcional del papel dice su título ("Número de contrato").
- Pruebas: unitarias del papel del fijo (`htmlSePagaPapel`, la cifra con "cada mes", el formulario sin pasos); E2E del fijo en papel reescritas en `movil-mv2.test.js` (cuánto, qué pagas, la empresa, cada cuánto; Streaming sin empresa; crear categoría), `a11y-gastos.test.js`, `opciones-una-linea.test.js`, `smoke.test.js` y GAS.12d en `gastos-pestanas.test.js`. Unitarias 6600/6600 (2 saltadas por la fecha), E2E 671/671 con `--workers=2`, 5 saltadas por la fecha.

### feat(gastos): GAS.20a, el papel crece y se recoge · 2026-12-01

[ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md) D2, D3 y D8, página "Propuesta 3: toda la sección Gastos" del lienzo "Finko · Formularios de deuda"; cambia el D4 del [ADR 208](DECISIONS/208-papel-y-teclado.md). Fichas: [`contexto/captura.md`](contexto/captura.md) y [`contexto/deudas.md`](contexto/deudas.md). SW v875.

- **El papel crece con lo que respondes** (`ui/preguntas.js`, modo `data-papel`): un renglón se ve si es el de ahora o si ya tiene respuesta; lo que falta va en una sola línea al final ("Falta cuánto le debes y cómo le pagas"), sin renglones punteados. Las partes sin renglones a la vista se esconden y los cortes solo van entre partes que se ven.
- **Si no cabe, se recoge**: con el control alto o la pantalla baja, el papel pasa a una tira con la teja, la cifra (o quién es) y lo que falta; tocarla abre el papel entero con "Sigues en ¿Cuánto le debes?" abajo, que la vuelve a recoger. Con la tira se desliza el teclado, con un desvanecido. A 393 x 873 la deuda no la necesita; a 320 x 568, sí.
- **Cada operación, su color** (`data-papel-color`, `--fk-papel-ahora`): tokens coral, índigo y girasol para las rebanadas que siguen; sin el atributo, frambuesa.
- **Deudas**: sus renglones dicen qué falta (`data-papel-falta`); "¿Quién es para ti?" en tres columnas (dos bajo 360 px).
- `pnpm capturas <carpeta> a,b` saca solo esas pantallas y `FK_VIEWPORT=320x568` las saca en otro tamaño.
- **El CHANGELOG rota**: noviembre cerró; sus últimas entradas entraron a `changelog/2026-11.md` y las que estaban ahí pasaron a `2026-11-c.md`.
- De paso, cuatro unitarias y ocho E2E dependían del día y fallaban el 1 de diciembre, también en `main`: la tendencia de Análisis con gastos del día 2 (pasan al 1), "cruza el año" con trece meses (pasa a doce), el compromiso cumplido que en diciembre nombra el año, los chips de vencimiento con un día pasado que no existe el 1 y el 2 (se saltan), la semilla de Movimientos sin el pago del 24 antes del 24 (se adelanta a hoy), un fijo creado en enero que el 1 salía vencido (se crea hoy), el límite de Transporte con el gasto de ayer en otro mes (hoy, el 1) y dos de desplazamiento con los 24 gastos del mes plegados en un día (se saltan hasta el 8).
- Pruebas: unitarias del motor (`faltaEnPalabras`, lo que se ve, los cortes, la tira y "Sigues en") y E2E de la tira a 320 x 568 en `formularios-deuda.test.js`. Unitarias 6598/6598 (2 saltadas por la fecha), E2E 671/676 con `--workers=2`, 5 saltadas por la fecha.

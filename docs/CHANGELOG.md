# Changelog - Finko Claude

> Revisado: 2026-12-25.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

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
- La misma revisión, con listas de 30, emojis y nombres vacíos, destapó otros: un emoji salía partido en las iniciales, lo que pesa poco decía "0 %", y el círculo para elegir cuenta no se veía en el tema claro.
- En el computador, a 1024 px, la página se corría de lado con cualquier dato: la columna del contenido no podía ser más angosta que lo que tenía adentro.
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
- Las pruebas de la pantalla anterior se reescribieron o se quitaron con ella.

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

### feat(inicio): INI.11, "Por resolver" junta los avisos en Inicio · 2026-12-22

[ADR 284](DECISIONS/284-los-avisos-viven-en-inicio.md), ficha [`contexto/por-resolver.md`](contexto/por-resolver.md). SW v1054. Solo el teléfono.

- Una sola lista con lo que espera una decisión: tres a la vista, "Ver todos" trae el resto, cada fila con su botón. Sin pendientes, "Estás al día".
- Los pagos que faltan del mes pasan a la fila "Calendario", con lo que queda libre. "Pagar los N" ahora es "Marcar varios pagos juntos", dentro de "Ver todos".
- "Ahora no" deja un dato que falta o un límite pasado para el mes siguiente.
- Salen de las secciones los avisos que ya están en Inicio: señales de las pestañas de Gastos, franja de Límites, gasto repetido, necesidad o deseo y el interés que falta. Los que no tienen lugar en Inicio se quedan.
- Retirados con su CSS: `#modal-avisos-hoy`, "También necesita tu atención", la lista del mes y Tino en la hamaca.
- Los indicadores de Avanzado achican la cifra en vez de partirla (a 320 px).
- Pruebas del diseño anterior reescritas (16 E2E y 7 unitarias); nuevas en `por-resolver.test.js`.

### feat(deudas): DEU.3, por cuál deuda empezar y cuánto baja cada pago · 2026-12-22

[ADR 283](DECISIONS/283-deudas-dice-por-cual-empezar.md), ficha [`contexto/deudas-telefono.md`](contexto/deudas-telefono.md). SW v1053. La pantalla, solo en el teléfono; el interés, en toda la app.

- **Cambia una cifra:** un pago baja la deuda sin el interés del mes ni lo cobrado de más. Los pagos anteriores no se tocan.
- Las deudas van numeradas: primero lo vencido, después según avalancha o bola de nieve, con la recomendada marcada y lo que se ahorra.
- El plan guía y no cambia ninguna cuota; "Aplicar este plan" sale del teléfono, igual que las dos puertas y el inventario.
- "Ya lo pagué" con un toque, otro valor con atajos, pago mínimo y total de la tarjeta, y qué fue lo que cobraron de más. Todo se deshace.
- Avisa si la cuota no baja la deuda y si el interés pasa del máximo oficial del mes. Sin dato oficial, no avisa.
- Una deuda pasa a Fijos o a Me deben, y un fijo a cuotas pasa a Deudas.
- Pruebas del diseño anterior reescritas en 11 archivos E2E; 35 unitarias y 10 E2E nuevas.

### feat(marcas): MK.6, trece empresas con su logo · 2026-12-22

[ADR 281](DECISIONS/281-el-logo-de-la-empresa.md) D4 y [027](DECISIONS/027-logos-de-marca-a-color-excepcion-monocromo.md); ficha [`contexto/sistema-visual.md`](contexto/sistema-visual.md). SW v1052.

- EPM, ETB, DirecTV, Starlink, Móvil Éxito, Virgin Mobile, Kalley Móvil, Microsoft 365, McAfee, ViX, Win+ Fútbol, YouTube Music y Amazon Music dejan las iniciales. HBO Max pasa al logo completo.
- Con logos largos va solo el símbolo (DirecTV, McAfee, Microsoft, Starlink) o la palabra que se lee en pequeño (éxito).
- Win+ Fútbol llegó como imagen: se calcó de ella. Virgin Mobile se calcó de su vector, que pesaba 119 KB.
- WOM sigue por fuera del catálogo (ADR 172 D1).

### refactor(ui): REG.3, contar algo es del botón Registrar · 2026-12-22

[ADR 282](DECISIONS/282-registrar-es-la-puerta-para-contar.md). SW v1051. Solo el teléfono.

- Sale la caja de voz y foto de Fijos y la de ingresos en Mis cuentas; ahí, "Un ingreso" abre la pantalla de contarlo.

### fix(gastos): MK.5, vuelven los logos de las empresas · 2026-12-22

[ADR 281](DECISIONS/281-el-logo-de-la-empresa.md). SW v1050.

- Fijos, Día a día, Registrar y sus recibos los habían perdido en el rediseño; Movimientos y la lista de Gastos no los tenían.
- "Prime" a secas ya se reconoce. "Azul claro" no pinta el logo de Claro.
- EPM sigue con iniciales hasta tener su archivo oficial.

### feat(gastos): MON.3, lo que cobran en dólares se ve en pesos · 2026-12-22

[ADR 280](DECISIONS/280-lo-que-cobran-en-dolares.md); fichas [`contexto/anotar.md`](contexto/anotar.md), [`contexto/fijos-telefono.md`](contexto/fijos-telefono.md) y [`contexto/dia-a-dia.md`](contexto/dia-a-dia.md). SW v1049. Solo el teléfono.

- Un gasto en otra moneda ya no pide los pesos si se sabe la tasa: queda como estimado hasta poner lo que cobró el banco.
- Un fijo en dólares sale en pesos ("Cerca de") y entra así en lo que falta del mes.
- "Cada 15" es quincenal, y "cada mes" ya no queda en el nombre del fijo.
- Palabras como "con" o "del" ya no hacen que un gasto se confunda con un fijo que las tiene en su nombre.
- Las pruebas que esperaban pedir los pesos siempre se reescribieron.

### feat(gastos): FIJ.3, de Día a día a Fijos y al revés · 2026-12-22

[ADR 279](DECISIONS/279-fijo-o-del-dia-a-dia.md); fichas [`contexto/fijos-telefono.md`](contexto/fijos-telefono.md) y [`contexto/dia-a-dia.md`](contexto/dia-a-dia.md). SW v1048. Solo el teléfono.

- Al pasar un gasto, el total de Día a día de este mes baja y el de Fijos sube; el saldo y los meses anteriores no cambian.
- La sugerencia "¿Es un gasto fijo?", que abría el formulario, se retiró; sus pruebas se reescribieron para la tarjeta nueva.
- La tarjeta también sale en un mes sin gastos todavía.
- "No lo he pagado" ahora dice "Todavía no lo he pagado".

### feat(fijos): FIJ.2, la factura con varios servicios se reparte · 2026-12-22

[ADR 278](DECISIONS/278-una-factura-con-varios-servicios.md); ficha [`contexto/fijos-telefono.md`](contexto/fijos-telefono.md). SW v1047. Solo el teléfono.

- La luz, el agua, el gas y el aseo de una misma factura quedan cada uno en su pago, o todos en uno solo. Se pregunta una vez por empresa.
- Los valores leídos solo se usan si suman el total; lo demás queda en "Otros cobros".
- Lo ya anotado de esa factura se reemplaza y de la cuenta sale la diferencia.
- "Ya pagué los servicios, 191 mil" y el mensaje del banco con solo el total piden repartirlo antes de guardar.
- Borrar el pago que reúne varios (también en el computador) devuelve los que tenía adentro.

### feat(fijos): FIJ.1, cuánto falta este mes y pagar contándolo · 2026-12-22

[ADR 277](DECISIONS/277-fijos-se-pagan-contandolo.md); ficha [`contexto/fijos-telefono.md`](contexto/fijos-telefono.md). SW v1046. Solo el teléfono.

- "Ya pagué la luz, 92 mil" marca la luz también desde Registrar y Día a día: antes dejaba un gasto suelto y la luz seguía pendiente.
- El valor de un servicio pasa a ser el promedio de sus últimos tres pagos, así que lo que falta del mes puede cambiar frente a la versión anterior.
- Lo que usa el fondo de emergencia se avisa antes de guardar.
- Lo automático se sigue confirmando con un toque; ningún texto promete un aviso en una fecha.
- **Arreglo en Registrar:** "ChatGPT US$20" se guardaba como $20 pesos. Lo que está en dólares o euros ahora pide cuánto cobraron en pesos, también en el mensaje del banco y la factura.
- Marcar un pago mirando un mes anterior lo deja con fecha de ese mes; un fijo con varios meses sin marcar sale una sola vez.
- Las pruebas del teléfono sobre la tarjeta, las filas y el vacío anteriores de Fijos se reescribieron para la pantalla nueva.
- "Cada 6 meses", "cada 2 meses" y "cada 3 meses" dichos con número ya se entienden; antes solo con palabras.

### feat(gastos): DIA.1, Día a día por piezas y el gasto como recibo · 2026-12-22

[ADR 276](DECISIONS/276-dia-a-dia-por-piezas.md); ficha [`contexto/dia-a-dia.md`](contexto/dia-a-dia.md). SW v1045. Solo el teléfono.

- Corregir y borrar tienen una sola función en el dominio, que usan el recibo y el formulario; borrar devuelve cómo deshacerlo.
- El límite pasado va en ámbar también en Inicio y Límites: el rojo queda para lo vencido.
- La pestaña activa de la barra de abajo es verde en todas las secciones (en Gastos era roja).
- Con el ojo cerrado las piezas quedan iguales: el tamaño también cuenta cuánto.
- Salieron del teléfono la comparación con el mes anterior, la tarjeta que quedaba pegada al bajar y el resumen de seis meses de Día a día.
- En el calendario de Registrar, el día elegido salía blanco sobre blanco: ya se ve.
- Las pruebas del teléfono sobre la tarjeta, el vacío con tejas y la ficha del gasto anteriores se reescribieron para la pantalla nueva.

### feat(registrar): REG.2, "¿Qué anotamos?", una sola pantalla para anotar · 2026-12-22

[ADR 275](DECISIONS/275-una-sola-pantalla-para-anotar.md); ficha [`contexto/anotar.md`](contexto/anotar.md). SW v1044. Solo el teléfono.

- Una frase puede traer varios gastos, y cada uno conserva su cuenta y su día.
- La colilla de pago se reconoce y anota el neto; antes entraba como un gasto.
- El gasto, el ingreso, el pago de Me deben y el extracto tienen una sola función para guardar, que usan la pantalla y el formulario.
- El lienzo ofrecía "Guardar así" cuando no alcanza: se cambió por usar, completar o corregir, porque ninguna cuenta baja de cero.
- Repintar en el `change` del valor se comía el toque en el botón siguiente: ahora espera lo que dura un toque.
- Las pruebas del teléfono que abrían la hoja de tejas y la hoja de voz del gasto se reescribieron: ahí se abre la pantalla nueva.

### feat(copia): UBI.2, contraseña, envío y recuperación en el teléfono · 2026-12-22

[ADR 274](DECISIONS/274-guardar-una-copia-y-recuperarla.md); ficha [`contexto/sistema-visual.md`](contexto/sistema-visual.md). SW v1043.

- En Android se comparte como `.txt` porque el navegador no deja compartir `.json`; recuperar lee los dos.
- La copia lleva dentro su propia fecha: antes, al recuperarla, Finko decía que nunca se había guardado una.
- Recuperar rechaza un archivo que no sea de Finko; la importación del computador solo mira que sea JSON.
- Un interruptor con `data-action` que no repinta vuelve solo a su sitio (la acción delegada cancela el toque): ahí va `change`.

### feat(navegacion): UBI.1, Más en tres grupos, buscar en todo Finko y un color por parte · 2026-12-22

[ADR 272](DECISIONS/272-un-color-para-cada-parte.md) y [273](DECISIONS/273-ubicarse-mas-y-buscar.md); ficha [`contexto/sistema-visual.md`](contexto/sistema-visual.md). SW v1042. Solo el teléfono.

- Más pasa de hoja a sección (`#mas`): Atrás vuelve a ella y en el computador lleva a Inicio.
- Cada línea de Más respeta el ojo de su propia sección hasta que se toque el de Más.
- El buscador entiende palabras de la calle ("tope", "le debo") y montos ("más de 100 mil"), sin internet. También trae fijos, deudas y personas, que el lienzo no pedía.
- El "+" de los encabezados se oculta con CSS y no se borra: el botón central de la barra lo usa.
- Las pruebas de la hoja Más, de la lupa que iba a Movimientos y del "+" del encabezado se reescribieron: esas piezas ya no existen.

### feat(primer-uso): INI.10, tu nombre y dónde está tu dinero · 2026-12-22

[ADR 271](DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md); ficha [`contexto/inicio.md`](contexto/inicio.md). SW v1041.

- Dos pantallas en vez de cinco. No se pregunta el nivel ni el tipo de cuenta: se empieza en Principiante y los bancos quedan como ahorros.
- El borrador vive en `config.primerUso` y se guarda en cada tecla; quien cierra vuelve al mismo punto.
- `llegada()` decide qué muestra Inicio con los datos, sin guardar marcas. Reemplaza "Tus primeros pasos" en el teléfono; el computador conserva su guía.
- En el camino del niño acepta quien lo cuida.
- Se fueron las pruebas del nivel al empezar, de la guía "N de 3" y de la oferta de salario al empezar: esas pantallas ya no existen.

### feat(inicio): INI.9b e INI.9c, qué hacer si no alcanza y lo propio de Avanzado · 2026-12-22

[ADR 270](DECISIONS/270-inicio-por-niveles-en-el-telefono.md) D8 a D10; ficha [`contexto/inicio.md`](contexto/inicio.md). SW v1040.

- "Ver opciones" guarda un plan que no mueve dinero. "Esperar un ingreso" caduca la víspera del pago: ese es el recordatorio.
- El fondo que hay que ir a sacar, o que tiene fecha, sale del disponible del teléfono. Se pregunta una vez y se cambia tocando su pieza.
- `infra/festivos.js` calcula los festivos por ley, sin tabla anual.
- El patrimonio de Avanzado usa las cuentas de Análisis; sin el total de una deuda no se dice.

### feat(inicio): INI.9a, Inicio por niveles en el teléfono · 2026-12-22

[ADR 270](DECISIONS/270-inicio-por-niveles-en-el-telefono.md) D1 a D7; ficha [`contexto/inicio.md`](contexto/inicio.md). SW v1039. Lienzo aprobado.

- "Puedes gastar" de Principiante ya no cuenta el fondo de emergencia, en los dos anchos: la cifra baja para quien tiene uno. Sin fijos ni deudas anotados, en el teléfono no se promete nada.
- "Atención hoy" y "Esta semana" son una sola lista hasta fin de mes que suma lo mismo que se descuenta arriba (`infra/inicio.js`, con prueba).
- `styles/inicio.css` es la única hoja de Inicio en el teléfono: salieron unas 150 reglas de `identidad.css` y `responsive.css`.
- `ui/hamaca.js` quedó sin uso y sin cablear; borrarlo espera confirmación.

### fix(telefono): TXT.1, enlaces largos y la frase del pago automático · 2026-12-22

Sin ADR (aplica el 199 D2); ficha [`contexto/telefonos.md`](contexto/telefonos.md). SW v1038.

- Un enlace o código sin espacios se salía de su fila en Día a día y Movimientos, y en la factura del gasto pasaba por debajo de la papelera y la ✕. Ahora baja de renglón.
- Solo se parte lo que tiene más de 20 letras seguidas (`traeEnlaceLargo()`): con `break-word` para todos los nombres se partían palabras comunes junto a la cifra que flota.
- En la factura de un gasto fijo, "Desactivado. Actívalo si tu banco lo descuenta solo" se lee entero.

### feat(inicio): SEM.1, tu semana con Tino · 2026-12-22

[ADR 269](DECISIONS/269-tu-semana-con-tino.md); ficha [`contexto/semana.md`](contexto/semana.md). SW v1037. Pedido directo.

- De lunes a miércoles, Inicio en el teléfono ofrece la semana en tres pasos: cómo te fue, lo que hiciste bien y lo que sigue. El resumen que el ADR 087 sacó de Inicio vuelve como invitación, no como panel.
- Se puede elegir algo para cuidar; el lunes siguiente cuenta cómo le fue, también si subió.
- Con menos de tres gastos en una semana no resume ni compara.

### feat(inicio): REG.1, regreso sin regaño · 2026-12-22

[ADR 268](DECISIONS/268-regreso-sin-regano.md); ficha [`contexto/regreso.md`](contexto/regreso.md). SW v1036. Pedido directo.

- Tras 5 días sin anotar, Inicio en el teléfono saluda con Tino y ofrece "Ponte al día": corregir el saldo de cada cuenta y decir qué se pagó. Tras 30, "Empezar desde hoy".
- La diferencia se reparte sola entre los pagos marcados y un ajuste de saldo; no crea gastos inventados.
- La ausencia sale de lo anotado, no de cuándo se abre la app.

### feat(config): salario mínimo 2027 y el dólar dice que es el oficial · 2026-12-21

Sin ADR (aplica el 224 y el 246); ficha [`contexto/configuracion.md`](contexto/configuracion.md). SW v1033. Pedido directo.

- `LEGAL_POR_ANIO[2027]`: salario $1.927.746 y auxilio $294.254 (acuerdo de la Comisión de Concertación del 15-12-2026), UVT $55.673 (proyecto de resolución DIAN del 25-11-2026). Rigen solos desde el 1 de enero; falta poner el número del decreto y de la resolución final cuando salgan.
- El dólar no estaba atrasado: $3.445,69 es la TRM que rige del 19 al 21 de diciembre. Lo que la persona ve en otros sitios es el precio del mercado durante el día, que no tiene fuente gratis y oficial. El título pasa a "Dólar hoy (TRM oficial)" y la línea dice que Google y las casas de cambio muestran el del mercado (SW v1034).
- En diciembre, "Salario mínimo" dice cuánto será desde el 1 de enero.

### feat(niveles): Análisis sencillo para Principiante, con consejos · 2026-12-21

[ADR 266](DECISIONS/266-analisis-sencillo-para-principiante.md) (modifica el D7 del ADR 230); ficha [`contexto/niveles.md`](contexto/niveles.md). SW v1032. Pedido directo.

- Tres cifras que cuadran: te entró, salió (también cuotas y fijos pagados; la compra con tarjeta no) y te queda, o "Te faltó" en ámbar. "¿En qué se fue?" reparte lo mismo que suma Salió.
- "Fíjate en esto": hasta tres consejos de su mes (`consejosDelMes()`): salió más de lo que entró, lo que falta pagar no cabe, el ritmo del mes, más que el mes pasado, compras pequeñas, lo que más pesa, la tarjeta, sin ingresos o "Vas bien".
- Intermedio y Avanzado no cambian.

### fix(config): Ajustes cabe en celulares angostos y con letra grande · 2026-12-21

[ADR 267](DECISIONS/267-ajustes-con-el-diseno-nuevo.md); ficha [`contexto/configuracion.md`](contexto/configuracion.md). SW v1035. Captura de un Android de 360 px donde "Principiante" se salía del botón.

- Los niveles van uno debajo del otro cuando no caben los tres en una fila. El corte es una consulta de contenedor en `em`, así que también salta con la letra grande del teléfono.
- Con poco ancho, el nombre de la tarjeta se achica antes de partir una palabra, la cifra de Valores al día baja debajo de su nombre y las filas pierden algo de aire a los lados.
- En el teléfono el dólar se llama "Dólar oficial", con una línea más corta que dice la diferencia con Google.
- E2E nuevo a 320, 360 y 393 px con la letra al 130 %: nada se sale y ninguna palabra se parte.

### feat(config): Ajustes con el diseño nuevo, en el teléfono · 2026-12-21

[ADR 267](DECISIONS/267-ajustes-con-el-diseno-nuevo.md) (cambia el 250 y el 265 en el teléfono); ficha [`contexto/configuracion.md`](contexto/configuracion.md). SW v1031. Diseño aprobado en Claude Design.

- Cuatro grupos (Tú, Valores al día, Tu información, Finko) y "Borrar todo" al final, aparte y en rojo. Cada fila con ícono, nombre corto y una línea de para qué sirve.
- Arriba, la tarjeta con tu nombre (el lápiz abre su mini-hoja) y los tres niveles en un toque, con una frase corta (`corta` en `NIVELES`).
- Guardar y recuperar una copia, Impuestos, Compartir y Buscar actualización se hacen con un toque; "Reparar la app" sale solo después de buscar. Valores al día es para leer, sin la inflación.
- Lo que el diseño no traía se conserva: el candado, la contraseña de la copia y el borrado del navegador van juntos en "Proteger tus datos"; "Acerca de" sale y la versión va en Buscar actualización.

### feat(config): Ajustes, solo lo que sirve · 2026-12-21

[ADR 265](DECISIONS/265-ajustes-solo-lo-que-sirve.md) (retira el 229 D1-D2; extiende el 230); ficha [`contexto/configuracion.md`](contexto/configuracion.md). SW v1028. Pedido directo.

- Salen Apariencia (el tema tiene su botón arriba), "Tamaño de la letra" con su muestra "Tu dinero disponible hoy" y el bloque de atajos. Un `fk_letra` guardado se borra al arrancar.
- Centavos va en Tu perfil y, como Impuestos, solo desde Intermedio: `centavosActivos()` deja todo redondeado en Principiante sin cambiar el dato.
- Respaldo: guardar, restaurar y borrar. El CSV y el informe salen de Ajustes (el informe sigue en Análisis); el código del CSV queda sin botón.
- "Tus categorías" sale solo con alguna propia; Comparte Finko es un botón (sin hoja del sistema, copia el enlace); "Acerca de Finko" dice la versión con su número y trae "Buscar actualización".
- El interruptor de los atajos vive en la lista que abre "?", que se abre siempre.

### feat(documentos): Finko lee el extracto del banco · 2026-12-21

[ADR 264](DECISIONS/264-leer-el-extracto-del-banco.md) (saca HF.4d de NUBE.4 y extiende el 091 P4 a `IngresoPuntual`); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1027. Pedido directo.

- "Elegir imagen o PDF" reconoce el extracto: lista cada movimiento con su fecha, nombre corto, categoría y valor, y dice si todos cuadran con los saldos del banco.
- Vienen marcadas las compras, los costos y lo que entró; las cuotas, transferencias, ahorro y lo ya anotado (mismo valor, a un día o menos) no. "Agregar" no mueve el saldo de la cuenta y el aviso ofrece Deshacer.
- `filasDeTextoPdf()` conserva la `x` de cada trozo y el PDF con texto se lee hasta 40 páginas.
- Fuera: PDF con contraseña, Excel o CSV del banco, extracto de tarjeta de crédito y ajustar el saldo al del extracto.

### feat(gastos): el negocio, arriba en la factura del gasto · 2026-12-21

[ADR 263](DECISIONS/263-el-negocio-arriba-en-la-factura.md) (extiende el 258); fichas [`contexto/gastos-registro.md`](contexto/gastos-registro.md) y [`contexto/documentos.md`](contexto/documentos.md). SW v1026. Pedido directo.

- `Gasto.compra.negocio`: el recibo y el mensaje del banco lo llenan con el lugar; en el teléfono la nota ya no lo repite. Se corrige en "Datos de la factura" o tocando el nombre.
- Sin nota, el negocio es el nombre del gasto en las listas, los avisos de cuotas, la hormiga, los recurrentes, la categoría por comercio y el CSV.
- Fuera: lo dicho por voz sigue poniendo el lugar en la nota (va junto con quién); los gastos viejos no se tocan.

### refactor(config): Ajustes ya no pregunta cómo recibes tus ingresos · 2026-12-21

[ADR 262](DECISIONS/262-ajustes-sin-como-recibes-tus-ingresos.md) (cambia el 136 D2); ficha [`contexto/configuracion.md`](contexto/configuracion.md). SW v1025. Pedido directo.

- Tu perfil queda con el nombre. La situación laboral ya guardada no se borra al guardar el perfil y Renta la sigue usando.
- Sin situación guardada, el encuadre del veredicto de renta ya no manda a Ajustes: da el consejo genérico.

### feat(apartados): Reservas para lo que no tienes presente y suma mucho · 2026-12-21

[ADR 261](DECISIONS/261-reservas-para-lo-que-no-tienes-presente.md); ficha [`contexto/apartados.md`](contexto/apartados.md). SW v1024. Pedido directo.

- Una sola frase para Reservas en la ayuda, la sección, la casa de Ahorro y la tarjeta viva; ejemplos de aseo personal, ropa y regalos en lugar del SOAT.
- Plantillas: "Productos personales" es "Aseo personal"; entran "Aseo del hogar" y "Ropa y zapatos", y las tres van a la vista.

### fix(orientacion): la ayuda del (?) se desplaza y es más corta · 2026-12-21

[ADR 260](DECISIONS/260-la-ayuda-del-signo-cabe-y-se-lee-rapido.md) (cambia el 215 D2); ficha [`contexto/orientacion.md`](contexto/orientacion.md). SW v1023. Pedido directo.

- La hoja "¿Para qué sirve?" no se podía desplazar: `.modal` corta con `overflow: hidden` y `.para-que__body` no tenía scroll. Ahora el cuerpo se desplaza y no mueve la página de fondo.
- Textos de una o dos frases (140 letras como tope, antes hasta 330), "Bueno saber" de a lo sumo dos, sin "Lo verás también en" y sin las notas en las filas de Ahorro. El banner de escritorio (ADR 016) no cambia.
- Tests: la regla de hoja corta en `orientacion.test.js` (unitario) y un E2E a 320 x 480 que llega al pie de la hoja desplazando (falla sin el arreglo).

### feat(niveles): NIV.2c, Principiante con más ayuda y Avanzado con menos avisos · 2026-12-21

[ADR 230](DECISIONS/230-niveles-de-experiencia.md) D15 y D16; ficha [`contexto/niveles.md`](contexto/niveles.md). SW v1022. Pedido directo: los niveles como una escuela.

- Principiante: "Puedes gastar $X hasta fin de mes" en Inicio (`cuantoPuedesGastar()`, el motor de "Pagar los N" con el último día del mes como hoy). Con pagos mayores que el dinero, dice cuánto falta en vez de una cifra negativa.
- Principiante: en Deudas, qué deuda atender primero en una frase (`deudaPrimero()` traduce la recomendación del motor; dice lo mismo que la revisión de Intermedio).
- Avanzado: sin Gastos fantasma, sin "Finko revisó tus deudas" (queda "¿Cómo salir más rápido?") y sin el aviso "Tus suscripciones". Intermedio no cambia.
- Tests: 7 unitarios nuevos en `niveles-piezas`.

### feat(categorias): CAT.5, las categorías que Finko reconoce solo · 2026-12-21

[ADR 259](DECISIONS/259-las-categorias-que-finko-reconoce.md); ficha [`contexto/categorias.md`](contexto/categorias.md). SW v1021, schema v61.

- Día a día suma Tecnología (recargas = necesidad, apps = deseo) y subcategorías que caían en Otros: cigarrillo, SOAT, terapias, uniformes, pipeta, lavandería, cosas del bebé.
- Fijos suma Transporte escolar, Parqueadero, Ayuda a la familia y Donaciones; Donaciones es no esencial (Estilo de vida).
- Deudas suma Negocio y "Jefe o empresa". La natillera sale de Deudas (la deuda que ya la tiene la conserva) y entra a Metas como ahorro.
- Lo dicho reconoce las palabras nuevas (`_CATEGORIA_POR_PALABRA`, `_SUB_POR_PALABRA`, `_FIJO_POR_PALABRA`, `_RELACION`).
- Migración v61: una propia con el nombre de una nueva se une a la de Finko (`CATEGORIAS_NUEVAS_V61`).
- Tests: 10 unitarios nuevos (`categorias-nuevas`), 8 ajustados; 2 E2E ajustados (textos de deuda).

### feat(gastos): lo que sirve de la factura (hora, pagaste con, factura y NIT) · 2026-12-21

[ADR 258](DECISIONS/258-lo-que-sirve-de-la-factura.md); fichas [`contexto/gastos-registro.md`](contexto/gastos-registro.md) y [`contexto/documentos.md`](contexto/documentos.md). SW v1019. Sin migración: `Gasto.compra` es opcional.

- Solo cuatro datos y solo si existen; IVA, propina y productos siguen en el documento guardado.
- El cambio no se guarda: es `pagaste - monto` (`compraDelGasto()`, `horaDicha()` en `gastos/logic.js`).
- El recibo manda lo seguro en `data-compra-*`; el NIT, solo si cuadra con su dígito de verificación (`_compraDelRecibo()`).
- Al editar en el teléfono, vaciar las casillas borra `compra`; escritorio no la toca. "Repetir" no la copia.
- Tests: 6 unitarios nuevos y 2 ajustados (`gastos`, `gastos-telefono`, `documentos-logic`), 1 E2E nuevo (`gastos-registro`).

### feat(documentos): la cuenta que cambia cada mes deja su valor nuevo · 2026-12-21

[ADR 257](DECISIONS/257-la-cuenta-que-cambia-deja-su-valor-nuevo.md); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1018. Pagar la luz o el internet desde su factura dejaba el fijo con el valor viejo.

- "Pago de X" de una cuenta de Servicios públicos, Internet y TV o Celular dice "Antes $X, ahora $Y" y, al pagar, el fijo queda con el valor nuevo; un aviso trae "Deshacer".
- El arriendo y las suscripciones siguen igual: un pago distinto ahí suele ser un abono.
- Tests: 3 unitarios nuevos.

### style(documentos): escanear un recibo ya no ofrece pegar un mensaje · 2026-12-21

Ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1017. El inicio del escáner repetía "Pegar un mensaje que te llegó", que ya tiene su entrada en Registrar y en la hoja de contarle a Finko. Ahora solo dice "Tomar foto" y "Elegir imagen o PDF".

- Tests: 1 unitario ajustado (`mensajes-banco.test.js`).

### fix(documentos): un solo formulario, y cambiar un dato cambia solo ese · 2026-12-21

[ADR 256](DECISIONS/256-un-solo-formulario-al-hablar.md); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1016. Cerrar la factura de lo dicho devolvía la colilla: la persona veía dos formularios.

- La colilla ya no vuelve. Lo que solo ella tenía (lo que dijiste, el aviso, "¿Va en otro lado?", "Decirlo otra vez") va en una franja bajo el título de la factura (`htmlFranjaDicho`, `_ponerFranja`).
- Con un aviso (ya lo anotaste, cuotas sin tarjeta) también se va directo a la factura, con el aviso en la franja.
- Cambiar de apartado desde la franja cierra esa factura y abre la otra. Cerrar la hoja de la voz suelta lo dicho (`_cancelar`): la franja guarda su copia.
- Factura del gasto (D3): cambiar el valor desde ella ya no vuelve a preguntar la categoría ni en qué fue (`corrige` en `gastos/telefono.js`).
- Tests: 1 unitario reescrito (`apartado.test.js`), 3 E2E reescritos y 1 nuevo (`dictado.test.js`, `dictado-apartados.test.js`).

### style(documentos): textos más cortos en la hoja de contarle a Finko · 2026-12-21

Ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1015 (v1014 queda para la rama del ADR 254 bis de otro hilo). La invitación de cada apartado pasa a una frase ("Cuéntale cuánto gastaste, en qué y cuándo."); se va "Finko lo pone en su lugar y arma la colilla para que la revises". También se acortan la guía de pegar un mensaje, la nota del micrófono del teclado y dos avisos de permiso. El ejemplo del recuadro ("Toca Hablar y di, por ejemplo") se queda: se entiende bien.

- Tests: 1 unitario nuevo (la invitación cabe en 55 caracteres), 2 ajustados (`dictado.test.js`).

### feat(documentos): el mensaje de cualquier empresa · 2026-12-21

[ADR 255](DECISIONS/255-el-mensaje-de-cualquier-empresa.md); ficha [`contexto/documentos.md`](contexto/documentos.md). SW v1013. "Un mensaje del banco" no decía que un SMS de Claro o EPM también sirve.

- "Un mensaje que te llegó": de tu banco, Claro, EPM u otra empresa, en Registrar, el escáner y la hoja.
- `interpretarMensaje()` toma la empresa que manda el mensaje (`empresaDicha()`) como el lugar: "EPM te informa ... $187.450" da EPM.
- Tests: 3 unitarios nuevos, 2 ajustados; 2 E2E ajustados.

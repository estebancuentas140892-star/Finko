# ADR 211 - Calendario y Análisis en el teléfono

**Estado:** Aceptada y aplicada entera el 2026-12-03, en cuatro rebanadas: CYA.1 (el Calendario, D1 a D9), CYA.2a (Tus gastos, D10 a D14), CYA.2b (el detalle de una categoría, D15) y CYA.2c (Tu situación, D16).
**Fecha:** 2026-12-03
**Autores:** el pedido de Esteban ("vamos a aplicar los cambios sugeridos en este enlace"), con el lienzo de Claude Design "Finko · Calendario y Análisis" (`https://claude.ai/artifact/8ewtY3uSoBuPN4RyJUXaLZ`, fuera del repo; páginas "Calendario", "Análisis" y "Pruebas"); Claude Opus 5.5 (implementación)
**Relación:** En el teléfono **revisa** el [ADR 134](134-consultar-del-adulto-en-el-telefono.md) D2 a D5 (la tarjeta del mes, lo del mes en listas y la hoja del día), el [ADR 118](118-el-dia-en-hoja-y-las-hojas-se-cierran-de-tres-formas.md) en lo que la hoja del día muestra (sigue siendo hoja y se cierra igual) y el [ADR 111](111-calendario-el-mes-entero-en-el-telefono.md) (el mes entra entero, ahora con marcas en vez de puntos). **Extiende** el papel del [ADR 209](209-un-papel-para-cada-operacion.md) y el [ADR 210](210-mis-cuentas-y-me-deben-en-papel.md) al día del Calendario (la hoja de taco). En Análisis **revisa** el [ADR 176](176-analisis-en-dos-lentes.md) D2 (las cuatro pastillas del periodo y la del encabezado) D5 ("Ver menos" de las otras categorías), D8 (en el detalle de una categoría, la barra apilada de las subcategorías y su frase) y D9 (los cuatro factores en su hoja y la barra de la salud de un solo color); la anatomía de los periodos (D3) y la comparación a la misma altura (D4) siguen. Escritorio no cambia ([ADR 071](071-calendario-como-mapa-del-mes-en-escritorio.md)); el motor tampoco: `eventosDelMes`, `flujoDelMes`, `pendientesDePagoDelMes` y `pagosPendientesDelMes` ([ADR 081](081-calendario-la-forma-del-mes-entradas-incluidas.md), [ADR 187](187-cada-pestana-con-su-cifra-y-cada-vencimiento-con-su-pago.md)) dan las mismas cifras.

---

## Contexto

El lienzo trae, para el Calendario, siete pantallas a 393 px (el mes en claro y oscuro, enero que viene, sin nada con fecha, el día 15, el de ayer y un día vacío) y una página de pruebas a 320, 360 y 375 px con el texto del sistema al 100, 115 y 130 %. Para Análisis, once (el mes, el año, el día, lo parcial, el periodo, una categoría, tu situación y los vacíos).

Comparado con la app de hoy (capturas del 2026-12-03 sobre `6dcda16b`): la tarjeta del mes dice "Este mes" con una pastilla de entra y sale, la rejilla marca con puntos de color que no dicen qué son, y bajo ella van tres listas ("Vencido", "Lo que falta este mes", "Lo que entró") que repiten el mes en otro orden. El día abre una hoja con tarjetas grises. Quien no tiene nada con fecha ve un mes vacío y un banner.

## Decisión

### D1. El mes, con marcas que se leen

La rejilla de siete columnas con el día en un número grande y, debajo, hasta tres marcas en orden fijo: entra (verde), sale (azul), pagado (gris con chulo) y meta (morado); con más, "+N". Hoy lleva anillo; el día con algo vencido, el número en rojo; el día abierto, relleno. Cada día es un botón que el lector oye entero: "Miércoles 2: dos pagos, dos vencidos", "Hoy, jueves 3: un pago". Encima, el mes con sus flechas y una línea con lo que trae ("11 pagos, 2 ingresos y 2 aportes"); debajo, la leyenda solo con las marcas que aparecen.

### D2. La banda del mes

El bosque con anillos de los demás totales del teléfono: "Te queda en diciembre" (o "Te falta", y en futuro y pasado "Te quedaría" y "Te quedó"), la cifra, el ojo, las pastillas "Entra" y "Sale" con sus íconos nuevos (`i-entra`, `i-sale`) y una línea: en el mes en curso, lo próximo con la fecha entera ("Netflix, hoy", tu ingreso "el 15 de diciembre"); en un mes que viene, que todo está programado. El encabezado de la sección vuelve a tener su línea: "Tus pagos e ingresos con fecha".

### D3. Lo vencido, primero y con su botón

"Vencido" con su suma en rojo; cada fila dice cuándo venció ("Venció ayer, miércoles 2", "Venció el 22 de nov"), cuántos pagos junta un fijo atrasado ("Venció el 15 de jul: 5 pagos") y, en una cuota, lo abonado ("Abonaste $100.000 de $320.000"). Al pie, "Se pagan juntos, desde la cuenta que elijas." y "Pagar los N", que abre el lote de Por pagar. Las filas son las mismas que el lote.

### D4. Lo que viene, partido por tu ingreso

Desde hoy hasta fin de mes, por día ("Hoy, jueves 3", "Mañana, viernes 4", "Sábado 5"), en dos tramos: "Antes de tu ingreso" (con "Hasta el lunes 14") y "Desde tu ingreso del 15". Sin ingreso con fecha, "Esta semana" y "Más adelante en diciembre". Cada fila: el logo o la teja, el nombre, la cifra y una línea de qué es ("Débito automático desde Bancolombia", "Cuota de deuda, cada mes", "Llega a Davivienda"). El aporte a una meta se ve en morado y la primera vez dice que no cuenta en lo que sale.

### D5. Lo pagado, plegado al final

"Ya pagaste 2 en diciembre: Internet y Gimnasio", un botón que despliega las filas con "Ya lo pagaste". Plegado de entrada; se vuelve a plegar al cambiar de mes.

### D6. El día es una hoja de taco

Al tocar un día, la hoja muestra un taco de calendario: el lomo índigo con dos anillas y la hoja de papel crema (fijo en los dos temas, como el comprobante). El número grande, el día de la semana, el mes y una etiqueta de cómo está ("Hoy", "Ayer", "En 12 días"; en rojo si pasó con algo vencido). Debajo, los pares del día ("Entra", "Sale en 2 pagos", "Falta pagar, 2 vencidos"), un corte punteado y cada cosa del día con su estado ("Vence hoy", "Venció ayer", "Te faltan $220.000", "Se debita solo de Bancolombia", "Ya lo pagaste"). Un pago lleva a Por pagar; el ingreso tiene "Distribuir" y la meta "Aportar".

### D7. Saltar al día con algo

Encima del taco, dos botones llevan al día anterior y al siguiente que tienen algo ("Jue 10", "Mié 30"), sin pasar por la rejilla. El foco va al título del día nuevo.

### D8. Otro mes

Un mes que viene muestra lo que vence desde el día 1, sin "Vencido" ni lo pagado; uno que pasó, lo que quedó vencido (por fecha, "Venció el 5 de nov") y lo pagado, sin lo que viene. Fuera del mes en curso aparece "Volver a hoy".

### D9. Vacíos

Sin nada con fecha: Tino con su calendario, "Tus pagos del mes, en un solo lugar", "Agregar un pago fijo" y el enlace a agregar tu ingreso fijo en Mis cuentas; la rejilla sigue debajo. Un mes sin nada (habiendo pagos en otros): "Enero está despejado. No hay pagos ni ingresos con fecha este mes." Un día sin nada en el taco: "No hay pagos ni ingresos este día." y un botón a lo siguiente con fecha ("Jueves 10: Jorge Ospina, $200.000").

### D10. El periodo en una fila, con su hoja

Tus gastos empieza con una fila: a la izquierda el periodo ("Mes", con su flecha), que abre la hoja "¿Qué quieres mirar?" con las cuatro opciones y su pregunta ("Qué gastaste un día, contra tu promedio diario", hasta "Cómo vas, mes a mes, contra tu promedio"); a la derecha, la pastilla "‹ Noviembre ›" que recorre. Elegir cierra la hoja y deja el foco en "Mes". Salen las cuatro pastillas y la del encabezado. La cabecera vuelve a tener su línea: "Qué pasa con tu dinero y por qué".

### D11. El total en el bosque y gráficas que se consultan

El total va en el bosque con anillos de los demás totales. El mes dibuja la línea de este mes (menta) sobre la del anterior (punteada); la semana, siete columnas; el año, doce, con el mes en curso rayado. Tocar o arrastrar la gráfica elige un día o un mes y una caja debajo dice qué pasó ahí ("Domingo 15 de noviembre. Llevabas $1.400.000; octubre al día 15: $1.500.000"); en la semana y el año lleva a ese día o mes ("Ver noviembre"). De entrada se consulta hoy en el mes en curso, el 15 en uno cerrado y la columna más alta en la semana y el año. La leyenda nombra los dos meses con su cifra. Es un deslizador invisible sobre el trazo: se mueve con las flechas, el lector oye la caja entera y el foco se ve en la gráfica.

### D12. "Otras N categorías", con sus nombres y en su sitio

Las cinco mayores y una fila "Otras 8 categorías" con los nombres ("Restaurantes, Servicios, Bus, taxi y apps y 5 más"), que se despliega debajo de sí misma con su chevron. Sale "Ver menos".

### D13. El día dice cuántos y qué

"Gastaste el sábado 28, en 3 gastos." Cada gasto con lo anotado (la descripción, o la subcategoría, o la categoría), su categoría si es otra y la cuenta. La barra del día va en menta contra la marca del promedio.

### D14. El primer periodo y los vacíos

El primer mes (o semana) con gastos no inventa la comparación: "3 gastos desde el miércoles 2" y un aviso punteado, "Aún no hay un mes anterior con qué comparar. Desde enero verás aquí tu ritmo contra diciembre." Un periodo sin gastos va en su tarjeta con Tino tranquilo y "Registrar un gasto del 29". Sin ningún gasto: Tino, "Aquí vas a entender en qué se va tu dinero", "Registrar un gasto" y "Mientras tanto, mira tu situación de hoy".

### D15. El detalle de una categoría

Arriba, "‹ Análisis" y el periodo. La cabeza: la teja, el nombre, "11% de tus gastos de noviembre, en 14 gastos", la cifra, la comparación y lo del periodo anterior. "En qué se va": cada subcategoría con su teja, su cifra, su barra y su parte; "Sin detalle", en gris, dice qué junta. "Cómo ha cambiado": seis meses contra el promedio de los anteriores, que dice de qué meses sale ("Tu promedio de junio a octubre"; con uno solo, "Lo de octubre"). "Tus gastos más grandes": la fecha en una ficha ("13" sobre "VIE"), lo anotado y "Viernes 13, con Nequi" o "Miércoles 18, en efectivo".

### D16. Tu situación

"Hoy, jueves 3 de diciembre" encima de todo. La salud: el rótulo en versalitas, el puntaje con su banda y una escala por tramos (crítica, ajustada, buena y excelente, cada uno a su medida) con una marca cuadrada en el puntaje; debajo, "De crítica a excelente" y cuánto falta para el tramo de arriba ("A 1 punto de Buena"). La frase de lo que más la frena y su salida siguen. "De dónde sale el 59" va en la misma tarjeta: los cuatro factores en dos columnas, cada uno con su cifra, su barra y lo que mide; el más bajo, en ámbar. "Lo que realmente tienes": el neto, "Tienes" y "Debes" en barras de la misma escala y "Tus deudas pesan el 30% de lo que tienes."; las filas dicen todos los nombres ("Cuentas, inversión, metas, reservas y por cobrar"; "3 deudas: Crédito libre inversión, Tarjeta Bancolombia y Jorge Ospina") con la cifra en el renglón del título. La renta sigue con su aviso ("Estás cerca de un tope para declarar").

## Alternativas descartadas

- **Las iniciales en vez del logo.** El lienzo dibuja "AR" o "TI" porque no tiene los logos; la app sí, y son lo que se reconoce de un vistazo (igual que en el [ADR 210](210-mis-cuentas-y-me-deben-en-papel.md)).
- **Conservar las tres listas del ADR 134 D4 bajo el mes.** Repetían el mes en otro orden; el lienzo las reemplaza por una sola agenda partida por el ingreso, que responde "qué pago antes de que me paguen".
- **Una burbuja flotante sobre la gráfica de Análisis.** El dedo la tapa y el lector no la oye; la caja fija debajo se lee siempre.
- **El taco también en escritorio.** El escritorio es un mapa del mes con el día al lado ([ADR 071](071-calendario-como-mapa-del-mes-en-escritorio.md)); el lienzo es del teléfono.

## Ajustes al aplicar

**CYA.1 (el Calendario):**

- **Un módulo nuevo para el teléfono**: `agenda/telefono.js` dibuja la banda, el mes, la agenda y el taco; `agenda/view.js` lo llama bajo 1024 px y escritorio sigue por su camino. Sale `htmlListasMes()` de `agenda/listas.js` (y su CSS); `fraseLoProximo()` se queda y gana la forma larga de la fecha.
- **"Volver a hoy" mide 32 px a la vista y 44 al dedo**: un borde transparente arriba y abajo amplía la zona sin cambiar el dibujo.
- **Lo vencido del mes en curso es el lote de Por pagar** (`pagosPendientesDelMes`, solo los vencidos): así la suma y "Pagar los N" cuadran con lo que se paga. En un mes pasado se lee de `pendientesDePagoDelMes`; uno que viene no tiene.
- **Un pago viejo sigue en "Vencido" aunque el lienzo no lo dibuje**: con los datos de prueba, Internet de noviembre aparece como tercer vencido. Es la regla de siempre, no un error del lienzo.
- **Sin compromisos ni ingresos, el vacío de Tino; con compromisos solo inactivos**, el mes despejado: así no invita a agregar a quien ya agregó.
- **El banner de propósito no va con el vacío de Tino**: el vacío ya dice para qué es la pantalla.
- **La ✕ de la hoja baja a la fila de los saltos** para no pisar el lomo del taco.
- **Colores del papel nuevos en `tokens.css`**: rojo, verde y morado del papel, y el lomo y las anillas del taco. El papel crema no cambia con el tema.

**CYA.2a (Tus gastos):**

- **"44%" sin espacio**, como el resto de la app (el lienzo escribe "44 %").
- **La pastilla del encabezado baja a la fila del periodo**: un solo lugar para el periodo.
- **En el detalle de una categoría la pastilla conserva sus flechas** (el lienzo dibuja solo el nombre): recorrer el periodo desde ahí ya existía.
- **Sin nada en ninguna lente** (ni cuentas ni gastos), el vacío de Tino sin lentes ni el enlace a Tu situación, que estaría vacía. El banner de propósito y el ojo no van con ese vacío.
- **El año, en la hoja, con `i-analisis`**: es el mismo dibujo de barras del lienzo.
- **A 320 px con la letra al 130 %**: la cifra del total se encoge con el ancho de la tarjeta; si el nombre y la cifra de una fila no caben juntos, la cifra baja a su renglón, a la derecha; el rótulo del promedio del día se corre con su marca sin salirse del riel.
- **En la gráfica de una categoría, las columnas en cero no dicen "$0".**

**CYA.2b (el detalle de una categoría):**

- **"Sin detalle" dice "\"Otra cosa\", o anotados antes de las subcategorías"**: el lienzo dice solo lo segundo, pero elegir "Otra cosa" también deja el gasto sin subcategoría.
- **Cada subcategoría lleva la teja de su categoría**: el catálogo no tiene íconos propios (el lienzo dibuja un camión para Domicilios).
- **Salen la barra apilada y la frase "X es la mitad de lo que gastas aquí"**, que el lienzo no tiene: la parte queda en cada fila.
- **En el año, la línea del gasto lleva el mes** ("Viernes 13 de marzo"): la ficha solo dice el día.
- **El límite como en el lienzo**: la cifra en negrita y la barra del color de Gastos; pasado el límite, ámbar (gastar no es incumplir, [ADR 019](019-limites-por-rol.md)).
- **A 320 px con la letra al 130 %**: las cifras de "Cómo ha cambiado" parten en dos renglones ("$464" sobre "mil") antes que pisarse; "Tu límite del mes" y "5 de 14" bajan bajo su título.
- **"En efectivo" usa la regla de Tesorería** (`esCuentaEfectivo`, reexportada por `analisis/logic.js`, la única capa de Análisis que cruza dominios).

**CYA.2c (Tu situación):**

- **Sale la hoja "De dónde sale"**: los factores van en la tarjeta y `analisis-hoja` ya no la abre.
- **Tonos propios para la escala, en los dos temas** (`--fk-escala-*`): el ámbar del sistema en claro es oscuro, hecho para texto, y el tramo salía caqui. La escala es decorativa: el puntaje y su banda van en texto.
- **En la banda más alta** no hay "A N puntos" ni factor en ámbar.
- **Con más de cuatro deudas**, la fila dice tres y "y N más", como antes: el lienzo trae tres.
- **"Debes" sigue aunque sea $0**: las dos barras se leen juntas. Con el patrimonio negativo, la frase sigue diciendo por qué ("Hoy debes más de lo que tienes").
- **"Tienes $X y debes $Y." sale de la frase**: lo dicen las barras.

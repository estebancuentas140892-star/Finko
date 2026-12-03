# ADR 211 - Calendario y Análisis en el teléfono

**Estado:** Aceptada (2026-12-03). Se aplica por rebanadas: CYA.1 (el Calendario, D1 a D9; aplicada el 2026-12-03) y CYA.2 (Análisis, D10 en adelante; se escribe con su rebanada).
**Fecha:** 2026-12-03
**Autores:** el pedido de Esteban ("vamos a aplicar los cambios sugeridos en este enlace"), con el lienzo de Claude Design "Finko · Calendario y Análisis" (`https://claude.ai/artifact/8ewtY3uSoBuPN4RyJUXaLZ`, fuera del repo; páginas "Calendario", "Análisis" y "Pruebas"); Claude Opus 5.5 (implementación)
**Relación:** En el teléfono **revisa** el [ADR 134](134-consultar-del-adulto-en-el-telefono.md) D2 a D5 (la tarjeta del mes, lo del mes en listas y la hoja del día), el [ADR 118](118-el-dia-en-hoja-y-las-hojas-se-cierran-de-tres-formas.md) en lo que la hoja del día muestra (sigue siendo hoja y se cierra igual) y el [ADR 111](111-calendario-el-mes-entero-en-el-telefono.md) (el mes entra entero, ahora con marcas en vez de puntos). **Extiende** el papel del [ADR 209](209-un-papel-para-cada-operacion.md) y el [ADR 210](210-mis-cuentas-y-me-deben-en-papel.md) al día del Calendario (la hoja de taco). Escritorio no cambia ([ADR 071](071-calendario-como-mapa-del-mes-en-escritorio.md)); el motor tampoco: `eventosDelMes`, `flujoDelMes`, `pendientesDePagoDelMes` y `pagosPendientesDelMes` ([ADR 081](081-calendario-la-forma-del-mes-entradas-incluidas.md), [ADR 187](187-cada-pestana-con-su-cifra-y-cada-vencimiento-con-su-pago.md)) dan las mismas cifras.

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

## Alternativas descartadas

- **Las iniciales en vez del logo.** El lienzo dibuja "AR" o "TI" porque no tiene los logos; la app sí, y son lo que se reconoce de un vistazo (igual que en el [ADR 210](210-mis-cuentas-y-me-deben-en-papel.md)).
- **Conservar las tres listas del ADR 134 D4 bajo el mes.** Repetían el mes en otro orden; el lienzo las reemplaza por una sola agenda partida por el ingreso, que responde "qué pago antes de que me paguen".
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

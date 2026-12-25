# Pedido a Claude Design: Análisis, con las estadísticas de Avanzado

> Revisado: 2026-12-24. **Estado: por pegar, después de [las correcciones](correcciones-del-lienzo.md).** Orden en [RELEVO](../RELEVO.md), sección 3.
> **Se pega con** `hoy-17-analisis` y `hoy-17-analisis-al-tocar` (la app de hoy con datos inventados). Es la ventana 17 del lienzo.
> **De dónde sale:** la pestaña "Estadísticas" está aprobada en [`estadisticas-avanzado.md`](estadisticas-avanzado.md); el resto es lo que Análisis ya hace.
> **Ya en la app:** la salud del dinero se mide con meses completos ([ADR 303](../DECISIONS/303-la-salud-se-mide-con-meses-completos.md)).

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
Es la ventana 17, Análisis: créala en su lugar. Las dos imágenes adjuntas son la app de hoy, con datos inventados. Sirven para comparar y para saber qué hay, no para copiar su aspecto.
No quites datos ni funciones que ya existen sin preguntarme. Si algo choca con lo ya dibujado o ves una forma más simple, dímelo antes de dibujar.

QUÉ QUIERO
Entender en qué se va mi dinero y cómo voy, con gráficas fáciles de leer y sin palabras raras. Y que quien sabe más encuentre sus estadísticas detalladas.

VAMOS POR PARTES
Haz solo la primera y detente. Cuando te escriba "sigue", haces la siguiente.
1. "Así va tu mes", de Principiante, y la pestaña "Tus gastos".
2. La pestaña "Tu situación" y "Tu informe".
3. La pestaña "Estadísticas", solo para Avanzado.

REGLAS (súmalas a "Contexto")
- Análisis responde "¿en qué se va mi dinero y cómo voy?".
- Análisis es para mirar. Lo que hay que resolver sale en Inicio. "Gastos del mes", "Tu patrimonio" e "Indicadores" salieron de Inicio y viven aquí.
- Nada inventado: sin datos suficientes, dice cuánto falta para poder comparar.
- El mes en curso se compara con los mismos días del mes pasado, nunca con el mes completo.
- Cada gráfica se entiende sin el color y dice su conclusión en una frase, arriba.
- Con los montos ocultos tampoco se ven los porcentajes.

1. TU MES Y TUS GASTOS
- Principiante: te entró, salió y te queda; en qué se fue; "Fíjate en esto", una sola cosa; y "Ver el análisis completo".
- Tus gastos: por día, semana, mes o año, con flechas; cuánto lleva; la curva contra el mes anterior en los mismos días, que al tocar un día dice sus valores; a cuánto llegaría el mes si sigue igual, dicho como un cálculo y solo después de siete días; las categorías de mayor a menor, y el resto agrupado; "Lo que Finko encontró", dos o tres hallazgos con a dónde ir.
- Al tocar una categoría: sus gastos, cuánto cambió frente al mes anterior y su límite, si tiene.

2. TU SITUACIÓN Y TU INFORME
- Salud de tu dinero, de 0 a 100: qué tan bien va, qué la frena y de dónde sale (deuda, dinero disponible, control y ahorro). El dinero disponible y el control se miden con meses completos, no con el que va empezando; si todavía no hay, la parte que falta lo dice ("Falta un mes completo de gastos anotados") y no lleva nota. Explica qué hacer para subirla.
- Lo que realmente tienes: lo que tiene menos lo que debe, con cada parte.
- Estado de tu renta: los topes de la DIAN, cuánto lleva de cada uno y si está cerca de declarar. Es una guía, no asesoría.
- Tu informe: un mes o un año, en PDF o en Excel, y qué trae.

3. ESTADÍSTICAS
Cinco preguntas, en este orden. Cada una con su respuesta en una frase, su gráfica y, al tocarla, de dónde sale.
- ¿Me queda dinero cada mes? Seis meses: lo que entró, lo que salió y qué parte quedó, en pesos y en porcentaje.
- ¿Cuánto de lo que gano ya está comprometido? Fijos y cuotas frente al ingreso de un mes.
- ¿Cuánto me cuestan mis deudas? Los intereses de un mes, en pesos, y cuál cobra más.
- ¿En qué estoy gastando distinto? Cada categoría frente a su promedio de los últimos meses.
- ¿Crece lo que tengo? Lo que tiene menos lo que debe, mes a mes, y por qué cambió: cuentas, metas, reservas, inversión, lo que le deben y deudas.
Reglas de esta pestaña:
- Solo cuentan los meses terminados. El actual va aparte, como "va en".
- Al principio hay uno o dos meses, y puede faltar alguno: la gráfica se ve bien así y muestra el hueco.
- Un mes sin ingresos anotados lo dice. No cuenta como cero.
- Cada término se explica en una línea: "Flujo de caja: lo que entró menos lo que salió".
- La inversión no se repite: lleva a Ahorro.

CASOS
- Vacío, y con pocos días de datos.
- El primer mes, sin nada con qué comparar.
- Un mes donde salió más de lo que entró.
- Una sola categoría, y veinte.
- Sin deudas, sin ingresos anotados y sin límites.
- Un gasto enorme que aplasta la gráfica.
- Una cifra negativa en lo que realmente tiene.

CÓMO ENTREGARLO
- Va con la plantilla de "Contexto": cinco filas (Hoy; Con el cambio, tema claro; Con el cambio, tema oscuro; Tamaños; Para tocar), con los tres niveles de columnas. Todo va en una sola página: lo que se abre al tocar y los casos especiales siguen hacia la derecha, en grupos con su título, cada oscuro debajo de su par claro. Máximo cinco teléfonos por grupo, cada uno una sola vez.
- "hoy-17-analisis" es la fila "Hoy". La otra solo te muestra lo que se abre hoy: no va en el lienzo.
- Si en "Cambios por aplicar" hay algo de esta ventana, aplícalo y sácalo de ahí.
- En Casos especiales van también los montos ocultos, algo que no se pudo guardar y un teléfono "Al límite", con los datos de prueba del punto 11 de "Contexto": el nombre pegado, el nombre largo y un total de $999.999.999.999. Nada se sale, se monta ni empuja un botón o el ojo.
- En Sistema Finko, sus piezas, su movimiento, las búsquedas que llegan aquí, con máximo dos toques, y su lista de revisión.
- Con las personas del lienzo y sus mismos datos, también Camilo, que casi no ha anotado nada. Lo que inventes, súmalo a "Contexto".
- Cada dato en su línea y sin punto final: "Debes $5.000.000" y, debajo, "Bancolombia queda en $3.000.000". Máximo dos por ficha o aviso; el resto, al tocar. Una comparación, como "Llevas $186.000 de $150.000", es un solo dato.
- Las fichas llenan el renglón, sin huecos. Los nombres y las explicaciones van de corrido y solo bajan si no caben. Ninguna palabra se parte y ninguna cifra se corta.
- Si Tino ayuda en una pantalla, deja su espacio marcado y escribe la idea. No lo dibujes: los dibujos los hago yo. La pantalla se ve completa sin él.
- Cada cifra debe dar igual en Gastos, Deudas, Ahorro y Movimientos.

AL TERMINAR CADA PARTE
Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y, en una lista numerada, qué cambia en las demás ventanas por esto y qué se repite en otra. Detente ahí. Si escribo "sigue", apruebo la ventana y la lista: aplícala en cada una, borra lo anterior y haz la parte que sigue.
```

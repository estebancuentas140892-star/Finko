# Mensaje a Claude Design: Fijos en dos cuadros

> Revisado: 2026-12-27, por la cuenta de Linay. **Estado: dibujado.** Siguen [sus correcciones](fijos-correcciones.md). Parte del Fijos que ya está dibujado y aprobado en el lienzo: no lo reemplaza, lo reparte.
> **Se pega con** tres imágenes y un archivo, que tiene Linay: `1-fijos-hoy`, `2-dia-a-dia-en-la-app`, `3-iconos-de-finko` e `iconos-y-logos-de-finko.txt`. El arte del archivo sale de `assets/svg/iconos/propios/` y los tonos, de `tonosDeMarca()`.
> **Pegarlo aprueba tres propuestas de Claude:** los cuadros "Por pagar" y "Pagados" ([ADR 317](../DECISIONS/317-dia-a-dia-en-dos-cuadros.md)); el renglón de "Pagados" igual al de Día a día, sin el cuadrito del día; y "Sin tocar tu fondo" en vez de "De lo libre".
> **Al programar:** lo aprobado antes está programado y sin publicar en el PR 150 ([su texto](https://github.com/estebancuentas140892-star/finko/pull/150)). Linay pidió no retomarlo hasta que Inicio, Día a día, Primera impresión y Registrar estén completos.

```
Sigue la ventana 5, Fijos: que no abrume, que muestre poco a la vez y que guíe a la persona. En Día a día los dos cuadros funcionaron muy bien y ya están en la app. Ahora hagámoslo en Fijos.
Es este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo.
Te adjunto tres imágenes (Fijos hoy en la app, en los tres niveles; Día a día como quedó en la app; y los íconos) y un archivo con el arte de los íconos y los tonos nuevos de los logos.

Las notas "Cambios" de cada página son mías: no las borres ni las muevas, y no apliques lo que dicen si no te lo pido. Si creas una página, ponle las suyas, iguales a las demás.

1. QUÉ CAMBIA
Fijos responde una pregunta: ¿qué me falta pagar? Hoy, al abrirla, sale todo seguido: lo que falta, lo pagado, lo que este mes no toca y lo que está en pausa. Es mucho para una sola pantalla.
Ahora, debajo de la portada van dos cuadros, con uno solo abierto:
- "Por pagar": abre primero. Lleva lo vencido, "Esta semana", "También esta semana" y "Después, en diciembre". En Avanzado siguen "Fijos de diciembre" y "Fijos de enero". Al final, una tarjeta con dos renglones cerrados: "Este mes no tocan" y, debajo, "Agua y SOAT"; "En pausa" y, debajo, "Clases de inglés". Se abren ahí mismo, como "Semanas anteriores" en Día a día. Con más de dos nombres: "Agua, SOAT y 2 más". Si no hay nada, el renglón no sale.
- "Pagados": empieza con "Pagado este mes" y su total, y debajo la lista, lo más reciente primero. Al final, "Ya terminaron", también cerrado: lo que tuvo su último pago.
Los textos y las cifras que ya aprobé no cambian, salvo lo que pido abajo.

2. CÓMO SON LOS CUADROS
- La misma pieza de los dos cuadros de Día a día, con el azul de Fijos: el ícono plateado de línea gruesa, cuántos hay y el nombre. Para "Por pagar", un calendario; para "Pagados", un recibo con un ✓.
- "Por pagar" dice "1 pago" y "Pagados", "5 pagos". Cuentan lo mismo que las hojas de la portada: lo que no toca este mes y lo que está en pausa no se cuenta.
- El abierto lleva su color vivo y la marca dorada. En el cerrado se apaga solo el fondo. Ninguno se pone rojo ni ámbar: eso va en la franja de cada pago.
- Debajo, una línea dice para qué sirve el abierto: "Lo que falta este mes, por fecha." y "Lo que ya pagaste este mes.". En Principiante sale siempre; en Intermedio y Avanzado, solo la primera vez: ahí va en "Piezas de Fijos".
- Al tocar un cuadro cambia lo de abajo. La portada y los cuadros no se mueven.
- Aquí no van consejos ni avisos: siguen solo en Inicio.

3. LA PORTADA
- Como quedó en la app, en la imagen: un azul parejo, un poco más oscuro a la derecha, sin figuras encima, y termina en su propia curva. Ya no sube la hoja clara. Todo va a la izquierda: "Falta pagar en diciembre", en dorado claro, y la cifra, de blanco a plata.
- Las hojas del mes siguen: muestran el avance de una mirada.
- "5 de 6 pagados, sin contar deudas" queda en "Sin contar deudas", porque cuántos hay ya lo dicen los cuadros. En enero, debajo, sigue "La luz y el agua pueden cambiar".
- La ayuda, la lupa y el ojo van plateados y sin círculo. El ojo lleva un $ en lugar del iris.

4. LOS PAGOS
- Cada pago lleva su dibujo. Si tiene empresa, su logo; si no, el ícono de su categoría: Arriendo, Gimnasio, Internet y TV, Hogar para la nevera, Seguros para el SOAT y Educación para las clases de inglés. Hoy esos salen solo con el nombre.
- En "Por pagar" la fecha manda, porque dice qué pagar primero: sigue el cuadrito con el día y, después, el logo o el ícono, de 30, delante del nombre. En la tarjeta con botón, de 44.
- En "Pagados" la fecha ya no manda. Cada renglón es como un gasto de Día a día: el logo o el ícono a la izquierda, de 42; el nombre; debajo "18 de diciembre" y, si hay otro dato, en su línea, "Cuota 7 de 12"; y el valor a la derecha. Sin ✓ en cada uno: el cuadro ya dice que están pagados.
- El mismo dibujo sale en el pago por dentro.
- En la tarjeta del arriendo, en Principiante, sale "Lo verás en Inicio unos días antes": si vence esta semana, ya está en Inicio. Esa frase queda solo al crear un pago y en la sección vacía.
- En "De dónde sale", "De lo libre" pasa a "Sin tocar tu fondo". "Libre" no se dice en Inicio y confunde. Las cifras son las mismas.

5. CUÁL ABRE
- Al entrar a Fijos, siempre "Por pagar". También desde Inicio, desde el buscador y al crear un pago con el +.
- Al tocar "Ya lo pagué", se queda en "Por pagar": el pago sale de la lista, los dos cuadros cambian su número y arriba queda "Pagaste el arriendo", con "Deshacer".
- Al llegar desde "Pasar a Fijos", "Pagados", con ese pago de primero.
- Al cambiar de mes, corregir, pausar, borrar o cerrar una hoja, sigue el que estaba abierto.

6. LOS TRES NIVELES
- Principiante: la línea que dice para qué sirve el cuadro. En lo que cambia de valor, "Cambia cada mes".
- Intermedio: la comparación, "$3.900 menos que en noviembre".
- Avanzado: "Fijos de diciembre" y "Fijos de enero" en "Por pagar"; el % de cada pago, con su explicación, en "Pagados".
Los cuadros son iguales en los tres.

7. LA PÁGINA
La misma tabla de cinco filas, sobre los mismos teléfonos y con los mismos datos.
- Fila "Hoy": la imagen que te paso, tal cual, y a su derecha qué cambia y qué se gana, en tres a cinco renglones cortos.
- "Los tres niveles", en claro y en oscuro: con "Por pagar" abierto.
- Un grupo nuevo después de ese, en claro y en oscuro: "Pagados, abierto", con los tres niveles y un cuarto teléfono, en Intermedio, con "Por pagar" y sus dos renglones del final abiertos. Son los únicos teléfonos nuevos.
- En "Pagar", "Cambiarlo", "Una factura con luz, agua y gas" y "Cuando cobran en dólares", detrás de cada hoja se ve el cuadro desde donde se abrió.
- En "Lo que llega de otra ventana", detrás de "Pasar a Fijos" se ve el Día a día de ahora, con Historial abierto.
- "Tamaños": Avanzado, con "Por pagar" abierto.
- "Para tocar": los dos cuadros y los renglones cerrados se abren, en los tres.
- "Crear uno" no cambia. No toques 3 Registrar: te paso su pedido aparte.
- Actualiza "Piezas de Fijos" en Sistema Finko.

8. DÍA A DÍA Y SISTEMA FINKO
- Día a día queda aprobada y ya está en la app: borra su fila "Hoy" y su rótulo "Por aprobar". Déjala igual a la imagen: la portada, los íconos y las tarjetas. El enlace del final dice "Ver más en Análisis".
- En Sistema Finko, cambia la portada de las secciones, la barra de abajo, el ojo, los íconos de las categorías y los tonos de los logos por los del archivo. Es el arte de Finko: úsalo tal cual, sin redibujarlo ni simplificarlo. Es igual en claro y en oscuro.
- Primera impresión, Inicio, Registrar, Deudas, Límites, y Más y el buscador no las cambies ahora: anótalo en el punto 14.

9. CASOS ESPECIALES
- Sin pagos fijos: no salen los cuadros. Queda como está, con "Agregar un pago fijo".
- Un solo pago en el mes: salen los dos, "1 pago" y "0 pagos". "Pagados" dice "Todavía no has pagado ninguno".
- Todo pagado: la portada dice "Tus fijos de diciembre" y "Todo pagado". Los cuadros, "0 pagos" y "6 pagos". "Por pagar" dice "Ya pagaste todo lo de diciembre" y, debajo, "Lo que sigue", con la luz: 5 de enero, cerca de $89.000, en 14 días.
- Dos vencidos: "Por pagar", con lo vencido primero, cada uno con su franja roja y su botón.
- Un mes que ya pasó: "Pagado este mes" pasa a "Pagado en noviembre". Si algo quedó sin marcar, está en "Por pagar"; si no, abre "Pagados".
- Al límite, en 360 px y con la letra al 130 %: trece pagos, nombres larguísimos y $999.999.999.999. El nombre de un cuadro baja de renglón antes que cortarse, y los dos quedan del mismo alto. Si un nombre no cabe al lado de su valor, el valor baja a su propio renglón.
- Los montos ocultos: los cuadros siguen diciendo cuántos hay. El % no se ve.
- No se guardó el pago: el aviso va entre los cuadros y la lista.
- Pagar, corregir, pausar y borrar llevan "Deshacer", arriba de la pantalla.

10. PARA "CONTEXTO"
- Punto 9: la portada nueva de todas las secciones, en su color; los íconos propios de las categorías, de metal de su color con líneas negras; la barra con sus figuras llenas, en plata y en dorado la abierta; el ojo con el $; y los tonos vivos de los logos.
- Regla para todo diseño: sin espacios vacíos de más ni saltos de línea innecesarios, y lo que más se toca, abajo, al alcance del pulgar.
- Punto 13: Día a día, aprobada y en la app, con sus dos cuadros. Fijos, por aprobar. En la app está la versión anterior: es la fila "Hoy". Sácala de "Ya está en la app" y de "Aprobadas, sin llegar a la app".
- Punto 14: saca lo que ya aplicaste.

11. CÓMO REVISAR
En 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro. Ninguna palabra se parte, ninguna cifra se corta y lo que se toca mide 44 o más. En 393 por 852, al entrar, se ven completos la portada, los dos cuadros y el arriendo con su botón. En "Tócalo", paga el arriendo, deshazlo, abre los dos cuadros, cambia a enero y oculta los montos. Las sumas:
- Por pagar: $1.350.000, en 1 pago. Pagados: $96.500, $99.000, $44.900, $120.000 y $87.300 son $447.700, en 5 pagos. Juntos, $1.797.700.
- Al pagar el arriendo: 0 y 6 pagos, y Pagados suma $1.797.700. Salen $907.500 sin tocar el fondo y $442.500 del fondo, que queda en $1.957.500. Bancolombia queda en $1.520.000.
- Enero: 7 y 0 pagos, por $1.860.400.
- Con dos vencidos: 2 y 5 pagos, y faltan $1.405.000.
- Al límite: 5 y 8 pagos.

12. AL TERMINAR
Borra lo que reemplazaste. Pon el rótulo "Por aprobar" en la página, sin tapar mis notas. Actualiza la página "Contexto" con lo que quedó dibujado, lo aprobado y lo que falta. Dime en una lista corta y numerada qué cambiaste, qué cambia en las demás ventanas y qué se repite. No empieces Deudas ni Registrar. Detente ahí.
```

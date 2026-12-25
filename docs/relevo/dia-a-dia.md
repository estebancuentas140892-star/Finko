# Mensaje a Claude Design: Día a día, las casillas de Primera impresión y el teclado que hace cuentas

> Revisado: 2026-12-25. **Estado: dibujado, por aprobar.** El usuario lo aprueba al pegar [`fijos.md`](fijos.md), que lleva los arreglos. Es la parte 4 de [`correcciones-del-lienzo.md`](correcciones-del-lienzo.md), y la reemplaza. Va después de [`registrar.md`](registrar.md).
> **Registrar se revisó el 2026-12-24** contra ese texto, en los dos temas y en el "Tócalo": cumple. Los dos arreglos que salieron van en el punto 2. Al pegar este texto, el usuario aprueba Registrar y el teclado.
> **Se pega con** las imágenes `hoy-4-dia-a-dia`, `otro-lugar-claro`, `otro-lugar-oscuro`, `teclado-claro`, `teclado-oscuro`, `casillas-de-marcar`, `logos-en-listas` y `logos-de-empresas`, y el archivo [`logos-de-bancos.txt`](estilo/logos-de-bancos.txt), porque el lienzo no tiene esos logos.
> **El teclado que hace cuentas** lo pidió el usuario el 2026-12-24, con capturas de otras apps, y aprobó la propuesta: sin "=", con la cuenta a la vista, el "000" y los cuatro signos en los tres niveles. **Lo que resolvió Claude:** la cuenta a medias, dividir entre cero, el orden al mezclar signos y que "Listo" pase encima del teclado, porque hoy ocupa esa columna (`.kp--accion`). Se programa con la tarjeta ENT.6 ([`board/transversal.md`](../board/transversal.md)), cuando apruebe el dibujo. La muestra: [`teclado-con-cuentas.jpg`](estilo/teclado-con-cuentas.jpg). **En 320 px** el lienzo ya usa tres renglones de teclas, porque no caben cuatro: por eso ahí van cinco columnas, sin "000".
> **Ya aprobado por el usuario:** las casillas de los bancos, "Otro lugar", las casillas de marcar y los logos en las listas y en las cuadrículas ([`estilo/`](estilo/README.md)), y Día a día en los tres niveles ([`tres-disenos.md`](tres-disenos.md)). **Pegarlo no aprueba** lo demás de Día a día: lo revisa cuando esté dibujado.
> **De dónde salió:** la página de Día a día tiene 65 teléfonos en el estilo anterior. Quedan 21 por tema. Lo que no lleva teléfono propio se ve en el "Tócalo" y en "Piezas de Día a día".
> **Lo que se sumó al comparar con la app:** el recibo no lista los productos de una factura ([ADR 276](../DECISIONS/276-dia-a-dia-por-piezas.md): Finko guarda la foto, no los renglones); en Principiante también lleva la categoría; y "Ver todos los datos" sigue desde Intermedio.
> **Día a día se revisó el 2026-12-25** contra este texto, en los dos temas, los cuatro tamaños y los "Tócalo": cumple y las sumas cuadran. **Al programar:** corregir el valor o el nombre de un gasto muestra "Deshacer" (hoy `_poner()`, en `modules/ui/recibo-gasto.js`, solo actualiza el recibo), y en las cuatro ventanas de Gastos ese aviso va arriba, antes de lo demás.
> **Falta decidir con el usuario:** la app muestra "Gastos fantasma" en Día a día (`_sugerencia()`, en `gastos/view.js`) y el mismo consejo en Inicio. El lienzo solo lo lleva en Inicio, y Claude recomienda dejarlo así.

```
Registrar quedó muy bien: se entiende de una mirada. Queda aprobada, con dos arreglos pequeños que van al final del punto 2.

Sigue la ventana 4, Día a día, en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 9, 10, 12 y 14. Te adjunto ocho imágenes (la app de hoy, para la fila "Hoy"; las casillas de los bancos y el teclado, cada uno en claro y en oscuro; las casillas de marcar; y los logos en las listas y en las cuadrículas) y un archivo con los logos.

1. PRIMERO, LAS CASILLAS DE PRIMERA IMPRESIÓN
Ya están aprobadas: se ven en las imágenes. En "¿Dónde tienes tu dinero?" sobra mucho espacio en blanco. Ahora el logo es grande y la casilla lleva su color. Ningún logo va dentro de un cuadro.
Los colores van en degradado suave, iguales en claro y en oscuro:
- Nequi: #3A1040 a #1F0020
- Daviplata: #F5001A, con las puntas rosadas de su logo
- Bancolombia: #FFE23D a #FFD400, con el nombre en oscuro
- Davivienda: #D8101B a #880412
- Efectivo: #1BA852 a #159447
- Otro lugar: el tono neutro de siempre, con el +
Los demás nombres van en blanco. Para que se lean, Daviplata y Efectivo se oscurecen hacia abajo, hasta un 24 %.
- El logo mide 100 al empezar (80 en 320 px) y 60 después de escoger el primero. Las casillas no crecen.
- En la ficha que ya tiene su valor, el logo va pequeño, sobre su mismo color.
- El tamaño grande es solo de esta pantalla. Donde el logo va junto a una cifra, como en "¿Con qué pagaste?", sigue pequeño: cómo queda está en el punto 3.

Al tocar "Otro lugar" sube una hoja: "¿En qué otro lugar?". Lleva las mismas casillas, con el logo de 56 y el nombre en blanco, en este orden:
- Nu: #8F1BDE a #6C05B0
- Lulo Bank: #2B3450 a #1A2032
- Banco de Bogotá: #0A458F a #00295C
- BBVA: #0A20AE a #000F73
- Scotiabank Colpatria: #ED111B a #D60B15, más oscuro hacia abajo
- Banco de Occidente: #002D70 a #0654CA
- Banco Popular: #176579 a #0B3F4D
- AV Villas: #EC1B30 a #D51226, más oscuro hacia abajo
- Al final, a lo ancho y con un lápiz: "Otro: escribe el nombre" y, debajo, "Cooperativa, alcancía"
Al escoger un banco solo se pregunta cuánto hay. "Otro: escribe el nombre" abre lo que ya dibujaste: cómo se llama y cuánto hay. El banco que ya se usó no sale en la hoja, y "Otro lugar" se puede tocar varias veces. En 320 px, un nombre largo baja de renglón.

Hazlo en "1 Primera impresión", sobre los mismos teléfonos: claro, oscuro, tamaños y "Tócalo". Solo hay un teléfono nuevo por tema, la hoja, en "Otras formas de empezar", antes de "Otro lugar: le pone nombre". Escoger Nu se ve en el "Tócalo", y Nu llega con su logo a "Dónde está tu dinero", en Inicio.

2. EL TECLADO TAMBIÉN HACE CUENTAS
A veces hay que sumar varias compras o dividir la cuenta entre amigos, y hoy toca salir a la calculadora. Ahora se hace en el mismo teclado donde se escribe el valor. Así queda en las imágenes "teclado-claro" y "teclado-oscuro".
- A la derecha de los números va una columna, en un tono suave, con ÷, ×, − y +, de arriba abajo. Es igual en los tres niveles.
- No hay tecla "=". La cuenta toma el lugar de "¿Cuánto fue?": "88.000 ÷ 4". Debajo, el resultado en grande: "$22.000". Nada se mueve de sitio. Cambia con cada tecla, y "Guardar" usa ese total. Donde hoy el valor también se lee en palabras, se lee el total.
- Si la persona no hace ninguna cuenta, lo demás se ve como hoy.
- "000" y borrar siguen en su lugar. Borrar quita lo último, también un signo; mantenerlo oprimido borra todo. Si toca otro signo, cambia el que estaba.
- Una cuenta a medias no estorba: "40.000 +" vale $40.000 y se puede guardar.
- Al tocar × o ÷ después de sumar o restar, la cuenta se recoge en su resultado: "40.000 + 6.500" pasa a "46.500 × 2". Así siempre da lo que la persona está viendo.
- Ningún número empieza en cero, así que no se puede dividir entre cero. Una división se redondea al peso.
- Si da menos de cero, "Guardar" se apaga y dice "La cuenta da menos de cero", en ámbar.
- Una cuenta larga baja a un segundo renglón. Si tampoco cabe, lo primero se recoge en su resultado. Ninguna cifra se corta.
- "Guardar" sigue a lo ancho, encima del teclado. "Siguiente" y "Listo" pasan a ese mismo lugar: nunca van en la columna de los signos.
- Es para todo lo que es dinero: gastos, ingresos, pagos, abonos, metas y límites. El interés, las cuotas y los días siguen con su teclado, sin esa columna.
- En 320 px el teclado sigue en tres renglones, ahora de cinco teclas y sin "000": 1 2 3 ÷ ×; 4 5 6 − +; 7 8 9 0 y borrar. Cada una mide 44 o más. Ahí no sale "¿Cuánto fue?": mientras haya una cuenta, se ve debajo del total, en el lugar de "Hablar" y "Tomar foto".

Hazlo en "3 Registrar": agrega la columna en los teléfonos que ya muestran el teclado, en claro, oscuro, tamaños y "Tócalo". Lo nuevo va en un solo grupo, al final, con el rótulo "Por aprobar":
I. Hacer una cuenta: Marta suma dos compras, "78.300 + 34.000", en Principiante; Laura divide el almuerzo entre cuatro, "88.000 ÷ 4", en Intermedio; una cuenta que da menos de cero.
Cambia también el teclado en los "Tócalo" de Inicio. En Sistema Finko deja una sola pieza, con sus dos formas: con signos y sin signos.
Los dos arreglos de Registrar, sobre los mismos teléfonos:
- En 320 px, "Gasto", "Ingreso", "Transferencia" y "Préstamo" miden 12. Pásalos a 13: caben.
- La luz de enero es una sola factura, pero en la foto dice $92.400, igual que la del mercado, y en "Pagué la luz", $95.000. Que diga $95.000 en las dos.

3. LAS CASILLAS DE MARCAR Y LOS LOGOS
Una regla para todo el lienzo: Finko se ve estético y propio, no como una app más. Su firma es la hoja del logo, en las fichas, los íconos y las casillas. La acompañan Tino, cuando tiene un propósito, y un trato cercano. Lo distinto nunca complica el uso. Súmala al comienzo del punto 9 de "Contexto".
Ahora las casillas. En "Usar una parte del fondo", la punta casi toca la esquina redonda de su ficha. Desde hoy cambian de forma según cuántas hay, como los íconos de una lista. Ya está aprobado: así quedan en la imagen "casillas-de-marcar". La curva mide 10 y la punta, 4, en el orden de siempre: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda.
A la derecha de la ficha, en espejo:
- La primera: 4 10 4 10. La última: 10 4 10 4.
- Con tres, la del centro: 10 4 4 10.
- Con cuatro o más, la segunda: 10 4 10 10. La penúltima: 10 10 4 10. Las que quedan entre esas dos: 7 7 7 7.
- Una sola: 4 10 10 4.
A la izquierda, la misma tabla de los íconos:
- La primera: 10 4 10 4. La última: 4 10 4 10.
- Con tres, la del centro: 4 10 10 4.
- Con cuatro o más, la segunda: 4 10 10 10. La penúltima: 10 10 10 4. Las que quedan entre esas dos: 7 7 7 7.
- Una sola, como "Acepto los términos": 10 4 4 10.
El tamaño, de 26 a 28, el borde y el ✓ son iguales en todas, y el ✓ no se voltea. Si una opción entra o sale, las formas se acomodan de nuevo.
Los logos también, desde hoy. Cambia lo que decía el punto 9 de "Contexto": en una lista, el cuadro que lleva el logo de un banco, de una empresa o de Efectivo sigue la misma tabla de los íconos, según cuántos hay. Ya está aprobado: así quedan en las imágenes "logos-en-listas" y "logos-de-empresas".
- En un cuadro de 34, la curva mide 12; la punta, 4; y las del medio, 8. Con una casilla de marcar a la derecha, los dos quedan en espejo.
- El dibujo de la marca no se deforma, no se recorta y no se voltea.
- El fondo es el color de la marca. Nequi, Bancolombia, Daviplata, Davivienda, Efectivo y Nu usan los colores y los dibujos del punto 1: Nequi y Bancolombia ya no van en un cuadro blanco, en ninguna ventana.
- Una marca de fondo blanco, como ETB o Win+ Fútbol, conserva sus colores y lleva un borde de 1 px, #17201D al 24 %, en claro. Una de fondo negro, como HBO Max, y Nequi llevan un borde de 1 px, blanco al 28 %, en oscuro.
- Donde el logo va solo, como en la ficha que escoge la cuenta, conserva sus cuatro esquinas iguales, con el mismo color.
En una cuadrícula, los logos y los íconos dejan de ir como un tablero de ajedrez, porque se veían mezclados. También está aprobado: se ve en "logos-de-empresas". Cada grupo forma una sola figura, centrada en su tarjeta:
- Ninguno queda solo en su renglón. Hasta cuatro van en uno solo. Cinco: 3 y 2. Seis: 3 y 3. Siete: 2, 3 y 2. Ocho: 4 y 4. Nueve: 3, 3 y 3. Diez: 3, 4 y 3. Dieciséis: cuatro renglones de 4.
- Donde no caben cuatro nombres, como en 320 px o con la letra al 130 %, van máximo tres. Cuatro: 2 y 2. Ocho: 3, 3 y 2. Diez: 2, 3, 3 y 2. Dieciséis: 2, cuatro renglones de 3, y 2. Los demás no cambian.
- Las cuatro esquinas del grupo llevan una sola punta, hacia el centro.
- Los que sobresalen a los lados, como HBO Max y Apple TV+, van redondos por fuera y en punta hacia adentro. Si sobresalen varios renglones seguidos, se portan como otras cuatro esquinas: una sola punta, hacia el centro.
- Los demás llevan las cuatro esquinas suaves.
- Un solo renglón: el primero es redondo a la izquierda y en punta a la derecha; el último, en espejo; los del medio, suaves. Un grupo de uno: las cuatro suaves.
- En un logo de 54, la curva mide 20; la punta, 6; y la suave, 13. En un ícono de 46: 16, 6 y 11.
- Los logos van agrupados por tipo. Cada grupo es una tarjeta con su título; las de uno o dos logos van lado a lado. Los logos de un renglón quedan a la misma altura aunque un nombre baje. "No está aquí" va al final, en su propio renglón.
Las dos cuadrículas de la imagen salen al crear un pago fijo, en "¿Cuál plataforma?" y "¿Cuál servicio?". Se dibujan en 5 Fijos: anótalas en el punto 14 de "Contexto". Hoy cambia los íconos de "¿Qué quieres crear?", "¿A quién le debes?" y "¿Qué es?", y los del Fondo y Límites.
Cambia las casillas y los logos en Primera impresión, Inicio y Registrar, sobre los mismos teléfonos y en sus "Tócalo", y en Sistema Finko. Las opciones que se llenan de color al escogerlas, como "Gasto" o "Al mes", quedan como están.

4. DÍA A DÍA, EN UNA SOLA PÁGINA
Responde una pregunta: ¿cuánto llevo y en qué? Aquí va lo que se compra cuando se necesita. Lo que vuelve con fecha va en Fijos.
Hoy son 65 teléfonos. Quiero abrir la página y entenderla: la tabla de cinco filas del punto 12, con el color y el degradado de Gastos.
El orden y los textos son los de la página "Niveles" de "Finko · Tres diseños", que ya aprobé: https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S (no cambies ese lienzo). Los mismos datos de Laura y Marta, el martes 22 de diciembre.
Las filas de tema claro y tema oscuro llevan estos cinco grupos:

A. Los tres niveles, con Laura: Principiante, Intermedio y Avanzado.
B. Mirar más de cerca: toca Mercado; toca Restaurantes, que se pasó; toca "Otras 5"; una semana abierta; "¿Qué mes quieres ver?".
C. Cada gasto es un recibo: el almuerzo de Laura; el mercado de Marta, en Principiante; uno con su factura; corregir el valor o el nombre, con el teclado que hace cuentas; borró "Cine", con "Deshacer".
D. Un gasto en dólares: con lo que cobró el banco; con el estimado; en Avanzado, comparado con la TRM.
E. Casos especiales: la primera vez, sin gastos; un solo gasto; un día de nueve gastos, con textos y cifras largas y la letra al 130 %; los montos ocultos; no se guardó el cambio.

- Fila Tamaños: Avanzado, que es el que más datos muestra, en 320, 360, 393 y 430 px.
- Fila Para tocar: "Los gastos del día a día de Laura", al día. Al anotar un gasto con el +, aparece de primero en Hoy y suben el total, la semana y su categoría.
- Cambiar la cuenta, la fecha o la categoría abre las mismas hojas de Registrar. No las dibujes otra vez: se ven en el "Tócalo".
- En "Piezas de Día a día" muestra cómo se acomoda "En qué se va": una sola categoría, dos, dos que casi empatan (las de Daniel) y muchas. Ahí van también el mes sin gastos y Avanzado en los primeros días, todavía sin estimado.
- El grupo "Pasar un gasto a Fijos" no se borra: pásalo a la página 5 Fijos tal como está. Se actualiza cuando le toque. Aquí queda solo la opción, en el recibo.

5. QUÉ CORREGIR EN DÍA A DÍA
- Mercado, en Intermedio y en Avanzado, lleva "Quedan $301.100 de tu límite" y su barra. En Avanzado suma "47 %", y sale "2 gastos": se ven al tocar. En Principiante dice "Es donde más se te va", sin barra.
- El que se pasó dice cuánto: "Te pasaste $36.000", en ámbar, también dentro de su hoja. Salen "Pasó su límite" y "Pasas tu límite por".
- Las semanas anteriores van sin barritas, y "Ver todo en Movimientos" es un renglón.
- Con los montos ocultos, las piezas quedan del mismo tamaño y no se ven la barra ni los porcentajes: la proporción también es un dato.
- El recibo con factura lleva la ficha "Con factura", que abre la foto. Sale la lista de productos: Finko guarda la foto, no los renglones.
- En Principiante, el recibo también lleva la categoría, porque decide en qué pieza cae el gasto.
- En Intermedio y Avanzado, debajo del recibo sigue "Ver todos los datos", solo con texto. Abre el formulario completo.
- Las piezas de "En qué se va" forman una sola figura: redondas por fuera y en punta entre una y otra, como dice el punto 9.
- Los íconos y los logos de los gastos siguen la regla de las listas, y cada día empieza de nuevo. El de "Ver todo en Movimientos" va solo.
- Cada dato en su línea y sin punto final: "No has anotado gastos", "Te quedan $301.100 de tu límite". Una explicación sí lo lleva.
- Aquí no van consejos ni avisos: van en Inicio.
- En la primera vez, "Anotar un gasto" abre el + de Día a día, el que ya dibujaste en Registrar.

6. CÓMO REVISAR
Claro y oscuro, en 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte, ninguna cifra se corta y lo que se toca mide 44 o más. Revisa que las sumas cuadren:
- Las piezas suman $1.286.700, y las semanas también.
- "Otras 5" suma $191.900.
- Al borrar "Cine" quedan $1.234.700, y Nequi vuelve a $394.500.

7. AL TERMINAR
- Borra los tableros viejos de Día a día y deja la página con el rótulo "Por aprobar". Primera impresión sigue aprobada.
- Actualiza sus piezas, su movimiento y su lista de revisión en Sistema Finko.
- En "Contexto": Registrar aprobada y Día a día en el punto 13, el color de las casillas de los bancos y la forma de las de marcar, de los logos y de las cuadrículas en el punto 9 (sale que los logos y las casillas no cambian, y lo del tablero de ajedrez), el teclado que hace cuentas en el punto 6, y saca del punto 14 lo que ya aplicaste.
- Dime en una lista corta y numerada qué decidiste, qué cambia en las demás ventanas y qué se repite en otra, sobre todo en Análisis y Límites.
Detente ahí: no empieces Fijos.
```

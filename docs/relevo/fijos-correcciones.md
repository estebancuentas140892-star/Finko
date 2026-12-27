# Mensaje a Claude Design: correcciones de Fijos

> Revisado: 2026-12-27, por la cuenta de Linay. **Estado: una parte dibujada, lo demás por pegar.**
> **Ya quedó en el lienzo, revisado:** la nevera fuera, cada pago en su ficha, el teléfono del plan del celular, las sumas, y pagar y deshacer en "Tócalo".
> **Falta** lo del mensaje de abajo. **Entregado a Linay el 2026-12-27, por pegar,** con seis imágenes: `barra-escogida`, `casos-fijos`, `casos-dia-a-dia`, `factura-que-se-llena`, `suscripciones-botones-abajo` y `usas-todos-1`.

## Lo que se decidió

1. **Una compra a cuotas va en Deudas, nunca en Fijos** (regla de Linay). Se debe y tiene final. Reemplaza la parte de "pagada aparte" del [ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md), D8, y deja una sola regla con el [243](../DECISIONS/243-cuentale-a-finko-en-cada-apartado.md) y el [244](../DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md). Con tarjeta de crédito sigue adentro de la tarjeta.
2. **Cada pago en su ficha.** Lo escogió Linay entre nueve formas. La lista deja de ser una tarjeta con rayas: cada pago es una ficha y las fichas van juntas, como en el resto de la app. El logo con su fecha debajo llena todo el lado izquierdo, así que los cuadros encajan solos. Descartado: los cuadros sueltos con la fecha pegada, porque las puntas distintas de cada uno no encajaban entre sí. Se probó en 393 y 320 px, con la letra al 130 %, en oscuro, vencido, pagado y en pausa.

3. **Las empresas y suscripciones, en filas de cuatro,** con las categorías como botones y solo la escogida a la vista. Lo escogió Linay entre cuatro formas: todo cabe sin bajar. Los botones van abajo, cerca del pulgar (regla suya del 2026-12-27), y no se mueven al cambiar de categoría. Descartado: todos los grupos en una hoja, fichas con un color por categoría, y "las más usadas" con buscador.
4. **"¿Usas todos estos?" en lugar de "Tus servicios de video".** Idea de Linay ("me encantó esta estrategia"): la persona marca lo que casi no usa y ve cuánto se ahorraría. Finko no le dice cuáles cancelar, porque no sabe cuáles usa.

5. **Los cuadros cambian de acabado y se unen con la parte superior,** en Fijos y en Día a día. Escogido: "Las dos juntas", metal con luz dorada en el abierto y, adentro, lo importante en grande. Después pidió unirlos con la parte superior y centrar el texto. Escogió "Sobre el borde", porque así se sienten botones y no parte de lo de arriba. Descartó "Una sola pieza" (la había escogido primero) y las monedas. Antes ya había descartado siete, y no se repiten: carpetas, bolsillos, tiquete, pestañas dentro de la portada, logos que se encienden al pagar, hojas que se pasan y una barrita abajo.
6. **"En espera" es un tercer cuadro,** idea de Linay: ahí van "Este mes no tocan" y "En pausa", para no llenar la lista. Sale solo si hay algo adentro.
7. **La factura que se va llenando,** aprobada por Linay: al anotar un pago fijo, cada dato entra como renglón y abajo queda solo lo que falta.
8. **La barra de Gastos y de Ahorro, en piezas de metal.** Cuatro botones delgados y pegados, y el actual en dorado. Descartó solo los nombres en dorado, el contorno dorado, el nombre en grande y la barra con íconos. Las medidas están en el punto 2 del mensaje.

## Qué cambia en la app, cuando se programe Fijos

- **Las compras a cuotas que ya están en Fijos** no se mueven solas ni se borran: Finko propone pasarlas, con "Deshacer". Ya existe `pasarADeudas()` y conserva lo pagado.
- **"¿Usas todos estos?":** es `htmlVideo()`, en `modules/ui/consejos.js`; hoy lista y suma. Ya existen pausar y deshacer. Falta callar el consejo `video` tres meses (hoy "Ahora no" lo calla siete días) y que el servicio siga contando hasta que la persona marque que ya lo canceló.
- **Los totales:** bajan "Falta pagar" y los conteos de Fijos, y sube "Debes en total". "Puedes gastar" y los avisos de Inicio no deben cambiar: cuentan los dos.
- **Registrar:** `anotar-fijo.js` ofrece "Aparte, al almacén, va en Fijos". Pasa a decir que va en Deudas, también al dictarlo o leer una factura.
- **La ficha del pago** es nueva: va en Fijos y, después, en Deudas. En "Tu semana" y en Calendario el día se queda como está.

## El mensaje

```
Fijos ya quedó con cada pago en su ficha, sin la nevera y con las sumas al día. Las fichas y las sumas se quedan como están. Falta lo que sigue, en la página 5, sobre los mismos teléfonos, sin crear otros de más. Los cuadros del punto 1 cambian también en la página 4, Día a día, y la barra del punto 2, en todas las de Gastos.
Es este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto" antes de cambiar algo. Te adjunto seis imágenes: barra-escogida, casos-fijos, casos-dia-a-dia, factura-que-se-llena, suscripciones-botones-abajo y usas-todos-1. Así debe quedar.
Las notas "Cambios" son mías: no las borres ni las muevas.

1. LOS CUADROS, SOBRE EL BORDE DE LA PARTE SUPERIOR, Y "EN ESPERA"
"Por pagar" y "Pagados", en Fijos, y "Historial" y "En qué se va", en Día a día, se montan sobre el borde de la parte superior: una parte sobre el color y la otra sobre la lista, como en la imagen "barra-escogida". Son botones y se tienen que ver como botones, también los que no están abiertos.
- Forman una sola figura, con 5 entre ellos: 24 de curva en las cuatro puntas de afuera y 6 en las demás. Al ancho de las tarjetas de la lista.
- El relieve: metal, con un filo de luz arriba, el borde de abajo más oscuro, un reflejo suave en la esquina de arriba a la derecha y sombra debajo. En oscuro, un contorno muy tenue para que se separen del fondo.
- El cerrado va en gris azulado, en Fijos, y en café, en Día a día, con su ícono en plata.
- El abierto va en el color de su sección, con un filo dorado muy delgado, la marca dorada arriba y su ícono en dorado con un poco de luz, como en la barra de abajo.
- El color de arriba sigue uniforme, sin líneas ni figuras.
- Adentro, todo centrado y en tres renglones: el ícono, el nombre y lo importante en grande. Nada más: cuántos hay ya se ve al abrirlo.
- Por pagar: "26 dic", la fecha del próximo pago, porque la suma ya está arriba. Si algo está vencido, "Vencido". Con todo pagado, "Al día".
- Pagados: "$351.200". Con el ojo cerrado, la suma va tapada.
- En espera: "20 ene", la fecha del que vuelve primero. Si solo hay pagos en pausa, "Pausa".
- Historial: "12 gastos". En qué se va: "Mercado", la categoría donde más se gasta.
- "En espera" es un cuadro nuevo, igual a los otros, con un reloj de arena. Los renglones "Este mes no tocan" y "En pausa" salen de debajo de la lista y pasan ahí, en sus fichas de siempre: el agua y el SOAT, y las clases de inglés con "Reactivar". No se suman en diciembre. En enero solo quedan el SOAT y las clases, y el cuadro dice "14 ago".
- Si no hay nada en espera, ese cuadro no sale y los otros dos se reparten el ancho.
- Lo que no cabe, como en las imágenes "casos-fijos" y "casos-dia-a-dia": con una suma enorme, o con la letra al 130 % en 320 px, "Por pagar" y "Pagados" van arriba y "En espera" debajo, a lo ancho y en un solo renglón. Los dos de Día a día, con esa letra, van uno debajo del otro. Una categoría larga baja a un segundo renglón entre palabras: "Cuidado" y "personal". Nada se corta ni se parte.
- La parte superior no puede esconder la lista: al abrir, siempre se ve el comienzo, también en 320 px.
- Las letras blancas, siempre con contraste de 4,5 a 1, también donde da la luz.
- En Principiante, al abrir "En espera", la línea que dice para qué sirve: "Lo que este mes no se paga".
- En Avanzado salen el % de cada pago, con su explicación, y "Fijos de diciembre", porque no ayudan a decidir. Queda una sola ficha: "En enero pagas $62.700 más" y debajo "Vuelve el agua y sube la luz", para saber cuánto guardar.

2. LA BARRA DE DÍA A DÍA, FIJOS, DEUDAS Y LÍMITES
Salen la caja oscura y la pastilla blanca. Quedan cuatro botones de metal, delgados y pegados, como en la imagen "barra-escogida".
- Miden 44 de alto y van a 12 del borde, con 4 entre ellos. Forman una sola figura: 22 de curva en las puntas de afuera y 6 en las demás. El ancho de cada uno depende de su nombre, que va centrado.
- Los que no están abiertos: el color de la parte superior, más oscuro, con un filo de luz arriba, un reflejo suave a la derecha y un poco de sombra. Letra blanca.
- Donde está la persona: dorado, como la moneda del +, con un poco de luz alrededor y la letra café muy oscura, en negrita.
- No llevan íconos. Son más bajos que los cuadros, para que se note que la barra cambia de sección y los cuadros cambian lo que se ve en ella.
- En 320 px los cuatro caben en una fila. Con la letra al 130 % no crecen ahí, porque ya no cabrían.
- Va igual en Día a día, Fijos, Deudas y Límites. En Ahorro irá la misma, con Fondo, Reservas, Metas e Inversión, cuando se dibujen esas ventanas.

3. LA FACTURA QUE SE VA LLENANDO
Al crear un pago fijo, la factura es el formulario, como en la imagen "factura-que-se-llena". Reemplaza los botones sueltos de debajo.
- Vacía: "¿Qué pagas?" y "$0", cada uno con su lápiz.
- Cada dato que se escoge entra a la factura como un renglón: el rótulo a la izquierda y el valor a la derecha, con su logo si tiene y una flechita si se puede cambiar. "Se paga", "Cada mes, el 24"; "Pagas con", Nequi; "Te cobran", USD 10. Para corregir se toca el renglón.
- Lo que falta va abajo, encima de "Guardar": en verde lleno lo necesario y con línea punteada lo opcional. Al llenarlo, ese botón desaparece.
- Lo que se leyó de una foto va aparte y sin flechita. Al quedar completa sale el código de barras.
- Debajo, lo que va a pasar: "Lo verás en Inicio antes del 24". Nunca "te avisa".
- "Tu pago", la hoja de un pago ya creado, usa esa misma factura: la cuenta, cuándo se paga, quién lo paga y el contrato entran como renglones, en lugar de botones sueltos.
- Dibújala vacía, a medias y completa. No cambies los formularios de gasto y de ingreso: esos ya van en la app.

4. LAS EMPRESAS Y LAS SUSCRIPCIONES, CON LOS BOTONES ABAJO
El celular se usa con una mano: lo que se escoge va abajo, cerca del pulgar.
- "¿Cuál suscripción es?", "¿Qué servicio es?" y "¿Qué empresa es?" son la misma hoja: sube desde abajo, encima del formulario, y mide solo lo que necesita. Las dos primeras dejan de llenar la pantalla.
- El orden, de arriba hacia abajo: el título con la X; un cuadro con los logos; pegado a él, "No está aquí"; y al final, abajo del todo, las categorías.
- Las categorías son ocho botones en dos filas de cuatro, que forman una sola figura: Series, Música, IA y Nube; Programas, Juegos, Aprender y Domicilios. Cada uno lleva su ícono y su nombre; 4 de separación, 20 de curva en las cuatro esquinas de la figura y 6 en las demás puntas. El escogido va en el azul de Fijos, con la letra blanca y en negrita. Abre en Series.
- Al tocar otra categoría cambian los logos y la hoja crece o se encoge por arriba. Los botones no se mueven de su lugar.
- El cuadro lleva el nombre completo ("Series, películas y fútbol", "Inteligencia artificial", "Videojuegos", "Domicilios y viajes") y todas sus marcas, sin "más". Con "No está aquí" forma una sola figura: 24 de curva arriba del cuadro y abajo de "No está aquí", 6 entre los dos y 4 de separación.
- Los logos, en filas de cuatro. Si la última no se llena, va centrada. En Series: Netflix, Disney+, Prime Video y HBO Max; YouTube, Win+ Fútbol, Paramount+ y Apple TV+; Crunchyroll y ViX. En Música: Spotify, YouTube Music, Apple Music y Amazon Music; Deezer.
- "¿Qué empresa es?" y "¿Qué servicio es?" no llevan categorías. Celular son siete: Claro, Movistar, Tigo y ETB; Móvil Éxito, Virgin Mobile y Kalley Móvil. Los servicios son seis: cuatro y dos. La luz tiene ocho empresas: dos filas de cuatro. Si alguna vez son más de ocho, siete y, en el último cuadro, "más", con cuántas faltan; al tocarlo se abren ahí mismo.
- El cuadro del logo sigue de 54 por 54. Los nombres, en 13: uno largo baja a un segundo renglón entre palabras, "YouTube" y "Music", y nunca se parte. Si con la letra grande un nombre no cabe, los logos van de a tres y las categorías, de a dos. Si la hoja no cabe, los logos bajan y suben, y las categorías quedan quietas abajo.
- Las puntas de cada logo, según su lugar: las cuatro esquinas de la figura llevan su punta hacia el centro; los del medio, la curva pareja de 24 %. Si es una sola fila, el primero lleva en punta su lado derecho y el último, su lado izquierdo.
- Dibuja "¿Cuál suscripción es?" dos veces: en Series y al tocar Juegos. No cambies "¿Dónde tienes tu dinero?", de Primera impresión.

5. "¿USAS TODOS ESTOS?", EN LUGAR DE "TUS SERVICIOS DE VIDEO"
Es la hoja que abre "Verlos", el consejo de Inicio, en Principiante y en Intermedio. Hoy solo suma. Ahora ayuda a encontrar lo que se paga y no se usa, como en la imagen "usas-todos-1". Son tres momentos:
- Al abrirla: "¿Usas todos estos?". Debajo, "Lo que pagas y casi no usas es un gasto fantasma: se cobra solo y no se nota." y "Marca los que casi no usas". Cada servicio, en su ficha: el logo a la izquierda, el nombre, "$44.900 al mes" y la casilla. Después, "Suman al mes", $115.700, y el botón "Sí, los uso todos", solo con el contorno.
- Al marcar: en lugar de la suma, un cuadro verde claro que cambia con cada casilla. Con Disney+ y HBO Max: "Te ahorrarías", "$70.800 al mes" y "$849.600 en un año". Debajo, "Primero los cancelas en su página. Luego Finko deja de contarlos." y al final, abajo del todo, el botón lleno "Dejar de pagarlos"; con uno solo marcado, "Dejar de pagarlo". En la imagen esa frase está debajo del botón: va encima.
- Al tocar el botón: "Cancélalos en su página". "Finko no puede cancelarlos por ti. Marca cada uno cuando ya lo hayas cancelado." Al marcarlo dice "Ya no cuenta en tus fijos", con "Deshacer". El que falta sigue contando y dice cuándo se cobra: "Se cobra el 20 de enero".
- "Sí, los uso todos" cierra la hoja: "Listo, no te preguntamos en tres meses".
- Finko nunca dice cuáles cancelar, porque no sabe cuáles usa. Si uno se paga cada año, se escribe "$120.000 al año" y suma lo que le toca a cada mes.
- Con el ojo cerrado, los valores van tapados. En Principiante y en Intermedio se ve igual. En Avanzado no sale ese consejo.

6. LAS CLASES DE INGLÉS, EN PAUSA
La hoja solo informa. Ahora ayuda a decidir: "¿Vas a volver?". Encima de "Reactivar": "Vuelve el 10 de enero y tus fijos de enero suben a $1.923.900". "Borrar" dice "Sale de Fijos. Lo que ya pagaste se queda en Movimientos".

7. DOS DETALLES
- Al pagar el arriendo, "Pagados" lo muestra el 26 de diciembre, y se pagó hoy, el 22. La fecha gris es la del día en que se pagó: "22 dic". También en "Tócalo".
- En los fijos de Elena, el agua y la luz llevan el mismo ícono, el enchufe, y no se distinguen. El agua lleva la gota y la luz, el bombillo, los mismos de "¿Qué servicio es?", en el metal de sus colores.

8. SISTEMA FINKO
En "Piezas de Fijos", suma "En espera" a "Los dos cuadros", sobre el borde de la parte superior, y cámbialos también en las piezas de Día a día. Suma la barra nueva. Actualiza "Escoger en vez de escribir", "La empresa" y "Tus servicios de video", que pasa a ser "¿Usas todos estos?". Revisa también "Movimiento de Fijos" y "Lista de revisión de Fijos".

9. PARA "CONTEXTO"
- Regla para toda la app: lo que se toca va abajo, cerca del pulgar: los botones y lo que se escoge. Arriba queda lo que se lee. Se exceptúa solo si abajo tapa algo o confunde.
- Regla para toda la app: Finko ayuda a decidir, no rellena. Donde un dato solo informa, pregunta, deja escoger y muestra el resultado con los números de la persona. Lo demás sobra.
- Regla para toda la app: a la vista va lo principal. Los consejos y los detalles van en su ventana y se abren cuando la persona quiere. Finko recuerda, no presiona ni hace sentir que todo va mal.
- Regla: más nivel no es más información, es decidir algo más avanzado. En los tres, lo que no lleva a una decisión no se muestra.
- Regla: los cuadros de una sección van sobre el borde de la parte superior y se ven como botones, con relieve. Son dos, o tres si hay algo en espera; el tercero no sale vacío. El abierto, en metal con luz dorada. Cada uno dice en grande lo que ayuda a decidir, sin repetir la suma de arriba.
- Regla: la barra que cambia de sección, en Gastos y en Ahorro, son botones de metal delgados y pegados; la actual, en dorado. Reemplaza la caja oscura con la pastilla blanca.
- Regla para toda la app: un título o un texto corto va centrado en su cuadro. Las listas y lo que se lee de corrido, a la izquierda.
- Regla: al anotar, la factura es el formulario y se va llenando.
- Regla: para escoger una empresa, filas de cuatro. Hasta ocho van todas a la vista. Si hay categorías, son botones abajo, y arriba sale solo la escogida. Reemplaza lo de cinco, 3 y 2; seis, 3 y 3; y siete, 2, 3 y 2; y también "abre con dos grupos a la vista".
- En Día a día cambian solo los dos cuadros y la parte superior que los recibe. En Deudas y Límites cambia solo la barra. No cambies Registrar ni las demás ventanas ahora.

10. CÓMO REVISAR
En 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro. Ninguna palabra se parte y ninguna cifra se corta. En "Tócalo": paga el arriendo, mira su fecha en "Pagados" y deshazlo. Abre "En espera" y cambia a enero. En Día a día, abre los dos cuadros.

11. AL TERMINAR
Deja el rótulo "Por aprobar". Actualiza "Contexto". Dime en una lista corta y numerada qué cambiaste y qué se repite. Detente ahí.
```

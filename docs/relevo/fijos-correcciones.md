# Mensaje a Claude Design: correcciones de Fijos

> Revisado: 2026-12-27, por la cuenta de Linay. **Estado: una parte dibujada, lo demás por pegar.**
> **Ya quedó en el lienzo, revisado:** la nevera fuera, cada pago en su ficha, el teléfono del plan del celular, las sumas, y pagar y deshacer en "Tócalo".
> **Falta** lo del mensaje de abajo. Todavía no se pega: Linay está escogiendo la forma de las ventanas, y el punto 1 trae la recomendada, carpetas. **Va con cinco imágenes:** `ventanas-2-carpetas`, `ventanas-3-pruebas`, `factura-que-se-llena`, `suscripciones-botones-abajo` y `usas-todos-1`.

## Lo que se decidió

1. **Una compra a cuotas va en Deudas, nunca en Fijos** (regla de Linay). Se debe y tiene final. Reemplaza la parte de "pagada aparte" del [ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md), D8, y deja una sola regla con el [243](../DECISIONS/243-cuentale-a-finko-en-cada-apartado.md) y el [244](../DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md). Con tarjeta de crédito sigue adentro de la tarjeta.
2. **Cada pago en su ficha.** Lo escogió Linay entre nueve formas. La lista deja de ser una tarjeta con rayas: cada pago es una ficha y las fichas van juntas, como en el resto de la app. El logo con su fecha debajo llena todo el lado izquierdo, así que los cuadros encajan solos. Descartado: los cuadros sueltos con la fecha pegada, porque las puntas distintas de cada uno no encajaban entre sí. Se probó en 393 y 320 px, con la letra al 130 %, en oscuro, vencido, pagado y en pausa.

3. **Las empresas y suscripciones, en filas de cuatro,** con las categorías como botones y solo la escogida a la vista. Lo escogió Linay entre cuatro formas: todo cabe sin bajar. Los botones van abajo, cerca del pulgar (regla suya del 2026-12-27), y no se mueven al cambiar de categoría. Descartado: todos los grupos en una hoja, fichas con un color por categoría, y "las más usadas" con buscador.
4. **"¿Usas todos estos?" en lugar de "Tus servicios de video".** Idea de Linay ("me encantó esta estrategia"): la persona marca lo que casi no usa y ve cuánto se ahorraría. Finko no le dice cuáles cancelar, porque no sabe cuáles usa.

## Qué cambia en la app, cuando se programe Fijos

- **Las compras a cuotas que ya están en Fijos** no se mueven solas ni se borran: Finko propone pasarlas, con "Deshacer". Ya existe `pasarADeudas()` y conserva lo pagado.
- **"¿Usas todos estos?":** es `htmlVideo()`, en `modules/ui/consejos.js`; hoy lista y suma. Ya existen pausar y deshacer. Falta callar el consejo `video` tres meses (hoy "Ahora no" lo calla siete días) y que el servicio siga contando hasta que la persona marque que ya lo canceló.
- **Los totales:** bajan "Falta pagar" y los conteos de Fijos, y sube "Debes en total". "Puedes gastar" y los avisos de Inicio no deben cambiar: cuentan los dos.
- **Registrar:** `anotar-fijo.js` ofrece "Aparte, al almacén, va en Fijos". Pasa a decir que va en Deudas, también al dictarlo o leer una factura.
- **La ficha del pago** es nueva: va en Fijos y, después, en Deudas. En "Tu semana" y en Calendario el día se queda como está.

## El mensaje

```
Fijos ya quedó con cada pago en su ficha, sin la nevera y con las sumas al día. Las fichas y las sumas se quedan como están. Falta lo que sigue, en la página 5, sobre los mismos teléfonos, sin crear otros de más.
Es este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto" antes de cambiar algo. Te adjunto cinco imágenes: ventanas-2-carpetas, ventanas-3-pruebas, factura-que-se-llena, suscripciones-botones-abajo y usas-todos-1. Así debe quedar.
Las notas "Cambios" son mías: no las borres ni las muevas.

1. TRES VENTANAS, COMO CARPETAS
Los dos cuadros se cambian por tres carpetas: "Por pagar", "Pagados" y "En espera". Los renglones "Este mes no tocan" y "En pausa" salen de debajo de la lista y pasan a "En espera".
- La carpeta abierta se une con su lista: la pestaña y el fondo de la lista son una sola pieza, en azul claro (#C4E7F6 que baja a #DDF1F9; en oscuro, #173A4B a #13262E). Las cerradas van atrás, 9 más bajas, en el azul de Fijos con la letra blanca (en oscuro, #28404B a #1C2E37). Tres del mismo ancho, 5 entre ellas y 18 de curva arriba. Sin marca dorada: ya se nota cuál está abierta.
- Cada pestaña lleva arriba los logos de lo que tiene adentro, de 28, uno al lado del otro, y debajo su nombre. Caben tres. Si hay más, dos y "+2". Sin contar pagos ni repetir la suma: los cuadritos de la portada ya dicen cuántos van.
- Adentro, las fichas de siempre, a 10 del borde. "Pagados" ya no repite el título ni la suma. "En espera" tiene dos grupos: "Este mes no tocan" (el agua y el SOAT) y "En pausa" (las clases de inglés, con "Reactivar").
- Si no hay nada en espera, esa carpeta no sale y las otras dos llenan el ancho. Con todo pagado, "Por pagar" lleva un chulo verde en lugar de logos, y adentro sigue "Ya pagaste todo lo de diciembre" y "Lo que sigue". Si no hay nada pagado, "Pagados" lleva una casilla vacía. Un vencido se avisa adentro, en su franja roja.
- También se cambia de carpeta deslizando la lista hacia los lados, con el pulgar. Las pestañas van arriba de la lista, porque abajo chocan con la barra.
- En 320 px y con la letra al 130 %, "Por pagar" y "En espera" bajan a dos renglones, y las tres crecen igual.
- En Principiante sale la línea que dice para qué sirve cada una. En Avanzado salen el % de cada pago y "Fijos de diciembre", porque no ayudan a decidir. Queda una sola ficha: "En enero pagas $62.700 más" y debajo "Vuelve el agua y sube la luz", para saber cuánto guardar.

2. LA FACTURA QUE SE VA LLENANDO
Al crear un pago fijo, la factura es el formulario, como en la imagen "factura-que-se-llena". Reemplaza los botones sueltos de debajo.
- Vacía: "¿Qué pagas?" y "$0", cada uno con su lápiz.
- Cada dato que se escoge entra a la factura como un renglón: el rótulo a la izquierda y el valor a la derecha, con su logo si tiene y una flechita si se puede cambiar. "Se paga", "Cada mes, el 24"; "Pagas con", Nequi; "Te cobran", USD 10. Para corregir se toca el renglón.
- Lo que falta va abajo, encima de "Guardar": en verde lleno lo necesario y con línea punteada lo opcional. Al llenarlo, ese botón desaparece.
- Lo que se leyó de una foto va aparte y sin flechita. Al quedar completa sale el código de barras.
- Debajo, lo que va a pasar: "Lo verás en Inicio antes del 24". Nunca "te avisa".
- "Tu pago", la hoja de un pago ya creado, usa esa misma factura: la cuenta, cuándo se paga, quién lo paga y el contrato entran como renglones, en lugar de botones sueltos.
- Dibújala vacía, a medias y completa. No cambies los formularios de gasto y de ingreso: esos ya van en la app.

3. LAS EMPRESAS Y LAS SUSCRIPCIONES, CON LOS BOTONES ABAJO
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

4. "¿USAS TODOS ESTOS?", EN LUGAR DE "TUS SERVICIOS DE VIDEO"
Es la hoja que abre "Verlos", el consejo de Inicio, en Principiante y en Intermedio. Hoy solo suma. Ahora ayuda a encontrar lo que se paga y no se usa, como en la imagen "usas-todos-1". Son tres momentos:
- Al abrirla: "¿Usas todos estos?". Debajo, "Lo que pagas y casi no usas es un gasto fantasma: se cobra solo y no se nota." y "Marca los que casi no usas". Cada servicio, en su ficha: el logo a la izquierda, el nombre, "$44.900 al mes" y la casilla. Después, "Suman al mes", $115.700, y el botón "Sí, los uso todos", solo con el contorno.
- Al marcar: en lugar de la suma, un cuadro verde claro que cambia con cada casilla. Con Disney+ y HBO Max: "Te ahorrarías", "$70.800 al mes" y "$849.600 en un año". Debajo, "Primero los cancelas en su página. Luego Finko deja de contarlos." y al final, abajo del todo, el botón lleno "Dejar de pagarlos"; con uno solo marcado, "Dejar de pagarlo". En la imagen esa frase está debajo del botón: va encima.
- Al tocar el botón: "Cancélalos en su página". "Finko no puede cancelarlos por ti. Marca cada uno cuando ya lo hayas cancelado." Al marcarlo dice "Ya no cuenta en tus fijos", con "Deshacer". El que falta sigue contando y dice cuándo se cobra: "Se cobra el 20 de enero".
- "Sí, los uso todos" cierra la hoja: "Listo, no te preguntamos en tres meses".
- Finko nunca dice cuáles cancelar, porque no sabe cuáles usa. Si uno se paga cada año, se escribe "$120.000 al año" y suma lo que le toca a cada mes.
- Con el ojo cerrado, los valores van tapados. En Principiante y en Intermedio se ve igual. En Avanzado no sale ese consejo.

5. LAS CLASES DE INGLÉS, EN PAUSA
La hoja solo informa. Ahora ayuda a decidir: "¿Vas a volver?". Encima de "Reactivar": "Vuelve el 10 de enero y tus fijos de enero suben a $1.923.900". "Borrar" dice "Sale de Fijos. Lo que ya pagaste se queda en Movimientos".

6. DOS DETALLES
- Al pagar el arriendo, "Pagados" lo muestra el 26 de diciembre, y se pagó hoy, el 22. La fecha gris es la del día en que se pagó: "22 dic". También en "Tócalo".
- En los fijos de Elena, el agua y la luz llevan el mismo ícono, el enchufe, y no se distinguen. El agua lleva la gota y la luz, el bombillo, los mismos de "¿Qué servicio es?", en el metal de sus colores.

7. SISTEMA FINKO
En "Piezas de Fijos", "Los dos cuadros" pasa a ser "Las carpetas". Actualiza "Escoger en vez de escribir", "La empresa" y "Tus servicios de video", que pasa a ser "¿Usas todos estos?". Revisa también "Movimiento de Fijos" y "Lista de revisión de Fijos".

8. PARA "CONTEXTO"
- Regla para toda la app: lo que se toca va abajo, cerca del pulgar: los botones y lo que se escoge. Arriba queda lo que se lee. Se exceptúa solo si abajo tapa algo o confunde.
- Regla para toda la app: Finko ayuda a decidir, no rellena. Donde un dato solo informa, pregunta, deja escoger y muestra el resultado con los números de la persona. Lo demás sobra.
- Regla para toda la app: a la vista va lo principal. Los consejos y los detalles van en su ventana y se abren cuando la persona quiere. Finko recuerda, no presiona ni hace sentir que todo va mal.
- Regla: más nivel no es más información, es decidir algo más avanzado. En los tres, lo que no lleva a una decisión no se muestra.
- Regla: las ventanas de una sección son carpetas, con los logos de lo que tienen adentro. En Día a día, "Historial" y "En qué se va" quedan igual, en su terracota. Anótalo en su punto, sin dibujarlo ahora.
- Regla: al anotar, la factura es el formulario y se va llenando.
- Regla: para escoger una empresa, filas de cuatro. Hasta ocho van todas a la vista. Si hay categorías, son botones abajo, y arriba sale solo la escogida. Reemplaza lo de cinco, 3 y 2; seis, 3 y 3; y siete, 2, 3 y 2; y también "abre con dos grupos a la vista".
- No cambies Deudas, Registrar ni las demás ventanas ahora.

9. CÓMO REVISAR
En 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro. Ninguna palabra se parte y ninguna cifra se corta. En "Tócalo": paga el arriendo, mira su fecha en "Pagados" y deshazlo.

10. AL TERMINAR
Deja el rótulo "Por aprobar". Actualiza "Contexto". Dime en una lista corta y numerada qué cambiaste y qué se repite. Detente ahí.
```

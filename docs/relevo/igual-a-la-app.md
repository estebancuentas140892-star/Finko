# Mensaje a Claude Design: el lienzo, igual a la app

> Revisado: 2026-12-25. **Estado: por pegar.** Va después de [`barra-de-abajo.md`](barra-de-abajo.md), que ya quedó dibujado, y antes de [`deudas.md`](deudas.md).
> **Se pega con** cinco imágenes, [`arriba-en-inicio.jpg`](estilo/arriba-en-inicio.jpg), [`fijos-en-la-app.jpg`](estilo/fijos-en-la-app.jpg), [`logos-de-empresas.jpg`](estilo/logos-de-empresas.jpg), [`logos-de-empresas-oscuro.jpg`](estilo/logos-de-empresas-oscuro.jpg) y [`botones-de-apartados.jpg`](estilo/botones-de-apartados.jpg), y un archivo, [`sellos-de-apartados.txt`](estilo/sellos-de-apartados.txt).
> **Las dos primeras** son fotos de la app, con datos inventados: Inicio (SW v1090) y Fijos (SW v1091).

**Por qué hace falta.** Claude Design dibujó la barra, los grupos y los logos con el texto que se le pegó el 2026-12-25 por la tarde. Después el usuario cambió la parte de arriba de Inicio, pidió los logos más usados primero y puso la regla de las frases. Esto lleva solo la diferencia.

**Lo ya aprobado por el usuario:** la parte de arriba con sus frases ([ADR 314](../DECISIONS/314-puedes-gastar-en-grande.md)), los más usados primero ([la regla](estilo/README.md#los-más-usados-primero)), los botones y la franja, y Fijos con sus tres mejoras ([`fijos.md`](fijos.md)).

**Lo que propone Claude y él no ha confirmado:** "Al descontar tus pagos hasta el 31" y "Siguen en Nequi. En Finko cuentan como tu fondo", en los consejos de Marta. También cambian en la app ([la lista](frases-que-confunden.md)).

**No va acá,** porque la app tampoco lo tiene: los íconos gruesos de las categorías y los botones de Registrar. Siguen en "Cambios por aplicar".

```
La barra, los tres grupos de Inicio, los logos y Fijos quedaron muy bien. Fijos queda aprobada.

Mientras los dibujabas, la app siguió cambiando. Este mensaje deja el lienzo igual a la app, antes de pasar a Deudas: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo. No agregues teléfonos ni cambies los datos: trabaja sobre los mismos, en claro, en oscuro, en los tamaños y en los "Tócalo". Lo que no nombro se queda como está.

Te adjunto cinco imágenes y un archivo: "arriba-en-inicio" y "fijos-en-la-app" son fotos de la app, para copiar su aspecto, no sus nombres ni sus cifras; "logos-de-empresas" y "logos-de-empresas-oscuro" muestran los grupos; "botones-de-apartados" y "sellos-de-apartados.txt" traen los colores y los íconos de los botones. Las medidas son de un teléfono de 393 px.

1. UNA REGLA NUEVA, PARA TODO LO QUE SE ESCRIBE
Ninguna frase puede dar a entender que Finko pagó, descontó, apartó o movió dinero. Finko anota y guía. Cada frase dice de dónde sale el número o qué hacer. Lo que hizo la persona o su banco sí se dice así: "Pagaste la cuota", "El banco lo descuenta solo".
En el lienzo cambian estas:
- Marta, "Ver por qué": debajo de "Puedes gastar", en vez de "Ya sin lo que falta pagar", va "Al descontar tus pagos hasta el 31".
- Marta, "Guardarlos": en vez de "Siguen en Nequi. Finko los aparta en tu fondo.", van dos renglones: "Siguen en Nequi" y "En Finko cuentan como tu fondo".
- Marta, la tarjeta de su celular, si todavía dice que ya está descontado: "Deja este dinero listo para ese día".

2. LA PARTE DE ARRIBA DE INICIO
Lo primero y más grande es lo que la persona puede gastar o lo que le falta. El total pasa a la primera casilla. El fondo verde, el saludo, la lupa, la moneda con la letra y el ojo se quedan como están.
- El nombre de la cifra, en #F3C03C, de 16 y en 600. La cifra, de 47, en 700, con el mismo plateado.
- Debajo, la frase que guía: en blanco suave, de 16, con los valores en 700 y blanco pleno. Va de corrido, lleva punto y ocupa los renglones que necesite.
- Después, una sola figura de casillas, como hoy, todas con blanco al 11 %. Ya no hay casilla dorada. La primera va a lo ancho: a la izquierda, "En total tienes", de 17 y en 600, y debajo "Sin descontar tus pagos", o "Incluye lo de tu fondo" si tiene uno, de 15. A la derecha, el valor, de 23 y en 700. Debajo siguen los bancos, el efectivo y "De ese dinero, en tu fondo", como ya están: sin contar la del fondo, suman el total.
- "Ver opciones" es un botón a lo ancho, redondo, de 48, lleno en #F3C03C y con la letra en #16423A. Va debajo de la frase, antes de las casillas. Es el único botón dorado.

Lo que dice en cada caso:
- Laura, y también al pagar Davivienda: "Te faltan $852.500". "Para tus pagos hasta el 31." y, en otro renglón, "Tu fondo alcanza para cubrirlo.", en 600 y blanco pleno, seguido de "Puedes usarlo para no atrasarte más y después volver a ahorrarlo." El "más" va solo si tiene algo vencido: al pagar Davivienda se quita. Después, "Ver opciones".
- Laura, al pagar el arriendo: todo lo que le queda es de su fondo. "En total tienes $1.547.500" y "Todo es de tu fondo: déjalo para una emergencia." Se quitan la casilla del total y la del fondo, porque lo repetirían.
- Laura, en el teléfono del error: "Puedes gastar $897.100" y "Es lo que te queda al descontar los $10.400 que debes pagar hasta el 31, sin tocar tu fondo."
- Laura, con el plan guardado: "Te faltan $852.500" y "Para tus pagos hasta el 31." En el lugar de lo demás, un chulo en #A5EBBD, "Tu plan: usar tu fondo", debajo "Después vuelves a ahorrarlo" y, a la derecha, "Cambiar", redondo, de 44 y en blanco transparente. Si no cabe, baja a su renglón.
- Marta, en Principiante: "Puedes gastar $435.000". "Son $43.500 para cada día." y, en otro renglón, "Recuerda: debes pagar $45.000 hasta el 31. No te gastes ese dinero." Cuando guarda $50.000: "Puedes gastar $385.000" y "Son $38.500 para cada día, sin tocar tu fondo.", con el mismo recordatorio.
- Daniel, a quien le faltan las fechas: "En total tienes $7.150.000" y "Pon la fecha de tus cuotas y te decimos cuánto de esto puedes gastar.", con una flecha a la derecha: se toca toda la frase.
- Camilo, que no ha anotado pagos: "En total tienes" y "Anota tus pagos y te decimos cuánto de esto puedes gastar.", con su flecha. Son $200.000 al llegar, o $0 si llega sin dinero; $180.000 después de su primer gasto y cuando vuelve a los 12 días; y $120.000 cuando queda al día. "El 10 de diciembre tenías" se borra: Finko no guarda qué día miró su saldo.
- Cuando en grande va "En total tienes", la primera casilla se quita: la figura empieza en dónde está el dinero.
- Elena, con los montos ocultos: "Puedes gastar" y "Es lo que te queda al descontar los $ •••••• que debes pagar hasta el 31." Se tapan todas las cifras y nada cambia de sitio.
- María, al límite: "Puedes gastar $111.096.661.111" y "Es lo que te queda al descontar los $14.450.000 que debes pagar hasta el 31, sin tocar tu fondo." En la casilla del total, el nombre y los $999.999.999.999 van en dos renglones.
- Si no tiene fondo, o el suyo no se puede usar todavía: "Te faltan", "Para tus pagos hasta el 31." y "Ver opciones". Si cubre una parte: "Tu fondo cubre $600.000 y faltarían $592.500." Si alcanza justo: "En total tienes" y "Lo necesitas todo para tus pagos hasta el 31." Si ya pagó todo: "Puedes gastar" y "Ya marcaste todos tus pagos de este mes.", sin la casilla del total, que sería la misma cifra. Estos cuatro van solo en "Piezas". Nunca se lee "Puedes gastar $0".

La hoja de "Ver opciones" dice lo mismo que la portada:
- "Te faltan $852.500" y "Para tus pagos hasta el 31".
- "Usar una parte de tu fondo": "Lo tienes a la mano para no atrasarte más. Te quedarían $1.547.500 y después vuelves a ahorrarlo."
- "Esperar un ingreso": "Si llega antes del pago, no tocas el fondo. Lo verás aquí el viernes 25."

Esta parte cambia en toda la ventana 2; en "Llegar a Inicio", de Primera impresión; en "Ya guardado, con Deshacer y Anotar otro", de Registrar; y en todo "Tócalo" que pase por Inicio.

3. LOS LOGOS: PRIMERO, LOS MÁS USADOS
Los grupos se sentían muy llenos. Copia las dos imágenes de los logos.
- Un grupo de ocho o más muestra los cinco más usados y una casilla que dice cuántos faltan. Hasta siete, va completo.
- "Series, películas y fútbol": Netflix, Disney+, Prime Video, HBO Max, Apple TV+ y "5 más". Al abrir siguen Paramount+, Crunchyroll, YouTube, Win+ Fútbol y ViX.
- "Bancos y billeteras": Nequi, Daviplata, Bancolombia, Davivienda, Nu y "8 más". Al abrir siguen BBVA, Bogotá, Popular, AV Villas, Occidente, Lulo Bank, PayPal y Mercado Pago. Va donde se escoge la entidad de una deuda o de una cuenta nueva.
- La casilla mide lo mismo que un logo y sigue sus puntas. Va en tono neutro, con borde, sin brillo y con la flecha hacia abajo: #EAF0EA, borde #D5DFD6 y flecha #16423A; en oscuro, #26312E, #3A4743 y #CFE3DA. No dice "Más", porque así se llama la ventana de la barra.
- Al tocarla se abre ahí mismo, de a tres por renglón, sin mover los cinco primeros. "Menos", al final, los recoge.
- "¿Cuál suscripción es?" abre con dos grupos a la vista: Series, películas y fútbol, y Música. Los demás son desplegables de 52 de alto: el nombre, debajo lo que traen ("Claude, ChatGPT y Gemini") y la flecha. Van todos a lo ancho: Nube y Programas ya no comparten renglón, ni Aprender y Domicilios y viajes. "No está aquí" va al final.
- En los teléfonos van como al entrar. Abrirlos se ve en el "Tócalo".
- Scotiabank Colpatria ya no opera en Colombia: bórralo de "¿En qué otro lugar?", de "Piezas" y de "Contexto". "¿En qué otro lugar?" va completa y en este orden: Nu, BBVA, Banco de Bogotá, Banco Popular, AV Villas, Banco de Occidente, Lulo Bank, PayPal, Mercado Pago y "Otro: escribe el nombre".

4. DÍA A DÍA
Ya está en la app, casi igual a como la dibujaste. Las fichas juntas de "Esta semana" se quedan: la app las toma del lienzo. Cambian tres cosas:
- "Ver todo en Movimientos" lleva el sello de Movimientos, plateado sobre su color, y no el ícono en tono claro.
- "Guardar" y los demás botones llenos van en el degradado de Día a día, con su ícono plateado. Los que acompañan, en su tono suave con borde.
- El aviso con "Deshacer" sale arriba de la pantalla, igual que en Inicio. Vale para las cuatro ventanas de Gastos.
Borra su fila "Hoy".

5. FIJOS
Copia "fijos-en-la-app": la lista con dos vencidos, un pago por dentro y "¿Cuál suscripción es?", a la izquierda en claro y a la derecha en oscuro.
- El pago de esta semana y lo vencido llevan la tarjeta de Inicio. Encima, la franja: ámbar, "Vence en 4 días", o roja, "Venció hace 3 días". Debajo, una tarjeta blanca, ya no celeste ni rosada. La hoja del calendario va en el celeste de Fijos, también en lo vencido. Se quita "En 4 días", porque ya lo dice la franja. En Principiante sigue "Lo verás en Inicio unos días antes".
- El 29 de diciembre: el arriendo "Venció hace 3 días" y el plan del celular, "Venció ayer". Arriba, las dos casillas que faltan van en rojo, con el triángulo.
- Todos los botones llenos van en el degradado de Fijos, con su ícono plateado: "Ya lo pagué", "Listo", "Guardar los valores", "Pasarlo". Los que acompañan, como "Reactivar" en la lista, en su tono suave con borde. Uno solo lleno por pantalla: con dos vencidos, el primero.
- Hasta tres vencidos salen en tarjeta. Con más, el más viejo, y los demás en la lista. Esto va solo en "Piezas de Fijos".
- Lo que se marca, como "Lo pago yo" o "2 meses", sigue en verde: quiere decir que está escogido. El día del calendario va en el azul de Fijos.
- "¿Cuándo se paga?": "Año" quedaba solo en su renglón. Las siete opciones van 2, 3 y 2, como una sola figura: "Semana" y "Quincena"; "Mes", "2 meses" y "3 meses"; "6 meses" y "Año". Los meses y los años del contrato también son una sola figura cada uno.
- "Quedó en Fijos": debajo, "Plan del celular" y "$55.000", cada uno en su renglón.
- "Ya tienes Arriendo en Fijos" va justo debajo del nombre: con el teclado abierto quedaba tapado detrás del botón.
- "¿A cuáles corresponde?": cada pago lleva su casilla de marcar, para ver qué queda incluido.
Quita su rótulo "Por aprobar" y borra su fila "Hoy".

6. SISTEMA FINKO
- "Piezas": cambia la parte de arriba de Inicio por la nueva, con sus casos, y los grupos de logos, con la casilla y los desplegables.
- "La regla del dinero": la cifra grande es "Puedes gastar" o "Te faltan", y el total va en la primera casilla, como "En total tienes". En la tabla de las personas, la columna de la casilla dorada pasa a ser "En grande" y va antes del total. Camilo: "En total tienes, y le pide anotar sus pagos". Se quita "Te alcanza justo": si no sobra nada, va el total y "Lo necesitas todo para tus pagos hasta el 31". Si alcanza por un ingreso que llega antes: "Te alcanza cuando llegue tu ingreso del 30".
- "Contexto":
  Punto 4, el orden de Inicio: cuánto puede gastar o cuánto le falta, y de dónde sale ese número; cuánto tiene en total y dónde está; después, los tres grupos.
  Punto 8: "Puedes gastar" es la cifra grande de Inicio en los tres niveles, y "En total tienes", la primera casilla. Si Finko no conoce los pagos, va el total y pide anotarlos. Cambia también lo del ingreso que llega antes, como en "La regla del dinero".
  Punto 9: tres bancos con nombre corto, Bogotá, Occidente y Popular. Los más usados primero, con la casilla y los desplegables. Al final, en dorado va el nombre de la cifra grande de Inicio y "Ver opciones".
  Punto 10: la regla de las frases, del punto 1 de este mensaje.
  Punto 13: Día a día y Fijos ya están aprobadas y publicadas, como Primera impresión e Inicio. Registrar sigue aprobada, sin llegar a la app.
  Punto 14: en Día a día y Fijos ya quedan hechos los botones y la franja: bórralos de la lista. El sello no va en el encabezado de Gastos, porque ahí están sus cuatro pestañas. Quedan los íconos gruesos de las categorías. El aviso con "Deshacer" sale arriba en Inicio y en las cuatro ventanas de Gastos.

7. CÓMO REVISAR
En 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte, ninguna cifra se corta y nada se toca con lo de al lado. En 320 px mira sobre todo "Bancos y billeteras", "¿Cuál suscripción es?" con su ×, y la frase más larga de arriba, la de Laura. Las sumas:
- Laura: $3.212.500 y $95.000 son $3.307.500. Menos $2.400.000 del fondo y $1.760.000 de pagos, le faltan $852.500.
- Laura, en el teléfono de Registrar: gastó $18.000. En total tiene $3.289.500 y le faltan $870.500.
- Marta: $420.000 y $60.000 son $480.000. Menos $45.000, $435.000: $43.500 por día. Al guardar $50.000, $385.000: $38.500 por día.
- María: $999.000.000.000 y $999.999.999 son $999.999.999.999. Menos $888.888.888.888 del fondo y $14.450.000 de pagos, $111.096.661.111.
- Fijos, el 29 de diciembre: $1.350.000 y $55.000 son $1.405.000.

8. AL TERMINAR
Borra lo que reemplazaste. Actualiza "Contexto" con lo que quedó dibujado, lo aprobado y lo que falta. Dime en una lista corta y numerada qué cambiaste, qué cambia en las demás ventanas y si algo no cuadró. Detente ahí.
```

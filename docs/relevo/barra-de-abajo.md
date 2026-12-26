# Mensaje a Claude Design: la barra de abajo y el Inicio nuevo

> Revisado: 2026-12-25. **Estado: no pegar todavía.** El usuario aprobó la parte de arriba con "Puedes gastar" en grande y "En total tienes" en la primera casilla; **falta que confirme las frases** de los puntos 2 a 4. La barra ([ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md)) y los tres grupos ([309](../DECISIONS/309-inicio-por-grupos.md)) ya están publicados. La parte de arriba publicada es todavía la del [308](../DECISIONS/308-el-total-y-lo-que-puedes-gastar.md), con el total en grande: la nueva ya está programada con estas frases (PR 149) y espera lo mismo. **Al publicarse,** se cambian las tres primeras imágenes por fotos de la app, y recién ahí se entrega. El texto lleva las medidas de la app.
> **Se pega con** ocho imágenes: [`arriba-en-inicio.jpg`](estilo/arriba-en-inicio.jpg), [`inicio.jpg`](estilo/inicio.jpg), [`tarjeta-de-inicio.jpg`](estilo/tarjeta-de-inicio.jpg), [`sellos-de-apartados.jpg`](estilo/sellos-de-apartados.jpg), [`botones-de-apartados.jpg`](estilo/botones-de-apartados.jpg), [`logos-de-empresas.jpg`](estilo/logos-de-empresas.jpg), [`logos-de-empresas-oscuro.jpg`](estilo/logos-de-empresas-oscuro.jpg) y [`logos-aspecto-moderno.jpg`](estilo/logos-aspecto-moderno.jpg); y tres archivos: [`sellos-de-apartados.txt`](estilo/sellos-de-apartados.txt), [`logos-de-empresas.txt`](estilo/logos-de-empresas.txt) y [`logos-de-bancos.txt`](estilo/logos-de-bancos.txt).
> **La primera imagen** es la parte de arriba que aprobó el usuario, con los datos del lienzo; los tres casos de abajo los completó Claude. Las dos siguientes son fotos de la app publicada (SW v1087), con datos inventados: ahí la parte de arriba es la anterior.

**Lo que pidió el usuario**

- **La barra:** que parezca parte del teléfono y no un cuadro encerrado, que los nombres se lean bien y que se note de una dónde está.
- **Arriba:** el mismo aspecto de la barra, que lo primero y más grande sea lo que de verdad puede gastar, que el total quede en las casillas, que un solo banco no se vea como una ficha perdida y que se conserven las casillas juntas.
- **Lo que se escribe:** que nada dé a entender que Finko ya pagó o descontó. Cada frase guía: explica de dónde sale el número y qué hacer, para saber cuánto tiene de verdad disponible.
- **En el medio:** que los avisos y los consejos no salgan todos de una, porque abruma, y que se distinga a qué apartado pertenece cada cosa. Que lo vencido se note, con el valor de protagonista y el logo del banco o de la empresa.
- **Los íconos:** los gruesos de la barra, en toda la app. El sello, para los apartados; el ícono solo, con brillo, para lo demás.
- **Los logos:** parejos, centrados, con el mismo aspecto moderno y las mismas puntas, y cada servicio en el grupo de lo que presta. Que los grupos no se sientan llenos: primero los más usados.

**Lo que propuso Claude y el usuario no ha confirmado**

- Las frases de la parte de arriba, y que sin pagos anotados lo grande sea el total: Finko todavía no sabe cuánto puede gastar.
- "Incluye lo de tu fondo" en vez de "Sumando tus cuentas y tu fondo": el fondo está dentro de las cuentas, y sumarlo aparte haría creer que hay más.
- Que Fijos conserve sus flechas en círculo, porque el calendario del boceto es el de Calendario, y que el sello vaya con su nombre, sin pastilla. Así están en la app.
- Que en una lista con logos la categoría conserve su cuadro.
- El color de las casillas de Mercado Pago y PayPal en Primera impresión, y que se anoten en pesos.

**Lo que reemplaza**

- La barra blanca que flotaba, que es la que todavía tiene el lienzo, y el encabezado que Claude Design dibujó con [`inicio-arriba.md`](inicio-arriba.md). De ese quedan el saludo junto al logo, el ojo al lado de la cifra y los bancos arriba.
- "Por resolver", "Ten cuidado", "Finko te aconseja", "Tu semana" y "Novedades" como bloques: lo que decían pasa a los tres grupos.

**Lo que el lienzo lleva adelantado** son los tres casos de ASP.3, que ya estaban dibujados, y que los grupos de logos muestren primero los más usados: en la app entra con Fijos. El aspecto nuevo de los logos ya está publicado, con Día a día ([310](../DECISIONS/310-dia-a-dia-con-el-estilo-nuevo.md) y [311](../DECISIONS/311-los-logos-parejos-y-con-brillo.md)).

```
Tres cambios que van juntos, en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Son la barra de abajo, que es la misma en todas las ventanas, y dos partes de la ventana 2, Inicio: la de arriba y la del medio. La barra y la parte del medio ya están publicadas: desde hoy se dibuja sobre esa versión, no sobre la anterior, y si algo del lienzo es distinto, manda la app. La de arriba cambia una vez más, como en la imagen "arriba-en-inicio". Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 4, 7, 8, 9 y 12. Te adjunto ocho imágenes: la parte de arriba nueva; la app publicada, en claro y en oscuro; la tarjeta de Inicio con sus casos; los sellos de los apartados; sus botones; los logos en sus grupos, en claro y en oscuro; y el aspecto de los logos. "inicio" y "tarjeta-de-inicio" son fotos de la app: copia su aspecto, menos la parte de arriba, que ahí es la anterior. En todas, conserva los datos del lienzo. Tres archivos traen los dibujos y los colores. Las medidas que siguen son de un teléfono de 393 px.

Tres casos de Inicio que ya dibujaste todavía no están en la app. Se conservan, como dicen los puntos 4 y 5: el pago que no se guardó, "¿Todavía tienes eso?" y el primer renglón de quien empieza.

No agregues teléfonos: hazlo sobre los mismos, en claro, oscuro, tamaños y "Tócalo". Lo demás no cambia.

La ventana 4, Día a día, ya está publicada como la dibujaste, con tres diferencias. Cámbialas también en el lienzo y borra su fila "Hoy":
- "4 gastos" y "25 % del mes" van uno debajo del otro, porque cada dato va en su línea.
- Movimientos lleva su sello, y no el ícono en su tono claro.
- "Guardar" va en el color de Día a día, y no en verde.

Una regla nueva, para todo lo que se escribe en Finko: ninguna frase puede dar a entender que Finko pagó, descontó o movió dinero. Finko solo anota y guía. Cada frase explica de dónde sale el número, "Es lo que te queda al descontar lo que debes pagar", o qué hacer, "No te gastes ese dinero". Nunca "Ya descontamos tus pagos" ni "Ya está descontado". Lo que hizo la persona o su banco sí se dice así: "Pagaste la cuota", "El banco lo descuenta solo".

1. LA BARRA DE ABAJO
- Ya no flota: es parte del teléfono. Va de borde a borde y pegada al fondo. El verde llega hasta el borde, también en la franja de gestos. Mide 82 de alto, más esa franja, o 12 si el teléfono no la tiene.
- Solo sus dos puntas de arriba son curvas, de 28, y la línea fina sigue la curva.
- Es verde noche, más claro a la izquierda: linear-gradient(100deg, #1F4B44, #143C35 38%, #0E2C26). Arriba lleva una línea fina, #5D8A7E, y una sombra suave. Igual en claro y en oscuro.
- Cinco puestos del mismo ancho: Inicio, Gastos, Registrar, Ahorro y Más. El ícono es de 32, de línea gruesa y pareja, con un degradado plateado que baja de #FFFFFF, arriba a la izquierda, a #B9BFBC. El nombre va en blanco pleno, de 13,5 y en 600; el de donde está la persona, en 700.
- Los íconos son estos. Van en línea, nunca rellenos, y sin el punto verde. Úsalos tal cual, en un cuadro de 24 por 24, con trazo de 2,7 y puntas redondas:
  Inicio: <path d="M2.5 12L12 3l9.5 9M5 10.5V21h14V10.5M9.5 21v-6.5h5V21"/>
  Gastos: <path d="M5 2.5h14v19l-3.5-2.3L12 21.5l-3.5-2.3L5 21.5zM9 8h6M9 13h3.5"/>
  Ahorro: <path d="M7.5 2.5h9V7h-9zM7.5 7L5 10v11.5h14V10l-2.5-3M9 14.5h6"/>
  Más: <path d="M4.5 12h.01M12 12h.01M19.5 12h.01" stroke-width="5.2"/>
- Donde está la persona, todo en dorado: el mismo ícono en línea, con un degradado de #FFDC7A a #E0A92A; el nombre en #F3C03C; y una marca del mismo #F3C03C pegada al borde de arriba, de 38 por 5. Debajo de la marca cae una luz que apenas se nota, sin resplandor. Al cambiar de ventana, la marca y su luz se deslizan en 0,35 segundos. Para que la curva no corte la marca, en Inicio y en Más el ícono, el nombre y la marca se corren un poco hacia el centro: 12 en 320 px y 5 en 393. Lo que se abre desde Más marca Más. Ya no toma el color de cada sección.
- Registrar es una moneda dorada: un círculo de 56, radial-gradient(circle at 35% 28%, #FFE08A, #F3C03C 55%, #D79F1C), con un aro claro de 3 por dentro y sin luz alrededor. El + mide 28, con trazo de 2,8, en #16423A. No sobresale de la barra. Solo en Principiante lleva escrito "Registrar", a la altura de los otros nombres, y ahí la moneda mide 48. Lo que se toca es todo el puesto.
- Con la letra al 130 %, los nombres crecen hasta 15 y la barra mide lo mismo.
- El aviso con "Deshacer" queda 12 por encima, menos en Inicio, donde sale arriba (punto 5). La última ficha de una lista termina 16 antes de la barra: nunca la tapa.
- No sale donde hoy no sale, como en las preguntas del comienzo o con el + abierto.
- Si el teléfono pide menos movimiento, la marca cambia de puesto sin deslizarse.

2. LA PARTE DE ARRIBA DE INICIO
Hace juego con la barra. Es la misma en los tres niveles.
- El fondo es el mismo degradado de la barra. Abajo termina con sus dos puntas curvas, de 28, como las de arriba de la barra, con la misma línea fina, #5D8A7E, y una sombra suave: ya no sube la hoja clara sobre él.
- Primer renglón: el logo de Finko, el saludo, la lupa y el círculo con la letra. La lupa va plateada y gruesa, como los íconos de la barra, de 30 y sin círculo detrás. El círculo con la letra es una moneda dorada de 40, como la de Registrar.
- "Puedes gastar", en #F3C03C, de 16 y en 600. Debajo, la cifra: de 47, en 700, con un plateado que baja de #FFFFFF a #C3CBC7. Crece con el teléfono: es el 12 % de su ancho, hasta 52. El ojo va a la derecha, de 30, plateado y sin círculo.
- Debajo de la cifra, la frase que guía, en blanco suave, de 16, con los valores en 700 y blanco pleno: "Es lo que te queda al descontar los $10.400 que debes pagar hasta el 31, sin tocar tu fondo." Lo del fondo sale solo si lo tiene. Es una explicación: va de corrido, lleva punto y ocupa los renglones que necesite.
- Después, una sola figura con casillas juntas, a 12 de los bordes (8 en 320 px) y con 4 entre ellas, todas con blanco al 11 %. Por fuera, puntas de 26; entre ellas, de 5:
  La primera, a lo ancho: a la izquierda, "En total tienes", en blanco, de 17 y en 600, y debajo "Sin descontar tus pagos", de 15. A la derecha, el valor, de 23 y en 700, en blanco. Ya no hay una casilla dorada.
  Debajo, dónde está el dinero: el nombre a la izquierda, de 15; el logo a la derecha, de 26; y el valor debajo, de 21 y en 700.
- Las casillas de abajo siempre suman "En total tienes". Abren Mis cuentas, menos la del fondo.

3. DÓNDE ESTÁ EL DINERO, SEGÚN CADA PERSONA
- Bancos y efectivo: "Bancos", con sus logos, y "Efectivo", con su moneda. Si es un solo banco, lleva su nombre. Hasta tres logos; con más, dos y "+3".
- Dos bancos, sin efectivo, como Daniel: una casilla para cada uno. Bancolombia, $5.300.000, y Davivienda, $1.850.000.
- Un solo lugar: una casilla a lo ancho, con el logo, "Todo está en Bancolombia" y la flecha. No repite el valor. Si es efectivo, "Todo está en efectivo".
- Tres bancos o más, sin efectivo: a lo ancho, con los logos y "Todo está en tus 3 bancos".
- Con fondo, como Laura: a lo ancho y al final de la figura, "De ese dinero, en tu fondo" y su valor. Abre Fondo. Entonces, debajo de "En total tienes" dice "Incluye lo de tu fondo".
- Un fondo que no está a la mano ya no va en su propia caja: suma en el total y sale en esa misma casilla, con un renglón más: "En un CDT hasta el 15 de marzo", "Hay que ir al banco para sacarlo" o "Todavía no se puede usar". Al tocarla se cambia la respuesta. Nunca cuenta en lo que se puede gastar.

4. LO QUE VA EN GRANDE, SEGÚN CADA CASO
En grande va lo que la persona puede gastar o lo que le falta. Si no hay ninguno de los dos, va el total, con "En total tienes" en dorado, y la primera casilla no sale, porque lo repetiría: la figura empieza en dónde está el dinero, con sus puntas de arriba redondas.
- En Principiante, como Marta: "Puedes gastar $435.000". Debajo, "Son $43.500 para cada día." y, en otro renglón, "Recuerda: debes pagar $45.000 hasta el 31. No te gastes ese dinero." Se quitan los cuadritos con los días. Con un fondo, como cuando guarda $50.000: "Son $38.500 para cada día, sin tocar tu fondo."
- No alcanza y tiene un fondo, como Laura: "Te faltan", en dorado, y $852.500 en grande. Debajo, "Para tus pagos hasta el 31." y, en otro renglón, "Tu fondo alcanza para cubrirlo.", en 600 y blanco pleno, seguido de "Puedes usarlo para no atrasarte más y después volver a ahorrarlo." El "más" va solo si ya tiene algo vencido. Después, "Ver opciones": un botón a lo ancho, redondo, de 48, lleno en #F3C03C y con la letra en #16423A. En la primera casilla, "En total tienes", "Incluye lo de tu fondo" y $3.307.500.
  Si el fondo cubre solo una parte: "Tu fondo cubre $600.000 y faltarían $592.500." en vez de "Tu fondo alcanza para cubrirlo.", con el mismo consejo; con los montos ocultos, "Tu fondo cubre una parte." Si todavía no se puede usar, o no tiene fondo, queda solo "Para tus pagos hasta el 31." y el botón. Sin fondo, "En total tienes" va sin renglón debajo. Si cuenta un ingreso que llega antes: "Para tus pagos hasta el 31, contando lo que te llega antes."
- Con el plan guardado siguen "Te faltan", la cifra y "Para tus pagos hasta el 31." En el lugar de lo demás va el plan, con un chulo en #A5EBBD: "Tu plan: usar tu fondo", debajo "Después vuelves a ahorrarlo", y "Cambiar" a la derecha, redondo, de 44 y en blanco transparente. Si no cabe, "Cambiar" baja a su propio renglón.
- Con un fondo y sin pagos pendientes: "Puedes gastar" y "Es lo que te queda sin tocar tu fondo."
- Ya marcó todos sus pagos del mes, sin fondo: "Puedes gastar", con el total, y "Ya marcaste todos tus pagos de este mes." La primera casilla no sale.
- Alcanza justo: el total en grande y "Lo necesitas todo para tus pagos hasta el 31." Si alcanza por un ingreso que llega antes: "Lo necesitas todo para tus pagos hasta el 31." y, en otro renglón, "Te alcanza cuando llegue tu ingreso del 30." Con un fondo empieza así: "Sin tu fondo, lo necesitas todo". Nunca se lee "Puedes gastar $0".
- Todo lo que tiene es de su fondo, como Laura cuando ya pagó: "En total tienes $1.547.500" y "Todo es de tu fondo: déjalo para una emergencia." La casilla del fondo no sale, porque lo repetiría.
- No tiene pagos anotados, como Camilo recién llegado: "En total tienes $200.000" y "Anota tus pagos y te decimos cuánto de esto puedes gastar.", con su flecha: abre el + en Fijos. Debajo, "Todo está en Nequi". Con $0 es igual. Finko todavía no sabe cuánto puede gastar, y no lo inventa.
- A sus pagos les falta la fecha, como Daniel: "En total tienes $7.150.000" y "Pon la fecha de tus cuotas y te decimos cuánto de esto puedes gastar.", con su flecha.
- Montos ocultos, como Elena: se tapan la cifra grande, los valores de la frase y los de todas las casillas. "Son $43.500 para cada día." no sale. Nada más se mueve de su sitio y los logos sí se ven.
- Camilo, cuando vuelve: se quita "El 10 de diciembre tenías", porque Finko no guarda qué día miró su saldo. Arriba va igual que cuando llegó, "En total tienes $200.000", y quien pregunta "¿Todavía tienes eso?" es la tarjeta de Pendientes. Al quedar al día, "En total tienes $120.000".
- Al límite, con María: la cifra grande se achica y nunca toca el ojo. "En total tienes" y su valor van en dos renglones, y cada casilla ocupa el suyo.

5. LA PARTE DEL MEDIO DE INICIO, POR GRUPOS
En el lienzo todavía salen todos los avisos y los consejos de una, y eso abruma. Ahora van en tres grupos y se ve una sola cosa a la vez. "Por resolver", "Ten cuidado", "Finko te aconseja", "Tu semana" y "Novedades" dejan de ser bloques con título: lo que decían pasa a su grupo.

Los tres grupos:
- Urgente: un pago que ya se venció. En rojo, con el triángulo de alerta.
- Pendientes: lo que tiene fecha o le falta un dato. Un pago de esta semana, el CDT que se vence, una reserva atrasada, cuánto puede subir el arriendo, un recordatorio, "Falta la fecha de tu CDT", un gasto sin nombre, "¿Todavía tienes eso?". En ámbar, con el reloj.
- Consejos: lo demás, que ayuda a decidir. En este orden: un límite que se pasó, un interés muy alto, lo que se repite, "¿Necesidad o deseo?", gastar más de lo que recibe, los avances, un límite que está cerca, el fondo que se usó, el consejo del día, las novedades (ahí va guardar una copia) y Tu semana. En verde, con el bombillo.
- Si un aviso y el consejo hablan de lo mismo, como los avances de Elena, sale solo el consejo.

Las casillas:
- Van debajo de la parte de arriba, lado a lado, como una sola figura: 4 entre ellas, puntas de 26 por fuera y de 5 por dentro, y 72 de alto. Las tres miden igual, y "Pendientes" toma un poco más si no cabe. Una sola va a lo ancho, en un renglón de 56, con las cuatro redondas: ícono, nombre de 17 y, a la derecha, cuántas hay.
- Adentro, el ícono de 25 a la izquierda, suelto y sin sello; cuántas cosas hay a la derecha, de 20 y en 700; y el nombre debajo, de 15, en 600 y en un solo renglón, también en 320 px. Con la letra al 130 % crece hasta donde quepa. El espacio a los lados es de 12, o menos si no cabe.
- El ícono va como los de la barra: línea de 2,7, puntas redondas y el mismo plateado, de #FFFFFF a #B9BFBC. En un cuadro de 24 por 24:
  Urgente: <path d="M12 3l10 18H2zM12 10v4.5M12 17.7h.01"/>
  Pendientes: <path d="M12 3a9 9 0 1 0 .01 0M12 7.5V12l3 2"/>
  Consejos: <path d="M9 17.5h6M10 21.5h4M7 13a6 6 0 1 1 10 0c-1 1-2 2-2 4H9c0-2-1-3-2-4z"/>
- La que está abierta lleva su color fuerte, en degradado de 135 grados: Urgente, de #C8352B a #7A120D; Pendientes, de #A56704 a #6A4000; Consejos, de #1F7A5C a #0C4331. En el centro de su borde de arriba, la misma marca dorada de la barra: #F3C03C, de 38 por 5. Quiere decir lo mismo: estás aquí. Al cambiar de grupo pasa a la otra casilla.
- En las cerradas se apaga solo el fondo: Urgente, de #7D3A35 a #4D1C19; Pendientes, de #7A5A22 a #4A3410; Consejos, de #2C5A49 a #173A2E. No llevan marca.
- El nombre y el número van siempre en blanco, y el ícono siempre plateado, también en las cerradas. Los colores son los mismos en claro y en oscuro.
- Un grupo vacío no aparece. Al entrar se abre el más importante de los que hay.
- Mientras la persona no haya tocado ninguno, un renglón debajo de las casillas dice qué es el que está abierto: "Lo que ya venció.", "Lo que toca pronto y los datos que faltan." o "Ideas para tu dinero y lo que ha cambiado.". Después no vuelve a salir.

La tarjeta, una sola y blanca. De arriba abajo:
- La franja, que dice cuándo y se nota antes que todo lo demás. Es otra casilla de la misma figura: a lo ancho, de 40 de alto, 4 por encima de la tarjeta, con puntas de 26 arriba y de 5 abajo; las de arriba de la tarjeta pasan a ser de 5. Lleva el mismo degradado de la casilla abierta, el mismo ícono plateado, de 21, y el texto en blanco, de 15 y en 700.
  Roja, en lo vencido: "Venció ayer", "Venció hace 2 días", "Venció hace 2 meses". Ámbar, en todo lo demás que tiene fecha: "Vence hoy", "Vence mañana", "Vence en 5 días", "Acordó pagarte hoy", "Se cobra en 3 días", "Es para hoy", "Te llega hoy", "Cierra hoy" y los recordatorios. Una inversión que ya venció también va en ámbar. Se dice en días, no "el miércoles", y desde 60 días, en meses. Un dato que falta, un límite y un consejo no llevan franja, y la tarjeta queda con sus cuatro puntas redondas.
- El cuadrito, de 46, con las cuatro puntas al 32 %. Dice de qué se trata, en este orden: el logo del banco o de la empresa, sobre su color, si lo tiene (Davivienda en su cuota, Netflix); si no, el ícono de su categoría, plateado sobre el color del apartado (el wifi en Internet, la casa en el arriendo); y si tampoco, el sello del apartado. El logo ya no va en la esquina.
- A su derecha, el apartado, pequeño y en gris, de 13,5. Es siempre el de verdad (Límites, Día a día), nunca "Consejo": eso ya lo dice la casilla abierta. Debajo, el nombre, de 17 y en 700: "Cuota de Davivienda". Uno muy largo se ve completo, en varios renglones.
- El valor es el protagonista: de 32 y en 800, solo en su renglón. Si no cabe, se achica lo justo: con doce cifras y en 320 px queda en 29. Debajo, solo si hace falta, un renglón que lo explica, de 16: "Te quedan $414.000 para 7 días". En un límite: "Restaurantes pasó su límite por", $36.000 y "Llevas $186.000 de $150.000". Lo que no tiene valor, como un dato que falta, deja el nombre de protagonista, de 19.
- Los dos botones.

Los botones:
- Son dos casillas juntas, a lo ancho: 48 de alto, 4 entre ellas, puntas de 26 por fuera y de 5 por dentro, y la letra de 15 en 600. El principal es más ancho, 1,45 a 1. Si no caben lado a lado, van uno debajo del otro, el principal arriba, y las puntas redondas pasan a ser las de arriba y las de abajo. Con tres, dos juntos y el tercero debajo, a lo ancho.
- Dos respuestas que valen igual, "Necesidad" y "Deseo", miden lo mismo y van las dos llenas, con una canasta y un corazón. "Ahora no" va debajo.
- El principal lleva el degradado de su apartado, el mismo del sello, una luz fina en el borde de arriba, la letra blanca y siempre su ícono plateado, de 21: un chulo si es algo que ya se hizo, una i en "Ver por qué", un + si agrega y una flecha si lleva a otra parte. Si hay otro principal, "Ver por qué" va solo, en letra del color del apartado, encima de los botones.
- "Ahora no" lleva un tono suave del mismo color, con borde y la letra en ese color. En claro, el fondo es claro y la letra, oscura; en oscuro, al revés. Todos los tonos y los íconos están en el archivo.
- Lo que no es de ningún apartado lleva sus botones en verde noche. El rojo queda solo para lo vencido y para borrar: por eso el vino de Deudas va siempre con su ícono. "Ver opciones", arriba, es el único dorado.
- El principal dice lo mismo de hoy: "Ya lo pagué", "Revisar", "Agregar", "Ver mi plan", "Verla".

Lo que sigue:
- Debajo de la tarjeta, si hay más: "Después sigue 1 más" o "Después siguen 2 más", con su flecha, en un renglón redondo de 48 y verde muy suave. Al tocarlo se abre la misma hoja de hoy, con el nombre del grupo, su renglón y todo lo suyo. En la de Pendientes, Calendario queda de último, con cuántos pagos faltan y cuánto suman.
- Al resolver algo, sigue lo siguiente. Al terminar un grupo se abre el que sigue. Sin nada urgente ni pendiente: "Estás al día", con su chulo, arriba; después, los consejos que haya; y al final, Calendario en su propia tarjeta.
- "Ahora no", en Urgente y Pendientes, lo guarda por hoy: se abre lo siguiente, pero la casilla lo sigue contando y al tocarla vuelve a salir. Un dato que falta y una inversión que ya venció no vuelven en todo el mes. En Consejos no vuelve en una semana, y el botón dice "Cerrar" si solo informa.
- Al dejar algo sale "Queda para después", con "Sigue en Pendientes" y "Deshacer". En un consejo, "Listo, no vuelve en una semana". Si dejó todo: "Por hoy es todo" y "Lo que dejaste sigue arriba, para cuando quieras", con Calendario debajo.
- En Inicio, el aviso con "Deshacer" sale arriba de la pantalla: abajo tapaba los botones de lo que sigue. Vale para "Queda para después" y para "Pagaste la cuota de Davivienda", y si llega uno nuevo, el anterior se quita. "No se guardó el pago" sale encima de las casillas.
- En Avanzado se ven hasta cinco cosas del grupo abierto. La primera, en su tarjeta, con su franja y sus dos botones. Las demás, en renglones, en otra tarjeta debajo: el mismo cuadrito de 46, el apartado, el nombre y, debajo, cuándo vence ("vence el lunes 28"), en rojo si ya venció. Después, el valor, de 24, y un solo botón redondo, de 44, en el tono suave con borde: así no se juntan cinco colores fuertes. En Pendientes, Calendario cierra esa tarjeta. En la hoja de "Después siguen 2 más", solo la primera lleva el botón lleno.

Cada persona, con sus mismos datos:
- Laura. Urgente, 1: la cuota de Davivienda. Pendientes, 3: el arriendo, el CDT y la reserva para la matrícula. Consejos, 3: Restaurantes pasó su límite, el ahorro en intereses y Tu semana. Abre Urgente.
- Marta: su tarjeta del celular ya no dice "Ya está descontado de lo que puedes gastar". Queda "Deja este dinero listo para ese día", sin punto.
- Laura, al pagar Davivienda: Urgente se va y abre Pendientes, con el arriendo. Al pagarlo, quedan 2, y "Usaste $852.500 de tu fondo" entra a Consejos.
- Laura, en el teléfono del error: Urgente, 1, la cuota de su tía, con "Intentar otra vez". Pendientes, 3: el gas, el CDT y la reserva.
- Marta. Pendientes, 1: el celular. Consejos, 2: guardar $50.000 y Tu semana.
- Daniel, en Avanzado. Pendientes, 2: las fechas de sus cuotas y la de su CDT. Una sola casilla y la lista de los dos.
- Elena, con los montos ocultos. Pendientes, 3: el celular, el CDT y la reserva. Consejos, 5: gastó más de lo que recibe, los avances, Ropa cerca de su límite, "Completaste tu meta" y Tu semana. Los montos se tapan; cuántas cosas hay, no.
- Camilo, recién llegado: no hay grupos, sigue lo que sale hoy. Cuando vuelve: Pendientes, 1, "¿Todavía tienes eso?". "Todavía no podemos aconsejarte" ya no sale.
- María, al límite: lo vencido en Urgente y lo demás en su grupo. El nombre de 60 letras se ve completo en la tarjeta, y el botón queda debajo.
- En los teléfonos de "Finko te aconseja" y "Tu semana", el grupo abierto es Consejos, con esa tarjeta. El "Puedes gastar por día" es de Día a día, y "Tu semana", de Análisis. Ese conjunto de teléfonos pasa a llamarse "Consejos".

6. LOS ÍCONOS, Y EL SELLO DE CADA APARTADO
Para saber de una mirada a qué pertenece cada cosa. Los íconos de la barra me gustaron tanto que ahora toda la app los lleva así: trazo grueso y parejo, puntas redondas, en línea, sin relleno y sin el punto verde. Hay dos formas de usarlos.

El sello, solo para los apartados:
- Un cuadrito con el degradado del apartado y, encima, su ícono plateado. Las cuatro puntas iguales, de 32 % de su tamaño, con una luz fina en el borde de arriba y una sombra suave. El ícono ocupa el 58 %.
- Es el mismo en claro y en oscuro, y en todas partes: igual dibujo, igual color, igual nombre.
- Son catorce: Día a día, Fijos, Deudas, Límites, Fondo, Reservas, Metas, Inversión, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes. No hay uno para los consejos: cada uno lleva el de su apartado. "Guardar una copia" lleva el de Ajustes.
- Los dibujos y los colores están en "sellos-de-apartados.txt": úsalos tal cual.
- Nombra al apartado: en Más y en su encabezado. En la tarjeta de Inicio sale solo si la cosa no tiene logo ni categoría.
- De qué apartado es cada cosa, para su nombre, su color y sus botones: la cuota de Davivienda y el ahorro en intereses, Deudas; el arriendo y el celular, Fijos; el CDT, Inversión; la matrícula, Reservas; Restaurantes y Ropa, Límites; el viaje de Elena, Metas; guardar $50.000, Fondo.

El ícono solo, para lo demás. El de un botón lleno y el del cuadrito de la tarjeta van plateados, como en el punto 5:
- Las categorías de gastos llevan el mismo trazo grueso, sin cuadrito, con un brillo suave de su propio color. En oscuro, de su tono claro, para que se lea.
- En una lista, donde el ícono de una categoría va al lado de logos, conserva su cuadro suave y su forma, para que ningún renglón quede disparejo.
- Un dibujo con mucho detalle, como la hormiga o la palmera, se simplifica.

Los logos de empresas y bancos, en todo el lienzo, como en las imágenes "logos-de-empresas", "logos-de-empresas-oscuro" y "logos-aspecto-moderno":
- Unos casi tocaban las esquinas de su cuadro y otros quedaban pequeños o corridos. Ahora todos ocupan un espacio parecido y van centrados a la vista: los que pesan más de un lado, como la nota de Apple Music, ya vienen corridos.
- Los archivos de los logos ya los traen así. Pon cada uno del tamaño completo de su cuadro, sin agrandarlo ni redibujarlo. Reemplazan los de Fijos, que salieron al 100 % aunque el archivo pedía 70 %. McAfee, DirecTV y Duolingo cambian de dibujo.
- Todos comparten un aspecto: dos luces arriba, más color a la derecha y sombra abajo, en los tonos de cada marca. La receta y los tonos están en "logos-de-empresas.txt" y "logos-de-bancos.txt". El dibujo blanco va en el plateado de los íconos, sin sombra. Se ven igual en claro y en oscuro.
- "logos-aspecto-moderno" trae también la versión sencilla, para celulares limitados. En el lienzo va solo la completa, que es la original.
- El nombre va en una sola línea. Cada puesto mide 88, y el renglón se abre parejo si un nombre lo necesita: el de YouTube Music y Amazon Music, que van juntos abajo, mide 112 por puesto; arriba quedan Spotify, Apple Music y Deezer. Si el renglón no cabe, los puestos se cierran hasta dejar 6 entre un nombre y otro. Un nombre nunca se corta.
- Cada servicio va en el grupo de lo que presta. "Internet y TV del hogar": Claro, Movistar, Tigo, ETB, DirecTV y Starlink. "Celular": Claro, Movistar, Tigo, ETB, Móvil Éxito, Virgin Mobile y Kalley Móvil; reemplaza Operadores y Operadores virtuales. "Series, películas y fútbol", los diez de siempre, en otro orden. "Domicilios y viajes", Rappi y Uber. Los demás grupos quedan igual.
- Los grupos se sentían muy llenos: ahora van primero los más usados. Uno de ocho o más muestra cinco y una casilla con cuántos faltan: "5 más" en Series, películas y fútbol, y "8 más" en Bancos y billeteras. La casilla mide lo mismo que un logo y va en tono neutro, con borde, sin brillo y con la flecha hacia abajo: #EAF0EA, borde #D5DFD6 y flecha #16423A; en oscuro, #26312E, #3A4743 y #CFE3DA. No dice "Más", porque así se llama la ventana de la barra. Hasta siete, el grupo va completo.
- Al tocar la casilla se abre ahí mismo, de a tres por renglón, sin mover los cinco primeros. "Menos", al final, los recoge.
- En "¿Cuál suscripción es?" quedan abiertos Series, películas y fútbol, y Música. Los demás son desplegables de 52 de alto: el nombre, debajo lo que traen, como "Duolingo y Platzi", y la flecha. Cada uno se abre y se cierra solo. "No está aquí" va al final, en su propia ficha, con un lápiz.
- En los teléfonos los grupos van como al entrar, y abrirlos se ve en el "Tócalo". Si se corrige algo guardado y su logo es de los que no se ven, ocupa el quinto puesto. En una deuda, los bancos que la persona ya tiene van primero.
- Las tarjetas de los grupos forman una sola figura, como las demás casillas de Finko: 24 por fuera, 6 por dentro y 4 entre ellas. Todas van a lo ancho: Nube y Programas ya no comparten renglón, ni Aprender y Domicilios.
- Las listas con logos son fichas juntas, no renglones con una línea: 22 por fuera, 5 por dentro y 4 entre ellas. El cuadro de cada logo sigue la tabla de las listas, que ya tienes.
- En la cuadrícula, tres bancos van con su nombre corto: Bogotá, Occidente y Popular. Scotiabank Colpatria sale de las opciones en todo el lienzo, porque dejó de operar en Colombia.
- "¿En qué otro lugar?", en Primera impresión, queda completa y en este orden: Nu, BBVA, Banco de Bogotá, Banco Popular, AV Villas, Banco de Occidente, Lulo Bank, PayPal, Mercado Pago y "Otro: escribe el nombre". Las dos nuevas son PayPal, #0A3FB0 a #002991, y Mercado Pago, #007AA5 a #005B7D, con el logo suelto y el nombre en blanco. Se anotan en pesos, como las demás.
- Un logo solo, como el de la tarjeta de Inicio, va en un cuadro con las cuatro puntas iguales.
- Cambian en Inicio, Registrar, Día a día y Fijos, en sus "Tócalo" y en "Piezas". Los bancos con "8 más" salen donde se escoge la entidad de una deuda o de una cuenta nueva. Las casillas de "¿Dónde tienes tu dinero?" y de "¿En qué otro lugar?" conservan su aspecto: ahí el logo va suelto, sobre el color de su casilla.
- En las fotos de la app todavía se ven los de antes: usa los nuevos.

El dorado dice dónde estás, en la barra y en los grupos de Inicio, y marca Registrar, el nombre de la cifra grande y "Ver opciones".

De los íconos, los sellos y los botones, por ahora cambia solo Inicio, y en "Piezas" van los catorce sellos y sus botones. Más, los encabezados, los demás íconos y los botones de las otras ventanas cambian cuando le llegue el turno a cada una, con el color de su apartado. También la franja: la misma irá en Fijos, Deudas y Calendario: anótalo en "Cambios por aplicar".

7. DÓNDE CAMBIA
- La barra: en todos los teléfonos que hoy la llevan, de 1 Primera impresión a 5 Fijos, y en sus "Tócalo".
- La parte de arriba: en toda la ventana 2; en "Llegar a Inicio", de 1 Primera impresión; en "Ya guardado, con Deshacer y Anotar otro", de 3 Registrar; y en todo "Tócalo" que pase por Inicio. El verde de Primera impresión pasa a ser este mismo.
- La parte del medio: en los mismos teléfonos. En los "Tócalo" de Inicio se puede cambiar de grupo, resolver, dejar para después y abrir "Ver todos".
- La 1, la 2 y la 4 ya están en la app: borra su fila "Hoy", si todavía la tienen. La de las demás ventanas no se toca. Deudas y las que siguen toman la barra cuando les llegue su turno: no las cambies ahora.
- Sistema Finko, en "Piezas": "La barra de abajo" y "La parte de arriba de Inicio" se cambian por las nuevas, con sus casos. "Lo que falta" y "El plan guardado" pasan a ser casos de la segunda. "Los avisos viven en Inicio" y las piezas de Por resolver se cambian por los tres grupos, la tarjeta, los sellos y los botones. En "Letra, forma y espacio", corrige "Barra de abajo", "El +" y "La barra de abajo flota".

8. CÓMO REVISAR
En 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte y ninguna cifra se corta. Los nombres de la barra, de los grupos y de los logos caben en un renglón y ninguno toca al de al lado. "Pendientes" es el que más se aprieta: míralo en 320 px y con la letra al 130 %. Lo que cuenta cada casilla es igual a lo que se cuenta en su lista. Las sumas:
- Laura: $3.212.500 y $95.000 suman $3.307.500. Sus pagos son $1.760.000 y su fondo, $2.400.000: le faltan $852.500.
- Laura, al pagar Davivienda: $2.802.500 y $95.000 suman $2.897.500, y le siguen faltando $852.500. Al pagar el arriendo: $1.452.500 y $95.000 suman $1.547.500, todo de su fondo: sale "Todo es de tu fondo: déjalo para una emergencia."
- Laura, en el teléfono del error: $3.307.500, menos $2.400.000 del fondo y $10.400 de pagos, da $897.100: "Puedes gastar $897.100", "Es lo que te queda al descontar los $10.400 que debes pagar hasta el 31, sin tocar tu fondo." y, en la primera casilla, $3.307.500, "Incluye lo de tu fondo".
- Marta: $420.000 y $60.000 suman $480.000. Menos $45.000 del celular, $435.000: $43.500 por día. Cuando guarda $50.000 en su fondo, $385.000: $38.500 por día, sin tocar su fondo.
- Daniel: $5.300.000 y $1.850.000 suman $7.150.000, que es la cifra grande.
- María: $999.000.000.000 y $999.999.999 suman $999.999.999.999. Menos $888.888.888.888 del fondo y $14.450.000 de pagos, $111.096.661.111.

9. AL TERMINAR
- Borra lo que reemplazaste. Las ventanas aprobadas siguen aprobadas.
- En "Contexto":
  Punto 4, el orden: "cuánto puede gastar y de dónde sale ese número, cuánto tiene en total y dónde está", y si no alcanza, "cuánto le falta" en el lugar de "Puedes gastar". Después, tres grupos: Urgente, Pendientes y Consejos, con una sola cosa a la vez. Sale lo de "Por resolver muestra hasta tres".
  Punto 5: "Los avisos viven en Inicio, cada uno con el nombre y el color de su apartado. Una franja dice cuándo: roja si ya venció, ámbar si vence pronto. El valor es el protagonista, y el cuadrito lleva el logo del banco o de la empresa; si no hay, el ícono de su categoría; si tampoco, el sello".
  Punto 7: el consejo sale en el grupo Consejos.
  Punto 8: la cifra grande de Inicio es "Puedes gastar" en los tres niveles, y "En total tienes" va en la primera casilla. "Puedes gastar" es ese total, menos el fondo y los pagos hasta fin de mes. Si Finko no conoce los pagos, va el total y pide anotarlos. En Inicio ya no se dice "disponible". Suma la regla nueva: "Ninguna frase da a entender que Finko pagó, descontó o movió dinero: explica de dónde sale el número o qué hacer".
  Punto 9, en vez de "La barra de abajo flota y el + es redondo y amarillo": "La barra de abajo es parte del teléfono: verde noche, de borde a borde, pegada al fondo y con las puntas de arriba curvas. La ventana donde estás va en dorado, con una luz apenas visible; las demás, con íconos plateados de línea gruesa y nombres en blanco. Registrar es una moneda dorada, y solo en Principiante lleva su nombre. La parte de arriba de Inicio hace juego: el mismo verde, las puntas de abajo curvas, la lupa y el ojo plateados y, en dorado, el nombre de la cifra grande". Corrige también lo que dice del verde de Inicio y Primera impresión, que ya no lleva la luz en la esquina.
  Punto 9, al lado de "Cada parte tiene su color": "Los íconos van en línea gruesa, sin relleno. Cada apartado tiene su sello: el ícono plateado sobre su color, igual en Más y en su encabezado. Las categorías llevan el ícono solo, con brillo en su color. El botón lleno va en el degradado de su apartado, siempre con su ícono plateado, y el secundario, junto a él, en un tono suave del mismo color, con borde; lo que no es de ningún apartado, en verde noche; el rojo, solo para lo vencido y para borrar. En Inicio, cada grupo es una casilla en degradado de su color, con el ícono plateado y el texto en blanco; la abierta lleva la marca dorada de la barra, y en las otras se apaga solo el fondo".
  Punto 9, donde habla de los logos: "Todos los logos de empresas y bancos comparten un aspecto: ocupan un espacio parecido, van centrados a la vista, con dos luces arriba, más color a la derecha y sombra abajo en los tonos de la marca, y el dibujo blanco en plateado. El diseño completo es el original; en un celular limitado se ve una versión sencilla, con los mismos tonos. En grupo, sus puntas siguen la tabla y el nombre va en una sola línea: el renglón se abre si hace falta; uno solo va en cuadro. Las tarjetas de los grupos forman una sola figura, y las listas son fichas juntas. Cada servicio va en el grupo de lo que presta. Un grupo de ocho o más muestra los cinco más usados y cuántos faltan, y se abre ahí mismo; con más de tres grupos en una página, los dos primeros van abiertos y los demás son desplegables". Sale lo del borde de las marcas de fondo blanco o negro.
  Punto 12: en Inicio, el conjunto "Finko te aconseja" pasa a llamarse "Consejos".
- Dime en una lista corta y numerada qué cambiaste y si algo no cuadró. Detente ahí.
```

# Mensaje a Claude Design: la barra de abajo y el Inicio nuevo

> Revisado: 2026-12-25. **Estado: no pegar todavía.** El usuario aprobó los tres bocetos (2026-12-25): la barra, la parte de arriba de Inicio e Inicio por grupos. Se le pasa cuando los tres estén publicados, antes de pedir otra ventana: así dibuja sobre la app de hoy.
> **Se pega con** la imagen `barra-e-inicio`, que se saca de la app publicada, en claro y en oscuro, las imágenes [`tarjeta-de-inicio.jpg`](estilo/tarjeta-de-inicio.jpg), [`sellos-de-apartados.jpg`](estilo/sellos-de-apartados.jpg), [`botones-de-apartados.jpg`](estilo/botones-de-apartados.jpg), [`logos-de-empresas.jpg`](estilo/logos-de-empresas.jpg) y [`logos-aspecto-moderno.jpg`](estilo/logos-aspecto-moderno.jpg), y los archivos [`sellos-de-apartados.txt`](estilo/sellos-de-apartados.txt), [`logos-de-empresas.txt`](estilo/logos-de-empresas.txt) y [`logos-de-bancos.txt`](estilo/logos-de-bancos.txt).
> **Lo que pidió el usuario, la barra:** que parezca parte del teléfono y no un cuadro encerrado, que los nombres se lean bien, otro botón del centro y que se note de una dónde está: esa ventana en dorado, con una luz apenas visible, y las demás en plateado, con íconos gruesos.
> **Lo que pidió el usuario, arriba:** el mismo aspecto de la barra, que el dinero con pagos pendientes no se llame "disponible", que un solo banco no se vea como una ficha perdida y que se conserven las casillas juntas.
> **Lo que pidió el usuario, en el medio:** que los avisos y los consejos no salgan todos de una, porque abruma, y que se distinga fácil a qué apartado pertenece cada cosa. Escogió "Las dos juntas": grupos con su color, y adentro una sola cosa a la vez. Después pidió que las casillas de los grupos hicieran juego con la barra y los sellos, y escogió la A de tres: su color en degradado, el ícono plateado suelto y la marca dorada en la abierta. También los botones de la tarjeta: del color de su apartado, y "Ahora no" en un tono suave del mismo color, porque en claro casi no se veía ([así quedan todos](estilo/botones-de-apartados.jpg)). Y la tarjeta ([así queda](estilo/tarjeta-de-inicio.jpg)): se veía muy tranquila para algo vencido y el valor era lo más pequeño. Escogió la franja arriba, el valor en grande y, en el cuadrito, el logo del banco o de la empresa. **Propuesta de Claude:** sin fecha no hay franja, y sin valor el protagonista es el nombre.
> **Los íconos** (2026-12-25): le gustaron los de la barra y los quiso en toda la app. Escogió el sello para los apartados y el ícono solo, con brillo, para lo demás. **Propuesta de Claude, por confirmar:** los ocho sellos que el boceto no traía; que Fijos conserve sus flechas en círculo, porque el calendario del boceto es el de Calendario; que el sello reemplace la pastilla, porque sobre su mismo color se pierde; y que en una lista con logos la categoría conserve su cuadro.
> **Lo que reemplaza:** la barra blanca que flotaba, que es la que todavía tiene el lienzo; la del [ADR 305](../DECISIONS/305-la-barra-de-abajo-verde-noche.md); y el encabezado que Claude Design ya dibujó con [`inicio-arriba.md`](inicio-arriba.md) ([ADR 304](../DECISIONS/304-la-portada-de-inicio-verde-noche.md)). De ese quedan el saludo junto al logo, el ojo al lado de la cifra y los bancos arriba. En el medio, "Por resolver" ([284](../DECISIONS/284-los-avisos-viven-en-inicio.md)), "Ten cuidado" ([287](../DECISIONS/287-inicio-es-un-cartel.md)), "Finko te aconseja" ([286](../DECISIONS/286-finko-te-aconseja-en-inicio.md)) y Novedades dejan de ser bloques: lo que decían pasa a los tres grupos.
> **Los logos** (2026-12-25): al ver el dibujo de Fijos, el usuario notó que unos casi tocaban las esquinas y otros quedaban pequeños o corridos. Los quiere parejos, centrados, con el aspecto moderno de una imagen de McAfee en todos y con las mismas puntas. También aprobó los grupos según lo que presta cada servicio, y Mercado Pago y PayPal con los bancos. **Propuesta de Claude:** los colores de esas dos casillas en Primera impresión y que se anoten en pesos. En la app entran con Fijos; acá van de una, para que el lienzo no se dibuje con los de antes.
> **La barra ya está publicada** ([ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md)) y el punto 1 lleva sus medidas finales. Lo demás sale de los bocetos aprobados: si al publicarlo queda distinto, se corrige acá antes de pasarle el texto.
> **Propuesta de Claude, por confirmar en la copia de prueba,** porque el boceto no lo muestra: la ficha del fondo, "Te faltan" y el plan en el lugar de la casilla, "Te alcanza", lo de cada día en Principiante, los montos ocultos y el recién llegado. También, que Primera impresión tome este verde.
> **Propuesta de Claude para los grupos,** porque el boceto solo muestra a Daniel: en cuál va cada cosa, el orden de los consejos, un solo aviso cuando el consejo habla de lo mismo, dónde quedan "Ver todos" y Calendario, y que "Todavía no podemos aconsejarte" no salga. El sello toma los colores de la portada de cada apartado (`--fk-portada-*`, los del tema claro). Movimientos, Calendario, Análisis y Ajustes no tienen portada propia: sus colores salen de `--fk-parte-*-fuerte`.
> **"Pendientes" es la palabra que más se aprieta.** Medida con Onest a 15, en 320 px ocupa 80 de los 99 de su casilla. Por eso el relleno baja cuando no cabe.
> **El Inicio nuevo está programado, sin publicar** (2026-12-25): el texto lleva lo que quedó allá. **Las casillas de los grupos** cambiaron ese mismo día por las de la A. **Frente a los bocetos cambian** el ámbar abierto, que empieza en #A56704 y no en #B87606, porque la letra blanca no se leía bien (3,7 a 1; ahora, 4,6); las casillas cerradas, que apagan solo el fondo y no la letra ni el ícono; el nombre de las casillas, de 15 y no de 13; el logo en la esquina de la tarjeta; y en Avanzado, hasta cinco renglones. Falta que el usuario lo vea en la copia de prueba.
> **La luz de la moneda y de la ventana actual** es la excepción a "sin brillos" ([DISENO](../DISENO.md), sección 5): apenas se nota, sin resplandor, porque una más fuerte le molestó a la vista.

```
Tres cambios que van juntos, en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Son la barra de abajo, que es la misma en todas las ventanas, y dos partes de la ventana 2, Inicio: la de arriba y la del medio. Ya están en la app: desde hoy se dibuja sobre esta versión, no sobre la anterior. Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 4, 7, 8, 9 y 12. Te adjunto seis imágenes, en claro y en oscuro: cómo se ven en la app, la tarjeta de Inicio con sus casos, los sellos de los apartados, sus botones, los logos en sus grupos y el aspecto de los logos. Tres archivos traen los dibujos y los colores.

No agregues teléfonos: hazlo sobre los mismos, en claro, oscuro, tamaños y "Tócalo". Lo demás no cambia.

1. LA BARRA DE ABAJO
- Ya no flota: es parte del teléfono. Va de borde a borde y pegada al fondo. El verde llega hasta el borde, también en la franja de gestos. Mide 82 de alto, más esa franja, o 12 si el teléfono no la tiene.
- Solo sus dos puntas de arriba son curvas, de 28, y la línea fina sigue la curva.
- Es verde noche, más claro a la izquierda: linear-gradient(100deg, #1F4B44, #143C35 38%, #0E2C26). Arriba lleva una línea fina, #5D8A7E, y una sombra suave. Igual en claro y en oscuro.
- Cinco puestos del mismo ancho: Inicio, Gastos, Registrar, Ahorro y Más. El ícono es de 32, de línea gruesa y pareja, con un degradado plateado que baja de #FFFFFF, arriba a la izquierda, a #B9BFBC. El nombre va en blanco pleno, de 13,5 y en 700.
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
- Primer renglón: el logo de Finko, el saludo, la lupa y el círculo con la letra. La lupa va plateada y gruesa, como los íconos de la barra, sin círculo detrás. El círculo con la letra es una moneda dorada de 36, como la de Registrar.
- "Tienes en total", en #F3C03C, de 14 y en 600. Debajo, la cifra: de 41, en 800, con un plateado que baja de #FFFFFF a #C3CBC7. El ojo va a la derecha, plateado y sin círculo.
- Debajo, una sola figura con casillas juntas, a 8 de los bordes y con 4 entre ellas. Por fuera, puntas de 26; entre ellas, de 5:
  Arriba, a lo ancho, la casilla dorada, #F3C03C al 15 %. A la izquierda, "Puedes gastar", en blanco, y debajo "Después de tus pagos", de 13. A la derecha, el valor, de 20, en 800 y en #F3C03C.
  Abajo, dónde está el dinero, con blanco al 11 %: el nombre a la izquierda, el logo de 28 a la derecha y el valor debajo, de 19 y en 800.
- Las casillas de abajo siempre suman la cifra grande y abren Mis cuentas.

3. DÓNDE ESTÁ EL DINERO, SEGÚN CADA PERSONA
- Bancos y efectivo: "Bancos", con sus logos, y "Efectivo", con su moneda. Si es un solo banco, lleva su nombre. Hasta tres logos; con más, dos y "+3".
- Dos bancos, sin efectivo, como Daniel: una casilla para cada uno. Bancolombia, $5.300.000, y Davivienda, $1.850.000.
- Un solo lugar: una casilla a lo ancho, con el logo, "Todo está en Bancolombia" y la flecha. No repite el valor. Si es efectivo, "Todo está en efectivo".
- Tres bancos o más, sin efectivo: a lo ancho, con los logos y "Todo está en tus 3 bancos".
- Con fondo, como Laura: a lo ancho y al final de la figura, "De ese dinero, en tu fondo" y su valor. Abre Fondo. La casilla dorada dice entonces "Después de tus pagos, sin tu fondo". Un fondo que no está a la mano sigue en su propia caja, como hoy.

4. LA CASILLA DORADA, SEGÚN CADA CASO
- En Principiante, como Marta: en vez de "Después de tus pagos" dice "Son $43.500 para cada día, hasta el 31". Salen los cuadritos con los días.
- No alcanza, como Laura: en su mismo lugar, "Te faltan" con $852.500, "Para tus pagos hasta el 31, sin tocar tu fondo" y "Ver opciones". Va en ámbar y con su ícono de alerta, para que no se confunda con el dorado.
- El plan guardado ocupa ese mismo lugar: "Tu plan: usar el fondo", "Cubres $852.500 y luego lo repones" y "Cambiar".
- Alcanza justo: "Te alcanza justo" y "Para tus pagos hasta el 31". Si alcanza por un ingreso que llega antes: "Te alcanza" y "Con tu ingreso del 30". Las dos, sin cifra. Nunca se lee "Puedes gastar $0".
- Sin pagos por descontar no sale, porque repetiría el total. Es el caso de Camilo, el de Laura cuando ya pagó todo y el de Daniel mientras le falten las fechas de sus cuotas. La figura cierra sola, con sus puntas de arriba redondas.
- Montos ocultos, como Elena: se tapan la cifra grande y las de todas las casillas. Nada se mueve de su sitio y los logos sí se ven.
- Camilo, recién llegado: "Tienes en total $200.000" y "Todo está en Nequi", en vez de "En Nequi". Con $0, la casilla dice solo "Nequi".
- Camilo, cuando vuelve: "El 10 de diciembre tenías" ocupa el lugar de "Tienes en total", con "Todo está en Nequi" debajo. Al quedar al día, "Tienes en total $120.000".
- Al límite, con María: "Puedes gastar" y su valor van en dos renglones, y cada casilla ocupa el suyo. La cifra grande se achica y nunca toca el ojo.

5. LA PARTE DEL MEDIO DE INICIO, POR GRUPOS
Hoy todos los avisos y los consejos salen de una, y eso abruma. Ahora van en tres grupos y se ve una sola cosa a la vez. "Por resolver", "Ten cuidado", "Finko te aconseja", "Tu semana" y "Novedades" dejan de ser bloques con título: lo que decían pasa a su grupo.

Los tres grupos:
- Urgente: un pago que ya se venció. En rojo, con el triángulo de alerta.
- Pendientes: lo que tiene fecha o le falta un dato. Un pago de esta semana, el CDT que se vence, una reserva atrasada, cuánto puede subir el arriendo, un recordatorio, "Falta la fecha de tu CDT", un gasto sin nombre, "¿Todavía tienes eso?". En ámbar, con el reloj.
- Consejos: lo demás, que ayuda a decidir. En este orden: un límite que se pasó, un interés muy alto, lo que se repite, "¿Necesidad o deseo?", gastar más de lo que recibe, los avances, un límite que está cerca, el fondo que se usó, el consejo del día, las novedades (ahí va guardar una copia) y Tu semana. En verde, con el bombillo.
- Si un aviso y el consejo hablan de lo mismo, como los avances de Elena, sale solo el consejo.

Las casillas:
- Van debajo de la parte de arriba, lado a lado, como una sola figura: 4 entre ellas, puntas de 22 por fuera y de 5 por dentro. Una sola, a lo ancho y con las cuatro redondas.
- Adentro, el ícono de 25 a la izquierda, suelto y sin sello; cuántas cosas hay a la derecha, de 19 y en 700; y el nombre debajo, en 600 y en un solo renglón. El nombre crece con el ancho: 15 en 320 px. El espacio a los lados es de 12, o menos si no cabe.
- El ícono va como los de la barra: línea de 2,7, puntas redondas y el mismo plateado, de #FFFFFF a #B9BFBC. En un cuadro de 24 por 24:
  Urgente: <path d="M12 3l10 18H2zM12 10v4.5M12 17.7h.01"/>
  Pendientes: <path d="M12 3a9 9 0 1 0 .01 0M12 7.5V12l3 2"/>
  Consejos: <path d="M9 17.5h6M10 21.5h4M7 13a6 6 0 1 1 10 0c-1 1-2 2-2 4H9c0-2-1-3-2-4z"/>
- La que está abierta lleva su color fuerte, en degradado de 135 grados: Urgente, de #C8352B a #7A120D; Pendientes, de #A56704 a #6A4000; Consejos, de #1F7A5C a #0C4331. En el centro de su borde de arriba, la misma marca dorada de la barra: #F3C03C, de 38 por 5. Quiere decir lo mismo: estás aquí. Al cambiar de grupo se desliza igual.
- En las cerradas se apaga solo el fondo: Urgente, de #7D3A35 a #4D1C19; Pendientes, de #7A5A22 a #4A3410; Consejos, de #2C5A49 a #173A2E. No llevan marca.
- El nombre y el número van siempre en blanco, y el ícono siempre plateado, también en las cerradas. Los colores son los mismos en claro y en oscuro.
- Un grupo vacío no aparece. Al entrar se abre el más importante de los que hay.
- La primera vez que se abre cada grupo, un renglón debajo de las casillas dice qué es: "Esto ya se venció", "Esto tiene fecha o le falta un dato", "Esto te ayuda a decidir". No vuelve a salir.

La tarjeta, una sola y blanca. De arriba abajo:
- La franja, que dice cuándo y se nota antes que todo lo demás. Es otra casilla de la misma figura: a lo ancho, 4 por encima de la tarjeta, con puntas de 22 arriba y de 5 abajo; las de arriba de la tarjeta pasan a ser de 5. Lleva los dos colores de la casilla de su grupo, de izquierda a derecha, el mismo ícono plateado, de 21, y el texto en blanco, de 15 y en 700.
  Roja, en lo vencido: "Venció ayer", "Venció hace 2 días", "Venció hace 2 meses". Ámbar, en lo que tiene fecha: "Vence hoy", "Vence mañana", "Vence en 5 días". Se dice en días, no "el miércoles". Lo que no tiene fecha y los consejos no llevan franja, y la tarjeta queda con sus cuatro puntas redondas.
- El cuadrito, de 46, con las cuatro puntas al 32 %. Dice de qué se trata, en este orden: el logo del banco o de la empresa, sobre su color, si lo tiene (Davivienda en su cuota, Netflix); si no, el ícono de su categoría, plateado sobre el color del apartado (el wifi en Internet, la casa en el arriendo); y si tampoco, el sello del apartado. El logo ya no va en la esquina.
- A su derecha, el apartado, pequeño y en gris, de 13; debajo, el nombre, de 17 y en 700: "Cuota de Davivienda". Uno muy largo se ve completo, en varios renglones.
- El valor es el protagonista: de 32 y en 800, solo en su renglón. Si no cabe, se achica lo justo: con doce cifras y en 320 px queda en 31. Debajo, solo si hace falta, un renglón que lo explica, de 15: "Te quedan $414.000 para 7 días". Lo que no tiene valor, como un recordatorio, deja el nombre de protagonista.
- Los dos botones.

Los botones:
- Son dos casillas juntas, a lo ancho: 48 de alto, 4 entre ellas, puntas de 22 por fuera y de 5 por dentro, y la letra de 15 en 600. El principal es más ancho, 1,45 a 1. Si no caben lado a lado, van uno debajo del otro, el principal arriba, y las puntas redondas pasan a ser las de arriba y las de abajo.
- El principal lleva el degradado de su apartado, el mismo del sello, una luz fina en el borde de arriba, la letra blanca y siempre su ícono plateado, de 21: un chulo si es algo que ya se hizo, una i en "Ver por qué", un + si agrega y una flecha si lleva a otra parte.
- "Ahora no" lleva un tono suave del mismo color, con borde y la letra en ese color. En claro, el fondo es claro y la letra, oscura; en oscuro, al revés. Todos los tonos y los íconos están en el archivo.
- Lo que no es de ningún apartado lleva sus botones en verde noche. El rojo queda solo para lo vencido y para borrar: por eso el vino de Deudas va siempre con su ícono. Los botones de la parte de arriba no cambian.
- El principal dice lo mismo de hoy: "Ya lo pagué", "Revisar", "Agregar", "Ver mi plan", "Verla". En un consejo, "Ver por qué" sigue a la vista, y es el principal si no hay otro.

Lo que sigue:
- Debajo de la tarjeta, si hay más: "Después sigue 1 más" o "Después siguen 2 más", con su flecha. Al tocarlo se abre "Ver todos", la misma hoja de hoy, con lo de ese grupo. En la de Pendientes, Calendario queda de último, con cuántos pagos faltan y cuánto suman.
- Al resolver algo, sigue lo siguiente. Al terminar un grupo se abre el que sigue. Sin nada: "Todo al día" y "No tienes nada por resolver".
- "Ahora no", en Urgente y Pendientes, lo guarda por hoy: se abre lo siguiente, pero la casilla lo sigue contando y al tocarla vuelve a salir. Un dato que falta no vuelve en todo el mes. En Consejos no vuelve en una semana, y el botón dice "Cerrar" si solo informa.
- Al dejar algo sale "Queda para después", con "Deshacer". Si dejó todo: "Por hoy es todo" y "Lo que dejaste sigue arriba, para cuando quieras", con Calendario debajo.
- En Inicio, el aviso con "Deshacer" sale arriba de la pantalla: abajo tapaba los botones de lo que sigue. Vale para "Queda para después" y para "Pagaste la cuota de Davivienda". "No se guardó el pago" sale encima de las casillas.
- En Avanzado se ven hasta cinco cosas del grupo abierto, en la misma tarjeta: la primera completa, con su franja y su botón lleno, y las demás en renglones, con su cuadrito más pequeño y cuándo vence escrito debajo del nombre, en rojo o en ámbar. En esos renglones y en "Ver todos", el botón va en el tono suave con borde: así no se juntan cinco colores fuertes.

Cada persona, con sus mismos datos:
- Laura. Urgente, 1: la cuota de Davivienda. Pendientes, 3: el arriendo, el CDT y la reserva para la matrícula. Consejos, 3: Restaurantes pasó su límite, el ahorro en intereses y Tu semana. Abre Urgente.
- Laura, al pagar Davivienda: Urgente se va y abre Pendientes, con el arriendo. Al pagarlo, quedan 2, y "Usaste $852.500 de tu fondo" entra a Consejos.
- Laura, en el teléfono del error: Urgente, 1, la cuota de su tía, con "Intentar otra vez". Pendientes, 3: el gas, el CDT y la reserva.
- Marta. Pendientes, 1: el celular. Consejos, 2: guardar $50.000 y Tu semana.
- Daniel, en Avanzado. Pendientes, 2: las fechas de sus cuotas y la de su CDT. Una sola casilla y la lista de los dos.
- Elena, con los montos ocultos. Pendientes, 3: el celular, el CDT y la reserva. Consejos, 5: gastó más de lo que recibe, los avances, Ropa cerca de su límite, "Completaste tu meta" y Tu semana. Los montos se tapan; cuántas cosas hay, no.
- Camilo, recién llegado: no hay grupos, sigue lo que sale hoy. Cuando vuelve: Pendientes, 1, "¿Todavía tienes eso?". "Todavía no podemos aconsejarte" ya no sale.
- María, al límite: lo vencido en Urgente y lo demás en su grupo. El nombre de 60 letras se ve completo en la tarjeta, y el botón queda debajo.
- En los teléfonos de "Finko te aconseja" y "Tu semana", el grupo abierto es Consejos, con esa tarjeta. Ese conjunto de teléfonos pasa a llamarse "Consejos".

6. LOS ÍCONOS, Y EL SELLO DE CADA APARTADO
Para saber de una mirada a qué pertenece cada cosa. Los íconos de la barra me gustaron tanto que ahora toda la app los lleva así: trazo grueso y parejo, puntas redondas, en línea, sin relleno y sin el punto verde. Hay dos formas de usarlos.

El sello, solo para los apartados:
- Un cuadrito con el degradado del apartado y, encima, su ícono plateado. Las cuatro puntas iguales, de 32 % de su tamaño, con una luz fina en el borde de arriba y una sombra suave. El ícono ocupa el 58 %.
- Es el mismo en claro y en oscuro, y en todas partes: igual dibujo, igual color, igual nombre.
- Son catorce: Día a día, Fijos, Deudas, Límites, Fondo, Reservas, Metas, Inversión, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes. Lo que no es de ninguno, como Tu semana o cuánto queda por día, lleva "Consejo", con el bombillo. "Guardar una copia" lleva el de Ajustes.
- Los dibujos y los colores están en "sellos-de-apartados.txt": úsalos tal cual.
- Nombra al apartado: en Más y en su encabezado. En la tarjeta de Inicio sale solo si la cosa no tiene logo ni categoría.
- De qué apartado es cada cosa, para su nombre, su color y sus botones: la cuota de Davivienda y el ahorro en intereses, Deudas; el arriendo y el celular, Fijos; el CDT, Inversión; la matrícula, Reservas; Restaurantes y Ropa, Límites; el viaje de Elena, Metas; guardar $50.000, Fondo.

El ícono solo, para lo demás. El de un botón lleno y el del cuadrito de la tarjeta van plateados, como en el punto 5:
- Las categorías de gastos llevan el mismo trazo grueso, sin cuadrito, con un brillo suave de su propio color. En oscuro, de su tono claro, para que se lea.
- En una lista, donde el ícono de una categoría va al lado de logos, conserva su cuadro suave y su forma, para que ningún renglón quede disparejo.
- Un dibujo con mucho detalle, como la hormiga o la palmera, se simplifica.

Los logos de empresas y bancos, en todo el lienzo, como en las imágenes "logos-de-empresas" y "logos-aspecto-moderno":
- Unos casi tocaban las esquinas de su cuadro y otros quedaban pequeños o corridos. Ahora todos ocupan un espacio parecido y van centrados a la vista: los que pesan más de un lado, como la nota de Apple Music, ya vienen corridos.
- Los archivos de los logos ya los traen así. Pon cada uno del tamaño completo de su cuadro, sin agrandarlo ni redibujarlo. Reemplazan los de Fijos, que salieron al 100 % aunque el archivo pedía 70 %. McAfee, DirecTV y Duolingo cambian de dibujo.
- Todos comparten un aspecto: dos luces arriba, más color a la derecha y sombra abajo, en los tonos de cada marca. La receta y los tonos están en "logos-de-empresas.txt" y "logos-de-bancos.txt". El dibujo blanco va en el plateado de los íconos, sin sombra. Se ven igual en claro y en oscuro.
- La imagen trae también la versión sencilla, para celulares limitados. En el lienzo va solo la completa, que es la original.
- El nombre va en una sola línea. Cada puesto mide 88, y el renglón se abre parejo si un nombre lo necesita: el de YouTube Music y Amazon Music, que van juntos abajo, mide 112 por puesto; arriba quedan Spotify, Apple Music y Deezer. Si el renglón no cabe, los puestos se cierran hasta dejar 6 entre un nombre y otro. Un nombre nunca se corta.
- Cada servicio va en el grupo de lo que presta. "Internet y TV del hogar": Claro, Movistar, Tigo, ETB, DirecTV y Starlink. "Celular": Claro, Movistar, Tigo, ETB, Móvil Éxito, Virgin Mobile y Kalley Móvil; reemplaza Operadores y Operadores virtuales. "Series, películas y fútbol", los diez de siempre. "Domicilios y viajes", Rappi y Uber, al lado de Aprender. Los demás grupos quedan igual.
- Las tarjetas de los grupos forman una sola figura, como las demás casillas de Finko: 24 por fuera, 6 por dentro y 4 entre ellas. También las que van lado a lado, como Nube y Programas. Si no caben así, van una debajo de la otra y las puntas se acomodan.
- Las listas con logos son fichas juntas, no renglones con una línea: 22 por fuera, 5 por dentro y 4 entre ellas. El cuadro de cada logo sigue la tabla de las listas, que ya tienes.
- En la cuadrícula, cuatro bancos van con su nombre corto: Bogotá, Occidente, Popular y Scotiabank. Con Mercado Pago y PayPal son catorce: 3, 4, 4 y 3.
- "¿En qué otro lugar?", en Primera impresión, suma dos casillas después de Lulo Bank: Mercado Pago, #007AA5 a #005B7D, y PayPal, #0A3FB0 a #002991, con el logo suelto y el nombre en blanco. Se anotan en pesos, como las demás.
- Un logo solo, como el de la tarjeta de Inicio, va en un cuadro con las cuatro puntas iguales.
- Cambian en Inicio, Registrar, Día a día y Fijos, en sus "Tócalo" y en "Piezas". Las casillas de "¿Dónde tienes tu dinero?" y de "¿En qué otro lugar?" conservan su aspecto: ahí el logo va suelto, sobre el color de su casilla.
- En la app entran con Fijos: en la imagen de la app todavía se ven los de antes.

El dorado dice dónde estás, en la barra y en los grupos de Inicio, y marca Registrar.

De los íconos, los sellos y los botones, por ahora cambia solo Inicio, y en "Piezas" van los quince sellos y sus botones. Más, los encabezados, los demás íconos y los botones de las otras ventanas cambian cuando le llegue el turno a cada una, con el color de su apartado. También la franja: la misma irá en Fijos, Deudas y Calendario: anótalo en "Cambios por aplicar".

7. DÓNDE CAMBIA
- La barra: en todos los teléfonos que hoy la llevan, de 1 Primera impresión a 5 Fijos, y en sus "Tócalo".
- La parte de arriba: en toda la ventana 2; en "Llegar a Inicio", de 1 Primera impresión; en "Ya guardado, con Deshacer y Anotar otro", de 3 Registrar; y en todo "Tócalo" que pase por Inicio. El verde de Primera impresión pasa a ser este mismo.
- La parte del medio: en los mismos teléfonos. En los "Tócalo" de Inicio se puede cambiar de grupo, resolver, dejar para después y abrir "Ver todos".
- La fila "Hoy" no se toca. Deudas y las que siguen toman la barra cuando les llegue su turno: no las cambies ahora.
- Sistema Finko, en "Piezas": "La barra de abajo" y "La parte de arriba de Inicio" se cambian por las nuevas, con sus casos. "Lo que falta" y "El plan guardado" pasan a ser casos de la segunda. "Los avisos viven en Inicio" y las piezas de Por resolver se cambian por los tres grupos, la tarjeta, los sellos y los botones. En "Letra, forma y espacio", corrige "Barra de abajo", "El +" y "La barra de abajo flota".

8. CÓMO REVISAR
En 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte y ninguna cifra se corta. Los nombres de la barra y de los grupos caben en un renglón y ninguno toca al de al lado. "Pendientes" es el que más se aprieta: míralo en 320 px y con la letra al 130 %, que en 393 px llega a 19. Lo que cuenta cada casilla es igual a lo que se cuenta en su lista. Las sumas:
- Laura: $3.212.500 y $95.000 suman $3.307.500. Sus pagos son $1.760.000 y su fondo, $2.400.000: le faltan $852.500.
- Laura, al pagar Davivienda: $2.802.500 y $95.000 suman $2.897.500, y le siguen faltando $852.500. Al pagar el arriendo: $1.452.500 y $95.000 suman $1.547.500, todo de su fondo, y la casilla dorada no sale.
- Laura, en el teléfono del error: $3.307.500, menos $2.400.000 del fondo y $10.400 de pagos, da $897.100.
- Marta: $420.000 y $60.000 suman $480.000. Menos $45.000 del celular, $435.000: $43.500 por día. Cuando guarda $50.000 en su fondo, $385.000: $38.500 por día.
- Daniel: $5.300.000 y $1.850.000 suman $7.150.000.
- María: $999.000.000.000 y $999.999.999 suman $999.999.999.999. Menos $888.888.888.888 del fondo y $14.450.000 de pagos, $111.096.661.111.

9. AL TERMINAR
- Borra lo que reemplazaste. Las ventanas aprobadas siguen aprobadas.
- En "Contexto":
  Punto 4, el orden: "cuánto dinero tiene, cuánto puede gastar y dónde está", y si no alcanza, "cuánto le falta" en el lugar de "Puedes gastar". Después, tres grupos: Urgente, Pendientes y Consejos, con una sola cosa a la vez. Sale lo de "Por resolver muestra hasta tres".
  Punto 5: "Los avisos viven en Inicio, cada uno con el nombre y el color de su apartado. Una franja dice cuándo: roja si ya venció, ámbar si vence pronto. El valor es el protagonista, y el cuadrito lleva el logo del banco o de la empresa; si no hay, el ícono de su categoría; si tampoco, el sello".
  Punto 7: el consejo sale en el grupo Consejos.
  Punto 8: la cifra grande de Inicio es "Tienes en total" en los tres niveles. "Puedes gastar" es ese total, menos el fondo y los pagos hasta fin de mes. En Inicio ya no se dice "disponible".
  Punto 9, en vez de "La barra de abajo flota y el + es redondo y amarillo": "La barra de abajo es parte del teléfono: verde noche, de borde a borde, pegada al fondo y con las puntas de arriba curvas. La ventana donde estás va en dorado, con una luz apenas visible; las demás, con íconos plateados de línea gruesa y nombres en blanco. Registrar es una moneda dorada, y solo en Principiante lleva su nombre. La parte de arriba de Inicio hace juego: el mismo verde, las puntas de abajo curvas, la lupa y el ojo plateados y lo que se puede gastar en dorado". Corrige también lo que dice del verde de Inicio y Primera impresión, que ya no lleva la luz en la esquina.
  Punto 9, al lado de "Cada parte tiene su color": "Los íconos van en línea gruesa, sin relleno. Cada apartado tiene su sello: el ícono plateado sobre su color, igual en Más y en su encabezado. Las categorías llevan el ícono solo, con brillo en su color. El botón lleno va en el degradado de su apartado, siempre con su ícono plateado, y el secundario, junto a él, en un tono suave del mismo color, con borde; lo que no es de ningún apartado, en verde noche; el rojo, solo para lo vencido y para borrar. En Inicio, cada grupo es una casilla en degradado de su color, con el ícono plateado y el texto en blanco; la abierta lleva la marca dorada de la barra, y en las otras se apaga solo el fondo".
  Punto 9, donde habla de los logos: "Todos los logos de empresas y bancos comparten un aspecto: ocupan un espacio parecido, van centrados a la vista, con dos luces arriba, más color a la derecha y sombra abajo en los tonos de la marca, y el dibujo blanco en plateado. El diseño completo es el original; en un celular limitado se ve una versión sencilla, con los mismos tonos. En grupo, sus puntas siguen la tabla y el nombre va en una sola línea: el renglón se abre si hace falta; uno solo va en cuadro. Las tarjetas de los grupos forman una sola figura, y las listas son fichas juntas. Cada servicio va en el grupo de lo que presta". Sale lo del borde de las marcas de fondo blanco o negro.
  Punto 12: en Inicio, el conjunto "Finko te aconseja" pasa a llamarse "Consejos".
- Dime en una lista corta y numerada qué cambiaste y si algo no cuadró. Detente ahí.
```

# Mensaje a Claude Design: la barra de abajo y la parte de arriba de Inicio

> Revisado: 2026-12-25. **Estado: no pegar todavía.** El usuario aprobó los dos bocetos (2026-12-25). Se le pasa cuando los dos estén publicados y Claude Design termine [`fijos.md`](fijos.md), antes de pedir otra ventana: así dibuja sobre la app de hoy.
> **Se pega con** la imagen `barra-y-encabezado`, que se saca de la app publicada.
> **Lo que pidió el usuario, la barra:** que parezca parte del teléfono y no un cuadro encerrado, que los nombres se lean bien, otro botón del centro y que se note de una dónde está: esa ventana en dorado, con una luz apenas visible, y las demás en plateado, con íconos gruesos.
> **Lo que pidió el usuario, arriba:** el mismo aspecto de la barra, que el dinero con pagos pendientes no se llame "disponible", que un solo banco no se vea como una ficha perdida y que se conserven las casillas juntas.
> **Lo que reemplaza:** la barra blanca que flotaba, que es la que todavía tiene el lienzo; la del [ADR 305](../DECISIONS/305-la-barra-de-abajo-verde-noche.md); y el encabezado que Claude Design ya dibujó con [`inicio-arriba.md`](inicio-arriba.md) ([ADR 304](../DECISIONS/304-la-portada-de-inicio-verde-noche.md)). De ese quedan el saludo junto al logo, el ojo al lado de la cifra y los bancos arriba.
> **Las formas, los grosores, las medidas y los colores son los de los bocetos aprobados.** Se arman en el PR 145. Si en la copia de prueba algo queda distinto, se corrige acá antes de pasarle el texto.
> **Propuesta de Claude, por confirmar en la copia de prueba,** porque el boceto no lo muestra: la ficha del fondo, "Te faltan" y el plan en el lugar de la casilla, "Te alcanza", lo de cada día en Principiante, los montos ocultos y el recién llegado. También, que en claro el encabezado termine recto, sin la hoja curva, y que Primera impresión tome este verde.
> **La luz de la moneda y de la ventana actual** es la excepción a "sin brillos" ([DISENO](../DISENO.md), sección 5): apenas se nota, sin resplandor, porque una más fuerte le molestó a la vista.

```
Dos cambios que van juntos, en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Son la barra de abajo, que es la misma en todas las ventanas, y la parte de arriba de la ventana 2, Inicio. Ya están en la app: desde hoy se dibuja sobre esta versión, no sobre la anterior. Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 4, 8, 9 y 12. Te adjunto una imagen de cómo se ven en la app.

No agregues teléfonos: hazlo sobre los mismos, en claro, oscuro, tamaños y "Tócalo". Lo demás no cambia.

1. LA BARRA DE ABAJO
- Ya no flota: es parte del teléfono. Va de borde a borde y pegada al fondo, sin recuadro. El verde llega hasta el borde, también en la franja de gestos.
- Es verde noche, más claro a la izquierda: linear-gradient(100deg, #1F4B44, #143C35 38%, #0E2C26). Arriba lleva una línea fina, #5D8A7E, y una sombra suave. Igual en claro y en oscuro.
- Cinco puestos del mismo ancho: Inicio, Gastos, Registrar, Ahorro y Más. El ícono es de 32, de línea gruesa y pareja, con un degradado plateado que baja de #FFFFFF, arriba a la izquierda, a #B9BFBC. El nombre va en blanco pleno, de 13,5 y en 600.
- Los íconos son estos, solo para la barra. Van en línea, nunca rellenos, y sin el punto verde. Úsalos tal cual, en un cuadro de 24 por 24, con trazo de 2,7 y puntas redondas:
  Inicio: <path d="M2.5 12L12 3l9.5 9M5 10.5V21h14V10.5M9.5 21v-6.5h5V21"/>
  Gastos: <path d="M5 2.5h14v19l-3.5-2.3L12 21.5l-3.5-2.3L5 21.5zM9 8h6M9 13h3.5"/>
  Ahorro: <path d="M7.5 2.5h9V7h-9zM7.5 7L5 10v11.5h14V10l-2.5-3M9 14.5h6"/>
  Más: <path d="M4.5 12h.01M12 12h.01M19.5 12h.01" stroke-width="5.2"/>
- Donde está la persona, todo en dorado: el mismo ícono en línea, con un degradado de #FFDC7A a #E0A92A; el nombre en #F3C03C y en 700; y una marca del mismo #F3C03C pegada al borde de arriba, de 38 por 5. Debajo de la marca cae una luz que apenas se nota, sin resplandor. Al cambiar de ventana, la marca y su luz se deslizan en 0,3 segundos. Lo que se abre desde Más marca Más. Ya no toma el color de cada sección.
- Registrar es una moneda dorada: un círculo de 56, radial-gradient(circle at 35% 28%, #FFE08A, #F3C03C 55%, #D79F1C), con un aro claro de 3 por dentro y sin luz alrededor. El + mide 28, con trazo de 2,8, en #16423A. No sobresale de la barra. Solo en Principiante lleva escrito "Registrar", a la altura de los otros nombres, y ahí la moneda mide 48. Lo que se toca es todo el puesto.
- Con la letra al 130 %, los nombres crecen hasta 15 y la barra mide lo mismo.
- El aviso con "Deshacer" queda 12 por encima. La última ficha de una lista termina 16 antes de la barra: nunca la tapa.
- No sale donde hoy no sale, como en las preguntas del comienzo o con el + abierto.
- Si el teléfono pide menos movimiento, la marca cambia de puesto sin deslizarse.

2. LA PARTE DE ARRIBA DE INICIO
Hace juego con la barra. De "Por resolver" hacia abajo todo sigue igual. Es la misma en los tres niveles.
- El fondo es el mismo degradado de la barra. Abajo termina recto, con la misma línea fina, #5D8A7E, y una sombra suave: ya no sube la hoja curva sobre él.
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

5. DÓNDE CAMBIA
- La barra: en todos los teléfonos que hoy la llevan, de 1 Primera impresión a 5 Fijos, y en sus "Tócalo".
- La parte de arriba: en toda la ventana 2; en "Llegar a Inicio", de 1 Primera impresión; en "Ya guardado, con Deshacer y Anotar otro", de 3 Registrar; y en todo "Tócalo" que pase por Inicio. El verde de Primera impresión pasa a ser este mismo.
- La fila "Hoy" no se toca. Deudas y las que siguen toman la barra cuando les llegue su turno: no las cambies ahora.
- Sistema Finko, en "Piezas": "La barra de abajo" y "La parte de arriba de Inicio" se cambian por las nuevas, con sus casos. "Lo que falta" y "El plan guardado" pasan a ser casos de la segunda. En "Letra, forma y espacio", corrige "Barra de abajo", "El +" y "La barra de abajo flota".

6. CÓMO REVISAR
En 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte y ninguna cifra se corta. Los nombres de la barra caben en un renglón y ninguno toca al de al lado. Las sumas:
- Laura: $3.212.500 y $95.000 suman $3.307.500. Sus pagos son $1.760.000 y su fondo, $2.400.000: le faltan $852.500.
- Laura, al pagar Davivienda: $2.802.500 y $95.000 suman $2.897.500, y le siguen faltando $852.500. Al pagar el arriendo: $1.452.500 y $95.000 suman $1.547.500, todo de su fondo, y la casilla dorada no sale.
- Laura, en el teléfono del error: $3.307.500, menos $2.400.000 del fondo y $10.400 de pagos, da $897.100.
- Marta: $420.000 y $60.000 suman $480.000. Menos $45.000 del celular, $435.000: $43.500 por día. Cuando guarda $50.000 en su fondo, $385.000: $38.500 por día.
- Daniel: $5.300.000 y $1.850.000 suman $7.150.000.
- María: $999.000.000.000 y $999.999.999 suman $999.999.999.999. Menos $888.888.888.888 del fondo y $14.450.000 de pagos, $111.096.661.111.

7. AL TERMINAR
- Borra lo que reemplazaste. Las ventanas aprobadas siguen aprobadas.
- En "Contexto":
  Punto 4: "cuánto dinero tiene, cuánto puede gastar y dónde está", y si no alcanza, "cuánto le falta" en el lugar de "Puedes gastar".
  Punto 8: la cifra grande de Inicio es "Tienes en total" en los tres niveles. "Puedes gastar" es ese total, menos el fondo y los pagos hasta fin de mes. En Inicio ya no se dice "disponible".
  Punto 9, en vez de "La barra de abajo flota y el + es redondo y amarillo": "La barra de abajo es parte del teléfono: verde noche, de borde a borde y pegada al fondo. La ventana donde estás va en dorado, con una luz apenas visible; las demás, con íconos plateados de línea gruesa y nombres en blanco. Esos íconos son solo de la barra. Registrar es una moneda dorada, y solo en Principiante lleva su nombre. La parte de arriba de Inicio hace juego: el mismo verde, la lupa y el ojo plateados y lo que se puede gastar en dorado".
- Dime en una lista corta y numerada qué cambiaste y si algo no cuadró. Detente ahí.
```

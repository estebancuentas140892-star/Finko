# Mensaje a Claude Design: la parte de arriba de Inicio y la barra de abajo

> Revisado: 2026-12-25. **Estado: completo, listo para pegar.** Lo de arriba es un cambio dentro de la ventana 2, Inicio, que ya estaba aprobada. La barra es la misma en todas las ventanas. Se pega **antes** de [`fijos.md`](fijos.md), para que Fijos nazca con la barra nueva.
> **Se pega con** las imágenes `inicio-arriba` ([`inicio-arriba.jpg`](estilo/inicio-arriba.jpg)) y `barra-de-abajo` ([`barra-de-abajo.jpg`](estilo/barra-de-abajo.jpg)).
> **Ya aprobado por el usuario** (2026-12-25). Lo de arriba, visto en la copia de prueba: el verde noche, el saludo junto al logo, el ojo al lado de la cifra, y Bancos, Efectivo y el fondo en una sola figura, en vez de "Dónde está tu dinero". La barra, vista en un boceto junto a otras: verde noche, de borde a borde. Los dos los programa el PR 142 (`claude/project-thread-lug3ai`): primero lo de arriba.
> **De dónde salen las medidas y los casos:** de esa rama, probada en los tres niveles, en claro y en oscuro, a 320, 360, 393 y 430 px y con la letra al 130 %. La barra se probó encima, solo con estilos. En esa rama Efectivo lleva un billete en su ficha; el lienzo y el resto de la app llevan la moneda, y así va en la imagen.
> **Lo que deja de verse en Inicio:** "Libre" y su barra. La cuenta sigue igual por dentro, y sale al pagar con el fondo y en Fijos.
> **Lo que se ajustó del boceto de la barra:** el nombre va de 13 y no de 12, que es el mínimo de la app; en Principiante el + mide 40 y no 46, para que quepa "Registrar" sin que nada sobresalga; y los íconos van de un solo color, porque su punto verde se perdía sobre el verde (en "Más" desaparecía el del medio).

```
Dos cambios en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Son la parte de arriba de la ventana 2, Inicio, y la barra de abajo de todas las ventanas. Ya los vi y quedan aprobados. Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 4, 8, 9 y 12. Te adjunto dos imágenes de cómo se ven en la app.

No agregues teléfonos: hazlo sobre los mismos, en claro, oscuro, tamaños y "Tócalo". En Inicio, de "Por resolver" hacia abajo todo sigue igual, menos "Dónde está tu dinero": sale de ahí, porque ahora va arriba.

1. LA PARTE DE ARRIBA DE INICIO
- El fondo es verde noche: una luz suave que baja de la esquina de arriba a la derecha, radial-gradient(circle 500px at 100% 0%, #25564F, #16423A 40%, #0F3029). Sin la hoja clara que lo cruzaba. Igual en claro y en oscuro, y a toda hora. Los botones verdes no cambian.
- Primer renglón: el logo, el saludo, la lupa y el círculo con la letra. El saludo cambia con la hora: "Buenos días, Laura", "Buenas tardes, Laura" o "Buenas noches, Laura", con el nombre en negrilla. Si no cabe, el nombre baja completo. En los teléfonos claros pon "Buenos días" y en los oscuros, "Buenas noches".
- "Tu dinero disponible" y, debajo, la cifra. Todo alineado a la izquierda, ya no al centro. En Avanzado dice "Disponible", como hoy.
- El ojo va a la derecha de la cifra, no al lado de la lupa.
- Debajo, dónde está ese dinero. Son tres fichas que forman una sola figura, con blanco al 16 % sobre el verde: "Bancos" y "Efectivo" lado a lado y, a lo ancho, "De ese dinero, en tu fondo". Bancos y Efectivo siempre suman la cifra.
- "Bancos" lleva sus logos a la derecha del nombre, de 26, y el valor debajo. "Efectivo", su moneda. En la del fondo, el nombre va a la izquierda y el valor a la derecha.
- Bancos y Efectivo abren Mis cuentas. La del fondo abre Fondo.
- Cierra lo que ya existía: "Te faltan", el plan guardado o, si le alcanza, "Puedes gastar $897.100 después de pagar".
Es igual en los tres niveles. Salen "Libre" con su barra, "Tu fondo" y la frase "De ese dinero, $2.400.000 son de tu fondo".

2. SUS CASOS
- "Puedes gastar", como Marta: la cifra, los días y "Son $43.500 para cada día, hasta el 31". Debajo, "Tienes $480.000 en total" y las fichas, que suman ese total. Cuando guarda $50.000 sale la del fondo.
- Sin fondo, la ficha de abajo no sale. Si el fondo no está a la mano, sigue en su propia caja, como hoy.
- Solo bancos o solo efectivo: una ficha a lo ancho.
- Un solo banco lleva su nombre: "Nequi". Las billeteras también cuentan como bancos.
- Hasta tres logos. Con más, dos y "+3".
- Montos ocultos: se tapan la cifra y las tres fichas. Los logos sí se ven.
- Camilo, recién llegado: conserva "En Nequi" debajo de la cifra, sin fichas, alineado a la izquierda.
- Si dos fichas no caben juntas, cada una ocupa su renglón. Las puntas se acomodan, como dice el punto 9.
- Un nombre de más de 18 letras: saluda con el primero, "Buenos días, María". Si ese primero pasa de 14, solo "Buenos días".
- El teléfono de nombres y cifras largas pasa a llamarse "Al límite", con María y un total de $999.999.999.999: Bancos, $999.000.000.000; Efectivo, $999.999.999; y en su fondo, $888.888.888.888. Con sus 7 pagos de $14.450.000, "Puedes gastar $111.096.661.111 después de pagar". La cifra se achica y nunca toca el ojo.

3. LA BARRA DE ABAJO, LA MISMA EN TODAS LAS VENTANAS
- Ya no flota: va pegada abajo, de borde a borde, con las dos esquinas de arriba en 28. Es verde noche, con la luz en la esquina de abajo a la izquierda: radial-gradient(circle at 0% 100%, #25564F, #16423A 40%, #0F3029). Igual en claro y en oscuro.
- Mide 76, más la franja de gestos del teléfono: el verde llega hasta el borde.
- Cinco puestos del mismo ancho: Inicio, Gastos, el +, Ahorro y Más. Nada sobresale. El ícono es de 24 y el nombre, de 13, en #B9D0C7. El ícono va de un solo color, sin el punto verde, que ahí se pierde.
- Donde está la persona: el ícono y el nombre en dorado, #F3C03C, con el nombre en negrilla y el trazo un poco más grueso. Sin ficha ni recuadro, y sin el color de cada sección. Lo que se abre desde Más marca Más.
- El + es un círculo de 46 en crema, #FFFDF5, con el signo en #16423A. Solo en Principiante lleva debajo "Registrar", a la altura de los otros nombres, y ahí mide 40 para que quepa. Lo que se toca es todo el puesto. El amarillo de "Apunte rápido" no cambia.
- Con la letra al 130 %, los nombres crecen hasta 15 y la barra mide lo mismo.
- El aviso con "Deshacer" queda 12 por encima. La última ficha de una lista termina 16 antes de la barra: nunca la tapa.
- No sale donde hoy no sale, como en las preguntas del comienzo o con el + abierto.

4. DÓNDE MÁS CAMBIA
- 1 Primera impresión: todo su verde pasa a ser este, y su hoja clara se queda. En "Llegar a Inicio", los cuatro teléfonos llevan la parte de arriba y la barra nuevas.
- 3 Registrar: Inicio se ve en "Ya guardado, con Deshacer y Anotar otro".
- 4 Día a día: solo la barra, en todos sus teléfonos.
- Todo "Tócalo" que muestre Inicio o la barra: los de Primera impresión, Inicio, Registrar y Día a día.
- La fila "Hoy" no se toca. Fijos y las que siguen toman la barra cuando les llegue su turno: no las cambies ahora.
- Sistema Finko, en "Piezas": una sola pieza, "La parte de arriba de Inicio", reemplaza a "Dinero para gastar", "Primero lo que tiene", "Libre y fondo" y "Dónde está tu dinero". Las demás de fondo verde toman el verde noche. "La barra de abajo" se cambia por la nueva, con y sin "Registrar".
- En "Letra, forma y espacio": corrige "Barra de abajo", "El +" y "La barra de abajo flota". Si otra página de Sistema Finko dice que la barra flota o que el + es amarillo, corrígela también.
- El mapa: a Mis cuentas se llega "Desde Bancos o Efectivo, en Inicio".

5. CÓMO REVISAR
En 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte y ninguna cifra se corta. En la barra, los cinco nombres caben en un renglón, y al cambiar de ventana solo cambia cuál va en dorado. Las sumas:
- Laura: $3.212.500 y $95.000 suman $3.307.500. Con el almuerzo anotado, $3.194.500 y $95.000 suman $3.289.500.
- Al pagar Davivienda, $2.802.500 y $95.000 suman $2.897.500. Al pagar el arriendo, $1.452.500 y $95.000 suman $1.547.500, y todo es de su fondo.
- Marta: $420.000 y $60.000 suman $480.000.

6. AL TERMINAR
- Borra lo que reemplazaste. Cada ventana sigue en su misma página, y las aprobadas siguen aprobadas.
- En "Contexto": en el punto 4, el orden queda "cuánto dinero tiene y dónde está; solo si falta, cuánto falta; Por resolver…", sin "Dónde está tu dinero" más abajo. En el 8, que "Libre" sigue en las cuentas, pero ya no sale en Inicio. En el 9, el verde noche, y en vez de "La barra de abajo flota y el + es redondo y amarillo": "La barra de abajo es verde noche, de borde a borde y sin nada que sobresalga. El dorado dice dónde estás. El + es un círculo crema y solo en Principiante dice Registrar".
- Dime en una lista corta y numerada qué cambiaste y si algo no cuadró. Detente ahí.
```

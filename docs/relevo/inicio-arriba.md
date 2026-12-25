# Mensaje a Claude Design: la parte de arriba de Inicio

> Revisado: 2026-12-25. **Estado: pegado y dibujado. Falta revisarlo completo,** con los tamaños y los "Tócalo", cuando Claude Design termine Fijos. Es un cambio dentro de la ventana 2, Inicio, que ya estaba aprobada.
> **Se pega con** la imagen `inicio-arriba` ([`inicio-arriba.jpg`](estilo/inicio-arriba.jpg)).
> **Ya aprobado por el usuario** (2026-12-25), que lo vio en la copia de prueba: el verde noche, el saludo junto al logo, el ojo al lado de la cifra, y Bancos, Efectivo y el fondo en una sola figura, en vez de "Dónde está tu dinero". Ya está en la app ([ADR 304](../DECISIONS/304-la-portada-de-inicio-verde-noche.md)).
> **De dónde salen las medidas y los casos:** de esa rama, probada en los tres niveles, en claro y en oscuro, a 320, 360, 393 y 430 px y con la letra al 130 %. Ahí Efectivo lleva un billete en su ficha; el lienzo y el resto de la app llevan la moneda, y así va en la imagen.
> **Lo que deja de verse en Inicio:** "Libre" y su barra. La cuenta sigue igual por dentro, y sale al pagar con el fondo y en Fijos.
> **No incluye** la barra de abajo, que va aparte: [`barra-de-abajo.md`](barra-de-abajo.md).

```
Un cambio en la ventana 2, Inicio, en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Ya lo probé en el teléfono y me gustó: queda aprobado. Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 4, 8, 9 y 12. Te adjunto una imagen de cómo se ve en la app.

Cambia solo la parte de arriba. De "Por resolver" hacia abajo todo sigue igual, menos "Dónde está tu dinero": sale de ahí, porque ahora va arriba. No agregues teléfonos: hazlo sobre los mismos, en claro, oscuro, tamaños y "Tócalo".

1. CÓMO QUEDA, DE ARRIBA ABAJO
- El fondo es verde noche: una luz suave que baja de la esquina de arriba a la derecha, radial-gradient(circle 500px at 100% 0%, #25564F, #16423A 40%, #0F3029). Sin la hoja clara que lo cruzaba. Igual en claro y en oscuro, y a toda hora. Los botones verdes no cambian.
- Primer renglón: el logo, el saludo, la lupa y el círculo con la letra. El saludo cambia con la hora: "Buenos días, Laura", "Buenas tardes, Laura" o "Buenas noches, Laura", con el nombre en negrilla. Si no cabe, el nombre baja completo. En los teléfonos claros pon "Buenos días" y en los oscuros, "Buenas noches".
- "Tu dinero disponible" y, debajo, la cifra. Todo alineado a la izquierda, ya no al centro. En Avanzado dice "Disponible", como hoy.
- El ojo va a la derecha de la cifra, no al lado de la lupa.
- Debajo, dónde está ese dinero. Son tres fichas que forman una sola figura, con blanco al 16 % sobre el verde: "Bancos" y "Efectivo" lado a lado y, a lo ancho, "De ese dinero, en tu fondo". Bancos y Efectivo siempre suman la cifra.
- "Bancos" lleva sus logos a la derecha del nombre, de 26, y el valor debajo. "Efectivo", su moneda. En la del fondo, el nombre va a la izquierda y el valor a la derecha.
- Bancos y Efectivo abren Mis cuentas. La del fondo abre Fondo.
- Cierra lo que ya existía: "Te faltan", el plan guardado o, si le alcanza, "Puedes gastar $897.100 después de pagar".
Es igual en los tres niveles. Salen "Libre" con su barra, "Tu fondo" y la frase "De ese dinero, $2.400.000 son de tu fondo".

2. LOS CASOS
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

3. DÓNDE MÁS CAMBIA
- 1 Primera impresión: todo su verde pasa a ser este, y su hoja clara se queda. En "Llegar a Inicio", los cuatro teléfonos llevan la parte de arriba nueva.
- 3 Registrar: Inicio se ve en "Ya guardado, con Deshacer y Anotar otro".
- Todo "Tócalo" que pase por Inicio: los tres de Inicio, y los de Primera impresión, Registrar y Día a día.
- Sistema Finko, en "Piezas": una sola pieza, "La parte de arriba de Inicio", reemplaza a "Dinero para gastar", "Primero lo que tiene", "Libre y fondo" y "Dónde está tu dinero". Las demás de fondo verde toman el verde noche.
- El mapa: a Mis cuentas se llega "Desde Bancos o Efectivo, en Inicio".

4. CÓMO REVISAR
En 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte y ninguna cifra se corta. Las sumas:
- Laura: $3.212.500 y $95.000 suman $3.307.500. Con el almuerzo anotado, $3.194.500 y $95.000 suman $3.289.500.
- Al pagar Davivienda, $2.802.500 y $95.000 suman $2.897.500. Al pagar el arriendo, $1.452.500 y $95.000 suman $1.547.500, y todo es de su fondo.
- Marta: $420.000 y $60.000 suman $480.000.

5. AL TERMINAR
- Borra lo que reemplazaste. Inicio sigue aprobada, en su misma página.
- En "Contexto": en el punto 4, el orden queda "cuánto dinero tiene y dónde está; solo si falta, cuánto falta; Por resolver…", sin "Dónde está tu dinero" más abajo. En el 8, que "Libre" sigue en las cuentas, pero ya no sale en Inicio. En el 9, el verde noche.
- Dime en una lista corta y numerada qué cambiaste y si algo no cuadró. Detente ahí.
```

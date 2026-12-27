# Mensaje a Claude Design: correcciones de Fijos

> Revisado: 2026-12-27, por la cuenta de Linay. **Estado: por pegar.** Fijos quedó dibujado con [su pedido](fijos-en-dos-cuadros.md) y se revisó en el lienzo: los dos cuadros, la portada, los tres niveles, los tamaños, las sumas, y pagar y deshacer en "Tócalo". Esto es lo único que cambia.
> **Se pega con** tres imágenes que tiene Linay: `ficha-logo-y-fecha`, `empresas-y-suscripciones` y `usas-todos-1`.

## Lo que se decidió

1. **Una compra a cuotas va en Deudas, nunca en Fijos** (regla de Linay). Se debe y tiene final. Reemplaza la parte de "pagada aparte" del [ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md), D8, y deja una sola regla con el [243](../DECISIONS/243-cuentale-a-finko-en-cada-apartado.md) y el [244](../DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md). Con tarjeta de crédito sigue adentro de la tarjeta.
2. **Cada pago en su ficha.** Lo escogió Linay entre nueve formas. La lista deja de ser una tarjeta con rayas: cada pago es una ficha y las fichas van juntas, como en el resto de la app. El logo con su fecha debajo llena todo el lado izquierdo, así que los cuadros encajan solos. Descartado: los cuadros sueltos con la fecha pegada, porque las puntas distintas de cada uno no encajaban entre sí. Se probó en 393 y 320 px, con la letra al 130 %, en oscuro, vencido, pagado y en pausa.

3. **Las empresas y suscripciones, en filas de cuatro,** con las categorías como botones arriba y solo la escogida abajo. Lo escogió Linay entre cuatro formas: todo cabe sin bajar. Descartado: todos los grupos en una hoja, fichas con un color por categoría, y "las más usadas" con buscador.
4. **"¿Usas todos estos?" en lugar de "Tus servicios de video".** Idea de Linay ("me encantó esta estrategia"): la persona marca lo que casi no usa y ve cuánto se ahorraría. Finko no le dice cuáles cancelar, porque no sabe cuáles usa.

## Qué cambia en la app, cuando se programe Fijos

- **Las compras a cuotas que ya están en Fijos** no se mueven solas ni se borran: Finko propone pasarlas, con "Deshacer". Ya existe `pasarADeudas()` y conserva lo pagado.
- **"¿Usas todos estos?":** es `htmlVideo()`, en `modules/ui/consejos.js`; hoy lista y suma. Ya existen pausar y deshacer. Falta callar el consejo `video` tres meses (hoy "Ahora no" lo calla siete días) y que el servicio siga contando hasta que la persona marque que ya lo canceló.
- **Los totales:** bajan "Falta pagar" y los conteos de Fijos, y sube "Debes en total". "Puedes gastar" y los avisos de Inicio no deben cambiar: cuentan los dos.
- **Registrar:** `anotar-fijo.js` ofrece "Aparte, al almacén, va en Fijos". Pasa a decir que va en Deudas, también al dictarlo o leer una factura.
- **La ficha del pago** es nueva: va en Fijos y, después, en Deudas. En "Tu semana" y en Calendario el día se queda como está.

## El mensaje

```
Esto reemplaza cualquier mensaje anterior sobre las correcciones de Fijos. Si ya aplicaste una parte, deja lo que esté igual y corrige lo demás.
Fijos quedó muy bien: los dos cuadros, la portada y los tres niveles se quedan como están. Corrige solo lo que sigue, en la página 5, sobre los mismos teléfonos, sin crear otros.
Es este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto" antes de cambiar algo. Te adjunto tres imágenes: ficha-logo-y-fecha, empresas-y-suscripciones y usas-todos-1. Así debe quedar.
Las notas "Cambios" son mías: no las borres ni las muevas.

1. LA NEVERA SALE DE FIJOS
Una compra a cuotas se debe y tiene final: es una deuda. En Fijos solo va lo que vuelve y no se termina, como el arriendo, la luz o Netflix.
- Quita la nevera de todos los teléfonos, en claro y en oscuro, de "Tócalo" y de "Piezas de Fijos".
- Quita también lo que solo servía para ella: la hoja "La nevera, a cuotas", en "Cambiarlo"; "Una compra a cuotas: Finko pregunta", en "Crear uno"; y "Ya terminaron", al final de "Pagados". No las borres del todo: pásalas al punto 14 de "Contexto", en Deudas.
- En "Al límite", si la nevera está entre los ocho pagados, cámbiala por otro pago del mismo valor.

2. CADA PAGO EN SU FICHA
Hoy cada lista es una tarjeta con rayas, con el cuadrito de la fecha a la izquierda y el logo, pequeño, al lado del nombre. Ahora cada pago es una ficha blanca, y las fichas van juntas, como en la imagen.
- Las fichas de una lista forman una sola figura: 4 de separación, 24 de curva en las dos puntas de arriba de la primera y en las dos de abajo de la última, y 5 en todas las demás. Una ficha sola lleva 24 en las cuatro. Sin rayas entre ellas.
- El lado izquierdo de la ficha, 64 de ancho, es el logo de la empresa, o el ícono de la categoría, en un cuadro de 64 por 64, y la fecha pegada debajo, en 14 y negrita, "26 ene". Llegan hasta el borde de la ficha, sin margen y sin puntas propias: los recorta la ficha.
- Si la ficha es más alta, por un nombre largo o por un botón, crece la parte de la fecha y el logo sigue cuadrado. En la última ficha, la fecha va un poco más arriba y a la derecha, para no quedar contra la curva.
- Al lado, con 12 de separación, tres líneas: el nombre, el valor y un solo dato, "En 14 días", "Cada 2 meses" o "El banco lo descuenta solo". La casilla sigue a la derecha, con sus puntas de siempre.
- El color de la fecha: azul claro de Fijos, por pagar; rojo con letra blanca, vencido; gris suave, lo que no está por pagar ahora.
- Va en todas las listas: "También esta semana", "Después, en diciembre" y "Lo que sigue"; en "Este mes no tocan", con la fecha en gris y sin "Vuelve en enero"; y en "En pausa", con la palabra "Pausa" en lugar de la fecha y el botón "Reactivar" debajo del valor.
- "Pagados" también, para que los dos cuadros se vean iguales: la fecha en que se pagó va debajo del logo, en gris, y sale de debajo del nombre. En Avanzado, el % va a la derecha.
- La tarjeta grande con "Ya lo pagué" conserva su franja y su botón. Adentro, el logo con la fecha debajo es un solo cuadro de 62 de ancho, con 18 de curva en las cuatro puntas, sin espacio entre los dos.

3. EL TELÉFONO QUE FALTÓ
En "Crear uno", "El plan del celular quedó en Fijos" todavía muestra Fijos como antes. Déjalo igual a los demás: la portada, los dos cuadros con "Por pagar" abierto y la barra. Las hojas de ese grupo no cambian: van con Registrar.

4. LAS EMPRESAS Y LAS SUSCRIPCIONES, EN FILAS DE CUATRO
Hoy los logos van de a dos y de a tres, en cuadros sueltos, y la hoja queda larga. Ahora van como en la imagen "empresas-y-suscripciones".
- "¿Cuál suscripción es?": arriba, las ocho categorías son botones, en dos filas de cuatro que forman una sola figura: Series, Música, IA y Nube; Programas, Juegos, Aprender y Domicilios. Cada uno lleva su ícono y su nombre; 4 de separación, 20 de curva en las cuatro esquinas de la figura y 6 en las demás puntas. El escogido va en el azul de Fijos, con la letra blanca y en negrita. Abre en Series.
- Abajo, un solo cuadro con la categoría escogida, su nombre completo ("Series, películas y fútbol", "Inteligencia artificial", "Videojuegos", "Domicilios y viajes") y todas sus marcas. Al tocar otra categoría, cambia ese cuadro y nada más. Así no hace falta "más" ni bajar la página.
- Los logos, en filas de cuatro. Si la última no se llena, va centrada. En Series: Netflix, Disney+, Prime Video y HBO Max; YouTube, Win+ Fútbol, Paramount+ y Apple TV+; Crunchyroll y ViX. En Música: Spotify, YouTube Music, Apple Music y Amazon Music; Deezer.
- "¿Qué empresa es?" no lleva categorías: un cuadro con sus logos. Celular son siete: Claro, Movistar, Tigo y ETB; Móvil Éxito, Virgin Mobile y Kalley Móvil. "¿Qué servicio es?" son seis: cuatro y dos. Si alguna vez son más de ocho, siete y, en el último cuadro, "más", con cuántas faltan; al tocarlo se abren ahí mismo.
- Debajo, cerca, "No está aquí".
- El cuadro del logo sigue de 54 por 54. Los nombres, en 13: uno largo baja a un segundo renglón entre palabras, "YouTube" y "Music", y nunca se parte. Si con la letra grande un nombre no cabe, la fila pasa a tres, y las categorías, a dos.
- Las puntas de cada logo, según su lugar: las cuatro esquinas de la figura llevan su punta hacia el centro; los del medio, la curva pareja de 24 %. Si es una sola fila, el primero lleva en punta su lado derecho y el último, su lado izquierdo.
- No cambies "¿Dónde tienes tu dinero?", de Primera impresión.

5. "¿USAS TODOS ESTOS?", EN LUGAR DE "TUS SERVICIOS DE VIDEO"
Es la hoja que abre "Verlos", el consejo de Inicio, en Principiante y en Intermedio. Hoy solo suma. Ahora ayuda a encontrar lo que se paga y no se usa, como en la imagen "usas-todos-1". Son tres momentos:
- Al abrirla: "¿Usas todos estos?". Debajo, "Lo que pagas y casi no usas es un gasto fantasma: se cobra solo y no se nota." y "Marca los que casi no usas". Cada servicio, en su ficha: el logo a la izquierda, el nombre, "$44.900 al mes" y la casilla. Después, "Suman al mes", $115.700, y el botón "Sí, los uso todos", solo con el contorno.
- Al marcar: en lugar de la suma, un cuadro verde claro que cambia con cada casilla. Con Disney+ y HBO Max: "Te ahorrarías", "$70.800 al mes" y "$849.600 en un año". El botón lleno dice "Dejar de pagarlos"; con uno solo marcado, "Dejar de pagarlo". Debajo, "Primero los cancelas en su página. Luego Finko deja de contarlos."
- Al tocar el botón: "Cancélalos en su página". "Finko no puede cancelarlos por ti. Marca cada uno cuando ya lo hayas cancelado." Al marcarlo dice "Ya no cuenta en tus fijos", con "Deshacer". El que falta sigue contando y dice cuándo se cobra: "Se cobra el 20 de enero".
- "Sí, los uso todos" cierra la hoja: "Listo, no te preguntamos en tres meses".
- Finko nunca dice cuáles cancelar, porque no sabe cuáles usa. Si uno se paga cada año, se escribe "$120.000 al año" y suma lo que le toca a cada mes.
- Con el ojo cerrado, los valores van tapados. En Principiante y en Intermedio se ve igual. En Avanzado no sale ese consejo.

6. LAS CLASES DE INGLÉS, EN PAUSA
La hoja solo informa. Ahora ayuda a decidir: "¿Vas a volver?". Debajo de "Reactivar": "Vuelve el 10 de enero y tus fijos de enero suben a $1.923.900". Debajo de "Borrar": "Sale de Fijos. Lo que ya pagaste se queda en Movimientos".

7. LAS SUMAS, SIN LA NEVERA
- Diciembre: por pagar, $1.350.000 en 1 pago. Pagados, $99.000, $44.900, $120.000 y $87.300 son $351.200, en 4 pagos. "Fijos de diciembre": $1.701.200. Las hojas de la portada son 5, con 4 llenas.
- Los % de Avanzado: Gimnasio 6, Netflix 3, Internet 7 y Luz 5. El arriendo, ya pagado, 79.
- Al pagar el arriendo: 0 y 5 pagos, y Pagados suma $1.701.200. El fondo y Bancolombia quedan igual que ahora.
- "Fijos de enero": $1.763.900, en 6 y 0 pagos. Con la factura de EPM guardada: $1.807.900, en 7 y 0 pagos.
- Noviembre, en "Piezas de Fijos": $1.765.800.
- Dos vencidos: 2 y 4 pagos. Faltan $1.405.000.
- El plan del celular: 2 y 4 pagos. Faltan $1.405.000, y su hoja dice "Con este, tus fijos suman $1.756.200 en diciembre".
- "Al límite" sigue en 5 y 8 pagos.
Marta y Elena no cambian.

8. SISTEMA FINKO
Actualiza "Piezas de Fijos", "Las búsquedas que llegan a Fijos", "Movimiento de Fijos" y "Lista de revisión de Fijos" con lo de arriba. En las búsquedas, "Compra a cuotas" lleva a Deudas.

9. PARA "CONTEXTO"
- Regla: una compra a cuotas va en Deudas. Con tarjeta de crédito, adentro de la tarjeta. En Fijos, solo lo que vuelve y no se termina.
- Regla: en una lista de pagos, cada pago es una ficha y las fichas van juntas. El logo con la fecha debajo llena el lado izquierdo. En "Tu semana", en Inicio, y en Calendario, el día se queda como está.
- Punto 14, en Deudas: entra la nevera de Laura, cuota 7 de 12, de $96.500, ya pagada en diciembre. Le faltan 5, que son $482.500, y "Debes en total" pasa de $6.866.000 a $7.348.500. Hay que volver a calcular el plan. Lleva la hoja de la nevera, la pregunta de cómo se paga y "Ya terminaron". Sale "La nevera, en Fijos". Cada deuda, en su ficha, con el logo del banco y la fecha a la izquierda.
- Punto 14, en Registrar: al anotar una compra a cuotas, "Aparte, al almacén" dice "Va en Deudas, con sus cuotas".
- Regla: para escoger una empresa, filas de cuatro. Si hay categorías, son botones arriba y abajo sale solo la escogida.
- Regla para toda la app: Finko ayuda a decidir, no rellena. Donde un dato solo informa, pregunta, deja escoger y muestra el resultado con los números de la persona. Lo demás sobra.
- No cambies Deudas, Registrar ni las demás ventanas ahora.

10. CÓMO REVISAR
En 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro. Ninguna palabra se parte y ninguna cifra se corta. En "Tócalo": paga el arriendo, deshazlo, abre los dos cuadros y los renglones del final, y cambia a enero. Busca "nevera" y "cuota" en la página: no deben salir.

11. AL TERMINAR
Deja el rótulo "Por aprobar". Actualiza "Contexto". Dime en una lista corta y numerada qué cambiaste y qué se repite. Detente ahí.
```

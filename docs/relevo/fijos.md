# Mensaje a Claude Design: Fijos, en una sola página, con los logos al crear un pago

> Revisado: 2026-12-25. **Estado: aprobado el 2026-12-25, con las mejoras 1 a 3 de "Al revisarlo". Ya está programado (ADR 312, PR 150) y por publicar.** Se revisó otra vez con la barra, los logos y las fichas puestas: mismas pantallas, mismas sumas y nada se corta. Al pegarlo, el usuario aprobó Día a día. Es la parte 5 de [`correcciones-del-lienzo.md`](correcciones-del-lienzo.md), y la reemplaza. Va después de [`dia-a-dia.md`](dia-a-dia.md), y los arreglos que salieron de revisarla van en los puntos 1 y 2.
> **Se pega con** las imágenes `hoy-5-fijos`, `logos-de-empresas`, `a-quien-le-debes-claro`, `a-quien-le-debes-oscuro`, `nombres-cortos-en-las-casillas` y `nombre-al-limite`, y el archivo [`logos-de-empresas.txt`](estilo/logos-de-empresas.txt), porque el lienzo no tiene esos logos.
> **Ya aprobado por el usuario:** el estilo y el orden de los logos en una cuadrícula ([`estilo/`](estilo/README.md)). **Pegarlo aprueba una propuesta de Claude:** hoy, en el teléfono, el + de Fijos pide escribir el nombre ("¿Qué suscripción es? Ejemplo: Spotify"), y los logos solo salen en el formulario completo. Con este pedido se escoge el logo y el nombre queda puesto. Sirve a la regla "la persona corrige, no llena".
> **Las casillas de "¿A quién le debes?"** (2026-12-25): el usuario vio que "Almacén o tienda" ocupaba dos renglones, y decidió cuatro opciones, porque el almacén da crédito y la tienda fía. **Lo que propone Claude** y él todavía no confirma: "Otra entidad" en vez de "Otra", que al lado de "Tienda" se lee como otra tienda; y sin los títulos "A una entidad" y "A una persona". La muestra: [`a-quien-le-debes.jpg`](estilo/a-quien-le-debes.jpg).
> **Las formas de contarlo** (2026-12-25): el usuario aprobó el ícono siempre a la misma altura, cuatro casillas donde hoy hay cuatro y, donde hay tres, "Foto o PDF". **Lo que propone Claude:** "Foto" en vez de "Tomar foto" cuando hay cuatro, porque en 360 y 320 px "Tomar foto" se parte. La muestra: [`nombres-cortos.jpg`](estilo/nombres-cortos.jpg).
> **Los casos al límite** (2026-12-25): el usuario pidió mirar qué pasa con un nombre larguísimo pegado o un valor exagerado al lado del ojo, en todas las pantallas. La regla completa está en [`contexto/telefonos.md`](../contexto/telefonos.md) y en el texto va resumida, con los mismos datos de prueba para todas las ventanas. Probado en los "Tócalo" y en la app: lo que falló en el lienzo va en el punto 1; lo que fallaba en la app ya se arregló ([ADR 306](../DECISIONS/306-los-casos-al-limite.md)). La muestra: [`nombre-al-limite.jpg`](estilo/nombre-al-limite.jpg).
> **Lo de Inicio** (el nombre pegado y el saludo cortado) pasó a [`inicio-arriba.md`](inicio-arriba.md), que cambia esa parte.
> **De dónde salió:** la página de Fijos tiene más de cien teléfonos en el estilo anterior. Quedan 34 por tema. Lo que no lleva teléfono propio se ve en los "Tócalo" y en "Piezas de Fijos".
> **Lo que se corrigió al comparar con la app:** lo que descuenta el banco se confirma con un toque ([ADR 277](../DECISIONS/277-fijos-se-pagan-contandolo.md), alternativas); la factura que entra por el + deja sus valores sin pagar ([298](../DECISIONS/298-el-mas-solo-registra.md) D3); faltaban el contrato del arriendo ([297](../DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md)), los vencidos con varios pagos sin marcar (277 D9), "Ya terminaron" y "Ver todos los datos". `hoy-5-fijos` se sacó otra vez, con la nevera en su cuota y las clases en pausa: ahora da las mismas cifras del lienzo.
> **Al programar:** el paso de los logos va en `modules/ui/mano*.js`, antes del formulario, con `marcasDeCategoriaAgenda()`. Las empresas de luz, agua y gas necesitan decir qué servicio prestan: hoy las 16 llevan la misma etiqueta. Tres textos de la app prometen un aviso y se cambian: "Finko te lo recuerda antes" (`fijo-vista.js` y la sección vacía de `views/fijos.js`) y "te avisamos" (`recibo-fijo.js`). La sección vacía de hoy trae seis atajos: quedan solo el texto y el botón ([289](../DECISIONS/289-la-seccion-no-repite-el-mas.md)).
> **Al programar las formas de contarlo** (`modules/ui/anotar-seccion.js`, `FORMAS` y `SECCIONES`; `.ano-forma`, en `styles/mano.css`): cambian los textos y el alto del ícono, que deja de ir centrado. "Foto o PDF" ya abre la hoja `archivo`, con "Tomar la foto" (`#anotar-camara`, que pide la cámara) y "Una foto guardada o un PDF" (`#anotar-archivo`). Comprobado en la app, en Fijos y Deudas y en los tres niveles: sale cada una por aparte, así que no depende del selector del teléfono, que en algunos Android ya no ofrece la cámara. Falta verlo en un iPhone y en un Android de verdad.
> **Al programar "¿A quién le debes?"** (`CLASES.aQuien` y `GRUPOS_DE_CLASES`, en `modules/ui/mano-tipos.js`): nada cambia de esquema. **Almacén** es lo que hoy guarda "Almacén o tienda": `deuda-entidad` con la categoría `Compra a cuotas`; lo ya guardado queda igual. **Tienda** es `deuda-personal` con la categoría `Fiado`, que ya existe ([ADR 015](../DECISIONS/015-categorias-de-deuda-dos-dimensiones.md), decisión 6) y ya es donde queda "me fiaron 45 mil en la tienda". Hoy el mismo fiado, hecho con la casilla, queda como crédito: pide su interés ("Falta su interés") y deja a "Ver mi plan" sin comparar. Con `Fiado` no pide nada. Hay que enseñarle `tienda` a `enUnaFecha()`, `deLaAnotacion()` y `_VIVOS.abono` (`mano-datos.js`), y a `deudas()` (`mano-guardar.js`), que hoy solo miran si es `persona`. "Cuotas que faltan" ya se guarda (`cuotasRestantes`), pero el + no la pide; y el interés no deja decir "No tiene", así que una compra sin interés queda como dato que falta.
> **Al revisarlo** (2026-12-25): cumple lo pedido y las sumas cuadran. Se corrige al programar, sin dibujarlo otra vez, y se le cuenta a Claude Design en [`igual-a-la-app.md`](igual-a-la-app.md):
> 1. "Ya tienes Arriendo en Fijos" queda detrás del botón, con el teclado abierto: solo se ve "Crear otro", sin saber por qué. Va debajo del nombre.
> 2. "¿Cuándo se paga?": "Año" queda solo en un renglón. Las siete opciones van 2, 3 y 2, como una sola figura. También los meses y los años del contrato.
> 3. "Quedó en Fijos" dice "Plan del celular, $55.000" en un renglón: son dos datos, van en dos. La explicación de "Pausaste el gimnasio" ocupa tres: se acorta.
> 4. (Las que siguen son detalles que encontró Claude.) En el formulario de una deuda la ficha dice "Un banco" y su casilla, "Banco": queda "Banco" (`ficha`, en `CLASES.aQuien`).
> 5. "¿Cuál suscripción es?" casi toca la × en 393 px: revisarlo en 320 px y con la letra al 130 %, que el lienzo no muestra.
> 6. 16 empresas no tienen logo en la app, como Roblox: van con sus iniciales sobre su color.
> 7. Decidido por el usuario después de aprobarla: lo vencido lleva la franja roja de Inicio y los botones, el color de Fijos ([DISENO](../DISENO.md), sección 5).
> 8. También después de aprobarla: **los logos, con un solo aspecto** ([cómo son](estilo/README.md#parejos-centrados-y-con-brillo)): del mismo peso, centrados a la vista y con las mismas luces, en los tonos de cada marca. En el dibujo salieron al 100 % de su cuadro y casi tocaban las esquinas. El nombre va en una sola línea: el renglón se abre parejo lo que haga falta. Las tarjetas de los grupos forman una sola figura, y las listas son fichas juntas, no renglones con una línea. La imagen y el archivo de los logos ya son los nuevos. Se programa con Fijos y vale para toda la app.
> 9. **Cada servicio, en el grupo de lo que presta** ([la tabla](estilo/README.md#en-una-cuadrícula)). Cambia el punto 4 de abajo: "Internet y TV del hogar", con DirecTV y Starlink; "Celular", con los siete operadores; "Series, películas y fútbol"; y "Domicilios y viajes", con Rappi y Uber.
> 10. **Los más usados primero** ([la regla y el orden](estilo/README.md#los-más-usados-primero)), porque los grupos se sentían llenos. En "¿Cuál suscripción es?", Series muestra cinco y "5 más", y de Inteligencia artificial en adelante son desplegables. También reemplaza "Nube, al lado de Programas" del punto 4. "Celular" y "Internet y TV del hogar" van completos.

```
Día a día quedó muy bien. Queda aprobada, con los arreglos de los puntos 1 y 2.

Sigue la ventana 5, Fijos, en este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Antes de cambiar algo, lee "Contexto", en Sistema Finko, sobre todo los puntos 6, 9, 10, 11, 12 y 14. Te adjunto seis imágenes (la app de hoy, para la fila "Hoy"; los logos en las listas y en las cuadrículas; "¿A quién le debes?", en claro y en oscuro; los nombres cortos de las casillas; y un nombre al límite, antes y después) y un archivo con los logos de las empresas.

1. LOS CASOS AL LÍMITE, EN TODAS LAS VENTANAS
Alguien va a pegar un nombre larguísimo o a escribir un valor exagerado, y Finko se tiene que ver bien igual. Súmalo al punto 11 de "Contexto", como regla de todas las ventanas:
- Un nombre que escribe la persona tiene hasta 60 letras. Se ve completo, como en la imagen: baja los renglones que necesite, sin "…". Si viene pegado, sin espacios, se parte al llegar al borde. Es la única palabra que se puede partir.
- Un nombre nunca tapa ni empuja la cifra, el botón ni el ojo. Si no caben en el mismo renglón, la cifra baja al suyo.
- Una ficha con un nombre así ocupa todo el renglón y crece hacia abajo.
- Un valor tiene hasta 12 cifras: $999.999.999.999. La cifra grande se achica hasta caber en un renglón, sin tocar el ojo ni el borde, y no baja de 28. En una pieza conserva su tamaño: si no cabe, la pieza ocupa todo el ancho.
- Una barra nunca se sale, aunque el límite se haya pasado por mucho. Menos de 1 % dice "menos del 1 %".
- Una lista se revisa vacía, con una sola cosa y con treinta. También un nombre de una letra, uno con emojis, uno vacío ("Sin nombre") y un valor de $0.

Los datos de prueba son siempre los mismos: "supermercadolaeconomiadelbarriosanantoniodepaduasucursal2026", "Mantenimiento general de la motocicleta de mi hermana mayor" y un total de $999.999.999.999. Las sumas también cuadran ahí.
Cada ventana lleva un solo teléfono "Al límite", en sus casos especiales, en 360 px y con la letra al 130 %. En Primera impresión, Inicio, Registrar y Día a día ya existe, con textos y cifras largas: cámbiale el nombre y los datos, si no los tiene ya, sin agregar otro.

Lo que se dañó al probarlo en los "Tócalo":
- En Día a día, el nombre pegado se sale de la pantalla y pasa por encima de su valor, en la lista y en el recibo.
- Si la pieza más grande de Día a día se pasó de su límite, "Te pasaste" sale con la cifra enorme. Va del mismo tamaño que en las demás piezas.
- El teclado del dinero solo deja escribir 9 cifras. Son 12.

2. TRES ARREGLOS EN LO YA DIBUJADO
- Primera impresión, en 430 px: con tres lugares ya puestos, las casillas crecen hasta 152 de alto. Miden lo mismo que en 360, y el espacio que sobra queda abajo.
- Registrar, el teclado: el mercado de Marta, de $112.300, dice "Hoy", pero en Día a día es del "Sábado 19". Queda "Sábado 19".
- Día a día: al corregir un gasto también se ve qué cambió, con "Deshacer", como al borrarlo. "Corregiste Almuerzo de trabajo" y, debajo, "Nequi queda en $353.500", si pasa de $22.000 a $11.000.

3. FIJOS, EN UNA SOLA PÁGINA
Responde una pregunta: ¿qué me falta pagar? Aquí va lo que vuelve con fecha: arriendo, servicios, suscripciones. En esta ventana se paga, se corrige y se pausa. Lo que se compra cuando se necesita va en Día a día.
Hoy son más de cien teléfonos. Quiero abrir la página y entenderla: la tabla de cinco filas del punto 12, en el estilo aprobado y con el color y el degradado de Fijos.
La forma de usarla, los textos y las cifras no cambian, salvo lo que pido abajo. Los mismos datos de Laura y Marta, el martes 22 de diciembre.
Las filas de tema claro y tema oscuro llevan estos ocho grupos:

A. Los tres niveles, con Laura: Principiante, Intermedio y Avanzado.
B. Pagar: el arriendo por dentro; "Este pago usa tu fondo"; todo pagado, con "Deshacer"; la luz de enero, "Cuánto llegó", con el teclado que hace cuentas; la luz por dentro, ya pagada, con sus últimos tres meses.
C. Crear uno: "¿Cuál suscripción es?"; "¿Qué servicio es?"; "¿Qué empresa es?"; el plan del celular, que quedó en Fijos; una compra a cuotas, "¿Cómo la pagas?".
D. Cambiarlo: "Cómo es este pago"; "¿Cuándo se paga?", con el agua cada 2 meses; la nevera por dentro, cuota 7 de 12; "¿En qué mes empezó tu contrato?", del arriendo; las clases de inglés, en pausa.
E. Una factura con luz, agua y gas: lo que trae y cómo guardarla; repartida en tres; ya guardada en Fijos; el mensaje del banco, que solo trae el total.
F. Lo que llega de otra ventana: "Tus servicios de video", desde "Verlos" en Inicio; "Pasar a Fijos", desde un gasto, con lo que cambia; ya en Fijos, con "Deshacer"; "Era solo esta vez", que lo devuelve a Día a día.
G. Cuando cobran en dólares, con Marta: Netflix por pagar, con su estimado; "¿Cuánto te cobraron?"; ya pagado, por dentro.
H. Casos especiales: la sección vacía; dos vencidos; "Al límite", con trece pagos y los datos de prueba del punto 1; los montos ocultos; no se guardó el pago.

- Fila Tamaños: Avanzado, que es el que más datos muestra, en 320, 360, 393 y 430 px.
- Fila Para tocar, tres: "Los pagos fijos de Laura", que paga, crea, corrige, pausa y cambia de mes; "Una factura con luz, agua y gas"; y "Marta paga Netflix, que se cobra en dólares". El de "Paga la luz" se une al primero.
- Lo que ya está en 3 Registrar no se repite aquí: el + de Fijos, "Pagué la luz", la foto y el mensaje de un solo pago. Las hojas para cambiar la cuenta o la fecha se ven en los "Tócalo".

4. AL CREAR, SE ESCOGE EN VEZ DE ESCRIBIR
Hoy el + de Fijos pregunta "¿Qué quieres crear?" y después hay que escribir el nombre. Ahora el segundo paso muestra las opciones: un toque, y el formulario se abre con el nombre, el logo y lo que Finko ya sabe. Son dos pasos antes del formulario, nunca más.
- Suscripción: "¿Cuál suscripción es?", una sola página que baja. Une "¿Cuál plataforma?" y "¿Cuál servicio?", las dos de la imagen. Series y películas, 10. Música, 5. Inteligencia artificial, 3. Nube, 2, al lado de Programas, 2. Videojuegos, 3. Aprender, 2, al lado de Domicilios, 1.
- Servicio: "¿Qué servicio es?", con los íconos de Finko: Luz, Agua, Gas, Internet, Celular y Televisión. La luz, el agua y el gas entran con "Cambia cada mes" ya marcado.
- Otro pago: "¿Qué pagas?", igual, con Administración, Colegio, Gimnasio, Seguro, Prepagada y A cuotas. El formulario dice el nombre completo: "Medicina prepagada", "Compra a cuotas". Se ve en el "Tócalo".
- Arriendo abre directo el formulario, con ese nombre puesto.
- "¿Qué empresa es?" no es un paso: es una ficha del formulario, opcional, para que el pago muestre su logo. Dibújala con el celular: Operadores (Claro, Movistar, Tigo y ETB) y Operadores virtuales (Móvil Éxito, Virgin Mobile y Kalley Móvil). Con la luz, el agua o el gas salen solo las empresas de ese servicio.
- "No está aquí", al final y en su propio renglón, abre el formulario para escribir el nombre.
- Los logos y los íconos van como en la imagen: cada grupo centrado y ninguno solo en su renglón. Cinco: 3 y 2. Seis: 3 y 3. Siete: 2, 3 y 2. Ocho: 4 y 4. Diez: 3, 4 y 3. Donde no caben cuatro nombres, diez van 2, 3, 3 y 2.
- Las esquinas del grupo llevan una sola punta, hacia el centro. Los que sobresalen a los lados van redondos por fuera y en punta hacia adentro. Si el punto 9 de "Contexto" dice otra cosa, corrígelo así.
- El arte está en el archivo: úsalo tal cual. Si una empresa no tiene logo, van sus iniciales sobre su color.
- Al guardar, el logo sigue en la lista, en el pago por dentro y en Inicio.
El "Tócalo" de 3 Registrar pasa por estos mismos pasos.

5. LOS NOMBRES DE LAS CASILLAS, EN REGISTRAR
Dos reglas para todo el lienzo, en toda casilla con ícono o con logo. Son para los nombres que pone Finko; los que escribe la persona siguen el punto 1. Súmalas al punto 10 de "Contexto":
- El nombre va en un solo renglón. Si no cabe, se busca uno más corto y la explicación pasa a la pantalla siguiente. Nunca se achica la letra. El nombre de una marca no se cambia.
- El ícono siempre está a la misma altura. Se mide desde arriba: 12, el ícono, 5 y el nombre. Si un nombre baja a un segundo renglón, el texto crece hacia abajo y todas las casillas de ese renglón crecen igual, pero ningún ícono se mueve. Se ve al final de la imagen.
Con la letra al 130 % o en 320 px, si una palabra sola no cabe, cuatro casillas pasan a dos y dos, y una cuadrícula de seis, a dos por renglón. Tres siguen en su renglón.

"¿A quién le debes?", como en la imagen
- Cuatro opciones, dos y dos, como en "¿Qué quieres crear?": Banco y Almacén arriba; Tienda y Otra entidad debajo. Cierra "Una persona", a lo ancho, con "Familia, amigos o vecinos". Las cinco forman una sola figura, y salen los títulos "A una entidad" y "A una persona". En 320 px queda igual, sin pasar a una columna.
- Almacén es un crédito: "¿En qué almacén?" y, en "¿Cómo la pagas?", la cuota de cada mes, las cuotas que faltan, el día de pago y el interés, que puede decir "No tiene". Debajo dice cuándo termina. Lleva la bolsa de compras.
- Tienda es un fiado: "¿En qué tienda?", cuánto debe y cuándo piensa pagarlo, o "Sin fecha". No pregunta cuotas ni interés: "Es fiado: sin cuotas ni interés". Lleva el ícono de la tienda.
- Si le vuelven a fiar en la misma tienda, Finko ofrece sumarlo a lo que ya debe.
- Si escribe o dice "me fiaron 45 mil en la tienda", queda como Tienda. "Saqué una nevera a cuotas en el almacén" queda como Almacén. Suma los dos ejemplos.
- Dibuja los dos formularios en "Llenar a mano": son teléfonos nuevos.

Las demás casillas
- Las formas de contarlo, como en la imagen. Donde hay cuatro, en Día a día: "Hablar", "Foto", "Archivo" y "Mensaje". Donde hay tres, "Foto o PDF" une la cámara y el archivo: en Fijos, "Foto o PDF", "Hablar" y "Mensaje"; en Deudas y en las demás secciones, "Hablar", "Foto o PDF" y "Mensaje". Donde hay dos, como en Apunte rápido, "Hablar" y "Tomar foto" siguen igual.
- "Foto o PDF" abre la hoja que ya existe, con las dos opciones a la vista: "Tomar la foto" y escoger una foto guardada o un PDF. No depende de lo que ofrezca cada teléfono.
- El lector de pantalla dice el nombre corto y lo que hace: "Foto: tomarla ahora", "Archivo: subir una foto o un PDF", "Foto o PDF de la factura", "Mensaje: pegar el del banco".
- En el fondo, "¿Para cuántos meses?" pasa a "Meses" y su valor, a "3". Cuánto suman ya lo dice la línea de abajo.
Cámbialo sobre los mismos teléfonos de 3 Registrar: claro, oscuro, tamaños y "Tócalo".

6. QUÉ CORREGIR EN FIJOS
Lo que dice
- Finko no puede avisar si está cerrado. Salen "Te avisamos el viernes, un día antes", "No se suma ni te avisamos" y "No te avisamos hasta que lo reactives". Queda "Lo verás en Inicio unos días antes" y, en pausa, "No se suma ni sale en Inicio". También en la ayuda de "?".
- Sale "Ya está descontado de lo que puedes gastar".
- Lo que descuenta el banco lo confirma la persona, porque Finko no está conectado al banco. Antes de la fecha no lleva botón: "El banco lo descuenta solo" y, debajo, "Ese día lo confirmas con un toque". Ese día, el botón dice "Ya lo descontaron". Cambia "Finko lo anota ese día, sin que hagas nada".
- Lo vencido va de primero, con el título "Vencido", y es lo único en rojo. Si el mismo pago lleva varios meses, sale una sola vez: "3 pagos sin marcar" y, debajo, "Este es el más viejo".
- Cada dato en su línea y sin punto final: "Cada 2 meses" y, debajo, "Vuelve en enero"; "En 2 días" y, debajo, "El banco lo descuenta solo". Una explicación sí lleva punto.

Lo que falta
- El arriendo por dentro lleva la ficha "Contrato: cada 26 de junio". Al tocarla, pregunta el mes y el año en que empezó, y si es "Para vivir" o "Local u oficina". Debajo dice "Se cumple cada 26 de junio. Desde ahí puede subir una vez al año."
- En "Piezas de Por resolver", de Sistema Finko, agrega el aviso de Inicio que sale de ahí: "Tu arriendo puede subir hasta $1.418.850" y, debajo, "Desde el 30 de diciembre", con "Otro valor" y "Actualizar". No cambies los teléfonos de Inicio: a Laura todavía no le toca.
- En "Corregir", desde Intermedio, debajo del nombre y el valor sigue "Ver todos los datos", solo con texto. Abre el formulario completo.
- Al final de la lista, "Ya terminaron": lo que tuvo un último pago, como una compra a cuotas que acabó. Va en "Piezas de Fijos".
- "Tus servicios de video", de Elena: Netflix $44.900, Disney+ $38.900 y HBO Max $31.900. Suman $115.700 al mes. Tocar uno abre ese pago, donde puede pausarlo.

Las formas
- El cuadro con el día sigue la tabla de los íconos, según cuántos hay en cada lista. El botón redondo con ✓, a la derecha, pasa a ser la casilla de marcar, en espejo.
- El logo de la empresa sigue delante del nombre, sin cuadro blanco: la fecha conserva su lugar, porque dice qué pagar primero.
- Las hojas del mes, arriba, forman una sola figura, como un renglón de la cuadrícula: la primera redonda a la izquierda, la última a la derecha y las demás suaves. Con más de ocho van pequeñas y sin ✓.
- Lo que está en pausa conserva su borde punteado.
- Con los montos ocultos tampoco se ven los porcentajes de Avanzado: la proporción también es un dato.
- La sección vacía lleva una frase y un botón, "Agregar un pago fijo", que abre el + de Fijos, el que ya dibujaste en Registrar.

La factura con varios servicios
- Una factura que entra por el + no paga nada: deja cuánto llegó de cada servicio. "Queda pagada" pasa a "Queda su valor", y el botón dice "Guardar los valores". Debajo: "Quedan sus valores en Fijos, sin pagar" y "Cuando los pagues, los marcas ahí".
- El mensaje del banco sí dice que se pagó: ahí sigue "Guardar los 3 pagos".

Otra moneda
- "Me lo cobran en otra moneda" sale desde Intermedio. En Principiante, solo a quien ya la usa, como Marta.

7. CÓMO REVISAR
Claro y oscuro, en 320, 360, 393 y 430 px, y con la letra al 130 %. Ninguna palabra se parte, ninguna cifra se corta y lo que se toca mide 44 o más, también los días del calendario en 320.
En el "Tócalo", crea un pago con cada nombre de prueba y con el valor de 12 cifras; míralo en la lista, ábrelo, págalo y oculta los montos. Nada se sale, se monta ni empuja un botón.
Revisa que las sumas cuadren:
- Diciembre: $1.350.000 por pagar y $447.700 pagados suman $1.797.700. Enero: $1.860.400, con la luz cerca de $89.000 y el agua cerca de $61.000.
- Si paga el arriendo, salen $907.500 de lo libre y $442.500 del fondo, que queda en $1.957.500. Bancolombia queda en $1.520.000.
- La luz de enero es una sola y vale $95.000, como en Registrar. Al pagarla quedan $1.771.400 por pagar, y Nequi en $247.500.
- La factura: luz $95.000, agua $61.000 y gas $38.000 suman $194.000. Con sus valores guardados, enero queda en $1.904.400, con 8 pagos. Con el mensaje del banco quedan pagados los tres: faltan $1.710.400, y Bancolombia queda en $2.676.000.
- Con el plan del celular, de $55.000, faltan $1.405.000 y van 5 de 7 pagados.
- Las deudas nuevas de Laura: con el almacén, de $900.000 en 6 cuotas de $150.000, que termina en junio de 2027, en total debe $7.766.000. Con el fiado de $45.000, $6.911.000. Cada una se cuenta sin la otra.

8. AL TERMINAR
- Borra los tableros viejos de Fijos y deja la página con el rótulo "Por aprobar". Día a día sigue aprobada.
- Actualiza sus piezas, su movimiento, las búsquedas que llegan a Fijos y su lista de revisión en Sistema Finko.
- En "Contexto": Día a día aprobada y Fijos en el punto 13; los casos al límite en el 11; en el punto 6, que en Fijos se escoge el logo en vez de escribir y que lo que descuenta el banco se confirma con un toque; y saca del punto 14 lo que ya aplicaste. Anota en el 14, para 6 Deudas: lo fiado en una tienda dice "Sin interés" y nunca sale como un dato que falta.
- Dime en una lista corta y numerada qué decidiste, qué cambia en las demás ventanas y qué se repite en otra, sobre todo en Inicio, Registrar y Deudas.
Detente ahí: no empieces Deudas.
```

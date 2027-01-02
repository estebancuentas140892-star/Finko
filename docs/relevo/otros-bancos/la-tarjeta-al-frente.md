# Dónde está tu dinero: las tarjetas que se voltean

> Lo que Astrid escogió para la lista que abre "Otro lugar", y la idea de que reemplace la pantalla de los seis lugares.
> Muestra para tocar: [`la-tarjeta-al-frente.html`](la-tarjeta-al-frente.html). No está en la app ni en el lienzo.
> Revisado: 2027-01-02.

![Una sola pantalla: de día y de noche, con los colores aprobados y la billetera](una-sola-pantalla.jpg)

## Lo que decidió Astrid, 2027-01-02

- **"De pie":** una tarjeta grande y parada al frente, los vecinos con su logo a los lados y "Ver todos". Se toca, se acuesta, se voltea y ahí mismo se escribe el valor. Reemplaza a la que escogió Esteban ese día ([README](https://github.com/estebancuentas140892-star/finko/blob/main/docs/relevo/otros-bancos/README.md)).
- **Sin la fila de logos** de abajo y **sin la barra "Tengo dinero aquí".** En su lugar, "¿Cuánto tienes?" grabado en la tarjeta; ya anotada, su valor con un visto.
- **Descartado:** la billetera (parece de computador), el abanico, el mazo, el carrete, la ronda, el logo solo, el fondo del color del banco y sin caja.
- **Una sola pantalla:** "me gustó mucho". Se lee como que reemplaza la de los seis lugares.
- **Los colores aprobados en Mis cuentas** ([tarjeta mate](https://github.com/estebancuentas140892-star/finko/blob/main/docs/relevo/tarjetas-ideas/README.md)), sin el brillo que se movía: molestaba a la vista.
- **Efectivo es nuestra billetera, con nuestros billetes,** pero más real: parecía "una caricatura en medio de algo real". Una tarjeta verde, una billetera lisa y un fajo no le gustaron. Ahora el cuero tiene grano y luz, el surco es fino, los billetes van sin margen blanco, doblez ni hilo, y la silueta es la de una tarjeta. Astrid se quedó con el cuero café. Al anotar, los billetes suben. Dibujo: [`efectivo-cuero.mjs`](billete/efectivo-cuero.mjs). En Mis cuentas habría que llevarla igual, en su turno.
- **Los logos de los lados respiran:** la tarjeta del frente es un poco más angosta y cada vecino muestra su logo completo, con espacio a ambos lados, como en el celular pequeño.

- **La billetera 2 (cuero café) le gustó mucho,** pero el espacio sobre "Efectivo" se veía estirado. **Astrid escogió "Las dos cosas"** (2027-01-02): el bolsillo baja, hay cuatro billetes y el respaldo empieza más abajo. Ya está en la muestra.

![La billetera sin el espacio estirado](billetera-sin-estirar.jpg)

- **Todos los logos del mismo tamaño,** con el nombre largo o corto: el nombre tiene siempre sitio para dos renglones y el logo va entre el chip y ese sitio, sin tocar ninguno. Un nombre que aun así no cabe baja de letra. Astrid pidió que no se monten en el chip ni cambien de tamaño.

![Efectivo: la de antes y tres formas](efectivo-cuero.jpg)

![Todos los logos iguales](logos-iguales.jpg)

- **Sin "Cambiar de lugar":** no le convence. Mientras se escribe, los vecinos se asoman a los lados; tocarlos o deslizar lleva a ese lugar, listo para escribir, y lo escrito queda guardado. Falta su visto.

- **La pregunta va arriba,** sobre el paisaje: "¿Cuánto tienes en" y el nombre en grande, hasta en dos renglones. En la tarjeta, el logo y el valor. Astrid lo pidió porque un nombre largo se montaba sobre la cifra.
- **Volver a las tarjetas:** solo tocando la tarjeta no se adivina. La tecla grande siempre saca de ahí: "Volver" sin valor, "Listo" con valor. También sirven la flecha, tocar el paisaje y tocar la tarjeta; lo escrito queda guardado. Falta su visto.

![La pregunta arriba, el logo en la tarjeta y la tecla que cambia](pregunta-arriba.jpg)

- **Una cuenta en $0 también se anota:** lo preguntó Astrid, y no se podía. Sin escribir, el cero va tenue y la tecla dice "Volver"; al tocar "0" queda firme y la tecla pasa a "Listo". La tarjeta guarda "$0" con su visto.

![Una cuenta en $0](valor-en-cero.jpg)

- **Sin Tino, propuesto:** Astrid dijo que acá ya no cumple ninguna función y preguntó si se adapta o se quita. Claude recomienda quitarlo: las tarjetas y las teclas crecen. Falta que escoja. Con el que ya existe, apoyado en la tarjeta, quita ese espacio y tapa el paisaje.

![La de antes, sin Tino y con Tino adaptado](con-y-sin-tino.jpg)

## Una sola pantalla

1. Las tarjetas traen todos los lugares, primero los más usados, y "Otro lugar" de última.
2. Al dar "Listo", la tarjeta vuelve con su valor y pasa sola a la que sigue sin anotar.
3. Abajo, "En total tienes", "Ver todos" y "Continuar". Sin nada anotado, "Lo hago después".
4. "Ver todos" muestra todos los logos, con el valor de los anotados. Tocar uno anotado lo corrige.

- Cambia lo publicado: [ADR 409](https://github.com/estebancuentas140892-star/finko/blob/main/docs/DECISIONS/409-anota-donde-esta-tu-dinero-en-la-app.md), y los lugares de Inicio si se quiere igual (410).
- **Las teclas** son las de la app ([ADR 387](../../DECISIONS/387-el-teclado-hace-cuentas.md)): suman, restan, multiplican, dividen y sacan porcentajes. "Borrar" es una tecla más y "Listo" va en verde claro. La cuenta se ve en la tarjeta.
- **Ojo:** "¿Cómo te llamas?" ya dice "¡Mucho gusto, Laura!" (Astrid lo escogió el 2027-01-02, PR 402, y está en el lienzo). Propuesta: acá, al empezar, queda solo la pregunta. Falta que Astrid decida. Antes de guardar en el lienzo, leer de nuevo su índice: cambió.
- **Sigue:** que Astrid la pruebe hasta quedar del todo satisfecha. Solo entonces va al lienzo ("Agregar otro lugar"); nadie le pide la aprobación.

## Los demás casos

![Nombre, quitar, letra grande y acostado](los-demas-casos.jpg)

- **Otro lugar:** se voltea y pregunta "¿Cómo se llama?"; después, cuánto hay. Queda con su inicial y un color propio, y nace otra tarjeta vacía de "Otro lugar". "Cambiar el nombre", con su lápiz, lo corrige.
- **Si escribe un banco que ya tiene tarjeta,** se abre esa: no quedan dos iguales.
- **Quitar:** al borrar todo el valor de un lugar anotado, "Listo" pasa a "Quitar", en rojo. Sale "Quitaste Nequi" con "Deshacer".
- **Letra al 130 %, celular de 360 x 640 y acostado:** dibujados y probados, de día y de noche.
- **Sin probar:** un celular de verdad, lector de pantalla y el teclado real del teléfono (en la muestra es un dibujo).

## Propuesta en la muestra, sin su visto (2027-01-02)

- Las tarjetas de los lados que ya tienen valor llevan un chulo.
- Tocar "En total tienes" abre "Lo que llevas anotado": tocar un renglón lo corrige, la caneca lo quita y se puede deshacer.
- La primera vez, sin nada anotado, las tarjetas dan un empujoncito para que se note que se deslizan. Una sola vez, y nunca con movimiento reducido.
- El saludo y la pregunta van centrados en el cielo, en el mismo sitio con una o dos líneas.
- "Ver todos" (y lo anotado) sube hasta la pregunta, con los lugares de a tres y más grandes. Lo propuso Astrid. Acostado queda como estaba.

![Lo anotado](lo-anotado.jpg)

![Ver todos](ver-todos.jpg)

- Acostado, al escribir: el monto arriba, los números debajo y, a la derecha, los signos, Borrar y Listo. Lo pidió Astrid. No se ven las tarjetas vecinas: se vuelve para escoger otra. El teclado es el mismo de toda la app (ADR 387): al programarlo se decide si acostado cambia en todas partes.

![Acostado: antes y propuesta](acostado.jpg)
- Regla de Astrid (2027-01-02): en cada ventana todo respira, con sangrado a los lados; nada pegado a un borde. Al escribir se dio más aire a la pregunta, a la tarjeta y a las teclas; acostado, 14 de margen en todo y el logo a 22.

![Márgenes al escribir](margenes.jpg)

**Después, el 2 de enero (en la muestra, sin su visto):**

- El aviso de Deshacer es el de la app (ADR 391): del color del lugar, con su logo y cuánto tenía.
- "Otro lugar" usa el teclado del celular. La tarjeta dice "Escribe el nombre"; los ejemplos para tocar se quitaron a pedido suyo. El teclado de letras inventado se quitó.
- Acostado: los lugares bajan y no chocan con Volver. A la derecha, en orden: pregunta, total, "Ver tarjetas" y "Continuar".
- Lo que se crea en "Otro lugar" es un bolsillo de cuero como el del efectivo, de su color, con su inicial asomando.
- Al escribir el nombre no hay "Volver" (ya está la flecha): solo "Seguir", apagado mientras esté vacío.
- Regla suya: nada de líneas para señalar o separar. La casilla del nombre va hundida, sin borde.
- Acostado, en el lienzo desde el 2 de enero (pedido suyo): monto arriba, números debajo, signos con "Borrar" y "Listo" a la derecha (acostado.jpg; el estilo usado, acostado-lienzo.css). La app todavía no lo tiene.
- Pidió más identidad de Finko en el aviso de Deshacer: tres opciones en aviso-tres.html (recomendada, la 2). Falta que escoja. Cambiarlo afecta el aviso de toda la app (ADR 391).
- Del aviso le gusta la billetera, sin botón en forma de píldora. Segunda ronda en aviso-tres.html (recomendada, la 1: el bolsillo es el botón). Falta que escoja.
- Le quedó gustando la 2 (franja), con algo de la 3 (esquina). Tercera ronda en aviso-tres.html, opciones 4 a 7 (recomendada, la 5). Falta que escoja.
- Escogió el camino de la 5. Reacomodada: el valor en grande, "Deshacer" (no "Devolverla") y en plata, porque el verde es para avanzar. Falta su visto.
- No le gustó la plata blanca. Los colores por función ya existen (ADR 350); aviso con plata oscura sobre fondo claro y clara sobre oscuro. Falta su visto. Pendiente: "Continuar" y "Listo" de la muestra van en verde claro, no en esmeralda (que pidió antes ese Listo).
- Aviso con paisaje y grano de Finko; el nombre largo baja de renglón sin chocar con la X y un valor enorme se achica. Probado a 320 y 360. Falta su visto.
- Sobre la ventana con montañas, el paisaje del aviso se pierde. Recomendado: el aviso sin paisaje (aviso-sobre-ventana.jpg, opción 2). Falta que escoja.
- Escogió el aviso CON paisaje. Se quitó el brillo blanco de los bordes (nada de líneas).
- 2027-01-02: Astrid lo aprobó en el chat y pidió el lienzo. Ya está en "Toda la app · Los avisos". Los otros cuatro avisos siguen con la forma anterior.
- 2027-01-02: la muestra usa los billetes de Mis cuentas (billetes.mjs, uno según el valor). Reemplaza el "sin margen ni hilo" de antes. Lo pidió Astrid.
- 2027-01-02: teclado acostado: valor a la izquierda con Volver, teclas a la derecha (acostado.jpg). Reemplaza monto arriba. Lo pidió Astrid. En el lienzo.
- 2027-01-02: sin botones ovalados (Seguir y Continuar van de borde a borde) y más aire entre el total y Continuar. Astrid.

## Mis cuentas con el cuero y el aviso nuevos (2 de enero, 6 a. m.)

Astrid: "la billetera se sigue viendo igual" y "incluso el aviso que acabamos de corregir". Es diseño de Esteban y el cambio ya está en el lienzo (22 imágenes de `project/cobros/`).

- Cuero: el de la muestra (`cuero-mis-cuentas.diff`, sobre `mis-cuentas-orden/orden.js` de main).
- Aviso: billetera, paisaje y Deshacer en la esquina; con Repartirlo, dos botones (`aviso-mis-cuentas.diff`, sobre `cobros-diseno/tablero.mjs`). Lee `av.json` y `tj2.json`, sacados de `aviso-tres.html` y la muestra.
- Quien vuelva a dibujar Mis cuentas desde main debe aplicar los dos, o se pierden.


2 de enero, 6:45 a. m.: Astrid preguntó si las tarjetas estaban en el lienzo. No estaban: ya quedan en "1 Primera impresión", cuadro `P-tarjetas.dc.html` (`project/tarjetas/`), de día y de noche. "Agregar otro lugar" (casillas) queda como diseño anterior. El cuero de Mis cuentas se volvió a pegar sin una mancha.

2 de enero: del lienzo salieron "Agregar otro lugar" y "¿Cuánto tienes?, el teclado" (guardados en `project/antes/tarjetas/`). El teclado acostado del lienzo es el aprobado (valor a la izquierda, teclas a la derecha). La muestra todavía lo tiene con el valor arriba: al programar manda el aprobado.

2 de enero: en "Ver todos" el título casi tocaba los lugares. El encabezado sube y la hoja deja 14 px más (arreglo en `mu12.py`, clase `abre`). Ya está en el lienzo.

2 de enero: Astrid escogió el **chulo de esmeralda** ([`chulo-esmeralda.svg`](chulo-esmeralda.svg)) para el visto de la tarjeta y el de los logos en "Ver todos". Va suelto, sin círculo blanco, con una sombra suave (`drop-shadow(0 2px 3px rgb(0 0 0/.35))`). En la tarjeta mide 42 px; en los logos, lo mismo que el visto anterior. Es igual de día y de noche. Ya está en el lienzo y en la imagen aprobada.

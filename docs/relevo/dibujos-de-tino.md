# Tino: cómo se trabaja, qué falta y cómo pasa a la app

> **Para qué sirve este archivo:** es el punto de partida de cualquier cuenta que vaya a tocar a Tino.
> - Cómo se pide un dibujo y quién hace qué.
> - Las reglas que ya decidió el usuario.
> - En qué va cada ventana, con su boceto y su prompt.
> - Los pasos para llevar un dibujo a la app.
>
> Revisado: 2026-12-30.

**Contenido:** 1. Cómo trabajamos. 2. Las reglas. 3. En qué va cada ventana. 4. Las categorías. 5. Los que ya sirven. 6. Cómo tiene que venir el dibujo. 7. Cómo pasa a la app.

## 1. Cómo trabajamos

**Tino es lo último que se crea en cada ventana** (Astrid, 2026-12-30; vale para las cuatro cuentas). La idea no es llenar la pantalla de él, sino saber en qué espacio ponerlo:

1. Primero se ve cómo queda la información, hasta que el texto y las casillas estén aprobados.
2. Después se mira si cabe ahí, y en qué lugar. **Una ventana puede quedar sin él.**
3. Solo entonces se hacen el boceto y el prompt. Lo que se le ocurra a alguien antes se anota acá.

Regla de Astrid, 2026-12-28. Al trabajar una ventana, y **un dibujo a la vez:**

| Paso | Quién | Qué hace |
|---|---|---|
| 1. Mirar | Claude | El espacio que queda libre, y las secciones 3 a 5, para no pedir dos veces el mismo dibujo |
| 2. Boceto | Claude | **Solo la silueta punteada,** con notas numeradas, puesta en su ventana ([ejemplo](tino/boceto-preste.webp)). Sale con `node docs/relevo/tino/guia.cjs <pose> <salida.png>` |
| 3. Prompt | Claude | Uno para ese boceto, en [`prompts-de-tino.md`](prompts-de-tino.md), listo para copiar, con **la ventana vacía** a su tamaño real: `node docs/relevo/tino/ventana.cjs <tipo> <salida.png>` |
| 4. Dibujar | Astrid | Le pasa a su herramienta el SVG de Tino, el boceto, la ventana vacía y el prompt. Recibe **dos imágenes:** el dibujo limpio y cómo se ve en la app |
| 5. Poner | Claude | **Mide el dibujo limpio contra el original** (regla 6). Si no cumple, vuelve al paso 3. Si cumple, lo pone en la muestra y lo prueba en todos los tamaños, en claro y en oscuro |
| 6. Aprobar | Astrid | Lo mira en la muestra. Se anota en [APROBADO](../APROBADO.md) ese mismo día |
| 7. Programar | Claude | En el turno de su sección (sección 7) |

- **Claude nunca dibuja a Tino,** tampoco en un boceto. Ya se intentó y no quedó bien.
- **El prompt dice para qué es cada archivo:** el SVG, para el personaje; el boceto, solo para la pose, el tamaño y el lugar, sin copiar sus líneas, números, colores ni textos; la ventana vacía, solo para la segunda imagen.
- **Dos imágenes separadas** (Astrid, 2026-12-28). La limpia, con fondo transparente, es la que se usa. La otra es solo para mirar si algo, como el carriel, estorba en la ventana. La prueba que vale es la del paso 5.
- El boceto se revisa antes de entregarlo: nada tapa un texto ni queda apretado bajo el hocico, y Tino conserva las proporciones del original (regla 6).
- Mientras llega, en la muestra va una silueta punteada o un Tino que ya exista y tenga sentido ahí. En la app, nada nuevo hasta tener el dibujo.

## 2. Las reglas

**1. Nunca está por estar.** En cada ventana tiene una razón que se dice en una línea: muestra, pregunta, escucha o señala algo de ahí. Si no la hay, no va. Un dibujo prestado que no cuenta de qué trata el lugar, tampoco ([339](../DECISIONS/339-un-tino-para-cada-categoria.md) D2).

**2. Grande, pero acompaña** (Esteban, 2026-12-31). Hace parte de la composición y no roba la atención: **la información manda.** Lo que apoya apenas toca el borde del cuadro, sin montarse sobre lo que se lee ni dejar un espacio vacío. Si ella necesita más lugar, se achica él; si ni así le alcanza, esa ventana va sin él. **Nunca pegado a la pregunta** (Esteban, 2026-12-31): entre el texto y su oreja, 22 px o el 2,5 % del alto si el celular es bajo; acostado, 14.

- La medida es "¿Qué quieres anotar?" en 393 x 787: cerca del 80 % del ancho, sin tapar texto ([imagen](../aprobado/registrar-1.jpg)).
- Si el alto que le queda es menos del 55 % del ancho de la pantalla, no sale. Las casillas crecen y la parte verde se acorta: nada queda vacío.
- En la muestra, con 393 px de ancho, sale desde este alto: "¿Cómo lo anotas?", 500; "¿Qué quieres anotar?", 590; Hablar, 790.

**3. Se apoya en algo real,** y lo que lleva también termina ahí: el borde de la ventana o el del celular. Nunca se ve cortado en el aire. La pose decide el lugar:

- Con los brazos encima: apoyado sobre el borde.
- De la cintura para arriba: detrás del borde, a ras.
- Entero: de pie en la línea.
- Con un objeto a un lado: en la esquina. La cabrilla del carro se une a la derecha de la pantalla, como si el celular fuera el carro.

**El cuerpo termina en la línea; el carriel no se corta** (Astrid, 2026-12-28). La línea se le pasa por encima al cuerpo y a lo que sale del borde, como el billete. El carriel va completo y cuelga por delante, como si jugara con la ventana: hasta 3,4 % del alto de Tino, que es lo que cabe sin tocar las casillas en los ocho tamaños. Las herramientas lo suelen bajar más: si es lo único que falla, Claude lo sube y se lo dice a Astrid.

**El dibujo trae cuerpo de sobra** (Esteban, 2026-12-31; vale para las cuatro cuentas). Se dibuja un poco más de cuerpo del que se va a ver, entre 5 y 10 % del alto. Claude escoge dónde pasa la línea y lo que sobra queda escondido detrás: así no hay que acomodar a Tino a la línea. Antes se pedía que terminara justo en ella.

- Todo prompt nuevo lo pide: "dibuja el cuerpo un poco más abajo de la línea punteada; esa parte no se verá". Los prompts viejos que dicen "termina recto en la línea" se corrigen al usarlos.
- Lo que cuelga por delante, como el carriel, se dibuja contando con dónde irá la línea.

**Tino se ve detrás de la línea dorada, y el cruce se traza con cuidado** (Astrid, 2026-12-28; vale para todas las ventanas).

- La línea pasa **por delante del cuerpo,** completa, del mismo grueso y sin cortes. Nunca se ve el corte recto del cuerpo ni una raya oscura pegada a ella.
- Solo el carriel, y la mano si señala, pasan por delante de la línea. Su contorno la tapa limpio, sin huecos ni bordes claros.
- Se arma en dos capas: `python3 docs/relevo/tino/capas.py <pose> <dibujo.png> <carpeta>` le quita al cuerpo el contorno de abajo, lo alarga y separa lo que va adelante. En la muestra, la línea va entre las dos (`.capas`).
- Se revisa **con aumento** en cada cruce, en claro y en oscuro, antes de mostrárselo ([así](tino/cruce-gaste.webp)).

**Si solo falla una parte, se corrige esa parte,** no todo el dibujo: `node docs/relevo/tino/completar.cjs` pone el dibujo real en su lugar y puntea lo que cambia (ejemplo: la cara de Gasté).

**4. Primero la información.** Se acomoda ella, y él ocupa lo que quede. Ninguna casilla se baja, se encoge ni deja un vacío por él. Una mano puede apoyarse sobre el borde de una casilla si no tapa su ícono ni su texto, y la casilla se toca completa, también debajo de la mano (Astrid, 2026-12-29). Lo que estorba es tapar información, como hizo el carriel con "Gasté". Gasté y Retiré, ya aprobados, se quedan igual.

**5. Actúa según el lugar; la gracia, solo cuando haga falta** (Astrid, 2026-12-28 y 29; vale para las cuatro cuentas). Lo que hace, lo que lleva y **la cara** cuentan qué pasa ahí. **Primero, entrañable:** la ternura encariña más que el chiste, y no todo debe ser gracia.

- **Primero la emoción, después la pose.** Antes del boceto se escribe en una frase qué está pensando Tino. En Gasté: "¿en qué momento gasté tanto?". Si la frase sirve para otra ventana, no es de esa.
- **Una escena sencilla,** que se entienda en un segundo y sin texto.
- **¿Cuándo un tropiezo gracioso?** Solo si el momento es pesado y una sonrisa lo aliviana: gastar o sacar dinero. Al saludar, al recibir, al prestar o al pasar dinero va tranquilo y amable. En duda, sin chiste. Un chiste en cada ventana cansa.
- **El chiste es de Tino, nunca de la persona.** Ni triste, ni bravo, ni regañando: nadie se debe sentir juzgado por anotar.
- **Serio y tranquilo** en deudas, lo vencido, emergencias y salud.
- **Si cambia la expresión, la cara se muestra ya armada,** no solo con flechas: "todo igual, solo mueve las pupilas" dio cara de loco (2026-12-29). Se mira en tamaño de celular antes de entregarla.
- Nada de esto cambia al personaje (regla 6): la gracia sale de las cejas, los ojos, la boca y los brazos.

**6. Es siempre el mismo Tino** (Astrid, 2026-12-28). Cambian los brazos, la mirada y lo que lleva. La cabeza, el hocico, el cuello y el cuerpo, no.

- **El original** es [`tino-saluda.svg`](../../assets/tino/tino-saluda.svg): se adjunta en cada pedido, y manda sobre el boceto.
- **Entre los de Primera impresión, el modelo es [`donde`](tino/tino-donde.svg)** (Esteban, 2026-12-31): prefiere su diseño al de la libreta (`anota`), que al lado parece otro personaje. El de la libreta se volvió a dibujar editando `donde`, con el [prompt 49](prompts-de-tino.md): **aprobado ese día,** es `tino-libreta`. `anota` sigue en Registrar e Inicio.
- **El boceto se calca de ese original.** `guia.cjs` ya trae su contorno: no se inventa una silueta. La anterior tenía el hocico largo y el cuello grueso, y la herramienta los copió.
- **Al llegar un dibujo, lo primero es medirlo** (Astrid, 2026-12-28; vale para las cuatro cuentas). Si no cumple, **no se pone ni se ajusta:** se le dice a Astrid qué cambió, con una imagen al lado del original, y se le da el prompt corregido para que pase otro.
- **Cómo se mide.** La unidad es la altura de la cabeza: de la coronilla a la esquina de la boca, en vertical. No cumple si algo se aleja más de 10 % ([así se le muestra](tino/comparacion.webp)):

| Medida, en alturas de cabeza | Original | Gasté | Me llegó | Retiré |
|---|---|---|---|---|
| Hocico: de la esquina de la boca a la nariz | 1,21 | 1,14 | **1,43** | **1,36** |
| Nuca: de la esquina de la boca hacia atrás | 0,68 | 0,61 | **0,80** | **0,86** |
| Cuello, en lo más angosto | 0,81 | 0,76 | 0,87 | **0,96** |
| Cuerpo, 0,7 alturas debajo del cuello | 1,62 | 1,54 | lo tapa el carriel | 1,54 |
| Brazo, en su grueso | 0,28 | **0,35** | sin medir | sin medir |
| Cintura al frente: de la esquina de la boca hacia adelante, en la línea | 0,41 | **0,58** | lo tapa el carriel | sin medir |

Medido a mano sobre una cuadrícula: puede variar 3 %. Esos tres no pasan. **El segundo Retiré, dibujado con el boceto calcado, sí:** 1,22 de hocico, 0,73 de nuca, 0,85 de cuello, 0,31 de brazo y 0,43 de cintura. **El segundo Gasté, también:** la cabeza, el cuello y el cuerpo caen casi encima del original, con 0,33 de brazo y 0,43 de cintura. Al primer Gasté se le dio el visto midiendo solo la cabeza, el cuello y el pecho; Astrid lo vio gordo por el brazo y la cintura ([comparación](tino/comparacion-gaste.webp)). **Por eso se miden las seis, y si Astrid lo ve distinto, manda lo que ve.**

**En la cara se miden tres cosas más** (2026-12-29: Astrid vio más grande la cara de `asomado`, y las medidas de arriba no lo mostraban):

| Medida, en alturas de cabeza | Original | `asomado` |
|---|---|---|
| Hocico, en su grueso: a tres cuartos del camino entre la boca y la nariz | 0,55 | 0,60 |
| Nariz, en su ancho | 0,27 | **0,31** |
| Ojo del fondo, en su ancho, con el contorno | 0,20 | **0,26** |

**Apoyado hacia adelante se mide distinto.** Los hombros se abren y el cuerpo se ve más ancho que de lado: ahí llega hasta 1,65 en vez de 1,4. La cabeza y el cuello siguen con el 10 %.

**Siempre del mismo color** (Esteban, 2026-12-31). La base es el de "¿Cómo te llamas?" (`balcon`), ya con la luz suave. Lo que se mide es el tono del medio de cada parte:

| Parte | De día | De noche |
|---|---|---|
| Pelo | `#91512c` | `#894a28` |
| Pelo, donde le da la luz | `#ae663a` | `#ae663a` |
| Pecho y hocico | `#e79c5b` | `#d68d50` |
| Oreja por dentro, canela | `#c66c47` | más baja, igual que el pelo |
| Contorno | `#522818` | `#3e180c` |

- Todo dibujo nuevo pasa por [`mismo-color.py`](tino/mismo-color.py), después de la luz suave: lo mide y lo iguala, sin tocar el dibujo, la expresión, los ojos ni las cosas que lleva.
- El de "¿Dónde tienes tu dinero?" era el más lejano: rojizo, con 22,8 de más en la fuerza del pelo. "¿Cuánto tienes?" tenía 7,2, y el de la libreta, 2,9. Quedaron en menos de 1,5. En el lienzo.
- **Los mismos acabados en todos** (Esteban, 2026-12-31): **lo que se mejora en un Tino va en todos, con sus objetos.** Oreja canela, ojos marfil con brillo, nariz y lengua con volumen, carriel de cuero como la billetera, lápiz y libreta con textura. Lo hace [`acabados.py`](tino/acabados.py) sin cambiar ninguna forma, al final: `luz-suave.py`, `mismo-color.py`, [`adelante.py`](tino/adelante.py) (la capa que va por delante) y `acabados.py`. Un dibujo nuevo se le agrega ahí, con sus medidas.
- **Nada a medias** (Esteban, 2026-12-31). Un objeto de Tino se ve casi completo o no sale: nunca un pedazo que no se entienda. Detrás de él no asoma nada a medias. Se revisa en cada ventana y en cada tamaño (405 D21).
- **Siempre con su carriel, y con el lápiz en la oreja** (Esteban, 2026-12-31). Si escribe, el lápiz va en la mano y la oreja queda libre. El carriel va a su altura natural, en la cadera, y **se ve solo si cabe en la composición: nunca se sube, se mueve ni se agranda para mostrarlo.** Si el borde lo tapa, queda la correa, que cruza el pecho y sigue por detrás del brazo hasta la línea. Así conviven con "Nada a medias": o se ve casi completo, o solo la correa.
- **Una correa siempre va hacia alguna parte** (Esteban, 2026-12-31). En "¿Dónde tienes tu dinero?", la que sale del aro derecho del carriel quedaba suelta detrás de la tapa. [`correa.py`](tino/correa.py) la sigue por detrás de la tapa y de la barriga, y acorta las dos rayitas de abajo para que no la crucen. La otra, la que sale de debajo del brazo, estaba bien y no se toca. El [original](tino/tino-donde.svg) sigue como llegó: valen los [terminados](tino/finales/). Se revisa en todo dibujo que llegue, y va en el prompt.
- **La nariz** (Esteban, 2026-12-31; para todos los Tinos, los de ahora y los que lleguen): café como su pelo, con su fosa, el labio partido y casi sin brillo. Discreta: no llama la atención ni parece pegada. La pone [`nariz.py`](tino/nariz.py), de última, sin cambiar la silueta. Descartadas: la de un solo color ("parece una mancha"), la de anillo grueso y la grande y brillante.
- **Los cinco terminados,** de día y de noche: [`finales/`](tino/finales/). Son los que se ponen en la app.
- **Funciona mejor del pecho o la barriga hacia arriba,** grande, y no de cuerpo entero (Esteban, 2026-12-31).
- **A Gasté y Retiré les faltan los acabados y la nariz,** en el PR 281.
- **Para Carlos Mario:** Gasté tiene 7,3 de más y Retiré 8,3, se ven algo más anaranjados. Falta igualarlos en el PR 281.

**Se descartó:** publicar cortes de solo cabeza, el título a su lado, el tablero en el dibujo del carro y la palma estirada en Me llegó.

## 3. En qué va cada ventana

Cada estado quiere decir una sola cosa: `en la app`, publicado; `en la muestra`, dibujado y puesto, sin publicar; `boceto entregado`, falta que Astrid lo dibuje; `idea`, falta que la apruebe.

**Las escenas de Registrar** (Astrid, 2026-12-28). Se dibujan **de a una, en este orden.** El boceto y el prompt de cada una se rehacen cuando llegue su turno: ya la traen los de Gasté, Retiré y Me llegó. **Se parte del último dibujo aprobado, no de cero:** así el personaje no cambia.

| Ventana | La escena | Visto |
|---|---|---|
| Gasté | Ceja levantada, boca torcida y los ojos en el recibo | aprobada |
| Retiré | Hala con fuerza un billete que no quiere salir de la boquilla | aprobada |
| Me llegó | Feliz, con los ojos muy abiertos, ataja las monedas con el carriel | aprobada |
| Presté | Entrega las monedas con una sonrisa tranquila, a alguien de confianza | cambia por la regla 5: antes le costaba soltarlas. Falta su visto |
| Transferí | Pasa una moneda de una mano a la otra y la mira, contento | sin chiste, por la regla 5. Falta su visto |

**Registrar (el +).** Cada una va a la app apenas queda aprobada (sección 7). La muestra: [`muestra.html`](factura-al-final/muestra.html).

| Ventana | Para qué está Tino | Estado | Boceto y prompt |
|---|---|---|---|
| ¿Qué quieres anotar? | Inclinado hacia adelante, codos abiertos, brazos cruzados y las manos colgando por delante del borde. El carriel, hacia atrás: la línea dorada pasa por delante de él, y solo las manos la cruzan | **boceto entregado.** Llegó el dibujo y Astrid aprobó la cara y el cuerpo. Falta el carriel hacia atrás y, de paso, el ojo del fondo (0,26 cabezas; el original, 0,20) y la nariz (0,31; el original, 0,27). Descartadas: la mano en la barbilla, los brazos sobre la línea y el carriel completo por delante | [boceto](tino/boceto-que.webp), [ventana vacía](tino/ventana-que.webp), prompt 38 |
| Gasté | Mira el recibo y no le cuadra: "¿en qué momento gasté tanto?". Con la otra mano señala dónde anotarlo | **en la app** ([cómo queda](../aprobado/tino-gaste.jpg)) | [dibujo](tino/tino-gaste.svg), prompt 30 |
| Me llegó | Feliz, abraza el carriel bien abierto y ataja tres monedas | **en turno: boceto y prompt nuevos, con Astrid.** Se vuelve a dibujar, a partir del Retiré aprobado, porque en el primero cambió el personaje. En la muestra sigue el [primero](tino/tino-llego.svg), mientras llega | [boceto](tino/boceto-llego.webp), [ventana vacía](tino/ventana-llego.webp), prompt 31 |
| Presté | Estira la mano con tres monedas hacia quien le presta, a la derecha | boceto entregado, sin su visto | [boceto](tino/boceto-preste.webp), [ventana vacía](tino/ventana-preste.webp), prompt 32 |
| Retiré | Hala con las dos manos un billete que no quiere salir de una boquilla pequeña, como la de un cajero. El cajero completo le quitaría espacio | **en la app** ([imagen](../aprobado/tino-retire.jpg)). Hace fuerza, ya no se ve bravo; dientes parejos y broche dorado. El contorno es igual al del dibujo que ya había pasado las medidas ([prueba](factura-al-final/imagenes/tino-retire-nuevo.webp)) | [original](tino/tino-retire-original.webp), con el carriel ya subido; [capa de atrás](tino/tino-retire.webp) y [de adelante](tino/tino-retire-f.webp); prompt 33 |
| Transferí | Pasa una moneda de una mano a la otra, como entre dos cuentas suyas | boceto entregado, sin su visto | [boceto](tino/boceto-transferi.webp), [ventana vacía](tino/ventana-transferi.webp), prompt 34 |
| Hablar | Se estira la oreja: te está escuchando (`oreja`) | en la muestra | no hace falta: el dibujo ya existe |
| Las preguntas, los errores y la factura | **No va:** ahí se escribe o se lee, y en la factura habla el sello | decidido | |

Mientras llegan los suyos, Me llegó, Presté y Transferí muestran a `anota`, que toma nota de lo que le vas a contar. Medido el 2026-12-29: es igual al original.

**`asomado` también sale** en las secciones vacías, en Novedades y en la hoja que confirma algo. Al llegar el nuevo, se revisa si sirve en las tres, y el viejo se quita de todas.

**El recorrido, ventana por ventana** (2026-12-29, recomendación de Claude, sin su visto): [al entrar](tino/recorrido-1.webp), [su dinero](tino/recorrido-2.webp). Sobra en "Anota tu primer gasto", porque sale pequeño. Las de niños, para después: irá el hijo de Tino con su mamá.

**Primera impresión.** La lleva la cuenta de Astrid. Qué se aprobó y qué falta: [APROBADO](../APROBADO.md), ventana 1. Las poses van en `tino/poses-primera.cjs`.

| Ventana | Para qué está Tino | Estado |
|---|---|---|
| ¿Cómo te llamas? | Se presenta y saluda por el nombre (`saluda`) | **en la app** (`balcon`, [cómo queda](../aprobado/primera-impresion-franjas.jpg)). El de siempre, más de cerca y con una mano en la línea ([dibujo](tino/tino-balcon.svg), prompt 36), con la luz suave, y uno por tema ([407](../DECISIONS/407-decir-tu-nombre-en-la-app.md)). La del niño sigue con `saluda` |
| Anota dónde está tu dinero | Apoya la libreta en el borde de las casillas y anota (`libreta`) | **En la app** ([409](../DECISIONS/409-anota-donde-esta-tu-dinero-en-la-app.md), [imagen](../aprobado/la-referencia.jpg)) |
| Inicio, tras "Lo hago después": ¿Dónde tienes tu dinero? | Sacude el carriel vacío, boca abajo, y no cae nada: "¡ay, no, mi dinero!". Tiene la billetera en la cabeza y no se ha dado cuenta | **Dibujado por Esteban** (2026-12-31, [imagen](../aprobado/inicio-carriel-vacio.jpg)) y **en la app** ([410](../DECISIONS/410-donde-tienes-tu-dinero-en-inicio.md)). [Original](tino/tino-donde.svg), [capa de atrás](tino/tino-donde.webp) y [de adelante](tino/tino-donde-f.webp); [cómo se les pone el pelo](tino/donde/pelo.py). Abajo, sus medidas |
| Dime cuánto hay y yo lo anoto | Escribe concentrado: agacha la cabeza hacia la libreta, que va acostada frente a él con el espiral a la derecha, y se muerde la lengua. Ideas de Astrid, 2026-12-29 | **[dibujado](tino/tino-escribe.svg)** con los prompts 38 y 39 (las cejas, 2026-12-29), medido (se aleja 1 a 2 %) y **en la app** (`escribe`). `anota` no se borra: sale en otras |
| ¿Dónde más tienes? | Anota cuánto hay (`libreta`), con cualquier cantidad de lugares. Con cinco en un celular pequeño no cabe | **En el lienzo** (Esteban, 2026-12-31). En la app de hoy, solo con uno o dos |

**El de la libreta, en "Anota dónde está tu dinero" y "¿Dónde más tienes?"** (Esteban, 2026-12-31):

- **El dibujo:** [`tino-libreta`](tino/finales/), de día y de noche, 760 x 833. Es el de Esteban (2026-12-31, [original](tino/libreta/original.webp)), hecho a partir de `donde` y aprobado con la correa: cruza el pecho y pasa por detrás del brazo ([cómo se armó](tino/libreta/)). Reemplaza a `anota` en estas dos ventanas.
- **El corte:** parado, el borde del cuadro pasa a 785 de sus 833 de alto: la libreta apenas lo toca. Por delante va solo ella con su mano, en una segunda capa recortada con `polygon(62% 76%, 100% 76%, 100% 100%, 62% 100%)`. Acostado, el borde de abajo pasa a 824, y no va segunda capa.
- **El tamaño:** hasta el 77 % del ancho, centrado, con aire a los lados y sin subir del final de la frase. Acostado, hasta el 82 % de su lado.
- **Sin sol ni luna** (Esteban, 2026-12-31: distraían): los paisajes de [`paisaje/`](tino/paisaje/), con la misma posición de las otras ventanas.
- **En "¿Dónde más tienes?",** lo mismo. Al salir el total, el cuadro sube y Tino se achica, como en Inicio.
- **Sin las rayitas del habla.** La frase va en un renglón de 320 a 430 px; acostado, en dos: "Anota dónde" y "está tu dinero".

**El del carriel vacío, en Inicio** (Esteban, 2026-12-31). Va tras "Lo hago después", con "¡Hola, Laura!" y "¿Dónde tienes tu dinero?". Hasta el 86 % del ancho, y el borde pasa a 820 de sus 839. Acostado no sale. Reemplaza al del billete en la oreja. **No se redibuja ni se ajusta.**

- **Es el mismo Tino,** comparado a ojo con el original. No se midió con la tabla de la regla 6.
- **El corte:** trae cuerpo de sobra. La línea pasa al 95,2 % del alto. Por delante solo van la punta de la tapa, unas rayas y el polvo, sin tocar las casillas.
- **La billetera** (Esteban, 2026-12-31): de día, suela; de noche, suela apagada, más oscura y sin brillo. Descartó la miel, que parecía de oro, y los tonos claros de noche. [`billetera.py`](tino/donde/billetera.py) saca el dibujo de día y una capa de noche, que va encima y solo en oscuro. El original no se toca.
- **Los bigotes y las rayas que sacuden el carriel** (Esteban, 2026-12-31): de noche, los bigotes en cobre, como su pelo, y las rayas en arena suave, porque el trazo oscuro se perdía con el fondo. El polvo baja un tono. Descartó el crema: se veían blancos. Los saca el mismo archivo.
- **La luz** (Esteban, 2026-12-31): escogió "Luz suave" entre la de hoy y una más integrada, que de noche lo dejaba opaco. De día, el contorno pasa a café y el naranja se suaviza; de noche bajan el naranja y los blancos, sin apagar los ojos. [`luz.py`](tino/donde/luz.py), después de `billetera.py`, deja los cuatro dibujos finales: atrás y adelante, de día y de noche (150 KB en total; cada tema carga solo los suyos). En el lienzo, los dos temas.
- **El billete y las franjas** (Esteban, 2027-01-01): de la billetera sale un billete verde hacia arriba, y la tapa del carriel lleva las franjas de la bandera. Los pone [`billete-y-franjas.py`](tino/donde/billete-y-franjas.py), sobre los de [`finales/`](tino/finales/) del commit `5044bd73`: los de hoy ya los traen.
- **En la app:** los cuatro de `finales/`, en `assets/tino/`. Medidas y corte, en `styles/carriel.css`.
- **Visto en claro y oscuro:** 320, 360, 393 y 430 px, acostado, bajito y con contraste alto. En 390 x 410 no sale, como manda la regla 2. Sin probar: en un celular de verdad.

**Las demás ventanas** usan los de la sección 5, y se revisan con estas reglas cuando llegue su turno.

## 4. Las categorías

Cuadrados, de la cintura para arriba. Salen al tocar la categoría en Día a día, y se programan en su turno. Las seis que ya están en la app: Mercado, Restaurantes, Café, Antojos, Cuidado personal y Bus.

**Carro es la que sigue.** Astrid ya [lo dibujó](tino/tino-carro.svg) y escogió que vaya pegado a la derecha: el borde del celular tapa parte del aro, como si fuera el carro. Falta completar la cabrilla (prompt 20). Va sin tablero, aunque la [imagen de prueba](factura-al-final/imagenes/tino-carro-a-la-derecha.webp) todavía lo muestra.

Las que faltan, en orden. El número es el de su [prompt](prompts-de-tino.md):

| # | Categoría | Qué hace Tino | Tono |
|---|---|---|---|
| 19 | Moto | Con un casco que le queda enorme | gracioso |
| 20 | Carro | Al timón, con gafas de sol | gracioso |
| 21 | Salud | Con una curita y un termómetro, tranquilo | serio |
| 22 | Educación | Con birrete torcido y una torre de libros | gracioso |
| 23 | Entretenimiento | Con gafas 3D y crispetas que saltan | gracioso |
| 24 | Ropa | Con un saco tres tallas más grande | gracioso |
| 25 | Hogar | Con plumero, a punto de estornudar | gracioso |
| 26 | Mascotas | Pasea un caracol con correa | gracioso |
| 27 | Familia | Abraza una foto de tres guatines | cálido |
| 28 | Tecnología | Enredado en cables | gracioso |
| 29 | Regalos y cumpleaños | Con el moño en la cabeza y cinta en los dedos | gracioso |

## 5. Los que ya sirven, sin dibujar nada

En la app desde el [ADR 328](../DECISIONS/328-tino-detras-del-cuadro.md): Movimientos, Fondo, Reservas, Inversión, Metas y Análisis.

| Pantalla vacía o momento | Dibujo |
|---|---|
| Primera vez | `saluda` |
| Inicio sin cuentas | `donde` |
| Día a día | `anota` |
| Movimientos | `con-lupa` |
| Fondo | `reserva` |
| Reservas, Inversión, Mis cuentas, Me deben, Calendario | `frasco`, `sembrar`, `cuenta`, `compartir`, `con-calendario`: enteros, porque lo importante está en el piso |
| Fijos y Deudas | `factura`, `separa` (hoy no salen en el teléfono) |
| Meta cumplida | `meta-cumplida` |
| "¿Para qué sirve?", ayudas y Novedades (llegó el 2026-12-27) | `asomado` |
| Los logros, "Esto lo hiciste muy bien" y "Ya estás al día" (llegó el 2026-12-27) | `festeja` |
| Metas (llegó el 2026-12-27) | `catalejo` |
| Análisis: vacío y el resumen del mes (llegó el 2026-12-27) | `grafica` |
| Buscar sin resultados (llegó el 2026-12-27) | `carriel` |
| El lector, y cuando no se pudo leer (llegaron el 2026-12-27) | `foto` y `enredado` |
| Hablar para registrar (llegó el 2026-12-27) | `oreja` |
| Límites vacía (llegó el 2026-12-27) | `cierra` |
| Al terminar de pagar una deuda (llegó el 2026-12-27) | `avion` |
| Mercado, Restaurantes, Café, Antojos, Cuidado personal y Bus (llegaron el 2026-12-27) | `mercado`, `restaurante`, `cafe`, `antojo`, `melena`, `bus` |
| Volver después de días (llegó el 2026-12-27; falta su ventana) | `despertando` |
| Qué deuda pagar primero (llegó el 2026-12-27); falta ponerlo al repartir el ingreso | `piensa` |

## 6. Cómo tiene que venir el dibujo

El prompt completo de cada uno: [`prompts-de-tino.md`](prompts-de-tino.md).

1. Como los anteriores: SVG, colores planos, sin fondo. El pelo y la luz los pone `scripts/tino.mjs`. Las líneas, café muy oscuro #42180F, nunca negras.
2. La cara ocupa cerca de la mitad del alto.
3. De la cintura para arriba, con un poco más de cuerpo del que se va a ver (sección 2, regla 3). Abajo se corta donde pase la línea.
4. Que nada quede cortado arriba ni a los lados. Si algo sigue (una baranda), recto y del mismo ancho: la app lo alarga.
5. Lo que tiene en las manos va a la altura del pecho, nunca en el piso.

## 7. Cómo pasa a la app

**Aprobado el dibujo, se monta en el lienzo; con su visto ahí, se prueba y va a la app** ([METODO](../METODO.md), sección 3). Gasté y Retiré ya están. Me llegó, Presté y Transferí muestran el de la libreta (`anota`) hasta que llegue el suyo: se cambia en `_TINO`, dentro de `modules/ui/entrada.js`.

**Los archivos**

1. **El SVG** va a `assets/tino/tino-<pose>.svg`, sin datos de quién lo hizo. Es el original: no se redibuja. Solo se ajusta su recorte, para que el cuerpo termine a ras del borde. Lo que va por delante (una mano, el carriel) se ve completo.
2. **El tamaño de la imagen:** los de una ventana van en `GRANDES`, dentro de `scripts/tino.mjs` (760 px de ancho); los de una categoría, en `CATEGORIAS` (500 px).
3. **El color:** si el café sale anaranjado, también en `CAFE_NARANJA`, dentro de `scripts/tino-luz.py`. A Gasté, a Me llegó y a Retiré les hace falta. El SVG de Retiré trae un PNG de 2048 px por dentro, y sirve igual: su original es ese.
4. **El pelo y la luz:** los que van detrás de la línea salen de `capas.py`, en dos imágenes. Los demás: `node scripts/tino.mjs <pose>` crea el `.webp`, que es lo que muestra la app ([325](../DECISIONS/325-tino-con-luz-volumen-y-pelaje.md)).
5. **Registrarlo:** en dos capas (Registrar), su nombre en `TINO_EN_CAPAS`, y su proporción, lado y altura en `styles/entrada.css` (`.ent__tino[data-pose]`). Los demás, su ancho y su alto en `TINO_ORIGINAL`. Todo, dentro de `modules/infra/ilustraciones.js`. Una categoría, además, en `TINO_DE_CATEGORIA`.
6. **Sin internet:** el `.webp` se suma a la lista de `service-worker.js`. Al final, `node scripts/huellas.js`.

**El lugar**

- Se pinta con `htmlTinoSol('<pose>')`, detrás del cuadro. Es un adorno: el lector de pantalla lo salta.
- El ancho y el corrimiento van en porcentaje del dibujo, para que sirvan en cualquier celular. Gasté va 0,6 % a la derecha, y así el dedo cae entre las dos casillas, y 9,2 % hacia abajo, para que solo la mano y el carriel pasen del borde. Su carriel llegó bajando 4,5 % y rozaba Hablar: se le subió la base 1,3 % en el SVG, sin tocar a Tino. Retiré va 2,5 % a la izquierda y se achica en los celulares angostos, para que la boquilla se apoye toda en la parte recta: lo que va sobre la línea nunca pisa la curva de la esquina, que ocupa 26 px a cada lado (Astrid, 2026-12-28). Me llegó va al centro y 3,3 % hacia abajo: el carriel se ve completo, apoyado por delante del borde, y no toca las casillas (lo notó Astrid al verlo cortado). **El carriel baja 3,4 % como máximo:** en el primer dibujo de Retiré bajaba 10 % y pisaba Hablar.
- La regla de la altura es `acomodarTino()`, en `modules/ui/entrada.js`: mira el espacio libre y, si es menos del 55 % del ancho, lo quita.
- El dibujo es el mismo en claro y en oscuro, pero **Tino combina con cada tema** (Esteban, 2026-12-31): lleva la "Luz suave", con [`luz.py`](tino/donde/luz.py) en "¿Dónde tienes tu dinero?" y [`luz-suave.py`](tino/luz-suave.py) en los demás; y una parte puede cambiar de color si así se distingue mejor, como la billetera. Cambian los colores, nunca el dibujo. **En los demás, de noche, Esteban escogió "Más suave"** (2026-12-31): baja apenas, porque ya eran menos naranjas; con la luz completa quedaban opacos. En el lienzo ya la llevan los de Primera impresión (`balcon`, `escribe` y `anota`); faltan los de Registrar (`gaste`, `retire`) y los que lleguen. En la app falta en todos: cada tema carga solo el suyo. Las orejas, los bigotes y las rayas de movimiento se tienen que ver en los dos: de noche, los trazos sueltos toman un tono de su pelo o arena, que se note sin brillar; nunca blanco ni crema (Esteban, 2026-12-31).

**Las pruebas**

1. En 320, 360, 393 y 430 px de ancho, y en celulares bajitos (de 390 x 410 a 390 x 600), donde no debe salir.
2. Letra al 130 %, claro y oscuro, y los tres [niveles](../contexto/niveles.md).
3. No tapa ningún texto ni ícono, no mueve casillas y queda detrás de la línea (sección 2, regla 3).
4. Que se vea sin internet y no vuelva lenta la app (`rendimiento.test.js`).
5. En un iPhone y un Android reales. **Todavía no se ha hecho con ninguno de Registrar.**

**Al reemplazar uno prestado** se busca si otra pantalla lo usa. Si nadie lo pide, se borra su archivo y su línea en esas listas (`pnpm run sin-uso`).

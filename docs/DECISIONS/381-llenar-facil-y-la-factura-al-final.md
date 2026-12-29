# ADR 381: Se llena un formulario fácil, y la factura sale al final

- **Fecha:** 2026-12-28
- **Estado:** Aceptada. Astrid la aprobó en una muestra que se toca. Ese mismo día pidió que se use con una sola mano: le gustó, y pidió destacar Hablar y Leer documento. Después pidió que el + pregunte primero qué se anota. Escogió una cosa por pantalla (D13). También escogió el aspecto de los cuadros (D15). **Va llegando a la app por partes.** Desde el SW v1175 está cómo empieza el + (D13 a D16 y D18 a D22). Desde el SW v1178, Gasté completo: las tres preguntas, la factura con su sello y volver a abrirla (D1 a D7, D9, D17 y D20). Faltan los otros cuatro y lo de Hablar: mientras tanto, llenarlos a mano sigue como dicen el 347 y el 366.
- **Relación:** cambia el [347](347-la-factura-de-papel-termico.md) D2 y D3, y reemplaza el [366](366-se-nota-que-se-puede-llenar.md) y el recibo de un gasto del [276](276-dia-a-dia-por-piezas.md). Conserva el papel del 347, las formas de contarlo del [324](324-registrar-y-la-primera-vez-como-inicio.md) y que quepa sin deslizar del [375](375-registrar-cabe-sin-deslizar.md).
- **Alcance:** el teléfono, en los tres niveles. El computador no cambia.

## Contexto

Llenar los datos sobre el dibujo de una factura no se sentía bien en el celular. El usuario pidió un formulario fácil de entender, que la factura se genere al aprobar, con una animación y un sello de Finko, y que esa factura sea lo que se ve después al tocar el registro en Movimientos o en su sección.

## Decisión

- **D1. Una conversación: Finko pregunta y la persona elige** (Carlos Mario, 2026-12-29; la escogió entre [tres formas](../relevo/uno-a-uno/muestra.html), [imagen](../aprobado/registrar-conversacion.jpg)). En qué o de qué fue, cuánto, con qué o a dónde y cuándo. Reemplaza las tres casillas a la vista que había aprobado Astrid: obligaban a escoger arriba.
  - Arriba se lee lo hablado; abajo se toca, siempre en el mismo lugar. Lo de Finko va en claro, a la izquierda; lo que dice la persona, a la derecha, en el metal de lo que anota y con su ícono o el logo de su banco.
  - Se ve como un chat (Carlos Mario, 2026-12-29; falta su visto): cada quien con su círculo. En uno, la cara de Tino, de un dibujo que ya está en la app; en el otro, la inicial de la persona, o el ícono de una persona si no hay nombre. El círculo es una firma, no una escena: no cuenta para "Tino, grande o no sale" ([386](386-tino-grande-o-no-sale-en-los-pequenos.md)).
  - La respuesta va debajo de la pregunta. Lo dicho sube y se desvanece arriba: las opciones de abajo no pierden espacio, y deslizando se vuelve a leer.
  - Los globos llevan la forma y el metal del cuadro de un banco ([311](311-los-logos-parejos-y-con-brillo.md)); los de la persona, volteados.
  - "¿Fue una necesidad o un deseo?" va apenas se escoge la categoría, con sus dos respuestas dentro del chat: pequeñas y en cobre, con chulo y estrella (grandes y de color, no gustaron). Tino pega ese mismo dibujo en la esquina de la categoría, redondo y pequeño (lo escogió frente a una etiqueta con la palabra y a uno sobre el dibujo), y no queda otro renglón. Cambiar la categoría lo quita. En la factura no va: imita una de papel. En Movimientos, solo un dibujo, por decidir. Solo sale si la categoría no lo dice (Restaurantes, Café, Ropa); en Mercado o Salud ya se sabe ([162](162-en-que-fue-y-necesidad-o-deseo-en-cada-gasto.md)).
  - Tino hace la primera pregunta, apoyado en la línea; después el espacio es de lo que se dice. Donde se vería pequeño no sale. Cambia el D18, que no lo ponía en el formulario.
  - Las opciones sin dibujo propio llevan su ícono en un sello del color de lo que se anota.
- **D2. Al responder una sale la siguiente.** "Seguir" solo va con la cifra. Nada dudoso viene puesto:
  - Con más de una cuenta, ninguna está marcada, tampoco al hablar si no se dijo cuál. Con una sola, no se pregunta.
  - Con tarjeta de crédito pregunta a cuántas cuotas. El sueldo, la pensión y el arriendo que llegan, cada cuánto.
  - Lo dicho, leído o pegado salta lo que ya trae: se pregunta solo lo que falta. Sin fecha dicha, es hoy.
  - Al final, "¿Quieres agregar algo más?": un nombre, la foto o cada cuánto llega, y "Cambiar una respuesta", que no borra las demás. El botón dice "No, generar la factura": nada mueve el saldo antes de tocarlo.
  - **"¿Qué fue?" va ahí, al final y sin obligar** (2026-12-29): los detalles de la categoría para tocar, o escribirlo. Tras la categoría solo se pregunta necesidad o deseo.
  - Si parece otra cosa (un pago fijo, un préstamo), se dice de una vez, sin preguntar lo de un gasto.
- **D3. "Aprobar" guarda primero y anima después.** Cerrar la app a mitad de la animación no pierde nada.
- **D4. La factura sale impresa** en el papel del 347 y recibe el sello. Lo que se dijo, se leyó o se pegó llega a las preguntas ya respondidas, no a la factura.
- **D5. La animación completa sale una vez al día.** Después dura menos de medio segundo. Un toque la salta, y con "reducir movimiento" no hay animación.
- **D6. El sello dice "Anotado", no "Aprobado",** y el papel aclara "Tu registro en Finko" y, en otra línea, "No es comprobante de pago".
- **D7. La factura se enrolla en su renglón** de la lista y, al tocarlo, se desenrolla ya sellada. Ahí se corrige, se borra, se ve la foto y se pasa a Fijos.
- **D8. Se usa con una sola mano.** Arriba solo se lee: la pregunta y la respuesta en grande. Abajo se toca todo: respuestas, teclado, cerrar, volver, el tipo y aprobar. Las respuestas van junto al teclado.
- **D9. Cerrar a medias no pierde nada:** lo dice y deja seguir llenando.
- **D10. Hablar y Leer documento son lo que más se nota,** los dos por igual, porque ahorran trabajo.
- **D13. El + de Inicio pregunta primero qué se anota** (pedido de Astrid): Gasté, Me llegó, Presté, Transferí o Retiré. Es para lo que pasa de afán, y sale "Otra cosa": lo demás se anota en su sección, o hablando. Escogió **una cosa por pantalla: qué, cómo y formulario**. Todo junto abruma, y así se sabe qué se está escogiendo. Son 9 toques a mano y 6 hablando (hoy, 8 y 5), y ninguno pide escribir.
- **D14. En cada sección no pregunta qué es:** va directo a cómo se anota y al formulario de esa sección, con sus propias preguntas y la misma forma de responder. Donde no se anota nada propio (Movimientos, Calendario, Análisis, Más y Ajustes) es el de Inicio, como hoy ([324](324-registrar-y-la-primera-vez-como-inicio.md) D6).
- **D15. Los cuadros de esas dos pantallas** (correcciones de Astrid):
  - Una sola figura de cinco, redonda por fuera, con todo centrado ([301](301-el-estilo-nuevo.md) D2). Gasté va en la cuadrícula, y Transferí, la palabra más larga, ocupa el renglón ancho.
  - Cada cuadro va lleno con el color de lo que es, sin blanco. El color sigue a la persona: en "¿Cómo lo anotas?", Hablar y Leer documento van en el color de lo que escogió. En una sección, en el de esa sección. Mensaje y A mano, en plata.
  - **Hablar y Leer documento ya no van en dorado.** El oro es solo del + de Registrar y de dónde estás ([350](350-piezas-de-color-y-botones-que-se-aprietan.md) D2, [352](352-la-barra-con-relieve-y-la-placa-pareja.md) D1). El [324](324-registrar-y-la-primera-vez-como-inicio.md) D1 los había puesto dorados: al programar esto se cambian también en Inicio vacío y en lo que hoy abre el +.
  - Miden parecido a los demás cuadros, sin estirarse.
  - **Color profundo, con dibujo y letra blancos** (lo escogió entre tres): los de la portada de cada parte (`--fk-portada-*`), con relieve y brillo arriba a la derecha.
- **D16. Volver y cerrar van arriba, en toda la app** (lo escogió Astrid entre tres): volver a la izquierda y cerrar a la derecha, con la pieza del [367](367-volver-y-cerrar.md). Abajo quedaban junto a lo que más se toca, y era fácil salirse sin querer.
  - Como arriba el pulgar no llega fácil, **deslizar el dedo hacia la derecha también vuelve un paso.** Es nuevo en la app: al programarlo se cuida que no choque con lo que ya se desliza (cerrar una ventana hacia abajo, las listas).
  - Salir con algo escrito no lo pierde: "No se guardó" y "Seguir llenándolo". En las demás ventanas sigue la pregunta "¿Salir sin guardar?" ([142](142-formularios-por-tarea.md) D8).
- **D17. El papel no lleva íconos ni logos, y cada dato va en su casilla** (pedido de Astrid, 2026-12-28; así lo había acordado también con la cuenta de Linay). Lo que queda en la cuenta tiene su renglón: "Te quedan" o "Ahora tienes". El código de barras va al lado del sello, y las dos frases de abajo, centradas, una por línea. Partir en dos renglones es el último recurso: solo un nombre larguísimo. Con foto, corrección y saldo, la factura se aprieta para caber sin deslizar.
- **D18. El nombre va en una barra arriba y la pregunta, fuera de ella** (pedido de Astrid, 2026-12-28). La barra es como la de los apartados: curva abajo, con línea dorada y el color de lo que se anota, o verde en "Apunte rápido". Volver y cerrar van dentro. Debajo, la pregunta; al final, Tino apoyado en el borde de los cuadros. Igual en "¿Qué quieres anotar?", "¿Cómo lo anotas?" y Hablar. En el formulario, solo en la primera pregunta (D1).
- **D19. Cada ventana lleva un Tino hecho para su espacio:** Claude lo describe y Astrid lo dibuja ([cómo](../relevo/dibujos-de-tino.md)).
- **D20. Cada formulario lleva el color de la sección donde queda lo anotado** (pedido de Astrid, 2026-12-28; [272](272-un-color-para-cada-parte.md) D2): Gasté, el de Día a día; Presté, el de Me deben; Me llegó, Retiré y Transferí, el azul de Mis cuentas; un pago fijo, el de Fijos. Va en la barra de arriba, en Hablar y en Leer documento. Me llegó deja el verde del Fondo, y Retiré, el turquesa de Inversión. A Astrid le gustó que compartan el azul. Me llegó, Retiré y Transferí estrenan dibujo, del trazo y el relleno de Gasté: una moneda que cae en la billetera, un billete que sale del cajero y dos tarjetas con una flecha. En la barra, el dibujo va sin cuadro. Falta que escoja si se distinguen además con una frase, con tres tonos o con una moneda blanca.
- **D21. Volver y cerrar ocupan la esquina de la barra, con la forma de la caneca de un lugar** (Astrid, 2026-12-29; [imagen](../aprobado/registrar-volver.jpg)). Llegan hasta los bordes, en un tono más oscuro, y se toca toda la esquina. La curva dorada nunca queda suelta: con barra, se une a su línea; sin barra, como en la factura, baja de la línea de arriba y termina en el borde del celular. Volver, a la izquierda; cerrar, a la derecha. La medida es una sola, `--fk-esquina-*` en `tokens.css`, y la usa también la caneca. Reemplaza la punta redondeada del 2026-12-28 ([seis ideas](../relevo/factura-al-final/imagenes/por-escoger-volver.webp)): en la factura, su curva quedaba sola. Donde no hay casilla ni línea sigue el redondo del [ADR 367](367-volver-y-cerrar.md).
- **D22. La parte verde termina curva a los lados, como la barra de arriba** (pedido de Astrid, 2026-12-28): misma curva y misma línea dorada, en todas las ventanas de Registrar, con Tino o sin él. La curva pasa por delante de Tino, para que nada se salga por la esquina; lo que él apoya (una mano, el carriel) sí pasa por delante de la línea.
- **D23. La barra lleva el logo de Finko y el nombre en dorado, sobre el tono oscuro de lo que se anota** (Carlos Mario, 2026-12-29; la escogió entre cuatro). Volver y cerrar van en el tono claro: al revés del D21. Reemplaza el ícono que iba junto al nombre. Descartadas: la barra clara con esquinas oscuras, el nombre en su propia pieza y la placa blanca con letra café.
- **D24. Lo que se lee y lo que se toca, separados por dos líneas doradas** (Carlos Mario, 2026-12-29; [imagen](../relevo/factura-al-final/imagenes/por-aprobar-sello.webp), falta su visto). Una cierra la conversación y otra abre las opciones, como en el teclado ([387](387-el-teclado-hace-cuentas.md)).
  - Las opciones van en metal del color de lo que se anota; cada cuenta, en el de su banco ([372](372-tarjetas-con-el-aspecto-de-su-banco.md)); lo secundario, en plata.
  - Las ventanas de la conversación son verdes y se cierran en la esquina, como "Entra con tu familia" ([390](390-tino-escribe-y-el-codigo-con-numeros.md)).
  - "¿Qué fue?" ofrece los detalles de su categoría y una casilla para escribirlo. Lo que se ponga ahí no cambia la respuesta a "¿En qué gastaste?".
- **D25. "¿Qué quieres anotar?": Gasté va abajo, a lo ancho y es la única casilla en su color** (Carlos Mario, 2026-12-29): es lo que más se anota y queda al alcance del pulgar. Las demás van claras, y su color dice qué pasa: café sale, verde entra, y azul (Retiré) o turquesa (Transferí) cambia de lugar. Reemplaza al D20 en esos colores. Las claras van lisas y en plata (D26): solo el dibujo grande, el nombre y el ejemplo. El dibujo va sin círculo detrás: en Gasté, el recibo de la barra ([318](318-la-barra-con-los-iconos-llenos.md)) en cobre encendido, porque el cobre más oscuro se pierde sobre el café. Los otros cuatro son de la misma familia, en su color: sobre con billete, pagaré con lápiz, cajero y dos tarjetas (`assets/svg/iconos/secciones/anota-*.svg`). **Aceptado en el chat; falta su número en el lienzo.** En "Cuéntame tu gasto", los cuatro modos llevan la misma casilla y cada uno su color (D27). Descartadas: franja, medallón, todas de color, verdes, blancas y marfil.
- **D26. Todo flota, como "¿Cómo te llamas?"** (aceptado en el chat, falta su número en el lienzo; 2026-12-29). Carlos Mario pidió que el centro y la parte de arriba se vean como la app de hoy: las casillas claras llevan `--fk-metal-plata`; las dos líneas doradas del D24 pasan a un brillo difuminado con un hueco más oscuro entre las dos partes, y la barra va hundida y sin línea, que ya había escogido Astrid ([cómo](https://github.com/estebancuentas140892-star/Finko/blob/main/docs/relevo/factura-al-final/barra-sin-linea.md)). Se usan las piezas del ADR 392 (PR 287: `--fk-saludo-*` y `--fk-esquina-honda`), sin crear otras. El brillo va en el fondo, detrás de Tino: la luz nunca cae sobre él.
- **D27. Cada forma de contarlo, con su color** (Carlos Mario, 2026-12-29; aceptado en el chat, falta su número en el lienzo): Hablar en coral, Leer documento en mostaza, Mensaje en morado y A mano en gris azulado, iguales en los cinco formularios. No repiten los de "¿Qué quieres anotar?", donde el color dice qué pasa con el dinero. El coral lo escogió él frente al frambuesa; aquí no significa vencido, y no se usa en otra parte del +. Se distinguen también sin color, por su forma y su nombre.
- **D28. La pantalla de cómo contarlo pregunta "¿En qué te lo gastaste?"** y la de las categorías, "¿De qué fue?", igual que en Recibí (Carlos Mario, 2026-12-29). "Cuéntame tu gasto" le sonaba raro. Falta su visto: que "¿Qué fue?", al final, pase a "¿Algún detalle?", para que no se confunda con "¿De qué fue?". La primera pregunta va en letra blanca, como un título, sin globo (Carlos Mario, 2026-12-29).
- **D29. Las categorías, de la misma familia que "¿En qué te lo gastaste?"** (en curso, 2026-12-29). Lo pidió Carlos Mario: silueta suelta, metal en su color y huecos, sin el cuadro ni las líneas negras. Ocho dibujados y sin montar ([imagen](../relevo/factura-al-final/imagenes/categorias-por-aprobar.jpg), [tres opciones por categoría](../relevo/factura-al-final/imagenes/categorias-alternativas.jpg), [la página para escoger](../relevo/factura-al-final/iconos/armar.mjs), [cómo se hacen](../relevo/factura-al-final/iconos/categorias.py)). **Falta su visto** y decidir si reemplazan a los del [353](353-las-categorias-con-grosor.md) en toda la app: esos los dibujó el usuario, y allí se habían descartado las líneas como huecos.
- **D11. Hablar enseña a decirlo.** Conserva a Tino, los ejemplos y el micrófono apagado del [338](338-la-persona-enciende-el-microfono.md), y suma dos cosas: la frase partida en qué, cuánto y con qué, que cambia al tocar otro ejemplo; y, mientras oye, qué ya entendió y qué falta.
- **D12. Propuesta que cambia el 338 D1:** quien ya habló tres veces entra con el micrófono encendido. Falta el visto.

## Alternativas rechazadas

- **Una pregunta grande por pantalla, o una lista que se va llenando** (D1): claras, pero la conversación le pareció fuera de lo común.
- **Tres casillas arriba para ir escogiendo** (D1, hasta el 2026-12-29): había que decidir cuál tocar. Finko lo pregunta.
- **Volver y cerrar abajo, los dos arriba a la izquierda, o en el borde de la portada:** abajo se tocan por error; las otras dos obligan a moverlos en toda la app.
- **Cuadros en color vivo con dibujo negro, o en color suave con sello:** Astrid los vio al lado y escogió el profundo.
- **Qué y cómo en la misma pantalla, o cómo junto a los números:** ahorra un toque, pero todo en un solo sitio abruma y confunde.
- **Seguir llenando sobre el papel, con lo que falta resaltado (366):** es lo que no se sentía bien.
- **La animación completa cada vez:** cansa a quien anota varios gastos al día.
- **Un sello que diga "Aprobado":** Finko no confirma pagos, y alguien podría mostrar esa factura como si fuera un comprobante.

## Consecuencias

- Cambia el + de todas las secciones, porque comparten la factura.
- Al programarla sale el código que solo servía para llenar sobre el papel.
- **Se publica por partes, no todo junto** (Astrid, 2026-12-28: "lo que yo digo aprobado es mejor montarlo de una vez"). El plan decía lo contrario, para que nadie viera la app a medias; se cuida partiendo donde cada parte sirve sola.
- **Lo que se apartó de la muestra:** los Tinos de Me llegó, Presté y Transferí son el de la libreta hasta que llegue el suyo; "Leer documento" pregunta si tomar la foto o escoger un archivo; y la franja de la hora toma el color de la barra ([342](342-la-franja-del-celular-es-finko.md)).
- **En Gasté, además** (2026-12-29):
  - La factura nueva solo dice cómo quedó la cuenta recién anotada. Al abrirla después ese saldo ya es otro, y no se dice.
  - "Ver dónde quedó" enrolla el papel en su renglón, y tocar el renglón lo desenrolla.
  - Corregir abre la ventana de siempre, con "Pasar a Fijos". La factura trae Corregir, Borrar y, si lo hay, Ver el documento.
  - En un celular bajito, la fecha y la foto salen después de escribir cuánto: el teclado con cuentas ([387](387-el-teclado-hace-cuentas.md)) ocupa ese espacio.
  - Desde Movimientos, por ahora, solo los gastos del día a día y los ingresos abren su factura.
  - "Anotar otra cosa" no sale en el + de Día a día (D13): ahí ya se sabe que es un gasto.
- **"Me llegó" pasa a llamarse "Recibí"** (Carlos Mario, 2026-12-29, pidió mejorarlo; falta su visto): una palabra, como Gasté, Presté y Retiré, y sirve para un sueldo, una venta o un regalo. Donde arriba dice Me llegó, es Recibí.
- **En Recibí, además** (2026-12-29):
  - En lugar de la foto lleva "Solo esta vez" o "Cada mes": Finko no guarda fotos de los ingresos.
  - "¿De qué fue?" ofrece nueve: Sueldo, Una venta, Un servicio (lo que cobra una manicurista o quien trabaja por su cuenta), Trabajo extra, Arriendo, Pensión, Subsidio, Un regalo y Otro. Lo que se escribe solo lleva "Fue de" si se sabe qué es.
  - Corregir abre las mismas tres preguntas, ya respondidas. El que ya se repartió no se corrige, y se dice por qué.
  - La celebración del primer ingreso espera a que se cierre la factura, para no taparla.
- La muestra y el orden para programarla: [`relevo/factura-al-final`](../relevo/factura-al-final/README.md).

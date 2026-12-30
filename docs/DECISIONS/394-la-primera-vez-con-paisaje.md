# ADR 394: El paisaje y sus colores, en toda la primera vez

- **Fecha:** 2026-12-29
- **Estado:** Aceptada. Astrid aprobó los cuadros 2, 3 y 4 en el lienzo (2026-12-29) y después corrigió el 4 (D17 y D18), que espera su visto. Sale en la SW v1186.
- **Alcance:** en el teléfono, "¿Dónde tienes tu dinero?", "Dime cuánto hay", "¿Dónde más tienes?", "¿Dónde más?" y "Entra con tu familia". Extiende el [392](392-como-te-llamas-con-paisaje.md) y cambia el [385](385-la-primera-vez-para-todos.md) D10 y D22 y el [390](390-tino-escribe-y-el-codigo-con-numeros.md) en esas pantallas.

## Contexto

Astrid aprobó "¿Cómo te llamas?" con paisaje, en claro y en oscuro, y pidió actualizar los demás apartados. Al tocar "Continuar" se pasaba del paisaje a un verde liso con línea dorada: parecían dos aplicaciones.

## Decisión

- **D1. El mismo paisaje arriba,** de día y de noche. Baja un poco: las palmas no cruzan la frase y en la lista se ve el sol o la luna. En un celular bajito queda solo el cielo, detrás del saludo.
- **D2. Todo flota, sin línea dorada:** el mismo brillo difuminado de los dos bordes grandes. Volver sigue en su esquina, hundida y sin línea.
- **D3. De noche, cada espacio con su color:** lo que se escribe y el total, en azul; los lugares puestos, "Otro lugar" y las salidas, en gris; solo lo que acepta, en verde. Cada banco conserva el suyo. Lo que falta, en ámbar.
- **D4. Las teclas de Finko son del mismo lugar:** grises, con los signos en azul. Solo en la primera vez.
- **D5. De día cambia solo lo de arriba y los bordes:** las casillas ya iban a juego.
- **D6. El código familiar se escribe en huecos** (pedido de Astrid, 2026-12-29): las ocho casillas, hundidas como la de aceptar los términos, con el número en blanco. Donde va el siguiente, el ámbar de las casillas y una rayita, sin línea dorada. El ámbar es solo "aquí sigue": un código equivocado se dice con el aviso, y las casillas quedan igual.
- **D7. "Entra con tu familia" se lee de un vistazo** (Astrid, 2026-12-29: en oscuro se perdían tres textos). Escogió el 1 de tres: título dorado y más grande; "Pídelo a quien ya usa Finko" en su propia placa: de plata en claro y, en oscuro, de piedra más clara que la ventana, con letra blanca (en oscuro la plata no le gustó), y "Son 8 números" y los botones principales, más grandes. Los tres pasos, con tres dibujos propios de la familia de "¿Qué quieres anotar?" (381): silueta suelta, metal en su color y huecos, con cosas de Colombia: un mandala tejido, como empieza una mochila wayuu (escogido); el teléfono con sombrero vueltiao (escogido), y la familia bajo una sola ruana (escogida; antes descartó las trenzas, la hamaca y el sombrero de los tres). Se dibujan para su tamaño real: pocos huecos y grandes, porque los pequeños se pierden ([cómo se hacen](../relevo/iconos-familia/iconos.py)), y una flecha, sin cuadros: la A de tres; "Entrando…" es el mismo botón, hundido.
- **D8. Los avisos, con un triángulo que lleva sombrero vueltiao** (escogido por Astrid, 2026-12-29). En naranja vivo cuando falta algo (Astrid, 2026-12-29: el ámbar se confundía con el dorado del título); también en "No se guardó tu dinero", mientras da su visto al rojo. Ese aviso ya no lleva cuadro ámbar: lo dice su dibujo. Descartó la rana dorada (no parece peligro) y dejó de lado las señales sin sombrero, el jaguar, la culebra y el caimán ([cómo se hace](../relevo/iconos-aviso/iconos.py)). Solo en Primera impresión; las demás ventanas, en su turno.
- **D9. El color, solo en el logo** (pedido de Astrid, 2026-12-29). Es la versión que la cuenta de Carlos Mario dejó en el cuadro 4.1 (381 D35, en el PR 281): casillas claras de día y de piedra de noche, y cada logo suelto, en metal del color de su marca. Vale también para la barra del lugar abierto (la de Nequi ya no es morada), los renglones de la lista, aunque haya uno solo (supera el [383](383-el-total-es-el-primer-renglon.md) D7), "¿Dónde más?" y los trece bancos. De noche, un logo oscuro sube de tono y uno negro pasa a plata. Efectivo y "Otro lugar", con los dibujos de un solo metal que Carlos Mario dejó en la 4.1 (381 D34). La casilla de Inicio sin cuentas sigue con su color hasta su turno.
- **D10. Lo que acepta lleva el verde de "Lo hago después"** (pedido de Astrid, 2026-12-29): "Ver mi dinero", "Listo" y el total. "Lo hago después" se distingue por su letra dorada y su tinto. De noche esa franja es azul, y lo que acepta sigue en verde. "Continuar", "Entrar" y todo botón principal de Primera impresión, también: Astrid escogió un solo verde viendo los dos ([imagen](../relevo/colores/verde-principal.webp)). El resto de la app sigue en esmeralda hasta su turno.
- **D11. La calculadora es otra pieza** (pedido de Astrid, 2026-12-29: no se veía la división). Entre ella y lo de arriba va el hueco oscuro que separa el paisaje, sin línea dorada. El fondo de las teclas es un tono más hondo que ellas, y todas tienen borde y sombra: las de la primera fila se perdían. Igual en "Entra con tu familia".
- **D12. Tino va como Astrid lo dibujó:** la torre de siete granos y su color exacto. Claude le había puesto cuatro granos y otra oreja, y Astrid lo devolvió. **Un dibujo de Astrid no se cambia:** solo se le pone el pelo, y cada color vuelve a su tono ([cómo](../relevo/tino/donde/pelo.py)).
- **D13. "Dime dónde está tu dinero", una sola vez** (Astrid, 2026-12-29: "está bien guiar al usuario, pero no colocar cosas tan obvias"). Debajo de "¡Mucho gusto, Laura!", Tino lo pide. Se quitaron "Toca un lugar", "¿Dónde más tienes?" y "¿Dónde más?": ver los bancos ya pide tocar uno. En un celular corto, donde la frase de Tino no cabe, la lleva el cuadro. Cada título sigue para el lector de pantalla, que también oye la pregunta una vez. El espacio que dejan es para Tino. Es regla para toda la app ([DISENO](../DISENO.md), sección 6).
- **D14. La 4.1 es el ejemplo para toda la app** (Astrid, 2026-12-29). Su visto es a ese diseño, en claro y oscuro; no al resto del cuadro 4.
- **D15. "Otro lugar", en el azul noche de "Lo hago después"** (pedido de Astrid, 2026-12-29), en claro y en oscuro. En claro se distingue del verde de "Ver mi dinero"; en oscuro deja de ser gris (cambia la D3).
- **D16. Un logo no pierde su forma al hacerse pequeño** (Astrid, 2026-12-29: las franjas de Bancolombia se juntaban). Su logo suelto es un trazo propio: las mismas tres franjas, con su curva y su inclinación, apenas más delgadas y más separadas, y con menos relieve y sombra, que era lo que llenaba los espacios. Se usa igual en grande y en pequeño. Revisados a 40 px, en claro y en oscuro, Nequi, Daviplata, Davivienda, Efectivo y "Otro lugar" se leen bien. En el resto de la app, dentro de su cuadro y con menos de 30 px, se juntan Bancolombia y el "plata" de Daviplata: la insignia de Día a día (21 px), la factura, "Dónde está tu dinero" de Inicio, los avisos bajo un campo y el selector de banco (22 a 28 px). Se corrigen en su turno.
- **D17. Los bancos de "Otro lugar" pesan igual que los de arriba** (Astrid, 2026-12-29: "siento que les falta algo"). Cada dibujo traía un aire distinto dentro de su cuadro: el lado de la caja los empareja, y de noche llevan el tono más vivo de su marca (Lulo, su lima). "Cerrar" toma el color de "Lo hago después". Los lugares ya puestos llevan la misma casilla que los bancos: en oscuro casi no se veía su borde.
- **D18. Detrás de la calculadora sigue el mismo verde** (Astrid, 2026-12-29: "aquí se ve una línea"). En sus esquinas asomaba el fondo claro de la ventana, y en algunas pantallas quedaba un hilo de un punto. Medido con siete resoluciones, en claro y en oscuro.
- **De paso:** en oscuro ya se leen la nota y la operación debajo del valor, y lo marcado al corregir (errores 5 y 7 del lienzo).

## Lo que no cambia

- La misma pregunta dentro de Inicio, también su texto: su portada es verde noche ([304](304-la-portada-de-inicio-verde-noche.md)) y se revisa con Inicio.
- Las pantallas de los niños y el computador.

## Consecuencias

- Los logos sueltos viven en `modules/infra/logo-suelto.js`; sus dibujos, en `assets/svg/iconos/secciones/suelto-*.svg`. Registrar puede usarlos en su turno.
- En un celular bajito los seis cuadros son más anchos que altos: así Tino ocupa la mitad del ancho.
- Las reglas del paisaje valen para `.pu--saludo` y `.pu--lugares` a la vez, en `styles/saludo.css`.
- Se quitó el estilo que nadie usaba de cuatro piezas viejas, para que la app no pesara más.

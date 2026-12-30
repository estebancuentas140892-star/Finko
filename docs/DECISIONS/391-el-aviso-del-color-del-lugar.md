# ADR 391: El aviso es la pieza del lugar del que habla

- **Fecha:** 2026-12-29
- **Estado:** Vigente, con el visto de Astrid. Cambia la caja del aviso de [301](301-el-estilo-nuevo.md) D7 y [349](349-el-aviso-de-un-pago-y-los-logos-en-claro.md).
- **Alcance:** el aviso que sale al guardar, pagar, quitar o fallar (`ui/toast.js`), en el teléfono. El computador solo cambia el chulo por el logo.

## Contexto

El aviso era una caja blanca con línea dorada, un chulo verde y la X suelta. No se parecía a lo demás, y el chulo no decía qué se había quitado. Astrid pidió que luciera como Finko y escogió entre tres opciones ([imagen](../aprobado/aviso-del-lugar.jpg)).

## Decisión

- **D1. Piezas que encajan, sin caja ni contorno:** arriba, qué pasó; en medio, cómo quedó cada lugar; abajo, qué se puede hacer.
- **D2. Del color del lugar.** Si habla de una sola cuenta, la pieza de arriba lleva su logo y su metal, como su casilla (383 D7): quitarla, guardarla, archivarla o reactivarla.
- **D3. Sin un lugar, en verde.** También si nombra varios, o "Otro lugar" sin dibujo. Ámbar y rojo siguen siendo cuidado y error.
- **D4. Cerrar es la esquina de la pieza,** con la forma de la caneca (385 D17).
- **D5. No tapa volver ni cerrar.** Al empezar a anotar, el aviso espera debajo de la barra.
- **D6. El color, solo en el logo** (Astrid, 2026-12-30: "se sigue viendo como una versión anterior"; reemplaza el fondo de D2). La pieza de arriba es la casilla de la primera vez, clara de día y de piedra de noche, con el logo suelto (394 D9). La X va hundida y sin línea en todos los avisos. Verde, ámbar y rojo cambian con la D8.
- **D7. "Deshacer" es un botón** (Astrid, 2026-12-30: "no que se vea como simple información"). Va en azul, con relieve y una flecha que se devuelve: la de dos flechas parecía "actualizar". Cambia la regla de que la plata deshace.
- **D8. Los colores de siempre, no unos parecidos** (Astrid, 2026-12-30, en tres rondas). Los vio el mismo día: "ahora sí se ve mucho mejor" ([imagen](../aprobado/avisos-al-centro.jpg)).
  - Lo anotado o guardado va en el verde de "Ver mi dinero" (`--fk-selva`). "Deshacer", en el azul del cuadro "¿Cómo te llamas?" de noche (`--fk-noche-cielo`), en los dos temas.
  - Cuidado y lo que no se pudo usan ese mismo metal hondo, en amarillo y en rojo. El pastel no se notaba como aviso.
  - El dibujo va suelto, sin cuadro, y se acomoda al fondo: un gasto muestra el de su categoría, con su metal de noche. El triángulo mide 34 px, y sobre el amarillo va en crema.
  - Entre dos piezas hay una costura verde con luz, no una franja negra. De día, el aviso blanco marca también su borde de arriba (394 D25).
- **D9. Arriba, qué pasó; debajo, un solo dato, y todo al centro** (Astrid, 2026-12-30, entre tres). El dibujo queda a la izquierda y la X a la derecha.
  - "Anotaste $32.000" y "Bancolombia: quedan $850.000", en vez de "Mercado · $32.000", que no decía qué pasó.
  - Cada idea va en su renglón y sin punto final (400). Lo hace `toast.js` con cualquier texto; "p. m." no corta.
  - Pasarse de un límite va en ámbar, no en rojo, como ya decía OBJETIVO. El rojo es solo para lo que no se pudo guardar.
  - Con Tino habla una frase larga: esa sigue a la izquierda.

## Alternativas rechazadas

- **La información a la izquierda, y la cifra en grande** (2026-12-30): la primera deja el aviso cargado a un lado; en la segunda no cabe cuánto queda del límite.
- **Lo anotado sobre la casilla blanca, y un verde, un azul y un amarillo más vivos:** Astrid los vio y pidió los de siempre.
- **El dibujo en un cuadro blanco:** "los íconos nunca deben ir encerrados en cuadros".
- **Siempre verde, con línea dorada en la X:** sobre el fondo verde de una ventana se distingue menos.
- **Un renglón, con Deshacer en la esquina y sin X:** no caben las cifras ni un segundo botón, y no se puede cerrar antes.

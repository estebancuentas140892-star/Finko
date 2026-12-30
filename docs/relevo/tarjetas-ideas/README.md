# El aspecto de las tarjetas de Mis cuentas

> **Para qué sirve este archivo:** cómo se ven las tarjetas y las cuentas de Mis cuentas, según lo que Esteban escogió el 2026-12-30. **Estado:** escogido, falta en el lienzo (PR 322). No está aprobado ni en la app.

![La tarjeta](../../aprobado/mis-cuentas-tarjeta.jpg)

**Lo que escogió:**

- **Tarjeta mate,** en el color de su banco. Sin raya de luz ni motivos colombianos.
- **Por renglones:** el logo con su nombre y, al otro lado, el chip; el pago en grande; debe y cupo con su barra; abajo, "Mi pago" y "Mi tarjeta".
- **Solo el botón que no se está viendo va hundido,** en el color de la tarjeta. Los datos nunca van en un hueco.
- **La billetera de cuero,** bajita, de la que salen las tarjetas, con "Transferir" y "Retirar" y sus íconos aprobados. La fila de hoy sale. La de las tarjetas de crédito lleva "Pagar deuda" y "Ver compras": con "Pagar" y "Mis compras" se podía entender comprar con la tarjeta, o todas las compras.
- **Guardada, recta; afuera, con sus puntas.** Siempre van una detrás de otra, sin separación. La guardada sigue recta por detrás. La que sale también queda detrás de la siguiente, pero se le ven las puntas redondas de abajo.
- **Los logos ya aprobados** en "¿Dónde tienes tu dinero?" (ADR 394 D16), en metal limpio y sin contorno.
- **Davivienda:** la casa en su rojo, sobre una tarjeta vino. Es la excepción al color de su banco: rojo sobre rojo se pierde.
- **Sin el cuadro "¿Cuál de tus cuentas está exenta del 4x1000?"** La pregunta queda dentro de su cuenta de ahorros: "4x1000: ¿Es exenta?", que se toca y ya existe en la app. Mientras no responda, Finko no le descuenta el 4x1000 en esa cuenta. Al programar: quitar `_renderPreguntaMarcada()` y `#tesoreria-gmf-marcada` (`tesoreria/views/cuentas.js`), con sus estilos y pruebas, y mirar cómo se ve en el computador.
- **"Copiar" es una correa de cuero cosido,** el mismo de la billetera: sale del borde de la tarjeta y cierra con un broche dorado. Descartado: el óvalo, la etiqueta de viaje, el parche en hoja, y plano, de plata o del color de la tarjeta.
- **Ahorros y corriente, con dos caras:** "Mi dinero" y "Mi cuenta" ([detalle](ahorros-y-corriente.md)).
- **Al crear una cuenta se pregunta si ahí le pagan** el sueldo o la pensión ([cómo](ahorros-y-corriente.md), sección 3).
- **Todo se pregunta al crear la cuenta o la tarjeta. Lo que la persona no responda queda en su tarjeta, para tocarlo después** (Esteban, 2026-12-30). Nada más se lo vuelve a pedir en otra parte de la sección.
- **Al crear una cuenta, la pregunta del 4x1000 tiene tres respuestas:** "Sí, está exenta", "No está exenta" y "No sé, lo miro después" (Esteban, 2026-12-30). Con la tercera queda "¿Es exenta?" en su tarjeta. Al programar: hoy obliga a decir sí o no (`_validarConGMF()`, en `tesoreria/acciones/cuentas.js`).

**Lo que propone Claude, falta su visto:**

- Los íconos de "Pagar deuda" y "Ver compras", nuevos. "Ver compras" abre Movimientos solo con lo de esa tarjeta; con varias, primero pregunta cuál.
- El avance sale de "Transferir" si llega a la cuenta, y de "Retirar" si es efectivo ([cómo funciona](avances.md)).
- Una tarjeta vencida lo dice en rojo, sobre blanco.

**Descartado:** la casa de Davivienda dorada, plateada o sobre tarjeta perla, metal cepillado, líneas grabadas, negra con borde de color, el logo grande a la derecha, todo al centro, la casilla blanca, el paisaje, la tejida y el tiquete.

- Contraste medido en los textos: 5,3 a 1 o más.
- Para rehacer la imagen: servir la carpeta en el puerto 8123 y `node docs/relevo/tarjetas-ideas/fotos.mjs <carpeta>`. El dibujo está en `ideas.js`.

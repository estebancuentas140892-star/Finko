# El aspecto de las tarjetas de Mis cuentas

> **Para qué sirve este archivo:** cómo se ven las tarjetas y las cuentas de Mis cuentas, según lo que Esteban escogió el 2026-12-30. **Estado:** escogido, falta en el lienzo (PR 322). No está aprobado ni en la app.

![La tarjeta](../../aprobado/mis-cuentas-tarjeta.jpg)

**Lo que escogió:**

- **Tarjeta mate,** en el color de su banco. Sin raya de luz ni motivos colombianos.
- **Por renglones:** el logo con su nombre y, al otro lado, el chip; el pago en grande; debe y cupo con su barra; abajo, "Mi pago" y "Mi tarjeta".
- **Solo el botón que no se está viendo va hundido,** en el color de la tarjeta. Los datos nunca van en un hueco.
- **La billetera de cuero,** bajita, de la que salen las tarjetas, con "Transferir" y "Retirar" y sus íconos aprobados. La fila de hoy sale. La de las tarjetas de crédito también lleva dos opciones.
- **Las tarjetas, montadas una sobre otra,** sin separación, también la abierta. La de atrás sigue recta por detrás: nunca se le ven las esquinas de abajo.
- **Los logos ya aprobados** en "¿Dónde tienes tu dinero?" (ADR 394 D16), en metal limpio y sin contorno.

**Lo que propone Claude, falta su visto:**

- En la billetera de crédito, "Pagar" y "Avance", con dos íconos nuevos. La app ya hace las dos cosas. Una compra se anota con el + ([ADR 289](../../DECISIONS/289-la-seccion-no-repite-el-mas.md)). Al tocar "Avance" se dice que es un préstamo y cobra intereses desde el primer día. Con varias tarjetas, primero pregunta cuál.
- Una tarjeta vencida lo dice en rojo, sobre blanco.

**Falta que escoja:** el color de Davivienda. Sobre su tarjeta roja, la casa roja se pierde. La imagen de arriba lleva la recomendada: roja sobre vino.

![Los colores de Davivienda](davivienda-colores.jpg)

**Descartado:** metal cepillado, líneas grabadas, negra con borde de color, el logo grande a la derecha, todo al centro, la casilla blanca, el paisaje, la tejida y el tiquete.

- Contraste medido en los textos: 7,3 a 1 o más, con Davivienda en vino.
- Para rehacer la imagen: servir la carpeta en el puerto 8123 y `node docs/relevo/tarjetas-ideas/fotos.mjs <carpeta>`. El dibujo está en `ideas.js`; los colores de Davivienda, en `davivienda.mjs`.

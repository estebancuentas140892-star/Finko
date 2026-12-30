# El aspecto de las tarjetas de Mis cuentas

> **Para qué sirve este archivo:** lo que Esteban decidió el 2026-12-30 sobre cómo se ven las tarjetas y las cuentas, y las tres distribuciones entre las que escoge. **Estado:** falta que escoja. Después va al lienzo, que lleva el PR 322.

![Las tres distribuciones](0-juntas.jpg)

**Lo que escogió:**

- **Acabado mate,** en el color de su banco, con el logo en metal y suelto. Sin raya de luz.
- **La billetera de cuero,** bajita, de la que salen las tarjetas. Transferir va en ella.
- El chip y el logo, cada uno en su lado.
- "Mi pago" y "Mi tarjeta", dentro de la tarjeta: el que se ve es la tarjeta misma; el otro, un hueco en su color.
- Que parezca una tarjeta de verdad, sin motivos colombianos.
- El logo de Bancolombia ya aprobado: el de "¿Dónde tienes tu dinero?" (ADR 394 D16).

**Lo que propone Claude, falta su visto:**

- En la billetera, dos opciones: "Transferir" y "Retirar", con sus íconos aprobados. La fila de hoy sale.
- Una tarjeta vencida lo dice en rojo, sobre blanco.
- Conservan sus colores la casa roja de Davivienda, con borde plateado, el rojo de Banco de Bogotá y el punto de Nequi.

| Distribución | Cómo es | Ojo |
|---|---|---|
| 1. Por renglones (recomendada) | Logo con su nombre, el pago solo, y debe y cupo en un hueco. Botones abajo | |
| 2. Como el plástico | Logo grande a la derecha, chip a media altura. Botones abajo | En un celular pequeño es la más alta: 310 px |
| 3. Todo al centro | Logo y pago al centro. Botones arriba | La más alta en los demás: 287 px |

- **Descartado:** metal cepillado, líneas grabadas, negra con borde de color, la casilla blanca, el paisaje, la tejida y el tiquete.
- Contraste medido en los textos: 5,1 a 1 o más.
- Para rehacer las imágenes: servir la carpeta en el puerto 8123 y `node docs/relevo/tarjetas-ideas/fotos.mjs <carpeta>`.

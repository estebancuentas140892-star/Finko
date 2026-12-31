# El orden de Mis cuentas

> **Para qué sirve este archivo:** cómo se ordena y se ve la sección, según lo que escogió Esteban el 2026-12-30 y el 31. Escogido no es aprobado: nada está programado.

**Escogido** (se ve en [`orden.js`](orden.js), que usa [`cobros-diseno`](../cobros-diseno/)):

- **La parte de arriba es un jean** con dos bolsillos, "Cuentas" y "Crédito". El que se ve está abierto, con la billetera adentro; el otro, cerrado con solapa y botón de cobre. Sin tarjetas de crédito, el jean va liso.
- **La billetera:** el cuero café rodea las tarjetas, sin puntadas, porque parecía jean. Lleva un surco y el borde oscuro.
- **Pestañas de cuero "Ahorros" y "Corrientes",** solo si tiene de las dos. Con un solo tipo no salen. Las billeteras digitales van con las de ahorros, y Efectivo se ve en las dos.
- **Los botones en espejo:** Transferir y Retirar, Pagar deuda y Ver compras. El ícono, a la misma distancia de su borde; el texto, centrado en su lado.
- **El sueldo:** correa azul con taches, título y valor grabados. Debajo, los días sueltos empiezan en hoy y el pago se acerca. Nada va en un cuadro pegado.
- **El billete con aspecto de verdad,** detrás del cuero, y uno para cada valor. No dice qué billetes lleva la persona, solo cuánto:

| Efectivo | Billete | Color |
|---|---|---|
| Menos de $10.000 | La ballena del Pacífico | azul |
| De $10.000 a $19.999 | La rama de café | rosado |
| De $20.000 a $49.999 | El sombrero vueltiao | naranja |
| De $50.000 a $99.999 | La orquídea | morado |
| $100.000 o más | Las palmas del Cocora | verde |
| Nada | Ninguno: se ve el forro vacío | cuero |

**Falta escoger:**

1. **El día del sueldo.** El gancho dorado con la fecha le llamó la atención, y propuso un billete que salga de una abertura, como en un cajero. Tiene tres opciones y el gancho.
2. **Los íconos de Ahorros y Corrientes:** hoy van sin íconos ([`iconos.mjs`](iconos.mjs)).

**Falta su visto** de los cinco billetes.

**Descartado:** arriba, el cuero azul o café, el paisaje, el estuche de monedas y el cajero. Para señalar el bolsillo, el parche, la marquilla y la placa. En el sueldo, el sobre, el almanaque, las monedas, el camino del mes y la línea amarilla. En los íconos, marranito, libreta, mata, mochila, tienda y celular. Los nombres "Lo tuyo", "Débito" y "Prestado".

**Siguiente paso:** dejar en `orden.js` el día del sueldo que escoja (función `otras`), quitar los demás, rehacer las fotos con `tablero.mjs` y subir al lienzo, con el tablero nuevo `Q-orden`.

**Propuesto por Claude, sin respuesta:**

- "Agregar cuenta" e "Ingreso fijo" salen: se crean desde el + (ADR 289 D3), cuando el + ya pida el cupo de una tarjeta y un ingreso que todavía no llega.
- "Solo informativo", que hoy sale vacío (BUG-069), se quita.
- "Repartir mi ingreso" queda adentro, al tocar el sueldo.

**Lo que queda por mirar:** con varias cuentas, la fecha del sueldo queda abajo y hay que deslizar.

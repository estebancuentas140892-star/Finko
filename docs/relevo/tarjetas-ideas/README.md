# Ideas para el aspecto de las tarjetas

> **Para qué sirve este archivo:** las cuatro ideas que se le mostraron a Esteban el 2026-12-30 para las tarjetas de Mis cuentas. **Estado:** el mismo día escogió el logo en metal de la 1 sobre la tarjeta actual ([imagen](../../aprobado/mis-cuentas-logo-en-metal.jpg), idea `actual` en `ideas.js`). Falta su visto en el lienzo, que lleva el PR 322.
>
> **Cómo queda:** el color del banco, la franja y el chip de hoy. Abierta, el logo va grande y suelto a la derecha; salen el cuadro del logo y la marca de agua. En "Mi tarjeta", vencida, en un celular pequeño o con letra grande, el logo se achica; en estos dos últimos, además, sale el chip.

![Las cuatro](0-las-cuatro.jpg)

| Idea | Qué cambia | Ojo |
|---|---|---|
| 1. Logo en metal | Casilla neutra, el color va en el logo | Deja los colores del banco del ADR 372 |
| 2. El paisaje de tu banco (recomendada) | Lomas y palmas en los tonos del banco; el logo es el sol | |
| 3. Tejida | Una faja tejida, con una figura por banco | Las figuras son inventadas |
| 4. Tiquete con la fecha | La fecha de pago, en grande, en un cabo del color del banco | Deja casi todo el color del ADR 372. Vencida va en rojo, igual que un banco rojo: lo distingue "Venció el". Con la letra al 130 % en 360 px, una cifra se corta |

- La información es la que ya escogió: "Mi pago" y "Mi tarjeta", sin número de la tarjeta.
- Descartada antes de mostrarla: la tarjeta que se llena con lo que debes, porque la línea cruzaba las letras.
- Contraste medido en los textos: 5,9 a 1 o más.
- El billete de Efectivo no cambia.
- Para rehacer las imágenes: servir la carpeta en el puerto 8123 y `node docs/relevo/tarjetas-ideas/fotos.mjs <carpeta>`.

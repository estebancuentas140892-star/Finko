# ADR 331: La parte de arriba, en metal

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia el brillo de la portada del [ADR 321](321-la-parte-de-arriba-como-inicio.md); su forma, su orden y sus colores siguen.
- **Alcance:** el teléfono, en los tres niveles: todas las secciones, Registrar y Buscar. El primer uso, el computador y el niño no cambian.

## Contexto

Los botones, los cuadros y la barra de abajo ya eran de metal, y la parte de arriba seguía lisa. El usuario pidió llevarle el mismo efecto. Antes había pedido que no se vieran cortes de color entre el nombre, las pestañas y la cifra (ADR 321, D2).

## Decisión

- **D1. Dos luces arriba y una sombra abajo.** La luz grande cae en la esquina izquierda y la pequeña en la derecha; hacia la curva el color se oscurece.
- **D2. Las luces son una sola pieza encima de todo** (`.section::before`), que se apaga antes de su borde. Pintadas en cada bloque se notaría dónde termina uno y empieza el otro.
- **D3. La luz mide según la portada:** larga donde hay cifra o pestañas, corta donde solo está el nombre, para que en oscuro no se riegue sobre la lista.
- **D4. En Gastos la sombra es más suave,** porque las pestañas se quedan arriba al bajar y con la sombra entera se vería un corte.
- **D5. El nombre y el rótulo de Inicio se leen con la luz encima:** lo mide `portadas.test.js`, porque axe no ve los degradados.

## Alternativas rechazadas

- **Un degradado fijo a la pantalla (`background-attachment: fixed`).** Uniría los bloques sin una pieza aparte, pero Safari en iPhone no lo respeta.
- **La misma luz de los cuadros de bancos, casi blanca.** El nombre dejaría de leerse en los colores claros.

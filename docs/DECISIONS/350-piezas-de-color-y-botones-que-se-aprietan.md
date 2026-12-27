# ADR 350: Las piezas de una ventana llevan color sin línea, y sus botones se ven para apretar

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta el [ADR 349](349-el-aviso-de-un-pago-y-los-logos-en-claro.md) (D2 y D3) y el [ADR 344](344-botones-dorados-y-ventanas-de-finko.md).
- **Alcance:** en el teléfono, el aviso de un pago, "Este pago usa tu fondo" y los pares de botones al pie de las ventanas. El modo niño no cambia.

## Contexto

La línea alrededor de cada pieza separaba bien, pero se veía plana junto a la tarjeta de una cuota, que se distingue solo por su color. Los botones de apoyo, claros y con borde, no parecían botones. Y "Este pago usa tu fondo" seguía en dos frases con una barra café.

## Decisión

- **D1. Las piezas van sin línea, con un degradado suave.** En claro, celeste lo que tienes y rosado lo que debes, el color de Deudas (`debe: true` en `cifras`). En oscuro, las dos sobre el verde.
- **D2. Cada metal dice qué hace el botón,** con relieve, y se hunde al apretarlo. El texto siempre lo dice también.
  - **Esmeralda, con letra blanca:** confirma, guarda o continúa. Uno por ventana. Cambia el dorado del [ADR 344](344-botones-dorados-y-ventanas-de-finko.md).
  - **Oro:** solo el + de Registrar y dónde estás (el apartado abierto, la sección en la barra). Si aceptar también fuera dorado, un mismo metal diría dos cosas.
  - **Plata:** deshace o deja como está. Es el de siempre para un botón de apoyo.
  - **Cobre:** corrige un dato ("Me cobraron más").
  - **Acero azul:** cambia por otra opción ("Con otra cuenta").
  - **Rojo:** elimina.
  - Se pide con `data-metal`; los colores son `--fk-metal-*`. La plata cambia con el tema: clara sobre la ventana verde y oscura, con letra blanca, sobre la blanca, donde la clara se perdía. En todos, el brillo se queda arriba y la letra se lee a 4,5 a 1 o más.
- **D3. Dos botones al pie de una ventana encajan** (`.ano-dias` en el pie): el que resuelve, a la derecha, o abajo si no caben lado a lado.
- **D4. "Este pago usa tu fondo" usa las mismas piezas** (`.cifras-piezas`): lo que sale en dorado y lo que queda en verde, con una barra de esos dos colores.
- **D5. Sobre una ventana verde, los textos de color van más claros** (`--fk-ventana-cuidado`, `-peligro`, `-debes`, `-te-deben`). Con el ADR 344 habían quedado por debajo de 4,5 a 1. "Siguiente" vuelve a verse apagado mientras falta escribir.

## Alternativas rechazadas

- **Las dos piezas en celeste:** más parejo, pero el color no decía nada.
- **Los botones de apoyo todos en verde:** se veían para apretar, pero no se distinguía qué hace cada uno.
- **Un metal más para cada caso:** con más de cinco, el color deja de decir algo.

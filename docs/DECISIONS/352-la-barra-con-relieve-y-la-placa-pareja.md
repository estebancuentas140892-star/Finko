# ADR 352: La barra de abajo tiene relieve, y los botones de arriba miden lo mismo

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta el [ADR 330](330-la-barra-de-abajo-en-metal.md) (los íconos y Registrar) y el [ADR 335](335-arriba-sin-nombre-y-en-placa.md) (la sección abierta).
- **Alcance:** en el teléfono, la barra de abajo y la placa de secciones de Gastos y de Ahorro. El modo niño y el escritorio no cambian.

## Contexto

Con los botones que se aprietan ([ADR 350](350-piezas-de-color-y-botones-que-se-aprietan.md)), la moneda de Registrar y los íconos se veían planos. Arriba, cada botón medía lo que su palabra: Fijos era angosto, Día a día ancho, y al pasar a Principiante, sin Inversión, el espacio quedaba mal repartido.

## Decisión

- **D1. Registrar es una tecla dorada** que sale por encima de la barra y baja al apretarla (`--fk-barra-tecla*`). Es el único botón dorado de la app.
- **D2. Los íconos de la barra tienen grosor:** los mismos dibujos, un poco más grandes, con un canto oscuro en dos pasos y sombra. El de la sección abierta se enciende en dorado y sube.
- **D3. Arriba, la sección abierta es una tecla apretada con luz dorada abajo** (`--fk-metal-abierta`). La luz dorada dice "estás aquí" en las dos barras; lo que sale se aprieta.
- **D4. Los botones de arriba miden lo mismo,** abiertos o cerrados. Si falta uno, los demás se reparten su lugar por igual. Cada uno pide `--parte-ancho`, lo que mide el nombre más largo; si no caben, van dos y dos, y la letra no se achica.

## Alternativas rechazadas

- **La sección abierta de abajo sin dorado** (hundida, esmeralda o en verde claro): el usuario prefirió la luz dorada. La esmeralda, además, ya dice "aceptar".
- **Los íconos sobre teclas verdes:** los dibujos quedaban más pequeños y todo parecía pedir un toque.
- **Arriba, el color de cada sección:** no se parece a la señal de abajo.
- **Arriba, una pestaña de carpeta:** choca con la curva de la placa en las puntas.

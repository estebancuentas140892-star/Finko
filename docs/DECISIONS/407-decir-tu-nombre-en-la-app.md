# ADR 407: "Decir tu nombre", como llegó a la app

- **Fecha:** 2026-12-31
- **Estado:** Aceptado (Esteban aprobó la ventana en claro y oscuro). Lleva a la app el [ADR 405](405-el-tema-oscuro-azul-y-piedra.md) D3, D8 a D11, D15, D16 y D18, solo en esta ventana. Reemplaza el [392](392-como-te-llamas-con-paisaje.md) en los bordes con brillo, los botones y el tamaño de la mano, y el [399](399-finko-abre-como-el-celular.md) D4.
- **Alcance:** la primera ventana del adulto, en el teléfono y en los tres niveles. El niño, los lugares y el valor no cambian.

## Contexto

El dibujo aprobado traía el celular parado y acostado, en claro y oscuro. Al usarlo como lo haría cualquier persona salieron casos que el dibujo no tenía: el teclado abierto, un nombre larguísimo, un mensaje del banco pegado como nombre y la primera vez sin internet.

## Decisión

- **D1. Todo lo de esta ventana vive en `styles/nombre.css`,** con `#form-onboarding.pu--saludo`. `saludo.css` conserva lo del computador y lo que comparten las demás.
- **D2. El sol o la luna cambian el tema y queda guardado.** Con eso se va la regla que quitaba el "oscuro" que puso la hora (399 D4).
- **D3. El nombre se ve completo.** En un renglón hasta los 20 px; si no cabe, en varios, desde 22 y nunca por debajo de 16. En el saludo, si ni a 14 px cabe, dice solo "¡Hola!".
- **D4. Un mensaje pegado no es un nombre.** Con un valor en pesos, un enlace, "algo: algo" o varias palabras y un número largo, avisa "Es un mensaje. Escribe solo tu nombre". Lo dice `infra/nombre-persona.js`.
- **D5. Tino va de fondo, en dos capas,** no como imagen: sin internet no sale el ícono de imagen rota. Cada tema carga solo los suyos, y los cuatro quedan guardados para abrir sin red.
- **D6. La mano toca y ahí se hunde la casilla** (Esteban, 2026-12-31). Bajan y suben juntas, y el fondo se oscurece parejo. Antes la sombra crecía hacia adentro: la luz quedaba en un cuadro y la casilla se oscurecía sin que la mano la tocara.

## Lo que se apartó del lienzo

- **Con el teclado abierto,** Tino y el paisaje ceden su espacio: la casilla y "Continuar" siguen a la vista.
- **El triángulo del aviso** conserva el de toda la app, con su sombrero.
- **En el computador** solo cambian la frase, "Te ayudo con tu dinero", y el dibujo de Tino, que son los mismos del teléfono.
- **Con contraste alto,** una línea marca el borde en lugar de la sombra.

## Alternativas rechazadas

- **Cortar el nombre con puntos suspensivos:** la persona no puede revisar lo que escribió.
- **No dejar seguir con un nombre largo:** hay nombres de cinco palabras.
- **Subir el tope de peso de los estilos:** se quitaron clases que nadie usaba.

## Consecuencias

- Mientras llegan las otras, de esta ventana se pasa a "¿Dónde tienes tu dinero?" con el verde de antes. Se nota el cambio.
- Los colores son `--fk-nom-*`, en `tokens.css` y `themes.css`. Al programar el valor y la lista (405 D8) se reutilizan.

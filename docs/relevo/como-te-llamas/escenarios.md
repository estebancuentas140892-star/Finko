# "¿Cómo te llamas?" probada como quien menos sabe

> **Para qué sirve este archivo:** qué se probó en la pantalla del nombre, qué se entiende y qué no. Lo pidió Astrid el 2026-12-29.
> En claro y en oscuro, en 393 px; los avisos, además, en 320, 360, acostado y con letra al 130 y al 200 %.
> Se borra al publicar lo que se escoja.

## Se entiende

- Sin nada, solo la casilla, espacios, un número, un correo o caritas: el nombre queda en ámbar y dice qué escribir.
- Con el teclado abierto y sin nombre: se ve solo el nombre, con su aviso, y Continuar.
- Tocar Continuar muchas veces: no se daña ni se salta nada.
- Tocar el texto marca la casilla. Tocar a Tino o el logo no hace nada.
- "Leer", un documento, el código familiar y volver: el nombre sigue escrito.
- El atrás no cierra la pantalla. "Es para un niño" pide aceptar otra vez: ahí acepta quien lo cuida.
- Nombre larguísimo, pegado en dos renglones o en minúscula: cabe y queda bien.
- Una sola letra, o "Laura 300", pasan: Finko no discute un nombre.
- Cerrar antes de Continuar: empieza de nuevo. Nada se guarda sin aceptar.

## No se entiende

1. **Escribe el nombre y toca Continuar con el teclado abierto:** el teclado baja y nada dice qué falta. El aviso sale al segundo toque.
2. **Falta aceptar:** la casilla queda en ámbar, vacía, y el texto casi no cambia ("Acepto" por "Acepta"). No dice que hay que tocarla.
3. **Volvía, borraba el nombre y tocaba Continuar:** pedía escribirlo con el nombre anterior puesto. Arreglado; prueba en `primer-uso.test.js`.
4. **Continuar con la tecla del teclado del celular:** sale una línea oscura alrededor del renglón de aceptar. Es la marca de foco. Falta quitarla al tocar y dejarla para quien usa un teclado físico.

## Propuesta para 1 y 2, falta que escoja

El aviso sale desde el primer toque y dice "Toca aquí para aceptar los términos". A Astrid le gustó una mano dentro de la casilla, pero no plana ([imagen](mano.jpg), [dibujo](mano.mjs.txt), [animación](animacion.mjs.txt)):

- Opción 1: plateada. Opción 2: dorada.
- **Opción 3, recomendada:** verde esmeralda, el color de aceptar.
- Opción 4: la mano de Tino, que dibuja Astrid.

La mano presiona dos veces y se queda quieta; con menos movimiento, no se mueve.

Al marcarla vuelve "Acepto los términos y el tratamiento de mis datos". La de los niños cambia igual.

No se probó en un celular con lector de pantalla: se revisaron los nombres y el orden que recibe.

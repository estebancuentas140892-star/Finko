# Que resalte "Listo" y no "Borrar"

> Para qué sirve: tres formas para las dos teclas de "¿Cuánto tienes?". **Propuesta: falta escoger.** No está en la app ni en el lienzo.

- **El problema:** de día, Borrar es la tecla más oscura y llama más que "Listo", que va en verde claro. Contradice lo que buscaba el [ADR 408](../../DECISIONS/408-cuanto-tienes-en-la-app.md), D11.
- **Las tres** ([imagen](tres-formas.jpg), estilos en `formas.mjs`). En todas, "Listo" va en verde fuerte de día y verde claro encendido de noche, y Borrar sin relleno:
  1. Borrar con flecha, en cobre. Choca con lo que Esteban descartó el 2026-12-31: flecha, dibujo y naranja en borrar.
  2. **La recomendada:** Borrar con la palabra, como una tecla más. Nada cambia de sitio.
  3. "Listo" ancho en la última fila, y Borrar encima, al lado del 9. Cambia el orden de D10.
- **Revisado:** 393x873 y 320x568, de día y de noche, sobre la app real. Falta: acostado, letra al 130 % y celular de verdad.

**Cuando se escoja**

1. Corregir el ADR 408 (D9 y D11; con la 3, también D10), [DISENO](../../DISENO.md) ("Teclas en relieve; llenas, aceptar y borrar") y las [teclas en relieve](../dime-cuanto-hay/README.md). Avisar a la cuenta de Esteban, que las publicó.
2. Las mismas teclas van en los demás valores (PR 308) y debajo de la tarjeta de "Otro lugar" (PR 309): avisar en los dos.
3. "Listo" usa hoy el color de "Continuar" (`--fk-nom-seguir`): el suyo va en un token aparte, para no cambiar los demás botones.

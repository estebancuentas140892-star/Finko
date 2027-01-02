# "¿Cómo te llamas?": lo que escogió Astrid

> Escogido el 2027-01-02. Está en el lienzo: "1 Primera impresión · Decir tu nombre". Falta su visto. **Nada está en la app.** Lo publicado sigue siendo el [ADR 407](../../DECISIONS/407-decir-tu-nombre-en-la-app.md).
> Se borra cuando esté en la app.

## Qué cambia

- **"Continuar" se ve apagado** y se llena de verde, una vez, cuando hay nombre y aceptación. Se toca igual: avisa qué falta o sale la mano de Tino. Así respeta la razón del [ADR 271](../../DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md), que pedía no apagarlo.
- **Con el nombre escrito, la pregunta pasa a "¡Mucho gusto, Laura!"** y las rayitas de la voz de Tino salen una vez. Hoy dice "¡Hola, Laura!" y sigue preguntando "¿Cómo te llamas?".
- **En un celular bajito el paisaje va más pequeño:** las palmeras no quedan detrás del saludo.

## El espacio de abajo

La misma franja hundida de hoy, con dos a la vista: **"Para un niño" y "Código familiar"**. Al tocar una no se abre otra ventana: cambia la pregunta en la misma casilla, y en el lugar de la que se tocó queda "Para mí", para volver.

- **Para un niño:** "¿Cómo se llama?", y acepta quien lo cuida.
- **Código familiar:** la casilla muestra sus ocho lugares, dice dónde se saca y el botón pasa a "Entrar". Un código escrito donde va el nombre se reconoce solo.
- Al volver a "Para mí", el nombre ya escrito sigue ahí.

**Descartado por Astrid** (2027-01-02):

- Dos enlaces subrayados: "es lo mismo de todas las apps".
- La frase "Este Finko es para mí" con una tecla clara, una entrada con dos tarjetas grandes, y dos tarjetas de color que se asoman: "llaman demasiado la atención", quitan la vista de lo principal y pierden la identidad de la app.
- Una sola franja "Es para un niño", y la ruana en la esquina: no gustó ninguna, y no se veía dónde va el código familiar. **El código va siempre a la vista.**
- "Para mí" desde el principio, con luz dorada en la escogida: sobra, la ventana ya es para quien la abre.

## Falta escoger: el texto de arriba

Astrid preguntó el 2027-01-02 si está bien distribuido. Hoy son tres renglones casi del mismo tamaño (22, 16 y 28 px), pegados al borde, con un hueco antes de Tino. En las tres formas el saludo queda en un renglón, la pregunta sube a 36 px y el bloque va en la mitad del espacio libre:

| Forma | Cómo es | En contra |
|---|---|---|
| **1. En dos niveles** (recomendada) | saludo pequeño y, debajo, la pregunta en grande | ninguna regla |
| 2. A la izquierda | igual, en línea con la casilla | lo corto va centrado (ADR 400, D1) |
| 3. La pregunta primero | el saludo queda debajo | pregunta antes de presentarse |

En `marco.html`: `#idea1-texto1`, 2 y 3. Se miraron en 320, 360, 393 y 430 px, con nombre corto y largo. **Falta,** con la que escoja: acostado, con el teclado abierto y en el lienzo.

## Con qué choca, al programarlo

- **[ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md) D8,** de Esteban: se conserva la franja hundida con dos; cambian las palabras y se quita la línea entre ellas.
- **"Anota dónde está tu dinero"** ya saluda con "¡Mucho gusto, Laura!": ahí se quitaría.
- **Reemplaza** la ventana del niño y la hoja "Entra con tu familia" ([394](../../DECISIONS/394-la-primera-vez-con-paisaje.md)), y acorta el texto que acepta quien lo cuida: revisarlo antes de programar. Las teclas de "Pegar" del código se conservarían.

## Cómo se ve

`python3 docs/relevo/como-te-llamas/arma.py <carpeta>` arma la muestra con los estilos de la app; después, servir esa carpeta. Lo escogido está en `marco.html`.

`node docs/relevo/como-te-llamas/tablero.mjs <muestra> <salida>` arma las dos hojas del lienzo, de día y de noche, y las pantallas que también salen en "Escoger el tema" y "Mejoras por decidir". Las de antes están en el lienzo, en `project/antes/nombre/`.

**Se miró** simulado, de día y de noche: 320x568, 360x640, 393x873, 430x932, 780x360 y letra al 130 %. **Falta:** un celular de verdad, el teclado abierto en el lienzo y contraste alto.

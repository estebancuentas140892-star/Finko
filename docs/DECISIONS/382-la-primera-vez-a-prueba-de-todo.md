# ADR 382: La primera vez, a prueba de todo

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Completa el [ADR 378](378-la-primera-vez-sin-tropiezos.md), el [271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md) y el [120](120-separador-de-miles-en-todos-los-campos-de-dinero.md).
- **Alcance:** la Primera impresión. El D3 rige en todo campo de dinero.

## Contexto

El usuario pidió revisar la primera vez pensando en quien menos sabe usar un celular. Al recorrerla:

- Un celular o un correo escritos como nombre pasaban, y Finko saludaba al número todos los días.
- "maria" y "LAURA" quedaban así.
- "50 mil" quedaba en $50, sin decirlo. Con $50 se seguía sin preguntar.
- Un dedo pegado dejaba un número enorme, cortado en la pantalla.
- El aviso decía "Si no hay nada, escribe 0", y el teclado de Finko no dejaba escribir 0.

Las cuatro primeras las aprobó el usuario como sugerencias 7 a 10 del lienzo. La última salió al probarlas.

## Decisión

- **D1. Un número o un correo no pasan por nombre.** Lo dice y lo pide otra vez, sin borrar lo escrito. Basta una letra y que no haya arroba: los nombres raros pasan.
- **D2. El nombre queda con su mayúscula,** solo si se escribió todo en minúscula o todo en mayúscula. "de", "la" y "los" van en minúscula, y unas iniciales ("JP") no se tocan.
- **D3. "50 mil", "1,5 millones" y "2 millones 300 mil" se entienden** en todo campo de dinero. Las letras se ven mientras se escribe y toman sus ceros al salir del campo.
- **D4. Con menos de $1.000 pregunta:** "¿Son $50 o $50.000?", con las dos respuestas para tocar. Al contestar, sigue con lo que la persona iba a hacer.
- **D5. Desde $1.000 millones pide revisarlo,** con "Corregir" y "Sí, es ese". Lo más que recibe es $999.999.999.999, como el teclado de Finko, y se ve completo.
- **D6. El 0 se puede escribir** donde se pregunta cuánto hay (`data-con-cero`).

Lo contestado se guarda con el borrador: no se vuelve a preguntar por ese valor.

## Lo que se apartó del lienzo

- La muestra tenía un solo botón, "Son $50.000". Quien sí tiene $50 no veía cómo seguir: ahora hay dos.
- El aviso del nombre dice "Es un número", más corto, para que quepa en un renglón a 320 px.

## Alternativas rechazadas

- **Poner los ceros sin preguntar:** hay quien tiene $350 en una cuenta.
- **Preguntar mientras se escribe:** todo valor pasa por menos de mil antes de estar completo.
- **Permitir el 0 en todos los montos:** un gasto o un abono de $0 no existe.

## Consecuencias

- `desdeMiles()` lee esas palabras en cualquier campo. El dictado sigue con su propio lector, que entiende mucho más.
- El nombre que se cambia en Ajustes y el valor de una cuenta en Mis cuentas no preguntan todavía: se revisan en su sección.
- Pruebas: `nombre-persona.test.js`, `miles.test.js`, `teclado-finko.test.js` y `primer-uso.test.js`.

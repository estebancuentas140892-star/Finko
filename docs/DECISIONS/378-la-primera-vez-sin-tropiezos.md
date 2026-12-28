# ADR 378: La primera vez, sin tropiezos

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Cambia la última parte del D5 del [ADR 346](346-la-pantalla-del-nombre-queda-fija.md) (a dónde lleva el atrás) y completa el [ADR 363](363-un-lugar-a-la-vez.md).
- **Alcance:** la Primera impresión, los documentos legales y todo campo de dinero.

## Contexto

El usuario pidió dejar cada sección lista antes de pasar a la siguiente, probándola hasta lo más mínimo. Al recorrer la primera vez botón por botón:

- Tocar Términos, Mis datos o Privacidad parecía no hacer nada. El documento se abría detrás, y aparecía después sobre Inicio. Se pedía aceptar algo que no se podía leer. Pasaba igual a quien se le pide aceptar una versión nueva.
- Tocar dos veces seguidas "Continuar" abría un banco que nadie escogió.
- Con un banco abierto por error, volver llevaba hasta el nombre.
- "Escribe cuánto tienes" seguía ahí con el valor ya escrito.
- El atrás no cerraba "Entra con tu familia", y tocar afuera tampoco.
- Con cinco lugares o más, "Suman" se escribía encima de la lista.
- "$2.500.000,00", copiado del banco, quedaba en $250.000.000.

## Decisión

- **D1. El documento se abre encima de quien lo pide.** Entre dos ventanas abiertas se ve la última de `index.html`: `#modal-legal` va después de `#onboarding` y de `#aceptacion-legal`.
- **D2. Un toque doble cuenta como uno.** Si la pantalla cambió, un segundo toque en el mismo sitio antes de 0,4 segundos no hace nada. Solo rige en la primera vez.
- **D3. Volver devuelve un paso.** Con un lugar abierto lleva a los lugares; de ahí, al nombre. Si el valor ya está escrito, se conserva. Quien tocó un solo lugar en Inicio vuelve a Inicio. El atrás y tocar afuera cierran la hoja del código.
- **D4. El total es el primer renglón,** desde dos lugares: "En total tienes" y la cifra. "Otro lugar" va fijo encima de "Ver mi dinero", cerca del pulgar, y siempre se lee completo. Lo que pasa por debajo no se ve. El usuario la escogió el 2026-12-28 entre tres; las otras ponían el total sobre el verde, con los dos botones en un renglón o con los lugares de a dos. "Suman" en el pie tapaba "Otro lugar".
- **D5. Un valor pegado con centavos se lee bien,** en toda la app: sin "Mostrar centavos", la coma con dos cifras al final se quita. Un lugar no arranca en negativo.

## Alternativas rechazadas

- **Subir solo el `z-index` de los documentos:** se verían encima, pero Escape y el atrás cierran la última del documento, y seguiría siendo la otra.
- **Bloquear los botones un momento tras cada pantalla:** frenaba también a quien toca rápido en otro sitio.
- **Contar los toques con `event.detail`:** no todos los navegadores del teléfono lo cuentan igual.

## Consecuencias

- Una ventana que se abre desde otra va después de ella en `index.html`.
- Un valor escrito dígito a dígito con coma ("1500,50") todavía se lee como 150.050: mientras se escribe no se sabe que son centavos. El teclado de Finko no tiene coma.
- Pruebas: `primer-uso.test.js`, `leer-documentos.test.js` y `miles.test.js`. Falta un celular real para el atrás de Android.

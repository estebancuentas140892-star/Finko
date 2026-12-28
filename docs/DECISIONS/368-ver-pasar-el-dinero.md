# ADR 368: Al transferir o retirar se ve pasar el dinero

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Completa el aviso del [ADR 349](349-el-aviso-de-un-pago-y-los-logos-en-claro.md).
- **Alcance:** el aviso después de pasar dinero entre dos cuentas propias o de retirar, desde el + y desde "Transferir o retirar", en teléfono y computador. El modo niño no cambia.

## Contexto

El usuario pidió una animación: el banco que recibe toma el lugar del otro, con flechas en la mitad, y billetes que salen de un cajero al retirar. Además, desde Mis cuentas no salía ningún aviso al terminar: solo lo oía quien usa lector de pantalla.

## Decisión

- **D1. El dinero cruza.** Los billetes salen de un banco, pasan por las flechas y quedan en el otro, que crece y lleva el visto. Cada banco queda en el mismo orden que sus valores, debajo.
- **D2. Un retiro sale de un cajero** con el logo del banco en la pantalla. Es retiro lo que llega a efectivo desde una cuenta que no lo es. Llevar efectivo al banco es una transferencia.
- **D3. Un solo aviso en los dos caminos:** qué pasó, lo que cobraron, cuánto queda en cada lugar, "Deshacer" y "Ver". Lo arma `loQuePaso()` en `modules/ui/dinero-pasa.js`.
- **D4. Se mueve una sola vez,** unos dos segundos, sin frenar nada. Con "menos movimiento" se ve quieta en el final. Con el ojo cerrado se ve la escena sin los saldos.
- **D5. Primero la información.** Si en un celular pequeño el aviso no cabe, se va la escena y quedan los valores.

## Alternativas rechazadas

- **Los bancos cambian de lugar** y los billetes se quedan quietos (la primera idea): se vieron las dos en movimiento y el usuario escogió la otra. Los bancos quedaban en el orden contrario al de sus valores.
- **Los valores contando hacia arriba o hacia abajo:** por un momento se leería un saldo que no es.

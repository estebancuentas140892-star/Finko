# ADR 377: El pago que no se guardó

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Completa el [ADR 301](301-el-estilo-nuevo.md) en Inicio.
- **Alcance:** todo lo que paga un fijo o una deuda, en los tres niveles. El cuadro de Inicio, en el teléfono; su dibujo aprobado está en la página Inicio de "Finko · Rediseño".

## Contexto

Con el celular sin espacio, Finko decía "Pagaste la luz" y al volver a abrir el pago no estaba. `save()` escribe un momento después y no dice si pudo.

## Decisión

### D1. Se comprueba antes de decir que quedó

- Al pagar se escribe de una vez y se mira si cupo (`infra/guardado.js`). Si no cupo, el pago se deshace: lo que se ve es lo que hay guardado.
- En Inicio lo dice un cuadro ámbar encima de los grupos. El pago pasa de primero en el suyo y su botón es "Intentar otra vez", con la misma cuenta y el mismo valor.
- "Todo lo demás sigue guardado" solo sale si se comprobó.
- En las demás pantallas lo dice un aviso con el mismo botón. El formulario del abono queda abierto, con lo que la persona escribió.
- Varios pagos juntos, y los automáticos con sus ingresos: o quedan todos o no queda ninguno.
- El cuadro vive en memoria. Si se cierra Finko, el pago vuelve a salir con "Ya lo pagué".

### D2. Deshacer es volver a la foto de antes

`recordarDinero()` guarda los saldos, los compromisos y los registros que había, y devuelve eso mismo. Restar el pago al revés fallaba si se pagaba más de lo que se debía: la deuda no baja de $0 y al deshacer quedaba más alta.

## Alternativas rechazadas

- **Dejar el pago en pantalla y reintentar solo:** la persona cerraría Finko creyendo que quedó.
- **Comprobar en cada `save()`:** quita la espera de 200 ms que mantiene la app rápida. Solo se comprueba donde un "Listo" falso hace daño.

## Consecuencias

- Al borrar un saldo en "Ponte al día" sin escribir otro, la cuenta quedaba en $0. Ahora queda como estaba.
- Anotar desde el +, "Ponte al día", "Distribuir mi ingreso", Metas, Reservas y el Fondo todavía no lo comprueban: solo sale el aviso general.

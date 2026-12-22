# ADR 278: Una factura con varios servicios se reparte o se guarda como un solo pago

> Estado: Aceptado
> Fecha: 2026-12-22
> Amplía: [277](277-fijos-se-pagan-contandolo.md) (retira su límite sobre la factura con varios servicios), [275](275-una-sola-pantalla-para-anotar.md), [257](257-la-cuenta-que-cambia-deja-su-valor-nuevo.md). Solo el teléfono.

## Contexto

En varias ciudades la luz, el agua, el gas y el aseo llegan en una sola factura. Finko la tomaba como un pago: o quedaba en uno de los fijos con el valor de todos, o la persona la partía a mano. Y el mensaje del banco solo trae el total.

## Decisión

### D1. Los valores salen de la factura y tienen que sumar el total

`serviciosDeLaFactura()` busca lo que vale cada servicio y solo lo usa si las partes dan el total. Acueducto y alcantarillado son el agua. Lo que no es un servicio (alumbrado, seguros, lo atrasado) va en "Otros cobros". Si no cuadra o trae uno solo, sigue como un pago normal.

### D2. Se elige una vez cómo se guarda, y Finko lo recuerda

"Repartirla entre mis pagos" o "Guardarla como un solo pago". Queda por empresa en `config.facturas`, con lo que era "solo esta vez". La próxima factura llega resuelta y "Cambiar" vuelve a preguntar. Si ya existía un fijo que reúne todo (EPM), se toma como un solo pago sin preguntar.

### D3. Repartida: cada servicio a su fijo, y un solo descuento

El que no está en Fijos se crea, salvo que la persona diga "Solo esta vez": entonces es un gasto del día a día. "Otros cobros" va así de entrada, porque no se repite igual cada mes. De la cuenta sale el total una sola vez.

### D4. Un solo pago: los demás quedan adentro

La luz y el agua dejan de contar aparte (`activo: false`, `dentroDe`), para no sumarlas dos veces. Vuelven si después se reparte o si se borra el que las reúne; lo de los meses en que estuvieron adentro no se cobra (`reinicio`).

### D5. Lo que ya estaba anotado se reemplaza

Un pago del mismo servicio con menos de 15 días es el de esta factura: cambia por el valor leído y de la cuenta sale solo la diferencia. La misma factura (empresa, total y fecha) no se guarda dos veces.

### D6. Con solo el total, se reparte hasta que no falte nada

Si el total pasa en más de la mitad lo que suele llegar en cualquiera de los posibles, son varios. Marcar uno pone lo de siempre; se corrige con un toque. No se guarda mientras falte repartir.

### D7. La foto es una

Los pagos de una factura comparten `cobro` y foto. Se ve desde cualquiera, y cambiarla o quitarla vale para todos.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Preguntar en cada factura cómo guardarla | Es la misma respuesta cada mes |
| Repartir en partes iguales, o según el mes pasado, si no se leen los valores | Dejaría cifras inventadas en cada fijo |
| Borrar la luz y el agua al crear EPM | Se perdería su historia y no podrían volver |
| Guardar una copia de la foto en cada pago | Ocupa el triple en el celular |

## Límites

- La lectura se probó con el formato de EPM. Otra empresa que nombre distinto los servicios puede quedar como un solo pago.
- Una factura en otra moneda no se reparte.
- El computador no reparte: muestra los pagos ya repartidos como cualquier otro.

## Cómo se verifica

`tests/unit/reparto.test.js` y `tests/e2e/factura-servicios.test.js`: reparte, guarda como uno, repite la factura, reparte un total, deshace y quita la foto compartida.

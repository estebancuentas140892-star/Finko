# ADR 402: El Calendario cuenta lo atrasado de otros meses

- **Fecha:** 2026-12-30
- **Estado:** Aceptado. Lo pidió corregir el usuario ese día. Completa el [ADR 081](081-calendario-la-forma-del-mes-entradas-incluidas.md) D1.
- **Alcance:** la cifra de arriba del Calendario y "Sale", en el teléfono y el computador, y en los tres niveles.

## Contexto

La cifra sumaba solo lo que vence en el mes. Con tres arriendos sin pagar decía "Te falta en diciembre" por uno, mientras Inicio y la lista "Vencido" de la misma pantalla contaban los tres.

## Decisión

- **D1. En el mes en curso, lo atrasado de antes también sale.** Se suma a "Sale" y a la cifra. Lo calcula `atrasoDeOtrosMeses()` (`infra/estado-obligacion.js`) con el mismo motor de Inicio: lo que falta pagar hasta fin de mes, menos lo que es de este mes.
- **D2. Los demás meses solo dicen lo suyo.** Lo atrasado se paga hoy, así que no se repite al mirar otro mes.
- **D3. Un mes sin fechas, pero con algo atrasado, no está "despejado".** Muestra la cifra y la lista "Vencido".
- **D4. Una deuda atrasada cuenta una cuota,** como en Inicio y en Deudas. No cambia.

## Alternativas rechazadas

- **Una pastilla aparte, "Atrasado":** repite la lista "Vencido", que está debajo, y recarga la portada.
- **Restar lo ya pagado, para que sea siempre la cifra de Inicio:** el Calendario mide todo lo que entra y sale en el mes (081 D1). Quitar lo pagado sin quitar lo ya recibido daría una cifra falsa.

## Consecuencias

- Sin pagos hechos en el mes, "Sale" es igual a lo que Inicio dice que falta pagar. Con pagos hechos es mayor, porque los incluye.

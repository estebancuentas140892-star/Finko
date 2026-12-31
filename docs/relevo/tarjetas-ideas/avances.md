# Cómo funciona un avance

> **Para qué sirve este archivo:** qué es un avance con tarjeta de crédito, comprobado en cada banco el 2026-12-30, y qué cambia en Finko. **Estado:** lo pidió Esteban. El texto se queda (2026-12-30), sin cifras de bancos. Los cambios de la parte 3 son propuesta. No está programado.

## 1. Qué se comprobó

El banco presta dinero del cupo de la tarjeta. No es solo sacar efectivo. Ese dinero puede:

1. **Llegar a tu cuenta** de ahorros o corriente, desde la app del banco. Sube lo que tienes y sube lo que debes.
2. **Salir en efectivo** de un cajero, una oficina o un corresponsal.
3. **Llegar a otra persona.** En Bancolombia, si su cuenta está inscrita; en BBVA, con su llave de Bre-B.

| Banco | A la cuenta | Cobro fijo por avance | Plazo |
|---|---|---|---|
| [Bancolombia](https://www.bancolombia.com/centro-de-ayuda/preguntas-frecuentes/avance-tarjeta-credito-sucursal-virtual) | sí, propia o de otra persona | su tarifario no abrió desde acá | sin comprobar hoy |
| [Banco de Bogotá](https://www.bancodebogota.com/atencion-al-cliente/instructivos/avances-tarjeta-de-credito) | sí, ahorros o corriente | $7.540 por la app, $13.220 por teléfono, $14.290 u $8.290 en cajero, según la red; sin IVA ([tarifario](https://www.bancodebogota.com/documents/d/guest/tarifas-personas-2026-2027), desde el 1 de noviembre de 2026) | 36 meses |
| [BBVA](https://www.bbva.com.co/personas/productos/tarjetas/credito/avances.html) | sí | $7.200 por la app, $13.540 en su cajero, $24.550 en oficina | 36 cuotas, y se puede cambiar |
| [Nu](https://blog.nu.com.co/avance-a-cuenta-convierte-tu-cupo-en-saldo/) | sí, a la Cuenta Nu; no todos lo tienen todavía | $6.800 ([tarifas](https://cdn.nubank.com.br/colombia/tarjeta_credito_tarifas_y_costos.pdf)) | a la cuenta, de 1 a 36; en cajero, [36 desde $60.000](https://blog.nu.com.co/avance-de-tarjeta-de-credito-nu/) |
| [DAVIbank](https://cdn.aglty.io/scotiabank-colombia/davibank/pdf/tasas-y-tarifas/segmento-persona-natural.pdf) | sí | $7.500 por internet, $13.500 en su cajero, $19.100 en oficina | no lo dice |
| Davivienda | sin comprobar: su sitio no permite lectores automáticos | | |

- **Intereses:** corren desde el primer día, también a una cuota ([Bancolombia](https://www.bancolombia.com/centro-de-ayuda/preguntas-frecuentes/generacion-intereses-avances-en-tarjeta-credito), BBVA). Nu dice desde el día siguiente. Paran al pagar todo.
- **El cobro fijo es por cada avance.** Dos de $500.000 pagan dos cobros.
- **Sin comprobar:** si el avance paga 4x1000 en cada caso. DAVIbank lo cobra en oficina. No se escribe en la app.
- **Esta tabla es solo la comprobación: ninguna de sus cifras va en la app** (Esteban, 2026-12-30). Cambian y no hay API: **la persona escribe lo que le cobra su banco,** como hoy, y Finko hace la cuenta.

## 2. El texto que cambia

Reemplaza "Sacar efectivo con la tarjeta de crédito", en [`cobros-de-la-tarjeta.md`](../cobros-de-la-tarjeta.md):

**Pasar dinero de la tarjeta de crédito a tu cuenta**

- **Qué es:** el banco te presta dinero del cupo de tu tarjeta. Puede llegar a tu cuenta o salir en efectivo por un cajero. Los bancos lo llaman "avance".
- **Qué te cobran:** intereses desde el primer día, aunque sea a una cuota. Muchos bancos cobran además un valor fijo por cada avance.
- **Quién recibe el dinero:** el préstamo, tú. El cobro y los intereses, el banco.
- **Ejemplo con cifras inventadas:** pasas $200.000 a tu cuenta. El banco cobra $10.000 por el avance y, si pagas todo al mes, $4.000 de intereses. Devuelves $214.000.
- **Ten en cuenta:** algunos bancos lo ponen solos a muchas cuotas. Entre más cuotas, más intereses pagas. Antes de aceptar, pregúntale a tu banco cuánto cobra.

*Qué se podía entender mal:* que es dinero tuyo porque aparece en tu cuenta, o que a una cuota no tiene intereses.

*Qué cambió con lo que dijo Esteban:* el cobro de $7.000 se parecía al de un banco de verdad, y "36 cuotas" es un dato de cada banco que puede cambiar. Salieron los dos.

## 3. Qué cambia en Finko

La cuenta ya está bien ([ADR 169](../../DECISIONS/169-un-avance-no-es-un-gasto.md)): sube tu cuenta, sube la deuda y no cuenta como gasto. Falta:

1. **Transferir** deja escoger una tarjeta de crédito en "Sale de". Hoy solo se puede en Retirar.
2. **Retirar** sigue igual, para el efectivo del cajero.
3. El formulario pregunta "¿Cuánto sacaste?" y pone Efectivo de primero. Pasa a "¿Cuánto te prestó?", y la cuenta de primero si viene de Transferir.
4. Antes de guardar se ve cuánto cuesta en total, como hoy.

# ADR 244 - Compras a cuotas: dichas a Finko y a la vista en la tarjeta

**Estado:** Aceptada y aplicada (2026-12-20, SW v992). D1 afinado el 2026-12-24 (BUG-053): si el mismo banco tiene cuenta y tarjeta, dicho a secas es la cuenta.
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("cómo podríamos implementar cuando se paga por cuotas en un banco"; aprobó registrar la compra a cuotas, que la voz lo entienda y ver lo que falta); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Extiende** el [ADR 051](051-tarjeta-de-credito-producto-integrado.md) (MC.16d ya difiere un consumo a N cuotas) y el [ADR 242](242-cuentale-a-finko.md) (la colilla de lo dicho). **No revierte** el ADR 051 D2: la tarjeta sigue siendo una sola deuda. No toca el ADN.

---

## Contexto

1. **Pagar a cuotas ya existe.** Desde MC.16d, un gasto pagado con una tarjeta de crédito (con cupo) pregunta "¿A cuántas cuotas?": el monto sube el saldo de la tarjeta y su parte (`monto / cuotas`) sube la cuota mensual, que Deudas, el Calendario y los recordatorios ya muestran como el pago del mes.
2. **Lo que faltaba.** (a) La voz no entendía "a 12 cuotas con la Visa": el gasto salía de una cuenta, a una cuota. (b) Nada decía en qué cuota va cada compra ni cuándo termina: el ADR 051 D2 rechazó una deuda por compra por el ruido en Deudas y Calendario.

## Decisión

### D1. La voz entiende las cuotas y la tarjeta

`interpretarDictado()` suma `cuotas` (el número antes de "cuotas", o de "meses" si se dijo "diferido"; solo los de `CUOTAS_COMPRA`) y `conTarjeta` (una red, "con la tarjeta", "con la de"). `tarjetaDelDictado()` elige la tarjeta operable una sola vez: la nombrada por una palabra de su nombre, o la única si se dijo tarjeta o cuotas. Nunca por descarte entre varias, nunca si se nombró otro banco ("la de Davivienda") y nunca por el lugar ("en el Éxito" no es la tarjeta Éxito). Sin tarjeta, la colilla lo dice: elegirla, o registrarla en Deudas.

### D2. La colilla lo muestra y el gasto llega listo

La colilla suma "Con" (la tarjeta) y "Cuotas" ("12 de $166.667"). "Registrar como gasto" lleva `data-cuenta-id="tc:<id>"` y `data-cuotas`: el formulario abre con la tarjeta y las cuotas marcadas. Nada se guarda hasta confirmar.

### D3. Las compras a cuotas, a la vista en la hoja de la tarjeta, solo lectura

`comprasACuotas()` deriva de los consumos diferidos en qué cuota va cada compra, cuánto le falta (sin intereses) y en qué mes termina. La hoja de la tarjeta las lista bajo sus avances. No se guarda nada nuevo, el saldo y la cuota de la tarjeta no cambian, y no aparece ninguna fila nueva en Deudas ni en el Calendario: el D2 del ADR 051 sigue en pie.

Supuestos, dichos en la hoja: la primera cuota se cobra el mes siguiente a la compra; cada cuota es la compra dividida en las cuotas; los intereses los suma el banco con la tasa de la tarjeta.

### D4. Una sola lista de cuotas

`CUOTAS_COMPRA` (`core/constants.js`: 1, 2, 3, 6, 9, 12, 18, 24 y 36) la leen los chips del gasto (columna y teléfono) y la voz. Se suma 36, común en compras grandes y ya presente en los avances.

## Alternativas rechazadas

1. **Una deuda por compra, con sus cuotas como pagos pendientes.** Es lo que se propuso al principio. Rechazada: revierte el ADR 051 D2 (una fila por compra en Deudas y en el Calendario) y duplica lo que la cuota de la tarjeta ya cobra. La lista de D3 da el "cuánto me falta y cuándo termino" sin ese costo.
2. **Calcular los intereses por compra.** El banco liquida sobre el saldo total, con su fecha de corte; Finko no la modela (ADR 051, fuera de alcance). Una cifra con intereses inventados sería peor que una sin ellos dicha como tal.
3. **Elegir la tarjeta por descarte o por el lugar.** Elegir mal mueve la deuda equivocada; dejarla sin elegir solo cuesta un toque.

## Fuera de alcance

- **Bajar la cuota de la tarjeta cuando una compra termina.** Hoy es edición de la persona (ADR 051 D2). La lista de D3 ya sabe cuándo termina cada una: avisarlo es el paso natural siguiente.
- **Compras a cuotas sin tarjeta** (almacén, Sistecrédito, Addi): son una deuda con la categoría "Compra a cuotas" y entran por el formulario de deuda.

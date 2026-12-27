# ADR 277 - Fijos: cuánto falta este mes, y pagar contándolo

**Estado:** Aceptada y aplicada (2026-12-22, SW v1046).
**Fecha:** 2026-12-22
**Autores:** el lienzo de Claude Design (sección Fijos), dentro del pedido de llevar ese lienzo a la app y de poder pagar un fijo como se anota en Día a día. Claude Opus 5.6 (implementación).
**Relación:** solo en el teléfono, **sustituye** el resumen, las filas y la ficha de Fijos ([182](182-gastos-cada-cosa-con-su-forma-y-su-color.md), [183](183-gastos-que-cuadran.md)) y su formulario como primer paso. **Amplía** el [275](275-una-sola-pantalla-para-anotar.md) con dos tipos: un pago fijo que ya existe y uno nuevo. **Conserva** el motor de vencimientos, las pausas y etapas ([236](236-gastos-fijos-por-etapas.md), [252](252-pausar-un-fijo-sin-fechas.md)), la confirmación de lo automático ([052](052-pagos-automaticos.md) D2) y el computador como estaba.

---

## Contexto

Pagar un fijo solo se podía desde su fila. Quien decía "ya pagué la luz, 92 mil" en Registrar dejaba un gasto suelto, y la luz seguía pendiente: el mismo dinero salía dos veces de las cuentas de la persona. La ficha del fijo pedía abrir un formulario para corregir un solo dato.

## Decisión

### D1. Primero cuánto falta

La pantalla abre con lo que falta por pagar este mes y cuántos van, sin deudas. Después: vencidos, esta semana, más adelante, pagado este mes, lo que no toca este mes y lo que está en pausa. El rojo es solo de lo vencido.

### D2. Pagar es un toque, y dice de dónde sale

"Ya lo pagué" pregunta la cuenta y, si el valor cambia cada mes, cuánto llegó. El aviso dice cómo queda la cuenta y ofrece "Deshacer". Ninguna cuenta baja de cero.

### D3. Si el pago usa el fondo, se avisa antes

Cuando lo libre no alcanza y el resto está en el fondo de emergencia, la hoja lo dice con las cifras antes de guardar. No lo impide: es dinero de la persona.

### D4. El detalle se corrige dato por dato

Nombre, valor, fecha, cuenta y pago automático se tocan y se guardan solos. Pausar, reactivar y borrar no preguntan: se deshacen. "No lo he pagado" quita el pago y devuelve el dinero. "Ver todos los datos" abre la ficha completa, menos en Principiante.

### D5. Lo que cambia cada mes se dice como estimado

Los servicios públicos cambian de valor salvo que la persona diga lo contrario (`montoVariable`). Su valor es el promedio de los últimos tres pagos y se muestra como "suele llegar por". Si ya se sabe cuánto llegó (`valorDe`), deja de ser un estimado.

### D6. Contar un pago marca el fijo que ya existe

Escribir, hablar, fotografiar la factura o pegar el mensaje del banco busca el fijo en este orden: por nombre (con sus sinónimos: energía es luz), por la empresa que cobra y, entre varios de la misma empresa, por el valor más parecido (20 %). Si quedan dos posibles, se pregunta cuál. Rige también desde Registrar y Día a día. "Cambiar" permite decir que fue solo esta vez, y queda como gasto.

### D7. Si no existe, se crea; si ya está pagado, no se suma

Un pago que no corresponde a ningún fijo ofrece crearlo y lo deja pagado. Uno ya pagado este mes lo dice y ofrece el del mes siguiente.

### D8. Compras a cuotas y pagos que no son de cada mes

> **Cambia en parte desde el 2026-12-27:** una compra a cuotas pagada aparte va en Deudas, no en Fijos. Lo decidió la persona dueña del proyecto. La app sigue como dice abajo hasta que se programe Fijos: [qué cambia](../relevo/fijos-correcciones.md).

"110 mil a 12 cuotas" es el valor de cada cuota, y se muestra el total. Pagada aparte es un fijo con última cuota; con tarjeta de crédito va a esa tarjeta, porque la tarjeta es una sola deuda (ADR 051 D2). Un pago cada dos, tres, seis o doce meses dice cuándo vuelve y no suma en los demás meses.

### D9. Un fijo atrasado sale una sola vez

Con varios meses sin marcar, Vencido lo muestra una vez: su pago más viejo y "N pagos sin marcar". Una fila por mes llenaba la pantalla de rojo a quien volvía después de un tiempo.

### D10. Otra moneda no se guarda como pesos

Lo dicho, pegado o leído en dólares o euros queda sin valor y pide cuánto cobraron en pesos (`monedaDicha()`); si la frase trae los pesos, valen esos. Rige en todo "¿Qué anotamos?". Un fijo nuevo se puede guardar en su moneda, con la tasa del día ([222](222-gastos-en-cualquier-moneda.md)); uno que ya existe se ve en su moneda y al pagarlo pregunta cuánto cobraron.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Prometer "te avisamos el viernes" | Finko solo avisa cuando se abre la app: sería falso |
| Marcar solo lo automático sin confirmar | El banco puede no haberlo descontado (052 D2): se confirma con un toque |
| Elegir siempre el fijo más parecido | Con dos parecidos se marcaría el equivocado en silencio |
| Impedir el pago que usa el fondo | La persona ya pagó: no anotarlo dejaría las cuentas mal |

## Límites

- Dos pagos en una misma frase no se separan: se pregunta cuál.
- Un fijo en otra moneda usa la hoja de pago y el formulario anteriores: su diseño para el teléfono está por hacerse.
- Las pausas con fechas, saltar un pago y el último pago siguen en la ficha completa ("Ver todos los datos").
- Una factura con varios servicios (luz, agua y gas) se toma como un solo pago (lo cambia el [278](278-una-factura-con-varios-servicios.md)).

## Cómo se verifica

`tests/unit/fijos-mes.test.js`, `acciones-fijo.test.js` y `pago-dicho.test.js`; `tests/e2e/fijos-telefono.test.js` paga, deshace, corrige, avisa del fondo, cuenta un pago por frase, mensaje y factura, compra a cuotas y mide 320, 360 y 430 px.

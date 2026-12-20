# ADR 252 - Pausar un gasto fijo sin fechas

**Estado:** Aceptada. Aplicada en PAU.1 (2026-12-20, SW v1010).
**Fecha:** 2026-12-20
**Autores:** pedido directo ("en lugar de poner inicio y última fecha de pago, un botón de pausa: si coloco una suscripción a Netflix tengo que estar colocando fechas"; "le digo que pago Netflix cada quincena y vuelve y me pregunta cada cuánto o en qué fecha"; "la persona no llena datos, solo cambia lo que la app no entendió"). Aprobado sobre una maqueta de cuatro pantallas. Claude Opus 5.5 (diseño e implementación).
**Relación:** **Supera** el D9 del [ADR 236](236-gastos-fijos-por-etapas.md) (el último pago desde el alta) y cambia la presentación de su D3 a D5. El motor (pausas y `fechaFin`) no cambia. Sigue el principio del [ADR 248](248-de-lo-dicho-a-la-factura-en-un-paso.md): lo dicho llega completo.

---

## Contexto

El ADR 236 ya sabía pausar "hasta que lo reactives", pero estaba escondido: la ficha mostraba "Saltar el pago del 28" y, plegado bajo "Pausar por fechas o ponerle un último pago", dos campos de fecha y el botón "Pausar". Al crear un fijo, "Agrega si quieres" ofrecía "Primer pago" y "Último pago" como si hubiera que llenarlos. Una suscripción no tiene fechas: se paga hasta que se pausa o se cancela.

## Decisiones

### D1. El fijo nuevo no pide fechas

"Primer pago" y "Último pago" salen de "Agrega si quieres" y de "Más opciones". Un fijo empieza en su próximo día de pago ("El próximo, el 28 de dic") y sigue. En el teléfono, la fecha solo se pide cuando es el dato: "Una sola vez" y "Todos los días". En escritorio, "¿Desde cuándo lo pagas?" sigue opcional junto al día. Editar un fijo no borra su `fechaFin`: el formulario ya no trae el campo y `normalizarCompromiso` solo lo escribe si viene.

Rechazado: dejar "Primer pago" como opcional. Para lo que empieza el otro mes basta "Solo saltar el pago del..." (D2).

### D2. En la ficha, "Pausar" y "Ya no lo pago" a la vista

Un fijo activo muestra "¿Lo dejas de pagar un tiempo?", dos botones y, debajo, "Solo saltar el pago del 28 de dic" (el D4 del 236).

- **Pausar:** un toque. Pausa desde hoy, sin fecha final (`pausasConNueva(c, hoy, null)`).
- **Ya no lo pago (D3).**
- Las fechas (pausa por fechas, cada año, último pago) quedan plegadas en **"Programar con fechas"**, para el transporte escolar.

### D3. "Ya no lo pago" pone el último pago ayer

Lo de hoy en adelante no vence; lo que ya se debía se sigue debiendo (ADR 236 D2). La historia de pagos no se toca y "Volver a pagarlo" lo deshace. Si el fijo tiene un primer pago después de ayer (no ha empezado), no se guarda y el aviso sugiere eliminarlo.

Rechazado: archivarlo (`activo: false`). Lo saca de todas las listas y no se devuelve con un toque.

### D4. "Reanudar", también desde la fila

"Reactivar ahora" pasa a "Reanudar" (misma regla, ADR 236 D5). En pausa, la ficha dice "Si lo reanudas hoy, el próximo pago es el...". En el grupo "En pausa" de Por pagar, cada fijo pausado lleva la pastilla "Reanudar"; lo terminado no. "Hasta que lo reactives" pasa a "hasta que lo reanudes".

### D5. El fijo dicho sin día no vuelve a preguntar

`diaSinDecir(frecuencia, hoy)` en `documentos/apartado.js`: "cada quincena" es el 15 (y el 30, ADR 189 D2); lo demás, el día de hoy, como una suscripción que se cobra el día en que se tomó. Lo dicho manda ("el 28 de cada mes"). La factura abre completa y la persona cambia el día si no es.

## Consecuencias

- Sin schema ni migración: `pausas` y `fechaFin` son los del ADR 236.
- `primerPagoTrasElFin` y la validación de `fechaFin` en `validarCompromiso` quedan para datos que traigan el campo; el formulario ya no lo envía.
- Un fijo que empieza más adelante se crea igual y se salta su primer pago desde la ficha.

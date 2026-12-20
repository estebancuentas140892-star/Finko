# ADR 248 - De lo dicho a la factura en un paso

**Estado:** Aceptada y aplicada (2026-12-20, SW v1004).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("que se cree inmediatamente la factura con el diseño que creamos y que allí pueda realizar las modificaciones, no que sean como dos formularios"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Supera en parte** el [ADR 242](242-cuentale-a-finko.md) D3 y el [ADR 243](243-cuentale-a-finko-en-cada-apartado.md) D2: la colilla ya no es un paso antes de la factura. **Respeta** "nada se guarda sin confirmar" (242 D3) y la pregunta de necesidad o deseo del gasto ([ADR 162](162-en-que-fue-y-necesidad-o-deseo-en-cada-gasto.md) D2). No toca el escáner ni los mensajes del banco. No toca el ADN.

---

## Contexto

Al probar la voz en el teléfono, lo dicho se entendía bien, pero el camino tenía dos hojas: la colilla en la hoja de la voz ("Finko lo anota como Gasto", valor, fecha, categoría, botón "Registrar como gasto") y luego el formulario del apartado en su factura (el comprobante, donde cada casilla se toca para cambiarla) con su botón de guardar. Para la persona eran dos formularios con los mismos datos.

## Decisión

### D1. Lo dicho abre de una vez la factura del apartado

Si Finko entendió cuánto fue y no hay nada que avisar, la hoja de la voz toca sola el botón de la colilla (`_irALaFactura()`, `documentos/index.js`). Sale la factura del formulario de ese apartado (gasto, gasto fijo nuevo, deuda nueva, ingreso, ingreso fijo, abono) con lo entendido puesto: abre en la primera pregunta sin respuesta o, con todo, en la factura lista para guardar. En el pago de un fijo sale "Pago de X"; sin deuda o fijo nombrado, la lista para elegirlo. Elegir otro apartado en "¿Va en otro lado?" también abre su factura.

La colilla se queda a la vista, sin saltar, cuando hay un aviso: "Ya anotaste un gasto de..." o cuotas dichas sin tarjeta. Ahí la persona tiene que leer antes de seguir.

### D2. Cerrar la factura sin guardar devuelve la colilla

Si la factura se cierra sin que nada quede registrado (ningún `state:change` mientras estaba abierta), vuelve la hoja de la voz con la colilla: "Decirlo otra vez", "Escribir a mano" y "¿Va en otro lado?" siguen a un toque. Si algo se registró, no vuelve nada.

## Alternativas rechazadas

- **Hacer editable la colilla y guardar desde ella.** Duplicaba en `documentos/` el guardado de siete apartados que ya tiene cada dominio (validaciones, cuenta, cuotas, necesidad o deseo), y un dominio no importa a otro (ADN 10). La factura ya es el diseño que se edita casilla por casilla.
- **Quitar la colilla del todo.** Se perdía "¿Va en otro lado?" cuando Finko pone lo dicho en el apartado equivocado.
- **Saltar también la pregunta de necesidad o deseo.** La decide el ADR 162 D2; cambiarla es otra decisión. Es un toque dentro de la misma factura.

## Consecuencias

- De lo dicho a registrado: un toque (o dos, si el gasto pregunta necesidad o deseo).
- Las pruebas que tocaban el botón de la colilla ahora ven la factura directo, o cierran la factura para ver la colilla (`dictado.test.js`, `dictado-apartados.test.js`, `apartado.test.js`).
- `_vigilarFactura()` reconoce la hoja del destino como la que se abrió con el toque: un formulario que abre otra hoja encima antes de cerrarse no devuelve la colilla mientras esa siga abierta.

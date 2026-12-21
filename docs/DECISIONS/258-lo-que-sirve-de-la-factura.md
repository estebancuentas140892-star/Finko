# ADR 258 - Lo que sirve de la factura, y nada más

**Estado:** Aceptada y aplicada (2026-12-21, SW v1018).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("mira qué apartado sería bueno agregar a la factura: hora, cuánto pagó, cuánto devolvieron, el total, NIT"; y luego "no rellenemos, la persona va a tener el archivo guardado; que aparezca lo que verdaderamente necesita"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Extiende** el papel del gasto ([ADR 209](209-un-papel-para-cada-operacion.md) D6) y lo que el lector manda al gasto ([ADR 228](228-lector-de-documentos-en-el-telefono.md) D9 y D11). Sigue el [ADR 254](254-cada-casilla-dice-para-que-sirve.md): la casilla dice para qué sirve. Sin migración.

---

## Contexto

La factura de un gasto decía el valor, la categoría, la cuenta, la fecha y una nota. El lector ya leía mucho más (hora, lo entregado y el cambio, número de factura, NIT, IVA, propina, productos), pero solo el total, la fecha y el lugar llegaban al gasto. Lo demás quedaba en el documento guardado.

## Decisión

### D1. Cuatro datos, cada uno solo si existe

El gasto guarda `compra`, opcional: `hora` (`HH:MM`), `pagaste` (con cuánto pagó en efectivo), `factura` (el número) y `nit`. El cambio no se guarda: es `pagaste - monto`. Un pago por debajo del gasto se descarta. Elegidos por para qué los usa una persona:

- **Hora:** ubicar la compra y no registrarla dos veces.
- **Pagaste con y Te devolvieron:** revisar que el cambio llegó completo.
- **N.º de factura y NIT:** lo que piden para una garantía, un cambio o un reclamo.

IVA, propina, subtotal y productos **no** entran: viven en el documento guardado, que se abre desde el gasto.

### D2. En el papel, sin renglones vacíos

- La hora va debajo de la fecha ("Hoy", "6:42 p. m.").
- "Pagaste con $50.000", con "Te devolvieron $16.900" debajo; "Factura N.º FE-12345", con el NIT debajo.
- Lo que falta va en "Agrega si quieres": "Datos de la factura" ("La hora, el cambio y el NIT") abre una hoja con las cuatro casillas; debajo de "Pagaste con" se ve lo que te devolvieron mientras escribes. Con algo puesto, se cambia tocando su renglón.
- En escritorio, el detalle del gasto los lista.

### D3. El recibo los llena

`propuestaDeGasto()` manda `compra` con lo seguro (confianza no baja): la hora, lo entregado (o el total más el cambio), el número (no en un comprobante de transferencia) y el NIT solo si cuadra con su dígito de verificación. La persona solo corrige.

**Alternativas descartadas:** mostrar todo lo que el lector lee (la factura se llena de datos que ya están en el documento: la persona pidió lo contrario); guardar también el cambio (un dato derivado que se desfasa al corregir el valor); un "lugar" aparte de la nota (el lector ya pone el lugar en la nota y la lista lo usa de título).

## Consecuencias

- `Gasto.compra` viaja en `fk_v1`, el respaldo y la nube como el resto del gasto. "Repetir" no lo copia: es otra compra.
- Al editar en el teléfono, vaciar las casillas borra `compra`; el formulario de escritorio no lo toca. "Deshacer" lo devuelve como estaba.

## Pruebas

- Unitarias: `gastos.test.js` (`compraDelGasto`, `horaDicha`, `normalizarGasto`), `gastos-telefono.test.js` (la hoja, el papel, guardar, lo que llega del recibo) y `documentos-logic.test.js` (`propuestaDeGasto` con hora, pago, factura y NIT).
- E2E: `gastos-registro.test.js`, "ADR 258".

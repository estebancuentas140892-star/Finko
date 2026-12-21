# ADR 263 - El negocio, arriba en la factura del gasto

**Estado:** Aceptada y aplicada (2026-12-21, SW v1026).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("me gustaría que en la parte superior de las facturas apareciera el nombre de la entidad, negocio o empresa, para saber bien la factura a quién pertenece"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Extiende** el [ADR 258](258-lo-que-sirve-de-la-factura.md) D1 y D2 (un dato más en `Gasto.compra`) y **revierte** una de sus alternativas descartadas ("un lugar aparte de la nota"), a pedido de la persona. Sin migración.

---

## Contexto

La factura del gasto empezaba con el sello de Finko y "Comprobante". El lugar que el lector lee del recibo iba a la nota, abajo, mezclado con lo que la persona quiera recordar. Al revisar varias facturas no se veía de un vistazo de quién era cada una.

## Decisión

### D1. Un dato propio: `compra.negocio`

El negocio, la entidad o la empresa vive en `Gasto.compra.negocio` (hasta 60 letras, sin espacios de más), junto al NIT del mismo lugar. La nota vuelve a ser solo lo que la persona quiera recordar.

### D2. Arriba, bajo el sello, y solo si existe

- En el papel del teléfono, el nombre va centrado y en negrilla justo debajo del sello de Finko, antes de "Gastaste". Sin negocio no queda un renglón vacío.
- Tocarlo abre "Datos de la factura", donde el primer campo es "Negocio o empresa". Su frase pasa a "El negocio, la hora, el cambio y el NIT", y se sigue ofreciendo mientras solo el negocio esté puesto.
- En escritorio, el detalle del gasto lo lista como "Negocio".

### D3. Finko lo llena

- El recibo y el mensaje del banco mandan el lugar en `compra.negocio` (no en un comprobante de transferencia, que no tiene negocio). Si la nota que llega dice lo mismo, en el teléfono queda vacía: no se repite. Corregir "Lugar" en la colilla cambia también el negocio.
- El formulario de escritorio no tiene la casilla: allí el lugar sigue en la nota, como antes.

### D4. Donde la nota servía de nombre, el negocio la reemplaza

Sin nota, el negocio es el título del gasto en Gastos y Movimientos, en las compras a cuotas, en el aviso de cuota terminada, en la hormiga, en los recurrentes, en la categoría aprendida por comercio y en la descripción del CSV.

**Alternativas descartadas:** mostrar arriba la nota (puede decir "almuerzo con el equipo", que no es el negocio); dejar el lugar en la nota y además arriba (se ve dos veces y se desfasa al corregir uno); llenarlo también desde lo dicho por voz (lo dicho pone en la nota el lugar junto con quién: "con mi mamá"; queda para cuando se separen).

## Consecuencias

- `compra.negocio` viaja en `fk_v1`, el respaldo y la nube como el resto del gasto. Los gastos ya guardados conservan el lugar en la nota y no lo muestran arriba.
- "Repetir" sigue sin copiar `compra` (ADR 258).

## Pruebas

- Unitarias: `gastos.test.js` (`compraDelGasto` con el negocio), `gastos-telefono.test.js` (arriba, sin repetir en la nota, se corrige y se guarda; sin negocio no hay renglón) y `documentos-logic.test.js` (`propuestaDeGasto` con el negocio).
- E2E: `gastos-registro.test.js` ("ADR 258 y 263"), `escaner.test.js` (el recibo y la colilla corregida) y `mensajes-banco.test.js`.

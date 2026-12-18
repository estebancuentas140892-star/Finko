# ADR 232 - Guardar documentos en el teléfono

**Estado:** Aceptada. D1 a D5 aplicadas en LEC.5a y D6 en LEC.5b (2026-12-18, SW v960).
**Fecha:** 2026-12-18
**Autores:** Esteban (pedido: guardar documentos sin registrar movimientos, contratos y pagarés solo adjuntos, la información financiera bajo su control y ningún documento enviado a terceros; eligió en una tarjeta de decisión que la casilla de guardar venga marcada al registrar desde un recibo); Claude Opus 5.5 (diseño e implementación).
**Relación:** **Desarrolla** el D10 del [ADR 228](228-lector-de-documentos-en-el-telefono.md) (un solo almacén de documentos, base de MEJ.7). Respeta la regla 3 del ADN: el teléfono sigue siendo la copia que manda y nada sale de él. No toca la CSP de `vercel.json` ni el schema de `fk_v1` (sigue en v60). Sin servicios nuevos ni costos.

---

## Contexto

El lector de recibos (Etapas 2 a 4) lee el documento y ayuda a registrar, pero el archivo se perdía al cerrar la hoja. Esteban pidió poder guardar un documento sin registrar nada, y que contratos y pagarés se puedan adjuntar y conservar sin que Finko interprete sus cláusulas. Todo `fk_v1` vive en `localStorage`, que tiene unos 5 MB por sitio, guarda solo texto y se reescribe entero en cada guardado: una sola foto lo llenaría.

## Decisiones

### D1. Una base IndexedDB propia, con fichas y archivos aparte

`infra/adjuntos.js` abre `fk_adjuntos` (versión 1) con dos almacenes de la misma llave: `fichas` (lo que se lista: nombre, tipo, título, fecha, total, texto leído, peso, cuándo se guardó y el movimiento al que pertenece) y `archivos` (el archivo y, para un PDF, la vista de su primera página). Listar no abre ningún archivo. Guardar escribe los dos en una sola transacción: o quedan ambos o ninguno. Es el único almacén de archivos de Finko: MEJ.7 lo reusa.

Rechazadas: guardar en `fk_v1` (no cabe, y cada `save()` reescribiría megas); Cache Storage (es para respuestas de red, sin datos propios por documento); el sistema de archivos privado del navegador (OPFS: más código y soporte más nuevo en Safari, sin ventaja para este tamaño).

### D2. Qué se guarda de cada documento

- **Foto:** en JPEG de 1600 px de lado largo como mucho, calidad 0,8 (`archivoParaGuardar` en el motor). Si comprimirla no la aligera (una captura pequeña), queda la original.
- **PDF:** tal cual, hasta 5 MB. Uno más pesado no se guarda y la hoja dice por qué y qué hacer (guardar una captura).
- **Datos:** el tipo y, solo si se leyeron sin dudas, el título (el lugar, la empresa o a quién se pagó), la fecha y el total en pesos. Lo dudoso queda vacío. De un contrato o pagaré se guarda el texto, nunca un total ni una fecha (ADR 228: no se interpretan cláusulas).

Rechazadas: la foto original (3 a 6 MB cada una llenan el teléfono); la imagen en grises que prepara el lector (pierde color, sellos y firmas).

### D3. "Tus documentos" vive en la hoja del escáner

El inicio de la hoja muestra "Tus documentos (N)" cuando hay alguno. La lista va del más nuevo al más viejo; cada documento muestra cómo se ve, sus datos, el texto leído plegado, "Descargar" y "Borrar el documento" (con confirmación: no se puede deshacer). La foto se muestra como `data:` y un PDF por la vista de su primera página, porque la CSP no permite imágenes `blob:`; la descarga sí usa un enlace `blob:`, que la CSP no restringe, y se suelta al salir.

Rechazadas: una sección nueva en el menú (más navegación sin necesidad mientras los documentos nacen en el escáner); agregar `blob:` a `img-src` (ampliar la CSP solo para mostrar una vista).

### D4. Guardar nunca registra

En el resultado, "Guardar el documento" es la acción principal cuando no hay nada que registrar (un contrato, un documento sin total) y "Solo guardar el documento" es secundaria cuando sí lo hay. Ninguna de las dos toca `fk_v1`.

### D5. Se borra con todo, y no sale del teléfono

"Borrar todos mis datos" (Ajustes y "Olvidé mi PIN") borra también `fk_adjuntos` antes de recargar. Los documentos no entran al respaldo JSON ni a la nube: el respaldo crecería megas en base64, y subirlos sería enviar documentos financieros a un tercero, que Esteban prohibió sin su autorización. Consecuencia: al cambiar de teléfono, los documentos se pierden salvo los que la persona descargue. Si se quiere llevarlos, es una decisión nueva.

### D6. Al registrar desde un recibo, guardar viene marcado (LEC.5b)

Elegido por Esteban (2026-12-18). Al registrar un gasto, un abono o el pago de un fijo desde un recibo, la casilla "Guardar el documento" viene marcada. El movimiento guarda solo el id del documento; borrar el movimiento borra el documento (ADR 228 D10).

Cómo se aplicó (LEC.5b): la casilla dice "Guardar también el documento en tu teléfono". El abono y el pago del fijo también son gastos (con `compromisoId`), así que los tres llevan `adjuntoId`. El documento se guarda al tocar el botón que registra; si la persona cancela el formulario, queda guardado solo, porque guardar nunca registra (D4). Cuando el gasto queda guardado con ese id, el documento se une a él y su ficha dice con qué se registró. Borrar o deshacer el gasto deja el documento suelto, y se borra la próxima vez que se abre la hoja del escáner: así un "Deshacer" a tiempo no lo pierde. El gasto muestra "Ver el documento"; si el documento ya no está en ese teléfono (se borró o el gasto llegó por la nube), lo dice.

## Consecuencias

- Costo recurrente: $0. El arranque no cambia: la base se abre la primera vez que se usa la hoja.
- `fk_v1` no cambia en LEC.5a. LEC.5b agrega al gasto el campo opcional `adjuntoId`, sin migración (el schema sigue en v60); la nube lo lleva como un dato más, el archivo no.
- Un documento ocupa unos 100 a 400 KB (foto) o lo que pese el PDF; el navegador puede pedir espacio y, sin almacenamiento persistente, liberarlo bajo presión, igual que `localStorage`.
- Pendiente de verificar en un teléfono: "Descargar" en un iPhone con Finko instalado.

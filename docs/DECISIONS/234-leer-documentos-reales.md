# ADR 234 - Leer documentos reales: limpiar la foto y entender cualquier cuenta

**Estado:** Aceptada. D1 a D6 aplicadas en LEC.6a (2026-12-18, SW v963).
**Fecha:** 2026-12-18
**Autores:** Esteban (pedido: la foto de un recibo de notaría salía ilegible; una cuenta de servicios públicos y una de internet y TV en PDF salían como "contrato o pagaré", con el texto revuelto; pidió que el arreglo sirva para todas las facturas y no para cada empresa); Claude Opus 5.5 (diseño e implementación).
**Relación:** **Desarrolla** el D3 (mejora de imagen) y el D9 (interpretación) del [ADR 228](228-lector-de-documentos-en-el-telefono.md). No cambia el motor (Tesseract.js en español), la CSP de `vercel.json` ni el schema de `fk_v1` (sigue en v60). Sin dependencias, servicios ni costos nuevos.

---

## Contexto

Los primeros documentos reales que Esteban pasó por el lector fallaron:

- **Una foto de un tiquete térmico de notaría:** tinta morada desteñida, fondo oscuro con textura y un trazo de esfero encima. Finko devolvía texto basura y ningún dato.
- **Dos cuentas en PDF** (energía, agua y gas; internet y TV): Finko las tomaba como contrato porque citan su "Contrato de Condiciones Uniformes" y una cláusula, y mostraba todo el texto. Ese texto sale con las columnas pegadas: un rótulo al final de una línea y su valor en la siguiente, montos de otra columna antes del rótulo.

Lo anterior se había ajustado con 7 recibos sintéticos limpios.

## Decisiones

### D1. Limpiar la foto antes de leerla, en el teléfono

Pasos puros en `imagen.js`, antes de Tesseract:

1. **Recortar al papel:** la mancha clara más grande en una cuadrícula, con el umbral de Otsu.
2. **Marcar la tinta** con un umbral local (Bradley, con imagen integral).
3. **Borrar lo que no es letra,** por componentes conectados:
   - un trazo que cruza varias líneas;
   - una mancha llena, como un QR o un logo;
   - el fondo que asoma en el borde.
4. **Aplanar la luz:** cada píxel dividido por el papel a su alrededor.
5. **Estirar el contraste** por franjas.
6. **Agrandar** si la letra mide menos de 21 px, hasta el doble.

Tesseract binariza lo que queda. El QR se busca antes, en la imagen sin limpiar.

Rechazadas:

- OpenCV.js: unos 8 MB más para lo mismo.
- Darle a Tesseract la imagen ya en blanco y negro: borra la tinta punteada desteñida.
- Un OCR en la nube o una API: el pedido prohíbe costos por consumo y enviar documentos a terceros.

Costo: entre 0,3 y 2 s más por foto en escritorio. Sin medir en teléfono.

### D2. Un tiquete angosto se lee como una sola columna

Si la foto recortada es al menos 1,8 veces más alta que ancha, Tesseract la lee como una columna (PSM 4). Si no, la lee en automático (PSM 3). Con el tiquete de la notaría, el automático devolvía vacío.

### D3. El código de barras de pago manda en una cuenta

La línea de números del código de barras de recaudo (GS1-128, `(415)empresa(8020)referencia(3900)valor(96)fecha`) es estándar en las cuentas del país. Si el texto la trae:

- el documento es una cuenta;
- el total, la fecha límite y la referencia salen de ahí, con confianza alta;
- lo leído del texto queda de alternativa.

Si la referencia impresa ("Referencia de pago") está dentro de la del código, se muestra la impresa: es la corta que pide el banco.

Rechazada: leer las barras de la imagen. Pediría otra librería y una foto nítida, y la línea de números ya viene en todo PDF y en muchas fotos.

### D4. Una cuenta se reconoce por clases de rótulos, no por empresa

Sin código, el documento es cuenta si el texto trae al menos dos de estas cuatro clases de rótulos:

- hasta cuándo pagar;
- la referencia de pago;
- el periodo cobrado;
- el servicio: E.S.P., estrato, suspensión o reconexión.

Es contrato solo si sus palabras pesan más que todas las de cuenta y de recibo juntas.

Cómo se lee una cuenta:

- **El total** es el mayor "total a pagar", porque cada servicio trae el suyo.
- **El monto de un rótulo** va después de él. Si el rótulo cierra su línea, se toma el de la línea de abajo.
- **Una fecha rotulada** que cierra su línea toma la de abajo; en medio de una frase, no.
- **No son la fecha del documento:** las de un periodo (inicial, final, de corte) y las de la resolución de la DIAN.
- **No son fechas** los meses de un histórico ("NOV/25 MAY/26").
- **Se lee el formato "Dic 15/26".**
- **Lo que no se muestra:**
  - las líneas de consumo, que no son productos;
  - el NIT, que suele ser el del programa de facturación.
- **Sin una fecha límite clara,** el campo queda vacío: no se adivina.

Rechazadas:

- Reglas por empresa. Esteban: "en todas las facturas haga lo mismo".
- Un modelo de IA: pesa cientos de MB o pide nube.

### D5. El nombre de la empresa que la gente conoce

En una cuenta cuyo encabezado no nombra una marca conocida, se busca la marca más nombrada en todo el texto. Cuentan solo las marcas de empresas que cobran cada mes, que son las de los gastos fijos de Agenda (servicios, telefonía, internet, TV, seguros y demás). La marca debe salir al menos dos veces: "claro" también es una palabra. Así, "COMCEL S.A." se muestra como Claro.

### D6. A una cuenta no se le propone fecha

La fecha de una cuenta es la de su expedición, y el pago es el día en que se paga. "Registrar como gasto" abre con la fecha de hoy, que la persona cambia si pagó otro día.

## Consecuencias

- **Pruebas hechas:** con 3 documentos reales (una foto y dos PDF) y 6 sintéticos. La precisión con recibos reales sigue sin validar (ADR 228 D9): no se publican porcentajes.
- **El tiquete de la notaría:**
  - el total sale, con "Revisa";
  - el lugar y la fecha no salen;
  - su QR, cruzado por el esfero, no se lee.
- **`lector-pesos.js`,** compartido con MEJ.4, ahora lee "Dic 15/26" y deja de leer "25 MAY/26" de un histórico.
- **Las fotos de prueba** son sintéticas. Los documentos de Esteban no entran al repositorio; las cuentas de las pruebas copian su forma con datos inventados.

# ADR 233 - Informes en Excel y PDF hechos por Finko (Etapa 5 de la nueva etapa de mejoras)

**Estado:** Aceptada y aplicada (2026-12-18, SW v961), en MEJ.5: el Excel (5a) y el PDF (5b).
**Fecha:** 2026-12-18
**Autores:** Esteban (pedido: informes en PDF y Excel, punto 11 del pedido del 2026-12-17; aprobó la decisión 3 del plan: "generador propio, sin librerías"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Suma** a lo que Finko ya exporta: el respaldo JSON (todo, para restaurar), el CSV de gastos (para volver a importarlos) y el CSV de un mes en Movimientos (REV.3a). Ninguno de los tres cambia. **Usa** el historial unificado de `movimientos/logic.js` (`movimientosCompletos()`, `efectoEnCuenta()`, `descripcionMovimiento()`), que un dominio puede leer por el [ADR 060](060-lectura-cross-domain-de-solo-lectura.md). Respeta el ADN 1 y [`SECURITY.md`](../SECURITY.md): ninguna dependencia nueva.

---

## Contexto

1. **Hoy no hay un informe.** El respaldo es para restaurar, no para leer; los CSV son listas planas sin totales, sin formato y sin tildes si se abren mal.
2. **Un Excel es un ZIP con archivos XML** (SpreadsheetML) y **un PDF sencillo es texto con tablas y líneas** con las fuentes que todo lector trae (Helvetica). Los dos se escriben en JavaScript puro, sin internet, en unos 40 a 60 KB.
3. **Las librerías evaluadas** (jsPDF con autotable, pdfmake, ExcelJS, SheetJS) pesan de 400 KB a más de 1 MB y serían la primera dependencia de la app en producción. El plan B, si el generador propio no alcanza, es jsPDF.
4. **El saldo de una fecha pasada no se guarda**: se reconstruye con el saldo de hoy menos lo que dicen los movimientos posteriores ([ADR 143](143-todo-cambio-de-saldo-deja-registro.md) D1). Antes del 15 de noviembre de 2026 los ajustes a mano del saldo no dejaban fila, así que un periodo que empieza antes puede no cuadrar.

## Decisión

### D1. Una hoja "Tu informe", con dos puertas

Ajustes, "Respaldo y exportación", suma la fila "Descargar un informe" y Análisis termina con "Tu informe" y su botón. Las dos abren la misma hoja: el periodo (este mes, el mes pasado, los últimos tres meses, este año o unas fechas que eliges) y el formato (Excel o PDF). No pide el PIN: como los CSV, no reemplaza ni borra nada (el respaldo sí lo pide, CFG.5b). En el perfil de un niño no aparece.

### D2. Lo que trae el informe

- **Resumen:** periodo, fecha de generación, lo que entró, lo que salió y la diferencia; el saldo de tus cuentas al inicio y al final, y los gastos por categoría.
- **Movimientos:** fecha, descripción, categoría, cuenta, entrada y salida (las columnas del CSV del mes), con totales. Una transferencia entre tus cuentas no suma a ningún lado.
- **Gastos e ingresos** del periodo, cada uno con su total.
- **Cuentas:** saldo al inicio, lo que se movió y saldo al final.
- **Deudas** (si hay): lo que debes hoy, la cuota y lo que pagaste en el periodo.

### D3. El Excel, hecho por Finko

`.xlsx` con una hoja por bloque de D2: encabezados con el color de Finko, pesos con formato, fechas reales de Excel, filtros, encabezado fijo, anchos de columna y totales con fórmulas (SUMA) que se recalculan si editas. Lo arman `infra/zip.js` (ZIP sin comprimir, que el respaldo con adjuntos de MEJ.7 también usará) e `infra/xlsx.js`, los dos puros.

### D4. El PDF, hecho por Finko

> Superada por el [ADR 240](240-el-pdf-del-informe-con-forma-de-extracto.md): el PDF tiene forma de extracto.

Tamaño carta, Helvetica (la trae todo lector de PDF), con el nombre de Finko arriba, "Informe financiero personal", número de informe, periodo y fecha de generación; el resumen, las cuentas, los gastos por categoría, los movimientos con totales y las deudas; número de página abajo. Lo arma `infra/pdf.js`, puro. Un carácter que Helvetica no tiene (una flecha, un emoji) se cambia por uno que sí.

### D5. Siempre dice qué es

Cada hoja del Excel y cada página del PDF llevan: "Informe generado por Finko con los datos que registraste. No es un extracto bancario ni tiene validez oficial." Si el periodo empieza antes del 15 de noviembre de 2026 y alguna cuenta ya existía, los saldos dicen "aproximado".

### D6. Nada sale del teléfono

El informe se arma en el teléfono y se descarga como archivo. Finko no lo sube a ningún lado ni lo guarda: la persona decide si lo comparte.

### Al aplicarse (MEJ.5)

- **El PDF va primero y elegido de entrada:** cualquier teléfono lo abre sin otra app; el Excel queda a un toque. El botón dice cuál baja ("Descargar en PDF" o "en Excel").
- **La fila de Ajustes va primera en "Más opciones"**, antes de restaurar: es la salida de los datos que no reemplaza nada.
- **La tarjeta de Análisis vive fuera del panel** (`#sec-analisis`, después de `#panel-analisis`): se ve en los tres niveles y en teléfono y escritorio sin que Análisis importe el dominio del informe.
- **El logo del PDF es el isotipo de la app** (`assets/icons/icon-192.png`), pintado sobre blanco en un canvas y pasado a JPEG. Si no se puede, el PDF sale sin logo y la descarga sigue.
- **Las barras de "Gastos por categoría"** miden contra la categoría que más pesa, no contra el 100 %: con siete categorías parecidas, todas se ven.
- **El PDF no repite las tablas de gastos y de ingresos**: ya están en Movimientos y en el resumen. El Excel sí las trae, como dice D2, para filtrarlas.

## Alternativas descartadas

- **Una librería (jsPDF, ExcelJS, SheetJS):** más rápido de escribir, pero la primera dependencia en producción, de 400 KB a 1 MB, con revisiones de seguridad propias. Queda como plan B.
- **Seguir con CSV:** no lleva formato, totales ni varias hojas; con separador o codificación equivocados, Excel lo abre en una sola columna.
- **Generar el informe en un servidor:** ADN 3 y un costo; además los datos saldrían del teléfono.
- **Gráficos dentro del Excel:** piden otra parte del formato (DrawingML). Quedan para después si se piden; el PDF muestra los gastos por categoría con barras.

## Consecuencias

- Un informe de un año con miles de movimientos pesa unos pocos MB: el ZIP no comprime, a cambio de no depender de nada.
- El formato del Excel no se reimporta: para eso sigue el CSV de gastos.
- Las cifras salen de lo que la persona registró: si algo no se anotó, el informe no lo tiene, y el aviso de D5 lo recuerda.

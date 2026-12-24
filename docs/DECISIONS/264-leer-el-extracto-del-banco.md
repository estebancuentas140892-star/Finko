# ADR 264 - Leer el extracto del banco

**Estado:** Aceptada y aplicada (2026-12-21, SW v1027).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("¿hay forma de que al descargar un extracto, Finko lo pueda leer y colocar todos sus datos?", con un extracto real de una cuenta de ahorros como ejemplo); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Saca** de NUBE.4 la pieza "importar el extracto" (HF.4d del [ADR 091](091-un-hecho-financiero-se-informa-una-vez.md)), que el ADR 138 D2 había dejado en "no iniciar": leer un archivo que la persona elige no trae nada solo ni toca el ADN 3. **Resuelve** el P7 del 091 (el PDF pedía un parser): pdf.js ya está en `vendor/` desde el lector de recibos ([ADR 228](228-lector-de-documentos-en-el-telefono.md)). **Usa** el `sinEfectoSaldo` del importador CSV (091 P4) y lo **extiende** a `IngresoPuntual`. La conciliación, la bandeja y Finko Conectado siguen en NUBE.4.

---

## Contexto

1. Los bancos colombianos entregan el extracto en PDF con texto (no escaneado). Cada fila trae fecha, detalle, valor y el saldo que quedó; el resumen trae el saldo inicial y el final.
2. El lector de recibos ya abre PDF con pdf.js, en el teléfono y sin internet, pero solo leía tres páginas y juntaba cada fila en una línea: perdía en qué columna iba cada texto.
3. El importador CSV de Ajustes pide columnas fijas (`fecha`, `monto`, `descripcion`) que ningún banco entrega así, y solo importa gastos.
4. Un extracto trae de todo: compras, nómina, cuotas de créditos, pagos de la tarjeta, transferencias y ahorro programado. Las cuotas y las transferencias suelen estar ya en Finko como abono o transferencia, o van a otra cuenta de la persona.

## Decisión

### D1. Una sola puerta: el lector

"Elegir imagen o PDF" del lector acepta el extracto. Si el PDF tiene texto y su tabla da al menos tres movimientos, Finko muestra la hoja del extracto en vez de la del recibo. No hay un botón nuevo: la persona elige el archivo y Finko reconoce qué es. Hasta 40 páginas (solo se dibuja la primera).

### D2. Reglas que se comprueban solas

`documentos/extracto.js` (puro) lee las filas de `filasDeTextoPdf()`, que ahora conserva la `x` de cada trozo:
- Un movimiento es una fila con la fecha en sus dos primeros trozos (el primero puede ser un sello del margen) y al menos un valor después; el último valor es el saldo. Lo que sigue en la columna del detalle en las filas de abajo se une a él.
- **Cuadra** cuando el saldo de cada fila menos el de la anterior da su valor, y el último da el saldo final del resumen. Esa resta también dice si el dinero entró o salió aunque el banco no ponga signo. La hoja dice si cuadra o no.
- El año sale del periodo del extracto; de diciembre a enero, los meses de antes son del año anterior. Acepta el orden de lo último a lo primero.
- El nombre corto y la clase salen del detalle: "Compra ... en establecimiento ADOBE" es Adobe (compra); "Pago Nomina De X" es "Nómina de X" (Salario); "Debito Transfiya N" es una transferencia; "Cuota de Credito", "Tarjeta de Credito" o "Cartera" son deuda; "Ahorro Programado" es ahorro; 4x1000, cuota de manejo o comisión, costo del banco. La categoría de una compra es la que la persona ya le dio a ese comercio o la de la lista de comercios conocidos (ADR 231); si no, Otros.

### D3. Marcado lo que falta, sin marcar lo que suele estar

Vienen marcadas las compras, los costos del banco y lo que entró. Sin marcar: las cuotas, las transferencias y el ahorro (grupo aparte que explica por qué), y lo que ya está en Finko: un gasto o un ingreso con el mismo valor a un día o menos, cada registro con un solo movimiento. La cuenta de Finko viene elegida si es la única activa de ese banco; si no, la persona la elige antes de agregar. Nada se guarda sin tocar "Agregar N movimientos", y un aviso ofrece "Deshacer".

### D4. Historia que el saldo ya trae

Lo agregado no mueve el saldo de la cuenta: el banco ya lo descontó o lo sumó, y el saldo que la persona ve en Finko ya lo refleja. Los gastos salen con `sinEfectoSaldo: true` (como el CSV) y el comercio en la nota; lo que entró, como `IngresoPuntual` con el mismo `sinEfectoSaldo`. Deshacer un ingreso así no le resta a la cuenta, y la suma de lo que las filas dicen de una cuenta (`efectoEnCuenta`) no lo cuenta. Sin migración: el campo falta en los ingresos de antes.

## Alternativas descartadas

- **Una IA para leer el extracto:** mandaría todos los movimientos de la persona a un tercero, fallaría sin red, y las reglas con la resta de saldos ya dicen si leyeron bien.
- **Columnas por las posiciones del encabezado:** el texto de cada celda no empieza donde empieza su título (el detalle va a la izquierda de "Descripción"); se toma el primer trozo con letras tras la fecha y lo que sigue en su misma `x`.
- **Que lo agregado mueva el saldo:** contaría dos veces lo que el banco ya hizo.
- **Anotar las cuotas como abono a su deuda:** el extracto no dice a cuál de las deudas de Finko va; queda para la conciliación de NUBE.4.
- **Ampliar el importador CSV de Ajustes:** la persona tendría que saber que existe y adaptar el archivo; el lector ya es donde lleva sus documentos.

## Consecuencias

- Probado con un extracto real de cuenta de ahorros del Banco de Bogotá: 59 movimientos, todos cuadran. Otros bancos (Bancolombia, Davivienda, Nequi) se afinan con sus extractos reales; si una fila no se entiende, el extracto sale "no cuadra" y la persona lo ve.
- Fuera: el PDF con contraseña (muchos bancos la ponen) sigue en el aviso de siempre; Excel y CSV del banco; el extracto de tarjeta de crédito (sin saldo por fila); ajustar el saldo de la cuenta al del extracto.

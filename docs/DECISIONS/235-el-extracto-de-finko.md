# ADR 235 - El extracto de Finko en PDF (Etapa 5 de la nueva etapa de mejoras)

**Estado:** Aceptada. D1 a D7 aplicadas en MEJ.5a (2026-12-18, SW v964).
**Fecha:** 2026-12-18
**Autores:** Esteban (pedido: "que Finko tenga su propia versión de extractos", con su extracto de cuenta de ahorros del banco como ejemplo, "que se vea como un extracto hecho por un profesional"; aprobó la propuesta de diseño "Extracto de Finko" y pidió continuar); Claude Opus 5.5 (diseño e implementación).
**Relación:** Es la parte PDF de MEJ.5 ("Excel y después PDF con generador propio, marcados como generados por Finko y no como extracto del banco"). **Revierte en parte** el [ADR 138](138-la-poda-del-tablero-del-13-de-noviembre.md) D3, que sacó "la hoja del extracto y el PDF" porque repetían Movimientos y Análisis: Esteban lo volvió a pedir con un motivo que el 138 no tenía (un documento para guardar, imprimir o mostrar, con forma de extracto). El Excel del mes (REV.3a) queda igual. No toca el ADN, el schema de `fk_v1` (sigue en v60) ni la CSP; sin dependencias nuevas.

---

## Contexto

1. **El extracto del banco es la referencia que la gente conoce**, pero está escrito para el banco: códigos de transacción, oficina y documento en cada fila, una sola columna de valor con signo, montos con coma de miles (formato de EE. UU.), sin categorías y con publicidad en la primera hoja.
2. **Las guías de rediseño de extractos** ([ProSight](https://www.prosightfa.org/insights/the-future-of-bank-statements/), [CU Insight](https://www.cuinsight.com/3-ways-to-enhance-your-statements-for-a-better-consumer-experience/), [The Financial Brand](https://www.thefinancialbrand.com/banking-reports/the-definitive-guide-to-statement-redesign-for-banks/)) coinciden en: el resumen destacado arriba, un movimiento por fila, color para orientar, la marca presente y usar los datos para mostrar en qué se va el dinero.
3. **Finko ya tiene lo necesario:** el historial unificado de Movimientos y la regla del ADR 143 (todo cambio de saldo deja una fila). Con ella, el saldo de una cuenta en cualquier fecha es su saldo de hoy menos lo que hicieron las filas posteriores: el extracto no necesita guardar saldos de cierre.
4. **Generar un PDF sin build step:** las librerías conocidas (jsPDF, pdf-lib) pesan cientos de KB y exigen pasar por `SECURITY.md`. `window.print()` depende del navegador (en un iPhone con la app instalada no siempre abre) y no deja un archivo con nombre.

## Decisiones

### D1. Un extracto por mes, desde Movimientos

Cada divisor de mes de Movimientos suma "Extracto en PDF" (`i-doc`) junto a "Descargar para Excel". El extracto cuenta **el mes entero y todas las cuentas**: no mira los filtros puestos, a diferencia del Excel, que baja lo que la lista muestra. Un extracto filtrado dejaría de cuadrar con el saldo.

### D2. Lo que trae, en el orden de la propuesta aprobada

- **Hoja 1, el resumen:** el titular (nombre del perfil, periodo, cuántas cuentas, cuándo se generó); la ecuación "Empezaste con + Te entró - Te salió = Terminaste con"; una frase con el cambio del mes; la curva del saldo total día por día con el punto más bajo; cuatro indicadores (separaste para tus metas, pagaste a tus deudas, 4x1000, movimientos); "En qué se fue tu dinero" (siete categorías y "Otras"); "Tus cuentas" (inicio, final y cambio); "Lo que viene" el mes siguiente (gastos fijos y cuotas activas).
- **Hojas siguientes, los movimientos:** Fecha, Descripción con su categoría debajo, Cuenta, Entró, Salió y Saldo total corrido. "Pasa a la página N" y "Viene de la página N" con el saldo. Totales del mes, "Cómo leer este extracto" y el aviso.
- Un traslado entre cuentas propias va en gris, sin sumar como entrada ni salida; su 4x1000 o su comisión sí salen. Lo separado para metas y reservas sale de las cuentas y cuenta como salida (categoría "Metas de ahorro" o "Reservas").
- Un movimiento sin cuenta o que no cambió saldos (un gasto importado, un aporte al fondo) no aparece: una línea al final dice cuántos quedaron fuera.

### D3. Un generador de PDF propio, con las fuentes estándar

`infra/pdf-escritor.js` (puro, ~300 líneas) escribe un PDF 1.4 con texto, rectángulos redondeados, líneas, círculos y rutas de SVG. Usa Helvetica y Helvetica-Bold, dos de las 14 fuentes que todo lector de PDF trae: el archivo no lleva fuentes y pesa pocos KB. Sus anchos (métricas AFM públicas) viven en `infra/pdf-metricas.js`, para alinear cifras a la derecha. El texto va en WinAnsiEncoding, que cubre el español; lo que no cubre (un emoji) sale como "?". El isotipo se dibuja con las rutas del sprite (`#id-isotipo`), la única fuente de la marca.

Rechazadas: jsPDF o pdf-lib (peso, auditoría de dependencias y la regla del vendor); `window.print()` con una hoja de estilos de impresión (no deja un archivo y falla en la app instalada del iPhone); incrustar Inter o Plus Jakarta Sans (exige recortar la fuente y multiplica el peso por cien).

### D4. Los colores de la marca, copiados una vez

Un PDF no lee variables de CSS. `extracto-pdf.js` copia en una constante los colores que usa, cada uno con el token del que sale (`--fk-brand-bosque`, `--fk-papel-tinta`, las `--fk-cat-*`). La regla "solo `var(--fk-*)`" sigue rigiendo el CSS.

### D5. El 4x1000 y las comisiones, aparte

El 4x1000 de un gasto sale en "4x1000 y comisiones", no en la categoría del gasto: así "En qué se fue tu dinero" suma exactamente lo que salió, y el indicador dice cuánto se fue en impuesto. La fila del gasto lo cuenta en su salida y lo nombra debajo ("incluye $400 de 4x1000"). "Pagaste a tus deudas" cuenta la cuota sin su 4x1000.

### D6. El mes en curso llega hasta hoy

En el mes en curso el periodo es "1 al N", la caja final dice "Hoy tienes" y la curva para en hoy. Lo anotado con fecha futura queda para después, como en el saldo.

### D7. Dice que lo hizo Finko

Cada hoja lleva en el pie "Hecho con lo que registraste en la app. No es un documento bancario." y la última, un recuadro: "Este extracto lo hizo Finko, no tu banco", que no reemplaza el extracto de la entidad ni sirve como certificación. Sin número de cuenta, sin logos de bancos y sin nada que imite a una entidad.

## Consecuencias

- `movimientos/extracto.js` (datos, puro), `movimientos/extracto-pdf.js` (dibujo, puro), `infra/pdf-escritor.js` e `infra/pdf-metricas.js`. `CATEGORIA_POR_TIPO` de `logic.js` se exporta para que el Excel y el extracto nombren igual cada tipo.
- La descarga usa un enlace `download` como el Excel y suelta el enlace un minuto después. En el iPhone, Safari abre el PDF y "Compartir" lo guarda en Archivos: **falta verificarlo en un iPhone real con la app instalada**.
- Quedan para otra rebanada: el Excel con formato (la otra mitad de MEJ.5), un extracto por cuenta y elegir un rango de fechas.

# ADR 240 - El PDF del informe con forma de extracto

**Estado:** Aceptada. D1 a D7 aplicadas (2026-12-18, SW v969).
**Fecha:** 2026-12-18
**Autores:** Esteban (pedido: "que Finko tenga su propia versión de extractos", con su extracto de cuenta de ahorros del banco como ejemplo, "que se vea como un extracto hecho por un profesional"; aprobó la propuesta de diseño "Extracto de Finko" y, al ausentarse, dejó a Claude decidir lo mejor para la app); Claude Opus 5.5 (diseño e implementación).
**Relación:** Rediseña el PDF de "Tu informe" del [ADR 233](233-informes-en-excel-y-pdf.md): **supera su D4** (el dibujo del PDF) y conserva D1 a D3, D5 y D6. El Excel queda igual. Retoma lo que el [ADR 138](138-la-poda-del-tablero-del-13-de-noviembre.md) D3 sacó ("la hoja del extracto y el PDF") con un motivo que el 138 no tenía: un documento para guardar, imprimir o mostrar. No toca el ADN, el schema de `fk_v1` ni la CSP; sin dependencias nuevas.

---

## Contexto

1. **El extracto del banco es la referencia que la gente conoce**, pero está escrito para el banco: códigos de transacción, oficina y documento en cada fila, una sola columna de valor con signo, montos con coma de miles, sin categorías y con publicidad en la primera hoja.
2. **Las guías de rediseño de extractos** ([ProSight](https://www.prosightfa.org/insights/the-future-of-bank-statements/), [CU Insight](https://www.cuinsight.com/3-ways-to-enhance-your-statements-for-a-better-consumer-experience/), [The Financial Brand](https://www.thefinancialbrand.com/banking-reports/the-definitive-guide-to-statement-redesign-for-banks/)) coinciden: el resumen destacado arriba, un movimiento por fila, color para orientar, la marca presente y los datos al servicio de "en qué se va el dinero".
3. **La regla del ADR 143** (todo cambio de saldo deja una fila) permite saber el saldo de una cuenta en cualquier fecha: su saldo de hoy menos lo que hicieron las filas posteriores. El extracto no necesita guardar saldos de cierre.
4. **Dos trabajos llegaron a la vez:** el informe del ADR 233 (hoja con periodo, PDF y Excel) y la propuesta del extracto, con su propio generador de PDF. Dos PDF que cuentan lo mismo con números distintos confunden; dos generadores duplican código.

## Decisiones

### D1. Un solo PDF, con dos puertas

El PDF de "Tu informe" es el extracto. Se baja desde la hoja "Tu informe" (cualquier periodo) y, además, desde cada divisor de mes de Movimientos ("Informe en PDF", `i-doc`, junto a "Descargar para Excel"), que arma el mismo informe del mes entero sin abrir la hoja (`informe-pdf-mes`, registrada en `informes/`). Cuenta **todas las cuentas y el periodo entero**: no mira los filtros de Movimientos, porque un extracto filtrado dejaría de cuadrar con el saldo. No se ofrece en el perfil de un niño.

### D2. Lo que trae

- **Hoja 1, el resumen:** el titular (nombre del perfil, periodo, cuántas cuentas, cuándo se generó); la ecuación "Empezaste con + Te entró - Te salió = Terminaste con"; una frase con el cambio; la curva del saldo total día por día con su punto más bajo; cuatro indicadores (separaste para tus metas, pagaste a tus deudas, 4x1000, movimientos); "En qué se fue tu dinero" (siete categorías y "Otras"); "Tus cuentas" (inicio, final, cambio); "Lo que viene" el mes siguiente.
- **Hojas siguientes:** Fecha, Descripción con su categoría debajo, Cuenta, Entró, Salió y Saldo total corrido, con "Pasa a / Viene de la página N" y los totales. Después, "Tus deudas" del ADR 233 D2, "Cómo leer este informe" y el aviso.
- Un traslado entre cuentas propias va en gris, sin sumar como entrada ni salida; su 4x1000 o su comisión sí salen. Lo separado para metas y reservas sale de las cuentas.
- Los datos los arma `informes/extracto.js` (puro) y `datosDelInforme` los entrega en `extracto`.

### D3. Un solo generador

Se queda `infra/pdf.js` del ADR 233 (carta, Helvetica, WinAnsi, sin fuentes incrustadas) y gana lo que el diseño pide: rectángulos redondeados, líneas punteadas, polilínea con área y círculos. El generador propio de la propuesta (`pdf-escritor.js`) no entra. El logo es el ícono de la app sobre la baldosa crema.

Rechazadas: jsPDF o pdf-lib (peso y auditoría de dependencias); `window.print()` (no deja un archivo y falla en la app instalada del iPhone); dos PDF distintos, uno en Movimientos y otro en "Tu informe".

### D4. Los colores de la marca, copiados una vez

Un PDF no lee variables de CSS. `informes/pdf.js` copia en una constante los colores que usa, cada uno con su token (`--fk-brand-bosque`, `--fk-papel-tinta`, las `--fk-cat-*`). La regla "solo `var(--fk-*)`" sigue rigiendo el CSS.

### D5. El 4x1000 y las comisiones, aparte

Salen en "4x1000 y comisiones", no en la categoría del gasto: "En qué se fue tu dinero" suma exactamente lo que salió. La fila del gasto lo nombra debajo ("incluye $400 de 4x1000"). "Pagaste a tus deudas" cuenta la cuota sin su 4x1000.

### D6. Un periodo que pasa de hoy llega hasta hoy

La caja final dice "Hoy tienes" y la curva para en hoy. Lo anotado con fecha futura queda fuera, como en el saldo.

### D7. Dice que lo hizo Finko

Cada hoja lleva el aviso del ADR 233 D5 en el pie y la última un recuadro: "Este informe lo hizo Finko, no tu banco", que no reemplaza el extracto de la entidad ni sirve como certificación. Sin número de cuenta, sin logos de bancos.

## Consecuencias

- Una diferencia aceptada: el resumen del Excel sigue contando gastos e ingresos del informe; el PDF cuenta lo que entró y salió de las cuentas (incluye metas, reservas y 4x1000). Los dos lo dicen con sus palabras.
- Falta verificar en un iPhone real con la app instalada que la descarga abre el PDF y "Compartir" lo guarda en Archivos.
- Quedan para otra rebanada: un extracto por cuenta.

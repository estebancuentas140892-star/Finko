# ADR 345: La tarjeta de un pago dice su sección con el color

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta la tarjeta del [ADR 309](309-inicio-por-grupos.md).
- **Alcance:** las cosas por resolver de Inicio, en los tres niveles.

## Contexto

Cada pago decía "Deudas" o "Fijos" encima del nombre. Era una línea más para leer y no hacía falta: cada sección ya tiene su color y su ícono.

## Decisión

- **D1. El nombre de la sección se cambia por su color y su ícono:** filo de color a la izquierda e ícono sobre la esquina del logo. Para el lector de pantalla el nombre sigue.
- **D2. El nombre del pago va de corrido.** El valor va al lado solo si caben los dos; si no, baja y sale grande. Lo decide cuántas letras suman (`LETRAS_CON_VALOR`), sin medir la pantalla.
- **D3. Los botones no cambian:** "Ya la pagué" y "Ahora no", como estaban.
- **D4. Los logos de Davivienda y Daviplata llevan la línea más gruesa,** porque en pequeño se perdía.

## Alternativas rechazadas

- **La tarjeta entera en metal del color de la sección:** competía con los cuadros de Urgente, Pendientes y Consejos.
- **El valor siempre al lado:** partía el nombre en dos líneas y con millones no cabía.

## Lo que falta

El ícono de Deudas es una flecha provisional, hasta que el usuario dibuje el suyo.

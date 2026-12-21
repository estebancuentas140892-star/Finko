# ADR 266 - Análisis sencillo para Principiante: te entró, salió, te queda y en qué fijarte

**Estado:** Aceptada y aplicada (2026-12-21, SW v1030).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("al perfil novato le podemos dejar el análisis, pero algo sencillo: ingresos, egresos y total; en análisis se puede hacer un resumen de su comportamiento y darle tips o decirle en qué debe prestar más atención", y "no lo hagas tal cual: piensa en una persona que no sepa de finanzas"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Modifica** el D7 del [ADR 230](230-niveles-de-experiencia.md) ("tu mes en tres respuestas"): cambia la lente de lo que salió y suma los consejos. Usa la lente del ingreso del [ADR 139](139-la-naturaleza-de-un-gasto.md) y el motor de "Puedes gastar" (ADR 230 D15). Respeta el ADR 031 D5: gastar no es incumplir, la atención es ámbar.

---

## Contexto

1. Principiante ya veía en Análisis cuánto le entró, cuánto gastó y en qué se fue, con una frase de lo que quedaba.
2. "Gastaste" era la lente de consumo: no contaba la cuota de una deuda. Para quien no sabe de finanzas, "te quedan $X" sin la cuota del crédito es una cifra que no cuadra con su bolsillo.
3. Faltaba lo que la persona pidió: un resumen de su comportamiento con consejos de en qué fijarse.

## Decisión

### D1. Tres cifras que cuadran: te entró, salió, te queda

- **Salió** es la lente del ingreso (`saleDelIngreso`): todo lo que dejó el bolsillo, también la cuota de una deuda y el pago de un fijo. La compra con tarjeta de crédito no sale todavía (sale al pagar la tarjeta) y se dice en un consejo.
- **Te queda** = te entró menos salió, como cifra propia. Si es negativa, la tarjeta dice "Te faltó" en ámbar. Sin ingresos anotados no hay cifra: invita a anotar uno.
- **¿En qué se fue?** reparte lo mismo que suma Salió: las barras cuadran con la cifra de arriba.
- En escritorio y desde 640 px las tres cifras van en una fila.

### D2. "Fíjate en esto": hasta tres consejos de su mes

`consejosDelMes()` (puro, en `analisis/logic.js`) elige, en este orden, hasta tres:

1. Sin ingresos anotados: anótalos para saber si te alcanza.
2. Salió más de lo que entró (atención), con lo que más pesó.
3. Lo que falta pagar del mes no cabe en lo que queda (atención), con el motor de "Puedes gastar".
4. A este ritmo el mes cierra con más salida que entrada (atención), desde el día 7.
5. Vas por encima del mes pasado a la misma fecha (más de 10 %).
6. Compras pequeñas de gusto que se repiten (la hormiga, tres o más).
7. Una categoría se lleva 40 % o más de lo que salió (con dos categorías o más).
8. Compras con tarjeta de crédito: se pagan después y a cuotas cobran intereses.
9. Si nada pide atención y queda dinero: "Vas bien", guarda una parte hoy.

Cada consejo dice el hecho en pesos y qué hacer, sin porcentajes ni palabras de finanzas. Tonos: atención (ámbar), ojo (acento) y bien (verde).

## Alternativas descartadas

- **Mantener la lente de consumo:** "te queda" no cuadraría con el bolsillo de quien paga cuotas.
- **Contar la compra con tarjeta en salió:** el dinero aún no sale; contarla y luego su pago la sumaría dos veces.
- **Un puntaje de salud para Principiante:** es lo que Intermedio ya tiene; a quien empieza le sirve más una frase con qué hacer.
- **Consejos genéricos (regla 50/30/20):** no hablan de su mes; los de aquí nombran su dinero.

## Consecuencias

- Principiante ve una cifra de "Salió" mayor que el "Gastaste" de antes cuando paga cuotas o fijos.
- Intermedio y Avanzado no cambian.

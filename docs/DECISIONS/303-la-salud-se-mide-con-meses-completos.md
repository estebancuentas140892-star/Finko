# ADR 303 - La salud de tu dinero se mide con meses completos (BUG-044)

**Estado:** Aceptada y aplicada (2026-12-24, SW v1079).
**Fecha:** 2026-12-24
**Autores:** Esteban (pidió seguir con el error de la salud). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **Cambia** de dónde salen Liquidez y Control en el puntaje de Análisis ([038](038-analisis-v2-visual.md) D1 y [211](211-calendario-y-analisis-en-el-telefono.md) D16) y qué dice la línea de Control del 211. **Conserva** los cuatro factores, su peso, las bandas y el aspecto. Usa la regla aprobada para las estadísticas de Avanzado: [solo meses terminados](../relevo/estadisticas-avanzado.md).

---

## Contexto

1. El 1 de enero, sin gastos en el mes, Liquidez marcaba 0 y Control 100. Con un gasto de $2.500 pasaban a 100 y 0. La persona no había cambiado nada.
2. Los dos se dividían por lo gastado en el mes en curso: a principio de mes eso es casi cero.
3. El consejo cambiaba con ellos: un día "el dinero disponible" y al otro "tus gastos".
4. A quien apenas empezaba le daba la nota con un solo gasto.

## Decisión

### D1. Liquidez y Control salen de meses completos

- **Liquidez:** cuántos meses cubre lo que hay en las cuentas, con el **promedio** de los meses completos. Seis meses son 100.
- **Control:** qué tanto cambia lo que gasta de un mes completo a otro.
- Se miran los últimos doce, como ya hacía Control: así entran los gastos de una vez al año.
- El mes en curso no cuenta. Un gasto nuevo no mueve el puntaje; lo mueve lo que hay en las cuentas, lo que se debe, el fondo y cada mes que termina.

### D2. Qué es un mes completo

Uno terminado, con al menos tres semanas entre su primer gasto y el último. No cuenta el mes en que la persona empezó, volvió o dejó de anotar a mitad de camino: parecería que gasta poco, y la nota saldría inflada.

### D3. Lo que no se puede medir, se dice

- Sin un mes completo no hay Liquidez, y sin dos no hay Control. En su lugar va qué falta: "Falta un mes completo de gastos anotados".
- El puntaje se reparte entre los factores que sí se conocen, con su mismo peso. Un factor sin medir tampoco puede ser "lo que más la frena".
- En el computador, "Activarlo suma hasta 25 pts" sale solo con los cuatro medidos: con menos, el fondo pesa más.

### D4. Dos arreglos que venían con esto

- **Sin deudas, Deuda es 100.** Con las cuentas en cero daba 0, y Finko le decía a alguien sin deudas que lo frenaban sus deudas.
- **Control dice lo que mide:** "Qué tan parejo gastas cada mes". Decía "Gastos dentro de tus límites", y nunca miró los límites.

## Límites conocidos

- Si la persona anota solo una parte de lo que gasta, durante todo el mes, Finko no lo puede saber.
- Un gasto muy grande de una vez (un viaje pagado con una meta) hace ver el mes menos parejo.
- Al terminar el primer mes completo aparece Liquidez, y con el segundo, Control. Ahí el puntaje sí cambia de golpe, y la línea de antes ya lo explicaba.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Calcular el mes en curso como si siguiera igual | El día 2 multiplica un solo gasto por quince: es el mismo error con otro nombre |
| Usar el mes anterior solo | Un mes raro (diciembre) cambiaría todo el puntaje |
| No mostrar la salud hasta tener meses | Quita la pantalla a quien empieza, y Deuda y Ahorro sí se saben desde el primer día |
| Poner 50 mientras no se sepa | Es inventar una nota |

## Consecuencias

- `generarResumen()` devuelve `gastoPromedio`, `volatilidad` (las dos `null` si no alcanza) y `mesesCompletos`. `calcularScoreSalud()` ya no lee `gastoMes`.
- `mesesCompletos()` y `loQueFaltaMedir()` viven en `analisis/logic.js`.
- En el teléfono, los factores pasan a una columna si con la letra grande no cabe el nombre con su cifra.

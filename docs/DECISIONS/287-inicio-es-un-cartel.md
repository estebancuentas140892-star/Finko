# ADR 287 - En el teléfono, Inicio es un cartel de lo importante

**Estado:** Aceptada y aplicada (2026-12-23, SW v1056).
**Fecha:** 2026-12-23
**Autores:** pedido directo (Inicio sin gastos del mes, estadísticas ni análisis: solo lo que hay que priorizar y lo que se sale de control). Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **sustituye** del [270](270-inicio-por-niveles-en-el-telefono.md) los gastos del mes (D6), el límite entre las novedades (D5) y el patrimonio, los indicadores y las cuentas con su parte de Avanzado (D10); y del [284](284-los-avisos-viven-en-inicio.md) el saldo proyectado de Avanzado (D5). **Amplía** el 284 (D6): tres avisos que seguían en su sección entran a Inicio. **Conserva** "Por resolver", el consejo del [286](286-finko-te-aconseja-en-inicio.md), "Tu semana" del [269](269-tu-semana-con-tino.md) y el computador como estaba.

---

## Contexto

Inicio mezclaba lo que hay que hacer con cifras para mirar. Quien entra a saber qué es urgente tenía que pasar por su patrimonio, y lo que se salía de control (una reserva atrasada, gastar más de lo que se recibe) seguía escondido en su sección.

## Decisión

### D1. Sale lo que solo es para mirar

| Lo que estaba en Inicio | Dónde se ve |
|---|---|
| Gastos del mes, promedio diario | Gastos y Análisis |
| Patrimonio, nivel de deuda, parte en inversión | Análisis, "Tu situación" |
| Cuánta deuda se pagaría hoy y qué parte está en el fondo | Análisis, "Tu situación" (nuevo ahí, en Avanzado) |
| Saldo proyectado | la fila "Calendario": "Te quedan libres $X" |
| Cada cuenta con su parte | Mis cuentas; en Inicio, Bancos y Efectivo |

El peso de cada tipo de deuda deja de decirse como porcentaje: Deudas muestra cada saldo.

### D2. "Ten cuidado"

Debajo de lo pendiente, lo que se está saliendo y todavía no pide un pago ni una respuesta. En este orden:

1. Este mes ha gastado más de lo que recibe, contando lo que entró una sola vez.
2. Avances seguidos con la tarjeta.
3. Una inversión que vence en quince días o menos.
4. Una reserva a la que le falta un aporte completo o más.
5. Un límite que se acerca, con su barra.

Cada fila lleva a donde se arregla. Sin nada que decir, el bloque no aparece. Un límite ya pasado sigue en "Por resolver", porque ahí se puede decidir.

### D3. El orden de Inicio

Cuánto dinero hay, por resolver, calendario, ten cuidado, el consejo, dónde está el dinero, la semana y las novedades. Es igual en los tres niveles.

### D4. El saldo y la semana se quedan

El saldo dice con cuánto se cuenta para lo de abajo. "Tu semana está lista" es un anuncio que se va al verlo; sus cifras están dentro de su hoja.

## Alternativas rechazadas

- **Todo en "Por resolver".** Mezcla lo que se paga hoy con lo que solo hay que vigilar, y lo primero se pierde.
- **Dejar las cifras en Avanzado.** El pedido es para toda la sección, y Análisis ya las tiene.
- **Ocultar el saldo.** Es lo primero que se busca al abrir.

## Consecuencias

- Un aviso nuevo de algo que se sale va en `cuidadosDeHoy()`.
- En el teléfono, el Fondo ya no repite que los gastos superan los ingresos.
- Siguen en su sección, porque enseñan o proponen: "ponle un límite", el plan del mes, "completa primero tu fondo", la cuenta exenta del 4x1000 y los topes de la renta.
- `ui/inicio-avanzado.js` queda sin uso: se borra con la tarjeta LIM.1.

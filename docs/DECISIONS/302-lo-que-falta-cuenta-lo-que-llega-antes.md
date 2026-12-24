# ADR 302 - Lo que falta cuenta el ingreso que llega antes del pago (BUG-041)

**Estado:** Aceptada y aplicada (2026-12-24, SW v1078).
**Fecha:** 2026-12-24
**Autores:** Esteban (pidió seguir con el "Te faltan" de Inicio). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **Cambia** qué quiere decir "te faltan" en el [230](230-niveles-de-experiencia.md) (D15), el [270](270-inicio-por-niveles-en-el-telefono.md) (D3 y D8), el [286](286-finko-te-aconseja-en-inicio.md) y el [269](269-tu-semana-con-tino.md). **Conserva** "Puedes gastar" y el disponible del 270 (D1 y D2), y el aviso del débito automático del [052](052-pagos-automaticos.md).

---

## Contexto

1. Con la quincena el 15 y el 30, el día 10 Inicio decía "Te faltan $74.500 para tus pagos hasta el 31". El Calendario decía que en el mes quedaba más de un millón y medio.
2. La cuenta restaba todos los pagos hasta fin de mes y no sumaba ningún ingreso. A casi cualquier persona con sueldo le faltaba dinero la mitad del mes.
3. Una alarma que casi siempre es falsa se deja de leer, y tapa la que sí es cierta.

## Decisión

### D1. Se va día por día

"Te faltan" es el punto más bajo al que llega el dinero de hoy a fin de mes. Los pagos se restan en su día y cada ingreso se suma desde el día en que llega. Si ese punto queda bajo cero, eso es lo que falta, y se dice hasta qué día: "Te faltan $600.000 para tus pagos hasta el 29".

- Si el pago y el ingreso son el mismo día, alcanza.
- Lo vencido se resta hoy: no espera al ingreso.
- Sumar todo lo del mes y restarlo de una vez no sirve: un sueldo del 30 no paga un arriendo del 27.

### D2. "Puedes gastar" no cambia

Sigue siendo solo dinero que ya se tiene. Lo que va a llegar cubre un pago; no invita a gastar. Lo mismo vale para abonar de más a una deuda y para los consejos sobre lo que sobra.

### D3. Qué ingresos cuentan

Los fijos, activos, con un día conocido y que falten por llegar este mes.

- **El que ya se anotó no se espera otra vez.** Si dice de cuál ingreso es, cubre su día más cercano. Si no lo dice, lo cubre cuando se parece en el valor (15 %) y cae a 7 días o menos. Dos anotados para el mismo día: el que entró después es el siguiente, que se adelantó (la quincena del 30 que pagan el 22).
- No cuentan los de cada semana ni los variables (no tienen un día), lo que otra persona debe, ni el que ya debió llegar y no está anotado.

### D4. Si un ingreso lo cubre, se dice sin alarma

La fila "Calendario" de Inicio dice "Te alcanza con tu ingreso del 28", en los tres niveles. Con el ojo cerrado, no.

### D5. Un solo número

Lo leen igual "Por resolver", "Ver opciones" y su plan, el consejo de deudas, guardar para una emergencia, el + de un ingreso y del fondo, "Tu semana" y el computador. "Esperar un ingreso" pasa a "Esperar otro ingreso" si Finko ya cuenta alguno.

## Lo que no cambia

**El aviso de un débito automático sin saldo** (052) sigue mirando solo lo que hay en la cuenta. Ahí un ingreso que se demora un día cuesta un cobro rechazado, y conviene avisar de más.

## Límites conocidos

- Si el ingreso se atrasa, al día siguiente ya no se cuenta y "Te faltan" aparece.
- Solo mira hasta fin de mes. Contar hasta el próximo sueldo es una mejora aparte, que decide el usuario ([RELEVO](../RELEVO.md), sección 4).

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Sumar los ingresos del mes y restar los pagos | Esconde el hueco de la mitad del mes, que es el que hay que resolver |
| Subir también "Puedes gastar" | Invita a gastar dinero que todavía no llega |
| Contar los ingresos de cada semana y los variables | No se sabe qué día llegan: sería inventar |
| Mostrar "Te faltan" con una nota sobre el sueldo | Sigue siendo una alarma, y la nota no se lee |

## Consecuencias

- `dineroDeInicio()` recibe los ingresos y devuelve `minimo`, `minimoEl` y `llegan`. Quien diga "te faltan" lee `minimo`; `queda` es lo que se tiene hoy menos los pagos.
- Las cuentas viven en `infra/inicio.js`: `ingresosPorLlegar()` y `loMasBajo()`.

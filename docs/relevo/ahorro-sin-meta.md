# Guardado: un lugar para lo que se ahorra sin meta

> Revisado: 2026-12-28. **Estado: el nombre ya está escogido, "Guardado" (2026-12-28). También qué ve Intermedio: CDT y fondos.** El resto es propuesta de Claude y se confirma al aprobar el dibujo. Tarjeta AHO.5 ([tablero](../board/ahorro.md)). No se programa ni se dibuja antes del turno de la ventana 11.

**Para qué sirve este archivo**

- Guarda el pedido del usuario (2026-12-28) y lo que Claude propone, para que cualquier cuenta lo siga.
- La cuarta parte de Ahorro, hoy Inversión, pasa a ser el lugar de lo que se guarda sin pensar en qué: natillera, alcancía, dinero en casa. Muestra cosas distintas según el nivel.

## Lo que pidió el usuario

1. Un nombre que sirva para todo.
2. Principiante: natillera, alcancía y lo que reconozca fácil.
3. Avanzado: Bitcoin e inversión. De Intermedio no habló.

## Lo que propone Claude

| Punto | Propuesta |
|---|---|
| Nombre | **"Guardado", escogido por el usuario** el 2026-12-28 |
| Principiante | Natillera, alcancía, dinero en casa, otro |
| Intermedio | Lo anterior, CDT y fondos. **Escogido por el usuario** el 2026-12-28 |
| Avanzado | Lo anterior, acciones y Bitcoin, con tasas |
| Lo ya anotado | Se ve siempre, en cualquier nivel ([ADR 230](../DECISIONS/230-niveles-de-experiencia.md) D2) |
| El dinero | Al guardar sale de la cuenta y de "Puedes gastar"; al sacarlo, vuelve. "Ya lo tenía" no mueve cuentas |
| Alcancía y casa | Sin meta, sin fecha y sin barra de avance |
| Natillera | Cuota, cada cuánto, con quién y fecha de entrega. "Me la entregaron" pregunta cuánto llegó y a qué cuenta: puede ser más o menos de lo puesto. Un préstamo de la natillera va en Deudas |
| Cuando ya sepa para qué es | "¿Ya sabes para qué es?" lo pasa a Fondo, Reservas o Metas |

## Qué decisiones cambia

- [ADR 259](../DECISIONS/259-las-categorias-que-finko-reconoce.md) D5: la natillera sale de Metas. Las ya creadas pasan solas, con sus aportes.
- [ADR 230](../DECISIONS/230-niveles-de-experiencia.md) D12: Principiante vuelve a tener cuatro partes en Ahorro.
- Lo del 2026-12-23: "Intermedio conserva inversión". Desde el 2026-12-28 se le ofrecen solo CDT y fondos, por decisión del usuario.

## Qué más toca

- **Primera impresión y Mis cuentas:** `ui/lugares.js` pone "alcancía" de ejemplo de una cuenta. Ahí contaría para gastar y podría quedar dos veces.
- El +, la voz y Buscar; Inicio (cuota y entrega de la natillera); Calendario; Movimientos; Análisis (lo ahorrado no es todo invertido); Distribuir; el informe, la nube y "Borrar todo".

## Cómo funciona una natillera

Un grupo pone una cuota cada semana, quincena o mes. Suele prestarse entre los socios con interés y hacer rifas. En diciembre cada uno recibe lo suyo más su parte de las ganancias, menos lo que deba. Ninguna autoridad financiera la vigila. Fuentes: [Cosechi](https://cosechi.com/que-es-una-natillera) y [Aevum Nat](https://natilleraapp.com/guias/que-es-una-natillera/).

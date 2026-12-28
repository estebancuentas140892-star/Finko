# ADR 377: Los tres casos que le faltaban a Inicio

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Completa el [ADR 301](301-el-estilo-nuevo.md) en Inicio. Ajusta el [337](337-que-bueno-verte-en-una-ventana.md) y el [341](341-que-bueno-verte-hasta-ponerse-al-dia.md) (D2), y cambia en el teléfono el D5 del [215](215-orientacion-vacios-y-tino-en-el-telefono.md) (D3).
- **Alcance:** Inicio, en el teléfono, en los tres niveles. El dibujo aprobado está en la página Inicio de "Finko · Rediseño".

## Contexto

El estilo nuevo llegó a Inicio sin tres casos ya dibujados: el pago que el celular no alcanzó a guardar, quien vuelve después de varios días y quien todavía no tiene fijos ni deudas.

El primero escondía un error: con el celular sin espacio, Finko decía "Pagaste la luz" y al volver a abrir el pago no estaba.

## Decisión

### D1. "No se guardó el pago"

- Al pagar un fijo o una deuda se escribe de una vez y se mira si cupo (`infra/guardado.js`). Si no cupo, el pago se deshace: lo que se ve es lo que hay guardado.
- En Inicio lo dice un cuadro ámbar encima de los grupos. El pago pasa de primero en el suyo y su botón es "Intentar otra vez", con la misma cuenta y el mismo valor.
- "Todo lo demás sigue guardado" solo sale si se comprobó.
- En Gastos, y al marcar varios pagos juntos, lo dice un aviso con el mismo botón. En varios a la vez, o quedan todos o no queda ninguno.
- El cuadro vive en memoria. Si se cierra Finko, el pago vuelve a salir con "Ya lo pagué".

### D2. "¿Todavía tienes eso?"

- Sale en Pendientes desde el quinto día sin anotar, hasta que la persona diga cuánto tiene. "Qué bueno verte" sigue igual: si se cierra con "Ahora no", la pregunta queda en Inicio.
- "Sí, sigue igual" la deja al día. "No, cambió" pregunta "¿Cuánto tienes hoy?". Las dos se deshacen.
- Con varias cuentas, o con pagos vencidos, "No, cambió" abre "Ponte al día", que ya pregunta todo eso.
- Si debió llegar un sueldo, el único botón es "Revisar": decir que todo sigue igual lo dejaría sin anotar.
- Si se empezó "Ponte al día" y no se terminó, sale "Sigue donde ibas" y no la pregunta.

### D3. "¿Gastaste algo hoy?"

- Sin fijos ni deudas y sin nada pendiente, Inicio dice "Estás al día" y ofrece "Anotar", que abre el + en Gasto. Reemplaza la línea "Aquí verás lo que tienes que pagar".

## Lo que se apartó del lienzo

| En el dibujo | En la app | Por qué |
|---|---|---|
| "Anotamos $60.000 como gastos sin detallar" | "Ahora hay $60.000 menos. No tienes que decir por qué" | Se entiende en los tres niveles, y no sabemos si fueron gastos. Es un ajuste de saldo ([268](268-regreso-sin-regano.md) D3) y no infla los gastos del mes |
| Dos botones | También "Ahora no" | Toda cosa de Inicio se puede dejar para después ([309](309-inicio-por-grupos.md)) |
| Una cuenta y nada más | Varias cuentas, pagos vencidos y sueldos | No estaban dibujados: usan "Ponte al día" |
| "¿Gastaste algo hoy?" siempre | "¿Gastaste algo más hoy?" si ya anotó | No parece que Finko olvidó lo de hoy |

## Alternativas rechazadas

- **Quitar "Qué bueno verte" y dejar solo la pregunta:** el usuario aprobó esa ventana después de este dibujo.
- **Dejar el pago en pantalla y reintentar solo:** la persona cerraría Finko creyendo que quedó.

## Consecuencias

- Al borrar un saldo en "Ponte al día" sin escribir otro, la cuenta quedaba en $0. Ahora queda como estaba.
- Pagar desde el Calendario y anotar desde el + todavía no comprueban si cupo: solo sale el aviso general.

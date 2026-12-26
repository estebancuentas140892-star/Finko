# ADR 310 - Día a día con el estilo nuevo: una figura, tarjetas y sus sellos

**Estado:** Aceptada y aplicada (2026-12-25, SW v1089).
**Fecha:** 2026-12-25
**Autores:** el usuario (aprobó el dibujo el 2026-12-25 y los sellos y botones ese mismo día), Claude Design (lo dibujó) y Claude Opus 5.6 (lo programó).
**Relación:** solo en el teléfono, **cambia** el acomodo, las frases y la forma de la semana del [276](276-dia-a-dia-por-piezas.md) (D1 a D4 y D7) y saca de esta ventana "Gastos fantasma" ([182](182-gastos-cada-cosa-con-su-forma-y-su-color.md) D3). **Usa** el estilo del [301](301-el-estilo-nuevo.md) y los sellos y botones del [309](309-inicio-por-grupos.md). El computador no cambia.

---

## Contexto

La ventana ya respondía "¿cuánto llevo y en qué?" con piezas, pero seguía con la forma de antes: dos columnas que apretaban los nombres, una hoja de calendario por día y enlaces sueltos. El usuario aprobó el dibujo nuevo, con un solo estilo para todo Finko.

## Decisión

### D1. Las piezas forman una sola figura

- La que más lleva va a lo ancho, con su valor en grande; las demás, de a dos por renglón, y la que sobra, en una línea.
- Si la segunda lleva al menos el 90 % de la primera, van a la par: ninguna "manda".
- La figura es redonda por fuera y en punta por dentro. El contenedor recorta las esquinas, así que sirve para cualquier cantidad.
- Una cifra de trece letras o más pone todas las demás en su propia línea.

### D2. Lo que dice cada pieza

- La más grande: "Es donde más se te va" en Principiante; desde Intermedio, cuánto queda de su límite, con su barra. Sin límite, nada.
- La que se pasó dice cuánto, en una franja ámbar: "Te pasaste $36.000". Antes decía solo "Pasó su límite". Igual en su hoja.
- En Avanzado, el porcentaje. Con los montos ocultos, todas quedan iguales y sin porcentaje, barra ni franja.

### D3. La semana, en una tarjeta

- Cada día es un título: "Hoy martes 22", con su total al final si hubo más de un gasto. Sale la hoja de calendario.
- El cuadrito dice en qué fue, y en su esquina, con qué se pagó. Antes, el banco ocupaba el cuadrito y la categoría no se veía.
- Las semanas anteriores van sin barra. "Ver todo en Movimientos" es el último renglón, con el sello de Movimientos.

### D4. Corregir también se deshace

`corregirGasto()` devuelve `deshacer`. Al cambiar el valor o el nombre se cierra el recibo y sale "Corregiste Almuerzo", cuánto queda en la cuenta y "Deshacer". En las cuatro ventanas de Gastos ese aviso va arriba, como en Inicio.

### D5. Aquí no van consejos

"Gastos fantasma" sale del teléfono: el mismo consejo ya lo da Inicio ([286](286-finko-te-aconseja-en-inicio.md)). En el computador sigue.

### D6. Las pestañas de Gastos, en un riel

La que se ve va en blanco, con la letra del color oscuro de su parte. Vale para las cuatro ventanas, con sus nombres en un renglón. Con la letra muy grande pasan a dos y dos, sin achicarse ([276](276-dia-a-dia-por-piezas.md)). No llevan avisos ([284](284-los-avisos-viven-en-inicio.md)).

### D7. El sello y los botones, con el color de su apartado

El recibo lleva el sello de Día a día. Sus botones ("Anotar un gasto", "Guardar", "Tomar la foto") van llenos con ese color y su ícono; los que acompañan, en el tono suave (`.ini-boton--parte` y `.ini-boton--tono`; `boton({ parte })`).

### D8. Los meses, con su casilla

"¿Qué mes quieres ver?" es la misma lista en Día a día, Fijos y Límites (`htmlOpcionMes()`), con la casilla de marcar a la derecha. Antes cada una armaba la suya.

### D9. Un aviso ya leído da paso al siguiente

Un aviso con "Deshacer" dura 8 segundos y hacía esperar al de lo que la persona acababa de hacer. Ahora, si hace otra cosa, el anterior se va apenas cumple 2 segundos a la vista. Con el dedo encima se queda. Los que llegan a la vez conservan cada uno su tiempo (`ui/toast.js`).

## Lo que se apartó del lienzo

| En el lienzo | En la app | Por qué |
|---|---|---|
| "4 gastos, 25 % del mes" en un renglón | uno debajo del otro | cada dato va en su línea ([DISENO](../DISENO.md), sección 6) |
| El ícono de Movimientos, en su tono claro | su sello | los sellos se aprobaron después del dibujo |
| "Guardar" en verde | en el color de Día a día | los botones por apartado se aprobaron después |

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Conservar las dos columnas con medidas distintas | con seis categorías los nombres se partían en 320 px |
| Dejar "Gastos fantasma" también aquí | repite lo de Inicio, y una sección no aconseja |
| Un "Deshacer" para la cuenta, el día y la categoría | el recibo sigue abierto y se vuelve a tocar: no hace falta |

## Cómo se verifica

`tests/unit/dia-a-dia.test.js`, `gastos-pestanas.test.js` y `recibo-gasto.test.js`; `tests/e2e/dia-a-dia.test.js` toca las piezas, corrige y deshace, borra, pone una factura, cambia de mes y mide en 320 px con la letra grande. `tests/unit/toast-pausa.test.js` cubre el paso entre avisos.

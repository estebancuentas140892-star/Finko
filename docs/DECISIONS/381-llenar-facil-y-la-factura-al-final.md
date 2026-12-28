# ADR 381: Se llena un formulario fácil, y la factura sale al final

- **Fecha:** 2026-12-28
- **Estado:** Aceptada. Astrid la aprobó en una muestra que se toca. Ese mismo día pidió que se use con una sola mano: le gustó, y pidió destacar Hablar y Leer documento. Después pidió que el + pregunte primero qué se anota. Falta que escoja la forma (D13). **Todavía no está en la app:** hasta entonces, la app sigue como dicen el 347 y el 366.
- **Relación:** cambia el [347](347-la-factura-de-papel-termico.md) D2 y D3, y reemplaza el [366](366-se-nota-que-se-puede-llenar.md) y el recibo de un gasto del [276](276-dia-a-dia-por-piezas.md). Conserva el papel del 347, las formas de contarlo del [324](324-registrar-y-la-primera-vez-como-inicio.md) y que quepa sin deslizar del [375](375-registrar-cabe-sin-deslizar.md).
- **Alcance:** el teléfono, en los tres niveles. El computador no cambia.

## Contexto

Llenar los datos sobre el dibujo de una factura no se sentía bien en el celular. El usuario pidió un formulario fácil de entender, que la factura se genere al aprobar, con una animación y un sello de Finko, y que esa factura sea lo que se ve después al tocar el registro en Movimientos o en su sección.

## Decisión

- **D1. Tres preguntas a la vista:** cuánto, en qué y con qué. La que se responde va resaltada, y lo que se toca (teclado, categorías o cuentas) está siempre abajo, en el mismo lugar.
- **D2. Al responder una se abre la siguiente.** Tocar una ya respondida la corrige. La cuenta de siempre llega puesta.
- **D3. "Aprobar" guarda primero y anima después.** Cerrar la app a mitad de la animación no pierde nada.
- **D4. La factura sale impresa** en el papel del 347 y recibe el sello. Lo que se dijo, se leyó o se pegó llega a las tres preguntas ya respondidas, no a la factura.
- **D5. La animación completa sale una vez al día.** Después dura menos de medio segundo. Un toque la salta, y con "reducir movimiento" no hay animación.
- **D6. El sello dice "Anotado", no "Aprobado",** y el papel aclara "Tu registro en Finko. No es comprobante de pago".
- **D7. La factura se enrolla en su renglón** de la lista y, al tocarlo, se desenrolla ya sellada. Ahí se corrige, se borra, se ve la foto y se pasa a Fijos.
- **D8. Se usa con una sola mano.** Arriba solo se lee: la pregunta y la respuesta en grande. Abajo se toca todo: respuestas, teclado, cerrar, volver, el tipo y aprobar. Las respuestas van junto al teclado.
- **D9. Cerrar a medias no pierde nada:** lo dice y deja seguir llenando.
- **D10. Hablar y Leer documento son lo que más se nota,** los dos por igual, porque ahorran trabajo.
- **D13. El + de Inicio pregunta primero qué se anota** (pedido de Astrid): Gasté, Me llegó, Presté, Transferí o Retiré. Es para lo que pasa de afán, y sale "Otra cosa": lo demás se anota en su sección, o hablando. Tres formas en la muestra: **1**, qué, cómo y formulario, cada uno en su pantalla (como lo pidió); **2**, qué, y después cómo junto a los números; **3** (recomendada), qué y cómo en la misma pantalla. Toques de un gasto, a mano y hablando: 9 y 6, 8 y 6, 8 y 5. Hoy: 8 y 5.
- **D14. En cada sección no pregunta qué es:** va directo a cómo se anota y al formulario de esa sección, con sus propias preguntas y la misma forma de responder. Donde no se anota nada propio (Movimientos, Calendario, Análisis, Más y Ajustes) es el de Inicio, como hoy ([324](324-registrar-y-la-primera-vez-como-inicio.md) D6).
- **D11. Hablar enseña a decirlo.** Conserva a Tino, los ejemplos y el micrófono apagado del [338](338-la-persona-enciende-el-microfono.md), y suma dos cosas: la frase partida en qué, cuánto y con qué, que cambia al tocar otro ejemplo; y, mientras oye, qué ya entendió y qué falta.
- **D12. Propuesta que cambia el 338 D1:** quien ya habló tres veces entra con el micrófono encendido. Falta el visto.

## Alternativas rechazadas

- **Seguir llenando sobre el papel, con lo que falta resaltado (366):** es lo que no se sentía bien.
- **La animación completa cada vez:** cansa a quien anota varios gastos al día.
- **Un sello que diga "Aprobado":** Finko no confirma pagos, y alguien podría mostrar esa factura como si fuera un comprobante.

## Consecuencias

- Cambia el + de todas las secciones, porque comparten la factura.
- Al programarla sale el código que solo servía para llenar sobre el papel.
- La muestra y el orden para programarla: [`relevo/factura-al-final`](../relevo/factura-al-final/README.md).

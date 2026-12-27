# ADR 337: "Qué bueno verte", en una ventana

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia el [ADR 268](268-regreso-sin-regano.md) (D1 y D6) y el [ADR 295](295-errores-pequenos-de-la-revision.md) (D5): el saludo deja de ser una tarjeta de Inicio. Cuándo sale y la hoja "Ponte al día" siguen igual.
- **Alcance:** el teléfono, igual en los tres niveles.

## Contexto

Quien volvía después de días encontraba la tarjeta entre la portada y los pagos: otro cuadro más, justo cuando hay más cosas pendientes. El usuario propuso recibirlo con una ventana y aprobó la muestra.

## Decisión

- **D1. Una ventana que sube al abrir Finko,** con Tino despertando detrás de su borde. Dice qué se va a revisar ("cuánto tienes hoy y 2 pagos") y nunca cuántos días pasaron.
- **D2. Dos salidas abajo:** "Ponerme al día" y "Ahora no". Tocar afuera, deslizar o el atrás valen como "Ahora no". Lo pendiente sigue en Inicio, en Urgente.
- **D3. Una vez por regreso.** Al abrirse ya cuenta como vista; vuelve a salir tras otros cinco días sin anotar.
- **D4. Nunca sobre otra ventana,** y solo en Inicio. Si hay novedades, un acceso directo o los términos, espera a la próxima apertura. La de débitos automáticos le cede el turno: "Ponte al día" también pregunta por esos pagos.
- **D5. Si la hoja se empieza y no se termina,** Inicio guarda "Sigue donde ibas" mientras Finko siga abierto.

## Alternativas rechazadas

- **Dejar la tarjeta en Inicio.** Compite con lo urgente y se pasa de largo.
- **Más datos en la ventana para Intermedio y Avanzado.** La decisión es la misma: revisar ahora o después.

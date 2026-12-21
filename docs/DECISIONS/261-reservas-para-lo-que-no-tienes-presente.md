# ADR 261 - Reservas es para lo que no tienes presente y suma mucho

**Estado:** Aceptada y aplicada (2026-12-21, SW v1024).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("lo que deseo es allí apartar dinero para cosas que tal vez no tengamos en cuenta, pero cuando se viene ese gasto puede sumar algo bastante alto; por ejemplo desodorante, champú, talco"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Precisa** el propósito de Reservas del [ADR 016](016-banner-proposito-de-seccion.md) (banner), del [ADR 215](215-orientacion-vacios-y-tino-en-el-telefono.md) D1 (vacío) y del [ADR 260](260-la-ayuda-del-signo-cabe-y-se-lee-rapido.md) (la ayuda del (?)). No cambia cómo funciona una reserva: solo cómo se explica y qué plantillas salen primero.

---

## Contexto

Reservas se explicaba como "un gasto que ya sabes que viene", con el SOAT y la matrícula de ejemplo. La persona la usa para otra cosa: lo que se compra de vez en cuando y no se tiene presente (el aseo personal), que al comprarse junto pesa. La explicación anterior no lo decía, y la plantilla que mejor lo cubría ("Productos personales") estaba escondida entre las 14 de abajo.

## Decisión

### D1. Una frase para Reservas en toda la app

"Para lo que no tienes presente y suma mucho": en la fila de Ahorro de la ayuda, en la línea de la sección y en las modalidades de la casa de Ahorro (`MODALIDADES_AHORRO`). La tarjeta viva de la reserva nueva dice "Lo que no tienes presente y suma mucho". Se distingue del Fondo ("Para lo que no esperas"): el Fondo es para lo imprevisto; Reservas, para lo que sí va a pasar pero se olvida.

### D2. Ejemplos de la vida diaria primero

La ayuda, el vacío y el banner de escritorio ponen de ejemplo el champú, el desodorante, el talco, la ropa y los regalos. El SOAT, los impuestos y la matrícula siguen valiendo y siguen en el formulario, pero ya no abren la explicación.

### D3. Plantillas

"Productos personales" pasa a llamarse "Aseo personal" y entran "Aseo del hogar" y "Ropa y zapatos" (22 plantillas). Las seis a la vista: Aseo personal, Aseo del hogar, Ropa y zapatos, Regalos, SOAT y Útiles y uniformes; Impuestos, Impuesto predial y Navidad pasan a "16 más". Una reserva ya guardada con el nombre anterior no cambia.

## Consecuencias

- Quien abre Reservas por primera vez ve de entrada el uso que la persona pidió, y lo crea en un toque.
- Metas remite a Reservas con el mismo propósito ("¿Algo que compras de vez en cuando, como el aseo personal?").

## Alternativas

- **Solo cambiar el texto de la ayuda:** dejaba el banner, el vacío y las plantillas diciendo otra cosa. Rechazada: fuente única.
- **Sacar el SOAT y los impuestos de Reservas:** también son compras que se olvidan y pesan; no hay razón para quitarlos. Rechazada.

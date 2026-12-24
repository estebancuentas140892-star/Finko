# ADR 290 - En el teléfono, Límites dice cuánto queda y qué no tiene límite

**Estado:** Aceptada y aplicada (2026-12-23, SW v1061).
**Fecha:** 2026-12-23
**Autores:** diseño en el lienzo de Claude Design. Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **sustituye** la pantalla de Límites del [085](085-limites-la-lente-contiene-limites.md), 132 (D6 y D8), 179 (D6), 182 (D6), 187, 196 (D1 y D2), 203 (D9) y 215 (D3 y D7). Cambia en toda la app el umbral del 75 % del [019](019-limites-por-rol.md) y cómo suma el límite de una parte del 182 (D7). Sigue el [284](284-los-avisos-viven-en-inicio.md) y el [288](288-un-solo-formulario-desde-el-mas.md). El computador conserva su pantalla.

---

## Contexto

La pantalla mezclaba los límites con el plan del mes, una sugerencia, el dinero extraordinario y las suscripciones largas. Los avisos ya viven en Inicio. Faltaba responder lo simple: cuánto puedo gastar todavía.

## Decisión

### D1. Una cifra, los límites y lo que no tiene

Arriba, cuánto queda del mes. Debajo, cada límite con lo que queda, su barra y lo que lleva; el más lleno primero. Después, "Sin límite": las tres categorías en que más se ha gastado y "Ver todas". Al final, los gastos pequeños.

Salen del teléfono el plan del mes por grupos, el dinero extraordinario, la suscripción larga, la sugerencia con Tino y "Nuevo". El plan sigue en el computador y repartir el ingreso, en Mis cuentas.

### D2. Lo que ve cada nivel

| Nivel | En cada límite |
|---|---|
| Principiante | Lo que queda, la barra y lo que lleva |
| Intermedio | Además, cuánto puede gastar por día |
| Avanzado | Además, sus partes y los tres meses anteriores |

Al abrirlo, los tres ven lo mismo.

### D3. "Cerca" es desde el 80 %, en toda la app

Con 75 % el aviso llegaba demasiado pronto. Se cambia una sola constante (`UMBRAL_ALERTA`): Inicio, los consejos y el computador dicen lo mismo. Justo en el límite está cerca, no pasado.

### D4. Un mes que pasó se mide con el límite de entonces

Al cambiar un límite se guarda el valor anterior y hasta qué mes rigió (`montosAntes`). Es un campo opcional: los datos viejos no cambian. Un mes anterior a la creación del límite sale sin él.

### D5. Una parte no se suma dos veces

Si Restaurantes y Domicilio tienen límite, el total cuenta solo Restaurantes. También en el computador.

### D6. El valor sugerido deja aire

Un poco más que el promedio y, siempre, un valor que deja lo gastado este mes por debajo del 80 %. Un límite recién puesto no nace "cerca".

### D7. Poner y cambiar, en el formulario del +

Llega con la categoría y el valor puestos. Una sola parte se pone desde ahí con "Solo una parte", que abre el formulario anterior mientras el + la pregunta.

## Alternativas rechazadas

- **Medir los meses pasados con el límite de hoy.** Bajar un límite haría ver que se pasó en meses en que no.
- **Dejar 75 % en el computador.** Dos verdades para el mismo límite.
- **Un límite aparte de gastos pequeños en esta pantalla.** Se ofrece el de su categoría; el que ya lo tenga lo conserva.

## Consecuencias

- Finko no avisa con la app cerrada: el texto dice "Lo verás en Inicio".
- Un límite entre el 75 % y el 80 % deja de verse "cerca".
- El código y los estilos anteriores del teléfono que siguen sin uso están en LIM.4.

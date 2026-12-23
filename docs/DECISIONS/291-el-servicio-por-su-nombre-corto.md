# ADR 291 - Finko reconoce un servicio por su nombre corto

**Estado:** Aceptada y aplicada (2026-12-23, SW v1063).
**Fecha:** 2026-12-23
**Autores:** Claude Opus 5.6.
**Relación:** amplía el [025](025-logotipos-de-marca-y-tejas.md) (D4) y el [281](281-el-logo-de-la-empresa.md). Sigue el [288](288-un-solo-formulario-desde-el-mas.md).

---

## Contexto

Al registrar "Win+", Finko no sabía que era Win+ Fútbol. "Prime" salía con su logo, pero sin nombre completo ni categoría en un gasto. Los errores comunes ("netflis", "espotifai") no se reconocían.

## Decisión

### D1. El nombre corto se completa a la vista

Al contarlo o llenarlo a mano, "Win+" queda como "Win+ Fútbol", con su logo y su categoría. A mano se completa al salir del campo o al guardar. Si la persona lo vuelve a escribir corto, así se queda. Al corregir el nombre de algo ya guardado cambia el logo, no el texto.

Solo se completa si el nombre es el servicio y nada más: "Netflix con mi hermana" y "Netflix familiar" quedan igual.

### D2. Lo que también es otra cosa solo cuenta en un pago fijo

"Max", "Amazon", "Smart" y "Office" van en `aSolas`, no en `aliases`. En un pago fijo que se llama así son HBO Max, Prime Video, Smart Fit y Microsoft 365. En un gasto suelto no se tocan: una compra en Amazon ya no lleva el logo de Prime Video.

### D3. Una lista, no un parecido

Los errores comunes se escriben uno a uno en `MARCAS`. Los nombres con otro significado no entran ("play", "movi", "rapi").

## Alternativas rechazadas

- **Comparar por parecido:** reconoce más errores, pero confunde nombres cercanos y no se puede prever.
- **Preguntar "¿Es Prime Video?":** una pregunta más para algo que casi siempre es cierto y se corrige con un toque.

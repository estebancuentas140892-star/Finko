# ADR 262 - Ajustes ya no pregunta cómo recibes tus ingresos

**Estado:** Aceptada y aplicada (2026-12-21, SW v1025).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("como recibes tus ingresos en configuración me parece innecesario"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Cambia** el [ADR 136](136-ajustes-del-adulto-en-el-telefono.md) D2 en lo que toca a "¿Cómo recibes tus ingresos?" (el resto de Tu perfil sigue igual). **Precisa** el encuadre de CFG.2b ([ADR 050](050-perfil-fiscal-ubicacion-y-framing.md) D2) cuando no hay situación laboral guardada.

---

## Contexto

Tu perfil en Ajustes tenía el nombre y una pregunta opcional, "¿Cómo recibes tus ingresos?", con cinco botones (empleado, independiente, pensionado, mixto, otro) y "Prefiero no decir". El dato (`S.perfil.situacionLaboral`, CFG.1) solo cambia un párrafo del veredicto de renta en Análisis: la conclusión ("¿me toca declarar?") no depende de él. La persona lo vio como un paso de más.

## Decisión

### D1. Tu perfil queda solo con el nombre

Sale el bloque de botones de `_renderPerfil()` y "Guardar perfil" deja de escribir la situación laboral. Una situación ya guardada **no se borra**: guardar el nombre la conserva.

### D2. El dato y el esquema se quedan

`perfil.situacionLaboral`, su migración (v25) y `SITUACIONES_LABORALES` siguen. Renta sigue usando una situación guardada para su párrafo de encuadre; sin ella, usa el genérico.

### D3. El encuadre genérico ya no manda a Ajustes

Antes decía "Registra tu situación laboral en Ajustes...", un enlace a una pregunta que ya no existe. Ahora es el mismo consejo que la opción "Otro": reunir los soportes de todo lo recibido en el año.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Borrar el dato del estado con una migración | borra algo que la persona eligió y que todavía mejora un texto; no aporta nada a quien no lo llenó |
| Mover la pregunta a Renta (Análisis) | la persona pidió quitarla, no cambiarla de sitio |
| Dejar de leer el dato guardado en Renta | quitaría el encuadre a quien ya lo eligió sin que lo haya pedido |

## Consecuencias

- Tu perfil se ve más corto: nombre y "Guardar perfil".
- Quien ya tenía una situación guardada no puede cambiarla desde la app (solo importando un respaldo). Riesgo bajo: solo cambia un párrafo explicativo de Renta, no la conclusión.

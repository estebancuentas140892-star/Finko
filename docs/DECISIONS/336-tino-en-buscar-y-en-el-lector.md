# ADR 336 - Tino en Buscar y en el lector

**Estado:** Aceptada (2026-12-27, SW v1118; D6 y D7, v1119). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (los dibujos y la regla). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **amplía** el [328](328-tino-detras-del-cuadro.md) y el [332](332-tino-asomado-en-las-hojas.md). **Cambia** el Tino pequeño del lector ([228](228-lector-de-documentos-en-el-telefono.md) D6).

---

## Decisión

- **D1. Buscar sin resultados:** Tino busca en su carriel, que el cuadro tapa por debajo ([339](339-un-tino-para-cada-categoria.md) D4).
- **D2. El lector:** al empezar, Tino le toma una foto a un recibo; si no se pudo leer, queda enredado en él. Lo que se lee y los botones van en el cuadro que lo tapa, también en el computador.
- **D3. Lo serio no lleva chiste:** "Este mensaje dice que el pago no se hizo" conserva a Tino pensando.
- **D4. `despertando` queda listo** para "Qué bueno verte", que se está rediseñando aparte.
- **D5. El café anaranjado de `carriel` se lleva al de los demás** al sacar la imagen (`scripts/tino-luz.py`). El SVG no se toca.
- **D6. Donde Finko escucha** (el + y el mensaje dicho): Tino se estira la oreja detrás del cuadro que muestra lo oído. Lo último que se dijo queda siempre a la vista: si no cabe, la hoja baja sola. Con menos alto salen menos ejemplos.
- **D7. Límites vacía:** Tino hace fuerza sobre un carriel que no cierra, sentado en el borde del cuadro. Reemplaza al ícono. En un teléfono de 600 px de alto o menos no sale: primero la explicación.

## Consecuencias

- El alto de Tino cede en un teléfono bajito, para que los botones se vean.

## Verificación

360 x 640 al 130 %, 320 x 568 al 115 %, 393 x 800 y escritorio; claro y oscuro. Falta un iPhone real.

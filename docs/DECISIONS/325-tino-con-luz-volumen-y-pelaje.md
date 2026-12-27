# ADR 325 - Tino con luz, volumen y pelaje

**Estado:** Aceptada (2026-12-27, SW v1109). El usuario la escogió entre tres, sobre imágenes de la app.
**Fecha:** 2026-12-27
**Autores:** Linay (el pedido y la elección). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **cambia** el [127](127-identidad-bosque-y-sol.md) D6 ("siempre el dibujo original") y el [095](095-tino-en-el-sprite.md) (el Tino del niño sale del sprite, con colores por rol). **Respeta** el [220](220-tino-sin-fondo.md) (sin fondo, a lo ancho de su caja) y que a Tino lo dibuja el usuario ([DISENO](../DISENO.md), sección 5).

---

## Contexto

Los íconos y los logos ya llevan metal, luces y un filo ([322](322-el-metal-de-los-bancos-en-los-iconos-propios.md), [323](323-los-logos-vivos-y-el-metal-en-fijos.md)). Al lado, Tino se veía plano: sus dibujos son de colores lisos con dos tonos.

## Decisión

- **D1. El mismo dibujo, con luz, volumen y pelo.** Nada se mueve ni se redibuja: ni la forma, ni la pose, ni los colores. Las líneas quedan un poco más delgadas y toman el color de lo que tocan.
- **D2. El SVG sigue siendo el original.** De cada `assets/tino/tino-<pose>.svg` sale su `.webp`, que es el que muestra la app. Un dibujo nuevo del usuario pasa por el mismo camino y sale igual a los demás.
- **D3. Lo hace un script, no una persona:** `scripts/tino.mjs` pinta el SVG y `scripts/tino-luz.py` lo alumbra. Las líneas oscuras separan las partes, cada parte se infla como un globo y la luz llega desde arriba a la izquierda. Se corre a mano y se guarda el resultado: publicar no lo necesita.
- **D4. Un solo Tino.** El perfil del niño usa las mismas imágenes.
- **D5. Igual en claro, en oscuro y en un celular limitado:** es una imagen quieta, más liviana de pintar que un dibujo de cientos de trazos.
- **D6. Cada imagen mide lo que se ve:** 420 px de ancho, y 760 px las dos que salen grandes en la primera vez (saluda y anota).

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Volumen suave, sin brillo | El usuario la comparó con la escogida |
| Vivo con brillo, como los bancos | La recomendada; el usuario prefirió el pelaje |
| Ponerle la luz con filtros dentro del SVG | El celular la calcula cada vez que lo pinta, y Safari dibuja borrosos esos filtros |
| Volver a dibujar a Tino | Lo dibuja el usuario, y las 20 poses tendrían que rehacerse |

## Consecuencias

- Guardar la app en el teléfono baja unos 400 KB más: los 20 suman 714 KB, y los SVG comprimidos eran cerca de 325.
- En tamaños chicos (48 a 64 px) el pelo casi no se nota; el volumen sí.
- En `index.html` quedan los símbolos `il-tino-*`, que ya nadie pide. Borrarlos va en LIM.1.
- La hamaca no se pasó: ninguna pantalla la muestra.

## Verificación

- `tests/unit/nino-visual.test.js`: cada pose con su imagen, su peso y su lugar en el Service Worker.
- Las 20 imágenes, miradas una por una sobre claro y sobre verde.
- Falta verlo en un iPhone.

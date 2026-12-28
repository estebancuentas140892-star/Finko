# ADR 373 - La app responde al toque: reglas repartidas al publicar

**Estado:** Aceptada (2026-12-27)
**Fecha:** 2026-12-27
**Autores:** Linay (pedido: Finko se siente lenta en todas partes en un Redmi Note 11), Claude Opus 5.6.
**Relación:** amplía el [294](294-los-archivos-se-juntan-al-publicar.md): lo que corre al publicar, además de juntar, reparte selectores. Sigue lo aprendido en el [313](313-completo-y-sencillo.md).

---

## Contexto

Desde el 26 de diciembre, cambiar de sección tardaba entre 15 y 25 % más y abrir el + un 40 %. La causa no eran las sombras ni los brillos, sino cómo quedaron escritas las reglas del estilo nuevo.

El navegador archiva cada regla por la clase de su última pieza. Una que termina en `:is(.a, .b)` no se puede archivar y se le prueba a todos los elementos, en cada toque. Pasaron de 18 a 298.

## Decisión

### D1. Se escribe con `:is()` y se reparte al publicar

`scripts/repartir-selectores.js` convierte `:is(.a, .b)` en `.a, .b` cuando es la última pieza. En `styles/` nada cambia y nadie tiene que recordarlo. Cada opción se completa hasta el peso que tenía el `:is()`, así que gana la misma regla. Si un selector no se entiende, la publicación falla y sigue la versión anterior.

### D2. Lo que mide la pantalla espera al cuadro

Al navegar, las pestañas, la cifra grande y el foco obligaban a maquetar hasta dos veces. Van juntos en `antesDePintar()` (`infra/router.js`) y `ajustarCifrasAlPintar()`: una sola vez, sin que se note. El foco no se le quita a quien lo tomó mientras tanto.

### D3. Inicio no se rehace mientras la persona está en otra sección

Sus paneles repasaban todos los fijos y deudas con cada cosa guardada, antes de mostrar la respuesta. Con `programarRenderDeInicio()` esperan a que el teléfono quede libre, o a que la persona vuelva.

### D4. Las ventanas del + se despiertan solas

`modal-anotar` y `modal-mano` entran a las que se preparan tras el arranque (PERF.16). Los íconos de la barra se mueven en su propia capa.

## Alternativas rechazadas

- **Reescribir las 183 reglas a mano:** chocaría con los PR abiertos y volvería a pasar con la siguiente.
- **Quitar sombras, relieves o brillos:** cambia lo aprobado y casi no mejora el toque: pintar corre en otro hilo.
- **Pasar el Redmi Note 11 al detalle sencillo:** el completo es el de todos (313, D3).

## Consecuencias

- Los tiempos están en [`BASELINE.md`](../../scripts/perf/BASELINE.md), PERF.21.
- `pnpm run serve` corre sin repartir: la rapidez se mide sobre `dist/`.
- Quedan 127 reglas sin archivar, casi todas `.algo > *`, que cuestan mucho menos.
- **Volver atrás:** quitar `selectoresRapidos` de `scripts/publicar.js`.

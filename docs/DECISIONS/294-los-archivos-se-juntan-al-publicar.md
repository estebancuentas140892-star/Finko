# ADR 294 - Los archivos se juntan al publicar

**Estado:** Aceptada (2026-12-23). Esteban la aprobó en el chat: "Sí, juntarlos al publicar".
**Fecha:** 2026-12-23
**Autores:** Esteban (pedido y aprobación), Claude Opus 5.6.
**Relación:** cambia la regla 1 del ADN y el [001](001-no-build-step.md), solo en lo que se publica. El 001 pedía revisarla al pasar de 50 archivos o si abrir se volvía lento: hoy son 329. Reemplaza el traspaso de UPD.2 que conservaba el [097](097-version-nueva-con-boton.md).

---

## Contexto

Finko tardaba en abrir, sobre todo en Android y después de publicar. PERF.18 arregló lo que baja cada versión, pero no abrir: unos 3,5 segundos en un Android lento simulado, haya versión nueva o no. El teléfono lee 250 archivos uno por uno antes de mostrar los datos. Correrlos es lo de menos.

## Decisión

### D1. Se escribe igual y se junta solo al publicar

El código sigue en módulos sueltos, y `pnpm run serve` y las pruebas lo corren sin preparar nada. Al publicar, Vercel corre `scripts/publicar.js`, que arma `dist/`: un archivo de código, uno de estilos y lo demás tal cual. Si algo no cuadra, la publicación falla y en producción sigue la versión anterior.

### D2. Todo en un archivo, también lo que se pedía después

El lector, los informes y las lecciones llegaban con `import()`. Van en el mismo archivo: pesan poco (240 de 3.400 KB), y así una página abierta nunca le pide código a otra versión. Con pedazos sueltos podría recibir una segunda copia de `S` y guardar encima de los datos.

Se quitan comentarios y espacios, no los nombres: un error en producción se lee igual. `modules/` y `styles/` también se publican, para ver el código original desde el navegador.

### D3. Cada página recibe los archivos de su versión

El nombre lleva la huella del contenido (`app/finko-XXXX.js`). Al activarse, el Service Worker ya no copia archivos del caché anterior al nuevo: deja el anterior guardado hasta la versión siguiente y busca ahí lo que el suyo no trae. Una página que abrió antes de actualizarse sigue completa, también sin red, y abrir la app no espera a esa copia.

### D4. esbuild, en la versión que ya estaba

Venía con Vitest. Pasa a dependencia directa con versión fija (`0.21.5`): no entra ningún paquete nuevo.

## Alternativas rechazadas

- **Pedir todos los archivos por adelantado** (`modulepreload`): baja a 2,7 segundos, pero la pantalla aparece más tarde (de 1,1 a 2,5).
- **Solo quitar comentarios:** baja a 2,7 segundos.
- **Guardar el archivo junto en el repositorio:** chocaría en cada PR y pesaría unos 4 MB por versión.
- **Partirlo en pedazos:** publicar bajaría menos, a cambio del riesgo de D2.
- **Vite:** trae servidor, configuración y convenciones propias para lo que acá son dos llamadas.

## Consecuencias

- Abrir baja de 3,5 a 1,1 segundos en la misma medición (`scripts/perf/BASELINE.md`).
- Cada versión baja el archivo de código completo (0,9 MB en producción; 1,1 si también cambian los estilos), aunque cambie una línea. Va por detrás, con la app ya abierta.
- Lo que corre en el teléfono no es, letra por letra, lo que está en el repositorio. Lo cuidan `publicar.test.js` y `publicado.test.js`, que abre la publicación real con su Service Worker.
- esbuild escribe lo que recibe la persona: subir su versión se revisa como un cambio de la app.
- **Volver atrás:** quitar `buildCommand` y `outputDirectory` de `vercel.json` y subir `CACHE_NAME`. La raíz del repositorio sigue siendo una app completa.

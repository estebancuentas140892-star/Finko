# El lienzo, igual a la app

> Reglas del usuario (2026-12-28): **quien implementa un diseño lo actualiza también en "Finko · Rediseño",** y ahí cada ventana se ve **como está hoy, con las sugerencias aparte.**
> Revisado: 2026-12-29.

## Para qué sirve este archivo

- Decir qué lleva cada página del lienzo.
- Decir cómo se arma y cómo se pone al día después de publicar.
- Evitar que una cuenta borre lo que hizo otra.

## Cuándo se actualiza

**Siempre al día, para que dos cuentas no trabajen en lo mismo** (regla del usuario, 2026-12-29). Lo hace la cuenta que recibió la aprobación, aunque la ventana la programe otra (regla del usuario, 2026-12-29). Cambia solo eso, con copia de lo anterior. Son cuatro momentos:

1. **Al empezar algo:** en "Cómo van" de su página, "EN PROCESO", con el nombre de la cuenta. El título de ese tablero también lo dice.
2. **Al aprobar él el diseño en el chat:** en ese momento, antes de las pruebas y de publicar, se le avisa y reemplaza al dibujo anterior. Salen las versiones viejas y las opciones que no escogió, para que no parezcan cosas por cambiar. Queda bajo **"Te falta revisar"**, con su número.
3. **Al aprobarlo él aquí, por su número:** "Cómo van" lo dice. Solo entonces se hacen todas las pruebas y se publica.
4. **Aprobado y publicado:** sale del lienzo. **La sección termina cuando su página queda vacía** (regla del usuario, 2026-12-29). Antes no se prepara la siguiente.

**Cuando cambia una pantalla, cambian todos los cuadros donde sale** (regla del usuario, 2026-12-29). La misma se repite en los errores, los otros celulares, las ayudas, "Tócalo" y los errores por decidir:

1. Se vuelve a tomar la página completa, no solo el cuadro que cambió.
2. Se compara cada imagen con la del lienzo y se reemplaza toda la que sea distinta, en claro y en oscuro.
3. Se mira cada cuadro del lienzo, uno por uno, antes de avisar que está listo.

- Antes de empezar, se mira ahí si otra cuenta ya lo tiene, además de `pnpm run relevo`.
- Un cambio de notas o títulos se hace con `edit_version` sobre `project/canvas.json`, leído en ese momento. Así no se borra lo de otra cuenta.

## Qué hay hoy en el lienzo

- **"1 Primera impresión"**, **"3 Registrar"**, **"Otras ventanas, por publicar"** (arriba lo aprobado; abajo lo que escogió y espera su visto) y **"Contexto"** (las reglas que lee Claude Design). Nada más.
- Los dibujos anteriores se quitaron el 2026-12-28 porque ya no eran la app. Hay copia completa en los archivos del proyecto de Carlos Mario, en `lienzo/completo-2026-12-28/`. Ahí está Fijos, aprobado y sin llegar a la app.
- **Las demás ventanas se crean una por una,** en el orden de [DISENO](../DISENO.md), sección 7, cuando el usuario diga que la anterior quedó lista.

## Qué lleva cada página

| Parte | Qué muestra | Quién la cambia |
|---|---|---|
| **Recorrido** | **Todo lo que una persona puede hacer en esa ventana** (regla del usuario, 2026-12-29), con la app real. Cada apartado lleva número y nombre, y cada celular, una acción: cada botón, deslizar, volver, cerrar, dejar vacío, escribir mal, casos extremos y tamaños. Claro a la izquierda, oscuro a la derecha. Debajo de cada celular, qué hizo la persona y qué responde Finko | La cuenta que publica |
| **Tócalo** | El recorrido, para tocarlo como en el celular | Sale solo |
| **Errores** | Aparte, abajo: lo que falló en el recorrido. Cada uno con dos celulares, hoy y con el cambio, dónde pasa y la propuesta. Se corrigen con el usuario | Cualquier cuenta |
| **Cambios, "Escribe aquí"** | Lo que pide el usuario | Solo el usuario ([más](cambios-en-el-lienzo.md)) |

- **Se recorre como quien menos sabe usar un celular:** toca dos veces, pega cualquier cosa, escribe donde no es, deja vacío, se devuelve y cierra a la mitad.
- Si la ventana cambia con el nivel, el recorrido la muestra en los tres.
- También se prueba **para personas con discapacidad:** letra al doble, alto contraste, celular acostado, solo teclado y lector de pantalla. Siempre en claro y en oscuro.
- Un error con su propuesta escogida pasa a su cuadro, ya aplicada.
- **Todo se ve tal cual la app** (regla del usuario, 2026-12-29). Lo que no esté en ella va abajo, bajo el título "TODAVÍA NO ESTÁ EN LA APP". Nunca se mezclan.

## Mostrar, aprobar, publicar, borrar

Regla del usuario (2026-12-28 y 2026-12-29), igual para las cuatro cuentas: el lienzo no es un depósito de bocetos. Cada ventana lleva sus apartados numerados, y se trabaja **un apartado a la vez:**

1. Se sigue la forma de trabajar de [METODO](../METODO.md), sección 3: diseño aprobado en el chat, lienzo, revisión, aprobación por número, pruebas y publicación.
2. Pide los cambios en el chat o en "Escribe aquí".
3. Lo que aparezca al probar va a Errores, con su imagen, dónde pasa y la propuesta.
4. Aprobado y publicado, el apartado **se quita del todo,** también su pantalla. En el lienzo queda solo lo que falta: si algo sigue ahí, parece que le falta algo.

**Al quitar un apartado.** No espera que el usuario lo pruebe en su celular: si encuentra algo, lo dice y vuelve al lienzo.

- Se quita ese cuadro y su título, solo en el tema que dijo.
- Los demás suben para que no quede un hueco. Conservan su número y su título: con ellos se aprueban.
- Quita cada cuenta lo suyo, cuando lo publica. Lo que otra tiene en marcha no se toca.
- Se copia antes en los archivos del proyecto, en `lienzo/aprobado/`.
- En el recorrido, su renglón lleva `visto: ['claro']`, para que no se vuelva a dibujar.
- Se anota en "Cómo van" y en [APROBADO](../APROBADO.md).

**Solo se borra lo que cumple las tres:** el usuario lo vio aplicado ahí, lo aprobó por su número y ya está en la app. Lo que nadie ha revisado se queda, aunque no se le haya encontrado ningún error.

## Pasos

1. Traer `main`. El recorrido de cada ventana es un archivo de `scripts/lienzo/`. Una ventana nueva copia el de `primera-impresion.mjs`; qué significa cada campo está en `scripts/lienzo.mjs`.
2. Leer `list_files` y `project/canvas.json` del lienzo **en ese momento** y guardar ese índice en `~/lienzo/project/canvas.json`, fuera del repositorio.
3. Armar la página. Cambia en el índice solo esa ventana:
   ```bash
   pnpm run lienzo ~/lienzo primera-impresion
   ```
   Si una sugerencia ya está programada en otra rama (`otra: true`), se saca de una copia de esa rama: `git worktree add /tmp/otra origin/<rama>` y `FK_OTRA=/tmp/otra`.
4. Mirar las imágenes y los tableros antes de subir.
5. Subir con `publish_files` los tableros, las imágenes y `canvas.json`, y quitar con `remove` los que ya no están. Máximo 256 archivos por llamada. Nunca se borra una página de otra ventana.
6. Si cambió una regla de [DISENO](../DISENO.md), corregirla en "Contexto" (`project/S0-contexto.dc.html`) y su fecha.
7. En "Cómo van" de esa página, pasar el cambio a `Ya en la app`.

**Si responde que alguien guardó antes:** no se fuerza. Se vuelve al paso 2. El lienzo no guarda versiones que se puedan recuperar: antes de quitar algo, se copia.

**Si la sesión no puede editar el lienzo:** se anota en el bloque del relevo "Falta en el lienzo: ventana N" y se le dice al usuario.

# El lienzo, igual a la app

> Reglas del usuario (2026-12-28): **quien implementa un diseño lo actualiza también en "Finko · Rediseño",** y ahí cada ventana se ve **como está hoy, con las sugerencias aparte.**
> Revisado: 2026-12-29.

## Para qué sirve este archivo

- Decir qué lleva cada página del lienzo.
- Decir cómo se arma y cómo se pone al día después de publicar.
- Evitar que una cuenta borre lo que hizo otra.

## Cuándo se actualiza

**Siempre al día, para que dos cuentas no trabajen en lo mismo** (regla del usuario, 2026-12-29). Lo hace la cuenta que lleva esa ventana, en cuatro momentos:

1. **Al empezar algo:** en "Cómo van" de su página, "EN PROCESO", con el nombre de la cuenta. El título de ese tablero también lo dice.
2. **Al aprobarlo el usuario:** **en ese momento, antes de las pruebas y de publicar,** la versión aprobada reemplaza a la anterior. Salen las versiones viejas y las opciones que no escogió, para que no parezcan cosas por cambiar. La página separa **"Lo que aprobaste, ya aplicado"** de **"Te falta revisar"**.
3. **Al publicarlo:** "Cómo van" dice que ya está en la app. El apartado sigue ahí.
4. **Cuando el usuario lo ve ahí y dice que quedó como le gusta:** sale del lienzo.

- Antes de empezar, se mira ahí si otra cuenta ya lo tiene, además de `pnpm run relevo`.
- Un cambio de notas o títulos se hace con `edit_version` sobre `project/canvas.json`, leído en ese momento. Así no se borra lo de otra cuenta.

## Qué hay hoy en el lienzo

- **"1 Primera impresión"**, **"3 Registrar"**, **"Otras ventanas, por publicar"** (arriba lo aprobado; abajo lo que escogió y espera su visto) y **"Contexto"** (las reglas que lee Claude Design). Nada más.
- Los dibujos anteriores se quitaron el 2026-12-28 porque ya no eran la app. Hay copia completa en los archivos del proyecto de Carlos Mario, en `lienzo/completo-2026-12-28/`. Ahí está Fijos, aprobado y sin llegar a la app.
- **Las demás ventanas se crean una por una,** en el orden de [DISENO](../DISENO.md), sección 7, cuando el usuario diga que la anterior quedó lista.

## Qué lleva cada página

| Parte | Qué muestra | Quién la cambia |
|---|---|---|
| **Hoy** | La app real, un renglón por tema: abrir, llenar, preguntas, errores, casos extremos, cerrar a la mitad y tamaños. Claro a la izquierda, oscuro a la derecha. Debajo de cada celular, qué hizo la persona y qué responde Finko | La cuenta que publica |
| **Tócalo** | El recorrido, para tocarlo como en el celular | Sale solo |
| **Sugerencias** | Aparte, abajo. Cada una con dos celulares, hoy y con el cambio, por qué conviene y si ya está programada o la decide el usuario | Cualquier cuenta |
| **Cambios, "Escribe aquí"** | Lo que pide el usuario | Solo el usuario ([más](cambios-en-el-lienzo.md)) |

- **Se recorre como quien menos sabe usar un celular:** toca dos veces, pega cualquier cosa, escribe donde no es, deja vacío, se devuelve y cierra a la mitad.
- Si la ventana cambia con el nivel, "Hoy" la muestra en los tres.
- También se prueba **para personas con discapacidad:** letra al doble, alto contraste, celular acostado, solo teclado y lector de pantalla. Siempre en claro y en oscuro.
- Una sugerencia aprobada pasa a "Hoy", ya aplicada.
- **Todo se ve tal cual la app** (regla del usuario, 2026-12-29). Lo que no esté en ella va abajo, bajo el título "TODAVÍA NO ESTÁ EN LA APP". Nunca se mezclan.

## Mostrar, aprobar, publicar, borrar

Regla del usuario (2026-12-28 y 2026-12-29), igual para las cuatro cuentas: el lienzo no es un depósito de bocetos. Cada ventana lleva sus apartados numerados, y se trabaja **un apartado a la vez:**

1. El usuario lo revisa y dice qué cambiar, en el chat o en "Escribe aquí".
2. Claude le muestra los diseños que recomienda, y escoge.
3. El lienzo se actualiza con el cambio, y él lo vuelve a mirar. Se corrige hasta que quede satisfecho.
4. Dice que ese apartado está aprobado, con el título que lee en el lienzo.
5. Se prueba todo: tamaños, claro y oscuro, los tres niveles y los casos extremos.
6. Lo que está bien se publica de una vez. Un detalle de diseño que aparezca va a Sugerencias, con su imagen, dónde pasa y la propuesta, y se organiza con el usuario. Antes de publicar solo se arregla lo que dañe datos o dinero, o no deje seguir.
7. Cuando el usuario lo vea en el lienzo y diga que quedó como le gusta, el apartado **se quita del todo,** también su pantalla, y se sigue con el siguiente. Publicarlo no basta. En el lienzo queda solo lo que falta: si algo sigue ahí, parece que le falta algo (2026-12-29).

**Al quitar un apartado.** No espera que el usuario lo pruebe en su celular: si encuentra algo, lo dice y vuelve al lienzo.

- Se quita ese cuadro y su título, solo en el tema que dijo.
- Los demás suben para que no quede un hueco. Conservan su número y su título: con ellos se aprueban.
- Quita cada cuenta lo suyo, cuando lo publica. Lo que otra tiene en marcha no se toca.
- Se copia antes en los archivos del proyecto, en `lienzo/aprobado/`.
- En el recorrido, su renglón lleva `visto: ['claro']`, para que no se vuelva a dibujar.
- Se anota en "Cómo van" y en [APROBADO](../APROBADO.md).

**Solo se borra lo que cumple las tres:** el usuario lo vio aplicado ahí, dijo que quedó como le gusta y ya está en la app. Lo que nadie ha revisado se queda, aunque no se le haya encontrado ningún error.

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

# El lienzo: cada apartado, una sola vez

> Regla estricta del usuario (2026-12-29), igual para las cuatro cuentas. "Finko · Rediseño" muestra **lo que todavía no está publicado,** y nada más.
> Revisado: 2026-12-29.

## Para qué sirve este archivo

- Decir cómo se trabaja un apartado en el lienzo, del primer boceto a la app.
- Decir qué lleva cada página y cómo se pone al día.
- Evitar que una cuenta borre lo que hizo otra.

## Los cinco pasos

1. **El apartado se dibuja como está hoy en la app,** con todo su procedimiento. Ejemplo: agregar una tarjeta en Mis cuentas, desde el primer toque hasta que queda guardada.
2. **Cada cambio que el usuario acepta se aplica en ese mismo boceto,** el mismo día. El anterior deja de verse. No hay versiones, ni "antes", ni opciones que no escogió. Se cambia en **todos** los cuadros donde sale esa pantalla, en claro y en oscuro, y se miran uno por uno antes de avisar.
3. **Mientras se diseña no se prueba ni se publica.** Solo ideas y el lienzo al día. El boceto puede salir de la app armada en una rama: eso no es publicarlo.
4. **Cuando dice "aprobado"** a ese apartado, se programa y se hacen todas las pruebas, en todos los escenarios y en los tres niveles ([niveles](../contexto/niveles.md)). Lo que pueda fallar va al lado, como **"Posible falla"**: qué pasa y la propuesta. Mientras lo decide, se sigue con lo que está bien.
5. **Ya en la app, el apartado se borra del lienzo.** Si sigue ahí, es que falta.

**Escoger una opción o decir "me encanta" no es aprobar el apartado:** es el paso 2.

## El título dice en qué va

`4. Dónde está tu dinero, en claro · EN DISEÑO`

| Estado | Qué significa |
|---|---|
| `EN DISEÑO` | Se está cambiando, o espera su visto. No se prueba |
| `APROBADO` | Dijo "aprobado". Se programa y se prueba |
| `EN PAUSA` | Lo dejó para después |

- "Cómo van", la nota azul de cada página, dice lo mismo y **qué cuenta lo lleva.** Se mira antes de empezar, además de `pnpm run relevo`.
- El texto debajo de cada celular dice qué hizo la persona y qué responde Finko. **Nunca qué cambió:** ni "NUEVO", ni "CORREGIDO", ni "ahora".

## Qué hay hoy en el lienzo

- **"1 Primera impresión"**, **"3 Registrar"**, **"Otras ventanas, por publicar"** y **"Contexto"** (las reglas que lee Claude Design). Nada más.
- Se ordenó con esta regla el 2026-12-29. La copia de como estaba antes: archivos del proyecto de Astrid, `lienzo/copia-2026-12-29-antes-de-ordenar/`. Una más vieja, con Fijos: archivos del proyecto de Carlos Mario, `lienzo/completo-2026-12-28/`.
- **Las demás ventanas se crean una por una,** en el orden de [DISENO](../DISENO.md), sección 7, cuando el usuario diga que la anterior quedó lista.

## Qué lleva cada página

| Parte | Qué muestra | Quién la cambia |
|---|---|---|
| **Apartados** | **Todo lo que una persona puede hacer en esa ventana.** Cada uno con número y nombre, y cada celular, una acción: cada botón, deslizar, volver, cerrar, dejar vacío, escribir mal, casos extremos y tamaños. Claro a la izquierda, oscuro a la derecha | La cuenta que lo lleva |
| **Posible falla** | A la derecha de su apartado, con dos celulares: "Lo que falla" y "Mi propuesta" | Cualquier cuenta |
| **Tócalo** | El recorrido, para tocarlo como en el celular | Sale solo |
| **Cambios, "Escribe aquí"** | Lo que pide el usuario | Solo el usuario ([más](cambios-en-el-lienzo.md)) |

- **Se recorre como quien menos sabe usar un celular:** toca dos veces, pega cualquier cosa, escribe donde no es, deja vacío, se devuelve y cierra a la mitad.
- Si la ventana cambia con el nivel, el recorrido la muestra en los tres.
- **Lo que se mueve en la app, se mueve en el lienzo,** en cada cuadro donde sale: una captura lo deja quieto. La mano de Tino sale sola con `mano: true` en su paso.
- Una falla con su propuesta aceptada pasa a su cuadro, ya aplicada, y el tablero de la falla se quita.

## Al borrar un apartado

**Solo se borra lo que cumple las tres:** el usuario lo vio aplicado ahí, lo aprobó por su número y ya está en la app, comprobado. Lo que nadie ha revisado se queda.

- Se copia antes en los archivos del proyecto, en `lienzo/aprobado/`.
- Se quita el cuadro y su título, solo en el tema que dijo. Los demás suben, con su mismo número: con él se aprueban.
- Quita cada cuenta lo suyo. Lo que otra tiene a medias se puede acomodar, nunca borrar.
- En el recorrido, su renglón lleva `visto: ['claro']`, para que no se vuelva a dibujar.
- Se anota en "Cómo van" y en [APROBADO](../APROBADO.md).

## Pasos

1. Traer `main`. El recorrido de cada ventana es un archivo de `scripts/lienzo/`. Una ventana nueva copia el de `primera-impresion.mjs`; qué significa cada campo está en `scripts/lienzo.mjs`.
2. Leer `list_files` y `project/canvas.json` del lienzo **en ese momento** y guardar ese índice en `~/lienzo/project/canvas.json`, fuera del repositorio.
3. Armar la página. Cambia en el índice solo esa ventana:
   ```bash
   pnpm run lienzo ~/lienzo primera-impresion
   ```
   Si el diseño está en otra rama (`otra: true`), se saca de una copia de esa rama: `git worktree add /tmp/otra origin/<rama>` y `FK_OTRA=/tmp/otra`.
4. Mirar las imágenes y los tableros antes de subir.
5. Subir con `publish_files` los tableros, las imágenes y `canvas.json`, y quitar con `remove` los que ya no están. Máximo 256 archivos por llamada. Nunca se borra una página de otra ventana.
6. Si cambió una regla de [DISENO](../DISENO.md), corregirla en "Contexto" (`project/S0-contexto.dc.html`) y su fecha.
7. En "Cómo van" de esa página, decir en qué quedó cada apartado.

Un cambio de notas o títulos se hace con `edit_version` sobre `project/canvas.json`, leído en ese momento. Así no se borra lo de otra cuenta.

**Si responde que alguien guardó antes:** no se fuerza. Se vuelve al paso 2. El lienzo no guarda versiones que se puedan recuperar: antes de quitar algo, se copia.

**Si la sesión no puede editar el lienzo:** se anota en el bloque del relevo "Falta en el lienzo: ventana N" y se le dice al usuario.

# "Cambios": el espacio del usuario en cada página del lienzo

> Revisado: 2026-12-26. **Estado: aprobado, por poner en el lienzo** apenas el usuario avise que Claude Design terminó.
> Lo pone la cuenta de Linay. La otra cuenta ya lo puede leer y usar.

## Para qué sirve

- El usuario mira una página y escribe ahí mismo lo que quiere cambiar.
- Avisa en el chat: "revisa los cambios". No los repite.
- Cada cambio dice en qué va, para que no se pierda ni se pida dos veces.

## Cómo es

Debajo del título "Cambios", a la izquierda de la primera fila, van dos notas:

| Nota | Quién escribe | Qué lleva |
|---|---|---|
| **Escribe aquí** (rosada) | el usuario | Lo que quiere cambiar, como le salga |
| **Cómo van** (azul) | Claude | Cada cambio con su estado: `Pendiente`, `En el diseño` o `Ya en la app` |

- Está en cada página que ya existe: 1 a 7, 12 y Sistema Finko. La de Sistema es para lo que cambia en toda la app.
- Una página nueva nace con el suyo, en el mismo sitio.
- En `project/canvas.json` son las notas `cambios-<página>-t`, `cambios-<página>` y `cambios-<página>-van`.

## Qué se hace con lo que escribe

1. Leer las notas de todas las páginas y pasar cada cambio a "Cómo van", con sus palabras y `Pendiente`. "Escribe aquí" queda lista para lo siguiente.
2. **Antes de aplicarlos,** decirle qué otra parte de Finko afecta cada uno y si hay una opción mejor.
3. Con su respuesta, escribir el pedido como dice [DISENO](../DISENO.md), sección 7. Cuando quede dibujado y aprobado, `En el diseño`.
4. Al publicarlo, `Ya en la app`. Se borra cuando el usuario lo haya visto.

Si alguien acaba de escribir y el lienzo cambió, se lee otra vez antes de guardar: nada suyo se pisa.

## Línea que lleva todo pedido a Claude Design

```
Las notas "Cambios" de cada página son mías: no las borres ni las muevas, y no apliques lo que dicen si no te lo pido. Si creas una página, ponle las suyas, iguales a las demás.
```

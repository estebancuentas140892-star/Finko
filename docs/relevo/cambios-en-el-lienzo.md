# "Cambios": la nota del usuario en cada página del lienzo

> Revisado: 2026-12-26. **Estado: por poner en el lienzo.** Espera a que Claude Design termine de guardar lo que está haciendo.
> Lo pidió el usuario el 2026-12-26. Lo pone la cuenta de Linay.

## Para qué sirve

- El usuario mira una página, escribe ahí mismo lo que quiere cambiar y avisa en el chat: "ya escribí en Fijos".
- La cuenta que recibe el aviso lo lee en el lienzo. Él no lo repite en el chat.

## Cómo es

- Un título, "Cambios", y debajo una nota rosada, a la izquierda de la primera fila.
- Hay una en cada página que ya existe: 1 a 7, 12 y Sistema Finko. La de Sistema es para lo que cambia en toda la app.
- Una página nueva nace con la suya: mismo sitio, mismo color y mismo tamaño.
- En `project/canvas.json` son las notas `cambios-<página>`, y su título, `cambios-<página>-t`.

## Qué se hace con lo que escribe

1. Leer la nota completa y decirle, antes de hacer nada, qué más cambia en la app y si hay una idea mejor.
2. Con su respuesta, escribir el pedido como dice [DISENO](../DISENO.md), sección 7.
3. Cuando el cambio esté dibujado y él lo apruebe, borrar esa línea de la nota. La nota se queda.

**Nadie más la toca.** No se borra, no se mueve y no se corrige lo que él escribió.

## Línea que lleva todo pedido a Claude Design

```
Las notas "Cambios" de cada página son mías: no las borres ni las muevas, y no apliques lo que dicen si no te lo pido. Si creas una página, ponle la suya, igual a las demás.
```

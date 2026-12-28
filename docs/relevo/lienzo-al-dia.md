# El lienzo, igual a la app

> Regla del usuario (2026-12-28): **la cuenta que implementa un diseño lo actualiza también en "Finko · Rediseño".** Así las cuatro ven lo mismo.
> Revisado: 2026-12-28.

## Para qué sirve este archivo

- Decir cómo se pone al día el lienzo después de publicar.
- Evitar que una cuenta borre lo que hizo otra.

## Qué manda en cada página

| Fila | Qué es | Quién la cambia |
|---|---|---|
| **Hoy** | Imágenes de la app publicada, en claro y oscuro | La cuenta que publica, sin esperar turno |
| **Con el cambio, Tamaños, Para tocar** | Dibujos de Claude Design | La cuenta que tiene el lienzo ([RELEVO](../RELEVO.md), sección 3) |
| **Cambios, "Escribe aquí"** | Lo que pide el usuario | Solo el usuario ([más](cambios-en-el-lienzo.md)) |

Si un dibujo no coincide con "Hoy", manda "Hoy".

## Pasos, después de unir a `main`

1. Traer `main` y sacar solo las ventanas que cambiaron (sin números, salen las ocho). La carpeta va fuera del repositorio:
   ```bash
   pnpm capturas ~/lienzo --lienzo 2,4
   ```
2. Mirar las imágenes de `~/lienzo/project/hoy/`.
3. Leer `list_files` y `project/canvas.json` del lienzo **en ese momento**, no una copia de antes.
4. En `canvas.json` cambiar solo `w` y `h` de esos tableros, con lo que dice `~/lienzo/medidas.json`. Si crece hacia abajo y pisa la fila siguiente, se corre "Hoy" hacia arriba, con sus notas.
5. Subir en una sola llamada (`publish_files`) `canvas.json` y, de cada ventana, su tablero y su imagen: `project/I1-hoy.dc.html` y `project/hoy/I1-hoy.jpg`. Nunca el lienzo completo.
6. Si cambió una regla de [DISENO](../DISENO.md), corregirla también en "Contexto" (`project/S0-contexto.dc.html`) y su fecha.
7. En "Cómo van" de esa página, pasar el cambio a `Ya en la app`.

**Si responde que alguien guardó antes:** no se fuerza. Se vuelve al paso 3 con lo nuevo. El lienzo no guarda versiones que se puedan recuperar.

**Si la sesión no puede editar el lienzo:** se anota en el bloque del relevo "Falta en el lienzo: ventana N" y se le dice al usuario. La siguiente cuenta que pueda lo hace.

## Una ventana nueva

Cuando una sección estrena su diseño, se agrega a `LIENZO` en `scripts/capturas.mjs`, con su número y su tablero. Las que esperan diseño (8 a 11 y 13 a 18) no tienen página todavía.

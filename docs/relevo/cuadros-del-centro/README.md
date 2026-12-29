# Los cuadros del centro, en "¿Dónde más tienes?"

> Tres opciones para la forma de los lugares que faltan (ADR 383 D5). Espera a que el usuario escoja. Al publicarse, se borra esta carpeta.
> Revisado: 2026-12-28.

Se ven [con un lugar](con-1-lugar.jpg) y [con dos](con-2-lugares.jpg). Con tres, los que faltan son renglones y no cambian. Todos miden igual y van en una fila.

| Opción | Cuatro que faltan | Tres que faltan |
|---|---|---|
| **1 (recomendada).** Los del centro, con las cuatro puntas suaves | centro: 22 px | centro: 28 px |
| 2. Todos iguales, con las cuatro puntas suaves | todos: 24 px | todos: 28 px |
| 3. Los del centro, con la forma del logo | 34 y 11 px, y su espejo | 44 y 14 px |

Va en `styles/aspecto.css`, en `--cuadro` de `.pu--lista .pu-lugares > .pu-lugar`.

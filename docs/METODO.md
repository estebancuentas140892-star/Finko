# Cómo trabajamos - Finko

> Este archivo responde **una sola pregunta: cómo se lleva un pedido desde el chat hasta la app.** Es igual para las dos cuentas.
> NO contiene: qué se está haciendo ahora ([RELEVO](RELEVO.md)), cómo se ve la app ([DISENO](DISENO.md)), las reglas del código ([CLAUDE.md](../CLAUDE.md)) ni los comandos ([README](../README.md)). Techo: 6 KB.
> Revisado: 2026-12-24.

---

## 1. Las tres páginas que comparten las dos cuentas

| Página | Qué responde | Cada cuánto cambia |
|---|---|---|
| **METODO** (esta) | Cómo trabajamos | casi nunca |
| [**DISENO**](DISENO.md) | Cómo se ve, habla y se comporta Finko | cuando se aprueba un diseño |
| [**RELEVO**](RELEVO.md) | Qué está haciendo cada cuenta y qué falta | todos los días |

[`CLAUDE.md`](../CLAUDE.md) se abre solo en cada sesión y lleva a las tres.

---

## 2. Al abrir una sesión

1. Leer [RELEVO](RELEVO.md) en `main` y los PR abiertos: qué hace la otra cuenta y qué quedó a medias.
2. Leer esta página. Si la tarea cambia lo que se ve, también [DISENO](DISENO.md).
3. Leer la ficha de la sección en [`contexto/`](contexto/README.md).
4. Contarle al usuario en pocas líneas en qué va todo, si lo pregunta. No pedirle que lo repita.

---

## 3. El camino de un cambio

| Paso | Qué se hace | Termina cuando | Detalle |
|---|---|---|---|
| 1. Entender | Qué quiere lograr la persona, qué otra función toca y si hay una idea mejor | el usuario decidió | skill `triaje-tarea` |
| 2. Avisar | Rama, PR en borrador y bloque en el relevo, **antes** de programar | la otra cuenta lo puede ver | [RELEVO](RELEVO.md), sección 1 |
| 3. Diseñar | Solo si cambia lo que se ve: se escribe el pedido, el usuario lo pega en Claude Design y lo revisa | el usuario aprobó el diseño | [DISENO](DISENO.md), secciones 7 y 8 |
| 4. Comparar | El diseño contra la app: qué contradice, qué dato falta, qué no se puede cumplir | las diferencias están escritas y decididas | el ADR, en "Lo que se apartó del lienzo" |
| 5. Programar | Una parte pequeña a la vez, cada una completa | se puede usar en la app | [ARCHITECTURE](ARCHITECTURE.md) |
| 6. Probar | Varias veces, en Principiante, Intermedio y Avanzado | las seis compuertas están en verde | [`contexto/niveles.md`](contexto/niveles.md) y [CONTRIBUTING](CONTRIBUTING.md) |
| 7. Mostrar | Decirle al usuario qué cambió, cómo verlo paso a paso y qué no se alcanzó | dio el visto bueno | [CLAUDE.md](../CLAUDE.md), sección 2 |
| 8. Publicar | Unir el PR a `main`: eso lo lleva a la app | Vercel terminó bien | [OPERACION](OPERACION.md) |
| 9. Cerrar | Documentos al día y bloque del relevo borrado | la otra cuenta puede seguir sin preguntar | skill `cerrar-tarea` |

Un arreglo pequeño no necesita el paso 3, y uno de solo documentación tampoco el 6. Ningún otro se salta.

---

## 4. Quién hace qué

- **El usuario decide:** qué se hace y en qué orden, si un diseño queda aprobado, cambiar algo ya decidido (un ADR), borrar y unir a `main`.
- **Claude hace sin preguntar:** ramas, commits, PR en borrador, pruebas, arreglos de lo que él mismo rompió y documentos.
- **Una duda que no frena:** se sigue con lo recomendado y se dice. Solo se espera respuesta si no se puede deshacer.

**Claude Design dibuja y Claude Code programa** (regla del usuario, 2026-12-24):

| Quién | De qué se encarga |
|---|---|
| **Claude Design** | Toda la parte gráfica: pantallas, textos, estilos, íconos, estados, movimientos y la forma de usarlo |
| **Claude Code** | Toda la lógica y el código: datos, cálculos, eventos, guardado y pruebas. También escribe los pedidos para Claude Design |
| **El usuario** | Pega el pedido, lo revisa y lo aprueba. Dibuja a Tino |

- **Claude Code no inventa pantallas.** Si falta un dibujo, escribe el pedido ([DISENO](DISENO.md), sección 7) y adelanta lo que no se ve.
- **Sin pedido:** un arreglo que deja la pantalla como fue aprobada (algo que no cabe, un color que no se lee, una palabra mal escrita).
- Una tarea que cambia la experiencia y la lógica pasa por los dos: primero el dibujo aprobado, después el código.

---

## 5. Cómo se le habla al usuario

La norma completa está en [CLAUDE.md](../CLAUDE.md), sección 2. Lo que más importa:

- Español sencillo, de tú, sin palabras técnicas. Primero el resultado y después el detalle.
- Listas, números y tablas cortas en vez de párrafos largos. También en los documentos.
- Una decisión a la vez, con opciones claras y una recomendada.
- Si algo falló, no se probó o quedó por fuera, se dice.

---

## 6. Dónde se escribe una regla nueva

Una regla vive en **un solo lugar**. Los demás la enlazan.

| La regla es sobre... | Va en |
|---|---|
| lo que nunca se puede romper | [CLAUDE.md](../CLAUDE.md) |
| cómo trabajamos | esta página |
| cómo se ve, habla o se comporta Finko | [DISENO](DISENO.md) |
| una sola sección | su ficha en [`contexto/`](contexto/README.md) |
| algo que el usuario decidió hoy y todavía no tiene lugar | [RELEVO](RELEVO.md), sección 4 |

El porqué de una decisión con alternativas descartadas va en un [ADR](DECISIONS/README.md).

---

## 7. Cómo se escribe un documento

Para que cualquier persona lo entienda de un vistazo (ORD.2):

1. Abrir con **"Para qué sirve este archivo"** en 2 a 4 viñetas.
2. Pasos en orden: lista numerada. Elementos sueltos: viñetas. Datos con columnas: tabla.
3. Párrafos de 3 líneas como máximo; lo que pase de ahí se parte en viñetas.
4. Con más de 5 secciones, una lista **"Contenido"** al principio.
5. La historia (qué cambió y cuándo) va al CHANGELOG, nunca al encabezado.

ADR, CHANGELOG y fichas de contexto conservan su plantilla.

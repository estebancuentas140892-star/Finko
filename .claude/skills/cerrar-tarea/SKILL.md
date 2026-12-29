---
name: cerrar-tarea
description: Ejecuta el cierre de una tarea de Finko: las compuertas de verificación antes de commitear, la secuencia de actualización de documentos, el chequeo de techos de tamaño y el reporte de supervisión para el usuario. Usar al terminar cualquier tarea, rebanada o fase, antes y después del commit.
---

# Cerrar una tarea en Finko

**Punto único de ejecución del cierre.** `CONTRIBUTING.md` es dueño de qué se exige; este archivo, de cómo se ejecuta.

**Si cambió lo que se ve, empieza cuando el usuario vio cómo quedó y dio su visto bueno** (`METODO.md` sección 3). Escoger una opción o corregirla no lo es. En verde, se publica.

Orden: compuertas, commit, capturas, documentos, techos, reporte. No se salta.

---

## 1. Compuertas antes de commitear

Las siete son obligatorias (un avance `wip`: `METODO.md` sección 8). Si alguna falla, se arregla la causa: nunca `--no-verify`.

| # | Compuerta | Cómo se ejecuta | Cuándo aplica |
|---|---|---|---|
| 1 | Tests unitarios verdes | `pnpm test` | siempre que se tocó `modules/` o `tests/` |
| 2 | Lint verde | `pnpm run lint` | siempre que se tocó `.js` |
| 3 | Cero guion largo (U+2014, U+2013) | comando de abajo | siempre, también en tareas de solo documentación |
| 4 | Bump del Service Worker | subir `CACHE_NAME` en `service-worker.js` y correr `node scripts/huellas.js`, ver `OPERACION.md` runbook 3 | siempre que cambió un archivo que el SW precachea (`.js`, `.css`, `index.html`, `docs/legal/*.md`) |
| 5 | E2E verdes si el cambio toca runtime | `pnpm run e2e:check`; si dice OBLIGATORIA, `pnpm run test:e2e` | lo decide el script, no quien cierra |
| 6 | Probado varias veces en los tres niveles | los pasos de `docs/contexto/niveles.md` | igual que la 5 |
| 7 | Nada suelto ni viejo | `pnpm run sin-uso`; al borrar, buscar antes el nombre en todo el repo. `pnpm run al-dia`: leer lo que señale y corregirlo, también su renglón en `docs/MAPA.md` | siempre |

Compuerta 3, en Git Bash. **Salida vacía significa que pasa:**

```bash
git ls-files -z '*.md' '*.js' '*.css' '*.html' | LC_ALL=C.UTF-8 xargs -0 grep -nP '[\x{2013}\x{2014}]'
```

El `LC_ALL` va **sobre el `xargs`** (antes del `git` no llega al `grep -P`, que falla sin UTF-8), y `git ls-files` evita `node_modules` y el `coverage/` generado.

**Compuerta 5.** Dispara con `index.html`, `modules/`, `styles/` o `service-worker.js`; no con `docs/`, `scripts/` ni `tests/unit/`. Tarda ~3,5 min: lanzarla en segundo plano al empezar el cierre. `pnpm run test:e2e` sella el runtime que aprobó y `.githooks/pre-commit` bloquea el commit sin ese sello. Diseño: `OPERACION.md` runbook 5.

Si la tarea fue **solo de documentación**, aplica solo la 3: decirlo en el reporte ("sin tocar `modules/`, no hay tests que correr").

---

## 2. Commit y push

Formato, tipos y reglas del mensaje: `CONTRIBUTING.md` sección "Commits". Acá solo lo que es del cierre:

- Terminar con el trailer `Co-Authored-By` que usa el repo.
- **Commit y push son autónomos:** no se pide permiso, pero solo con las compuertas en verde. Si algo quedó en rojo, se reporta y no se commitea.

---

## 3. Capturas de lo aprobado

Si cambió una pantalla aprobada: `pnpm capturas` (rehace `docs/capturas/`), mirarlas y subirlas en el mismo PR. Si una sección estrena su diseño, pasa a `APROBADAS` en `scripts/capturas.mjs` y cambia de lista en `docs/OBJETIVO.md` sección 5. Ya unido el PR, se actualiza "Hoy" en la página de esa ventana en "Finko · Rediseño": `docs/relevo/lienzo-al-dia.md`. La tarea no está cerrada hasta que el lienzo muestre lo mismo que la app.

---

## 4. Secuencia de documentos

Cuatro ediciones siempre, dos condicionales. La única larga es la ficha de contexto: se lee antes de volver a tocar esa funcionalidad.

1. **`docs/contexto/<sección>.md`** (edición sustantiva). Actualizar el bloque de la funcionalidad tocada: `Estado actual`, `Cambios pendientes`, `Riesgos` si aparecieron, y `Verificado contra` con el commit nuevo. En `Cambios realizados` va **una línea por hito** (`YYYY-MM-DD <ID>: qué`), nunca un párrafo: el detalle vive en el CHANGELOG. Si el bloque no existía, se escribió al empezar la tarea, no ahora.
2. **`docs/CHANGELOG.md`** (una entrada). Antes de escribir, comprobar la rotación: si el mes de la última entrada no es el mes actual, mover el mes cerrado a `docs/changelog/YYYY-MM.md` y dejar CHANGELOG.md con el mes nuevo más el índice. Formato: encabezado `### tipo(área): ID, título · fecha`, una línea de contexto con los ADR y la ficha, y viñetas. Cada viñeta trae el punto que **no** se deduce del diff.
3. **`docs/HANDOFF.md`** (una a tres líneas). Agregar la tarea al tope de "Últimas 5 tareas cerradas", **borrar la sexta** y actualizar el sello `Revisado:` y la tabla de métricas si alguna cifra cambió. Su cabecera dice qué no va ahí.
4. **`docs/BOARD.md`** (borrar). Eliminar la tarjeta cerrada, y su bloque de `docs/RELEVO.md`. Si la tarea era una rebanada, dejar la tarjeta padre con las rebanadas que faltan y **cero narrativa de lo que ya cerró**. Si la tarea destapó trabajo nuevo, entra por la skill `triaje-tarea`, no directo.

Condicionales:

5. **`docs/BUGS.md`**, solo si la tarea abrió o cerró un error verificado. Al cerrarlo, se borra su entrada y el CHANGELOG referencia el ID.
6. **`docs/DECISIONS/NNN-*.md`**, solo si hubo una decisión con alternativas rechazadas. Un ADR no se reescribe: si cambia una decisión previa, se escribe uno nuevo que la supersede.

Una regla nueva va donde dice `docs/METODO.md` sección 6; si es técnica, en `docs/ARCHITECTURE.md`.

**La prueba de que la secuencia está bien hecha:** el mismo hecho no aparece narrado dos veces. Si el CHANGELOG y la ficha dicen lo mismo, sobra uno.

---

## 5. Techos de tamaño y vigencia

Antes de cerrar, verificar que ningún archivo vivo superó su techo. Superarlo obliga a podar o a partir por eje real.

| Archivo | Techo (KB) |
|---|---|
| `CLAUDE.md` | 12 |
| `docs/HANDOFF.md` | 6 |
| `docs/OBJETIVO.md` | 9 |
| `docs/METODO.md` | 12 |
| `docs/APROBADO.md` | 14 |
| `docs/MAPA.md` | 26 |
| `docs/RELEVO.md`, `docs/DISENO.md` | 10 |
| `docs/BOARD.md` | 40 |
| `docs/BUGS.md` | 9 |
| `docs/CHANGELOG.md` (mes corriente) | 60 (fusible: forzar rotacion, no se sube aunque el mes lo supere) |
| `docs/ARCHITECTURE.md` | 36 |
| `docs/CONTRIBUTING.md` | 5 |
| `docs/DESIGN_SYSTEM.md` | 70 |
| `docs/SECURITY.md` | 8 |
| `docs/OPERACION.md` | 10 |
| ficha de `docs/contexto/` | 40 (objetivo 25) |
| ADR | 20 |
| `SKILL.md` | 9 |
| mes cerrado de `docs/changelog/` | 200 |

```bash
for f in CLAUDE.md docs/OBJETIVO.md docs/HANDOFF.md docs/RELEVO.md docs/METODO.md docs/APROBADO.md docs/MAPA.md docs/DISENO.md docs/BOARD.md docs/BUGS.md docs/CHANGELOG.md docs/ARCHITECTURE.md docs/CONTRIBUTING.md docs/DESIGN_SYSTEM.md docs/SECURITY.md; do printf '%6s KB  %s\n' "$(( ($(wc -c < "$f") + 1023) / 1024 ))" "$f"; done
```

**Vigencia:** todo documento que se toque actualiza su sello `Revisado: YYYY-MM-DD`. Los que pasen de 90 días sin cambios se verifican contra el código antes de citarlos como fuente de verdad:

```bash
git ls-files -- '*.md' ':(exclude)docs/DECISIONS/*' ':(exclude)docs/changelog/*' ':(exclude)docs/archive/*' ':(exclude)docs/legal/*' | while read -r f; do echo "$(git log -1 --format=%as -- "$f")  $f"; done | sort
```

---

## 6. Reporte de supervisión

El usuario no lee el diff: verifica en la app. **Los cuatro puntos del reporte y su orden los fija `CLAUDE.md` seccion 2.** Dos precisiones de ejecución: el paso a paso nombra ruta visual, sección, modal, botón y el dato exacto que debe verse distinto, y si hace falta servidor se dice el comando (`pnpm run serve`).

Reglas del reporte:

- **Alcance honesto.** Si algo del alcance original quedó fuera, decirlo con su razón, no omitirlo. Si se encontró un defecto preexistente, decirlo aunque no se haya arreglado.
- **Área declarada vs. diff real.** Si la tarjeta se marcó `code` y el diff termina siendo mayoritariamente `styles/**`, markup o assets, anotarlo en el reporte como posible mala clasificación. No es motivo para revertir ni bloquear el commit.
- **Si se corrigió el plan de la tarjeta**, explicarlo: el usuario aprobó ese plan y debe saber por qué cambió.
- **El reporte no se cierra con recomendaciones.** Nada de prompt para la siguiente tarea, modelo, programa ni nivel de esfuerzo: eso lo decide el usuario (`CLAUDE.md` seccion 2, Estándar de comunicación). El punto "Próximo paso" solo aparece si hay una decisión pendiente suya, y es una pregunta, no una recomendación de ejecución.

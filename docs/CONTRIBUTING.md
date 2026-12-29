# Guía de contribución

> Revisado: 2026-12-24.

**Este archivo cubre solo dos cosas**

1. El formato de los commits.
2. Lo que se exige antes de hacer un commit.

**Lo demás vive en otro lado**

- Reglas de código y patrones técnicos: [`ARCHITECTURE.md`](ARCHITECTURE.md) y la sección 4 de [`/CLAUDE.md`](../CLAUDE.md).
- Forma de trabajar: [`METODO.md`](METODO.md).
- Constantes legales del año: [`OPERACION.md`](OPERACION.md), runbook 2.
- Pasos para cerrar una tarea: la skill `cerrar-tarea`.

---

## Antes de empezar

1. [`/CLAUDE.md`](../CLAUDE.md): workflow, ADN y estándar de comunicación. Es el punto de entrada.
2. [`BOARD.md`](BOARD.md): la tarjeta en proceso, o la siguiente a elegir.
3. La ficha de la sección en [`contexto/`](contexto/README.md) antes de tocarla.
4. `pnpm test` en verde antes de tocar nada.
5. Si toca CSS o tokens: [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md).

---

## Commits

Formato: `tipo(área): descripción corta en español`.

| Tipo | Cuándo |
|---|---|
| `feat` | Nueva funcionalidad |
| `fix` | Corrección de bug |
| `refactor` | Refactor sin cambio de comportamiento |
| `test` | Agregar o arreglar tests |
| `docs` | Solo documentación |
| `style` | Formato, sin cambio lógico |
| `chore` | Mantenimiento (deps, config) |
| `perf` | Mejora de rendimiento |
| `a11y` | Accesibilidad |
| `wip` | Avance a medias, solo en la rama ([`METODO.md`](METODO.md), sección 8) |

```
feat(gastos): agregar detector de gastos hormiga
fix(storage): corregir migracion v1 a v2 con datos vacios
a11y(modales): implementar focus trap en todos los modales
```

**Reglas:**

- Imperativo presente: "agregar", "corregir". No "agregué" ni "agregando".
- Máximo 72 caracteres en la primera línea.
- **Cuerpo en ASCII sin acentos** (convención vigente del repo).
- Si toca varias áreas, usar la más importante o `app`.
- Varios commits chicos y legibles antes que uno grande. Los borrados van en su propio commit, para que el diff sea reversible.

---

## Qué se exige antes de commitear

Son siete compuertas. Aquí está **qué** se exige; el paso a paso está en la skill `cerrar-tarea`.

| # | Compuerta | Cuándo aplica |
|---|---|---|
| 1 | `pnpm test` en verde | se tocó `modules/` o `tests/` |
| 2 | `pnpm run lint` en verde | se tocó `.js` |
| 3 | Cero guion largo y guion medio (U+2014, U+2013) | siempre, también en tareas de solo documentación |
| 4 | Bump de `CACHE_NAME` | cambió un archivo que el SW precachea |
| 5 | E2E en verde | el cambio toca runtime. Lo responde `pnpm run e2e:check` |
| 6 | Probado en los tres niveles (cómo: [`contexto/niveles.md`](contexto/niveles.md)) | igual que la 5 |
| 7 | Nada suelto: lo que se quitó se fue completo, y el [`MAPA`](MAPA.md) dice lo nuevo. Lo revisa `pnpm test` | se tocó la app |

- Si cambió lo que se ve, la 5 y la 6 van después de que el usuario apruebe el diseño ([`METODO`](METODO.md), sección 3).
- Ninguna se salta con `--no-verify`.
- Si una falla, se arregla o se reporta sin commit.

### Compuerta 5, en detalle

- **Cuándo es obligatoria:** al tocar `index.html`, `modules/`, `styles/` o `service-worker.js`. No la activan `docs/`, `scripts/` ni `tests/unit/`.
- **Quién la vigila:** `.githooks/pre-commit` bloquea el commit si falta un sello E2E verde para ese código exacto.
- **Por qué es rápida:** el hook no corre Playwright, solo compara huellas. Se corre una vez por lote.
- **Cómo se gana el sello:** `pnpm run test:e2e` lo escribe al salir en verde.
- **En un clon nuevo:** `pnpm install` lo activa. Detalle: [`OPERACION.md`](OPERACION.md), runbook 5.

---

## Tests

- Cada `logic.js` nuevo tiene su `nombre.test.js` en `tests/unit/`.
- Los tests de lógica financiera no usan mocks de `localStorage`: usan `happy-dom` o datos puros.
- Cobertura objetivo: 90 % o más en `core/` y `dominio/*/logic.js`.

**Dos reglas que costaron una suite caída dos días** (BUG-019 y BUG-020)

1. **En E2E, un `[data-action="..."]` va acotado a su sección.**
   - Bien: `#sec-metas [data-action="nueva-meta"]`. Mal: el selector suelto.
   - Por qué: todas las secciones están siempre en el DOM (solo se ocultan) y una misma acción puede repetirse en varias. Un selector suelto agarra el botón de una sección oculta.
2. **Un test que mide una distancia en días fija el reloj** con `vi.setSystemTime` y usa el día explícito.
   - Por qué: `% 28` mantiene el día válido, pero cambia la distancia los días 29 a 31, que es justo lo que el test medía.
   - Ejemplo: `tests/unit/agenda.test.js`.

**Comandos:** [`README.md`](../README.md), que es la única lista.

---

## Qué NO hacer

- No agregar dependencias de runtime: `package.json` solo tiene devDeps, y antes de tocarlas se lee [`SECURITY.md`](SECURITY.md).
- No dejar tarjetas cerradas en `BOARD.md`: se borran al cerrar, la historia va al `CHANGELOG.md`.
- No cerrar una respuesta con la próxima tarea, el modelo ni el nivel de esfuerzo recomendados: lo prohíbe `/CLAUDE.md` seccion 2.
- No hacer cambios destructivos (eliminar archivos, `reset --hard`, force push) sin aprobación explícita.

**Más reglas:** nombres en [`ARCHITECTURE.md`](ARCHITECTURE.md), sección 11; JS, CSS y HTML en la sección 4 de [`/CLAUDE.md`](../CLAUDE.md).

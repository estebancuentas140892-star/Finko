# Guía de la documentación de Finko

> Revisado: 2026-12-24. Para personas que llegan al proyecto. Las reglas para asistentes de IA están en [`../CLAUDE.md`](../CLAUDE.md).

## Empieza aquí

1. [`../README.md`](../README.md): qué es Finko y los comandos para correrla.
2. [`OBJETIVO.md`](OBJETIVO.md): qué buscamos, para qué sirve cada sección, y qué se descartó. Lo aprobado en cada ventana: [`APROBADO.md`](APROBADO.md).
3. [`METODO.md`](METODO.md): cómo trabajamos, de un pedido en el chat a la app.
4. [`DISENO.md`](DISENO.md): cómo se ve, habla y se comporta Finko. Lo aprobado, en imágenes: [`capturas/`](capturas/README.md).
5. [`RELEVO.md`](RELEVO.md): qué está haciendo cada cuenta ahora.
6. [`HANDOFF.md`](HANDOFF.md): dónde está el proyecto hoy y las últimas tareas cerradas.
7. [`BOARD.md`](BOARD.md): qué falta por hacer.

## Dónde buscar cada cosa

| Quiero saber... | Dónde |
|---|---|
| Cómo está construida la app (capas, datos, eventos) | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| Qué tiene cada pantalla y en qué archivo está cada pieza | [`MAPA.md`](MAPA.md) |
| Dónde mirar ante un error | [`ARCHITECTURE.md`](ARCHITECTURE.md), sección 13 |
| Cómo funciona una sección por dentro, sus riesgos y pendientes | [`contexto/`](contexto/README.md), una ficha por sección |
| Qué está haciendo cada cuenta ahora y qué lleva cada ventana del lienzo | [`RELEVO.md`](RELEVO.md); los textos, en [`relevo/`](relevo/) |
| Por qué se decidió algo | [`DECISIONS/`](DECISIONS/README.md), índice de los ADR |
| Qué cambió y cuándo | [`CHANGELOG.md`](CHANGELOG.md) (mes corriente) y [`changelog/`](changelog/README.md) (meses anteriores) |
| Qué errores conocidos hay | [`BUGS.md`](BUGS.md) |
| Las tareas pendientes de una sección | [`BOARD.md`](BOARD.md) y su detalle en [`board/`](board/) |
| Cómo se pide un diseño y quién manda si el lienzo y la app no coinciden | [`DISENO.md`](DISENO.md), secciones 1 y 7 |
| Colores, tipografía y componentes | [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md); los valores, en `styles/tokens.css` |
| Cómo proponer un cambio y qué se exige antes de commitear | [`CONTRIBUTING.md`](CONTRIBUTING.md) |
| Publicar, dominio, constantes legales del año, Service Worker | [`OPERACION.md`](OPERACION.md) |
| Dependencias y cabeceras de seguridad | [`SECURITY.md`](SECURITY.md) |
| Textos legales que muestra la app | [`legal/`](legal/README.md); los de la cuenta en la nube, en [`legal/nube/`](legal/nube/README.md) |
| Documentos históricos que ya no rigen | [`archive/`](archive/) |

## Fuera de `docs/`

| Carpeta | Qué guarda |
|---|---|
| `modules/` | El código de la app: `core/` (estado y guardado), `infra/` (utilidades), `ui/` (navegación y componentes), `dominio/` (una carpeta por sección) |
| `styles/` | Hojas de estilo; `tokens.css` tiene todos los valores de diseño |
| `assets/` | Fuentes, íconos de la PWA, capturas, splash, Tino y la biblioteca de SVG ([`assets/svg/README.md`](../assets/svg/README.md)) |
| `tests/` | `unit/` y `integration/` (Vitest) y `e2e/` (Playwright) |
| `scripts/` | Herramientas de desarrollo: generar íconos y sprite, capturas, Lighthouse y rendimiento (`perf/`) |
| `supabase/` | SQL de la nube opcional y sus pruebas ([`supabase/README.md`](../supabase/README.md)) |
| `.claude/skills/` | Procedimientos que siguen los asistentes de IA (triaje, cierre de tarea, auditorías) |
| `.githooks/` | El pre-commit que exige E2E verdes cuando el cambio toca la app |

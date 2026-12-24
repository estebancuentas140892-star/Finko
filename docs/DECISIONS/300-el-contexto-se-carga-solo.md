# ADR 300 - El contexto se carga solo, y el avance a medias también se guarda

**Estado:** Aceptada y aplicada (2026-12-24).
**Fecha:** 2026-12-24
**Autores:** Esteban (pidió no repetir lo mismo en cada cuenta y sesión, y dejó a Claude decidir cómo). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **Precisa** la compuerta 5 ([CONTRIBUTING](../CONTRIBUTING.md)): un avance a medias la aplaza, no la salta. Ordena lo que ya pedían [METODO](../METODO.md), [DISENO](../DISENO.md) y [RELEVO](../RELEVO.md).

---

## Contexto

1. El usuario explicó qué busca en decenas de mensajes, repartidos en dos cuentas que no se ven. Cada sesión nueva empezaba sin eso y proponía su propio diseño.
2. Las reglas ya estaban escritas, pero una sesión tenía que acordarse de abrirlas. Lo que quería lograr, para qué sirve cada sección y qué había descartado no estaba en ningún lado.
3. La compuerta de las pruebas del navegador (~3,5 min o más) no dejaba subir algo a medias. Si una cuenta se quedaba sin uso, ese trabajo se perdía o quedaba fuera de GitHub.

## Decisión

### D1. Una síntesis, no los mensajes

[OBJETIVO](../OBJETIVO.md) guarda qué se busca, para qué sirve cada sección, qué se descartó y qué está aprobado. Lo que el usuario no ha confirmado va en cursiva. Sus mensajes no se copian.

### D2. Los cuatro documentos se cargan con `CLAUDE.md`

`CLAUDE.md` importa OBJETIVO, METODO, RELEVO y DISENO con `@docs/...`. Entran en cada sesión sin que nadie los pida, también en un hilo de un proyecto. Son unos 35 KB: por eso cada uno tiene techo.

### D3. Lo aprobado también se ve

[`docs/capturas/`](../capturas/README.md) tiene las pantallas aprobadas, con datos inventados. Las escribe `pnpm capturas` desde la app y se rehacen cuando cambia una de ellas. Las secciones sin diseño no están, para que nadie las copie. Un estilo aprobado que todavía no llega a la app se anota en OBJETIVO, sección 5.

### D4. El avance se guarda en la rama

`FK_AVANCE=1` deja subir un commit `wip` sin las pruebas del navegador. A cambio:

- Nunca entra en `main`, y los guiones largos se revisan igual.
- El commit normal que siga pide las pruebas aunque solo traiga documentos: `necesita-e2e.js` mira si la rama trae un `wip` sin cerrar.

## Alternativas rechazadas

- **Guardar los mensajes originales.** Largos, con ideas que él mismo cambió después: la sesión tendría que adivinar cuál vale. El usuario lo descartó.
- **Un hook que lea los documentos al abrir la sesión.** Depende de cada máquina y de un permiso. El import es del propio repositorio.
- **Un solo documento con todo.** Mezcla lo que cambia cada día con lo que casi no cambia.
- **Subir avances con `--no-verify`.** Salta todas las compuertas y nadie se entera de que falta probar.

## Consecuencias

- Una decisión nueva del usuario se escribe el mismo día en OBJETIVO o en DISENO: es lo que leerá la otra cuenta.
- El chat principal del proyecto no abre el repositorio: su texto está en [RELEVO](../RELEVO.md), sección 5, y lo pega el usuario.

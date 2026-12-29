# CLAUDE.md - Finko

> Punto de entrada para Claude Code y cualquier asistente de IA al abrir esta carpeta.
> Acá vive la **norma**. Los procedimientos viven en `.claude/skills/`; la referencia, en `docs/`.
> Revisado: 2026-12-29.

---

## 0. Qué es Finko

PWA offline-first de gestión financiera personal para Colombia. Sin servidor, sin cuenta, sin sync: todo vive en `localStorage` (clave `fk_v1`), salvo los documentos que guarda el lector de recibos, en IndexedDB `fk_adjuntos` ([ADR 228](docs/DECISIONS/228-lector-de-documentos-en-el-telefono.md) D10). La cuenta opcional con nube en Supabase llega con la iniciativa NUBE ([ADR 096](docs/DECISIONS/096-finko-en-la-nube-con-supabase.md)). Vanilla JS con ES6 modules, **sin framework, sin build step, sin TypeScript**. Pensada para personas con poco conocimiento financiero, con normativa colombiana (SMMLV, UVT, GMF).

Versión `v1.0.0`, estable y en producción. La fase actual es post-v1.0: mantenimiento y rediseño por sección.

---

## 1. Mapa de documentos

**Estos cinco se cargan solos.** Traen qué se busca, qué está aprobado, cómo se trabaja y en qué va cada cuenta. Si su texto no aparece en la sesión, se leen **antes de responder**. El usuario no tiene que repetir nada de lo que dicen:

@docs/OBJETIVO.md
@docs/APROBADO.md
@docs/METODO.md
@docs/RELEVO.md
@docs/DISENO.md

El resto se lee según la tarea. La columna de la derecha evita el error más caro: buscar algo donde no está.

| Documento | Cuándo leerlo | Qué NO buscar ahí |
|---|---|---|
| [`docs/HANDOFF.md`](docs/HANDOFF.md) | al arrancar: métricas y lo último | historia, comandos, runbooks |
| [`docs/capturas/`](docs/capturas/README.md) | **antes de tocar una pantalla o pedirle algo a Claude Design:** cómo se ve hoy la app | la forma de las secciones `sin dibujo` (APROBADO) |
| [`docs/MAPA.md`](docs/MAPA.md) | **antes de tocar una sección:** qué tiene, dónde está cada pieza y qué más cambia | riesgos |
| [`docs/BOARD.md`](docs/BOARD.md) | al elegir en qué trabajar | tareas cerradas: se borran al cerrar |
| [`docs/contexto/`](docs/contexto/README.md) | **antes de tocar una sección**: qué piezas la componen, riesgos, pendientes | prioridades, cronología |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | capas, flujo de datos, EventBus, convenciones técnicas. **Sección 13:** índice de estilos y síntoma → dónde mirar | qué tiene cada pantalla: está en el MAPA |
| [`docs/BUGS.md`](docs/BUGS.md) | errores abiertos, verificados contra el código | sospechas sin verificar: esas son tarjetas |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | qué cambió y cuándo (mes corriente; meses cerrados en `docs/changelog/`) | por qué se decidió algo |
| [`docs/DECISIONS/`](docs/DECISIONS/) | **por qué** se decidió algo, con alternativas rechazadas | estado de avance |
| [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | el catálogo: tokens, componentes, reglas con número | los valores exactos: están en `styles/tokens.css` |
| [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) | cómo se propone un cambio y qué se exige antes de commitear | arquitectura, runbooks |
| [`docs/OPERACION.md`](docs/OPERACION.md) | deploy, dominio, constantes anuales, bump del SW, harness de perf | decisiones, estado |
| [`docs/SECURITY.md`](docs/SECURITY.md) | **obligatorio antes de tocar dependencias** | otras operaciones |
| [`README.md`](README.md) | cara pública y **la única lista de comandos** | reglas del proyecto |

---

## 2. Workflow obligatorio

Reglas del usuario. Aplican siempre, sin pedirlas.

**Cuatro cuentas, un solo hilo.** Esteban, Astrid, Carlos Mario y Linay: ninguna ve los chats de las demás. Antes de empezar: `pnpm run relevo`; si otra cuenta ya tiene ese frente, no se repite, y si lo dejó a medias, se sigue. Al empezar, PR en borrador antes de programar. Mientras se trabaja, cada parte se sube con su "Sigue:" (`METODO.md`, sección 8). **Lo que decide cualquiera de los cuatro es regla para todos, y se sube en ese momento** (sección 6).

**Una sección a la vez, hasta que el usuario quede satisfecho,** probada hasta lo más mínimo. **Al quitar algo, se va también su código** (`METODO.md`, sección 3).

**Todo se entrega completo y un paso a la vez,** revisado contra [`OBJETIVO.md`](docs/OBJETIVO.md). Solo se pregunta lo que solo el usuario puede decidir ([`METODO.md`](docs/METODO.md), sección 5).

**Una tarea a la vez,** verificada en la app y commiteada antes de la siguiente.

**Toda idea nueva pasa por triaje antes de implementarse:** ¿ya existe?, ¿modifica algo aprobado?, ¿se integra a una iniciativa?, ¿depende de algo?, ¿se difiere? Tres reglas siempre activas: **continuidad** (no cambiar de frente a mitad de tarea), **fuente única** (una funcionalidad, una sola entrada canónica en el tablero) y **nunca revertir un ADR en silencio** (se dice y se decide con el usuario). El procedimiento completo: skill `triaje-tarea`.

**Al cerrar, reportar para supervisar en la app**, en este orden: (1) qué archivos cambiaron, (2) qué cambió en cada uno, (3) cómo verificarlo en la app paso a paso, (4) qué tests lo cubren. Alcance honesto: lo que quedó fuera se dice.

**Ningún pedido se aplica tal cual.** Antes de programar: decir qué otra función de la app toca y, si hay una idea mejor, proponerla con su porqué. Decide el usuario.

**Escoger o corregir no es aprobar: se monta en el lienzo y el usuario aprueba por número de cuadro.** Con eso, se prueba todo y se publica (`METODO.md`, sección 3). Se prueba varias veces en los tres niveles, como lo usaría cada persona. Cómo: [`contexto/niveles.md`](docs/contexto/niveles.md).

**El cierre de documentos y las compuertas de verificación:** skill `cerrar-tarea`. No se improvisa la secuencia.

**Confirmar antes de cambios destructivos.** Eliminar archivos, force push, reescribir historial o borrar tests existentes: siempre confirmar antes.

**Design, Code o ambos:** `METODO.md`, sección 4. **Lienzo o app:** `DISENO.md`, sección 1.

### Estándar de comunicación

Vigente desde 2026-07-25. Aplica a **toda respuesta en chat**, con cualquier interlocutor.

**Estilo Carver Nicola: decisiones antes que explicaciones.** Escribir para acelerar la siguiente decisión, no para demostrar conocimiento.

- No narrar el razonamiento. No repetir contexto ya conocido. No resumir lo que el usuario acaba de pegar.
- Si una frase no cambia una decisión, se elimina.
- Párrafo que pueda ser viñeta, se convierte. Viñeta que pueda ser una línea, se convierte.
- **8 a 12 líneas por sección** como techo. Sin introducciones ni conclusiones de relleno.
- Dos soluciones válidas: recomendar **una** y justificar en una frase.
- Código citado solo si sostiene la afirmación. Tablas solo si mejoran la comprensión.
- Objetivo de longitud: **~60 % más corto** que el estándar anterior, sin perder información útil.
- Al detectar que la respuesta se está alargando: detenerse y condensar antes de responder.

**Prohibido cerrar la respuesta con:** prompt para la siguiente tarea, modelo recomendado, programa recomendado (Claude Code o Claude Design) o nivel de esfuerzo. Esas decisiones son del usuario. El bloque `Próximo paso` queda derogado como formato de cierre.

**Excepción:** documentación permanente (ADR, especificación, documentación técnica, entregable que queda en el repo). Ahí manda la plantilla del documento. El **reporte de cierre de tarea** (arriba en esta misma sección) conserva su estructura.

### Criterio ante dos soluciones válidas

Gana la que **sigue una convención ya escrita en el archivo que se está tocando**, aunque sea menos sofisticada. Concepto nuevo (estructura, patrón o cálculo) solo si resuelve algo que la convención existente no cubre. Menos líneas y menos vocabulario nuevo es mejor diseño, no atajo.

---

## 3. Antes de explorar el proyecto

Consultar el [`MAPA`](docs/MAPA.md), la ficha de la sección en [`docs/contexto/`](docs/contexto/README.md) y, ante un error, la **sección 13** de [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Solo recorrer el código si el bloque no existe o quedó desactualizado (campo `Verificado contra` + `git log` sobre los archivos que lista).

Si no existe, el primer paso de la tarea es el análisis profundo y **escribir el bloque antes de codificar**.

---

## 4. Reglas innegociables (ADN)

1. **Vanilla JS sin build step** - no agregar bundlers, TS, frameworks. Única excepción: al publicar, `scripts/publicar.js` junta los archivos ([ADR 294](docs/DECISIONS/294-los-archivos-se-juntan-al-publicar.md)) y reparte los `:is()` ([373](docs/DECISIONS/373-la-app-responde-al-toque.md)).
2. **Offline-first** - el SW garantiza operación sin red.
3. **Sin servidor propio; nube opcional** - cada dispositivo guarda todo en `localStorage` (clave `fk_v1`) y es la copia que manda. Con cuenta, Supabase sincroniza una copia ([ADR 096](docs/DECISIONS/096-finko-en-la-nube-con-supabase.md), rige desde NUBE.1).
4. **Singleton `S` mutable** - no reactivity, no proxies.
5. **`save()` debounced 200ms** - nunca escribir a `localStorage` directo.
6. **Migraciones idempotentes** - cada bump de schema sube datos sin romper.
7. **Cero `onclick=""`** - todo vía `data-action` delegado en `actions.js`.
8. **Cero `window.X`** - todo `export` + `import`.
9. **`logic.js` sin DOM** - funciones puras, testeables en happy-dom/Node.
10. **Ningún dominio importa a otro** - comunicación por EventBus.
11. **Lenguaje humano, neutral y profesional** - claro y sin jerga, pero serio y accesible para cualquier edad. Voz "tú" (tuteo, no voseo ni usted), "dinero" (no "plata"). Ej: "Tu dinero disponible hoy" antes que "Saldo disponible". Ver [ADR 003](docs/DECISIONS/003-tono-neutral-profesional.md).
12. **Datos externos según cada cuánto cambian** - primero se busca una API. **Anuales** (SMMLV, UVT, auxilio de transporte): si no hay API, a mano en `constants.js` con fecha de revisión. **Más frecuentes** (inflación, usura, dólar): si no hay API, no se implementan; nunca una tabla ni una cifra fija de respaldo (ver [ADR 225](docs/DECISIONS/225-inflacion-y-usura-al-dia.md) D5, que supera el 004).

Tocar cualquiera de estas reglas requiere un ADR en `docs/DECISIONS/` y discusión explícita.

---

## 5. Convenciones

- **Imports:** siempre con `.js`, rutas relativas (`../core/state.js`).
- **Commits:** `tipo(área): descripción`. Tipos: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `style`, `perf`, `a11y`. Cuerpo en ASCII sin acentos.
- **Commit y push autónomos:** no se pide permiso, pero solo con las compuertas en verde. Un avance a medias va como `wip` (`METODO.md`, sección 8).
- **Naming:** dominios en español (`ingresos`, `compromisos`); infra y ui en inglés (`state`, `actions`).
- **Tests verdes obligatorios** antes de cada commit; en un `wip`, los de lo que se tocó.
- **CSS:** solo `var(--fk-*)`, nunca hardcodear colores ni tamaños.

---

## 6. Estilo de escritura

Aplica a **todo texto** del proyecto: respuestas en chat, commits, comentarios de código, documentación, microcopy de UI, mensajes de error, tests y scripts.

**Prohibidos el guion largo (U+2014) y el guion medio (U+2013).** Se nombran por codepoint a propósito: escribirlos acá para prohibirlos haría que este archivo los contenga y la regla no podría verificarse.

| Para | Usar | Ejemplo |
|---|---|---|
| Pausa o aclaración | `:` | "Resumen: 2981 tests verdes." |
| Apertura de explicación | `.` | "App estable. Modo mantenimiento." |
| Inciso corto | `(...)` | "El SMMLV (vigente 2026) es $1.750.905." |
| Conector de continuación | `-` | "Fase 2 - purga del tablero." |
| Rango numérico | `-` o "a" | "30-90 min" / "30 a 90 min" |
| Separador visual | `,` | "Calidad primero, ahorro segundo." |

**Excepción única:** los guiones largos que vengan en datos del usuario por copy/paste externo (ej. un CSV importado) se preservan tal cual. La regla aplica a lo que escribimos nosotros.

**Estado:** limpieza terminada, cero U+2014 y U+2013 en archivos trackeados. La verificación es la compuerta 3 de la skill `cerrar-tarea`.

**Formato de los documentos** (desde ORD.2): [METODO](docs/METODO.md), sección 7.

---

## 7. Comandos

Lista completa y de uso diario: [`README.md`](README.md) y `package.json`. **No abrir `index.html` directo:** los ES6 modules necesitan servidor HTTP.

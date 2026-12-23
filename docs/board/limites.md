# Tablero - Límites de gasto

> Revisado: 2026-12-23.

> Satélite de [`BOARD.md`](../BOARD.md) (dominio `presupuesto`). Reglas de uso, plantilla de tarjeta y skill `triaje-tarea`: ver el índice.
> **Estado: LIM.1 completa (LIM.1a, LIM.1b y LIM.1c cerradas).** Queda LIM.4. Sus cuatro ADR quedaron Aceptados ([019](../DECISIONS/019-limites-por-rol.md), [014](../DECISIONS/014-taxonomia-categorias-transversal.md), [044](../DECISIONS/044-motor-unico-de-sugerencia-por-categoria.md), [045](../DECISIONS/045-base-de-calculo-del-disponible-para-limites.md)). Historia en [`contexto/limites.md`](../contexto/limites.md) y el CHANGELOG.
> **La ficha 12 de MOV.1 (2026-08-21, [ADR 085](../DECISIONS/085-limites-la-lente-contiene-limites.md)) reduce la lente a los topes** y acota el ADR 077 D1 y D4. No abre tarjeta: lo que deja pendiente va a la ficha 18.

---

### LIM.4 - Borrar lo que Límites y otras secciones ya no usan
- Prioridad  : baja
- Estado     : pendiente (borrar archivos pide confirmación)
- Área       : code
- Objetivo   : quitar del código lo que el [ADR 290](../DECISIONS/290-limites-dice-cuanto-queda.md) dejó sin uso en el teléfono: estilos `.hero-limites*`, `.limite-fila*`, `.limites-vacio*`, `.limites-empieza*`, `.limites-otras*`, `.limites-sugerencia*`; la acción `limites-sugerencia-descartar`; `categoriaParaSugerirLimite()`, `limiteDeLaAlerta()` y la rama de Límites en la hoja Resumen (`ui/bloque-gastos.js`)
- Secciones  : Límites
- Archivos   : `styles/`, `modules/dominio/presupuesto/`, `modules/ui/bloque-gastos.js`
- Depende de : nada
- Modelo     : ver la skill `elegir-modelo`

_(Nota vigente: si más adelante se resuelven MC.10/MC.11 (piso de ahorro + detección de déficit en Mis cuentas), el asignado por grupo de Límites mejora automáticamente sin tocar este código.)_

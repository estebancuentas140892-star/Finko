# Tablero - Por pagar (dominio `compromisos`)

> Revisado: 2026-12-22.

> Satélite de [`BOARD.md`](../BOARD.md) (dominio `compromisos`, mismo nombre que su ficha [`contexto/deudas.md`](../contexto/deudas.md)). Reglas de uso, plantilla de tarjeta y skill `triaje-tarea`: ver el índice.
> **Estado: DEU.4.** PAG.1 (¿a dónde se paga?, [ADR 175](../DECISIONS/175-a-donde-se-paga.md)) se cerró el 2026-11-18. La iniciativa AVC.1 (un avance no es un gasto, [ADR 169](../DECISIONS/169-un-avance-no-es-un-gasto.md)) quedó completa el 2026-11-18: una idea nueva sobre avances abre tarjeta acá citando ese ADR. "Deudas v2" está completa ([ADR 036](../DECISIONS/036-deudas-v2-visual.md)). Que un pago de deuda descuente de la cuenta existe desde el [ADR 002](../DECISIONS/002-abono-deudas.md): si aparece un caso donde no ocurra, es un bug para [`BUGS.md`](../BUGS.md), no una tarjeta.

---

### DEU.4 - Contar una deuda o un abono desde Registrar
- Prioridad  : alta
- Estado     : pendiente (dibujado; segunda etapa del [ADR 283](../DECISIONS/283-deudas-dice-por-cual-empezar.md))
- Área       : ambos
- Objetivo   : decir, escribir, fotografiar o pegar una deuda nueva o un abono y que Finko lo deje en su deuda, sin duplicarla
- Secciones  : Registrar, Deudas
- Archivos   : `modules/ui/anotar*.js`, `modules/dominio/documentos/pago-dicho.js`, `modules/dominio/compromisos/acciones-deuda.js`
- Depende de : nada
- Modelo     : alta, esfuerzo alto

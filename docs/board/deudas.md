# Tablero - Por pagar (dominio `compromisos`)

> Revisado: 2026-12-23.

> Satélite de [`BOARD.md`](../BOARD.md) (dominio `compromisos`, mismo nombre que su ficha [`contexto/deudas.md`](../contexto/deudas.md)). Reglas de uso, plantilla de tarjeta y skill `triaje-tarea`: ver el índice.
> PAG.1 (¿a dónde se paga?, [ADR 175](../DECISIONS/175-a-donde-se-paga.md)) se cerró el 2026-11-18. La iniciativa AVC.1 (un avance no es un gasto, [ADR 169](../DECISIONS/169-un-avance-no-es-un-gasto.md)) quedó completa el 2026-11-18: una idea nueva sobre avances abre tarjeta acá citando ese ADR. "Deudas v2" está completa ([ADR 036](../DECISIONS/036-deudas-v2-visual.md)). Que un pago de deuda descuente de la cuenta existe desde el [ADR 002](../DECISIONS/002-abono-deudas.md): si aparece un caso donde no ocurra, es un bug para [`BUGS.md`](../BUGS.md), no una tarjeta.

---

### MANO.2 - Lo que falta en el + para quitar los últimos "Agregar"
- Prioridad  : media
- Estado     : pendiente
- Área       : ambos
- Objetivo   : que el + pida el cupo de una tarjeta, los datos para pagar una deuda, el tope de una parte de una categoría (hoy "Solo una parte" abre el formulario anterior), un ingreso que se repite sin haber llegado y los meses del fondo; al cubrir cada uno, sale su botón ([ADR 289](../DECISIONS/289-la-seccion-no-repite-el-mas.md) D3)
- Secciones  : Deudas, Límites, Mis cuentas, Fondo
- Archivos   : `modules/ui/mano*.js`
- Depende de : el dibujo de esos datos
- Modelo     : ver la skill `elegir-modelo`

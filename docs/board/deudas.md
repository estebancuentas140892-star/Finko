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

### MANO.3 - El + abre lo de la sección
- Prioridad  : alta
- Estado     : en proceso desde el 2026-12-23
- Área       : code (el dibujo está aprobado en el lienzo "Finko · Rediseño")
- Objetivo   : que el + de Día a día, Fijos, Deudas y Límites pregunte lo de esa sección, con su color, y ofrezca pagar lo que ya existe o crear lo nuevo; también dentro del detalle de una deuda o de un pago fijo
- Riesgo     : cambia el [ADR 288](../DECISIONS/288-un-solo-formulario-desde-el-mas.md) D1 (el + abría lo mismo en todas partes): lo dice el ADR 293
- Secciones  : Gastos, Deudas, Límites
- Archivos   : `modules/ui/anotar*.js`, `modules/ui/mano*.js`, `modules/ui/quedo-en.js`, `styles/anotar.css`, `styles/mano.css`
- Depende de : nada
- Aceptación : tests de los formularios y del + por sección; capturas en claro y oscuro, de 320 a 430 y con la letra al 130 %

### MANO.4 - "Apunte rápido" en Inicio
- Prioridad  : alta
- Estado     : pendiente
- Área       : code (el dibujo está aprobado en el lienzo "Finko · Rediseño")
- Objetivo   : que el + de Inicio apunte en segundos un gasto, un ingreso, una transferencia o un préstamo, con teclado propio y sin salir de una sola hoja
- Riesgo     : es la entrada más usada de la app
- Secciones  : Inicio
- Archivos   : `modules/ui/anotar*.js`, `modules/ui/mano*.js`
- Depende de : MANO.3
- Aceptación : las cuatro opciones guardan donde deben, con prueba de cada una

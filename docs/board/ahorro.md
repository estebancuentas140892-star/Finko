# Tablero - Ahorro

> Revisado: 2026-12-28.

> Satélite de [`BOARD.md`](../BOARD.md) (dominio `ahorro`: fondo de emergencia y la cabecera del bloque). Reglas de uso, plantilla de tarjeta y skill `triaje-tarea`: ver el índice.

---

### Ahorro (dominio `ahorro`)

> **Iniciativa AHO.1 - Ahorro del lienzo** ([ADR 212](../DECISIONS/212-ahorro-del-lienzo.md), aceptada 2026-12-03, pedido directo con el lienzo "Finko · Ahorro"). AHO.1a cerrada (D1 y D2: la cabecera, el riel de cinco y Todo); AHO.1b cerrada (D3 y D4: Metas y Metas vacía); AHO.1c cerrada (D5 y D6: la libreta y la lograda); AHO.1d cerrada (D7: nueva meta en papel); AHO.1e cerrada (D8: aportar a una meta); AHO.1f cerrada (D9: aportar al fondo); AHO.1g cerrada (D10 y D11: Fondo, Reservas, Inversión y nada cortado). **AHO.1 cerrada: el lienzo queda aplicado entero.** **AHO.2 cerrada el 2026-12-04** ([ADR 213](../DECISIONS/213-ahorro-sin-todo-como-gastos.md), pedido directo): sin Todo y con la cabecera de Gastos. **AHO.3 cerrada el 2026-12-04** ([ADR 214](../DECISIONS/214-compromiso-del-fondo-en-inicio.md)): el compromiso del fondo avisa en Inicio. Historia en [`contexto/ahorro.md`](../contexto/ahorro.md) y el CHANGELOG.

> **Iniciativa AHO.4 - Formularios de Ahorro con la tarjeta viva** ([ADR 216](../DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md), aceptada 2026-12-05, pedido directo con el lienzo "Finko · Formularios de Ahorro"). Bajo 1024px el papel deja Ahorro: la vista previa es una tarjeta viva con la figura que se llena. AHO.4a a AHO.4h cerradas: AHO.4 aplicada entera (la tarjeta viva, aportar a una meta, nueva meta y editar, la ficha y cambiar solo la fecha, activar y ajustar el fondo, aportar al fondo y tu compromiso, reserva nueva con íconos de Finko, aportar y usar una reserva, registrar una inversión). Falta el Redmi al 115 %.

#### AHO.5 - Un lugar para lo que se ahorra sin meta
- Prioridad  : media
- Estado     : requiere ADR; se llama "Guardado" (2026-12-28); Intermedio ve CDT y fondos
- Área       : ambos
- Objetivo   : la parte Inversión pasa a guardar también natillera, alcancía y dinero en casa, según el nivel
- Riesgo     : contar dos veces el mismo dinero (alcancía como cuenta y como ahorro)
- Secciones  : Ahorro, Mis cuentas, Primera impresión, Registrar, Inicio, Calendario, Movimientos, Análisis
- Archivos   : `modules/dominio/inversiones/`, `modules/dominio/metas/`, `modules/infra/nivel.js`, `modules/ui/bloque-ahorro.js`, `modules/ui/lugares.js`
- Depende de : el turno de la ventana 11
- Aceptación : una natillera y una alcancía se crean, se aportan y se cobran en los tres niveles, y las sumas cuadran
- Detalle    : [propuesta](../relevo/ahorro-sin-meta.md)

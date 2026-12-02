# Tablero - Mis cuentas (dominio `tesoreria`)

> Revisado: 2026-12-02.

> Satélite de [`BOARD.md`](../BOARD.md) (dominio `tesoreria`, mismo nombre que su ficha [`contexto/mis-cuentas.md`](../contexto/mis-cuentas.md)). Reglas de uso, plantilla de tarjeta y skill `triaje-tarea`: ver el índice.
> **Estado: una iniciativa viva, MCD.1 (Mis cuentas y Me deben en papel, [ADR 210](../DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md)), abajo.** MC.20 (transferir y retirar, [ADR 171](../DECISIONS/171-transferir-y-retirar-a-donde-fue-el-dinero.md)) quedó completa el 2026-11-19: MC.20a (Retirar efectivo), MC.20b ("Transferir o retirar") y MC.20c (la tarjeta lleva a Sacar un avance). MC.19 (tus llaves a un toque, [ADR 170](../DECISIONS/170-tus-llaves-a-un-toque.md)) quedó completa el 2026-11-18. "Mis Cuentas v2" está completa: MC.13, MC.16, MC.17 (incluye MC.17f) y MC.18 en producción.


---

> **Iniciativa MCD.1 - Mis cuentas y Me deben en papel** ([ADR 210](../DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md), aceptada 2026-12-02, pedido directo con el lienzo "Finko · Mis cuentas y Me deben"). Fuente única del rediseño de las dos secciones en el teléfono: la vista, la ficha en papel, el alta por tipo y, en Me deben, el vale con talón. Me deben (dominio `personales`) vive aquí también para no partir el lienzo. Escritorio no cambia.

#### MCD.1 - Las rebanadas
- Prioridad  : alta
- Estado     : pendiente
- Área       : ambos (vista y formularios; la lógica de dominio no cambia)
- Objetivo   : aplicar el ADR 210 una pantalla por rebanada, cada una probada antes de la siguiente
- Rebanadas  : **MCD.1a** la vista de Mis cuentas y su vacío (D1, D2, D13); **MCD.1b** la ficha de la cuenta en papel y eliminar con efectos (D6); **MCD.1c** agregar por tipo, efectivo y cuentas en papel, la guardada (D3 a D5); **MCD.1d** la cuota de manejo y los datos para recibir en el papel (D3); **MCD.1e** la tarjeta: su ficha y agregarla (D7, dominio `compromisos`); **MCD.1f** la vista de Me deben y su vacío (D8, D9); **MCD.1g** el vale: ficha, pagado y borrar (D10); **MCD.1h** registrar un préstamo en el vale (D11); **MCD.1i** "Me pagó" en el talón (D12)
- Secciones  : Mis cuentas, Me deben (y la ficha de la tarjeta en Deudas)
- Archivos   : `modules/dominio/tesoreria/views/*.js`, `acciones/cuentas.js`, `modules/dominio/personales/telefono.js`, `view.js`, `index.js`, `modules/ui/papel.js`, `styles/components/*.css`
- Depende de : nada (cada rebanada, de la anterior de su sección)
- Aceptación : capturas a 393 x 873 y a 320 con texto al 130 % (`pnpm capturas`), E2E de cada pantalla
- Modelo     : Opus, esfuerzo alto

---

> **Iniciativa MC.20 - Transferir y retirar: a dónde fue el dinero** ([ADR 171](../DECISIONS/171-transferir-y-retirar-a-donde-fue-el-dinero.md), aceptada 2026-11-18). Fuente única de cómo se registra el dinero que sale por transferencia o por cajero: sin canal (Bre-B, Transfiya, PSE), con el costo del retiro junto al 4x1000 y un selector que lleva "le transferí a alguien" al registro correcto. Amplía MC.17.


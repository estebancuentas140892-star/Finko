# ADR 349: El aviso de un pago en piezas que encajan, y logos con cuerpo en claro

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta el aviso del [ADR 301](301-el-estilo-nuevo.md) (D7) y los logos del [ADR 311](311-los-logos-parejos-y-con-brillo.md).
- **Alcance:** el aviso que sale después de guardar o pagar, y los logos de las marcas en toda la app. El computador lleva las mismas cifras con su propio aspecto. El modo niño no cambia.

## Contexto

Al pagar una cuota, el aviso decía en un párrafo cuánto falta y cómo quedó la cuenta, con dos enlaces sueltos debajo. Había que leerlo todo para encontrar un valor. En claro, además, los logos se veían más planos que en oscuro: su borde de luz se pierde sobre blanco.

## Decisión

- **D1. Cada valor en su pieza,** con su logo, qué es y cuánto: "Te falta por pagar", "Te queda en Bancolombia", "Te queda en tu fondo". `mostrarToast()` recibe `cifras`; las de las cuentas las arma `modules/ui/cifras-del-pago.js`.
- **D2. Las piezas encajan:** curvas por fuera y casi rectas donde se tocan. "Deshacer" y "Me cobraron más" son las últimas piezas, no enlaces. Si no caben lado a lado, van una debajo de la otra.
- **D3. El color no compite con los valores.** En claro, los valores van sobre blanco con una línea suave, y los botones en un verde muy claro.
- **D4. En claro, el borde, el fondo y la sombra de un logo son de su propio color,** más oscuro. Vale para todos los logos de la app, menos los que ya están sobre verde (la parte de arriba de Inicio) o llenan su cuadro (la primera vez).

## Alternativas rechazadas

- **Un renglón por valor sin división:** en claro no se notaba dónde acababa uno.
- **Las piezas en verde fuerte:** se notaban, pero robaban la atención a los valores.
- **La parte de arriba del aviso en verde:** se probó junto a esta y el usuario prefirió la clara.

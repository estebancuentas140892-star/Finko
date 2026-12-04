# Tablero - Ahorro

> Revisado: 2026-12-03.

> Satélite de [`BOARD.md`](../BOARD.md) (dominio `ahorro`: fondo de emergencia, la cabecera del bloque y la lente Todo). Reglas de uso, plantilla de tarjeta y skill `triaje-tarea`: ver el índice.

---

### Ahorro (dominio `ahorro`)

> **Iniciativa AHO.1 - Ahorro del lienzo** ([ADR 212](../DECISIONS/212-ahorro-del-lienzo.md), aceptada 2026-12-03, pedido directo con el lienzo "Finko · Ahorro"). AHO.1a cerrada (D1 y D2: la cabecera, el riel de cinco y Todo). Siguen, en orden: AHO.1b a 1g. Historia en [`contexto/ahorro.md`](../contexto/ahorro.md) y el CHANGELOG.

#### AHO.1b - Metas y Metas vacía
- Prioridad  : alta
- Estado     : siguiente
- Área       : design
- Objetivo   : ADR 212 D3 y D4: la tarjeta morada, la siguiente meta en grande con su plan, filas con silueta, "Ponle fecha", "Lograda el", "Nueva meta" al final; el vacío con Tino y el aviso a Reservas
- Archivos   : `modules/dominio/metas/view.js`, `modules/dominio/metas/detalle.js`, `styles/identidad.css`
- Aceptación : capturas contra `Metas` y `MetasVacio` a 393 y 320 px

#### AHO.1c - La libreta y la meta lograda
- Prioridad  : alta
- Estado     : en espera de AHO.1b
- Área       : design
- Objetivo   : ADR 212 D5 y D6: la ficha de una meta en papel con renglones que se tocan y sus aportes con saldo; la lograda con Tino y el sello
- Archivos   : `modules/dominio/metas/detalle.js`, `styles/identidad.css`

#### AHO.1d - Nueva meta en papel y teclado
- Prioridad  : alta
- Estado     : en espera de AHO.1c
- Objetivo   : ADR 212 D7, sobre el motor de `ui/preguntas.js`

#### AHO.1e - Aportar a una meta en papel
- Prioridad  : alta
- Estado     : en espera de AHO.1d
- Objetivo   : ADR 212 D8: antes y después, fichas, "Sale de" con lo que queda

#### AHO.1f - Aportar al fondo en papel
- Prioridad  : media
- Estado     : en espera de AHO.1e
- Objetivo   : ADR 212 D9: los días que ganas, el compromiso, "No sale de tus cuentas"

#### AHO.1g - Fondo, Reservas e Inversión
- Prioridad  : media
- Estado     : en espera de AHO.1f
- Objetivo   : ADR 212 D10 y D11

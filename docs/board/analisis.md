# Tablero - Análisis

> Revisado: 2026-12-03.

> Satélite de [`BOARD.md`](../BOARD.md) (dominio `analisis`). Reglas de uso, plantilla de tarjeta y skill `triaje-tarea`: ver el índice.

---

### Análisis (dominio `analisis`)

> **Iniciativa ANA.1 - Análisis en dos lentes** ([ADR 176](../DECISIONS/176-analisis-en-dos-lentes.md), aceptada 2026-11-18, tablero "Finko · Rediseño de Análisis"). **Completa en el teléfono** (ANA.1a a 1d, 2026-11-18); el tablero de diseño se aplicó y se borró. Fuente única del rediseño bajo 1024px: Tus gastos por periodo y Tu situación de hoy. Reabre el ADR 090 D4 y reemplaza el 046 D4 y el 134 D7. **Una idea sobre Análisis en el teléfono se integra acá, no abre tarjeta suelta.** El escritorio (ADR 078) queda en ANA.2.

#### CYA.2 - Análisis del lienzo "Finko · Calendario y Análisis"
- Prioridad  : alta
- Estado     : en curso. CYA.2a (Tus gastos, ADR 211 D10 a D14) cerrada el 2026-12-03; faltan CYA.2b y CYA.2c
- Área       : ambos
- Objetivo   : ADR 211 (D15 en adelante, se escriben con su rebanada). CYA.2b, el detalle de una categoría: la línea "11% de tus gastos de noviembre, en 14 gastos", "En qué se va" con teja y barra, "Sin detalle" explicado, "los 1 meses anteriores" corregido y los gastos más grandes con su fecha en teja. CYA.2c, Tu situación: la salud en una barra por tramos con su marca y "A 1 punto de Buena", los cuatro factores en la tarjeta (sale la hoja de factores), lo que tienes y lo que debes en la misma escala y la renta
- Riesgo     : revisa en el teléfono lo que dibujó el ADR 176; escritorio no cambia
- Secciones  : Análisis (teléfono)
- Archivos   : `modules/dominio/analisis/telefono.js`, `styles/identidad.css`
- Depende de : nada (CYA.1, el Calendario, cerrada el 2026-12-03)
- Aceptación : capturas a 320, 360 y 393px con la raíz a 16, 18.4 y 20.8px contra las páginas "Análisis" y "Pruebas" del lienzo
- Modelo     : capacidad alta, esfuerzo alto

#### ANA.2 - El escritorio con la estructura del teléfono
- Prioridad  : baja
- Estado     : no iniciar
- Área       : design
- Objetivo   : ADR 176 D10: las dos filas de dos del ADR 078 se rediseñan con las dos lentes; salen el anillo, la barra de composición, máximo y mínimo y la dona
- Riesgo     : -
- Secciones  : Análisis (escritorio)
- Archivos   : `modules/dominio/analisis/view.js`, `styles/responsive.css`
- Depende de : ANA.1 completa y un tablero de escritorio
- Aceptación : captura a 1440px
- Modelo     : capacidad alta, esfuerzo medio

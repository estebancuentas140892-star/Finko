# ADR 351 - La pantalla del nombre, en piezas que encajan

**Estado:** Aceptada (2026-12-27, SW v1138). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (el pedido y el visto a la muestra). Claude Opus 5.6 (reparto e implementación).
**Relación:** **cambia** los colores de D5 del [348](348-tino-saluda-sin-cuadro.md) y lleva el [350](350-piezas-de-color-y-botones-que-se-aprietan.md) a la primera pantalla.

---

## Contexto

Las demás ventanas ya usan piezas lisas que encajan y botones de metal según lo que hacen. La pantalla del nombre tenía cada cosa suelta: un campo, una pieza con borde, enlaces subrayados y un botón dorado.

## Decisión

- **D1. Un solo conjunto:** el nombre lo abre; siguen aceptar y, en tres piezas pequeñas, Términos, Mis datos y Privacidad; "Continuar" lo cierra. Curvo por fuera, casi recto donde se tocan, con 5 px entre piezas.
- **D2. "Es para un niño" y "Tengo un código familiar"** son un par aparte, más suave.
- **D3. Color liso, sin línea.** En oscuro, claro sobre el verde; en claro, un verde muy suave, nunca celeste. Al aceptar, la pieza pasa a un verde más vivo y su sello a esmeralda, con el chulo.
- **D4. Solo el nombre conserva el borde dorado:** dice dónde se escribe. "Continuar" va en esmeralda (ADR 350).
- **D5. Lo que falta** se marca con un borde grueso y el texto que lo pide.

## Alternativas descartadas

- **Piezas celestes en claro,** como en otras ventanas: el usuario aclaró que el azul era solo un ejemplo del acabado.

## Verificación

320 x 568 y 320 x 640 al 130 %, 360 x 640 y 393 x 787 al 115 %; claro y oscuro; sin aceptar, aceptado y con aviso; para un niño. En 320 x 568 al 130 % hay que deslizar para llegar al par de abajo. Falta un celular real.

# ADR 410: "¿Dónde tienes tu dinero?" en Inicio, como llegó a la app

- **Fecha:** 2027-01-01
- **Estado:** Aceptado (Esteban lo aprobó viéndolo de día y de noche). Lleva a la app el [405](405-el-tema-oscuro-azul-y-piedra.md) D3, D7, D11 y D20 en esta ventana. Reemplaza en ella el saludo y las casillas de color del [324](324-registrar-y-la-primera-vez-como-inicio.md) D8 y D10 y el D1 del [348](348-tino-saluda-sin-cuadro.md). Sigue el [359](359-inicio-sin-cuentas-queda-fijo.md): nada se desliza.
- **Alcance:** Inicio, en el teléfono, mientras no hay ninguna cuenta: tras "Lo hago después" o al borrar la última. Igual en los tres niveles. No cambian el computador, el niño ni la pregunta que sale al registrar sin cuentas.

## Contexto

Inicio repetía a Tino con la libreta y los lugares en casillas de color, cuando la ventana anterior ya tenía paisaje y logos sueltos ([409](409-anota-donde-esta-tu-dinero-en-la-app.md)). Parecían dos apps distintas.

## Decisión

- **D1. Una sola pregunta:** "¡Hola, Laura!" y, debajo, "¿Dónde tienes / tu dinero?". Sale la frase que la acompañaba.
- **D2. Tino sacude el carriel vacío,** boca abajo, con la billetera en la cabeza. De ella sale un billete verde, hacia arriba, y la tapa del carriel lleva las franjas de la bandera.
- **D3. Los seis lugares van solo con su logo y su nombre,** como en el 409, sobre un cuadro curvo que pasa por detrás de la barra.
- **D4. Sin sol ni luna** (405 D11): el tema se cambia en la inicial del perfil.
- **D5. En un celular de menos de 700 px de alto,** el saludo y la pregunta bajan al cuadro, en un renglón cada uno.
- **D6. Acostado, dos mitades sin Tino,** con 9 px entre ellas: a la izquierda la pregunta y a la derecha los lugares.
- **D7. La franja de la hora va del color del cielo** ([342](342-la-franja-del-celular-es-finko.md)), de día y de noche. También en las tres ventanas de la primera vez con paisaje, donde había quedado verde.
- **D8. Un nombre de más de 20 letras no va en el saludo:** dice "¡Hola!". Uno más corto baja la letra hasta caber.

## Lo que se apartó de la propuesta

- **Acostado, el paisaje va más grande:** a su tamaño, las palmas tocaban la pregunta.
- **Con contraste alto,** sin paisaje, y una línea separa el cuadro.

## Alternativas rechazadas

- **El billete hacia un lado:** parecía la visera de una gorra.
- **Otra vez la libreta:** la persona ya dijo que no va a anotar todavía.

## Consecuencias

- Estilos en `styles/carriel.css`; el texto, en `htmlLugaresDeInicio()` (`modules/ui/lugares.js`). Salieron los estilos viejos de esta ventana.
- Cada tema carga solo sus dos dibujos de Tino, y abren sin internet.
- La barra de abajo sigue igual: su diseño nuevo va aparte.

# ADR 405: El tema oscuro, "Azul y piedra"

- **Fecha:** 2026-12-31
- **Estado:** Aceptado (Esteban). Cambia el [ADR 381](381-llenar-facil-y-la-factura-al-final.md) D22, el [385](385-la-primera-vez-para-todos.md) en la frase y la letra de los lugares, y completa el [360](360-el-fondo-verde-claro-y-los-botones-que-flotan.md) y el [392](392-como-te-llamas-con-paisaje.md).
- **Alcance:** el teléfono, en los tres niveles. El computador y el niño conservan los suyos.

## Contexto

Con el tema claro quedó totalmente satisfecho. El oscuro era casi negro, gris en unas partes y verde en otras. Pidió uno igual de cuidado en todos los apartados, a partir del azul de la calculadora de noche.

## Decisión

- **D1. Fondo y ventanas, azul; tarjetas, teclas y botones de plata, gris piedra.** Vive en `styles/oscuro.css`, espejo de `claro.css`. La portada de cada apartado, la barra de abajo y el + no cambian.
- **D2. Se aclaran los colores que no se leían sobre piedra:** Metas, Mis cuentas, Movimientos, lo vencido y los avisos azules. Todo texto queda en 4,5 a 1 o más.
- **D3. Entre la parte de arriba y la de abajo va una separación, sin línea dorada:** verde `#a9d3a0` de día y petróleo `#1f6b6e` de noche. Vale para la primera vez, Registrar y el teclado. En las demás secciones, la portada conserva su línea.
- **D4. La pregunta manda y el saludo acompaña.** "¡Mucho gusto, Laura!" va pequeño y "¿Dónde tienes tu dinero?", grande. La misma pregunta va en Inicio.
- **D5. Ningún título deja una palabra suelta en un renglón,** en ningún celular ni con un nombre largo.
- **D6. Lo que se puede dejar para después pesa menos que lo principal.** "Lo hago después" no es un botón: es una franja recta hundida al pie, de borde a borde, en el tono del fondo ([cómo](../relevo/lugares-que-se-acomodan/README.md), Esteban, 2026-12-31; reemplaza al verde suave de ese mismo día). El verde oscuro es para avanzar.
- **D7. Acostado, las dos mitades terminan curvas arriba y abajo,** con la misma separación. Lo de la derecha lleva igual margen por los cuatro lados.

## Alternativas rechazadas

- **Todo azul:** las tarjetas se perdían con el fondo.
- **Verde de noche o todo gris:** no eran el azul que pidió.
- **Separación clara, verde monte o casi negra, de noche:** la clara brillaba demasiado y las otras no se notaban.
- **"Lo hago después" en verde oscuro o más vivo:** el oscuro competía con lo principal; el vivo no le gustó. El verde suave se vio primero y parecía un botón.

## Consecuencias

- En la app: D1 y D2, desde el SW v1195. **D3 a D7 están en el lienzo:** entran con los PR 309 (primera vez), 308 (teclado) y 281 (Registrar). Los estilos listos: [`relevo/tema-oscuro/`](../relevo/tema-oscuro/README.md).
- Un color nuevo se prueba en `portadas.test.js` sobre el azul y sobre la piedra.

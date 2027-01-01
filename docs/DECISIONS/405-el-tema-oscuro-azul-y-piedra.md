# ADR 405: El tema oscuro, "Azul y piedra"

- **Fecha:** 2026-12-31
- **Estado:** Aceptado (Esteban). Cambia el [ADR 381](381-llenar-facil-y-la-factura-al-final.md) D22, el [385](385-la-primera-vez-para-todos.md) en la frase y la letra de los lugares, y completa el [360](360-el-fondo-verde-claro-y-los-botones-que-flotan.md) y el [392](392-como-te-llamas-con-paisaje.md).
- **Alcance:** el teléfono, en los tres niveles. El computador y el niño conservan los suyos.

## Contexto

Con el tema claro quedó totalmente satisfecho. El oscuro era casi negro, gris en unas partes y verde en otras. Pidió uno igual de cuidado en todos los apartados, a partir del azul de la calculadora de noche.

## Decisión

- **D1. Fondo y ventanas, azul; tarjetas, teclas y botones de plata, gris piedra.** Vive en `styles/oscuro.css`, espejo de `claro.css`. La portada de cada apartado, la barra de abajo y el + no cambian.
- **D2. Se aclaran los colores que no se leían sobre piedra:** Metas, Mis cuentas, Movimientos, lo vencido y los avisos azules. Todo texto queda en 4,5 a 1 o más.
- **D3. Donde empieza lo de abajo no va ninguna línea.** Dos casos (Esteban, 2026-12-31):
  - **Parado,** sin espacio: el paisaje sigue por detrás y lo de abajo empieza curvo encima, 28 px, con una **sombra suave** que marca su borde. Las esquinas, de un solo color. Escogió "Suave" entre tres.
  - **Acostado,** 9 px entre las dos mitades: verde `#8cc08f` de día y petróleo `#1f6b6e` de noche, lisos, sin sombra.
  - Nunca línea dorada, filo claro ni resplandor. Vale para la primera vez, Inicio, Registrar y el teclado. En las demás secciones, la portada conserva su línea. Reemplaza la separación de 9 px que también iba parado: "casi no se nota" y dejaba dos colores en las esquinas.
- **D4. La pregunta manda y el saludo acompaña.** "¡Mucho gusto, Laura!" va pequeño y la frase, grande (cuál: D20). En "Anota dónde está tu dinero" la flecha va sola en su fila, y debajo, juntos, el saludo y la frase en dos líneas ([cómo](409-anota-donde-esta-tu-dinero-en-la-app.md), Esteban, 2026-12-31).
- **D5. Ningún título deja una palabra suelta en un renglón,** en ningún celular ni con un nombre largo.
- **D6. Lo que se puede dejar para después pesa menos que lo principal.** "Lo hago después" no es un botón: es una franja recta hundida al pie, de borde a borde, en el tono del fondo y sin línea arriba, solo con su sombra ([cómo](../relevo/lugares-que-se-acomodan/README.md), Esteban, 2026-12-31; reemplaza al verde suave de ese mismo día). El verde oscuro es para avanzar.
- **D7. Acostado, las dos mitades terminan curvas arriba y abajo,** con la misma separación. Lo de la derecha lleva igual margen por los cuatro lados. Nada cruza la separación ni hay un corte recto: las franjas y los botones se recortan con la curva de su mitad (Esteban, 2026-12-31).
- **D8. En la primera vez, lo principal es una franja recta de borde a borde,** en el verde del paisaje, y debajo va hundido lo secundario. Vale para "¿Cómo te llamas?", el valor sin teclas y "¿Dónde más tienes?", que no lleva nada debajo (D19) ([cómo](../relevo/franjas/README.md), Esteban, 2026-12-31).
- **D9. De día, la casilla donde se escribe va en tostado,** para que no se pierda con el fondo crema.
- **D10. La mano de Tino señala dentro de la casilla de los términos, que pasa a ámbar claro,** igual de día y de noche: el ámbar oscuro de las otras casillas se confunde con la mano. Sale solo al continuar sin aceptar. Cambia el tamaño del 392 D12. Nunca la marca por la persona (Esteban, 2026-12-31). Se ve hundida, con sombra por dentro.
- **D11. El sol y la luna van solo en "¿Cómo te llamas?"** (Esteban, 2026-12-31). Las demás ventanas de la primera vez no los llevan. Desde Inicio, el tema se cambia en la inicial del perfil. Finko abre como el celular ([399](399-finko-abre-como-el-celular.md)).
- **D12. (Reemplazada por el [408](408-cuanto-tienes-en-la-app.md) D9.) Las teclas de los valores van sueltas, sin caja,** en toda la app, de día y de noche. Abajo, una sola franja recta de borde a borde: Borrar y %, separados por el tono y sin raya, y "Listo" en el verde del paisaje ([cómo](../relevo/dime-cuanto-hay/README.md), Esteban, 2026-12-31). Cambia de D1 la piedra en las teclas, y las teclas de marfil del [406](406-el-fondo-de-dia.md).
- **D13. Con las teclas arriba, Tino también anota:** el valor va en la misma pieza de las teclas y él apoya la libreta completa en ese borde. En un celular bajito va el logo, dentro del cuadro. Reemplaza el [390](390-tino-escribe-y-el-codigo-con-numeros.md) D2. "Continuar" sale al tocar "Listo".
- **D14. Con las teclas arriba, el cuadro del valor va del color del fondo,** arena de día y azul de noche, con una sola línea debajo del valor. "Listo" acepta $0 (Esteban, 2026-12-31). Antes era un hueco verde claro. Sin teclas rige D9.
- **D15. "¿Cómo te llamas?", más clara** ([cómo](../relevo/franjas/README.md), Esteban, 2026-12-31). "Tu nombre" va suave y con la rayita de escribir. De día, las rayitas del habla de Tino van en cobre, y nunca encima de una palmera; de noche siguen amarillas. De noche, el verde de lo principal baja en toda la primera vez y en "Listo", y la casilla de los términos lleva un filo.
- **D16. El texto de una franja de abajo va en la mitad de su franja,** parado y acostado (Esteban, 2026-12-31).
- **D17. No hay caneca para quitar un lugar:** se borra el valor y se toca Volver, sin preguntar, y se puede deshacer (Esteban, 2026-12-31). Ese mismo día había escogido una caneca hundida en la esquina; con el valor abajo sobraba. Y lo que sigue se llama **"Continuar"**, no "Ver mi dinero". [Cómo](../relevo/dime-cuanto-hay/README.md).
- **D18. "¿Cómo te llamas?", acostado, muestra los tres documentos en un renglón** en lugar de "Leer" (Esteban, 2026-12-31): llenan el vacío y se abren de un toque. Parado sigue "Leer". [Cómo](../relevo/franjas/README.md).
- **D19. En "¿Dónde más tienes?", cada lugar se queda en su sitio y lo anotado se marca ahí mismo** ([cómo](../relevo/franjas/README.md), Esteban, 2026-12-31). Un visto con trazo de lápiz en la esquina del logo, y el valor en lugar del nombre. "En total tienes" va debajo, como en una suma, desde dos lugares. "Otro lugar" es uno más; al pie, solo "Continuar". Cambia el 383 D2. Reemplaza, el mismo día, al cuadro hundido: **lo hundido es solo para escribir,** y ahí confundía.
- **D20. Primero, Tino anota; si la persona lo deja para después, se preocupa** (Esteban, 2026-12-31). La primera vez sale con la libreta y dice "Anota dónde está tu dinero". Tras "Lo hago después", en Inicio sacude el carriel vacío y pregunta "¿Dónde tienes tu dinero?". Así cada dibujo tiene su razón. El + sin cuentas ([364](364-un-lugar-antes-de-registrar.md) D1) usa la misma pantalla de la primera vez, y cambia con ella. Acostado, Inicio sigue sin Tino. [Cómo](../relevo/dibujos-de-tino.md).
- **D21. Tino acompaña: la información manda** (Esteban, 2026-12-31). No sale con un objeto cortado que no se entienda, no se monta sobre lo que se lee ni deja un espacio vacío. En "Anota dónde está tu dinero" y "¿Dónde más tienes?", la libreta apenas toca el borde del cuadro, y el paisaje va sin sol ni luna, como dice D11: distraían. Reemplaza, el mismo día, al paisaje subido para que se vieran. [Medidas](../relevo/dibujos-de-tino.md).

## Alternativas rechazadas

- **"Toca uno para empezar", encima de los lugares:** los logos ya invitan a tocar, y en el celular pequeño le quitaba espacio a Tino.
- **Lo anotado, en un cuadro hundido, una tarjeta levantada, una billetera o una hoja de libreta:** el hueco parecía para llenar, y los demás separaban lo que va junto.
- **El visto dentro de un círculo, los logos apagados o el total en el botón:** pesaban más o se entendían menos que el trazo de lápiz.
- **"Mi carriel está vacío", "Agrega tu primera cuenta" y "Agrega tu cuenta o tu efectivo":** la primera no decía qué hacer; las otras suenan a trámite.
- **Todo azul:** las tarjetas se perdían con el fondo.
- **Verde de noche o todo gris:** no eran el azul que pidió.
- **Botones ovalados en la primera vez:** no le gusta esa forma.
- **Teclas con caja, con curvas y puntas o con "Listo" en verde oscuro:** no combinaban con el resto.
- **Una línea pareja entre el paisaje y lo de abajo:** se veía como una raya.
- **Separación clara, verde monte o casi negra, de noche:** la clara brillaba demasiado y las otras no se notaban.
- **"Lo hago después" en verde oscuro o más vivo:** el oscuro competía con lo principal; el vivo no le gustó. El verde suave se vio primero y parecía un botón.

## Consecuencias

- En la app: D1 y D2, desde el SW v1195. **En "¿Cómo te llamas?"**, D3, D8 a D11, D15, D16 y D18, desde el v1197 ([407](407-decir-tu-nombre-en-la-app.md)). **Lo demás de D3 a D21 está en el lienzo:** entra con los PR 309 (primera vez), 308 (teclado) y 281 (Registrar). Los estilos listos: [`relevo/tema-oscuro/`](../relevo/tema-oscuro/README.md).
- Un color nuevo se prueba en `portadas.test.js` sobre el azul y sobre la piedra.

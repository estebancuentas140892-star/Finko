# ADR 398: Privacidad y términos, por preguntas

- **Fecha:** 2026-12-30
- **Estado:** Aceptada por Astrid; falta en la app. Cambia D1 y D2 de LEG.1 (diez documentos) y completa el [392](392-como-te-llamas-con-paisaje.md) y el [394](394-la-primera-vez-con-paisaje.md).
- **Alcance:** los textos legales, "Lo que aceptas", la pantalla de aceptar de nuevo y Ajustes.

## Contexto

Astrid pidió que las políticas digan lo que de verdad le interesa a la gente, sin cosas del equipo, y que no cansen la vista. Había diez documentos y casi 5.000 palabras, con nombres de archivos, programas y números de decisión. Además, varios decían algo que ya no es cierto: que Finko no tiene cuentas ni saca nada del celular.

## Decisión

- **D1. Tres documentos:** Tus datos, Términos de uso, y Marcas y licencias. Los dos primeros, en "Lo que aceptas"; los tres, en Ajustes. Los anteriores quedan en el historial de git.
- **D2. Se leen por preguntas.** Arriba, lo importante en cuatro o cinco líneas; abajo, las preguntas cerradas. Se abre una a la vez, y la que se toca queda a la vista.
- **D3. Letra de 17** y renglones cortos.
- **D4. Dicen lo que la app hace hoy:** la foto que lee la inteligencia artificial, la voz, la copia en la nube y los datos de un niño. Una prueba compara los sitios a los que se conecta la app con los que nombra el texto.
- **D5. Lo del equipo sale:** versiones, archivos, historial y programas de desarrollo. Las licencias de letras y programas se quedan, porque ellas mismas lo piden.
- **D6. Es un cambio importante:** quien ya usa Finko acepta de nuevo, una vez, con una línea que dice qué cambió. En el teléfono de un niño no se pide.
- **D7. Se corrigen las frases de la app** que decían que todo se queda en el celular.
- **D8. El sello Finko** ([imagen](../aprobado/privacidad-por-preguntas.jpg)), escogido entre tres: arriba, el verde esmeralda de los botones con su luz, el logo, el título dorado y lo importante en blanco. Las preguntas, de día blancas y de noche de piedra (el fondo, en D10). Igual en los tres documentos y en "Lo que aceptas". En un texto para leer, el fondo no distrae.
- **D9. Una sola figura, sin líneas** (Astrid, 2026-12-30): sin la línea dorada bajo el verde ni bordes en las piezas. Las separa la sombra.
- **D10. El título es una casilla más** (Astrid, 2026-12-30): el verde con el logo y lo importante mide igual que las de abajo y encaja con ellas, curvo arriba, y la última cierra. Entre ellas, 6 px; a los lados, 10: ninguna toca la pared. El fondo es claro de día (verde suave, donde el blanco se distingue) y oscuro de noche. El esmeralda no cambia con el tema. La pregunta abierta se pone del mismo verde, para no perderse.
- **D11. "Actualizamos nuestras políticas" pasa a "Lo que cambió"** (Astrid, 2026-12-30: "no se parece en nada a Finko"; falta su visto): la ventana que ve quien ya usa Finko lleva las mismas piezas. Arriba, el verde con el logo y cuatro frases cortas de lo que cambió (`CAMBIOS_LEGALES`); debajo, los dos documentos, la casilla de "¿Cómo te llamas?" y el botón, que cierra. Sin marcar la casilla, la mano de Tino la señala: antes no se decía nada en la pantalla. Los documentos y la casilla también van en "Un último paso", del celular de un niño que pasa a un adulto.
- **D12. Tema claro, cosas claras; tema oscuro, cosas oscuras** (Astrid, 2026-12-30; regla para toda la app, en [DISENO](../DISENO.md), 5). De día, el verde del título es el claro de las lomas, con letra verde oscura; de noche sigue el esmeralda. Cambia D8 y D10, que lo dejaban igual en los dos temas. Se descartaron, de día, dejar solo el título en esmeralda y un esmeralda más vivo: seguían siendo cosas oscuras. Los botones que aceptan no cambian.
- **D13. Cada cosa, con su color** (Astrid, 2026-12-30: "agregar otros colores que identifiquemos para cada cosa", "la idea no es rellenar de colores"). En "Lo que cambió", cada frase lleva su ícono suelto: documento café, nube azul, cámara morada y micrófono turquesa. Términos de uso y Tus datos llevan el suyo (café y candado verde) también en "Lo que aceptas". Ni rojo ni ámbar: eso avisa. El verde queda solo en el título y en aceptar.
- **D14. Con los temas nuevos** ([405](405-el-tema-oscuro-azul-y-piedra.md) y [406](406-el-fondo-de-dia.md)): la hoja va en crema de día y en azul de noche; las casillas, en marfil y en piedra. Aceptar y el cuadro para marcar son los de "¿Cómo te llamas?".
- **D15. Números de cuenta y llaves de Bre-B.** Van a la nube con la cuenta que los tiene (`COLECCIONES`, en `modules/infra/nube-sync.js`). Tus datos lo dice, y que una llave puede ser una cédula.

## Lo que se apartó del lienzo

- Términos de uso termina "¿De quién es Finko?" con el enlace a Marcas y licencias.

## Consecuencias

- **Se publica sin los datos de quien responde** (Astrid, 2026-12-30): el nombre, la dirección, el correo y el teléfono dicen "está por definir". Los textos viejos tampoco los tenían, y además decían que Finko no tiene cuentas. La ley los pide: quedan pendientes en [`legal/README.md`](../legal/README.md), con lo que debe mirar un abogado.
- La casilla para crear la cuenta no cambia: no pregunta si la persona es mayor de edad, aunque los Términos lo piden. Queda para el abogado.

## Alternativas rechazadas

- **Todo de corrido,** con mejor letra: Astrid vio las tres y escogió las preguntas.
- **Una pregunta por pantalla:** muchos toques para leerlo completo.
- **Un resumen encima de los diez documentos:** el texto largo y lo que ya no es cierto seguían ahí.
- **El fondo verde agua** de "Lo que aceptas" (392): en el celular se veía azul y no decía Finko. La bienvenida lo conserva.
- **Cambiar solo el color** (crema, verde hoja o arena): se veía igual que antes.
- **El paisaje de la bienvenida:** le gustó de noche, pero la luz de la luna molesta al leer y obliga a deslizar.
- **Una franja con el tejido del vueltiao:** no la escogió.
- **Las casillas de lado a lado sobre un fondo claro** crema: su cuadro no se distinguía.
- **Toda la hoja en esmeralda,** con las casillas encima: de día seguía pareciendo el tema oscuro.
- **Las preguntas en tres grupos con título:** obligaba a deslizar para ver las últimas.

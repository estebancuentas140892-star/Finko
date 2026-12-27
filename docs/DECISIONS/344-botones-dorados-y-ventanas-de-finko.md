# ADR 344: El botón principal es dorado y las ventanas son de Finko

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia el color del botón principal del [ADR 301](301-el-estilo-nuevo.md) en el teléfono.
- **Alcance:** botones, ventanas que suben, logo y globo de Tino, bajo 1024 px. El computador y el modo niño siguen igual.

## Contexto

Las portadas, la barra y los cuadros ya eran de metal; los botones de continuar y las ventanas, no. El logo iba en un cuadro y se veía pegado. Y al volver atrás con el teclado abierto, la barra de abajo se asomaba un instante, como si la app fallara.

## Decisión

- **D1. El botón principal es de metal dorado** con letra oscura, el mismo dorado de la barra y las pestañas. El usuario lo escogió frente a uno verde con filo dorado.
- **D2. El que elimina es rojo.** Dorado invita; borrar no debe invitar.
- **D3. El segundo botón y el apagado llevan solo borde.** Así se sabe cuál es el principal sin leer.
- **D4. Las ventanas llevan filo dorado:** verdes en oscuro, claras en claro.
- **D5. El logo va sin cuadro ni línea blanca,** con luz de metal: `id-isotipo-metal`. El de siempre queda para los íconos de la app y el computador.
- **D6. El globo de Tino es claro y tiene punta** hacia él. Con el teclado abierto se quita la punta. *Lo cambia el [348](348-tino-saluda-sin-cuadro.md): sin cuadro.*
- **D7. Con el teclado abierto, la ventana tapa también lo que queda debajo.** Se mide según lo que se ve, y al bajar el teclado pasa un instante antes de volver a medir. Dos sombras de su mismo alto cubren ese espacio. La primera vez tiene su propio fondo ([346](346-la-pantalla-del-nombre-queda-fija.md)).

## Alternativas rechazadas

- **Botón verde con filo dorado:** se confundía con la ventana verde.
- **Logo con borde blanco:** el usuario lo descartó.
- **Esperar a medir antes de cerrar el teclado:** el teléfono no avisa a tiempo.

# ADR 327: La barra de metal y los cuadros sobre el borde

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia la forma de los cuadros del [ADR 317](317-dia-a-dia-en-dos-cuadros.md) y la barra de secciones de Gastos y Ahorro.
- **Alcance:** el teléfono (menos de 1024 px). En el computador no cambia nada.

## Contexto

En Día a día, los cuadros Historial y En qué se va eran dos tarjetas planas debajo de la portada, con el texto a la izquierda. Al usuario no le convencía su forma: pidió integrarlos con la parte de arriba y centrar los textos cortos. La barra Día a día, Fijos, Deudas, Límites era un riel con texto plano, con un estilo distinto al del resto de la app.

## Decisión

- **D1. La barra es de piezas de metal.** Botones pegados, con las puntas según el lugar. La sección abierta va toda en dorado; las demás oscurecen el color de su portada. Es la misma en Día a día, Fijos, Deudas y Límites, y en Fondo, Reservas, Metas e Inversión.
- **D2. Los cuadros van montados sobre el borde de la portada:** mitad en el color y mitad en la lista. Así se ven como botones y no como parte del dato de arriba.
- **D3. Cada cuadro trae ícono, nombre y lo importante, centrados.** Historial dice cuántos gastos van; En qué se va, la categoría con más gasto (antes, cuántas categorías había, que no ayuda a decidir).
- **D4. La frase que explica cada cuadro sale solo la primera vez,** en todos los niveles. En Principiante salía siempre.
- **D5. Una sola pieza para toda la app:** `htmlCuadros()` de `infra/cuadros.js` y `styles/piezas-metal.css`. La sección pone sus datos y cuatro colores `--cuadro-*`. Fijos la usará con tres cuadros.
- **D6. La letra grande no se achica ni se corta.** Si la barra no cabe en un renglón va en dos, y las puntas redondas siguen siendo las de la figura entera. En un celular angosto con letra grande, los cuadros van uno debajo del otro.
- **D7. La lista de gastos no escribe la categoría si el dibujo ya la dice,** en Día a día y en Movimientos, igual en los tres niveles. Queda escrita en tres casos: es el nombre del gasto porque la persona no escribió nada, es Otros, o es una categoría que creó la persona. Con el logo de una empresa tampoco va. La factura la sigue mostrando y un lector de pantalla la sigue leyendo.

## Alternativas rechazadas

- **Cuadros dentro de la portada, en una sola pieza.** El usuario la escogió primero y la cambió: sobre el borde "da la sensación de que son botones".
- **La sección abierta marcada con una línea o un borde.** Se confunde con las demás a la distancia de la mano; el dorado ya es "aquí estás" en la barra de abajo.
- **Achicar la letra de la barra para que quepa siempre en un renglón.** Quien usa letra grande la necesita grande.

## Consecuencias

- Una sección con cuadros deja libre la parte baja de su portada: la regla está en `styles/aspecto.css`, con `:has(+ .cuadros)`.
- `ui/shell.js` anota en la barra cuántos renglones ocupa (`data-filas`), porque CSS no puede saberlo.

# ADR 411: Anotar el dinero, con tarjetas

- **Fecha:** 2027-01-02
- **Estado:** Aceptado (Astrid lo aprobó en claro y oscuro, para publicar). Reemplaza el [ADR 409](409-anota-donde-esta-tu-dinero-en-la-app.md) D2 a D6; la caneca, "¿Dónde más tienes?" y la lista de "Otro lugar" del [385](385-la-primera-vez-para-todos.md) D3 y D12 y del [405](405-el-tema-oscuro-azul-y-piedra.md) D19; y, en esta ventana, el orden del [408](408-cuanto-tienes-en-la-app.md).
- **Alcance:** la segunda ventana de la primera vez y la misma cuando se registra sin tener cuentas ([364](364-un-lugar-antes-de-registrar.md)). Inicio sin cuentas conserva sus seis lugares ([410](410-donde-tienes-tu-dinero-en-inicio.md)). El niño no la usa.

## Contexto

Decir dónde está el dinero eran cuatro pantallas: seis lugares, la lista de los demás bancos, el valor y "¿Dónde más tienes?". La persona iba y volvía por cada cuenta.

## Decisión

- **D1. Una sola pantalla, con una tarjeta por lugar,** de los colores de su banco y sin brillo. Van trece bancos y billeteras, del más usado al menos, y "Otro lugar" de última. Se pasan con el dedo, la rueda, las flechas o tocando la de al lado.
- **D2. Tocar la del frente la voltea y ahí mismo se escribe.** La pregunta va arriba, sobre el paisaje. Las tarjetas de al lado se asoman: tocarlas o deslizar guarda y pasa a esa.
- **D3. La tecla grande dice lo que hace:** "Volver" sin nada escrito, "Listo" con un valor, "Quitar" si se borró el que había. Cero es un valor.
- **D4. Al guardar, la tarjeta muestra su valor y pasa sola a la siguiente sin anotar.** Abajo, "En total tienes", "Ver todos" y "Continuar"; sin nada anotado, "Lo hago después".
- **D5. "Ver todos"** muestra los logos de a tres, con el valor de los anotados. **"En total tienes"** abre lo anotado: tocar un renglón lo corrige.
- **D6. El chulo es de esmeralda,** suelto, igual de día y de noche, en la tarjeta y en los logos.
- **D7. Efectivo es una billetera de cuero** con los billetes de Mis cuentas, según el valor.
- **D8. "Otro lugar" pregunta el nombre y después cuánto hay.** Queda con su inicial y su color, y nace otra tarjeta vacía. Un nombre que ya tiene tarjeta abre esa: no quedan dos iguales.
- **D9. Sin Tino.** La información manda: las tarjetas y las teclas usan ese espacio.

## Lo que se apartó del lienzo

- **Las teclas son las de toda la app,** y el valor, un campo de verdad: sirven el teclado físico, el lector de pantalla y el del celular.
- **Un valor de menos de $1.000 o desde $1.000 millones se pregunta** con dos teclas en lugar del teclado, como en el [382](382-la-primera-vez-a-prueba-de-todo.md) D4.
- **Al registrar sin cuentas,** el título dice para qué se pide, el botón dice qué sigue y no hay "Lo hago después".
- **Lo anotado va sin caneca:** se quita borrando el valor, como en el 408. Se deshace con el aviso de la app.
- **Borrar el valor y devolverse no lo quita:** vuelve el que había. Solo quita la tecla que lo dice.
- **Desde los seis de Inicio** se llega con ese lugar abierto; "Otro lugar" abre todos los logos.
- **Con más de quince lugares,** "Ver todos" se desliza. Es lo único que se desliza.
- **Acostado en un celular angosto** (hasta 780 px), los logos van de a cuatro.
- **En el computador,** las mismas tarjetas en su ventana, con el teclado físico.
- **El color de cada lugar propio** tiñe un billete, con contraste medido para leer el nombre.

## Alternativas rechazadas

- **La cuadrícula de bancos** y la tarjeta con una fila de logos debajo: había que ir y volver.
- **La billetera que se abre, el abanico, el mazo, el carrete y el logo solo:** parecían de computador o no mostraban que había más.
- **"Cambiar de lugar"** como botón: las tarjetas de al lado ya lo hacen.
- **El brillo que se movía:** molestaba a la vista.
- **El chulo redondo y el de línea:** no parecían de Finko.

## Consecuencias

- HTML en `ui/lugares.js`; el movimiento, en `ui/tarjetas-lugares.js`; qué pasa, en `ui/onboarding.js`. Estilos en `styles/tarjetas-de-lugares.css` y colores `--fk-tar-*` en `tokens.css`. Sale `anota.css`.
- Solo se mueven con `transform` las tarjetas que se ven.
- `ui/teclado-flotante.js`: un campo con `data-al-listo` decide qué hace un toque afuera, y al girar el celular las teclas se miden otra vez.
- Salen de la app los dibujos de Tino con la libreta y escribiendo. Los originales siguen en `docs/relevo/tino/finales/`.

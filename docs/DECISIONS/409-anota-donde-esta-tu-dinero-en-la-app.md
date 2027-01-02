# ADR 409: "Anota dónde está tu dinero", como llegó a la app

- **Fecha:** 2027-01-01
- **Estado:** D2 a D6, reemplazados por el [411](411-anotar-el-dinero-con-tarjetas.md); lo demás, aceptado (Esteban aprobó "Ve los lugares" para publicar). Lleva a la app el [ADR 405](405-el-tema-oscuro-azul-y-piedra.md) D3, D4, D6 y D16, solo en esta ventana. Reemplaza en ella las casillas de color del [324](324-registrar-y-la-primera-vez-como-inicio.md) D8 y las puntas del [385](385-la-primera-vez-para-todos.md) sobre "Lo hago después".
- **Alcance:** la segunda ventana de la primera vez, cuando todavía no se ha anotado ningún lugar. El niño no la usa. No cambian Inicio sin cuentas, "¿Dónde más tienes?", la lista de "Otro lugar" ni la pregunta que sale al registrar sin cuentas.

## Contexto

El saludo compartía fila con la flecha, la frase quedaba pegada arriba y sobraba un vacío hasta Tino. Los lugares iban en casillas de color y "Lo hago después" parecía un botón.

## Decisión

- **D1. La flecha va sola en su fila; debajo, juntos, el saludo y la frase en dos líneas:** "Anota dónde / está tu dinero". Entre tres opciones, la escogió Esteban.
- **D2. En un celular de menos de 700 px de alto,** el saludo y la frase bajan al cuadro de los lugares, en un renglón cada uno, y Tino ocupa lo de arriba.
- **D3. Un nombre largo baja la letra del saludo hasta 14 px;** si ni así cabe, dice "¡Mucho gusto!". Su renglón mide siempre lo mismo: la frase no se mueve. Al girar el celular vuelve a probar con el nombre.
- **D4. Los seis lugares van solo con su logo y su nombre,** sin casilla. Se toca todo el espacio de cada uno: se hunde al tocarlo y muestra el foco del teclado.
- **D5. "Lo hago después" es una franja recta hasta el borde de abajo,** con el pocillo y una flecha. Acostado, solo en la mitad derecha.
- **D6. Tino apoya la libreta en el borde del cuadro.** Es un solo dibujo por tema, puesto dos veces: la segunda, recortada a la libreta, pasa por delante.
- **D7. La letra de esta ventana no crece con la del celular** (Esteban, 2026-12-30): va en px y vw, para que todo quepa sin deslizar.
- **D8. Mientras dura un aviso arriba** ("Quitaste Nequi") el saludo y la frase no se ven: el aviso tapaba solo la primera línea. En el celular bajito sí, porque van abajo.

## Lo que se apartó del lienzo

- **Nada cambia de sitio.** Las medidas de cada tamaño se volvieron proporciones, con diferencias de hasta 8 px.
- **En el computador** la ventana conserva su forma, con la frase, Tino y los logos nuevos.
- **Con contraste alto,** sin paisaje, y una línea separa el cuadro y la franja.

## Alternativas rechazadas

- **La frase en una línea** o **a la izquierda:** la primera quedaba llena de lado a lado; la segunda cambiaba el [400](400-como-se-distribuye-el-texto.md) D1.
- **Usar estas piezas también en la pregunta que sale al registrar:** su frase dice para qué se pide el lugar, y no está dibujada.

## Consecuencias

- Estilos en `styles/anota.css`; el marco, en `nombre.css`, y la esquina de volver y el cielo, en `valor.css`.
- Al tocar "Lo hago después", sigue la ventana de Inicio ([410](410-donde-tienes-tu-dinero-en-inicio.md)).

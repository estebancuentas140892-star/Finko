# ADR 387: El teclado de los valores hace cuentas

- **Fecha:** 2026-12-29
- **Estado:** Aceptada. Carlos Mario la aprobó el 2026-12-28, viéndola en imágenes y en una muestra que se toca. Los colores los cambió el [401](401-el-teclado-con-relieve.md).
- **Relación:** reemplaza la forma de las teclas y la lectura en palabras del [142](142-formularios-por-tarea.md) D3 y del [218](218-un-teclado-para-cada-dato.md) D2, D5 y D7; la acción en la cuarta columna del [219](219-captura-guiada.md) D3; que la coma ocupe el lugar de "000" del [221](221-mostrar-centavos.md) D4 y el [265](265-ajustes-solo-lo-que-sirve.md); y parte del [378](378-la-primera-vez-sin-tropiezos.md) D5. Conserva la bandeja flotante del [251](251-el-teclado-de-finko-en-cada-monto.md).
- **Alcance:** el teléfono, en los tres niveles y en la primera vez. El teclado de letras, el computador y el Finko del niño no cambian.

## Contexto

El teclado solo escribía números, y su diseño no gustaba. Repartir una cuenta, multiplicar productos o saber cuánto es un porcentaje obligaba a salir a la calculadora del celular y volver con el dato en la cabeza.

## Decisión

- **D1. Una calculadora de una sola pieza.** Los signos (÷, ×, −, +) van en una columna al lado de los números; Borrar, % y "Listo", abajo. Todas las teclas miden lo mismo y solo las cuatro puntas de afuera son redondas. Borrar va con la palabra, no con un ícono.
- **D2. Igual para todos los niveles,** con la coma siempre a la vista.
- **D3. Nada encima de las teclas:** ni el valor en palabras, ni el ícono del teclado del teléfono, ni la flecha de ocultar.
  - Usar el teclado del teléfono pasa a un interruptor en Ajustes.
  - "Usar el teclado del teléfono" y "Ocultar el teclado" siguen ahí para quien usa lector de pantalla o teclado físico: el lector los lee y salen al llegar con Tab. Escape también lo oculta.
- **D4. El resultado sale mientras se escribe;** no hay tecla "igual". Va en grande, y la operación, debajo. Multiplica y divide primero. Se guarda solo el resultado.
- **D5. Los centavos.** Sin una coma escrita, el resultado va en pesos completos. En Intermedio y Avanzado, escribir centavos los muestra en toda la app, salvo que la persona haya escogido que no. En Principiante el valor se guarda redondeado, que es como se muestra.
- **D6. El porcentaje.** Con una operación a medias se aplica de una vez ("80.000 − 10 %"). Sin ella pregunta qué quiere saber: sacar un porcentaje, qué porcentaje es, sumarlo o quitarlo. **Un porcentaje se lee, nunca se guarda como dinero.**
- **D7. Lo que no da se dice** debajo de la cifra: dividir entre cero, menos que cero o un valor demasiado grande. El campo queda vacío y "Listo" se apaga: así no se guarda un error.
- **D8. Las tasas, las cuotas y los meses** toman el mismo aspecto, sin signos ni palabras.

## Alternativas rechazadas

- **Los signos en una fila arriba, o detrás de una tecla:** se vieron al lado. Arriba suben el teclado; escondidos, nadie los encuentra.
- **La coma y los signos solo desde Intermedio:** todos parten una cuenta.
- **Una tecla "igual":** es un paso más, y quien la olvida guarda otro valor.
- **Guardar la operación en la nota del registro:** la persona no la pidió, y llena la nota de algo que no escribió.

## Consecuencias

- Las cuentas viven en `modules/ui/calculadora.js`, sin DOM. `teclado-finko.js` las pinta.
- Sale el código que decía los valores en palabras.
- El teclado mide una fila más: en un celular bajito el papel o la tarjeta se recoge antes en su tira, que también dice la operación.
- La muestra de Registrar ([381](381-llenar-facil-y-la-factura-al-final.md)) usa este teclado cuando se programe.

# ADR 408: "¿Cuánto tienes?", como llegó a la app

- **Fecha:** 2026-12-31
- **Estado:** Aceptado (Esteban aprobó la ventana en claro y oscuro). Lleva a la app el [ADR 405](405-el-tema-oscuro-azul-y-piedra.md) D3, D9 y D13 a D16, solo en esta ventana. Reemplaza su D12: las teclas ya no van sueltas. Reemplaza el [363](363-un-lugar-a-la-vez.md) en la caneca y la cabeza del lugar, y el [390](390-tino-escribe-y-el-codigo-con-numeros.md) D3 en esta ventana.
- **Alcance:** la ventana del valor, en la primera vez y cuando se pide al registrar, en los tres niveles. El niño no la usa. "¿Dónde tienes tu dinero?", "¿Dónde más tienes?" e Inicio no cambian.

## Contexto

El dibujo aprobado traía Nequi, Bancolombia y Otro. En la app la misma ventana también pregunta cuánto queda después de un gasto, abre desde Inicio, recibe nombres propios largos y se usa con el teclado del celular.

## Decisión

- **D1. Todo vive en `styles/valor.css`,** con `#form-lugares.pu--abierto`. El marco (paisaje, saludo, pregunta, cuadro y "Continuar") es el de `nombre.css`: las dos ventanas llevan la clase `pu--paisaje`.
- **D2. Las teclas de Finko no cambian de código.** La bandeja queda transparente y el cuadro del valor llega por detrás hasta abajo: se ven como una sola pieza.
- **D3. La pregunta nombra el lugar:** "¿Cuánto tienes en Nequi?". Un nombre propio de más de 18 letras no cabe: dice "ahí", y el nombre sigue en su casilla. Después de un gasto, "¿Cuánto te queda en Nequi?".
- **D4. Una sola línea debajo del valor,** en este orden: el error o la cuenta, el cero y el total.
- **D5. "Listo" en blanco escribe $0.** Ya no existe "Escribe cuánto tienes".
- **D6. Sin caneca.** Borrar el valor y tocar Volver quita el lugar. Si tenía uno guardado, se dice cuál y sale "Deshacer".
- **D7. "Continuar" y "Otro lugar" salen al tocar "Listo".** En la lista sigue "Ver mi dinero" hasta que llegue su diseño.
- **D8. El logo va suelto, en el metal de su marca.** La pieza, `infra/logo-suelto.js`, es de la cuenta de Astrid (PR 309, [394](394-la-primera-vez-con-paisaje.md) D9).
- **D9. Las teclas van en relieve, del mismo color del fondo.** Solo las forman una luz arriba a la izquierda y una sombra abajo a la derecha; al tocarlas se hunden. Solo "Listo" lleva relleno (Borrar también, hasta el cambio de D11).
- **D10. El orden:** la coma, que casi no se usa, arriba a la izquierda con ÷, % y ×; los números; abajo, 000, 0 y Borrar. "Listo" ocupa dos filas a la derecha, al lado de Borrar.
- **D11. Borrar lleva la palabra, sobre una tecla rellena:** verde noche de día y azul de noche, los colores de lo secundario. Se encuentra de una y no compite con "Listo". **Cambia el 2027-01-02 (Astrid):** de día sí competía, por ser la más oscura. Borrar va sin relleno, como los números, y "Listo" conserva su color. [Falta en la app](../relevo/listo-y-borrar/README.md).
- **D12. El saludo va pegado a la pregunta,** y la flecha de volver, sola en su fila. El paisaje no lleva sol ni luna (405 D11).

## Lo que se apartó del lienzo

- **El paisaje baja cuando hay poco alto:** las palmas nunca quedan detrás de la pregunta.
- **Una cifra muy larga baja de tamaño** en cuatro pasos y usa el aire de la derecha: $999.999.999.999 se lee completo a 320 px.
- **Cada tecla se hunde donde se toca** y muestra dónde está el foco, que el dibujo no traía.
- **El menú del %** ocupa lo mismo que las teclas: nada salta.
- **En el computador** la ventana conserva su forma, con la pregunta, el logo y el valor nuevos.
- **Con contraste alto,** una línea marca cada casilla y cada tecla.

## Alternativas rechazadas

- **Cambiar de una vez las teclas de toda la app:** es del PR 308 y se aprueba aparte.
- **Subir el tope de peso de los estilos:** se quitaron clases que nadie usaba.
- **Números sueltos sobre el fondo, con una franja abajo** (405 D12): no lo convenció en ningún orden.
- **Teclas marfil encima del fondo:** no se parecían al ejemplo que mandó.
- **Solo números, sin signos:** hacen falta para sumar lo que se cuenta.
- **Borrar con una flecha o con un borrador dibujado,** suelto o sobre la tecla rellena: la palabra se entiende sin adivinar.
- **"Listo" del tamaño de un número, o de lado a lado,** y borrar en naranja, que no es de Finko.

## Consecuencias

- De esta ventana se vuelve a "¿Dónde tienes tu dinero?" con el verde de antes. Se nota el cambio hasta que llegue la suya.
- Los colores nuevos son `--fk-val-*`, en `tokens.css` y `themes.css`. Las teclas del resto de la app los toman en el PR 308 ([cómo](../relevo/dime-cuanto-hay/README.md)).
- Tino va sin carriel: en esta pose no se alcanza a ver, y no se fuerza (Esteban, 2026-12-31).

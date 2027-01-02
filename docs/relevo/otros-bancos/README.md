# La lista que abre "Otro lugar"

> **Cómo es la ventana de los demás bancos y billeteras, para programarla.** La escogió Esteban el 2027-01-02 entre varias. Falta su visto.
> Lleva el diseño la cuenta de Esteban. En el lienzo: "Agregar otro lugar".
> Revisado: 2027-01-02.

![Al abrir, al deslizar, con tres y con uno](../../aprobado/otros-bancos.jpg)

## Qué hace

1. Se abre sobre la pantalla, oscurecida. Pregunta "¿Dónde más tienes dinero?", en dos líneas.
2. **Un banco al frente,** en una tarjeta con su color, y los vecinos a los lados, con el logo completo. Abre en el del medio, para que se vea que hay a los dos lados.
3. **Debajo, los logos en una fila que se desliza.** La tarjeta y la fila se mueven juntas.
4. Tocar un logo lo trae al frente. Tocar la tarjeta ("Tengo dinero aquí") lo escoge y pasa a "¿Cuánto tienes?".
5. Al pie, "¿No está el tuyo? **Agrégalo**": abre el nombre y el valor, como hoy "Otro".
6. Se cierra con la X de la esquina o tocando afuera. Ya no hay botón "Cerrar" ni cuadrícula, como en [la de hoy](la-de-hoy.jpg).

## Medidas

| Pieza | Parado | Bajito (600 px o menos) | Acostado |
|---|---|---|---|
| Tarjeta | 220 x 240, curva 28 | 180 x 188 | 220 x 240, a la izquierda |
| Logo de la tarjeta | 118 | 92 | 118 |
| Vecinas | a 142 px, al 70 %, giradas 12 grados | igual | la derecha se desvanece |
| Logos de la fila | 62, cada uno en 98 x 104 | igual | a la derecha |
| Franja de "Agrégalo" | 74 | 74 | 74, a la derecha |

- El color de la tarjeta es el `fondo` de `BANCOS_CO`. Lulo Bank, en la fila y de día, va en azul noche: su verde limón no se lee en la arena.
- **Ya anotados:** salen de la lista. Con uno solo, va su tarjeta, sin fila. Sin ninguno, "Otro lugar" abre de una vez el nombre.
- Con "menos movimiento" en el celular, cambia sin animación.

## Para programarla

- `htmlOtrosLugares` en `modules/ui/lugares.js`; `_abrirOtros` y `_cerrarOtros` en `modules/ui/onboarding.js`; estilos en `primer-uso.css`, `aspecto.css`, `anota.css` y `valor.css`. Se va lo de la cuadrícula.
- [`muestra.html`](muestra.html) trae los estilos y el movimiento, sin la letra ni el paisaje.
- Cambia el D12 del [ADR 385](../../DECISIONS/385-la-primera-vez-para-todos.md) y, para esta lista, el [ADR 397](../../DECISIONS/397-las-puntas-en-cuadricula.md): ya no es una cuadrícula.
- Por probar al programar: teclado y lector de pantalla, letra al 130 % y un teléfono de verdad.
- Por decidir: "¿Dónde más tienes dinero?" se parece a "¿Dónde más tienes?", la pantalla de atrás.

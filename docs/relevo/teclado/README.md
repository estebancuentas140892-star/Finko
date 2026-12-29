# El teclado de los valores

> Para qué sirve este archivo:
> - Decir qué se le mostró al usuario y qué falta que escoja (ADR 387, PR 266).
> - Que cualquier cuenta lo programe después sin rediseñar.
>
> Al quedar en la app, se borra esta carpeta.

**Lo que pidió (2026-12-28):** el teclado de hoy no le gusta. En Intermedio y Avanzado, coma para los decimales y cálculos, para dividir una cuenta o multiplicar unos productos.

Después pidió el porcentaje: saber cuánto le quitan en un préstamo y qué porcentaje le deja algo. Y tener las operaciones que más se usan.

**Estado:** en diseño. Se ve en [opciones](opciones.jpg), [porcentaje](porcentaje.jpg) y [detalles](detalles.jpg), y se toca en [`muestra.html`](muestra.html).

| Opción | Cómo es |
|---|---|
| **A, recomendada** | Los signos en una columna, al lado de los números, y el % abajo, junto a borrar. Mide lo mismo que en Principiante |
| B | Los signos y el % en una fila arriba. Teclas más anchas, pero ocupa una fila más |
| C | Un botón "Calcular" que pregunta con palabras, también por el porcentaje. Un toque más por cada signo |

**Igual en las tres**

1. Principiante: solo números, "000" y borrar. Intermedio y Avanzado: la coma y los cálculos, sin perder el "000".
2. "Listo" va abajo y a lo ancho, como "Seguir" en Registrar.
3. El resultado sale en grande mientras se escribe: no hay tecla "igual". La operación se lee encima de las teclas; sin operación, el valor en palabras.
4. Primero multiplica y divide, y después suma y resta. Sin centavos escritos, el resultado va en pesos completos.
5. Dividir entre cero, dar menos que cero o pasar de 12 cifras: lo dice en ámbar y "Listo" se apaga.
6. Se guarda solo el resultado, no la operación.

**El porcentaje**

| Al tocar %, con un valor escrito | Ejemplo | Sale en grande | Debajo |
|---|---|---|---|
| Sacar un porcentaje | 3 % de 500.000 | $15.000 | sumado, $515.000; restado, $485.000 |
| Qué porcentaje es | de 120.000 a 150.000 | $30.000 | 25 % más |
| Sumar un porcentaje | 84.500 + 10 % | $92.950 | |
| Quitar un porcentaje | 80.000 - 10 % | $72.000 | |

- **Un porcentaje nunca se guarda como dinero:** se lee, y "Listo" deja los pesos.
- Con una operación a medias no pregunta: "80.000 - 10" y % lo aplica de una vez.
- El porcentaje de un préstamo se puede multiplicar: 3 % de 500.000 × 6 meses.
- Cuentas ya comprobadas en la muestra, además de dividir, multiplicar con coma y borrar paso a paso.

**Al aprobarse:** se prueba también como quien toca sin leer, al azar y al revés (regla del usuario, 2026-12-28).

**Al programarlo**

- Vive en `ui/teclado-finko.js` (`htmlTecladoFinko`, `montarTecladoFinko`) y `styles/components/captura.css`. Una pieza nueva en `infra/nivel.js` para los cálculos.
- Hoy la coma del dinero depende de "Mostrar centavos" ([221](../../DECISIONS/221-mostrar-centavos.md) D4). Propuesta: en Intermedio y Avanzado sale siempre, y al escribir centavos se muestran.
- Las tasas y las cuotas no llevan cálculos: solo cambian de aspecto. El Finko del niño no cambia.
- Se conserva `data-teclado="finko"`, y que quepa en medio ancho y 360 px de alto (PR 253).
- La muestra de Registrar ([381](../../DECISIONS/381-llenar-facil-y-la-factura-al-final.md)) usa este mismo teclado: la cuenta de Astrid lo toma al programarla.

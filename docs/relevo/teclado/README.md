# El teclado de los valores

> Para qué sirve este archivo:
> - Decir cómo es el teclado que escogió el usuario y qué falta (ADR 387, PR 266).
> - Que cualquier cuenta lo programe sin rediseñar.
>
> Al quedar en la app, se borra esta carpeta.

**Lo que pidió (2026-12-28):** el teclado de hoy no le gusta. Coma para los decimales, cálculos y porcentaje, con lo que más se usa.

**Estado:** escogió la A, con tres correcciones ya hechas. Se ve en [corrección](correccion.jpg) y [porcentaje](porcentaje.jpg), y se toca en [`muestra.html`](muestra.html). **Falta que escoja** cómo va la tecla de borrar: la palabra (recomendada), un borrador o una flecha.

**Lo que corrigió**

1. "Listo" y borrar son teclas del mismo conjunto: mismo alto y mismo espacio. Solo las cuatro puntas de afuera son redondas.
2. Arriba de las teclas no va nada: ni el valor en palabras, ni el ícono del teclado del teléfono, ni la flecha para ocultarlo.
3. Es igual para todos, también en Principiante y en la Primera impresión.

**Cómo funciona**

1. Los signos van en una columna, al lado de los números; borrar, % y "Listo", abajo.
2. El resultado sale en grande mientras se escribe: no hay tecla "igual". La operación se lee debajo de la cifra.
3. Primero multiplica y divide, y después suma y resta. Sin centavos escritos, el resultado va en pesos completos.
4. Dividir entre cero, dar menos que cero o pasar de 12 cifras: lo dice debajo de la cifra y "Listo" se apaga.
5. Se guarda solo el resultado, no la operación.

**El porcentaje**

| Al tocar %, con un valor escrito | Ejemplo | Sale en grande | Debajo |
|---|---|---|---|
| Sacar un porcentaje | 3 % de 500.000 | $15.000 | sumado, $515.000; restado, $485.000 |
| Qué porcentaje es | de 120.000 a 150.000 | $30.000 | 25 % más |
| Sumar un porcentaje | 84.500 + 10 % | $92.950 | |
| Quitar un porcentaje | 80.000 - 10 % | $72.000 | |

- **Un porcentaje nunca se guarda como dinero:** se lee, y "Listo" deja los pesos.
- Con una operación a medias no pregunta: "80.000 - 10" y % lo aplica de una vez.

**Al aprobarse:** se prueba también como quien toca sin leer, al azar y al revés (regla del usuario, 2026-12-28).

**Al programarlo**

- Vive en `ui/teclado-finko.js` (`htmlTecladoFinko`, `montarTecladoFinko`) y `styles/components/captura.css`.
- El teclado del teléfono se sigue pudiendo usar, para quien usa lector de pantalla: su interruptor pasa a Ajustes (`S.config.tecladoTelefono`).
- Para ver la pantalla completa: tocar fuera o deslizar el teclado hacia abajo, como hoy.
- **Lector de pantalla y teclado físico:** en la Primera impresión todavía no se llega a Ajustes. "Usar el teclado del teléfono" y "Ocultar el teclado" siguen dentro del teclado, sin verse: el lector los lee y aparecen al llegar con Tab. Escape también lo oculta y deja el foco en el campo. Se prueba así antes de publicar.
- Hoy la coma del dinero depende de "Mostrar centavos" y del nivel ([221](../../DECISIONS/221-mostrar-centavos.md) D4 y 265). Pasa a salir siempre; Principiante sigue viendo los totales redondeados.
- Las tasas y las cuotas cambian de aspecto, sin cálculos. El Finko del niño no cambia.
- Se conserva `data-teclado="finko"`, y que quepa en medio ancho y 360 px de alto (PR 253).
- La muestra de Registrar ([381](../../DECISIONS/381-llenar-facil-y-la-factura-al-final.md)) usa este mismo teclado: se toma al programarla.

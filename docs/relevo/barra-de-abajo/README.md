# La barra de abajo: el + como moneda

> Esteban la escogió el 2027-01-02, después de ver unas treinta. **Falta su visto en el lienzo.** La app sigue con la verde.

## Para qué sirve este archivo

- Decir cómo es la barra escogida y qué se descartó.
- Dejar lista la muestra para programarla.

## Cómo es

- **Dos piezas que abrazan el +:** siguen su forma redonda, siempre a la misma distancia. De día, marfil; de noche, el azul de las ventanas.
- **Ninguna línea las bordea** (Esteban, 2027-01-02): las separan el tono y la sombra.
- **Registrar es una moneda de oro,** con su canto estriado. Se hunde al tocarla. Es lo único dorado de la barra.
- **Donde estás:** el dibujo y el nombre, en verde, con una raya corta debajo.
- **Los demás:** los mismos dibujos en metal, en cuero de día y en plata de noche.
- **En Principiante,** con la palabra "Registrar", la moneda es más pequeña y las piezas bajan rectas.

## Qué se descartó

| Idea | Por qué no |
|---|---|
| La verde con luz dorada, la de hoy (ADR 330 y 352) | No combina con las ventanas nuevas |
| Una sola pieza de arena con el + cuadrado | Le gustó, pero siguió buscando |
| Flotante, en cuero, con lomas, cinco teclas, un color por lugar, botón que se abre, verde claro, el + a la derecha, franja recta, sin barra, pestaña | No lo convencieron |
| Las dos piezas con lados rectos, en curva larga o como hojas | Prefirió que abracen el + |
| Dibujos de varios colores, o el lugar abierto lleno de verde | Prefirió un solo metal |
| Un filo de luz alrededor de las piezas y del + | Nada va bordeado con líneas |

## Para programarla, con su "aprobado"

1. ADR nuevo, que reemplaza en la barra al 330 y al 352 (D1 a D3).
2. Pasar los valores de [`barra.css`](barra.css) a `tokens.css` y `themes.css`, y cambiar la sección 4 de `aspecto.css`.
3. `--fk-barra-tinta`, `--fk-barra-aqui` y `--fk-barra-1` a `3` los usan también las portadas, los cuadros y las pestañas: **no se cambian ahí**, la barra lleva los suyos.
4. Traer la forma de las puntas de ese mismo archivo: dos dibujos pequeños, uno normal y uno para Principiante.
5. Corregir BUG-073 (alto contraste) en el mismo cambio, y la regla R30 de DESIGN_SYSTEM.
6. Probar en los tres niveles y quitar el cuadro del lienzo.

**No cambia:** el computador, el modo niño ni la barra de Registrar (PR 281).

**Propuesta, sin decidir:** las pestañas de Gastos y Ahorro y los cuadros de Inicio siguen en dorado. Pasarían a este estilo cuando le toque a cada sección.

## Rehacer el cuadro del lienzo

```bash
node docs/relevo/barra-de-abajo/tablero.mjs ~/lienzo/project
```

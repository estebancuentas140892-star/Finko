# La barra de abajo, de arena

> Esteban escogió "Arena, + dorado" el 2027-01-01, entre cuatro. **Falta su visto en el lienzo.** La app sigue con la verde.

## Para qué sirve este archivo

- Decir cómo es la barra escogida y qué se descartó.
- Dejar lista la muestra para programarla.

## Cómo es

- **Fondo:** de día, arena un poco más clara que el fondo; de noche, el azul de las ventanas. Sin línea dorada: la separa su sombra.
- **Registrar:** la misma tecla dorada. Es lo único dorado de la barra.
- **Donde estás:** el dibujo, el nombre y la marca de arriba, en verde. Nada hundido: eso es solo para escribir.
- **Los demás:** los mismos dibujos, en cuero de día y en plata de noche.
- **La letra:** contraste de 7 a 1 o más, de día y de noche.

## "Abrazan el +", la base (2027-01-02)

A Esteban le gustó mucho: dos piezas que siguen la forma redonda del + a la misma distancia. **Siente que le falta algo.** Cuatro propuestas, **falta que escoja.** Las dibuja [`mas-formas.mjs`](mas-formas.mjs):

- **A1. Con relieve y luz:** luz en el filo, grueso y un reflejo suave del +.
- **A2. Dibujos a color:** más grandes y en metal, como los logos de los bancos. La recomendada.
- **A3. Lugar lleno de verde:** el lugar abierto, en el verde de "Continuar".
- **A4. Relieve y color:** A1 con los dibujos de A2.

En Principiante, con la palabra "Registrar", el + es más pequeño y las piezas bajan rectas.

## Qué se descartó

| Idea | Por qué no |
|---|---|
| La verde con luz dorada, la de hoy (ADR 330 y 352) | No combina con las ventanas nuevas |
| Arena con lo abierto hundido y el + verde | Lo hundido es solo para escribir, y el dorado es del + |
| Flotante, + en su nido, tecla en relieve, cuero con costura y lomas (2027-01-02) | No le gustaron |
| Dos piezas, cinco teclas blancas, un color por lugar, botón que se abre, verde claro con burbuja y el + a la derecha (2027-01-02) | No lo convencieron |
| Franja recta, como el teclado, dibujos grandes, sin barra y pestaña (2027-01-02) | Prefirió "Dos esquinas" |
| Dos esquinas con curva larga, como hojas o con el lugar lleno hasta abajo (2027-01-02) | Prefirió "Abrazan el +" |
| Un verde más claro | Sigue siendo un bloque de color aparte |

## Para programarla, con su "aprobado"

1. ADR nuevo, que reemplaza en la barra al 330 y al 352 (D1 a D3).
2. Pasar los valores de [`barra.css`](barra.css) a `tokens.css` y `themes.css`, y cambiar la sección 4 de `aspecto.css`.
3. `--fk-barra-tinta`, `--fk-barra-aqui` y `--fk-barra-1` a `3` los usan también las portadas, los cuadros y las pestañas: **no se cambian ahí**, la barra lleva los suyos.
4. Corregir BUG-073 (alto contraste) en el mismo cambio, y la regla R30 de DESIGN_SYSTEM.
5. Probar en los tres niveles y quitar el cuadro del lienzo.

**No cambia:** el computador, el modo niño ni la barra de Registrar (PR 281).

**Propuesta, sin decidir:** las pestañas de Gastos y Ahorro y los cuadros de Inicio siguen en dorado. Pasarían a este estilo cuando le toque a cada sección.

## Rehacer el cuadro del lienzo

```bash
node docs/relevo/barra-de-abajo/tablero.mjs ~/lienzo/project
```

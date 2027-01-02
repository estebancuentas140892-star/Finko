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

## "Abrazan el +" con relieve, la base (2027-01-02)

Esteban dijo que va mejorando mucho y que **le falta algo.** Lo que ya le gusta: dos piezas que siguen la forma redonda del + a la misma distancia, con luz en el filo, y los dibujos en metal, del mismo color, con el abierto en verde.

Cuatro remates, **falta que escoja.** Los dibuja [`mas-formas.mjs`](mas-formas.mjs):

- **B1. El + como moneda:** canto estriado y un aro de luz en el hueco.
- **B2. Luz donde estás:** una luz verde cae del borde sobre el lugar abierto, en vez de la raya.
- **B3. Curvas afuera:** las esquinas de afuera también van redondas.
- **B4. Las tres juntas.** La recomendada.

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
| "Abrazan el +" con dibujos de varios colores o con el lugar lleno de verde (2027-01-02) | Prefirió el relieve, con los dibujos de un solo color |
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

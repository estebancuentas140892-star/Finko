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

## Dos esquinas, mejorada (2027-01-02)

De 18 formas, la que más le ha gustado a Esteban es "Dos esquinas" (16): una pieza a cada lado, curva hacia el centro, y el + redondo en medio. **No lo convence del todo.** Cuatro versiones, **falta que escoja.** Las dibuja [`mas-formas.mjs`](mas-formas.mjs):

- **16A. Abrazan el +:** el borde sigue al + a la misma distancia. La recomendada.
- **16B. Curva larga:** baja suave hasta el final.
- **16C. Dos hojas:** separadas del borde, con puntas y curvas como el logo de Finko.
- **16D. Lugar lleno:** el lugar abierto se llena del verde de "Continuar".

En Principiante, con la palabra "Registrar", el + es más pequeño y las piezas de la 16A bajan rectas.

## Qué se descartó

| Idea | Por qué no |
|---|---|
| La verde con luz dorada, la de hoy (ADR 330 y 352) | No combina con las ventanas nuevas |
| Arena con lo abierto hundido y el + verde | Lo hundido es solo para escribir, y el dorado es del + |
| Flotante, + en su nido, tecla en relieve, cuero con costura y lomas (2027-01-02) | No le gustaron |
| Dos piezas, cinco teclas blancas, un color por lugar, botón que se abre, verde claro con burbuja y el + a la derecha (2027-01-02) | No lo convencieron |
| Franja recta, como el teclado, dibujos grandes, sin barra y pestaña (2027-01-02) | Prefirió "Dos esquinas" |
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

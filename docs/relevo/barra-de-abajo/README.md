# La barra de abajo: el + como moneda

> Esteban la escogió el 2027-01-02, después de ver unas treinta. **Falta su visto en el lienzo.** La app sigue con la verde.
> **La sigue Astrid desde el 2027-01-02,** a pedido de Esteban. Ese día escogió cómo se mueve (abajo). **Está en el lienzo,** PR 397.

## Para qué sirve este archivo

- Decir cómo es la barra escogida y qué se descartó.
- Dejar lista la muestra para programarla.

## Cómo es

- **Dos piezas que abrazan el +:** siguen su forma redonda, siempre a la misma distancia. De día, marfil; de noche, el azul de las ventanas.
- **Ninguna línea las bordea** (Esteban, 2027-01-02): las separan el tono y la sombra.
- **Registrar es una moneda de oro,** con su canto estriado. Se hunde al tocarla. Es lo único dorado de la barra.
- **Donde estás:** el dibujo y el nombre, en verde, con una raya corta debajo.
- **Los demás:** los mismos dibujos en metal, en cuero de día y en plata de noche.
- **Igual en los tres niveles:** el + va sin la palabra "Registrar".

## Sin la palabra "Registrar" (Astrid, 2027-01-02)

En Principiante las piezas bajaban rectas y quedaba un hueco. Vio tres formas ([imagen](hueco-principiante.jpg)) y **escogió la 3, sin la palabra:** la barra es igual en los tres niveles. El nombre sigue para el lector de pantalla.

## Qué se descartó

| Idea | Por qué no |
|---|---|
| La verde con luz dorada, la de hoy (ADR 330 y 352) | No combina con las ventanas nuevas |
| Una sola pieza de arena con el + cuadrado | Le gustó, pero siguió buscando |
| Flotante, en cuero, con lomas, cinco teclas, un color por lugar, botón que se abre, verde claro, el + a la derecha, franja recta, sin barra, pestaña | No lo convencieron |
| Las dos piezas con lados rectos, en curva larga o como hojas | Prefirió que abracen el + |
| Dibujos de varios colores, o el lugar abierto lleno de verde | Prefirió un solo metal |
| El arco, la alcancía, el carriel y la moneda grande (Astrid) | Le gustan más las dos piezas |
| Un filo de luz alrededor de las piezas y del + | Nada va bordeado con líneas |

## Cómo se mueve (Astrid, 2027-01-02)

Astrid vio cuatro formas más (arco, alcancía, carriel y moneda grande) y **prefirió las dos piezas que abrazan el +.** Pidió ideas modernas, con propósito y que no tenga cualquier app. Vio tres movimientos sobre esa forma y **escogió los tres juntos** ([imagen](../../aprobado/barra-se-mueve.jpg)). La muestra: [`viva.html`](viva.html), con las imágenes de [`piezas.mjs`](piezas.mjs):

1. **Se abre:** al tocar el +, las dos piezas se abren como puertas y salen Retiré, Me llegó, Gasté, Presté y Transferí alrededor de la moneda, que queda en X.
2. **La moneda se voltea:** al cambiar de sección gira y muestra lo que se anota ahí (ADR 293).
3. **Tarjetas al deslizar:** el dedo pasa por los lugares y cada tarjeta trae su cifra. Al soltar se entra; si sube, no pasa nada.

**Lo que tocan:** la 1 reemplaza en Inicio la ventana "¿Qué quieres anotar?", con su Tino; las demás preguntas no cambian. **Para la cuenta de Carlos Mario, PR 281:** esa ventana de Inicio no se sigue dibujando hasta que Astrid dé su visto acá. En la 3, con el ojo cerrado, las cifras salen ocultas. Un toque siempre funciona: el gesto es un atajo.

**Sin probar:** en un iPhone y un Android de verdad, con el gesto de volver y el del borde de abajo.

## Para programarla, con su "aprobado"

1. ADR nuevo, que reemplaza en la barra al 330 y al 352 (D1 a D3).
2. Pasar los valores de [`barra.css`](barra.css) a `tokens.css` y `themes.css`, y cambiar la sección 4 de `aspecto.css`.
3. `--fk-barra-tinta`, `--fk-barra-aqui` y `--fk-barra-1` a `3` los usan también las portadas, los cuadros y las pestañas: **no se cambian ahí**, la barra lleva los suyos.
4. Traer la forma de la punta de ese mismo archivo. Quitar `data-pieza="nombre-registrar"` y su fila en [`niveles.md`](../../contexto/niveles.md): reemplaza al ADR 307 D4.
5. Corregir BUG-073 (alto contraste) en el mismo cambio, y la regla R30 de DESIGN_SYSTEM.
6. Probar en los tres niveles y quitar el cuadro del lienzo.

**No cambia:** el computador, el modo niño ni la barra de Registrar (PR 281).

**Propuesta, sin decidir:** las pestañas de Gastos y Ahorro y los cuadros de Inicio siguen en dorado. Pasarían a este estilo cuando le toque a cada sección.

## Rehacer el cuadro del lienzo

```bash
node docs/relevo/barra-de-abajo/tablero.mjs ~/lienzo/project <carpeta de las piezas>
```

La carpeta de las piezas lleva lo que saca `piezas.mjs` y `viva.html` copiada como `index.html`. Los dos GIF se graban aparte, a 393 x 852.

## Rehacer las piezas de la muestra

```bash
node docs/relevo/barra-de-abajo/piezas.mjs <carpeta>
```

## En el lienzo

- La barra nueva está puesta en todas las pantallas donde se ve, también en las de otras cuentas (2027-01-02). En las de Registrar, los íconos de la barra pasan a ser los que hoy tiene la app.
- La de antes, para volver: `project/antes/barra/`, dentro del lienzo. Cada imagen va en la misma ruta, sin `antes/barra/`. Se borra cuando la barra esté en la app.

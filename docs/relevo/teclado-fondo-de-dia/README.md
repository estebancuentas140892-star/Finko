# El fondo de la calculadora, de día

> **Las teclas cambiaron el 2026-12-31:** van sueltas, sin caja, con una franja abajo ([cómo](../dime-cuanto-hay/README.md)). De acá siguen el fondo y la separación.

> Revisado: 2026-12-31.

## Para qué sirve este archivo

- Decir qué fondo escogió Esteban para el teclado de los valores en el tema claro, y con qué valores.
- Avisar a las cuentas de Carlos Mario (PR 308, ADR 401) y de Astrid (PR 309, ADR 394 D29), que llevan esas teclas.

## Qué escogió

**Lo último, Esteban, 2026-12-31, 9:22 a. m.** ([imagen](muestra.jpg)) Reemplaza el verde de las ventanas, que escogió de noche con la luz nocturna del computador encendida:

- **El fondo de la calculadora es crema con durazno, `#eed8ba`,** un poco más oscuro arriba para que la primera fila no se pierda.
- **Las teclas, en marfil** (`#fffaf3`), con sombra por los cuatro lados. Los signos y el %, en verde suave.
- **Sin dorado,** ni en el borde ni en las teclas. La separación, `#8cc08f`, se queda (405 D3).
- **El mismo fondo va en toda la app** ([ADR 406](../../DECISIONS/406-el-fondo-de-dia.md)). De noche no cambia nada.

Reemplaza también la crema `#e2dac6`, que estuvo escrita aquí unos minutos. En la app desde el SW v1196: el fondo y las teclas de hoy. La distribución nueva llega con los PR 308 y 309.

```css
--fk-teclas-hueco: var(--grano), linear-gradient(180deg, #e8cfad, #eed8ba 70%);
--fk-teclas-separa: #8cc08f;
--fk-teclas-luz: inset 0 1.5px 0 rgb(255 255 255 / .7), 0 -3px 11px rgb(60 52 26 / .24);
--fk-tecla-serena: #fffaf3;
--fk-tecla-loma: linear-gradient(165deg, #e2e6d2, #d0d9c3 50%, #bccbb0);
--fk-tecla-borde: inset 0 1.5px 0 #fff, inset 0 -2.5px 0 rgb(74 46 13 / .14), 0 0 0 .5px rgb(74 46 13 / .2), 0 0 5px rgb(74 46 13 / .24), 0 6px 10px -2px rgb(74 46 13 / .34);
```

`--grano` solo existe en `styles/claro.css`, para el teléfono.

En la de Carlos Mario son `--fk-kp-fondo`, `--fk-kp-luz`, `--fk-kp-tecla`, `--fk-kp-signo` y `--fk-kp-relieve`.

## Qué sigue

1. Cambiarlo en el lienzo, en las pantallas de día con teclas: las cuentas de Astrid (PR 309) y de Carlos Mario (PR 308 y 281), cada una en lo suyo.
2. Corregir el ADR 401 D2 y el 394 D29: los valores ya están en `styles/claro.css`.

**Sin probar:** solo se vio "Dime cuánto hay" a 393 px. Faltan los demás celulares, el código familiar, Registrar y el contraste con `teclado-colores.test.js`.

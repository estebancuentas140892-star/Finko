# El fondo de la calculadora, de día

> Revisado: 2026-12-31.

## Para qué sirve este archivo

- Decir qué fondo escogió Esteban para el teclado de los valores en el tema claro, y con qué valores.
- Avisar a las cuentas de Carlos Mario (PR 308, ADR 401) y de Astrid (PR 309, ADR 394 D29), que llevan esas teclas.

## Qué escogió

**Esteban, 2026-12-31** ([imagen](muestra.jpg)). Cambia el "verde de las lomas" que habían escogido Carlos Mario y Astrid el día anterior: vale lo último ([METODO](../../METODO.md), sección 6). **Escogido no es aprobado:** falta su visto.

- **El fondo es el mismo de las ventanas** en claro: verde muy claro, con luz arriba y grano ([360](../../DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md)).
- **Sin línea dorada** arriba de las teclas.
- **Que se note la separación** entre la calculadora y lo de arriba: una franja verde profunda y la sombra del teclado.
- De noche no cambia: sigue el azul del cielo.

Los signos y el % en verde agua, las teclas en blanco y el tono exacto de la franja los puso Claude para que combinen.

## Los valores

En `styles/themes.css`, tema claro, con los nombres de la rama de Astrid:

```css
--fk-teclas-hueco: var(--fondo);
--fk-teclas-separa: #3f6757;
--fk-teclas-luz: inset 0 2px 0 #fff, 0 -3px 10px rgb(13 60 44 / .4);
--fk-tecla-serena: #fff;
--fk-tecla-loma: linear-gradient(165deg, #dcebdf, #cbe2d2 50%, #b5d2bf);
--fk-tecla-borde: inset 0 1.5px 0 #fff, inset 0 -2.5px 0 rgb(13 74 56 / .13), 0 1px 2px rgb(13 60 44 / .2), 0 5px 10px -2px rgb(13 60 44 / .32);
```

En la de Carlos Mario son `--fk-kp-fondo`, `--fk-kp-luz`, `--fk-kp-tecla`, `--fk-kp-signo` y `--fk-kp-relieve`. `--fondo` solo existe en `styles/claro.css`, para el teléfono.

## Qué sigue

1. Que lo revise en el lienzo, ventana 1: ya está en las 19 pantallas de día con teclas (2026-12-31, 12:45 a. m.). Registrar, cuando salga de la pausa.
2. Con su visto: corregir el ADR 401 D2 y el 394 D29, y publicarlo con lo de esos PR.

**Sin probar:** en el lienzo se vio "Dime cuánto hay" a 320, 360, 393 y 430 px, y acostado. Faltan el código familiar, Registrar, las demás ventanas de la app y el contraste con `teclado-colores.test.js`.

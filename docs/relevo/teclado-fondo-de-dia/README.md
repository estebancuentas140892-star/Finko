# El fondo de la calculadora, de día

> Revisado: 2026-12-31.

## Para qué sirve este archivo

- Decir qué fondo escogió Esteban para el teclado de los valores en el tema claro, y con qué valores.
- Avisar a las cuentas de Carlos Mario (PR 308, ADR 401) y de Astrid (PR 309, ADR 394 D29), que llevan esas teclas.

## Qué escogió

**Esteban, 2026-12-31** ([imagen](muestra.jpg)). Con el tema claro quedó totalmente satisfecho. **Después cambió la separación:** ya no es la franja oscura, es la suave `#a9d3a0`, y de noche petróleo ([ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md) D3).

- **El fondo es el mismo de las ventanas** en claro: verde muy claro, con luz arriba y grano ([360](../../DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md)).
- **Sin línea dorada** arriba de las teclas.
- **Que se note la separación** entre la calculadora y lo de arriba: una franja verde suave y la sombra del teclado.
- De noche sigue el azul del cielo, con la separación petróleo `#1f6b6e`.

Los signos y el % en verde agua, las teclas en blanco y el tono exacto de la franja los puso Claude para que combinen.

## Los valores

En `styles/themes.css`, tema claro, con los nombres de la rama de Astrid:

```css
--fk-teclas-hueco: var(--fondo);
--fk-teclas-separa: #a9d3a0;
--fk-teclas-luz: inset 0 2px 0 #fff, 0 -3px 11px rgb(13 60 44 / .24);
--fk-tecla-serena: #fff;
--fk-tecla-loma: linear-gradient(165deg, #dcebdf, #cbe2d2 50%, #b5d2bf);
--fk-tecla-borde: inset 0 1.5px 0 #fff, inset 0 -2.5px 0 rgb(13 74 56 / .13), 0 1px 2px rgb(13 60 44 / .2), 0 5px 10px -2px rgb(13 60 44 / .32);
```

En la de Carlos Mario son `--fk-kp-fondo`, `--fk-kp-luz`, `--fk-kp-tecla`, `--fk-kp-signo` y `--fk-kp-relieve`. `--fondo` solo existe en `styles/claro.css`, para el teléfono.

## Qué sigue

1. Que lo revise en el lienzo, ventana 1: ya está en las 19 pantallas de día con teclas (2026-12-31, 12:45 a. m.). Registrar, cuando salga de la pausa.
2. Corregir el ADR 401 D2 y el 394 D29, y publicarlo con lo de esos PR.

**Sin probar:** en el lienzo se vio "Dime cuánto hay" a 320, 360, 393 y 430 px, y acostado. Faltan el código familiar, Registrar, las demás ventanas de la app y el contraste con `teclado-colores.test.js`.

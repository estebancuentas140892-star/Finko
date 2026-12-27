# ADR 333: Urgente, Pendientes y Consejos, en cuadros de metal

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia la forma de los cuadros del [ADR 309](309-inicio-por-grupos.md), D1. Qué va en cada grupo, sus colores y cuál se abre solo siguen igual.
- **Alcance:** Inicio en el teléfono, en los tres niveles.

## Contexto

Día a día ya tenía sus cuadros de metal sobre el borde de la portada ([ADR 327](327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md)). Los tres de Inicio hacen lo mismo, cambiar lo que se ve debajo, y seguían planos y con el texto a la izquierda. El usuario notó la diferencia.

## Decisión

- **D1. Son la misma pieza:** `.cuadro` de `piezas-metal.css`, con el ícono, el nombre y el número al centro. Cada grupo pone su color y su luz.
- **D2. Van sobre el borde de la portada** cuando son lo primero que sigue. Con "Estás al día", o con otra tarjeta antes, van debajo, porque ese renglón se lee primero.
- **D3. Siempre en un renglón,** también con la letra grande en 320 px: llevan una palabra y un número, y apilados bajarían lo urgente.

## Alternativas rechazadas

- **Cambiar solo el color y el brillo.** Seguirían con otra forma que los de Día a día.
- **Montarlos siempre sobre el borde.** "Estás al día" quedaría encima o debajo de su lugar.

# ADR 360: El fondo verde claro y los botones que flotan

- **Fecha:** 2026-12-27
- **Estado:** Vigente, menos D1: el fondo lo cambia el [406](406-el-fondo-de-dia.md). Ajusta el [ADR 357](357-el-tema-claro-con-luz-y-la-ventana-de-un-valor.md): D1 (el blanco con tres luces), D2 (el filo de la plata) y D5 (los colores de la barra del fondo).
- **Alcance:** el teléfono, en los tres niveles. El fondo es del tema claro; los metales y su lectura, de los dos. El computador y el modo niño conservan los suyos.

## Contexto

El blanco con luces verdes y celestes se veía demasiado azul. El fondo que sí gustó fue el que queda detrás de la factura: un verde grisáceo muy claro donde todo se distingue. Además, varios botones se perdían ("Ahora no", "Después siguen N más"), los íconos de "Te faltan" no llevaban su metal y la barra del fondo, de colores planos, parecía de otra app.

## Decisión

- **D1. Un solo fondo, parejo (`#e2e9df`),** con luz arriba y un grano apenas visible, en la página y en toda ventana, también la primera vez. Está fijo: no se repinta al bajar (`--fondo`, en `styles/claro.css`).
- **D2. Nada se marca con un contorno.** Un cuadro o un botón se separa por su relieve, su brillo y su sombra. El contorno queda para el alto contraste, el foco del teclado y un botón apagado.
- **D3. "Decidir después" es el modelo del botón de plata.** Igual van "¿Cómo funciona?" y los botones chicos de la primera pantalla. "Después siguen N más" encaja debajo de su tarjeta. Sobre una tarjeta blanca la plata es más oscura, también arriba (`--fk-metal-plata-en-cuadro`), para que "Ahora no" no se pierda.
- **D4. Los íconos van siempre en su sello de metal,** también dentro de otro botón (`--fk-sello-sobre-metal`).
- **D5. El fondo se compara en una línea, no en una barra con valores adentro:** arriba los dos valores y debajo la línea, llena lo que queda y a rayas lo que se usa. Sin relieve, sin negro y sin rojo, para que no parezca un botón ni un descuento. En un plan se dice "Usarías"; al pagar de verdad, "Usas".
- **D6. La meta de lectura es 7 a 1,** y nunca menos de 4,5. Los metales, las portadas del tema claro y los textos de color se oscurecieron para acercarse.

## Alternativas rechazadas

- **Papel en toda la app:** la factura perdería su gracia. El papel es solo de ella.
- **Contornos alrededor de botones y ventanas:** se leían bien, pero se veían planos y aburridos.
- **El fondo más oscuro abajo:** bajaba el contraste donde están los botones.
- **La barra del fondo de metal, verde y roja:** el verde se confundía con el del botón, parecía otro botón y el rojo hacía pensar que ya se descontaba.

## Consecuencias

- Un color nuevo sobre este fondo se mide contra `#e2e9df`, no contra blanco (`tests/unit/portadas.test.js`).
- Quedan entre 4,6 y 7 algunos textos de Calendario, Análisis, Ajustes y Mis cuentas: suben cuando se rediseñe cada sección.

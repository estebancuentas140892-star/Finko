# ADR 356: El tema claro lleva luz, y la ventana de un valor lo pone primero

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta el [ADR 350](350-piezas-de-color-y-botones-que-se-aprietan.md) (la plata en claro y "Este pago usa tu fondo") y el [ADR 270](270-inicio-por-niveles-en-el-telefono.md) D8 (cómo se escoge un plan).
- **Alcance:** el teléfono, en los tres niveles. El computador y el modo niño conservan los suyos.

## Contexto

Con los botones de metal, el fondo blanco liso y los textos casi negros se veían de otra época. Y "Te faltan" repetía tres renglones del mismo peso, con una opción ya marcada y un botón aparte para guardarla.

## Decisión

- **D1. El blanco lleva tres luces quietas:** menta arriba, verde y celeste abajo, en la página y en las ventanas (`styles/claro.css`). Son degradados fijos: no se repintan al bajar.
- **D2. En claro no hay gris oscuro ni negro.** La plata es blanca, con filo y sombra; los textos van en verde profundo, y el velo detrás de una ventana es verde.
- **D3. El valor manda.** Arriba, de qué se trata y una etiqueta con la fecha; debajo, la cifra como lo más grande, con luz (`--fk-luz`). La misma luz lleva el valor de una tarjeta de Inicio y el que se escribe en una ventana.
- **D4. "Te faltan" se resuelve con un toque.** Cada opción es un botón, ninguna viene marcada y se puede cambiar después. Como tocar no mueve dinero, la ventana lo dice al final, con un candado.
- **D5. El fondo se muestra en una barra con sus valores adentro** (`ui/barra-del-fondo.js`): verde lo que queda y coral lo que se usa. Si un valor no cabe en su parte, los dos pasan encima. Con los valores ocultos no hay barra, porque su medida los diría.
- **D6. "Este pago usa tu fondo" lleva la misma barra** y pide pagar antes de tocar, porque ahí sí se descuenta.

## Alternativas rechazadas

- **Encabezado o ventana en verde oscuro:** el tema claro pasaría a parecer oscuro.
- **Porcelana y vidrio:** la primera se veía gris abajo; el segundo teñía los textos.
- **Resplandor dorado:** parecía una mancha, y el oro es del botón Registrar.
- **Otra letra para títulos y cifras (Sora u Outfit):** 32 KB más por un cambio pequeño.
- **Rojo de vencido en la barra:** usar el fondo no es una falta.

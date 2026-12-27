# ADR 358: "Guarda para una emergencia" muestra cuánto te queda

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta el [ADR 286](286-finko-te-aconseja-en-inicio.md) (el texto de este consejo) y sigue el [ADR 357](357-el-tema-claro-con-luz-y-la-ventana-de-un-valor.md).
- **Alcance:** la tarjeta del consejo en Inicio, en el teléfono: Principiante e Intermedio. En Avanzado ese consejo no sale.

## Contexto

La tarjeta metía el valor en el título y decía cuánto sobraría antes de guardar. La duda de quien la lee es otra: si guarda, ¿con cuánto queda?

## Decisión

- **D1. El valor va grande y debajo del nombre,** que ya no lo repite. El botón lo dice completo para el lector de pantalla.
- **D2. Una barra muestra qué parte es de lo que sobraría:** en verde lo que guarda, en celeste lo que queda. No lleva coral: guardar no es gastar.
- **D3. El texto dice lo que queda después de guardar.** Cuánto sobraría y de dónde sale siguen en "Ver por qué".
- **D4. Con el ojo cerrado no hay barra,** porque su medida también dice cuánto es.

## Alternativas rechazadas

- **Las cuentas en dos frases** ("te sobrarían", "te quedan"): dos cifras parecidas seguidas, que hay que restar para entender.
- **La barra de "Te faltan", con los valores adentro:** lo que se guarda es una parte tan pequeña que su valor no cabe.

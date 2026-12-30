# El dato para pagar: la llave, la referencia o el contrato

> **Para qué sirve este archivo:** la propuesta para guardar en cada deuda y pago fijo el dato que se olvida, y copiarlo con un toque. **Estado:** Esteban la pidió el 2026-12-30. **Falta que escoja** entre tres opciones. Sin programar.
> Al programarlo lleva su propio ADR, que cambia el [175](../../DECISIONS/175-a-donde-se-paga.md).

## Lo que pidió

- En una deuda con una persona, su llave de Bre-B. En Claro, JFK o EPM, la referencia o el contrato.
- Entrar ahí, copiar y pegar, sin buscarlo en otra parte.

## Cómo está hoy en la app (comprobado en el celular, SW de `main`)

| Dónde | Qué pasa |
|---|---|
| Fijos | Se copia, pero queda al final y toca deslizar. Al abrir un pago sin el dato no se puede agregar |
| Deuda con una persona | Se puede guardar (`datosPago`), pero al abrirla no se ve |
| Deuda con un banco o empresa | No se puede guardar (175 D5) |

La deuda perdió el dato al rehacerse su hoja (`modules/ui/recibo-deuda.js` no llama a `htmlParaPagar()`).

## Las tres opciones

1. **Pegado al valor** (recomendada, [imagen](1-opcion-1-pegado-al-valor.jpg)): bajo la cifra, con "Copiar". Se ve apenas se abre.
2. **Junto al botón** ([imagen](2-opcion-2-junto-al-boton.jpg)): "Copiar" al lado de "Ya lo pagué". En una deuda queda abajo y toca deslizar.
3. **En su ventana** ([imagen](3-opcion-3-en-su-ventana.jpg)): "Ir a pagar" abre el valor y el dato, cada uno con "Copiar". Un toque más.

**Igual en las tres** ([imagen](4-como-se-guarda.jpg)): se escribe una vez, en "Guarda el dato para pagar". Con una persona empieza en la llave; con una empresa, en la referencia. Es opcional.

## Lo que propone Claude

- **Tapado siempre,** `•••• 4567`, y se ve al tocarlo. Cambia el 175 D3, que dejaba a la vista el celular y la referencia. Es la misma pieza de la llave propia ([cobros de la tarjeta](../cobros-de-la-tarjeta.md), PR 322).
- **También en la deuda con una entidad,** solo la referencia o el número de cuenta. En una tarjeta de crédito, no; y si alguien escribe un número de tarjeta, Finko no lo guarda (`pareceTarjeta()`). Cambia el 175 D5.
- **Fijos nuevo (PR 150):** la pieza va en la factura de "Tu pago", como un renglón. Hoy se dibujó sobre la hoja que está publicada: esa forma no se copia.

## Qué puede hacer alguien que vea el dato

- **La llave:** sirve para enviarle dinero a esa persona; no es una contraseña ([Banco de la República](https://banrep.gov.co/es/noticia/siete-recomendaciones-seguridad-bre-b)). Pero puede ser su celular, su cédula o su correo ([preguntas frecuentes](https://www.banrep.gov.co/bre-b/preguntas-frecuentes)).
- **El contrato o la referencia:** en algunas empresas deja consultar la factura. Falta fuente oficial de cada una.

## Dónde queda guardado

- En el teléfono y en la copia de seguridad, que va sin cifrar si la persona no le pone contraseña.
- Con cuenta de Finko, también en la nube: `compromisos` se sincroniza completo (`modules/infra/nube-sync.js`).
- **Privacidad no lo dice.** Es un dato de otra persona. Va en el PR 303, de Astrid.

## Probado en el dibujo

Claro y oscuro; 320, 360 y 393 px; letra al 130 %; una llave de correo muy larga. **Sin probar:** nada en la app, porque no está programado; copiar en un iPhone.

**Para rehacerlo:** [`pantallas.js`](pantallas.js) lo dibuja sobre la app y [`captura.mjs`](captura.mjs) saca las imágenes.

**Sigue:** montar en el lienzo, en "Otras ventanas, por publicar", la opción que escoja.

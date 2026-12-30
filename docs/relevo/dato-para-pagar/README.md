# El dato para pagar: la llave, la referencia o el contrato

> **Para qué sirve este archivo:** la propuesta para guardar en cada deuda y pago fijo el dato que se olvida, y copiarlo con un toque. **Estado:** Esteban la pidió el 2026-12-30. La escogió ese día, entre tres opciones; **falta su visto en el lienzo.** En pausa: se deja ahí hasta su turno, porque vamos en Primera impresión (Esteban). Sin programar.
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

## La que escogió

**Pegado al valor** (Esteban, 2026-12-30, [imagen](../../aprobado/dato-para-pagar.jpg)): bajo la cifra, con "Copiar". Se ve apenas se abre. **Está en el lienzo,** en "Otras ventanas, por publicar"; falta su visto.

- **Sin el dato:** "Guarda el dato para pagar". Con una persona empieza en la llave; con una empresa, en la referencia. Es opcional.
- **Al tocar el dato** se ve completo, y debajo "Cambiar". Ahí también se quita, con "Deshacer".
- **Cada tipo guarda lo suyo:** alguien puede tener llave y cuenta, cada una con su "Copiar".
- **En Principiante,** "Su llave de Bre-B" lleva [signo de pregunta](../../contexto/niveles.md). Fuentes: [qué es](https://www.banrep.gov.co/es/bre-b/preguntas-frecuentes/que-es-la-llave-en-bre-b-y-para-que-se-necesita) y [cuáles hay](https://www.banrep.gov.co/es/bre-b/preguntas-frecuentes/cuales-tipos-de-llaves-puedo-tener).
- **Ya pagado,** el dato sigue ahí. Hoy desaparece.
- **Descartado:** junto a "Ya lo pagué" (en una deuda toca deslizar) y en una ventana "Ir a pagar" (un toque más).

## Lo que propone Claude

- **Tapado siempre,** `•••• 4567`, y se ve al tocarlo. Cambia el 175 D3, que dejaba a la vista el celular y la referencia. Es la misma pieza de la llave propia ([cobros de la tarjeta](../cobros-de-la-tarjeta.md), PR 322).
- **También en la deuda con una entidad,** solo la referencia o el número de cuenta. En una tarjeta de crédito, no; y si alguien escribe un número de tarjeta, Finko no lo guarda (`pareceTarjeta()`). Cambia el 175 D5.
- **Fijos nuevo (PR 150):** la pieza va en la factura de "Tu pago", como un renglón. Hoy se dibujó sobre la hoja que está publicada: esa forma no se copia.

## Qué puede hacer alguien que vea el dato

- **La llave:** sirve para enviarle dinero a esa persona; no es una contraseña ([Banco de la República](https://banrep.gov.co/es/noticia/siete-recomendaciones-seguridad-bre-b)). Pero puede ser su celular, su cédula o su correo ([preguntas frecuentes](https://www.banrep.gov.co/bre-b/preguntas-frecuentes)).
- **El contrato o la referencia:** en algunas empresas dejaría consultar la factura. **Sin comprobar** en una fuente oficial: no se escribe en la app hasta tenerla.

## Dónde queda guardado

- En el teléfono y en la copia de seguridad, que va sin cifrar si la persona no le pone contraseña.
- Con cuenta de Finko, también en la nube: `compromisos` se sincroniza completo (`modules/infra/nube-sync.js`).
- **Privacidad no lo dice.** Es un dato de otra persona. Va en el PR 303, de Astrid.

## Probado en el dibujo

Claro y oscuro; 320, 360 y 393 px; letra al 130 %; una llave de correo muy larga. **Sin probar:** nada en la app, porque no está programado; copiar en un iPhone.

**Para rehacerlo:** [`pantallas.js`](pantallas.js) lo dibuja sobre la app y [`tablero.mjs`](tablero.mjs) arma el cuadro `Q-pagar` del lienzo.

**Sigue:** en el turno de Fijos y Deudas, revisarlo con Esteban y esperar su "aprobado". Después, el ADR, programarlo en `recibo-fijo.js` y `recibo-deuda.js`, y probarlo en los tres niveles.

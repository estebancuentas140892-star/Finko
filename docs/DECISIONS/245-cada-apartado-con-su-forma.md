# ADR 245 - Cada apartado con su forma de contarle a Finko

**Estado:** Aceptada y aplicada (2026-12-20, SW v995), sobre el [ADR 243](243-cuentale-a-finko-en-cada-apartado.md) y el [ADR 242](242-cuentale-a-finko.md).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("cada apartado funcione diferente de acuerdo a lo que tiene"; "en deudas primero tiene que preguntar si la deuda es para entidad o persona y ya luego mostrar la opción de escaneo o foto"; "el botón de revisar no le veo función"; "que se enfoque en los 3: hablar, escanear recibo y mensaje de texto, y por último escribir a mano"; "en día a día, al detectar una factura de EPM, que la opción de gasto fijo aparezca primero"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Amplía** el ADR 243 D2 a D4 y el ADR 242 D4. No toca el ADN.

---

## Contexto

1. La hoja "Cuéntale a Finko" era igual en todas las secciones: un recuadro, "Hablar" y "Revisar", y debajo "Escanear un recibo" y "Escribir a mano". "Revisar" solo hacía falta para lo escrito con el teclado: al terminar de hablar Finko ya lee solo.
2. El mensaje del banco (ADR 231) no estaba en esa hoja: solo en el escáner y en Registrar.
3. En Deudas, Finko adivinaba si la deuda era con una entidad o con una persona por lo dicho. La persona lo sabe antes de hablar.
4. El resultado del escáner ponía siempre "Registrar como gasto" primero, también abierto desde Fijos o con una cuenta de EPM o Claro en la mano.

## Decisión

### D1. Tres formas de contarlo; a mano, al final

La hoja tiene tres botones grandes: **Hablar**, **Escanear un recibo** y **Pegar un mensaje** (el del banco, ADR 231). "Escribir a mano" queda como enlace debajo.

- "Revisar" sale. Su lugar lo toma **"Listo"**, que aparece solo cuando hay texto escrito en el recuadro (con el teclado o su micrófono, como en el iPhone instalado, donde la voz del navegador puede fallar). Al terminar de hablar, Finko lee sin tocar nada.
- El recuadro trae un ejemplo claro de cada sección: `Toca "Hablar" y di, por ejemplo: "Ayer gasté 120.000 pesos en el supermercado"`. Sin la voz del navegador dice "Escribe o dicta con el teclado".

### D2. Deudas y Por pagar preguntan primero qué es

- **Deudas:** "¿Con quién es la deuda?" con dos filas, "Con una entidad" y "Con una persona". Después, la hoja de D1 con su título ("Deuda con una entidad"), su ejemplo y "Escribir a mano" que abre el formulario de ese tipo.
- **Por pagar (Todo):** "¿Qué vas a agregar?": un gasto fijo, una deuda con una entidad o con una persona.
- Lo dicho después ya es de ese tipo: `apartadoDelDictado({ tipoDeuda })` no lo adivina. Lo demás de la frase (abono a una deuda que existe, un ingreso) sigue decidiéndose igual.
- Fijos, Gastos e Ingresos no preguntan: su sección ya dice qué es.

### D3. El escáner pone primero lo de la sección

`_accionesDelRecibo()` ordena los botones del resultado; el primero es el único resaltado:

- **Desde Fijos:** el pago del fijo de esa empresa ("Es el pago de Internet (Claro)") o "Crear el gasto fijo"; "Registrar como gasto" queda de segundo.
- **Desde Gastos, con una cuenta que se paga cada mes** (`pareceFijo()`: una cuenta de servicios o una empresa del catálogo con categoría de gasto fijo, como EPM o Claro): lo mismo, el gasto fijo primero. Un recibo del supermercado sigue con "Registrar como gasto" primero.
- **Desde Deudas:** "Es un abono a una deuda", si hay a cuál.

### D4. La fecha de una cuenta de servicios (consulta)

En la cuenta de Claro, "Dic 01/26" es la **fecha de factura** (cuando se expidió) y "Dic 15/26" la de **pago oportuno**. Se mantiene lo que ya hacía Finko: el día del gasto fijo es el del vencimiento (15), porque es el que se repite cada mes y el que sirve para recordar el pago; el gasto o el pago registrado lleva la fecha de hoy (ADR 228, LEC.6a), no la de la factura.

## Alternativas descartadas

- **Quitar el botón sin reemplazo:** lo escrito con el teclado no tendría cómo leerse. En el iPhone instalado es la forma principal.
- **Enviar con Enter:** en el teléfono Enter es un salto de línea y nadie lo descubre.
- **Usar la puerta de Deudas que se ve (entidades o personas) en vez de preguntar:** la persona pidió la pregunta, y en escritorio o sin deudas esa puerta no existe. Es un toque.
- **Ocultar "Registrar como gasto" en Fijos:** una cuenta puede ser un gasto suelto (una reconexión, un pago atrasado). Queda de segundo.

## Consecuencias

- En Deudas cuesta un toque más llegar a la voz, a cambio de que la colilla no se equivoque de tipo.
- El orden de los botones del escáner depende de dónde se abrió: las pruebas lo fijan por sección (`apartado.test.js`).
- Falta verlo en un iPhone y un Android reales (DIC.2).

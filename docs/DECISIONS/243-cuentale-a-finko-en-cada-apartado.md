# ADR 243 - Cuéntale a Finko en cada apartado

**Estado:** Aceptada y aplicada (2026-12-20, SW v994), sobre el [ADR 242](242-cuentale-a-finko.md) (la voz) y el [ADR 228](228-lector-de-documentos-en-el-telefono.md) (el lector).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("implementar lo de voz y lector en todas las opciones, ya sea fijos, deudas etc. La idea es que Finko sea lo suficientemente inteligente para saber categorizar las cosas; siempre que llenamos algo manualmente a lo último crea algo con todos los datos con un estilo de colilla o factura: cuando la IA extraiga los datos, que sepa cómo encasillarlos, me muestre esto y tenga las otras opciones disponibles"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Amplía** el ADR 242 D1 a D4 (la voz solo armaba un gasto o un ingreso). **Usa** la factura de los formularios por preguntas ([ADR 180](180-la-pantalla-final-de-registro-es-una-factura.md), [ADR 209](209-un-papel-para-cada-operacion.md)). No toca el ADN.

---

## Contexto

1. Lo dicho solo podía terminar en un gasto o un ingreso. "Pago Netflix 45 mil cada mes", "le debo a mi mamá 500 mil" o "me pagan el sueldo cada 30" quedaban como un gasto o un ingreso de una vez.
2. Fijos, Deudas e Ingresos no tenían la voz: su "Agregar" abría el formulario a mano.
3. Cada formulario de crear ya termina en una factura con todos los datos, que se toca casilla por casilla. Es lo que la persona quiere ver al final, también cuando los datos los saca Finko.

## Decisión

### D1. Finko decide el apartado, con reglas en el teléfono

`apartadoDelDictado()` (pura, `documentos/apartado.js`) toma lo que ya entiende `interpretarDictado()` y decide, en este orden:

1. **Dinero que entra:** "me pagan", "gano", "mi sueldo" o una frecuencia es un **ingreso fijo nuevo**; "me pagaron", "recibí", un **ingreso**.
2. **Una deuda que nace:** "le debo", "me prestaron", "me fiaron", "saqué un crédito", "a 12 cuotas" (sin tarjeta) es una **deuda nueva**, con una entidad (las del formulario, u "Otra" con su nombre: Sistecrédito, Addi, Icetex, una cooperativa) o con una persona ("mi mamá", "Juan Pérez", y quién es para ti: familiar, amigo, natillera, la tienda). Saca cuánto se debe, la cuota, su día y las cuotas que faltan.
3. **Un abono:** "aboné", o nombrar una deuda que existe con "cuota" o "pagué".
4. **El pago de un fijo:** nombrar uno que tiene algo por pagar este mes ("pagué el arriendo").
5. **Un gasto fijo nuevo:** una frecuencia ("cada mes", "quincenal", "al año"), "suscripción", o lo que se paga siempre dicho en presente ("pago 85 mil de luz"). Saca la categoría y el nombre (Netflix, EPM, Arriendo, Gimnasio) y el día.
6. Si la frase no dice más, decide la **sección que abrió la hoja** (D3); si no, es un **gasto**.

Lo comprado a cuotas con la tarjeta sigue siendo un gasto que va con la tarjeta ([ADR 244](244-compras-a-cuotas-dichas-y-a-la-vista.md), ADR 051 D2): si se nombra ("con la Visa") o, sin nombrarla, si la persona tiene tarjeta y no dijo un crédito de almacén (Sistecrédito, Addi, "fiado"). Sin tarjeta es una deuda nueva "Compra a cuotas".

### D2. La colilla del apartado y su factura

> 2026-12-20: superada en parte por el [ADR 248](248-de-lo-dicho-a-la-factura-en-un-paso.md): el botón de la colilla se toca solo y la factura sale de una vez.

La hoja dice "Finko lo anota como *Gasto fijo nuevo*" y muestra la colilla de ese apartado (lo que pide su formulario; lo que no se dijo dice "Finko te lo pregunta"). Su botón ("Crear el gasto fijo", "Crear la deuda", "Crear el ingreso fijo", "Pagar Arriendo", "Abonar a Davivienda") abre el formulario de siempre con lo entendido puesto. En el teléfono abre en la **primera pregunta sin respuesta** o, con todo respondido, **en la factura**, donde cada casilla se toca para cambiarla (`data-preguntas-inicio="pendiente"`, `ui/preguntas.js`). Nada se guarda sin confirmar.

Debajo, **"¿Va en otro lado?"** lista los demás apartados (el pago de un fijo y el abono, solo si hay a cuál) y "Escribir a mano". Elegir otro cambia la colilla y el botón sin volver a dictar.

### D3. La voz es la puerta de Por pagar e Ingresos

- "Agregar" de Por pagar y el botón central en Fijos y Deudas abren "Cuéntale a Finko" con la pista de la pestaña (`fijo`, `deuda` o `porpagar`), su título y su ejemplo. "Escribir a mano" hace lo de antes: el chooser, el fijo o la puerta de Deudas que se ve.
- En Ingresos (Mis cuentas), "Cuéntaselo a Finko" va junto a "Ingreso fijo" y "De una vez", y en su vacío. "Escribir a mano" abre el ingreso fijo.
- Debajo del recuadro sigue "Escanear un recibo": el lector queda a un toque desde cada apartado.

Los accesos que ya traen un dato (los caminos del vacío de Fijos, las puertas tipadas de Deudas, la sugerencia de pasar un gasto a fijo) siguen yendo directo al formulario.

### D4. El lector también crea un gasto fijo

El resultado del escáner suma "Crear un gasto fijo con esto": el nombre de quien cobra, su categoría si se reconoce (EPM es Servicios públicos), el valor y el día del vencimiento.

### D5. La empresa que cobra: Claro, EPM, Tigo

Pedido después: "cuando sepa que la cuenta es de Claro, EPM, Tigo, que sepa que está allí y ponga el servicio en la colilla o factura".

- `empresaDicha()` reconoce las empresas del catálogo de marcas que tienen categoría de gasto fijo (ADR 025, 167): servicios públicos, telefonía, internet y TV, streaming, suscripciones, salud, seguros. En una cuenta leída también su razón social: COMCEL es Claro; UNE EPM y Colombia Móvil, Tigo; Colombia Telecomunicaciones, Movistar.
- **"Claro" es también "claro que sí":** dicho, cuenta como la empresa solo junto a lo que se le paga ("la de Claro", "pagué Claro", "el plan con Claro"). En una cuenta leída, siempre. "Amazon", "Google" y "Apple" a secas no cuentan (son compras).
- **Si ya tiene su gasto fijo,** lo dicho es su pago, aunque el fijo se llame distinto ("Internet" con Claro elegido): la empresa se lee de "¿Cuál plataforma?" o del nombre del fijo. El internet con Tigo no es el pago del internet de Claro. El escáner ofrece "Es el pago de Internet (Claro)" y no "Crear un gasto fijo".
- **Si no lo tiene,** la colilla dice "Empresa: Claro" y el gasto fijo nuevo abre con Claro elegido en "¿Cuál plataforma?", en la categoría de la empresa (Claro, Movistar y Tigo van a Internet y TV, o a Celular si se habla del plan o los datos). En un gasto de una vez, la empresa va en la nota.

## Alternativas descartadas

- **Una IA en la nube para clasificar:** la misma razón del ADR 242 (manda lo dicho a un tercero, falla sin red y gasta el cupo del lector). Las reglas cubren las formas comunes; las frases que fallen son pruebas nuevas en `tests/unit/apartado.test.js`.
- **Toda palabra "claro" como la empresa:** "claro que sí, pagué el arriendo" pagaría el internet. Se exige el contexto de un pago.
- **Saltar la colilla e ir directo al formulario:** más rápido, pero la persona no vería dónde lo puso Finko ni podría cambiarlo sin volver a dictar.
- **Un botón de voz aparte en Fijos y Deudas, dejando "Agregar" a mano:** dos puertas para lo mismo; el ADR 242 D4 ya eligió la voz como puerta.

## Consecuencias

- Un gasto fijo, una deuda o un ingreso fijo dichos de una vez se crean en tres toques: "Agregar" (o el central), "Hablar" y "Crear…"; la factura se revisa y se guarda.
- A mano cuesta un toque más en Por pagar ("Escribir a mano"), como en Gastos.
- Las reglas se afinan con frases reales. La persona de una deuda solo se reconoce con "mi" o con mayúscula ("Juan Pérez"): el dictado del teléfono suele ponerla.
- El documento escaneado no queda unido al gasto fijo creado con él (solo a un gasto, un abono o un pago).
- Falta verlo en un iPhone y un Android reales (DIC.2).

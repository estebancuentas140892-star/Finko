# ADR 282: En el teléfono, contar algo es del botón Registrar

> Estado: Aceptado
> Fecha: 2026-12-22
> Ajusta: [277](277-fijos-se-pagan-contandolo.md) (la caja "¿Pagaste algo más?"), 243 D3 ("Cuéntaselo a Finko" en ingresos) y 227 D1 (la fila "Un ingreso").

## Contexto

Fijos y Mis cuentas tenían su propio micrófono y su cámara, y el botón Registrar, siempre a la vista, abría la misma pantalla. Dos entradas para lo mismo llenan la sección y hacen dudar de cuál usar.

## Decisión

### D1. Las secciones no llevan caja de voz ni de foto

Sale "¿Pagaste algo más?" de Fijos y "Cuéntaselo a Finko" de los ingresos. Se quedan las acciones sobre algo concreto ("Ya lo pagué", "Leer la factura" dentro de un fijo) y las de agregar.

### D2. Registrar abre lo de la sección donde está la persona

En Fijos ya abría "¿Qué pagaste?", con voz, factura, mensaje del banco y los próximos pagos. En Mis cuentas, "Un ingreso" abre ahora la pantalla de contarlo; el formulario sigue ahí, en "Llenar el formulario".

El computador no cambia: ahí no existe el botón central.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Dejar la caja solo en Fijos | Es la misma repetición, y cada sección pediría la suya |
| Quitar también "Agregar un pago fijo" | No es lo mismo: Registrar, en Fijos, paga uno que ya existe |

## Cómo se verifica

`tests/e2e/fijos-telefono.test.js`, `factura-servicios.test.js` y `dictado-apartados.test.js`: todo lo que reconocía la caja se prueba desde Registrar.

# ADR 281: El logo de la empresa acompaña su nombre en las pantallas del teléfono

> Estado: Aceptado
> Fecha: 2026-12-22
> Amplía: [025](025-logotipos-de-marca-y-tejas.md), [276](276-dia-a-dia-por-piezas.md) y [277](277-fijos-se-pagan-contandolo.md). Ajusta el 151 D6: un gasto suelto también puede mostrar un logo.

## Contexto

Al rediseñar Fijos, Día a día y Registrar, los logos de Netflix, Tigo o Claro se quedaron por fuera: en Fijos la fecha ocupó su lugar y en Día a día el del banco. Sin ellos una lista de suscripciones se reconoce más despacio.

## Decisión

### D1. En Fijos y en Registrar, el logo va delante del nombre

La fecha conserva su sitio. Sale en la lista, el detalle, la hoja de elegir cuál y "Pasar a Fijos". Sin empresa conocida no hay nada: no se inventa un dibujo.

### D2. En Día a día manda la empresa y el banco queda en la esquina

Con qué se pagó no se pierde. Sin empresa, sigue el logo del banco. Movimientos y la lista del computador también muestran la empresa en la teja; el tipo sigue escrito.

### D3. La empresa de un gasto suelto sale de su nombre y no se guarda

Es solo dibujo (`marcaPorNombre()`). Los bancos no cuentan, porque ahí dicen con qué se pagó. "Claro" también es un color: solo es la empresa al comienzo del nombre o tras palabras como "plan" o "recarga".

### D4. Sin el logo oficial, las iniciales sobre su color

Sigue el ADR 025: no se dibuja un logo a ojo. EPM y otras empresas de servicios esperan su archivo.

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Cambiar la fecha por el logo en Fijos | La fecha es lo que dice qué pagar primero |
| Traer los logos de internet | Rompe el uso sin conexión y cuenta qué servicios usa la persona |

## Cómo se verifica

`tests/unit/fila-pago.test.js` y `tests/e2e/fijos-telefono.test.js` ("cada empresa sale con su logo").

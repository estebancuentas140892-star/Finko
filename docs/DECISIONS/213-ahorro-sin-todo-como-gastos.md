# ADR 213 - Ahorro sin Todo, con la cabecera de Gastos

**Estado:** Aceptada y aplicada el 2026-12-04 (AHO.2).
**Fecha:** 2026-12-04
**Autores:** el pedido de Esteban: "eliminemos el apartado Todo y solo dejar Reservas, Metas, Fondo e Inversión, ya que por un lado las alertas deberían aparecer en Inicio y por otro si quiero saber las cosas de cada uno voy a cada apartado para saber cómo estoy; además quiero que esté como Gastos: simplemente el nombre arriba de la sección y en la parte de abajo los apartados, tal cual como en Gastos".
**Relación:** **Revisa** el [ADR 212](212-ahorro-del-lienzo.md) D1 (la cabecera con el riel de cinco que se desliza y la línea de para qué) y D2 (la lente Todo en `#ahorro`). **Vuelve** a lo que el [ADR 125](125-ahorro-abre-en-el-fondo.md) decidió para la entrada: "Ahorro" abre el fondo y `#ahorro` redirige. La cabecera toma la anatomía de Gastos del [ADR 188](188-gastos-especificacion-integral.md) D4 y los pares que se envuelven del [ADR 199](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D5. El resto del ADR 212 (D3 a D11) sigue en pie.

---

## Contexto

AHO.1a puso arriba de Ahorro una lente Todo: cuánto tienes guardado en las cuatro formas, el estante de metas, "Pide tu atención" y los últimos aportes. Con eso el bloque tenía cinco pestañas en un riel que a 320 px se deslizaba, y bajo el riel una línea de para qué sirve cada lente. Gastos, el otro bloque de la barra de abajo, se lee distinto: el nombre arriba y sus cuatro pestañas debajo, que se envuelven en 2 x 2 si no caben.

Esteban, al usarla, la encontró de más: lo que pide atención ya es el trabajo de Inicio, y para saber cómo va cada forma de ahorro entra a su lente. Revisado contra Inicio: el motor de avisos ya lleva las reservas que vencen en 7 días (`apartado-proximo`) y las que están listas (`apartado-listo`); el compromiso del fondo que falta solo lo decía Todo, y sigue a la vista en la tarjeta del compromiso de la lente Fondo.

## Decisión

### D1. Cuatro lentes, sin Todo

El bloque Ahorro tiene cuatro lentes: Fondo, Reservas, Metas e Inversión, en el orden de `MODALIDADES_AHORRO` (por certeza de uso, AH3). La entrada "Ahorro" de la barra de abajo abre el fondo, la primera, como "Gastos" abre Día a día. `#ahorro` vuelve a redirigir a `#fondo` (un enlace viejo no queda en blanco) y la pestaña marcada es la del destino: el router le pasa a la navegación el hash ya resuelto. Se retiran la sección `#sec-ahorro`, `ui/ahorro-todo.js` y su CSS.

### D2. La cabecera es la de Gastos

En las cuatro lentes, la misma cabecera que Gastos: la fila del nombre (la teja verde de Ahorro, "Ahorro" en 22/800 y el ojo de la lente, ADR 166) y debajo las pestañas en el riel de Gastos, con la vigente en píldora y su marca de 16 x 3 en el color de su forma (verde el Fondo y Reservas, morado Metas, el de Inversión). Dos pares, Fondo y Reservas, Metas e Inversión: una fila si caben; si no, 2 x 2 en el mismo orden. Nunca se deslizan. Sin la línea de para qué: el nombre y los apartados, nada más. El punto de Reservas (una reserva lista para reiniciar) va junto a su nombre, en ámbar, porque avisa algo bueno.

Las reglas son las de Gastos, compartidas en las hojas de estilo con `:is(.bloque-gastos, .bloque-ahorro)`; lo propio de Ahorro (el color de la teja, la marca de cada pestaña y el punto) vive en el bloque "AHO.2" de `identidad.css`.

### D3. Escritorio no cambia

En escritorio no había Todo (la fila "Ahorro" del sidebar ya abría el fondo) ni cabecera de bloque: sigue igual.

## Consecuencias

- Ahorro y Gastos se recorren igual: quien aprende uno sabe el otro.
- Se pierde el total "Tienes guardado" de las cuatro formas en una sola cifra; cada lente dice el suyo. Si vuelve a hacer falta, el lugar natural es Inicio o Análisis, no una quinta pestaña.
- El compromiso del fondo que falta deja de tener aviso fuera de la lente Fondo. Llevarlo a Inicio es una tarjeta aparte si se quiere: "Atención hoy" solo lleva lo que es para hoy (ADR 099 D2). **Hecho en AHO.3 ([ADR 214](214-compromiso-del-fondo-en-inicio.md))**: desde 7 días antes del cierre, en "Esta semana"; el día del cierre, en "Atención hoy".
- Corrige de paso un error viejo del router: con un hash redirigido, la navegación se marcaba con el hash de antes.

## Alternativas

- **Dejar Todo y solo cambiar la cabecera.** No: el pedido es quitarla, y sus avisos ya están en Inicio.
- **Llevar "Pide tu atención" entero a Inicio.** No por ahora: las reservas ya están; el compromiso del fondo con días por delante no es "para hoy". Queda como posible tarjeta.
- **Repetir el CSS de Gastos con los nombres de Ahorro.** No: dos copias de la misma cabecera terminan siendo dos cabeceras. Se comparten las reglas.

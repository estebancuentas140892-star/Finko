# ADR 260 - La ayuda del (?) cabe en la pantalla y se lee de un vistazo

**Estado:** Aceptada y aplicada (2026-12-21, SW v1023).
**Fecha:** 2026-12-21
**Autores:** pedido de la persona dueña del proyecto ("el signo de interrogación se pasa de la pantalla y no deja scrollear; revisa el scroll o si la info la podemos acortar y hacerla más precisa"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Cambia** el [ADR 215](215-orientacion-vacios-y-tino-en-el-telefono.md) D2 en dos puntos: la hoja ya no usa entero el texto del [ADR 016](016-banner-proposito-de-seccion.md) y deja la sección "Lo verás también en". El banner de escritorio (ADR 016) no cambia.

---

## Contexto

La hoja "¿Para qué sirve?" que abre el (?) de cada encabezado del teléfono no se podía desplazar. `.modal` tiene tope de alto y `overflow: hidden`; el cuerpo de la hoja (`.para-que__body`) no tenía `overflow`, así que lo que no cabía quedaba cortado bajo el borde. En las hojas de Ahorro (texto largo, "Bueno saber" y cuatro filas con nota) pasaba incluso en un teléfono normal.

Además la hoja era larga por diseño: el texto del ADR 016 está escrito para el banner de escritorio (pregunta, explicación del problema y respuesta, 200 a 330 letras), y encima venían "Bueno saber", "Lo verás también en" con chips, el grupo de filas y la línea del botón.

## Decisión

### D1. El cuerpo de la hoja se desplaza

`.para-que__body` ocupa lo que deja la hoja (`flex: 1 1 auto; min-height: 0`), se desplaza (`overflow-y: auto`) y no arrastra la página de fondo (`overscroll-behavior: contain`). Sus hijos no se encogen. Deslizar hacia abajo sigue cerrando la hoja solo cuando el cuerpo está arriba del todo (`_contenidoDesplazado` de `ui/hojas.js`, sin cambios).

### D2. La hoja es corta

- **Texto:** una o dos frases de qué es el lugar y para qué sirve, de a lo sumo 140 letras. Sin la pregunta retórica ni la explicación del problema, que siguen en el banner de escritorio.
- **"Bueno saber":** a lo sumo dos datos, solo los que confunden (por ejemplo "aportar no descuenta saldo" en el Fondo).
- **Sale "Lo verás también en":** repetía lugares que la barra ya muestra y no ayudaba a decidir dónde anotar.
- **Las filas de Ahorro sin nota:** queda lo que distingue a cada lugar; la nota que importa ("no descuenta saldo") pasa al "Bueno saber" de su hoja.
- Se quedan el grupo de filas ("No va aquí", "En Ahorro hay cuatro lugares", "Se llena con lo que anotas en") y la línea del botón +.

## Consecuencias

- La hoja más larga (Calendario o una de Ahorro) cabe casi entera en un teléfono de 667 px de alto; donde no cabe, se desplaza.
- El texto de la hoja ya no sale de `PROPOSITOS_SECCION`; las pruebas que exigían que fueran iguales pasan a exigir que la hoja sea corta.

## Alternativas

- **Solo arreglar el desplazamiento:** resolvía el bloqueo, pero dejaba una hoja que pide leer media pantalla para entender un lugar. Rechazada: la persona pidió también acortar.
- **Recortar el texto del ADR 016 para todos:** cambiaba también el banner de escritorio, que tiene espacio y otra función. Rechazada.

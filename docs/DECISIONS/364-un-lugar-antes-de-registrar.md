# ADR 364: Un lugar antes de registrar

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Extiende el [ADR 271](271-primer-uso-nombre-y-donde-esta-tu-dinero.md) y el [ADR 293](293-el-mas-pregunta-lo-de-la-seccion.md).
- **Alcance:** el teléfono, en los tres niveles, para quien no tiene ninguna cuenta activa.

## Contexto

Quien tocaba "Lo hago después", o borraba sus cuentas, podía guardar un gasto o un préstamo que no se descontaba de nada: "Tus cuentas no cambian". Un retiro pedía elegir de qué cuenta salió y no había cuál elegir. El usuario pidió que siempre haya de dónde descontar.

## Decisión

- **D1. El + pregunta primero "¿Dónde tienes tu dinero?"** cuando abre "Apunte rápido", que es donde se mueve dinero. Es la misma pantalla del primer uso ([ADR 363](363-un-lugar-a-la-vez.md)). Al guardar, sigue derecho a lo que se iba a anotar.
- **D2. No es una trampa:** la flecha y el atrás devuelven a donde estaba, sin guardar nada. "Lo hago después" no sale: sin un lugar no se anota.
- **D3. Lo que ya está lleno se pregunta al guardar.** Un mensaje, una factura, un pago fijo o una cuota se leen primero. Ahí se pide cuánto queda hoy, y Finko le suma lo que salió antes de descontarlo: el gasto no se resta dos veces.
- **D4. Sale del banco que se nombró** o, si no se dijo, del primero que se escribe.
- **D5. Crear un fijo, una deuda, un límite, una meta o una reserva no lo pide:** todavía no se mueve dinero. Me deben tampoco, porque el préstamo puede ser viejo.
- **D6. Un ingreso que se lee crea su cuenta,** como antes. Con una tarjeta de crédito con cupo, el + abre directo.
- **D7. Un valor aproximado sirve,** y se dice. Con $0 se avisa que no hay de dónde descontar un gasto, sin impedirlo.
- **D8. Quien borró sus cuentas** vuelve a la pregunta en Inicio y en el +. Lo ya anotado se queda y no se descuenta otra vez.

## Alternativas rechazadas

- **Preguntar siempre al guardar:** la persona llena todo y al final descubre que falta algo. Queda solo para lo que llega ya lleno.
- **Crear "Efectivo" en cero sin preguntar:** el primer gasto no alcanzaría ([ADR 163](163-ninguna-cuenta-por-debajo-de-cero.md)).

## Consecuencias

- Aportar a una meta o a una reserva sin cuentas conserva su aviso anterior ("Necesitas una cuenta primero"), que ya impedía seguir. Cambia con el rediseño de Ahorro.
- Agregar lo de un extracto no lo pide: nunca movió el saldo.
- Los gastos que ya estaban sin cuenta se quedan así.

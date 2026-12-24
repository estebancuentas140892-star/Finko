# ADR 254 - Cada casilla dice para qué sirve

**Estado:** Aceptada y aplicada (2026-12-20, SW v1012).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("para descontar de una cuenta dice 'se cobra solo a'; la idea es que sea mucho más comprensible y no solo en ese apartado: algo como 'se descuenta de' o 'activa el pago automático' y un botón de activar y desactivar; que las personas entiendan fácilmente para qué es cada casilla"); Claude Opus 5.5 (revisión e implementación).
**Relación:** **Cambia** el [ADR 188](188-gastos-especificacion-integral.md) D3 en lo que se cobra solo (Streaming, Suscripciones, Gimnasio, Cuota de manejo): ya no es "Se cobra solo a" sin interruptor. **Extiende** el `data-resumen-hint` del [ADR 207](207-los-formularios-de-deuda.md) D6 y el `data-papel-mas-sub` del [ADR 212](212-ahorro-del-lienzo.md) D7 a todas las casillas opcionales. No toca el ADN ni el modelo: sin migración.

---

## Contexto

Las casillas opcionales decían solo su nombre ("Débito automático", "Se cobra solo a", "Frecuencia", "Cupo de la tarjeta"). Quien no conoce el término no sabe qué hace ni si le sirve. Lo que se cobra solo pedía la cuenta sin interruptor: elegirla prendía el débito a escondidas y no había cómo apagarlo a la vista.

## Decisión

### D1. Una frase de para qué sirve debajo de cada casilla opcional

- `PARA_QUE_SIRVE` y `paraQueSirve(...rotulos)` en `core/constants.js`: una frase corta por rótulo visible ("Nota": "Algo que quieras recordar"; "Cupo de la tarjeta": "Lo máximo que puedes gastar con ella"). Un solo lugar para todos los formularios.
- Se ve mientras la casilla está vacía: en "Agrega si quieres" del papel, en la factura (en línea y en dos líneas) y en las fichas de la deuda, del préstamo y de la cuenta. Con valor, la fila dice el valor.
- El `aria-label` de "Agregar" también la dice.
- Un formulario puede decir la suya con `data-papel-mas-sub` o `data-resumen-hint`; mandan sobre el catálogo.

### D2. "Pago automático" en todos lados, con su interruptor

- La casilla se llama "Pago automático" (antes "Débito automático" y, en lo que se cobra solo, "Se cobra solo a" o "Se cobra en"). La pregunta: "¿Se descuenta solo de tu cuenta?". El interruptor: "Activar pago automático". La cuenta: "¿De qué cuenta se descuenta?".
- Activado, la fila dice "Se descuenta de Nequi"; en la ficha del fijo, apagado dice "Desactivado. Actívalo si tu banco lo descuenta solo".
- Lo que se cobra solo usa el mismo interruptor y queda marcado "Sugerida" en el papel. Ya no se prende al elegir la cuenta.
- La agenda y "También necesita tu atención" dicen "Pago automático".

**Alternativas descartadas:** un ícono de ayuda (ⓘ) en cada casilla (un toque más para entender lo que una línea dice de una vez; Tino queda para los términos que piden explicación, ADR 219 D9); escribir la frase en cada formulario (la misma casilla diría cosas distintas en cada lugar); prender solo el pago automático en lo que se cobra solo (guarda un dato que nadie eligió y sin cuenta no se puede guardar).

## Consecuencias

- `ui/preguntas.js`: `pintarExtra` y `filaOpcional` leen `paraQueSirve()`; `valorDeBloque` dice "Se descuenta de …" en el pago automático.
- `compromisos/index.js`: `_pintarDatoPagoFijo` ya no esconde el interruptor; solo marca la sugerida.
- `styles/identidad.css`: sale la regla que escondía el interruptor (`[data-cobra-solo]`).
- El `datoPagoDeFijo()` de lo que se cobra solo devuelve `rotulo: 'Pago automático'`.

## Pruebas

- Unitarias (`compromisos.test.js`, "ADR 254"): el catálogo, el interruptor en el fijo que se cobra solo y la ficha activada y desactivada. Ajustadas las que leían el rótulo viejo o el texto de "Agregar" (`preguntas`, `tesoreria`, `atencion-hoy`, `gastos-cifras-vencimientos`).
- E2E (`gastos-pestanas`, `movil-mv2`): "Agrega si quieres" del fijo empieza por "Pago automático".

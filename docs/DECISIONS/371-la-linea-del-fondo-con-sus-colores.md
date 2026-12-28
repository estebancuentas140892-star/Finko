# ADR 371: la línea del fondo dice con el color qué queda y qué se usa

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta la línea del fondo del [ADR 360](360-el-fondo-verde-claro-y-los-botones-que-flotan.md).
- **Alcance:** "Te faltan" y "Este pago usa tu fondo", en el teléfono, en los tres niveles.

## Contexto

La línea llena y a rayas no decía cuál parte era cada valor: la misma duda que llevó a rehacer "Por qué te lo decimos" ([ADR 362](362-por-que-te-lo-decimos-con-su-linea.md)).

## Decisión

- **D1. Los mismos colores y la misma línea del 362:** esmeralda lo que queda, cobre lo que se usa. Se aprende una vez.
- **D2. Cada valor lleva al lado una marca del color de su pedazo.** Así no hace falta leyenda, y el orden también lo dice sin ver el color.
- **D3. Sobre el botón verde, la línea va en su placa:** blanca en claro y verde noche en oscuro. Verde sobre verde no se lee.
- **D4. Un pedazo pequeño siempre se alcanza a ver** (12 px). Si se usa todo el fondo, no hay pedazo verde.
- **D5. Que todavía no se descuenta lo dice la palabra** ("Usarías") y el pie, no las rayas.

## Alternativas rechazadas

- **Rayas para lo que se usaría:** piden aprenderse qué significan.
- **Rojo para lo que se usa:** hace pensar que ya se descontó.

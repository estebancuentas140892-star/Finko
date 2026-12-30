# ADR 403 - Entre cuentas propias no hay 4x1000

**Estado:** Aceptada (2026-12-30). En la app desde el SW v1193. Esteban la pidió con certeza completa, y entregó la ley firmada.
**Fecha:** 2026-12-30
**Relación:** Cambia el D3 del [ADR 165](165-el-4x1000-segun-la-cuenta.md). La cuenta exenta sigue siendo una sola.

---

## Contexto

Finko descuenta el 4x1000 al pasar dinero entre dos cuentas de la persona si son de bancos distintos. La Ley 2646 de 2026 lo quita.

| Qué se comprobó | Dónde |
|---|---|
| El artículo 137 cambia el numeral 14 del artículo 879 del Estatuto Tributario: exentos los traslados entre cuentas "a nombre de un mismo y único titular", "en la misma o en diferentes entidades vigiladas". Cubre ahorros, corrientes, depósitos electrónicos y de bajo monto | [Texto conciliado](https://www.camara.gov.co/wp-content/uploads/2026/12/proyectos-ley/publicaciones/proyecto-36548/FINAL-TEXTO-CONCILIADO_20_12_26_9-PM-1.pdf), Cámara, páginas 363 y 364 |
| El artículo 166: rige desde su promulgación, salvo lo que tenga fecha propia. El 137 no la tiene | El mismo texto, página 399 |
| Bancolombia ya lo dice en su página, con los valores de 2027 | [Bancolombia](https://www.bancolombia.com/centro-de-ayuda/preguntas-frecuentes/como-desmarcar-cuenta-ahorros-del-4-por-mil) |
| La ley firmada, sancionada el 24 de diciembre de 2026, dice lo mismo que el texto conciliado | Ley 2646 de 2026, páginas 169, 170 y 205 |

## Decisión

- **D1.** Desde el 1 de enero de 2027 (`GMF_PROPIAS_DESDE`), un traslado entre dos cuentas de Finko no paga 4x1000, sean o no del mismo banco (`trasladoExento`, `infra/gmf.js`). La ley rige unos días antes; se toma el 1 de enero porque es la fecha de la página de Bancolombia.
- **D2.** Ese traslado tampoco gasta el tope exento del mes.
- **D3.** Pasar a efectivo es un retiro: sigue igual. También lo que se le envía a otra persona.
- **D4.** Un traslado anterior conserva el 4x1000 que se le descontó.
- **D5.** Los textos dicen "Entre cuentas a tu nombre no se paga 4x1000".

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Quitarlo desde el 24 de diciembre | Los bancos pudieron cobrarlo esos días, y el saldo no cuadraría |
| Varias cuentas exentas | La ley lo permite desde 2024, pero falta el sistema que une a los bancos ([DIAN, abril de 2026](https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_6727_2026.htm)) |

## Consecuencias

- Si un banco lo sigue cobrando, el saldo de Finko queda por encima del real por ese valor: la persona corrige el saldo.
- Una cuenta compartida con otra persona no está cubierta por la ley, y Finko no pregunta si lo es.

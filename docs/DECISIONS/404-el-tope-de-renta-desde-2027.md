# ADR 404 - El tope de ingresos para declarar renta, desde 2027

**Estado:** Aceptada por Esteban (2026-12-30). En la app desde el SW v1194. Falta su respuesta sobre D4, que deja la app como estaba.
**Fecha:** 2026-12-30

---

## Contexto

| Qué se comprobó | Dónde |
|---|---|
| No declara quien, entre otras condiciones, tenga ingresos brutos inferiores a 1.040 UVT en el año y patrimonio de hasta 4.500 UVT. Antes eran 1.400 UVT de ingresos | Ley 2646 de 2026, artículo 54 (página 61), firmada el 24 de diciembre de 2026 |
| La ley rige desde su promulgación. El artículo 54 no dice desde qué año de renta | La misma ley, artículo 166 (página 205) |
| Una ley que cambia un impuesto de período rige desde el período que comienza después | [Constitución Política, artículo 338](https://normograma.dian.gov.co/dian/compilacion/docs/constitucion_politica_1991.htm), en la DIAN |

El año 2026 ya corría cuando se firmó. Por eso los 1.040 UVT son para lo recibido en 2027, que se declara en 2028.

## Decisión

- **D1.** `topesRentaUVT(anio)` (`core/constants.js`): ingresos, 1.400 UVT hasta 2026 y 1.040 desde 2027.
- **D2.** Patrimonio (4.500), compras, tarjeta y consignaciones (1.400) siguen igual.
- **D3.** La lección toma el número de UVT del año vigente, no lo escribe a mano.
- **D4.** Pasar dinero entre cuentas propias sigue sin sumar como consignación.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| 1.040 UVT también para 2026 | La Constitución lo impide |
| Mostrar el tope de renta líquida (720 UVT) | Finko no conoce las deducciones de la persona |

## Consecuencias

- Más personas verán en 2027 que probablemente deben declarar.
- Si la DIAN aclara otro año de aplicación, se corrige en un solo lugar.

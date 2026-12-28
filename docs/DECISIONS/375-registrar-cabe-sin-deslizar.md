# ADR 375: Registrar cabe entero, sin deslizar

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Ajusta las medidas del [ADR 324](324-registrar-y-la-primera-vez-como-inicio.md), sin cambiar su orden.
- **Alcance:** el + de Inicio y de Día a día, en el teléfono.

## Contexto

En un teléfono de 393 x 787 había que deslizar para ver la cuenta, la fecha, la foto y "Anotar otra cosa". Lo que más espacio ocupaba era lo que menos se lee: dos ejemplos y unos botones muy altos.

## Decisión

- **D1. Un solo ejemplo para hablar,** en un renglón: Di "Almuerzo, 18 mil con Nequi". Los demás están al tocar "Hablar".
- **D2. "Otra cosa" es el sexto botón,** junto a Retiro. En Día a día, que no lleva esos botones, sigue como enlace bajo la factura.
- **D3. Hablar y Leer documento bajan de 126 a 88 px, iguales entre sí:** siguen pesando lo mismo. En Inicio recién llegado conservan su tamaño, porque ahí son lo principal.
- **D4. En una pantalla de menos de 760 px de alto,** "O llena la factura" no sale: la factura ya se entiende sola.

## Alternativas rechazadas

- **Esconder la fecha o la foto:** ahorraba más, pero escondía datos de la factura.
- **Dejar Hablar más grande que el documento:** contradice el ADR 324.

## Consecuencias

- Cabe sin deslizar en 360 x 740, 393 x 787 y 430 x 932, con cada tipo. Lo cuida una prueba en `tests/e2e/apunte.test.js`.
- Todavía se desliza en una pantalla de 640 px de alto o menos, con la letra al 130 %, si quedó algo a medias por seguir, y mientras se escribe con el teclado puesto.

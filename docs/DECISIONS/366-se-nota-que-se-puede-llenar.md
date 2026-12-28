# ADR 366 - En la factura se nota qué se puede llenar

**Estado:** Aceptada (2026-12-27, SW v1154). El usuario la aprobó en una muestra; falta su visto en el celular.
**Fecha:** 2026-12-27
**Relación:** **ajusta** el [347](347-la-factura-de-papel-termico.md) D2 (cómo se ve lo que falta). El papel, la letra, los picos y el código de barras no cambian.

---

## Contexto

Al usuario le gusta la factura como está, pero quien la abre no distingue lo que puede llenar: la pregunta iba en gris, el valor decía "$0" y la foto, que es opcional, se veía igual que la categoría.

## Decisión

- **D1. Lo que falta es un espacio en blanco del papel:** resaltador verde claro, una raya donde se escribe y una pregunta corta ("¿En qué fue?", "¿Cuánto?", "¿Cuál?").
- **D2. Lo que sigue va más fuerte:** el primero que falta, con el verde más vivo y la raya más gruesa. Lo decide el CSS, en el orden en que se lee.
- **D3. Lo opcional lo dice:** "Opcional", en línea de puntos y sin resaltador (la foto, si se repite, "Fue para alguien más"). Se marca con `opcional` en cada `Dato`.
- **D4. Al llenarse queda impreso.** El lápiz (se escribe) o la flecha (se escoge) dicen que se puede corregir. El Total también lleva lápiz.
- **D5. No depende del color:** la raya, los puntos y las palabras dicen lo mismo. El texto sobre los dos verdes pasa de 7 a 1. La factura mide lo mismo que antes.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Papel que sale de una ranura verde, con los datos en cuadros | el usuario prefiere la factura actual |
| Letra de Finko y datos en renglones de color | lo mismo |
| Botones punteados y llenos (lo que había) | parecían botones sueltos y no decían qué era opcional |

## Qué queda por fuera

- Los recibos ya guardados y Pagos fijos no cambian.
- Falta un iPhone y un Android reales.

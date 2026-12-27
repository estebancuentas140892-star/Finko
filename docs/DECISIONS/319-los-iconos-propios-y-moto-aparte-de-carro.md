# ADR 319 - Los íconos propios de las categorías, y Moto aparte de Carro

**Estado:** Aceptada y en la app (2026-12-26, SW v1094). El [322](322-el-metal-de-los-bancos-en-los-iconos-propios.md) cambia cómo se pinta el dibujo (D1 y D3). El usuario escogió cada parte sobre imágenes.
**Fecha:** 2026-12-26
**Autores:** Linay (los dibujos y las decisiones). Claude Opus 5.6 (calco e implementación).
**Relación:** **cambia** el [185](185-gastos-movil-cada-lugar-con-una-funcion.md) D3 (la categoría "Carro o moto"), el [276](276-dia-a-dia-por-piezas.md) (descartó un color por categoría), el [301](301-el-estilo-nuevo.md) D2 (la punta va en el cuadro, nunca en el dibujo) y, solo para las categorías, el [023](023-lenguaje-de-iconografia-propio.md) (íconos de línea). **Conserva** lo demás de cada uno.

---

## Contexto

- El usuario dibuja los íconos de Finko para que la app tenga identidad propia ([plan](../relevo/iconos-propios.md)). Hay 11 listos y faltan seis: Antojos, Mascotas, Cuidado personal, Familia, Tecnología y Otros.
- "Carro o moto" juntaba dos cosas distintas. Mucha gente de pocos recursos anda en moto, y el usuario la quiere con su propia categoría.

## Decisión

### D1. El dibujo es el cuadro

El ícono de una categoría va lleno, del metal de su color y sin fondo. Las líneas son huecos. Llena el lugar del cuadro que había y toma las puntas de ese lugar: el primero de una lista, los del medio y el último. El dibujo no se voltea.

### D2. Un tono por categoría, dentro de su familia

Son 17 tonos en seis familias. El color va solo en el ícono y en su barra: las tarjetas de "En qué se va" quedan neutras. Nunca va solo: siempre lleva el dibujo y el nombre.

### D3. Las seis que faltan usan el ícono de siempre

De línea, con su tono y su metal, para que nadie vea un cuadro vacío. Al llegar el dibujo se reemplaza su archivo en `assets/svg/iconos/propios/` y se corre `scripts/sync-sprite.py`.

### D4. Moto y Carro son dos categorías

- Van en Transporte, Moto primero. Comparten los detalles; "Casco y equipo" es solo de Moto, y "Peajes", solo de Carro: en Colombia las motos no pagan peaje.
- Por voz, foto o mensaje, "gasolina" va a la que la persona ya usa. Si usa las dos, o ninguna, Finko deja escoger y no adivina.

### D5. Lo anotado en "Carro o moto" se conserva

- La categoría vieja sigue para lo ya anotado, y no se ofrece al escoger.
- Finko pregunta una vez, en Consejos, de qué son esos gastos: Moto, Carro o De los dos. Con una, pasan los gastos y el límite, y se puede deshacer.
- Su límite cuenta también Moto y Carro (`tambien`, esquema v62). Si una de las dos estrena su propio límite, sale de este, para no contar dos veces.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Un solo color por familia | Moto, Carro y Bus no se diferenciaban |
| 17 colores sin orden | Confunden, y Mercado en verde dice que algo va bien |
| La plata sobre un cuadro de color | El dibujo sale más pequeño |
| Pasar todo lo viejo a una de las dos | Finko no sabe cuál es, y no inventa |
| Esconder la que no se usa | Quien compra una moto no la encontraría |

## Consecuencias

- `index.html` crece 76 KB (unos 15 KB comprimido) por los dibujos en línea.
- El degradado se resuelve en el documento: en el comprobante, que siempre es claro, el ícono usa el tono del tema del teléfono.
- **Queda igual por ahora:** las categorías que crea cada persona y las que solo están en Fijos (Vivienda, Servicios públicos) siguen con su ícono de línea sobre un cuadro.

## Verificación

- `tests/unit/`: `vehiculo`, `tono-categoria`, `categorias-colombia`, `storage`, `dictado`, `gastos-telefono` y `sprite-sync`.
- Mirada en 320, 360, 393 y 430 px y en el computador, en los tres niveles, en claro y oscuro.

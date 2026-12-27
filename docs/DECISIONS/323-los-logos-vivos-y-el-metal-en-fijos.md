# ADR 323 - Los logos vivos, y el metal en las categorías de Fijos

**Estado:** Aceptada y en la app (2026-12-27, SW v1100). D1 y D2 las escogió el usuario entre tres, sobre imágenes de la app. **D3 es propuesta:** se le mostró y falta su visto.
**Fecha:** 2026-12-27
**Autores:** Linay (vio oscuros a Nequi y a varios servicios, y escogió). Claude Opus 5.6 (implementación).
**Relación:** **cambia** los tonos del [311](311-los-logos-parejos-y-con-brillo.md) D2. **Extiende** el [322](322-el-metal-de-los-bancos-en-los-iconos-propios.md) a las categorías que solo están en Fijos. **Conserva** la medida, el centrado y la forma de cada logo.

---

## Contexto

Con los íconos de las categorías más vivos, los logos de color oscuro (Nequi, Lulo Bank, Vanti, Colsanitas, DirecTV) se veían casi negros, sobre todo en pequeño y en el tema oscuro.

## Decisión

- **D1. Cada logo queda en su color, no en uno más oscuro.** `tonosDeMarca()` (`infra/tonos.js`) deja el fondo en el color de la marca, con menos sombra abajo. Uno muy oscuro sube hasta que se distingue. **El giro del color no cambia:** Nequi sigue morado y Vanti, azul. Entre dos oscuros, el más claro lo sigue siendo.
- **D2. Las marcas negras siguen negras,** con más brillo (HBO Max, Apple TV, Uber); las blancas no cambian. El borde fino brilla un poco más.
- **D3. Las 18 categorías que solo están en Fijos** (Arriendo, Servicios públicos, Streaming) llevan el metal, un color para cada una y su figura de línea en negro, mientras el usuario las dibuja. Los colores están en `COLOR_FIJO` (`scripts/metal-iconos.js`).
- **D4. Lo que va encima se lee:** un logo blanco, a 3 a 1; unas iniciales, a 4,5 a 1. Un tono medio se oscurece lo justo para cumplirlo. Bodytech, naranja, pasa a iniciales oscuras.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Más luz, sin subir tanto los oscuros | más cerca del color oficial, pero en pequeño casi no se nota |
| Cambiar el color de cada marca en el catálogo | se perdería el oficial, y una marca nueva quedaría oscura |
| Un gris claro para las negras | dejan de reconocerse |

## Consecuencias

- El computador no cambia en los logos: ahí van planos. Las categorías de Fijos sí cambian.
- **Para quitar D3:** devolver sus filas de `CATEGORIA_AGENDA_ICONO` (`core/constants.js`) a `c-*` e `i-*`. Nada más depende de esos dibujos.
- `index.html` crece 50 KB (unos 7 KB comprimido).
- Una meta y un ingreso conservan su figura de línea, aunque se llamen igual que una categoría de Fijos.

## Verificación

- `tests/unit/tonos.test.js`: ninguna marca queda oscura y lo de encima se lee. `tests/unit/metal-iconos.test.js`: los dibujos nuevos.
- Mirada en Mis cuentas, Fijos, Día a día, Calendario, Movimientos y el formulario del computador, en claro y en oscuro.
- Falta verla en un iPhone.

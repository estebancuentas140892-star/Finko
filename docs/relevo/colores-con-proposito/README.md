# Colores con propósito

> **Para qué sirve este archivo:** que la cuenta de Astrid ponga en su PR 303 lo que Carlos Mario escogió para "Lo que cambió". Se borra al publicar.

## Qué escogió (2026-12-30)

**"Color en los dibujos"** ([imagen](../../aprobado/colores-con-proposito.jpg)): fondo neutro, cada dibujo con su color, y el verde solo en el título y en aceptar. La regla para toda la app está en [DISENO](../../DISENO.md), sección 5. **Escoger no es aprobar:** falta su visto en el lienzo.

| Dibujo | Color | De dónde sale |
|---|---|---|
| Hoja, los términos | gris azulado | el de Análisis |
| Nube, la copia | celeste | "Su teléfono" (ADR 395 D3) |
| Recibo, la foto | mostaza | Leer documento, en Registrar (381 D27) |
| Micrófono, "Hablar" | coral | Hablar, en Registrar (381 D27) |

**El fondo de día, verde de las lomas** (Carlos Mario, 2026-12-30: el gris verdoso `#bfd9c7` se le veía azul). Es el degradado del teclado ([ADR 401](https://github.com/estebancuentas140892-star/Finko/pull/308)), en `--fk-emblema-fondo`: por eso también cambian "Lo que aceptas" y los documentos. La casilla de aceptar, igual. De noche no cambia.

**Arriba, la luz dorada** de "¿Cómo te llamas?" que se desvanece (Carlos Mario, el mismo día): `--fk-saludo-abajo-luz`, en las tres ventanas, de día y de noche. Lleva 14 px arriba, en vez de 10, para que se vea. Al publicar, corregir el ADR 398 D10.

**No escogió:** azul noche en el título y el fondo, ni una franja de color por cambio.

## Siguiente paso

1. En la rama del PR 303 (hecho sobre `aac33e00`): `git apply docs/relevo/colores-con-proposito/color-en-los-dibujos.patch` y `node scripts/huellas.js`.
2. Volver a sacar esa pantalla para el lienzo, de día y de noche.
3. Con su visto, las pruebas completas de ese PR.

- **Cambia:** `aceptacion-legal.js`, `legal.js`, `saludo.css` (`.acepta`), cuatro dibujos y sus colores. Quita `--fk-metal-oro`, `--fk-metal-oro-borde`, `--fk-shadow-fab-claro` y `--fk-pz-entra`, sin uso: sin eso los estilos pasan de su tope.
- **Los dibujos `anota-*`** son los mismos del PR 281: al unirlo se deja uno solo.

## Probado

- 320, 360, 393 y 430 px, letra al 130 %, acostado y computador, de día y de noche: cabe sin deslizar, avisa si falta la casilla y cierra al aceptar.
- 1.261 pruebas de unidad de lo tocado, en verde.
- **Sin probar:** la vuelta completa del navegador y los tres niveles, que van con el visto.

## En varios apartados

Pidió verlo en varias partes antes de decidir (Carlos Mario, 2026-12-30). **Falta que escoja dónde va.** Muestra: [de día](varios-dia.jpg), [de noche](varios-noche.jpg) y [en las secciones](varios-secciones.jpg). Es solo una muestra ([estilos](muestra-varios-apartados.css)); la app no cambió.

- **Recomendado:** lomas y luz dorada donde se toca o se escoge: Primera impresión, Registrar, Buscar y ventanas. Las secciones siguen en verde muy claro ([ADR 360](../../DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md)): con lomas el fondo compite con sus colores, y el contraste del texto suelto de Día a día baja de 11 a 8,5.
- **De noche, en Registrar:** Retiré, Presté y A mano se pierden sobre el gris piedra. Antes de usarlo, sus dibujos necesitan un tono más claro.

# Changelog - Finko Claude

> Revisado: 2026-12-01.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).
Versiones en [Semantic Versioning](https://semver.org/lang/es/).

> Este archivo es la **memoria** del proyecto. Cuando una tarea/fase se cierra, se borra su tarjeta de [`BOARD.md`](BOARD.md) y se agrega aquí.
> Solo conserva el **mes corriente**; los meses anteriores viven en [`docs/changelog/`](changelog/).

---

## Mes corriente (2026-12)

### feat(gastos): GAS.20a, el papel crece y se recoge · 2026-12-01

[ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md) D2, D3 y D8, página "Propuesta 3: toda la sección Gastos" del lienzo "Finko · Formularios de deuda"; cambia el D4 del [ADR 208](DECISIONS/208-papel-y-teclado.md). Fichas: [`contexto/captura.md`](contexto/captura.md) y [`contexto/deudas.md`](contexto/deudas.md). SW v875.

- **El papel crece con lo que respondes** (`ui/preguntas.js`, modo `data-papel`): un renglón se ve si es el de ahora o si ya tiene respuesta; lo que falta va en una sola línea al final ("Falta cuánto le debes y cómo le pagas"), sin renglones punteados. Las partes sin renglones a la vista se esconden y los cortes solo van entre partes que se ven.
- **Si no cabe, se recoge**: con el control alto o la pantalla baja, el papel pasa a una tira con la teja, la cifra (o quién es) y lo que falta; tocarla abre el papel entero con "Sigues en ¿Cuánto le debes?" abajo, que la vuelve a recoger. Con la tira se desliza el teclado, con un desvanecido. A 393 x 873 la deuda no la necesita; a 320 x 568, sí.
- **Cada operación, su color** (`data-papel-color`, `--fk-papel-ahora`): tokens coral, índigo y girasol para las rebanadas que siguen; sin el atributo, frambuesa.
- **Deudas**: sus renglones dicen qué falta (`data-papel-falta`); "¿Quién es para ti?" en tres columnas (dos bajo 360 px).
- `pnpm capturas <carpeta> a,b` saca solo esas pantallas y `FK_VIEWPORT=320x568` las saca en otro tamaño.
- **El CHANGELOG rota**: noviembre cerró; sus últimas entradas entraron a `changelog/2026-11.md` y las que estaban ahí pasaron a `2026-11-c.md`.
- De paso, cuatro unitarias y ocho E2E dependían del día y fallaban el 1 de diciembre, también en `main`: la tendencia de Análisis con gastos del día 2 (pasan al 1), "cruza el año" con trece meses (pasa a doce), el compromiso cumplido que en diciembre nombra el año, los chips de vencimiento con un día pasado que no existe el 1 y el 2 (se saltan), la semilla de Movimientos sin el pago del 24 antes del 24 (se adelanta a hoy), un fijo creado en enero que el 1 salía vencido (se crea hoy), el límite de Transporte con el gasto de ayer en otro mes (hoy, el 1) y dos de desplazamiento con los 24 gastos del mes plegados en un día (se saltan hasta el 8).
- Pruebas: unitarias del motor (`faltaEnPalabras`, lo que se ve, los cortes, la tira y "Sigues en") y E2E de la tira a 320 x 568 en `formularios-deuda.test.js`. Unitarias 6598/6598 (2 saltadas por la fecha), E2E 671/676 con `--workers=2`, 5 saltadas por la fecha.

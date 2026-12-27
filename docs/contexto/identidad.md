# Ficha de contexto: Identidad visual v3 y Tino en el adulto

> Revisado: 2026-12-27 (TIN.3).

> El lenguaje visual de la app (paleta del isotipo, tipografía, forma, profundidad, banda de marca, tarjetas de identidad, barra de abajo) y Tino en la app del adulto (vacíos, bienvenida, explicación, celebraciones). Nace partida de [`sistema-visual.md`](sistema-visual.md), que estaba en su techo de 40 KB: allá sigue el color por sección, las tejas de marca y la navegación. Reglas de uso en [`README.md`](README.md).
>
> **Qué NO buscar acá:** los valores exactos de los tokens (en `styles/tokens.css`); el Tino del niño (en [`nino.md`](nino.md), sprite del ADR 095); el cálculo de los logros (en [`logros.md`](logros.md)).

---

## La capa de identidad

- **Objetivo**          : que Finko se vea como una app financiera actual y con marca propia sin tocar maquetación, lógica ni datos ([ADR 127](../DECISIONS/127-identidad-bosque-y-sol.md)).
- **Estado actual**     : estable. Aplicada a toda la app del adulto en los dos temas y los dos anchos; el niño conserva su diseño.
- **Verificado contra** : copia de trabajo sobre `c87cc03` (2026-11-05), sin commit todavía.

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Paleta de marca, tinta y capas de la tarjeta de identidad | `styles/tokens.css` | `--fk-brand-*`, `--fk-hero-*`, `--fk-grad-bosque` | ~10 |
| Lienzo, acción y sombras del tema claro | `styles/themes.css` | `body.light-theme` | ~7 |
| Fuente display y alias de cifras | `styles/tokens.css` | `--fk-font-display`, `--fk-font-mono` | ~210 |
| `@font-face` de Plus Jakarta Sans e import de la capa | `styles/main.css` | `layer(identidad)` | ~30 |
| Receta visual de cada componente (13 apartados) | `styles/identidad.css` | índice en su cabecera | 1 |
| Tarjeta de identidad (5 heroes) | `styles/identidad.css` | `.hero-gastos, .hero-compromisos, ...` | ~230 |
| Banda de marca de Inicio (móvil y escritorio) | `styles/identidad.css` | `#sec-dash .perfil-inicio`, `.banda-inicio` | ~330 |
| Barra de abajo y la moneda ([ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md)) | `styles/aspecto.css`, sección 4 | `.sidebar .nav-item__fab` | |

**Riesgos**

- La capa gana a `responsive` por orden de capas, no por especificidad: una regla nueva de `responsive.css` que pelee con la identidad pierde aunque sea más específica. Se corrige acá, no subiendo especificidad allá.
- La tarjeta de identidad redefine los tokens de texto y superficie para sus hijos: una pieza nueva dentro de un hero hereda blanco sobre color. Si debe verse como tarjeta normal, va fuera del hero.
- El primario del encabezado sigue tonal (ADR 106 D4) por una regla explícita de la capa; un primario nuevo en un encabezado entra a esa lista.

**Cambios realizados**

- 2026-11-05 ADR 127: identidad v3 "Bosque y sol".
- 2026-12-04 ORI.1g ([ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D7): Día a día, Deudas, Fijos y Límites piden `anota`, `separa`, `factura` y `ataja`; sale `paraguas`.

**Cambios pendientes**

- Las pantallas de arranque de iOS (`assets/splash/`) siguen con el fondo `#101218`: regenerarlas con `scripts/gen-splash.py` y el fondo nuevo.

---

## Tino en la app del adulto

- **Objetivo**          : que Tino acompañe donde suma (vacíos, bienvenida, explicación, celebración) con su dibujo original, nunca redibujado: la app le suma luz, volumen y pelo ([ADR 325](../DECISIONS/325-tino-con-luz-volumen-y-pelaje.md)).
- **Estado actual**     : estable. ORI.2a trajo seis poses de lugar; faltan cinco (ORI.2b).
- **Verificado contra** : TIN.2 (2026-12-27, SW v1109). Antes: TIN.1 (2026-12-16): `.tino-sol` en `styles/identidad.css` y `htmlTinoSol` (`infra/ilustraciones.js`). Antes: ORI.2a (2026-12-05), capturas de los seis vacíos a 393 px, a 360 px con la letra al 115 % y a 320 px al 130 %.

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Los veinte dibujos originales (más la hamaca) | `assets/tino/` | `tino-<pose>.svg` | - |
| La imagen que muestra la app, sacada de cada SVG (ADR 325) | `scripts/tino.mjs`, `scripts/tino-luz.py` | `tino-<pose>.webp` | - |
| Tino sobre su sol (HTML) | `modules/infra/ilustraciones.js` | `htmlTinoSol()`, `TINO_ORIGINAL` | ~86 |
| Encaje de los dibujos anchos | `modules/infra/ilustraciones.js` | `encajeTinoSol()` | ~138 |
| Pose por sección del vacío | `modules/ui/proposito.js` | `TINO_POR_SECCION` | ~80 |
| Poses pedidas que aún no llegan (ADR 215 D7, ORI.2b: `fantasma`, `sorpresa`, `sorpresa-cabeza`, `grafica`) | `modules/infra/ilustraciones.js` | `POSE_TINO_INTERINA`: cada lugar pide su pose por nombre y se pinta la interina | - |
| "¿Cómo salir más rápido?" | `modules/dominio/compromisos/views/estrategia.js` | `plan-salida__tino`, `estrategia-card__tino` | ~110 |
| Movimientos vacío y sin resultados | `modules/dominio/movimientos/view.js` | `empty-state__tino` | ~560 |
| "Nada que atender hoy" | `modules/ui/atencion-hoy.js` | `atencion-hoy__tino` | ~441 |
| Bienvenida del usuario nuevo | `index.html` | `.hero-guia__bienvenida` | ~710 |
| Paso del nombre del onboarding (ADR 130 y 324) | `modules/ui/onboarding.js` | `htmlPasoNombre()`, `.pu__tino` | ~188 |
| Tino asomado por encima de una hoja (ADR 332) | `styles/identidad.css` | `.tino-asomado`; `tino: true` en `htmlMiniHoja()` | - |
| Novedades tras actualizar y su catálogo (ADR 130) | `modules/ui/novedades.js`, `modules/core/constants.js` | `.modal--novedades`, `NOVEDADES_POR_VERSION` | ~44, ~991 |
| Explicación de la distribución | `modules/dominio/tesoreria/views/distribucion.js` | `distribuir-card__tino` | ~985 |
| Hitos, foto y comparación | `modules/ui/celebraciones.js` | `HITOS`, `fotoHitos()`, `hitosNuevos()` | ~40 |
| Aviso con Tino | `modules/ui/toast.js` | `mostrarToast({ tino })` | ~45 |
| Arranque | `modules/ui/bootstrap.js` | `initCelebraciones()` antes de `initLogros()` | ~145 |

**Recursos**: clases `.tino-sol`, `.tino-sol--ancho`, `.tino-sol__img`, `.banner-proposito__tino`, `.fk-toast--tino` (`styles/identidad.css`); tokens `--fk-brand-crema` y `--fk-brand-girasol` (el sol).

**Dependencias y relaciones**: `celebraciones.js` escucha `state:change` y `perfil:cambio`; lee `S.logros`, que llena `dominio/logros` en silencio (ADR 101 D3). Revisa un cuadro después del cambio para que `initLogros` ya haya guardado el logro. Nunca corre con el perfil del niño activo (`esPerfilNino()`).

**Riesgos**

- Un aviso con Tino vive 7 s sobre la barra: una prueba E2E que toque algo en esa franja justo después de crear el primer ingreso, la primera reserva, el primer límite o la primera meta puede chocar con él.
- Una descarga de la nube que traiga un solo ingreso a un teléfono sin ingresos se celebra como primer ingreso: es el único caso que la regla "de 0 a exactamente 1" no distingue.
- Un SVG con la mesa de trabajo más grande que el dibujo sale diminuto en el sol: antes de sumarlo, medir su caja (`getBBox()` del `<svg>`) contra el `viewBox`. Los originales la llenan entera; `tino-factura.svg` llegó al 21 % y se le ajustó solo el `viewBox`.
- Desde que el catálogo de novedades tiene entradas (ADR 130 D3), un estado guardado con `_version` 32 o más y un `config` sin `ultimaVersionVista` abre el modal al arrancar: la migración v32 solo rellena ese campo por debajo de la 32. Una semilla E2E así taparía los clics; las de hoy van por debajo o sin `_version`.

**Cambios realizados**

- 2026-12-27 TIN.3 (ADR 328): Tino asomado detrás del cuadro en los vacíos del teléfono (`.tino-detras`).
- 2026-12-27 TIN.2 (ADR 325): Tino con luz, volumen y pelaje; el niño usa las mismas imágenes.
- 2026-12-16 TIN.1 ([ADR 220](../DECISIONS/220-tino-sin-fondo.md)): Tino sin su sol crema en toda la app, a lo ancho de su caja; se van `.tino-sol--libre` y `encajeTinoSol`.
- 2026-11-05 ADR 127 D6 y D9: Tino en vacíos, bienvenida, distribución y celebraciones.
- 2026-11-05 ADR 129: las ocho poses de la ronda 2, cada una en su vacío o aviso; los dibujos anchos caben en el sol con `encajeTinoSol()`.
- 2026-11-05 ADR 130: Tino en el paso del nombre del onboarding y en las novedades; primera entrada del catálogo (672).
- 2026-12-05 ORI.2a ([ADR 215](../DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D7): llegan `anota`, `ataja`, `separa`, `factura`, `frasco` y `cuenta`; salen de las interinas.

**Cambios pendientes**

- Ninguno técnico. Una pose nueva entra como archivo en `assets/tino/`, una entrada en `TINO_ORIGINAL` (el test compara su `viewBox`) y la línea de su `.webp` en el Service Worker, después de `node scripts/tino.mjs <pose>`.

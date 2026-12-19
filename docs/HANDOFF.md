# HANDOFF - Finko Claude

> Este archivo responde **una sola pregunta: dónde estamos hoy.**
> NO contiene: historia ([CHANGELOG](CHANGELOG.md)), workflow ([CLAUDE.md](../CLAUDE.md) sección 2), comandos ([README](../README.md)), runbooks ([OPERACION](OPERACION.md)), arquitectura ([ARCHITECTURE](ARCHITECTURE.md)), errores ([BUGS](BUGS.md)), identidad del producto ([CLAUDE.md](../CLAUDE.md) sección 0). Techo: 6 KB.
> Se actualiza al cerrar **cada** tarea o fase.
> Revisado: 2026-12-18. Última tarea cerrada: el PDF del informe con forma de extracto (ADR 240).

**Producción:** https://finko-brown.vercel.app - **Repositorio:** https://github.com/estebancuentas140892-star/Finko - **Versión** `v1.0.0`, rama `main`.

---

## 1. Estado técnico

| Métrica | Valor |
|---|---|
| Tests unitarios + integración | 7394/7394 (2026-12-18) |
| Tests E2E | 990/991 (2026-12-18); falla "deslizar la hoja hacia abajo la cierra" de `movil-mv2.test.js`, también en `main`; `nube`, `ahorro-inversion`, `distribucion-*` y `registrar-distribucion` tienen intermitentes. **Compuerta** desde el 2026-07-30 |
| Schema version (`localStorage`) | v60 (tasas reparadas, GAS.14a) |
| Lighthouse | 100 en Performance, Accessibility, Best Practices y SEO (producción, 2026-11-15) |
| Cobertura lógica | 99,6 % líneas |
| `onclick` / `window.X` en módulos | 0 / 0. `style=""` es 0 en HTML estático, no en el HTML que generan los módulos (29 usos) |
| Errores abiertos | **0** (BUG-027 cerrado el 2026-11-15). Detalle: [`BUGS.md`](BUGS.md) |

---

## 2. Últimas 5 tareas cerradas

**ADR 240 - el PDF del informe con forma de extracto, 2026-12-18**
El PDF de "Tu informe" con forma de extracto, también por mes desde Movimientos ([ADR 240](DECISIONS/240-el-pdf-del-informe-con-forma-de-extracto.md)). SW v969.

**LEC.7 - lo entregado y el cambio, 2026-12-18**
El recibo dice cuánto entregaste y el cambio; si quedó en otra cuenta, al guardar el gasto se ofrece pasarlo (ADR 228 D11). SW v968.

**LEC, la factura de la notaría en foto - 2026-12-18**
El total se cruza con lo entregado menos el cambio, el NIT del programa al pie ya no se toma y la mesa de la orilla se borra antes de leer. SW v967.

**MEJ.6 - recordatorios en el calendario del teléfono, 2026-12-18**
"Llevar a mi calendario" (Ajustes): los pagos del año con alarma, aun con Finko cerrada ([ADR 237](DECISIONS/237-recordatorios-en-el-calendario-del-telefono.md)). SW v964.

**ETP.1 - gastos fijos por etapas, 2026-12-18**
Pausar, reactivar y un último pago en la ficha del fijo ([ADR 236](DECISIONS/236-gastos-fijos-por-etapas.md)). Sigue ETP.2. SW v965.

**MES.1 - cada mes empieza limpio, 2026-12-18**
"Tu ingreso" muestra solo lo del mes; Gastos y la pantalla pasan solos al mes nuevo ([ADR 235](DECISIONS/235-cada-mes-empieza-limpio.md)). SW v964.

**OJO.2 - el ojo de Mis cuentas tapa en el teléfono, 2026-12-18**
El ojo del encabezado no repintaba la sección; ahora tapa saldos, ingreso a repartir y 4x1000 (ADR 166). SW v964.

**MEJ.4b - el comercio de cualquier banco, 2026-12-18**
Con el primer mensaje real: el comercio antes de "¿Dudas?", sin pasarela ni ciudad, y el gasto sale de la cuenta del banco que escribe (ADR 231). SW v964.

**MEJ.5 - tu informe en PDF y en Excel, 2026-12-18**
Un periodo en PDF o en Excel con fórmulas, desde Análisis o Ajustes ([ADR 233](DECISIONS/233-informes-en-excel-y-pdf.md)). SW v961.

**LEC.6a - leer documentos reales, 2026-12-18**
Limpiar la foto antes de leer y entender cualquier cuenta por su código o sus rótulos ([ADR 234](DECISIONS/234-leer-documentos-reales.md)). SW v963.

---

## 3. Qué sigue

- **Fase actual:** post-v1.0. **Nueva etapa de mejoras** (tarjeta MEJ en [`board/transversal.md`](board/transversal.md)): sigue MEJ.6, recordatorios; MEJ.4 se afina con mensajes reales. **Lector de recibos** (LEC): LEC.7 lee lo entregado y el cambio; sigue LEC.6b, informe final.
- **Niveles** (tarjeta NIV, [ADR 230](DECISIONS/230-niveles-de-experiencia.md)): siguen NIV.2 a NIV.5.
- **Captura guiada** ([ADR 219](DECISIONS/219-captura-guiada.md)): GUI.1 a GUI.5b, GUI.6 y GUI.7 cerradas; sigue GUI.5c (la categoría nueva de un gasto); GUI.0 y GUI.8 esperan un iPhone y el Redmi reales ([`board/transversal.md`](board/transversal.md)).
- **Un teclado para cada dato, formularios de Ahorro y dónde lo guardas** ([ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md), [216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md), [217](DECISIONS/217-donde-lo-guardas-por-entidad.md)): aplicados enteros; falta un iPhone y el Redmi al 115 %.
- **Orientación del teléfono** ([ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md)): ORI.1 entera; de ORI.2 llegaron seis dibujos de Tino y faltan cinco ([`board/transversal.md`](board/transversal.md)); falta el Redmi al 115 %.
- **Ahorro, Calendario y Análisis, Mis cuentas y Me deben** ([ADR 212](DECISIONS/212-ahorro-del-lienzo.md) a [214](DECISIONS/214-compromiso-del-fondo-en-inicio.md), [211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md), [210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md)): aplicados; falta el Redmi al 115 %.
- **Movimientos, Gastos y teléfonos** ([ADR 200](DECISIONS/200-movimientos-buscar-y-filtrar.md), [199](DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md), [198](DECISIONS/198-gastos-accesibles.md)): lienzos aplicados. Falta TalkBack, `text-scale` en el Redmi al 115 % y la isla de un iPhone instalado.
- **Gastos en el teléfono** ([ADR 182](DECISIONS/182-gastos-cada-cosa-con-su-forma-y-su-color.md)): GAS.8 cerrada; faltan poses de Tino ([`board/gastos.md`](board/gastos.md)).
- **El tablero quedó en orden de valor** ([`BOARD.md`](BOARD.md), índice). Arriba: REV.3b (la app instalada con tus datos, espera un iPhone real; ahí se verifican REV.2b y HF.3e).
- **Integraciones y valores al día** ([ADR 223](DECISIONS/223-integraciones-por-una-sola-puerta.md), [224](DECISIONS/224-valores-al-dia.md), [225](DECISIONS/225-inflacion-y-usura-al-dia.md)): etapa 1, IND.1 e IND.2 cerradas; la inflación vuelve solo si aparece una API (225 D6).
- **Iniciativa SUS** ([ADR 146](DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md), hormiga, fantasma y vampiro sin preguntarlos): SUS.1a a SUS.1c y SUS.2 cerradas ([ADR 147](DECISIONS/147-gusto-o-necesidad-hormiga-sin-adivinar.md)); sigue SUS.1d (vampiro, espera su superficie).
- **Iniciativa NUBE** ([ADR 096](DECISIONS/096-finko-en-la-nube-con-supabase.md), Aceptada): NUBE.0 a NUBE.3 cerradas en `finko-prueba`. Invitar probadores pide SMTP propio en Supabase.
- **Iniciativa APR** ([ADR 092](DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md) y [093](DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md), solo del niño desde el [ADR 101](DECISIONS/101-finko-del-adulto-decide-no-ensena.md)): APR.5b cerrada (Tino, ronda 2, [095](DECISIONS/095-tino-en-el-sprite.md)); la revisión pedagógica es trabajo externo.
- **Antes de tocar una sección:** su ficha en [`contexto/`](contexto/README.md); antes de explorar el código, [`ARCHITECTURE.md`](ARCHITECTURE.md) sección 13.

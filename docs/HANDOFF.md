# HANDOFF - Finko Claude

> Este archivo responde **una sola pregunta: dónde estamos hoy.**
> NO contiene: historia ([CHANGELOG](CHANGELOG.md)), workflow ([CLAUDE.md](../CLAUDE.md) sección 2), comandos ([README](../README.md)), runbooks ([OPERACION](OPERACION.md)), arquitectura ([ARCHITECTURE](ARCHITECTURE.md)), errores ([BUGS](BUGS.md)), identidad del producto ([CLAUDE.md](../CLAUDE.md) sección 0). Techo: 6 KB.
> Se actualiza al cerrar **cada** tarea o fase.
> Revisado: 2026-12-17. Última tarea cerrada: LEC.2, el lector de recibos, motor y hoja.

**Producción:** https://finko-brown.vercel.app - **Repositorio:** https://github.com/estebancuentas140892-star/Finko - **Versión** `v1.0.0`, rama `main`.

---

## 1. Estado técnico

| Métrica | Valor |
|---|---|
| Tests unitarios + integración | 7070/7070 (2026-12-17, MEJ.2) |
| Tests E2E | 938/939 (2026-12-17, MEJ.2); falla "deslizar la hoja hacia abajo la cierra" de `movil-mv2.test.js`, también en `main`; `nube.test.js` tiene intermitentes. **Compuerta** desde el 2026-07-30 |
| Schema version (`localStorage`) | v60 (tasas reparadas, GAS.14a) |
| Lighthouse | 100 en Performance, Accessibility, Best Practices y SEO (producción, 2026-11-15) |
| Cobertura lógica | 99,6 % líneas |
| `onclick` / `window.X` en módulos | 0 / 0. `style=""` es 0 en HTML estático, no en el HTML que generan los módulos (29 usos) |
| Errores abiertos | **0** (BUG-027 cerrado el 2026-11-15). Detalle: [`BUGS.md`](BUGS.md) |

---

## 2. Últimas 5 tareas cerradas

**LEC.2 - lector de recibos, motor y hoja, 2026-12-17**
"Escanear un recibo" en Registrar: lee fotos y PDF en el teléfono, gratis y sin nube, y muestra el texto ([ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md)). SW v950.

**MEJ.2 - primera cuenta e ingresos, 2026-12-17**
El "+" de Mis cuentas también agrega ingresos, la primera cuenta al empezar (opcional), ingresos en tres grupos sin duplicar el fijo y archivar una cuenta ([ADR 227](DECISIONS/227-primera-cuenta-e-ingresos.md)). SW v949.

**MEJ.1 - proteger tus datos y arrancar bien, 2026-12-17**
Borrar todo con ELIMINAR, respaldo y PIN, el 4x1000 con "exenta", Inicio tras 30 minutos fuera y Comparte Finko ([ADR 226](DECISIONS/226-proteger-y-arrancar-bien.md)). SW v948.

**IND.2a y 2b - inflación y usura al día, 2026-12-17**
Reabre el ADR 004 ([ADR 225](DECISIONS/225-inflacion-y-usura-al-dia.md)): la usura llega sola de datos.gov.co, en Ajustes y en la deuda; la inflación, sin API, no se muestra. Regla 12: dato anual sin API, a mano; más frecuente sin API, no va. SW v947.

**IND.1 - valores al día, 2026-12-17**
El dólar de hoy en Ajustes, "Valores al día", y el salario mínimo que sube solo en enero ([ADR 224](DECISIONS/224-valores-al-dia.md)). SW v944.

---

## 3. Qué sigue

- **Fase actual:** post-v1.0. **Nueva etapa de mejoras** (tarjeta MEJ en [`board/transversal.md`](board/transversal.md)): sigue MEJ.3, tamaño de letra y categorías. **Lector de recibos** (LEC): sigue LEC.3.
- **Captura guiada** ([ADR 219](DECISIONS/219-captura-guiada.md)): GUI.1 a GUI.5b, GUI.6 y GUI.7 cerradas; sigue GUI.5c (la categoría nueva de un gasto); GUI.0 y GUI.8 esperan un iPhone y el Redmi reales ([`board/transversal.md`](board/transversal.md)).
- **Un teclado para cada dato, formularios de Ahorro y dónde lo guardas** ([ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md), [216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md), [217](DECISIONS/217-donde-lo-guardas-por-entidad.md)): aplicados enteros; falta un iPhone y el Redmi al 115 %.
- **Orientación del teléfono** ([ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md)): ORI.1 entera; de ORI.2 llegaron seis dibujos de Tino y faltan cinco ([`board/transversal.md`](board/transversal.md)); falta el Redmi al 115 %.
- **Ahorro, Calendario y Análisis, Mis cuentas y Me deben** ([ADR 212](DECISIONS/212-ahorro-del-lienzo.md) a [214](DECISIONS/214-compromiso-del-fondo-en-inicio.md), [211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md), [210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md)): aplicados; falta el Redmi al 115 %.
- **Movimientos, Gastos y teléfonos** ([ADR 200](DECISIONS/200-movimientos-buscar-y-filtrar.md), [199](DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md), [198](DECISIONS/198-gastos-accesibles.md)): lienzos aplicados. Falta TalkBack, `text-scale` en el Redmi al 115 % y la isla de un iPhone instalado.
- **Gastos en el teléfono** ([ADR 182](DECISIONS/182-gastos-cada-cosa-con-su-forma-y-su-color.md)): GAS.8 cerrada; faltan poses de Tino ([`board/gastos.md`](board/gastos.md)).
- **El tablero quedó en orden de valor** ([`BOARD.md`](BOARD.md), índice). Arriba: REV.3b (la app instalada con tus datos, espera un iPhone real; ahí se verifican también REV.2b y HF.3e); lo demás es de prioridad baja o espera algo.
- **Integraciones y valores al día** ([ADR 223](DECISIONS/223-integraciones-por-una-sola-puerta.md), [224](DECISIONS/224-valores-al-dia.md), [225](DECISIONS/225-inflacion-y-usura-al-dia.md)): etapa 1, IND.1 e IND.2 cerradas; la inflación vuelve solo si aparece una API (225 D6).
- **Iniciativa SUS** ([ADR 146](DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md), hormiga, fantasma y vampiro sin preguntarlos): SUS.1a a SUS.1c y SUS.2 cerradas ([ADR 147](DECISIONS/147-gusto-o-necesidad-hormiga-sin-adivinar.md)); sigue SUS.1d (vampiro, espera su superficie).
- **Iniciativa NUBE** ([ADR 096](DECISIONS/096-finko-en-la-nube-con-supabase.md), Aceptada): NUBE.0 a NUBE.3 cerradas en `finko-prueba`. Invitar probadores pide SMTP propio en Supabase.
- **Iniciativa APR** ([ADR 092](DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md) y [093](DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md), solo del niño desde el [ADR 101](DECISIONS/101-finko-del-adulto-decide-no-ensena.md)): APR.5b cerrada (Tino, ronda 2, [095](DECISIONS/095-tino-en-el-sprite.md)); la revisión pedagógica es trabajo externo.
- **Antes de tocar una sección:** su ficha en [`contexto/`](contexto/README.md). Antes de explorar el código: [`ARCHITECTURE.md`](ARCHITECTURE.md) sección 13.

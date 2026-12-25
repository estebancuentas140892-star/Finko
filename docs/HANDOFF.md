# HANDOFF: dónde estamos hoy

> Revisado: 2026-12-24. Última tarea cerrada: el estilo nuevo en el teléfono (ADR 301). En curso ahora: [RELEVO](RELEVO.md).

**Para qué sirve este archivo**

- Responde **una sola pregunta: dónde está el proyecto hoy**. Se actualiza al cerrar cada tarea. Techo: 6 KB.
- No guarda historia ([CHANGELOG](CHANGELOG.md)), reglas ([CLAUDE.md](../CLAUDE.md)), comandos ([README](../README.md)), procedimientos ([OPERACION](OPERACION.md)), arquitectura ([ARCHITECTURE](ARCHITECTURE.md)) ni errores ([BUGS](BUGS.md)).

- **App publicada:** https://finko-brown.vercel.app
- **Repositorio:** https://github.com/estebancuentas140892-star/Finko
- **Versión:** `v1.0.0`, rama `main`.

---

## 1. Estado técnico

| Métrica | Valor |
|---|---|
| Tests unitarios + integración | 8707/8707 (2026-12-24) |
| Tests E2E | 1.276/1.276 y uno que no aplica después del 24 (SW v1080). `nube`, `primer-uso`, `apunte` y `distribucion-*` tienen intermitentes. **Compuerta** desde el 2026-07-30 |
| Schema version (`localStorage`) | v61 (categorías nuevas, CAT.5) |
| Lighthouse | 100 en Performance, Accessibility, Best Practices y SEO (producción, 2026-11-15) |
| Cobertura lógica | 99,6 % líneas |
| `onclick` / `window.X` en módulos | 0 / 0. `style=""` es 0 en HTML estático, no en el HTML que generan los módulos (29 usos) |
| Errores abiertos | **7** (BUG-046, 047, 052, 057, 060, 063 y 064). Detalle: [`BUGS.md`](BUGS.md) |

---

## 2. Últimas 5 tareas cerradas

**El estilo nuevo en el teléfono - 2026-12-24**
Una letra, tarjetas blancas, Inicio y Primer uso como los aprobó el usuario ([ADR 301](DECISIONS/301-el-estilo-nuevo.md)). SW v1080.

**El retiro del cajero llega a Efectivo - 2026-12-24**
Por frase o por el mensaje del banco, desde cualquier sección, y no cuenta como gasto (BUG-051). SW v1080.

**La salud no salta al empezar el mes - 2026-12-24**
Liquidez y Control salen de meses completos (BUG-044, [ADR 303](DECISIONS/303-la-salud-se-mide-con-meses-completos.md)). SW v1079.

**"Te faltan" cuenta lo que llega antes - 2026-12-24**
Va día por día y suma cada ingreso fijo desde que llega; "Puedes gastar" no cambia (BUG-041, [ADR 302](DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)). SW v1078.

**El contexto se carga solo - 2026-12-24**
Qué buscamos, capturas de lo aprobado y avances guardados ([ADR 300](DECISIONS/300-el-contexto-se-carga-solo.md)). La app no cambia.

**El banco con que se paga no es el fijo - 2026-12-24**
"Mercado con Bancolombia" ya no paga el "Seguro Bancolombia" (BUG-059, 061 y 062). SW v1077.

---

## 3. Qué sigue

- **Fase actual:** post-v1.0. **Nueva etapa de mejoras** (tarjeta MEJ en [`board/transversal.md`](board/transversal.md)): siguen MEJ.6b, MEJ.7 y MEJ.8; MEJ.4 se afina con mensajes reales. **Lector de recibos** (LEC): LEC.7 lee lo entregado y el cambio; sigue LEC.6b, informe final.
- **Niveles** (tarjeta NIV, [ADR 230](DECISIONS/230-niveles-de-experiencia.md)): siguen NIV.2d y NIV.3 a NIV.5; NIV.3 espera el diseño de Análisis.
- **Captura guiada** ([ADR 219](DECISIONS/219-captura-guiada.md)): GUI.1 a GUI.5b, GUI.6 y GUI.7 cerradas; sigue GUI.5c (la categoría nueva de un gasto); GUI.0 y GUI.8 esperan un iPhone y el Redmi reales ([`board/transversal.md`](board/transversal.md)).
- **Un teclado para cada dato, formularios de Ahorro y dónde lo guardas** ([ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md), [216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md), [217](DECISIONS/217-donde-lo-guardas-por-entidad.md)): aplicados enteros; falta un iPhone y el Redmi al 115 %.
- **Orientación del teléfono** ([ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md)): ORI.1 entera; de ORI.2 llegaron seis dibujos de Tino y faltan cinco ([`board/transversal.md`](board/transversal.md)); falta el Redmi al 115 %.
- **Ahorro, Calendario y Análisis, Mis cuentas y Me deben** ([ADR 212](DECISIONS/212-ahorro-del-lienzo.md) a [214](DECISIONS/214-compromiso-del-fondo-en-inicio.md), [211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md), [210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md)): aplicados; falta el Redmi al 115 %.
- **Movimientos, Gastos y teléfonos** ([ADR 200](DECISIONS/200-movimientos-buscar-y-filtrar.md), [199](DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md), [198](DECISIONS/198-gastos-accesibles.md)): lienzos aplicados. Falta TalkBack, `text-scale` en el Redmi al 115 % y la isla de un iPhone instalado.
- **Gastos en el teléfono** ([ADR 182](DECISIONS/182-gastos-cada-cosa-con-su-forma-y-su-color.md)): GAS.8 cerrada; faltan poses de Tino ([`board/gastos.md`](board/gastos.md)).
- **El tablero quedó en orden de valor** ([`BOARD.md`](BOARD.md), índice). Arriba: REV.3b (la app instalada con tus datos, espera un iPhone real; ahí se verifican REV.2b y HF.3e).
- **Integraciones y valores al día** ([ADR 223](DECISIONS/223-integraciones-por-una-sola-puerta.md), [224](DECISIONS/224-valores-al-dia.md), [225](DECISIONS/225-inflacion-y-usura-al-dia.md)): etapa 1, IND.1 e IND.2 cerradas; la inflación vuelve solo si aparece una API (225 D6); el IPC del arriendo va a mano cada enero (E.2-2027).
- **Iniciativa SUS** ([ADR 146](DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md), hormiga, fantasma y vampiro sin preguntarlos): SUS.1a a SUS.1c y SUS.2 cerradas ([ADR 147](DECISIONS/147-gusto-o-necesidad-hormiga-sin-adivinar.md)); sigue SUS.1d (vampiro, espera su superficie).
- **Iniciativa NUBE** ([ADR 096](DECISIONS/096-finko-en-la-nube-con-supabase.md), Aceptada): NUBE.0 a NUBE.3 cerradas en `finko-prueba`. Invitar probadores pide SMTP propio en Supabase.
- **Iniciativa APR** ([ADR 092](DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md) y [093](DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md), solo del niño desde el [ADR 101](DECISIONS/101-finko-del-adulto-decide-no-ensena.md)): APR.5b cerrada (Tino, ronda 2, [095](DECISIONS/095-tino-en-el-sprite.md)); la revisión pedagógica es trabajo externo.
- **Antes de tocar una sección:** su ficha en [`contexto/`](contexto/README.md); antes de explorar el código, [`ARCHITECTURE.md`](ARCHITECTURE.md) sección 13.

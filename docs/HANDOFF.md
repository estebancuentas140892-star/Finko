# HANDOFF: dónde estamos hoy

> Revisado: 2026-12-27. Última tarea cerrada: "Qué bueno verte" en una ventana. En curso ahora: [RELEVO](RELEVO.md).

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
| Tests unitarios + integración | 9142/9142 (2026-12-27, SW v1120) |
| Tests E2E | 1.359/1.359 y uno que no aplica después del 24 (SW v1114). `nube`, `primer-uso`, `apunte`, `escaner` (CSP) y `distribucion-*` tienen intermitentes. **Compuerta** desde el 2026-07-30 |
| Schema version (`localStorage`) | v62 (Moto aparte de Carro, ICO.2) |
| Lighthouse | 100 en Performance, Accessibility, Best Practices y SEO (producción, 2026-11-15) |
| Cobertura lógica | 99,6 % líneas |
| `onclick` / `window.X` en módulos | 0 / 0. `style=""` es 0 en HTML estático, no en el HTML que generan los módulos (29 usos) |
| Errores abiertos | **5** (BUG-052, 060, 063, 065 y 068). Detalle: [`BUGS.md`](BUGS.md) |

---

## 2. Últimas 5 tareas cerradas

**"Qué bueno verte" en una ventana - 2026-12-27**
Recibe a quien vuelve tras cinco días ([ADR 337](DECISIONS/337-que-bueno-verte-en-una-ventana.md)). SW v1120.

**Tino en Buscar y en el lector - 2026-12-27**
Cuatro dibujos más ([ADR 336](DECISIONS/336-tino-en-buscar-y-en-el-lector.md)). SW v1118.

**Arriba, sin nombre y en placa - 2026-12-27**
Las pestañas con filo dorado, el ojo junto al valor ([ADR 335](DECISIONS/335-arriba-sin-nombre-y-en-placa.md)). SW v1119.

**Tino en Buscar y en el lector - 2026-12-27**
Cuatro dibujos más ([ADR 336](DECISIONS/336-tino-en-buscar-y-en-el-lector.md)). SW v1118.

**Cinco dibujos nuevos de Tino - 2026-12-27**
Cinco dibujos a la medida de su espacio ([ADR 332](DECISIONS/332-tino-asomado-en-las-hojas.md)). SW v1117.

**Los grupos de Inicio en metal - 2026-12-27**
Urgente, Pendientes y Consejos, como los cuadros de Día a día ([ADR 333](DECISIONS/333-los-grupos-de-inicio-en-metal.md)). En Deudas ya no se agrega la tarjeta ([ADR 334](DECISIONS/334-la-tarjeta-no-se-agrega-en-deudas.md)). SW v1116.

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

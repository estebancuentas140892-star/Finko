# HANDOFF: dónde estamos hoy

> Revisado: 2026-12-16. Última tarea cerrada: ORD.2, documentos fáciles de leer.

**Para qué sirve este archivo**

- Responde **una sola pregunta: dónde está el proyecto hoy**. Se actualiza al cerrar cada tarea. Techo: 6 KB.
- No guarda historia ([CHANGELOG](CHANGELOG.md)), reglas ([CLAUDE.md](../CLAUDE.md)), comandos ([README](../README.md)), procedimientos ([OPERACION](OPERACION.md)) ni errores ([BUGS](BUGS.md)).

- **App publicada:** https://finko-brown.vercel.app
- **Repositorio:** https://github.com/estebancuentas140892-star/Finko
- **Versión:** `v1.0.0`, rama `main`.

---

## 1. Estado técnico

| Métrica | Valor |
|---|---|
| Tests unitarios + integración | 6944/6944 (2026-12-16, ORD.1: salen 100 del código retirado) |
| Tests E2E | 914/915 (2026-12-16, ORD.1); falla "deslizar la hoja hacia abajo la cierra" de `movil-mv2.test.js`, también en `main`; "dos dispositivos abiertos" de `nube.test.js` es intermitente. **Compuerta** desde el 2026-07-30 |
| Schema version (`localStorage`) | v60 (tasas reparadas, GAS.14a) |
| Lighthouse | 100 en Performance, Accessibility, Best Practices y SEO (producción, 2026-11-15) |
| Cobertura lógica | 99,6 % líneas |
| `onclick` / `window.X` en módulos | 0 / 0. `style=""` es 0 en HTML estático, no en el HTML que generan los módulos (29 usos) |
| Errores abiertos | **0** (BUG-027 cerrado el 2026-11-15). Detalle: [`BUGS.md`](BUGS.md) |

---

## 2. Últimas 5 tareas cerradas

**ORD.2 - documentos fáciles de leer, 2026-12-16**
Los documentos de entrada abren con "Para qué sirve", con pasos numerados, tablas y viñetas; la regla queda en `CLAUDE.md` sección 6.

**ORD.1 - orden del repositorio, 2026-12-16**
Guías para encontrar información ([`README.md`](README.md) de docs, índice de ADR y del historial por mes); fuera los archivos y el código que nada cargaba (accesos rápidos, franja de Inicio, vitrina de logros, resumen semanal). SW v942.

**MON.1 - gastos fijos en cualquier moneda, 2026-12-16**
Reemplaza USD.1 y USD.2: cualquier moneda con la tasa del día (TRM para el dólar) y "¿Cuánto te cobraron?" al pagar, que guarda lo real aparte de lo estimado ([ADR 222](DECISIONS/222-gastos-en-cualquier-moneda.md)). SW v941.

**CEN.1 - "Mostrar centavos", 2026-12-16**
Configuración trae la opción: los valores con centavos los dicen ("$5.000,60") y el teclado de Finko escribe la coma ([ADR 221](DECISIONS/221-mostrar-centavos.md)). SW v940.

**REC.1 - sugerir pasar a fijos lo que se repite, 2026-12-16**
Día a día (teléfono) trae "¿Es un gasto fijo?" para el mismo valor cada quincena o cada mes. SW v937.

---

## 3. Qué sigue

**Fase actual:** post-v1.0, mantenimiento y mejoras por sección.

**Lo primero del [tablero](BOARD.md)**

1. **REV.3b:** la app instalada con tus datos. Espera un iPhone real (ahí se verifican también REV.2b y HF.3e).
2. **GUI.5c:** la categoría nueva de un gasto ([ADR 219](DECISIONS/219-captura-guiada.md), Captura guiada).
3. **ORI.2:** faltan 5 de los 11 dibujos de Tino ([`board/transversal.md`](board/transversal.md)).

**Esperan un teléfono real** (un iPhone y el Redmi al 115 %)

- Captura guiada: GUI.0 y GUI.8.
- Teclado, formularios de Ahorro y dónde lo guardas (ADR 216 a 218).
- Orientación (ADR 215); Ahorro, Calendario, Análisis, Mis cuentas y Me deben (ADR 210 a 214).
- Movimientos, Gastos y teléfonos (ADR 198 a 200), más TalkBack y la isla del iPhone.

**Iniciativas abiertas**

| Iniciativa | Qué falta |
|---|---|
| SUS ([ADR 146](DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md)) | SUS.1d (vampiro): espera su superficie |
| NUBE ([ADR 096](DECISIONS/096-finko-en-la-nube-con-supabase.md)) | Invitar probadores pide SMTP propio en Supabase; bancos en NUBE.4, "no iniciar" |
| APR ([ADR 092](DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md), solo el niño) | La revisión pedagógica, que es trabajo externo |
| GAS.8 ([ADR 182](DECISIONS/182-gastos-cada-cosa-con-su-forma-y-su-color.md)) | Poses de Tino ([`board/gastos.md`](board/gastos.md)) |

**Antes de tocar algo**

- Una sección: su ficha en [`contexto/`](contexto/README.md).
- El código: [`ARCHITECTURE.md`](ARCHITECTURE.md), sección 13.

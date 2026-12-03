# HANDOFF - Finko Claude

> Este archivo responde **una sola pregunta: dónde estamos hoy.**
> NO contiene: historia ([CHANGELOG](CHANGELOG.md)), workflow ([CLAUDE.md](../CLAUDE.md) sección 2), comandos ([README](../README.md)), runbooks ([OPERACION](OPERACION.md)), arquitectura ([ARCHITECTURE](ARCHITECTURE.md)), errores ([BUGS](BUGS.md)), identidad del producto ([CLAUDE.md](../CLAUDE.md) sección 0). Techo: 6 KB.
> Se actualiza al cerrar **cada** tarea o fase.
> Revisado: 2026-12-03. Última tarea cerrada: CYA.2a, Tus gastos del lienzo en el teléfono.

**Producción:** https://finko-brown.vercel.app - **Repositorio:** https://github.com/estebancuentas140892-star/Finko - **Versión** `v1.0.0`, rama `main`.

---

## 1. Estado técnico

| Métrica | Valor |
|---|---|
| Tests unitarios + integración | 6668/6668 (2026-12-03, CYA.2a) |
| Tests E2E | 713/713 (2 saltadas) (2026-12-03, CYA.2a, `--workers=2`); "dos dispositivos abiertos" de `nube.test.js` es intermitente. **Compuerta** desde el 2026-07-30 |
| Schema version (`localStorage`) | v60 (tasas reparadas, GAS.14a) |
| Lighthouse | 100 en Performance, Accessibility, Best Practices y SEO (producción, 2026-11-15; la primera corrida en frío da 91) |
| Cobertura lógica | 99,6 % líneas |
| `onclick` / `window.X` en módulos | 0 / 0. `style=""` es 0 en HTML estático, no en el HTML que generan los módulos (29 usos) |
| Errores abiertos | **0** (BUG-027 cerrado el 2026-11-15). Detalle: [`BUGS.md`](BUGS.md) |

---

## 2. Últimas 5 tareas cerradas

**CYA.2a - Tus gastos del lienzo en el teléfono, 2026-12-03**
El periodo en una fila con su hoja, el total en el bosque con gráficas que se consultan, "Otras N" en su sitio, el primer mes y los vacíos ([ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D10 a D14). SW v891.

**CYA.1 - el Calendario del teléfono en el lienzo, 2026-12-03**
La banda del mes, el mes con marcas, la agenda partida por tu ingreso y el día como hoja de taco ([ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D1 a D9). SW v890.

**MCD.1i - "Me pagó" en el talón, 2026-12-02**
El talón baja con lo que te paga y dice qué queda; "Entra a" con lo que tendrá la cuenta; cierra MCD.1 ([ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D12). SW v889.

**MCD.1h - registrar un préstamo en el vale, 2026-12-02**
A quién, cuánto y de dónde salió; el vale se arma con su talón y lo opcional va al final ([ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D11). SW v888.

**MCD.1g - el vale del préstamo, 2026-12-02**
El cuerpo con lo prestado y lo pactado, el talón con lo que falta y cada pago; pagado, en verde con su sello; borrar dice qué vuelve a cada cuenta ([ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md) D10). SW v887.

---

## 3. Qué sigue

- **Calendario y Análisis en el teléfono** ([ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md)): CYA.1 (el Calendario) y CYA.2a (Tus gastos) aplicadas; siguen CYA.2b (el detalle de una categoría) y CYA.2c (Tu situación).
- **Mis cuentas y Me deben en papel** ([ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md), MCD.1): aplicada entera (MCD.1a a 1i, 2026-12-02), las dos secciones en el teléfono. Falta probarla en el Redmi con la letra al 115 %.
- **Cada dato en su sitio** ([ADR 202](DECISIONS/202-cada-dato-en-su-sitio.md), [203](DECISIONS/203-lo-esencial-en-la-fila-el-resto-en-la-factura.md)): SIT.1 y SIT.2 aplicadas enteras; Movimientos ya usa la fila de Día a día en el teléfono ([ADR 204](DECISIONS/204-movimientos-con-la-fila-de-dia-a-dia.md)).
- **Movimientos, Gastos y teléfonos** ([ADR 200](DECISIONS/200-movimientos-buscar-y-filtrar.md), [199](DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md), [198](DECISIONS/198-gastos-accesibles.md)): lienzos aplicados. Falta TalkBack, `text-scale` en el Redmi al 115 % y la isla de un iPhone instalado.
- **Gastos en el teléfono** ([ADR 182](DECISIONS/182-gastos-cada-cosa-con-su-forma-y-su-color.md)): GAS.8a a 8h cerradas; faltan las poses de Tino que entrega Esteban ([`board/gastos.md`](board/gastos.md)).
- **El tablero quedó en orden de valor** ([`BOARD.md`](BOARD.md), índice). Arriba: REV.3b (la app instalada con tus datos y la versión publicada, espera una prueba en un iPhone real; ahí se verifica también el campo sobre el teclado de REV.2b, y el número del ícono y los accesos directos de HF.3e); lo demás es de prioridad baja o espera algo. Lo que salió y por qué: [ADR 138](DECISIONS/138-la-poda-del-tablero-del-13-de-noviembre.md).
- **Iniciativa HF** ([ADR 091](DECISIONS/091-un-hecho-financiero-se-informa-una-vez.md)): HF.1b, HF.1d y HF.3e cerradas ([ADR 139](DECISIONS/139-la-naturaleza-de-un-gasto.md), [143](DECISIONS/143-todo-cambio-de-saldo-deja-registro.md), [144](DECISIONS/144-lo-que-finko-muestra-fuera-de-la-app.md)); HF.1c, HF.2a y HF.2b cerradas: la iniciativa queda sin tarjetas. Conectar el banco vive en NUBE.4, "no iniciar".
- **Iniciativa SUS** ([ADR 146](DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md), hormiga, fantasma y vampiro sin preguntarlos): SUS.1a a SUS.1c y SUS.2 (2a a 2d) cerradas ([ADR 147](DECISIONS/147-gusto-o-necesidad-hormiga-sin-adivinar.md): hormiga es lo pequeño que es un gusto); sigue SUS.1d (vampiro, espera su superficie).
- **Iniciativa NUBE** ([ADR 096](DECISIONS/096-finko-en-la-nube-con-supabase.md), Aceptada): NUBE.0 a NUBE.3 cerradas en `finko-prueba`. Invitar probadores pide SMTP propio en Supabase.
- **Iniciativa APR** ([ADR 092](DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md) y [093](DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md), solo del niño desde el [ADR 101](DECISIONS/101-finko-del-adulto-decide-no-ensena.md)): APR.5b cerrada (Tino, ronda 2, [095](DECISIONS/095-tino-en-el-sprite.md)); la revisión pedagógica es trabajo externo.
- **Fase actual:** post-v1.0, mantenimiento y mejoras por sección.
- **Antes de tocar una sección:** su ficha en [`contexto/`](contexto/README.md). Antes de explorar el código: [`ARCHITECTURE.md`](ARCHITECTURE.md) sección 13.

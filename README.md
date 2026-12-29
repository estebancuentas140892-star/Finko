# Finko - Tu dinero, tu control

> Revisado: 2026-12-29.

Finko es una app (PWA) para organizar el dinero personal en Colombia.

- **Funciona sin internet** después de la primera carga.
- **Tus datos viven en tu teléfono.** No hace falta crear una cuenta, y no hay rastreo. Con internet, la foto de un recibo se lee con IA ([ADR 241](docs/DECISIONS/241-leer-recibos-con-ia-abierta.md)).
- **Nube opcional:** con una cuenta, lo tuyo se guarda también en Supabase y se ve en tus otros dispositivos ([ADR 096](docs/DECISIONS/096-finko-en-la-nube-con-supabase.md)). Cualquiera puede crearla; la app la marca "Prueba".
- **Versión:** `v1.0.0`, publicada en https://finko-brown.vercel.app

---

## 1. Qué hace

**Día a día**
- Registra ingresos, gastos y gastos fijos (los fijos, también en otra moneda).
- Administra cuentas bancarias, efectivo y el reparto del ingreso ("Distribuir mi ingreso").

**Deudas**
- Ordena las deudas con las estrategias Avalancha y Bola de Nieve.
- Simula renegociar o consolidar.

**Ahorro**
- Metas, reservas para gastos que se ven venir, fondo de emergencia e inversiones.
- Calculadoras de CDT, crédito, interés compuesto y regla del 72.

**Análisis**
- Salud financiera, patrimonio, alertas y límites de gasto.
- Usa la normativa colombiana: salario mínimo (SMMLV), UVT y 4x1000 (GMF).

---

## 2. Cómo abrir la app en tu computador

1. Abre una terminal en la carpeta del proyecto.
2. Arranca un servidor local, con una de estas dos opciones:
   ```bash
   python -m http.server 8080   # opción 1: con Python
   npx serve .                  # opción 2: con Node
   ```
3. Entra a http://localhost:8080 en el navegador.

> **Importante:** no abras `index.html` con doble clic. La app usa módulos de JavaScript que solo cargan desde un servidor.

---

## 3. Comandos de desarrollo

El proyecto usa **pnpm**. El porqué está en [`docs/SECURITY.md`](docs/SECURITY.md). Primero, una sola vez:

```bash
pnpm install          # instala las herramientas y activa la revisión de cada commit
pnpm run relevo       # en qué sección vamos, qué hace cada cuenta y qué quedó a medias
```

**Pruebas**

| Comando | Qué hace |
|---|---|
| `pnpm test` | Corre las pruebas unitarias (Vitest) |
| `pnpm run test:watch` | Las repite cada vez que guardas un cambio |
| `pnpm run coverage` | Mide la cobertura (meta: 90 % en la lógica) |
| `pnpm run e2e:check` | Dice si tu cambio obliga a correr las pruebas de punta a punta |
| `pnpm run test:e2e` | Corre las pruebas de punta a punta (Playwright) y, si pasan, deja el sello que pide el commit |
| `pnpm run test:e2e:ui` | Lo mismo, con el inspector visual |

**Calidad y rendimiento**

| Comando | Qué hace |
|---|---|
| `pnpm run al-dia` | Dice qué documentos nombran lo que cambiaste y se quedaron atrás, qué enlaces están rotos y qué archivo pasó su techo |
| `pnpm run sin-uso` | Dice qué quedó en el código sin que la app lo use. Con `--todo`, también lo que ya sobraba |
| `pnpm run lint` | Revisa el código con ESLint |
| `pnpm run format` | Da formato a los archivos con Prettier |
| `pnpm run lighthouse` | Auditoría Lighthouse (necesita el servidor en el puerto 8080). El reporte queda en `coverage/lighthouse-report.html` |
| `pnpm perf` | Mide el rendimiento y lo compara con [`scripts/perf/BASELINE.md`](scripts/perf/BASELINE.md) |
| `pnpm perf:fluidez` | Mide la fluidez en un teléfono simulado (toques, scroll y arranque). Con `--trazas <carpeta>` guarda las trazas para DevTools |

**Otros**

| Comando | Qué hace |
|---|---|
| `pnpm run serve` | Arranca el servidor local en http://localhost:8080 |
| `pnpm run publicado` | Sirve la app tal como la recibe el teléfono: la versión armada en `dist/` ([ADR 294](docs/DECISIONS/294-los-archivos-se-juntan-al-publicar.md)) |
| `pnpm capturas` | Rehace las capturas de lo aprobado en [`docs/capturas/`](docs/capturas/README.md). Con una carpeta, `pnpm capturas <ruta>`, saca todas las secciones en claro y oscuro para adjuntarlas a Claude Design |
| `pnpm run lienzo <ruta> <ventana>` | Arma una página del lienzo de diseño con la app real: [cómo](docs/relevo/lienzo-al-dia.md) |

---

## 4. Dónde está la información

1. **Empieza por [`docs/README.md`](docs/README.md):** la guía de dónde buscar cada cosa.
2. **Estado de hoy:** [`docs/HANDOFF.md`](docs/HANDOFF.md).
3. **Qué falta por hacer:** [`docs/BOARD.md`](docs/BOARD.md).
4. **Reglas del proyecto** (para personas y asistentes de IA): [`CLAUDE.md`](CLAUDE.md).

---

## 5. Metas de calidad

Las cifras al día (pruebas y cobertura) están en [`docs/HANDOFF.md`](docs/HANDOFF.md), sección 1.

| Métrica | Meta |
|---|---|
| Lighthouse (rendimiento, accesibilidad, buenas prácticas y SEO) | 99 o más en los 4 |
| `onclick=""` en el HTML | 0 |
| `window.X` en los módulos | 0 |
| `style=""` en `index.html` | 1 (el contenedor oculto de los íconos, a propósito) |
| Cobertura de la lógica (`core/` y `dominio/*/logic.js`) | 90 % o más |

---

## 6. Derechos

Todos los derechos reservados. Ver el código no da permiso para copiarlo ni usarlo: [`LICENSE`](LICENSE). Lo que es de terceros conserva su licencia: [`docs/legal/licencias-de-terceros.md`](docs/legal/licencias-de-terceros.md).

# Operación: procedimientos (runbooks)

> Revisado: 2026-12-28.

**Para qué sirve este archivo**

- Reúne lo que se hace **fuera de escribir código**, como pasos que se pueden repetir.
- No guarda decisiones ([`DECISIONS/`](DECISIONS/README.md)), estado del proyecto ([`HANDOFF.md`](HANDOFF.md)) ni la lista de comandos ([`README.md`](../README.md)).

**Los 5 runbooks**

| Runbook | Cuándo se ejecuta |
|---|---|
| [1. Dominio custom en Vercel](#1-dominio-custom-en-vercel) | una vez, cuando haya dominio propio (tarjeta A.5) |
| [2. Constantes legales anuales](#2-constantes-legales-anuales-smmlv-auxilio-uvt) | cada enero (tarjeta E.2 del año) |
| [3. Bump del Service Worker](#3-bump-del-service-worker) | en cada tarea que cambie un archivo cacheado |
| [4. Harness de rendimiento](#4-harness-de-rendimiento) | antes y después de toda tarea PERF |
| [5. Hook de pre-commit: compuertas E2E y guion largo](#5-hook-de-pre-commit-compuertas-e2e-y-guion-largo) | una vez por clon, para activarlo |

---

## 1. Dominio custom en Vercel

Cambiar de `finko-brown.vercel.app` a un dominio propio. No requiere cambios de código.

**Requisitos:** dominio registrado (o querer comprarlo), acceso a la cuenta de Vercel donde está deployada la app, y acceso a los DNS del dominio si el registrador es externo.

### Opción A: comprar el dominio en Vercel (lo más simple)

Vercel gestiona DNS y renovación.

1. Vercel Dashboard → Settings → Domains → **Add Domain**.
2. Escribir el dominio deseado (ej. `finko.app`).
3. Si está disponible, Vercel ofrece comprarlo: **Buy Domain**.
4. Completar pago y datos WHOIS.
5. Vercel apunta los DNS y activa HTTPS solo.

Resultado: `https://finko.app` andando en unos 5 minutos.

### Opción B: dominio ya comprado en un registrador externo

1. Vercel Dashboard → Settings → Domains → **Add Domain** → escribir el dominio → **Add**.
2. Vercel muestra sus cuatro nameservers (`ns1` a `ns4.vercel-dns.com`).
3. En el registrador (Namecheap, GoDaddy, etc.): DNS Settings o Nameservers del dominio, reemplazar los existentes por los cuatro de Vercel y guardar.
4. Esperar. La propagación de DNS puede tardar de 24 a 48 horas. Cuando Vercel detecta los nameservers, marca el dominio como **Active**.

### Opción C: mantener el registrador y apuntar solo este dominio

1. Agregar el dominio en Vercel (paso 1 de la opción B).
2. Vercel muestra los **DNS Records** (A record, CNAME).
3. En el registrador, crear esos records a mano en vez de cambiar los nameservers.

### Después de activar

- **HTTPS es automático** (Let's Encrypt, ~5 min).
- Verificar en el navegador que el dominio nuevo se comporta igual que el `.vercel.app`.
- Opcional: en Vercel → Project → Settings, configurar que el dominio viejo redirija al nuevo.

### Costo

| Escenario | Costo |
|---|---|
| Dominio nuevo registrado en Vercel | USD 12-15 al año (típico `.app`) |
| Dominio ya comprado en otro registrador | sin costo en Vercel (solo DNS) |

### Problemas frecuentes

| Síntoma | Qué hacer |
|---|---|
| El dominio da 404 | Esperar 24 h a que propaguen los DNS y verificar los nameservers en el registrador |
| No aparece el candado de HTTPS | Suele tardar ~5 min. Si pasa mucho más, recargar el panel de Vercel |
| El dominio `.vercel.app` sigue funcionando | Es lo normal, Vercel nunca los elimina. Se puede dejar como respaldo |

### Cuidado: los datos no viajan solos al dominio nuevo

- Los datos de cada persona viven en `localStorage`, que está atado al dominio.
- Quien usaba `finko-brown.vercel.app` **no verá sus datos** en el dominio nuevo: para el navegador es otro sitio.
- Una app ya instalada sigue apuntando al dominio con el que se instaló.
- Por eso: configura la redirección del dominio viejo y avisa antes del cambio si ya hay usuarios reales.

Documentación de referencia: [dominios en Vercel](https://vercel.com/docs/concepts/projects/domains).

---

## 2. Constantes legales anuales (SMMLV, auxilio, UVT)

- Las únicas constantes que vencen son anuales: **SMMLV**, **auxilio de transporte** y **UVT** (regla 12 del ADN).
- Viven en la tabla `LEGAL_POR_ANIO` de `modules/core/constants.js`. Basta agregar la entrada del año: toda la app la toma sola.
- **Regla del usuario** ([ADR 225](DECISIONS/225-inflacion-y-usura-al-dia.md) D5): un dato anual va a mano aquí solo si no hay API. Uno más frecuente (inflación, usura, dólar) llega solo por `infra/indicadores.js` o no se muestra. Nunca una tabla ni un respaldo a mano para esos.
- No se crean exports `_20XX` sueltos. Con la entrada nueva, la app, los cálculos, los tests y el aviso de vigencia dejan de marcar "desactualizado".

**Pasos**

1. Obtener los valores oficiales con su decreto o resolución: [Mintrabajo](https://www.mintrabajo.gov.co/) para SMMLV y auxilio de transporte, [DIAN](https://www.dian.gov.co/) para la UVT.
2. En `modules/core/constants.js`, reemplazar el `<año>: null` por la entrada completa:
   ```javascript
   2027: {
     smmlv:             <valor>,
     auxilioTransporte: <valor>,
     uvt:               <valor>,
     vigenciaDesde: '2027-01-01',
     fuentes: { smmlv: '...', auxilio: '...', uvt: '...' },
   },
   ```
3. Correr la suite unitaria (`pnpm test`): incluye `tests/unit/constants.test.js`, que verifica la forma de la tabla.
4. Bumpear `CACHE_NAME` (runbook 3).
5. Commitear como `feat(E.2): cargar SMMLV + auxilio + UVT <año>` y cerrar con la skill `cerrar-tarea`.
6. Push a `main`: el deploy a producción es automático.

Es una tarea mecánica: buscar tres cifras oficiales y agregar una entrada.

**El IPC del año, para el arriendo** ([ADR 297](DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md)). Cerca del 8 de enero el [DANE](https://www.dane.gov.co/) publica el IPC de diciembre. Agregar en `IPC_ARRIENDO_POR_ANIO` la variación anual del año que terminó, como decimal (5,10 % es `0.0510`), con la fecha del boletín, y actualizar su `Revisado:`. Mientras falte, Finko dice que la espera y no calcula el tope.

---

## 3. Bump del Service Worker

**Por qué:** el Service Worker guarda los archivos en el teléfono. Si no se sube la versión, la gente **no ve el cambio** aunque la publicación haya salido bien.

1. **Cuándo:** siempre que cambie un archivo que el Service Worker guarda: `.js`, `.css`, `index.html` o `docs/legal/*.md`. La documentación interna (BOARD, CHANGELOG, fichas) **no** lo necesita.
2. **Cómo:** subir en uno el número de `CACHE_NAME` en `service-worker.js`.
3. **Después:** correr `node scripts/huellas.js` (PERF.18), que anota qué archivos cambiaron. Este paso y el anterior son lo último antes del commit.
4. **Cómo verificar:** en DevTools, Application, Service Workers debe aparecer la versión nueva. Si la app sigue mostrando lo viejo, casi siempre falta este paso.
5. **Aviso a la persona** ([ADR 097](DECISIONS/097-version-nueva-con-boton.md)): la app nunca se recarga sola; muestra el botón "Actualizar". Para contar qué hay de nuevo, agregar la entrada en `NOVEDADES_POR_VERSION` (`constants.js`) con la misma clave del `CACHE_NAME`.

Vercel no publica los archivos sueltos: publica `dist/`, que arma `scripts/publicar.js` ([ADR 294](DECISIONS/294-los-archivos-se-juntan-al-publicar.md)).

**Tope:** 100 publicaciones al día. Al llegar, Vercel suelta un cupo cada 15 minutos, más o menos (visto el 2026-12-24). Por eso una rama no crea copia de prueba si no se pide ([METODO](METODO.md), sección 8). Después de unir, mirar la versión en la app.

---

## 4. Harness de rendimiento

**El tope sí corre con `pnpm test`:** `rendimiento.test.js` falla si lo publicado pesa de más ([ADR 379](DECISIONS/379-la-app-rapida-en-cualquier-celular.md)). Primero se quita lo que sobra; se sube solo midiendo, y se dice en el PR.

Para medir hay dos herramientas, que no corren con `pnpm test`:

| Herramienta | Qué mide | Cuándo |
|---|---|---|
| `pnpm perf` | Operaciones sensibles con cada vez más datos. Compara con [`scripts/perf/BASELINE.md`](../scripts/perf/BASELINE.md) | Antes y después de toda tarea PERF |
| `pnpm perf:fluidez` | Lo que la anterior no ve: un Chromium que simula un teléfono lento (del toque al cuadro pintado, scroll y arranque) | Antes y después de cambios de CSS, modales, navegación o animaciones |

**Reglas**

- Una optimización sin medición de antes y después no se acepta. Dos obvias se descartaron al medir ([ADR 030](DECISIONS/030-persistencia-diferir-rewrite-salvaguarda-cuota.md)).
- Importa la tendencia, no el número suelto: lo que crece con los datos será un problema; lo que queda plano ya no lo es.

---

## 5. Hook de pre-commit: compuertas E2E y guion largo

**Qué revisa antes de cada commit**

1. **Pruebas E2E:** si el cambio toca la app, exige un sello de que pasaron.
2. **Guion largo y medio** (U+2014, U+2013): los bloquea en `.md`, `.js`, `.css` y `.html`, con archivo y línea.

Mira solo lo que vas a commitear (`git diff --cached`), no el disco.

**Por qué existe:** las pruebas E2E tardan minutos y nadie las corría en cada commit. En BUG-019 la suite estuvo dos días en rojo sin que nadie lo notara.

**Activarlo (una vez por clon)**

```bash
pnpm run hooks:on
```

- Apunta `core.hooksPath` a `.githooks/`. No usa husky ni otras dependencias.
- Para verificar: `git config core.hooksPath`.

**Cómo funciona**

1. `scripts/necesita-e2e.js` decide si el cambio obliga a correr E2E: solo si toca `index.html`, `modules/`, `styles/` o `service-worker.js`.
2. `pnpm run test:e2e`, al salir en verde, corre `scripts/e2e-sello.js`, que guarda en `.e2e-sello.json` la huella del código aprobado.
3. `.githooks/pre-commit` compara esa huella con la actual y bloquea si no coinciden o si falta el sello.
4. `FK_AVANCE=1` deja pasar un commit `wip` sin sello, nunca en `main`. El commit normal que siga lo pide ([ADR 300](DECISIONS/300-el-contexto-se-carga-solo.md) D4).

**Decisiones de diseño**

- **El hook solo compara huellas:** uno que tardara 3,5 minutos se terminaría saltando con `--no-verify`.
- **La regla va por carpeta, no por contenido:** un `display: none` o un texto cambiado también rompen pruebas.
- **`.e2e-sello.json` no se sube al repositorio:** vale para una máquina y un momento. Si bloquea, se corre la suite.

# Seguridad

> Revisado: 2026-12-29.

**Para qué sirve este archivo**

- Explica de qué se protege Finko y cómo.
- Es **obligatorio leerlo antes de tocar dependencias** (`package.json`).

**Contenido:** 1. Modelo de amenaza. 2. Por qué pnpm. 3. Migración. 4. Rutina. 5. Cabeceras. 6. Reportar. 7. Auditorías. 8. La nube.

---

## 1. Modelo de amenaza

Desde el [ADR 096](DECISIONS/096-finko-en-la-nube-con-supabase.md) Finko tiene dos modos. El segundo existe desde NUBE.1 (2026-10-27) y está abierto a cualquier correo desde el 2026-12-19.

| Componente | Sin cuenta | Con cuenta |
|---|---|---|
| Servidor | Solo la función que lee la foto de un recibo ([ADR 241](DECISIONS/241-leer-recibos-con-ia-abierta.md)) | Supabase (Postgres, autenticación, funciones); Finko no opera servidor propio |
| Claves | La pública del proyecto | Clave pública del proyecto en el cliente, por diseño; la secreta solo en funciones del servidor |
| Sesión | Una anónima, solo para esa lectura | Sesión de Supabase en el almacenamiento del navegador; en el teléfono de un niño, un token de vínculo |
| Datos de terceros | No se procesan | Finanzas del adulto y datos de sus niños (Ley 1581) |
| Datos del usuario | `localStorage`, y los documentos guardados en IndexedDB. La foto de un recibo sale a leerse y no se guarda afuera | `localStorage` (la copia que manda) y una copia en la nube |
| Recursos externos | Sin CDNs, fuentes remotas ni analytics. Se consultan Frankfurter y datos.gov.co, sin datos de nadie. "Hablar" usa el reconocimiento de voz del navegador | Igual |

**Riesgos que se vigilan**

- **Siempre:** una dependencia de desarrollo comprometida (Vitest, Playwright, ESLint). Corren en la máquina de quien desarrolla, con sus permisos.
- **Al publicar:** esbuild escribe lo que se publica ([ADR 294](DECISIONS/294-los-archivos-se-juntan-al-publicar.md)). Va con versión fija, y subirla se revisa como un cambio de la app.
- **Con cuenta:**
  - Reglas de acceso (RLS) mal escritas, robo de la sesión por XSS, toma de la cuenta, adivinar el código del niño y un teléfono perdido con la sesión abierta. Sus reglas: sección 8.

---

## 2. Por qué pnpm y no npm

**El problema con npm:** al instalar corre solos los scripts de cada paquete, con los permisos de tu usuario. Basta una dependencia comprometida para tomar la máquina, y ya pasó varias veces.

**Lo que hace pnpm (v10 o más):**

- No corre scripts de instalación, salvo una lista blanca (`onlyBuiltDependencies`).
- No instala paquetes publicados hace menos de N días (`minimum-release-age`).
- Verifica la integridad de lo descargado y respeta el lockfile.

## 3. Migración a pnpm (hecha)

- **Hecha el 2026-05-18.** Defensas en `/.npmrc`: `minimum-release-age=7`, `only-built-dependencies` (`esbuild`, `@vitest/coverage-v8`) y `frozen-lockfile=true`.
- Vercel detecta `pnpm-lock.yaml` solo. No hay `package-lock.json`: con dos listas, una queda vieja.

---

## 4. Rutina de seguridad

### Antes de agregar una dependencia nueva

1. **¿De verdad hace falta?** Todo lo posible se hace en JavaScript puro.
2. **¿Quién la mantiene?** Autor conocido, más de 1 año en npm y descargas sólidas.
3. **¿Tiene `postinstall` / `preinstall`?**
   ```bash
   pnpm view <paquete> scripts
   ```
   Si los tiene y son legítimos, va en `only-built-dependencies`.
4. **`pnpm audit`** al final.

### Librerías copiadas en `vendor/`

El lector (ADR 228) trae Tesseract.js, PDF.js y jsQR copiados de npm, sin instalar: no corren scripts. `tests/unit/vendor.test.js` verifica cada archivo contra `vendor/SHA256SUMS`. Cómo actualizar: `vendor/README.md`.

**Antes de cada release:** `pnpm audit`, `pnpm outdated` y `pnpm update --interactive`.

### Cuando aparezca un advisory crítico

Si Finko usa el paquete, directo o no: subirlo a la versión segura y anotarlo en el CHANGELOG.

---

## 5. Cabeceras de seguridad en producción

Viven en `vercel.json` (la app se publica en Vercel). Las de hoy:

- `X-Frame-Options: DENY` - bloquea iframes externos
- `X-Content-Type-Options: nosniff` - desactiva MIME sniffing
- `Referrer-Policy: strict-origin-when-cross-origin` - limita info en referer
- `Permissions-Policy: notifications=(self), camera=(), microphone=(self), geolocation=(), payment=(), usb=(), serial=()` - bloquea APIs no usadas. El micrófono queda solo para Finko: "Hablar" lo necesita ([ADR 242](DECISIONS/242-cuentale-a-finko.md))
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` - HSTS explícito
- `Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' <Supabase> <Frankfurter> <datos.gov.co>; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'` - XSS hardening. `style-src` admite `'unsafe-inline'` por los `style=""` que generan los módulos; `script-src` no: solo suma `'wasm-unsafe-eval'` (WebAssembly del lector, ADR 228 D7; `eval()` sigue bloqueado).

---

## 6. Cómo reportar una vulnerabilidad

No hay programa de recompensas. Si encuentras un problema de seguridad:

1. **NO** abrir issue público con detalles del exploit.
2. Abrir issue genérico en GitHub con etiqueta `security`, sin detalles técnicos.
3. Contactar al mantenedor por email (ver `package.json` o git log) con los detalles.

---

## 7. Auditorías hechas

| Fecha | Versión | Hallazgos | Documento |
|---|---|---|---|
| 2026-05-18 | v1.0.0 | 3 críticos, resueltos ese día; 4 medios y 3 bajos | `d454f1d` |

---

## 8. La nube (Supabase, ADR 096)

Rige desde NUBE.1. Cada regla con test o verificación propia; una que falte bloquea la rebanada. Hoy: `registros` (NUBE.2) y los vínculos del niño (NUBE.3), sin permisos para `anon` y con RLS por usuario; las pruebas viven en [`supabase/pruebas-seguridad.sql`](../supabase/pruebas-seguridad.sql).

1. **RLS en toda tabla, sin excepción.** Política por dueño y por familia, con un test por regla contra el proyecto de prueba: el dueño lee y escribe; otro usuario no; el niño no lee al padre; ninguna familia lee a otra.
2. **Claves.** La pública (anon o publishable) va en el cliente: la barrera es RLS. La secreta (service_role) vive solo como secreto de las funciones del servidor: nunca en el repo, el chat, un issue ni un log. Si se filtra, se rota de inmediato.
3. **Sesión.** El riesgo es el XSS: `script-src 'self'` sin `'unsafe-eval'` (solo `'wasm-unsafe-eval'`), todo dato del usuario pasa por `esc()` antes de ir al HTML, y Ajustes permite cerrar la sesión en todos los dispositivos.
4. **Inicio de sesión** por correo (enlace o código), por Supabase Auth: Finko no guarda contraseñas. Registro abierto: cualquier correo crea su cuenta. Límites de intentos del proveedor activos.
5. **Código de vinculación del niño**: lo genera el servidor, a pedido de la cuenta del padre y solo para un niño que ya está en su nube; 8 números (100 millones), un solo uso y vence en 10 minutos. Cada 10 minutos, máximo 10 fallos por conexión y 100 entre todas ([`005`](../supabase/005-codigo-solo-numeros.sql)). El token que entrega se guarda solo como huella SHA-256 y únicamente abre las funciones del niño, que rechazan lo que no es suyo.
6. **Dispositivo perdido**: el PIN local ([ADR 063](DECISIONS/063-candado-de-acceso-local.md)) sigue cerrando la app; desde otro dispositivo se cierran todas las sesiones.
7. **Sin librería cliente**: `infra/nube.js` habla REST con `fetch` (ADR 096, resolución en NUBE.1). Si algún día entra una, va dentro del repo con versión fija, origen y SHA-256 anotados, y pasa la checklist de la sección 4.
8. **Desarrollo con datos inventados** en un proyecto de Supabase aparte; nunca datos reales en desarrollo ni en E2E.
9. **Incidente**: rotar claves, cerrar sesiones, avisar a los titulares afectados y a la SIC cuando la ley lo exija, y dejarlo en el CHANGELOG.
10. **Borrar la cuenta borra al usuario y todo lo suyo en la nube** (NUBE.2b): `borrar_mi_cuenta()` solo borra a quien la llama y no usa la clave secreta (`supabase/003-borrar-cuenta.sql`, con su prueba). Toda tabla con datos de un usuario cuelga de `auth.users` con `on delete cascade`. Los respaldos del proveedor vencen en su ciclo ([`legal/nube/`](legal/nube/README.md)).

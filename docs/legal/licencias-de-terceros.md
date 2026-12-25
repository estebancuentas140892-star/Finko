# Licencias de terceros

**Versión:** 0.1 (borrador, pendiente de revisión jurídica)
**Fecha:** 2026-07-09

---

## En pocas palabras

- El código de la app es propio, escrito en JavaScript estándar, sin frameworks.
- Lo que sí viene de terceros son las **fuentes tipográficas** (Inter, Plus Jakarta Sans, DM Mono y Onest), parte de los **trazados de logotipos** (Simple Icons) y las **librerías del lector de recibos** (Tesseract.js, su modelo de español, pdf.js y jsQR), que solo se descargan la primera vez que escaneas. Todos son proyectos abiertos y sus licencias se respetan y se listan aquí.
- Las herramientas que usamos para desarrollar y probar la app no se distribuyen contigo: no forman parte de lo que descargas.

---

## 1. Componentes distribuidos con la aplicación

Estos son los únicos recursos de terceros que llegan a tu dispositivo al instalar Finko:

### 1.1. Fuente tipográfica Inter

- **Autor:** Rasmus Andersson.
- **Licencia:** SIL Open Font License 1.1 (OFL-1.1).
- **Uso en Finko:** tipografía principal de toda la interfaz, distribuida como archivo de fuente empaquetado con la app.
- **Texto de la licencia:** [openfontlicense.org](https://openfontlicense.org) (enlace directo desde el Centro Legal de la app; no se transcribe aquí para no bifurcar la fuente oficial del texto).

### 1.2. Fuente tipográfica Plus Jakarta Sans

- **Autor:** The Plus Jakarta Sans Project Authors (Tokotype).
- **Licencia:** SIL Open Font License 1.1 (OFL-1.1).
- **Uso en Finko:** tipografía de títulos y cifras de dinero, distribuida como archivo de fuente empaquetado con la app.
- **Texto de la licencia:** [openfontlicense.org](https://openfontlicense.org) (enlace directo desde el Centro Legal de la app; no se transcribe aquí para no bifurcar la fuente oficial del texto).

### 1.3. Fuente tipográfica DM Mono

- **Autor:** Colophon Foundry (encargo de Google Fonts).
- **Licencia:** SIL Open Font License 1.1 (OFL-1.1).
- **Uso en Finko:** tipografía de cifras y contextos monoespaciados, distribuida como archivos de fuente empaquetados con la app.
- **Texto de la licencia:** [openfontlicense.org](https://openfontlicense.org) (enlace directo desde el Centro Legal de la app; no se transcribe aquí para no bifurcar la fuente oficial del texto).

### 1.4. Fuente tipográfica Onest

- **Autor:** The Onest Project Authors.
- **Licencia:** SIL Open Font License 1.1 (OFL-1.1).
- **Uso en Finko:** la letra de toda la app en el teléfono, distribuida como archivo de fuente empaquetado con la app.
- **Texto de la licencia:** [openfontlicense.org](https://openfontlicense.org) (enlace directo desde el Centro Legal de la app; no se transcribe aquí para no bifurcar la fuente oficial del texto).

La OFL permite usar, empaquetar y redistribuir las fuentes con el software, prohíbe venderlas por separado y exige conservar sus avisos de autoría y licencia.

### 1.5. Simple Icons (glifos de marca)

- **Proyecto:** Simple Icons (`https://simpleicons.org`).
- **Licencia:** CC0 1.0 Universal (dedicación al dominio público).
- **Uso en Finko:** una selección curada de trazados monocromos de logotipos, incorporada al sprite de iconos de la app.
- **Nota:** CC0 libera el trazado como obra gráfica; **no** libera las marcas representadas, que siguen siendo de sus titulares (ver el [Aviso de marcas de terceros](marcas-de-terceros.md)).

### 1.6. Librerías del lector de recibos

El lector de recibos lee fotos y PDF **en tu dispositivo**. Sus librerías no se descargan al instalar Finko: llegan la primera vez que escaneas, desde el mismo sitio de la app, y quedan guardadas para funcionar sin conexión. Todas tienen licencia Apache 2.0, que permite usarlas y redistribuirlas conservando su aviso de licencia; cada archivo de licencia viaja junto a la librería, en la carpeta `vendor/` de la app.

- **Tesseract.js y tesseract.js-core** (versión 7.0.0). Autores: Project Naptha y colaboradores, sobre el motor Tesseract OCR (Google y colaboradores). Uso: reconocer el texto de una foto.
- **Modelo de español de Tesseract** (`spa`, tessdata_best 4.0.0 en su versión entera, publicado en npm como `@tesseract.js-data/spa`). Autores: Google y colaboradores del proyecto Tesseract OCR. Uso: los datos con los que el motor reconoce el español.
- **PDF.js** (pdfjs-dist 6.5.438). Autor: Mozilla Foundation. Uso: leer el texto de una factura en PDF.
- **jsQR** (versión 1.4.0). Autor: Cosmo Wolfe. Uso: leer el código QR de una factura electrónica.
- **Texto de la licencia:** [apache.org/licenses/LICENSE-2.0](https://www.apache.org/licenses/LICENSE-2.0).

## 2. Lo que NO se distribuye

2.1. Finko no usa frameworks, librerías de interfaz ni SDKs en ejecución: el JavaScript, el CSS y el HTML de la app son código propio que corre directamente en tu navegador. La única excepción son las librerías del lector de recibos (sección 1.6), que solo corren mientras escaneas.

2.2. Las herramientas de desarrollo y prueba (Vitest, Playwright, ESLint, Prettier, Lighthouse, happy-dom, axe-core y similares) se usan para construir y verificar la app, pero **no forman parte de los archivos que descargas** y por eso no imponen condiciones sobre tu uso de Finko. Cada una conserva su licencia en su propio proyecto.

2.3. Los iconos de categorías y símbolos de la interfaz (sistema Finko Icons) son diseño propio, no de terceros (ver [Propiedad intelectual](propiedad-intelectual.md)).

## 3. Actualización de esta lista

Si en el futuro se incorpora cualquier recurso de terceros nuevo (una fuente, un glifo, una librería), se agregará a esta lista antes de publicarse, con su autor, licencia y uso. Los cambios quedan en el [Historial de cambios](historial-de-cambios.md).

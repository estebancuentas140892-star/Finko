# El sol y la luna: ya están en la app

> Desde el 2026-12-31 (SW v1197, [ADR 407](../../DECISIONS/407-decir-tu-nombre-en-la-app.md) D2), solo en "¿Cómo te llamas?".

- **Dónde:** `_HTML_TEMA` en `modules/ui/onboarding.js`, `.pu__tema` en `styles/nombre.css` y `--fk-nom-esquina*`.
- [`esquina.mjs`](esquina.mjs) ya no se usa: ponía la esquina en las capturas del lienzo cuando la app no la tenía. Con ella saldrían dos.

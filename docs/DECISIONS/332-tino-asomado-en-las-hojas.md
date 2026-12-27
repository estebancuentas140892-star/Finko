# ADR 332 - Tino asomado en las hojas, y los cinco primeros dibujos a la medida

**Estado:** Aceptada (2026-12-27, SW v1116). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (los dibujos y la regla). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **amplía** el [328](328-tino-detras-del-cuadro.md) D5. **Cambia** el [130](130-tino-en-la-bienvenida-y-las-novedades.md) D2 (Tino en el encabezado de Novedades) y la pose de los avisos del [127](127-identidad-bosque-y-sol.md) D9. **Respeta** el [325](325-tino-con-luz-volumen-y-pelaje.md).

---

## Contexto

Regla del usuario: lo que Tino hace cuenta de qué trata el lugar, gracioso donde se pueda y serio si el tema lo es. Llegaron cinco dibujos hechos para el espacio donde salen.

## Decisión

- **D1. Metas vacía:** Tino mira lejos con el catalejo, detrás del cuadro.
- **D2. "¿Para qué sirve?", las ayudas y Novedades:** Tino se asoma por encima de la hoja, con los brazos en su borde y las manos por delante (`.tino-asomado`). No le quita espacio al texto.
- **D3. Los logros:** Tino celebra (`festeja`) en los avisos, en "Esto lo hiciste muy bien" y en "Ya estás al día". La meta cumplida conserva su dibujo.
- **D4. Análisis:** Tino muestra la gráfica de café, vacío y en "Así va tu mes".
- **D5. El plan de deudas:** Tino piensa entre dos montones, por encima de "Tu plan" y de "Qué pagar primero". Serio, sin chiste. Con menos de 600 px de alto no sale: manda lo que se lee.
- **D6. Las líneas negras de `festeja` se pintan del café de los demás** al sacar la imagen (`scripts/tino-luz.py`). El SVG no se toca.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Tino por encima del aviso de un logro | Tapaba los botones y los textos de la pantalla |
| Un cuadro más dentro de la hoja para asomarlo | Le quitaba alto al texto en un teléfono pequeño |

## Consecuencias

- La hoja con Tino mide como máximo la pantalla menos 12rem; lo demás se desplaza. Con menos de 520 px de alto, Tino no sale.
- El perfil del niño conserva `celebra`, `celebra-grande` y `anima`.

## Verificación

320 x 568 al 115 %, 360 x 640 al 130 %, 393 x 800 y escritorio; claro y oscuro. Los tres niveles. Falta un iPhone real.

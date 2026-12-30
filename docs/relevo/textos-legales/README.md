# Privacidad y términos: lo que le sirve a la gente

> Pedido de Astrid, 2026-12-30: que digan lo que de verdad le interesa a la persona, sin cosas del equipo, y que no cansen la vista. **Escogió "Preguntas" el 2026-12-30;** falta su visto a los textos, en el lienzo. ADR reservado: 398.

## Para qué sirve esta carpeta

- [`tus-datos.md`](tus-datos.md), [`terminos.md`](terminos.md) y [`marcas-y-licencias.md`](marcas-y-licencias.md): los textos propuestos.
- `muestra.html`: los tres, para tocar. Se arma con `armar.mjs`.
- Nada de esto está en la app.

## La propuesta

| Hoy | Quedaría |
|---|---|
| Diez documentos | Tres: Tus datos, Términos de uso, y Marcas y licencias |
| Términos, descargo, aviso legal y propiedad: 2.350 palabras | Términos de uso: 420 |
| Privacidad, tratamiento y cookies: 2.500 palabras | Tus datos: 710 |
| Letra de 14, todo seguido | Letra de 17, por preguntas |

**Cómo se lee:** lo importante arriba y las preguntas cerradas; se abre una a la vez. Descartado: todo de corrido y una pregunta por pantalla.

## Qué sale del texto, por ser del equipo

- Los nombres de programas y archivos, "modelo local-only", números de decisión y el repositorio.
- El historial de cambios: se queda en el repositorio.
- Las licencias de letras y programas: la licencia obliga a conservarlas, en "Marcas y licencias".

## Qué se queda, aunque aburra

El Decreto 1377 de 2013, artículo 13, pide: quién responde y cómo contactarlo (también dirección y teléfono), para qué se usan los datos, los derechos, a quién reclamar y cómo, y desde cuándo rige. Todo eso está en "Tus datos".

## Qué más cambia al aprobarlo

- `docs/legal/`, `config/legal.js`, el lector de `config/index.js`, el Centro Legal de Ajustes, `sw` y sus pruebas.
- "Lo que aceptas": dos botones en vez de tres. Esa hoja es de la ventana 1: se coordina con quien la lleva.
- La casilla ya dice "Acepto los términos y el tratamiento de mis datos": no cambia.
- `CAMBIO_LEGAL` y `VERSION_LEGAL`: todos aceptan de nuevo, una vez.
- Las frases de la app que ya no son ciertas: "Tus datos viven solo en tu dispositivo" y la del Centro Legal.

## Qué se espera

1. Su visto a los textos y a la ventana.
2. Nombre del responsable, ciudad, dirección, correo y teléfono.
3. Un abogado: las autorizaciones de la foto y de los niños, los contratos con Supabase y Groq, el registro ante la Superintendencia, y si dirección y teléfono pueden ser otros que los personales.

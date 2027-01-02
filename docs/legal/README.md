# Los textos legales de Finko

> Fuente de verdad de lo que la app le muestra a la persona en "Lo que aceptas" y en Ajustes.
> El porqué: [ADR 398](../DECISIONS/398-privacidad-y-terminos-por-preguntas.md).

## Documentos

| Documento | Archivo | Versión |
|---|---|---|
| Tus datos: privacidad, tratamiento y lo que guarda el navegador | [tus-datos.md](tus-datos.md) | 0.3 |
| Términos de uso, con lo que Finko no responde | [terminos.md](terminos.md) | 0.3 |
| Marcas y licencias | [marcas-y-licencias.md](marcas-y-licencias.md) | 0.3 |

**No los abre la app:** [historial-de-cambios.md](historial-de-cambios.md) y [nube/autorizaciones.md](nube/autorizaciones.md), con el texto exacto de cada permiso de la nube. La versión va solo acá y en `VERSION_LEGAL` (`modules/dominio/config/legal.js`).

## Cómo se escriben

1. **Lo que le sirve a la gente.** Sin nombres de archivos, programas del equipo, decisiones ni versiones.
2. **Un resumen de cuatro o cinco líneas y después preguntas** (`## ¿...?`). La respuesta, en frases cortas. La app las muestra cerradas.
3. **Solo lo que la app hace.** Si cambia qué se guarda o a dónde se conecta, se corrige en el mismo cambio: lo vigila `tests/unit/legal-al-dia.test.js`.
4. **Todo cambio va al historial.** Si es importante, `CAMBIO_LEGAL` lo dice en una línea y todos aceptan de nuevo.
5. **Lo que la ley obliga no se quita,** aunque aburra: quién responde y cómo contactarlo, para qué se usan los datos, los derechos, a quién reclamar y cómo, y desde cuándo rige (Decreto 1377 de 2013, artículo 13).

## Qué falta

- [ ] Nombre de quien responde, ciudad, dirección, correo y teléfono. Astrid decidió publicar sin ellos (2026-12-30): los textos dicen "está por definir". La ley los pide. Al ponerlos es un cambio menor: no se acepta de nuevo.
- [ ] Revisión de un abogado: el permiso para la foto y para los niños, los datos que salen del país, los contratos con Supabase y Groq, el registro ante la Superintendencia, la casilla de crear cuenta (no pregunta si es mayor de edad) y si la dirección y el teléfono pueden ser otros que los personales.

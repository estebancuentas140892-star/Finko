# Los íconos nuevos, en toda la app

> **En qué va cada ícono de la familia nueva y cómo se sigue.** El porqué: [ADR 396](../../DECISIONS/396-una-sola-familia-de-iconos.md).
> Revisado: 2026-12-30.

| Grupo | Íconos | En qué va |
|---|---|---|
| Ya escogidos | Mercado, Restaurantes, Café, Antojos, Transporte, Moto, Carro, Salud | Carlos Mario, 2026-12-29 (PR 281) |
| Registrar | Recibí 5, Presté 18 (naranja), Retiré 7, Transferí 4, Gasté 6, Hablar 1, Leer documento 3, Mensaje 3, A mano 8 | Carlos Mario, 2026-12-29 ([dibujos](https://github.com/estebancuentas140892-star/Finko/blob/claude/registrar-me-llego/docs/relevo/factura-al-final/iconos/anotar-ideas.mjs), PR 281). Falta aprobar sus pantallas por número |
| 1. Casa y familia | **Escogidos** (Carlos Mario, 2026-12-29): Cuidado personal, la crema de dispensador (4); Familia, los tres bajo una sola ruana, el que ya escogió Astrid ([cómo se hace](https://github.com/estebancuentas140892-star/Finko/blob/claude/project-thread-qj7g1a/docs/relevo/iconos-familia/iconos.py), ADR 394 D7). **Por escoger:** Hogar, pidió una finca colonial; Mascotas, le gusta la lora, pero que se entienda | [las ideas](grupo-1.jpg), en [la página](https://claude.ai/artifact/1KwAoTWkTxQbrSbaZvT5QR). Sugeridas: Hogar 7 y Mascotas 8 |
| 2. Estudio y gustos | Educación, Entretenimiento, Ropa, Tecnología, Otros | por dibujar |
| 3 en adelante | Los de Fijos y las partes de Más | por dibujar, de a cuatro o cinco |

**Cómo se sigue**

1. Agregar el grupo en `dibujos.mjs`, seis ideas por ícono, con el color de [iconos-propios](../iconos-propios.md).
2. `node docs/relevo/iconos-una-familia/armar.mjs <grupo> <carpeta>` arma la hoja: al lado de los escogidos, de día, de noche y a 24 px. El color de noche sale solo (ADR 396 D4); si dos vecinos quedan iguales, se les pone su viveza en `VIVA`.
3. También arma `<carpeta>/escoger.html`: la página donde él escoge o pide más ideas, y copia su resumen al chat. Lo pidió así el 2026-12-29: varias ideas, y seguir hasta dar con la deseada. Se actualiza la misma página en cada grupo.
4. Anotar acá lo que escoja y lo que descarte. **Los números de las ideas no se cambian:** las nuevas se suman al final.
5. Con todos escogidos: lienzo, su aprobación por número, pruebas y app. Los nombres `p-*` no cambian.

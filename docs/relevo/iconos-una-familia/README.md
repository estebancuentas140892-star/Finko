# Los íconos nuevos, en toda la app

> **En qué va cada ícono de la familia nueva y cómo se sigue.** El porqué: [ADR 396](../../DECISIONS/396-una-sola-familia-de-iconos.md).
> Revisado: 2026-12-29.

| Grupo | Íconos | En qué va |
|---|---|---|
| Ya escogidos | Mercado, Restaurantes, Café, Antojos, Transporte, Moto, Carro, Salud | Carlos Mario, 2026-12-29 (PR 281) |
| 1. Casa y familia | Hogar, Familia, Mascotas, Cuidado personal | [seis ideas de cada uno](grupo-1.jpg). No quedó la 1 en todos: **falta que escoja en [la página](https://claude.ai/artifact/1KwAoTWkTxQbrSbaZvT5QR)** |
| 2. Estudio y gustos | Educación, Entretenimiento, Ropa, Tecnología, Otros | por dibujar |
| 3 en adelante | Los de Fijos y las partes de Más | por dibujar, de a cuatro o cinco |

**Cómo se sigue**

1. Agregar el grupo en `dibujos.mjs`, seis ideas por ícono, con el color de [iconos-propios](../iconos-propios.md).
2. `node docs/relevo/iconos-una-familia/armar.mjs <grupo> <carpeta>` arma la hoja: al lado de los escogidos, de día, de noche y a 24 px.
3. También arma `<carpeta>/escoger.html`: la página donde él escoge o pide más ideas, y copia su resumen al chat. Lo pidió así el 2026-12-29: varias ideas, y seguir hasta dar con la deseada. Se actualiza la misma página en cada grupo.
4. Anotar acá lo que escoja y lo que descarte. **Los números de las ideas no se cambian:** las nuevas se suman al final.
5. Con todos escogidos: lienzo, su aprobación por número, pruebas y app. Los nombres `p-*` no cambian.

# Los íconos nuevos, en toda la app

> **En qué va cada ícono de la familia nueva y cómo se sigue.** El porqué: [ADR 396](../../DECISIONS/396-una-sola-familia-de-iconos.md).
> Revisado: 2026-12-29.

| Grupo | Íconos | En qué va |
|---|---|---|
| Ya escogidos | Mercado, Restaurantes, Café, Antojos, Transporte, Moto, Carro, Salud | Carlos Mario, 2026-12-29 (PR 281) |
| 1. Casa y familia | Hogar, Familia, Mascotas, Cuidado personal | [tres ideas de cada uno](grupo-1.jpg). **Falta que escoja.** Recomendada: la 1 en los cuatro |
| 2. Estudio y gustos | Educación, Entretenimiento, Ropa, Tecnología, Otros | por dibujar |
| 3 en adelante | Los de Fijos y las partes de Más | por dibujar, de a cuatro o cinco |

**Cómo se sigue**

1. Agregar el grupo en `dibujos.mjs`, tres ideas por ícono, con el color de [iconos-propios](../iconos-propios.md).
2. `node docs/relevo/iconos-una-familia/armar.mjs <grupo> <carpeta>` arma la hoja: al lado de los escogidos, de día, de noche y a 24 px.
3. Mostrarla y anotar acá lo que escoja y lo que descarte.
4. Con todos escogidos: lienzo, su aprobación por número, pruebas y app. Los nombres `p-*` no cambian.

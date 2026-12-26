# Los íconos propios de Finko

> Revisado: 2026-12-26. **Estado: en diseño, nada en la app.** Los dibuja el usuario en Illustrator; los originales están en su computador, no en el repositorio.
> **Para qué:** que Finko tenga una identidad propia. El cuadro completo es el objeto: la camisa, el bus, la taza.

## Lo que escogió el usuario (2026-12-26)

- **Familias de color,** no un color por categoría: con 16 podía confundir.
- **La barra de abajo, con todos los íconos llenos:** plateados, y dorado con luz el de la ventana abierta. El recibo es Gastos y el frasco, Ahorro.
- **Los de las categorías, llenos también.** Que se vea la silueta de cada dibujo: el pedazo suelto de la pizza y la abertura de la claqueta.

| Familia | Color propuesto | Categorías |
|---|---|---|
| Comida | `#c0602f` | Mercado, Restaurantes, Café, Antojos |
| Transporte | `#2474c4` | Bus, taxi y apps; Carro o moto |
| Casa y familia | `#8c2c5c` | Hogar, Familia, Mascotas |
| Salud y cuidado | `#0a8580` | Salud, Cuidado personal |
| Estudio y gustos | `#5a3cc0` | Educación, Entretenimiento, Ropa, Tecnología |
| Otros | `#5a5f5b` | Otros |

## Por escoger

1. **La figura misma con el color de su familia** y las líneas en plata, sin cuadro detrás. Recomendada: el dibujo sale más grande y conserva su silueta.
2. La figura en plata sobre el cuadro de su color.

## Lo que falta

- **Dibujos de Día a día:** Antojos, Mascotas, Cuidado personal, Familia, Tecnología y Otros.
- **Los finales de la barra:** Inicio, Gastos, Ahorro y Más, con pocos detalles y línea gruesa.
- **Por definir:** el color de las categorías que crea cada persona y de las que solo están en Fijos.

## Qué cambia de lo ya decidido

| Dónde | Hoy | Con esto |
|---|---|---|
| [ADR 023](../DECISIONS/023-lenguaje-de-iconografia-propio.md) | Íconos de línea con un punto | Figuras llenas |
| [ADR 276](../DECISIONS/276-dia-a-dia-por-piezas.md) | Descartó un color por categoría | Cinco familias, solo en el ícono y su barra |
| [ADR 301](../DECISIONS/301-el-estilo-nuevo.md) | El cuadro del ícono cambia sus puntas según su lugar en la lista | Con la forma 1 manda la silueta del dibujo |
| [ADR 307](../DECISIONS/307-la-barra-con-la-moneda-dorada.md), D3 | Íconos en línea; descartó el relleno y una luz fuerte | Llenos, con una luz fija y suave |

- **Al programarlo:** las categorías salen también en Inicio, el +, Fijos, Límites, Movimientos y Análisis. Van todas juntas, para no mezclar dos estilos, y después de unir el PR 150, que toca esas listas.

# ADR 307 - La barra de abajo, con íconos de metal y una moneda

**Estado:** Aceptada y en la app (2026-12-25, SW v1086). El usuario la escogió en bocetos.
**Fecha:** 2026-12-25
**Autores:** Esteban (la escogió y la corrigió en los bocetos). Claude Opus 5.6 (bocetos e implementación).
**Relación:** en el teléfono **sustituye** cómo se ve la barra del [305](305-la-barra-de-abajo-verde-noche.md) (D1, el dorado del D2 y el + del D3). **Conserva** de él que Registrar solo se escriba en Principiante, que lo abierto desde Más marque Más y el aire de encima (D4); y del [293](293-el-mas-pregunta-lo-de-la-seccion.md) y el [298](298-el-mas-solo-registra.md), lo que hace el +. El computador y el perfil niño no cambian.

---

## Contexto

- El usuario quería que la barra se sintiera parte del teléfono y no un cuadro aparte.
- El + en crema no lo convenció, y la ventana abierta solo se distinguía por el color.
- Trajo una referencia con íconos de trazo grueso, con brillo de metal.

## Decisión

### D1. Es parte del teléfono

De borde a borde, con una línea clara arriba y una sombra corta. Sus dos puntas de arriba llevan una curva de 28 px, la misma del 305, y la línea la sigue: al usuario le gusta porque distingue a Finko de otras apps. El degradado verde es igual en claro y en oscuro y llega hasta el final de la pantalla.

Mide 82 px más lo que haya debajo: la franja de gestos o, si no hay, 12 px.

### D2. Los íconos son de metal

- De trazo grueso, 32 px, con un degradado plateado. Los nombres van en blanco, 13,5 px en negrilla.
- Son cuatro dibujos propios de la barra (`barra-inicio`, `barra-gastos`, `barra-ahorro` y `barra-mas`). El computador y el resto de la app siguen con los suyos.

### D3. La ventana abierta se ilumina

- El mismo ícono pasa a dorado, sin rellenarse, y su nombre también.
- En el borde de arriba hay una marca dorada de 38 por 5, y de ella baja una luz apenas visible (10 %).
- **La curva no corta la marca.** En un teléfono de menos de 440 px, Inicio y Más se corren hacia el centro hasta quedar a 44 px del borde: 12 px a 320, 5 a 393.
- Al cambiar de ventana, la marca se desliza. Con "reducir movimiento", aparece en su sitio.

### D4. Registrar es una moneda

- Dorada, de 56 px, con aro claro y el + en verde. Todo su puesto se puede tocar.
- En Principiante baja a 48 para que "Registrar" quede debajo, en la línea de los otros nombres.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Las puntas de arriba rectas | Estuvo en el boceto. El usuario prefirió conservar la curva que ya tenía la app |
| Resplandor fuerte sobre la ventana abierta | Muy iluminado: molestaba a la vista |
| Los demás íconos apagados | El usuario los prefirió en plateado pleno. Los nombres se leen mejor |
| El ícono abierto, relleno | La referencia va en línea, y así los cuatro siguen siendo una familia |
| Otro tono de dorado, más apagado | Quiso el original de Finko |
| Cambiar los íconos en toda la app | Solo la barra tiene el tamaño para un trazo tan grueso |

## Lo que se apartó del boceto

- La moneda de Principiante, de 48 y no de 56: con la de 56, el nombre no cabe en la misma línea.
- La letra es la de Finko (Onest), no la del boceto.
- Los brillos no van en Finko ([DISENO](../DISENO.md), sección 5). La luz de la barra y su metal son la excepción que escogió el usuario.

## Consecuencias

- `styles/aspecto.css`, sección 4, es la única receta. Los tokens son los `--fk-barra-*`.
- `--barra-pie` es el espacio debajo de los nombres. `--barra-alto` va sin la franja de gestos, y de él salen el final de las listas y la altura de los avisos.
- Cada enlace de la barra trae dos dibujos en `index.html`: el de siempre y el de la barra (`.nav-item__trazo`), que solo enciende el teléfono. Los degradados son `#barra-plata` y `#barra-oro`.
- La marca cuenta con cinco puestos iguales. Un puesto más pide cambiar `--barra-puesto`.
- La barra ocupa 18 px más que la del 305 en un teléfono sin franja de gestos.

## Verificación

- Medida en 16 ventanas, a 320, 360, 393, 430 y 768 px, con letra al 100 y al 130 %, con y sin franja de gestos, en los tres niveles, en claro y oscuro, con datos y vacía: 2.560 medidas, sin nada cortado ni tapado.
- El computador y el perfil niño, comparados con `main`: iguales.
- `tests/unit/portadas.test.js`: los nombres, el metal y el + sobre sus fondos.
- `tests/e2e/boton-central.test.js`: los bordes, la palabra por nivel, la marca sobre la ventana abierta y los dibujos.
- Falta verla en un iPhone.

# Diseño nuevo de Finko: revisión y ajustes

> Revisado: 2026-12-24. **Estado: dibujado, sin aprobar. Ajustes listos para pegar** (sección 2). Pegarlos no aprueba el estilo: es para verlo corregido y decidir.
> **Lienzo:** ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S). Se pidieron tres diseños y trae uno: Inicio y Día a día, en claro y oscuro, y una comparación con el Inicio de hoy.
> **Hasta que se apruebe, manda lo de hoy** ([DISENO](../DISENO.md), sección 1). El texto con el que se pidió está en la historia de este archivo.

## 1. Lo que ya había pedido el usuario, contra la propuesta

Sale de [DISENO](../DISENO.md), de la página "Contexto" de "Finko · Rediseño", de los ADR y de los pedidos que el usuario le hizo a Claude Design durante el rediseño.

| Lo pedido | ¿Cumple? | Qué se ve |
|---|---|---|
| Inicio es un cartel, en su orden y sin estadísticas ([287](../DECISIONS/287-inicio-es-un-cartel.md)) | sí | suma una tira con los días del calendario |
| Los avisos viven en Inicio; las secciones, tranquilas ([284](../DECISIONS/284-los-avisos-viven-en-inicio.md)) | sí | "Pasó su límite" va en su fila |
| Rojo para lo vencido, ámbar para cuidado | sí | |
| Un consejo a la vez ([286](../DECISIONS/286-finko-te-aconseja-en-inicio.md)) | sí | |
| Logos de los bancos y Tino original, uno por pantalla | sí | |
| Las cifras cuadran | sí | sumadas las dos pantallas |
| Contraste y 44 px en lo que se toca | sí | medido en claro y oscuro |
| El botón responde al tocarlo y la tarjeta entra con un movimiento corto, o ninguno si la persona pidió menos | sí | |
| Sin perder velocidad | sí, en el dibujo | letra de 19 KB (hoy 76), un degradado en Inicio (hoy 2) y una sola sombra, como hoy. Falta medirlo programado |
| Que los colores no sean planos, porque la hacen ver anticuada | **no** | solo Inicio abre con degradado. Las tarjetas, los íconos y las barras son de un color plano, y se pierde la portada del [285](../DECISIONS/285-el-aspecto-del-telefono.md) |
| Una sola tarjeta protagonista por pantalla; lo demás, calmado | **no** | en Inicio compiten la roja, la verde oscura y la amarilla |
| Aprovechar el espacio, sin huecos | **no** | "Dónde está tu dinero" ocupa el doble que hoy con lo mismo, y el botón del arriendo queda solo en su renglón |
| Los textos van de corrido y solo bajan si no caben | **no** | "Tu semana está lista" iba en un renglón y ahora en dos. "atrás", "límite" y "Davivienda" quedan solas abajo |
| Un color para cada parte, acorde a lo que es ([272](../DECISIONS/272-un-color-para-cada-parte.md)) | **no** | Día a día queda gris. El azul es a la vez el arriendo y "Carro o moto" |
| El tamaño dice cuánto se gastó ([276](../DECISIONS/276-dia-a-dia-por-piezas.md)) | **no** | cambia las piezas por una barra y una lista, con un color por categoría, que el 276 descartó |
| Un solo botón lleno por pantalla | **no** | en Inicio hay tres: "Ya la pagué", "Ver mi plan" y "Verla" |
| Lo que informa lleva la forma del logo; lo que se toca es redondo | **no** | todo es redondo |
| Pocas cajas | **a medias** | cada grupo va en su caja, e Inicio queda 10 % más largo (2.188 px contra 1.983) |
| Íconos propios de Finko ([023](../DECISIONS/023-lenguaje-de-iconografia-propio.md)) | **no** | usa una familia genérica (Phosphor) |
| Nada se monta ni se corta en 320 px con la letra al 130 % | **no** | "Davivienda" se monta sobre $410.000 y las cifras grandes se salen |

**Si se aprueba con los ajustes, toca:** el ADR 127 (las dos letras), parte del 285 (hojas, botones y barra de abajo) y todas las pantallas del teléfono que ya usan el aspecto de hoy. La portada, las piezas del 276, los colores del 272 y los íconos se quedan.

## 2. Ajustes para Claude Design (listo para pegar)

```
Trabaja en la propuesta de este lienzo: https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S
Antes de cambiar algo, lee completa la página "Contexto", en Sistema Finko, del lienzo "Finko · Rediseño": https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Si no puedes abrirla, dímelo y detente. Si algo de acá choca con ella, dímelo antes de dibujar. Escríbeme en español sencillo.

QUÉ QUIERO
Ver esta propuesta con los colores y las piezas de Finko. Se queda lo limpio: la letra, las cifras grandes, la barra de abajo y lo fácil de leer. Cambia Inicio y Día a día en las mismas pantallas y borra lo que reemplaces. No cambies textos, cifras, el orden ni lo que ve cada nivel.

1. COLORES CON VIDA, NO PLANOS
- Los colores planos hacen que Finko se vea anticuada. Cada pantalla abre con una portada en degradado del color de su parte: Inicio en verde y Día a día en durazno. Encima sube la hoja clara con su curva. Que se note a primera vista: ahora Día a día es gris.
- Las barras de avance y el fondo de los íconos llevan un degradado muy sutil de su mismo color. Las hojas, una sombra suave.
- Cada sección y apartado tiene su propio color, acorde a lo que es, y no se repite. Son los de "Un color para cada parte", en el otro lienzo. Ahora el arriendo y "Carro o moto" tienen el mismo azul.

2. UNA SOLA PROTAGONISTA POR PANTALLA
- En Inicio es la cuota vencida, con el único botón lleno: "Ya la pagué". "Finko te aconseja" y "Tu semana" van en tonos suaves, con sus botones suaves.
- En Día a día es el total del mes, en la portada.

3. "EN QUÉ SE VA" VUELVE A LAS PIEZAS
La categoría que más se llevó es la pieza más grande. Todas en tonos de durazno, no un color por categoría: en Finko el color dice en qué parte estás. "Pasó su límite" sigue en ámbar.

4. APROVECHA EL ESPACIO
- En 393 px, Inicio no debe ser más largo que el de hoy. Ahora es 10 % más largo.
- "Dónde está tu dinero": el logo al lado del valor, en un solo renglón. Ahora ocupa el doble.
- El botón del arriendo comparte renglón con su valor, como hoy, sin dejar un hueco al lado.
- Menos cajas dentro de cajas. No achiques la letra ni juntes lo que se toca: 44 px y 8 de separación.

5. TEXTOS DE CORRIDO
Un texto solo baja de renglón si no cabe. Ninguna palabra queda sola abajo: si hacen falta dos renglones, repártelos parejo. Pasa en "La cuota de Davivienda", "Tu reserva para la matrícula va atrás", "Quedan $301.100 de tu límite" y "Tu semana está lista".

6. LAS FORMAS Y LOS ÍCONOS DE FINKO
Lo que solo informa lleva la forma del logo de Finko. Lo redondo queda para lo que se toca. Usa los íconos de Finko, los de "Inicio · Pantalla principal" del otro lienzo.

7. CELULAR PEQUEÑO CON LETRA GRANDE
En 320 px con la letra al 130 %, "Davivienda" se monta sobre $410.000 y las cifras grandes se salen. Ninguna cifra se corta ni se parte en dos renglones: la grande se achica hasta caber. Muéstralo.

RÁPIDA EN CELULARES VIEJOS
Degradados y sombras hechos con CSS, no con imágenes. Sin vidrio borroso, sin brillos y sin animaciones que no paran. Una sola letra.

CÓMO REVISAR
Claro y oscuro, en 320, 360, 393 y 430 px, y con la letra al 130 %. Todo texto sobre un degradado con contraste mínimo de 4,5 a 1. Las sumas cuadran en las dos pantallas.

AL TERMINAR
Actualiza "Comparar" con el Inicio de hoy y el nuevo, lado a lado. Dime en pocas líneas qué cambiaste. Detente ahí: no empieces otra sección.

Muestra también cómo responde un botón al tocarlo y cómo entra una tarjeta: movimientos cortos, y ninguno si la persona pidió menos movimiento. Revisa que los colores de las secciones no se confundan entre sí, también como los ve una persona con daltonismo, y que el rosado de Deudas no parezca el rojo de "vencido".
```

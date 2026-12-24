# Diseño nuevo de Finko: revisión y ajustes

> Revisado: 2026-12-24. **Estado: dibujado, sin aprobar.** El usuario está mirando la propuesta y va a decir qué le llama la atención.
> **Lienzo:** ["Finko · Tres diseños"](https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S). Se pidieron tres diseños y trae uno: Inicio y Día a día, en claro y oscuro, y una comparación con el Inicio de hoy.
> **Hasta que se apruebe, manda lo de hoy** ([DISENO](../DISENO.md), sección 1). El texto con el que se pidió está en la historia de este archivo.

## 1. Lo que ya había pedido el usuario, contra la propuesta

Sale de [DISENO](../DISENO.md), de la página "Contexto" de "Finko · Rediseño" y de los ADR. Lo que solo se dijo en un chat no está acá.

| Lo pedido | ¿Cumple? | Qué se ve |
|---|---|---|
| Inicio es un cartel, en su orden y sin estadísticas ([287](../DECISIONS/287-inicio-es-un-cartel.md)) | sí | suma una tira con los días del calendario |
| Los avisos viven en Inicio; las secciones, tranquilas ([284](../DECISIONS/284-los-avisos-viven-en-inicio.md)) | sí | "Pasó su límite" va en su fila |
| Rojo para lo vencido, ámbar para cuidado | sí | |
| Un consejo a la vez ([286](../DECISIONS/286-finko-te-aconseja-en-inicio.md)) | sí | |
| Logos de los bancos y Tino original, uno por pantalla | sí | |
| Las cifras cuadran | sí | sumadas las dos pantallas |
| Contraste y 44 px en lo que se toca | sí | medido en claro y oscuro |
| Sin perder velocidad | sí, en el dibujo | letra de 19 KB (hoy 76), un degradado en Inicio (hoy 2) y una sola sombra, como hoy. Falta medirlo programado |
| Un color para cada parte ([272](../DECISIONS/272-un-color-para-cada-parte.md)) | **no** | Día a día queda gris. El azul es a la vez el arriendo y "Carro o moto" |
| El tamaño dice cuánto se gastó ([276](../DECISIONS/276-dia-a-dia-por-piezas.md)) | **no** | cambia las piezas por una barra y una lista, con un color por categoría, que el 276 descartó |
| Un solo botón lleno por pantalla | **no** | en Inicio hay tres: "Ya la pagué", "Ver mi plan" y "Verla" |
| Lo que informa lleva la forma del logo; lo que se toca es redondo | **no** | todo es redondo |
| Pocas cajas | **a medias** | cada grupo va en su caja, e Inicio queda 10 % más largo (2.188 px contra 1.983) |
| Íconos propios de Finko ([023](../DECISIONS/023-lenguaje-de-iconografia-propio.md)) | **no** | usa una familia genérica (Phosphor) |
| Nada se monta ni se corta en 320 px con la letra al 130 % | **no** | "Davivienda" se monta sobre $410.000 y las cifras grandes se salen |

**Si se aprueba, toca:** el ADR 285 (portada y hoja), el 276 (Día a día), el 127 (las dos letras) y todas las pantallas del teléfono que ya usan el aspecto de hoy.

## 2. Ajustes para Claude Design (borrador, no pegar todavía)

Se completa con lo que diga el usuario.

```
Sobre la propuesta de este lienzo: https://claude.ai/artifact/L6xhgqnbANG678imEM2R1S
Corrige en las mismas pantallas, sin crear versiones nuevas. No cambies textos ni cifras. Escríbeme en español sencillo.

1. Cada sección con su color. Inicio se queda en verde. Día a día abre con un degradado suave de su durazno, como el verde de Inicio. Los colores están en "Sistema · Un color para cada parte", en https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
2. "En qué se va" vuelve a las piezas: la categoría que más se llevó es la más grande. Van en tonos de durazno, no en un color por categoría: en Finko el color dice en qué parte estás.
3. Un solo botón lleno por pantalla. En Inicio es "Ya la pagué"; "Ver mi plan" y "Verla" van suaves.
4. Lo que solo informa lleva la forma del logo de Finko. Lo redondo queda para lo que se toca.
5. Usa los íconos de Finko, los de "Inicio · Pantalla principal" del otro lienzo.
6. Menos cajas, para que Inicio no sea más largo que el de hoy.
7. En 320 px con la letra al 130 %, el valor baja a su propio renglón y la cifra grande se achica hasta caber. Muéstralo.

Al terminar, revisa claro y oscuro, actualiza "Comparar" y detente.
```

# Mensaje a Claude Design: Día a día, en dos cuadros

> Revisado: 2026-12-26. **Estado: dibujado y revisado el 2026-12-26. Falta que el usuario lo apruebe.** No lleva imágenes. Lo tiene la cuenta de Linay.
> **Qué pidió el usuario (2026-12-26):** que ninguna ventana abrume. Que cada apartado tenga cuadros como los de Inicio, con poca información a la vez. Al abrir Gastos sale de primero un análisis, y eso es lo que más carga. La meta: todo bien distribuido y que guíe a la persona.
> **Lo que confirmó el usuario (2026-12-26):** el principal es el historial, después va el análisis, y los consejos se quedan en Inicio. **Falta que apruebe, con el dibujo:** el nombre del segundo cuadro, "En qué se va", para no confundirlo con la ventana Análisis.
> **No se programa nada** hasta que esté dibujado y aprobado.

## Revisión del dibujo (2026-12-26)

- **Quedó como se pidió:** los dos cuadros en los tres niveles, claro y oscuro; de 320 a 430 px; la letra al 130 %; las sumas; los casos especiales; "Contexto" y las notas "Cambios" intactas.
- **Propuesto por Claude, por aprobar:** "Análisis" dice "Ver más en Análisis", como "Ver todo en Movimientos". Quien llega por primera vez no sabe qué abre esa palabra sola.
- **Con la aprobación:** en Fijos, detrás de "Pasar a Fijos", se ve todavía el Día a día anterior. Y "Contexto", punto 13, nombra Fijos en lo que está en la app y también en lo que falta.

## Qué cambia de lo ya decidido

| Dónde | Hoy | Con esto |
|---|---|---|
| [ADR 276](../DECISIONS/276-dia-a-dia-por-piezas.md), la pantalla | "En qué se va" abre la ventana y la semana va debajo | Una de las dos a la vez, y primero el historial. Las piezas y las semanas no cambian por dentro |
| [ADR 310](../DECISIONS/310-dia-a-dia-con-el-estilo-nuevo.md), D1 y D3 | Lo mismo, y "12 gastos" va debajo del total | "12 gastos" pasa al cuadro, para no decirlo dos veces |
| [ADR 309](../DECISIONS/309-inicio-por-grupos.md), D1 | Los cuadros son solo de Inicio, y cada uno lleva su color | También en una sección, los dos con el color de esa sección |

**Se conserva:** los consejos y los avisos, solo en Inicio (310 D5, 284); el + solo registra y la sección guarda su historial (298); una categoría que se pasó se avisa en Inicio, así que el cuadro cerrado no lleva alerta. OBJETIVO no cambia: la ventana sigue respondiendo "¿cuánto llevo y en qué?".

## Al programarlo

- `htmlArriba()` y `htmlAbajo()`, en `modules/dominio/gastos/dia.js`, ya están separadas: cada una pasa a un cuadro. El ritmo de Avanzado va con "En qué se va".
- **Qué abre cada camino:** los consejos de Inicio con "Ver gastos" (límite cerca, ritmo, avances, gastar más de lo que entra: `consejos-cuales.js` e `inicio-cuidado.js`) abren "En qué se va". Lo demás, "Historial". Buscar y el "Ver" del + abren el recibo del gasto; al cerrarlo, la ventana sigue como estaba.
- Solo en el teléfono. El computador no cambia.

## Para después, sin tocar todavía

Cuando este dibujo guste, se propone igual en los demás. Los trabaja la cuenta de Esteban.

| Apartado | Cuadros |
|---|---|
| **Fijos** | "Por pagar" (abre primero) y "Pagados". Falta decidir dónde van "Este mes no tocan" y "En pausa" |
| **Deudas** | "Por pagar" (abre primero) y "Ya pagadas". Va dentro de su pedido, que está guardado |
| **Límites** | Sin cuadros: ya responde una sola pregunta |

## El texto

```
Quiero que Finko no abrume: que todo quede bien distribuido, que cada ventana muestre poco a la vez y que guíe a la persona. En Inicio funcionó muy bien con Urgente, Pendientes y Consejos. Ahora hagámoslo en la ventana 4, Día a día. Solo en esa: si me gusta, seguimos con las demás.
Es este mismo lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo.

Las notas "Cambios" de cada página son mías: no las borres ni las muevas, y no apliques lo que dicen si no te lo pido. Si creas una página, ponle las suyas, iguales a las demás.

1. QUÉ CAMBIA
Hoy, al abrir Día a día sale todo seguido: en qué se va el dinero, esta semana, las semanas anteriores y, en Avanzado, el promedio. Es mucho para una sola pantalla.
Ahora, debajo del total van dos cuadros, con uno solo abierto:
- "Historial": abre primero. Lleva "Esta semana", día por día; "Semanas anteriores", cerradas; y "Ver todo en Movimientos".
- "En qué se va": lleva las piezas por categoría y el enlace "Análisis". En Avanzado, también el promedio diario y el estimado.
Lo de adentro queda como ya está dibujado: las mismas piezas, los mismos renglones y las mismas cifras. Solo se reparte.
La portada no cambia: "Gastaste en diciembre", el total y, debajo, "Sin contar fijos ni deudas". "12 gastos" pasa al cuadro de Historial.

2. CÓMO SON LOS CUADROS
- La misma pieza de los tres cuadros de Inicio, ahora de a dos: el ícono plateado de línea gruesa, el nombre y cuántos hay. Forman una sola figura, redonda por fuera y en punta entre los dos.
- Historial dice "12 gastos" y En qué se va, "9 categorías".
- Los dos llevan el degradado de Día a día, no rojo ni verde. El abierto, con su color vivo y la marca dorada; en el cerrado se apaga solo el fondo, y su letra se lee igual.
- No se pueden confundir con las pestañas de Gastos (Día a día, Fijos, Deudas y Límites). Las pestañas van arriba, sobre el color, en su riel. Los cuadros van abajo, en la hoja clara, más altos y con ícono.
- Dentro de "Historial" no se repite el nombre: empieza en "Esta semana". Dentro de "En qué se va" tampoco: su enlace "Análisis" va al final, en su propio renglón, con su sello, como "Ver todo en Movimientos".
- Debajo de los cuadros, una línea dice para qué sirve el abierto, como en Inicio: "Lo que gastaste, día por día." y "Dónde se te va más dinero.". En Principiante sale siempre; en Intermedio y Avanzado, solo la primera vez: ahí va en "Piezas de Día a día", no en sus teléfonos.
- Al tocar un cuadro cambia lo de abajo. La portada y los cuadros no se mueven.
- El cuadro cerrado no lleva alertas: lo que se pasó de su límite se avisa en Inicio.
- Aquí no van consejos: siguen solo en Inicio.

3. CUÁL ABRE
- Al entrar a Día a día, siempre Historial.
- Desde un consejo de Inicio que dice "Ver gastos", En qué se va.
- Desde "Ver estos 4 gastos", en Tu semana, Historial, con esa semana abierta.
- Al anotar un gasto con el +, Historial, con el gasto de primero.
- Al cambiar de mes, corregir, borrar o cerrar una hoja, sigue el que estaba abierto.

4. LOS TRES NIVELES
- Principiante: la línea que dice para qué sirve el cuadro. Historial, sin la categoría debajo de cada nombre. En qué se va, con "Es donde más se te va" y sin barra.
- Intermedio: la categoría debajo de cada nombre, y cuánto queda del límite.
- Avanzado: los porcentajes, el promedio diario y el estimado.
Los cuadros son iguales en los tres.

5. LA PÁGINA
La misma tabla de cinco filas, sobre los mismos teléfonos y con los mismos datos.
- Fila "Hoy": vuelve. Son "Los tres niveles" en claro, tal como están ahora.
- "Los tres niveles", en claro y en oscuro: con Historial abierto.
- Un grupo nuevo después de ese, en claro y en oscuro: "En qué se va, abierto", con los tres niveles. Son los únicos teléfonos nuevos.
- "Mirar más de cerca": Mercado, Restaurantes y "Otras 5" se abren desde En qué se va, así que detrás de la hoja se ve ese cuadro abierto. La semana abierta y el mes, desde Historial.
- "Cada gasto es un recibo", "Corregir y borrar" y "Un gasto en dólares": detrás se ve Historial.
- "Tamaños": Avanzado, con En qué se va abierto, que es el que más datos muestra.
- "Para tocar": los dos cuadros se abren. También en los demás "Tócalo" que pasan por Día a día.
- Actualiza "Piezas de Día a día" en Sistema Finko.

6. CASOS ESPECIALES
- La primera vez, sin gastos: no salen los cuadros. Queda como está, con "Anotar un gasto".
- Un solo gasto: salen los dos, "1 gasto" y "1 categoría".
- Un mes que ya pasó: Historial empieza en su última semana, abierta. Si ese mes no tuvo gastos, no salen los cuadros.
- Hoy sin gastos: Historial dice "No has anotado gastos" debajo de Hoy, como ahora.
- Al límite, en 360 px y con la letra al 130 %: nombres larguísimos y $999.999.999.999. El nombre de un cuadro baja de renglón antes que cortarse, y los dos quedan del mismo alto.
- Los montos ocultos: los cuadros siguen diciendo cuántos hay. Las piezas quedan iguales, sin barra ni porcentaje.
- No se guardó el cambio: el aviso va entre los cuadros y la lista.
- Corregir y borrar llevan "Deshacer", arriba de la pantalla, como hoy.
- Aquí no hay pagos vencidos: esos van en Fijos y en Deudas.

7. PARA "CONTEXTO"
- Una regla nueva, para todas las ventanas: todo va bien distribuido y guía a la persona. Muestra una cosa a la vez, dice para qué sirve, y lo demás queda a un toque, a la vista y con su nombre. Nada se esconde sin decir dónde está.
- Los cuadros ya no son solo de Inicio. En una sección son dos, con el color de esa sección, y nunca repiten los consejos.
- Punto 13: Día a día queda por aprobar, con los dos cuadros. En la app sigue como estaba.
- Punto 13: Fijos está aprobada, pero todavía no está publicada en la app. Corrígelo.

8. CÓMO REVISAR
En 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro. Ninguna palabra se parte, ninguna cifra se corta y lo que se toca mide 44 o más. Cada cuadro se reconoce sin depender del color. En 393 px, al entrar, se ven completos la portada, los dos cuadros y al menos el primer gasto de hoy. Las sumas:
- Historial: $234.600, $322.700, $654.500 y $74.900 son $1.286.700, en 12 gastos.
- En qué se va: $598.900, $189.900, $186.000, $120.000 y $191.900 son $1.286.700. Cuatro categorías y "Otras 5" son 9.
- Al corregir el almuerzo a $11.000: hoy suma $20.500; esta semana, $223.600; y el mes, $1.275.700.
- Al borrar "Cine", de $52.000: la semana del 7 al 13 queda en $602.500, con 2 gastos; el mes, en $1.234.700, con 11 gastos y 8 categorías.

9. AL TERMINAR
Borra lo que reemplazaste. Pon el rótulo "Por aprobar" en la página, sin tapar mis notas. Actualiza "Contexto". Dime en una lista corta y numerada qué cambiaste, qué cambia en las demás ventanas y qué se repite. No empieces Fijos ni Deudas. Detente ahí.
```

# Pedido a Claude Design: Ahorro

> Revisado: 2026-12-28. **Estado: por dibujar, después de [las correcciones](correcciones-del-lienzo.md).** Orden en [RELEVO](../RELEVO.md), sección 3.
> **La parte 4 ya es Guardado,** con lo que el usuario escogió el 2026-12-28 ([detalle](ahorro-sin-meta.md)). La natillera sale de Metas.
> **Se pega con** las ocho imágenes `hoy-8` a `hoy-11`, dos por ventana (la app de hoy con datos inventados). Son las ventanas 8 a 11 del lienzo.
> **Al pegarlo se aceptan tres propuestas:** "Sacar" pasa del + a la sección Fondo ([ADR 298](../DECISIONS/298-el-mas-solo-registra.md) ya lo prevé), el aviso de "completa primero tu fondo" pasa a Inicio ([ADR 284](../DECISIONS/284-los-avisos-viven-en-inicio.md) D6 lo dejó pendiente), y un CDT vencido pregunta qué pasó con ese dinero (BUG-047).
> **Al programar:** "Empezar mi fondo" no sale de la app hasta que el + pregunte los meses ([ADR 289](../DECISIONS/289-la-seccion-no-repite-el-mas.md) D3).

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
Son cuatro ventanas: 8 Fondo, 9 Reservas, 10 Metas y 11 Guardado, que hoy se llama Inversión. Crea cada una en su lugar cuando le toque. Las imágenes adjuntas llevan ese número y son la app de hoy, con datos inventados. Sirven para comparar y para saber qué hay, no para copiar su aspecto.
No quites datos ni funciones que ya existen sin preguntarme. Si algo choca con lo ya dibujado o ves una forma más simple, dímelo antes de dibujar.

QUÉ QUIERO
Ahorro todavía no tiene el diseño nuevo. Quiero entender en segundos cuánto tengo guardado, para qué es y cuánto me falta, y poder aportar ahí mismo.

VAMOS POR PARTES
Son cuatro pestañas. Haz solo la primera y detente. Cuando te escriba "sigue", haces la siguiente: 1. Fondo. 2. Reservas. 3. Metas. 4. Guardado.

REGLAS DE AHORRO (súmalas a "Contexto")
- Aportar al fondo no saca dinero de ninguna cuenta: solo lo aparta. Aportar a una reserva o una meta, y guardar en Guardado, sí lo saca.
- Completa no es gastada: una meta o una reserva completa sigue contando hasta que la persona toca "Ya la usé".
- Aquí se aporta, se saca, se corrige y se ve el historial. Crear una nueva es del +.
- El + de cada pestaña lleva su título, sus ejemplos, que cambian cada vez que se abre, y solo las formas que sirven ahí, como en Gastos. Reservas, Metas y Guardado abren directo lo nuevo. Los de Reservas, Metas e inversiones ya están en Registrar: no los repitas. Faltan los de natillera, alcancía y dinero en casa: dibújalos en esta ventana.
- La sección es tranquila: dice cómo va cada cosa, sin tarjetas de aviso. En Inicio ya salen "Tu reserva para la matrícula va atrás" y "Tu CDT vence". "Conviene completar tu fondo primero", que hoy sale en Metas y en Inversión, pasa a ser un consejo de "Finko te aconseja". Dime cómo quedaría, sin cambiar Inicio.

1. FONDO
Responde "¿cuántos meses aguanto si pasa algo?". Es el dinero para una emergencia y se mide en meses de gastos fijos.
- No se puede perder: cuántos meses cubre y de cuántos; hasta qué fecha alcanzaría; cuánto tiene y cuánto falta; "Este dinero sigue en tus cuentas"; el compromiso del mes (cuánto lleva, cuántos días quedan y cambiarlo); la lista de aportes; y qué parte de lo que recibe le queda.
- Acciones: "Aportar", "Sacar", que hoy solo está en el +, y "Ajustar" (cuántos meses, con cuánto empezó, dónde lo guarda, desactivarlo).
- Al aportar se ofrece su compromiso o lo que falta, con fecha y nota. Al sacar se ve cuántos meses quedan cubiertos. Dime cómo queda el + de Fondo sin "Sacar", sin cambiarlo.
- Casos: sin empezar, con un botón que abre su +, donde ya está dibujado elegir 1, 3 o 6 meses; sin gastos fijos anotados, con la meta en pesos, como en Registrar; completo; después de sacar una parte; guardado donde no está a la mano, que no cuenta en el disponible.

2. RESERVAS
Responde "¿qué viene y cuánto tengo listo?". Es dinero para compras que llegan solas, se olvidan y pesan: el SOAT, la matrícula, la ropa, los regalos, el aseo.
- No se puede perder: el total reservado; "Listas para usar" y "Más adelante"; de cada una, cuánto lleva, para cuándo es y en cuántos días; dónde debería ir hoy; "Vas 2 aportes atrás", sin regañar.
- Al tocar una: su avance, el plan de aportes, cuánto falta, si se repite cada año, aportar, corregir y eliminar.
- "Ya la usé": dice que queda como un gasto en Otros y que no toca las cuentas, porque ese dinero ya había salido. Si se repite, vuelve a empezar.
- Casos: vacía, con el puente a Límites para quien quería un tope; una sola; ocho; atrasada; lista y con la fecha encima; la fecha pasó y no se completó.

3. METAS
Responde "¿cuánto me falta para lo que quiero?". Una meta es algo que la persona quiere lograr; una reserva, algo que va a llegar.
- No se puede perder: cuánto ha reunido entre todas y qué parte es; las que tienen plazo, de la más cercana a la más lejana, con cuánto falta, en cuántos días y cuánto aportar; las que no tienen plazo; las logradas.
- Al tocar una: cuánto necesita, para cuándo, qué es, dónde lo guarda, una nota y sus aportes. Se corrige tocando el dato.
- Al aportar: de qué cuenta sale y cuánto queda en ella, su cuota o lo que falta, y cómo sube el avance.
- La meta de un viaje ya está aprobada y en la app: una ruta con un avión que empieza en 0 y avanza con cada aporte. No la rediseñes: ponla en su lugar y dime si otras metas deberían tener su propio recorrido.
- Casos: vacía, con el puente a Reservas; una sola; muchas; atrasada; sin plazo; recién lograda, con "Ya la usé"; la cuenta no alcanza para aportar.

4. GUARDADO (reemplaza a Inversión, y ese es su nombre nuevo)
Responde "¿qué tengo guardado sin un plan, y qué está creciendo?". Es lo que se ahorra sin pensar en para qué. Fondo es para emergencias, Reservas para lo que llega solo, Metas para algo que se quiere lograr; lo demás va aquí.
- Qué se puede tener: una natillera, una alcancía, dinero en casa u otro ahorro; CDT y fondos; acciones y Bitcoin. Lo que se ofrece depende del nivel.
- No se puede perder: el total guardado y, aparte, lo que está en inversiones.
- Alcancía y dinero en casa: cuánto hay y lo que se ha puesto. Sin meta, sin fecha y sin barra de avance. Acciones: "Guardar más" y "Sacar", que pregunta a qué cuenta llega.
- Natillera: con quién es, la cuota y cada cuánto, cuánto lleva puesto y cuándo la entregan, casi siempre en diciembre. Al recibirla, "Me la entregaron" pregunta cuánto llegó y a qué cuenta: puede ser más, por los intereses y las rifas, o menos, si debía. Se dice la diferencia sin asustar. No prometas cuánto va a ganar. Un préstamo de la natillera va en Deudas.
- Al guardar, el dinero sale de una cuenta y deja de contar en "Puedes gastar". Lo que ya estaba guardado se anota con "Ya lo tenía" y no mueve cuentas.
- "¿Ya sabes para qué es?" pasa ese ahorro a Fondo, Reservas o Metas, sin perder nada. Dibuja qué se ve al pasarlo y cómo se deshace.
- Inversiones: cuánto puso y cuánto ganaría al vencer; cuánto puso la persona y cuánto pone el tiempo; en qué etapa va; de cada una, su tasa, su plazo y cuándo vence; y "Son cálculos con la tasa y el plazo que registraste, no una promesa". No se aporta ni hay barra de avance: se registran completas. "Tasa efectiva anual" se explica en una línea.
- Un CDT que ya venció: la fila lo dice y pregunta qué pasó con ese dinero. "Lo renové", "Me lo devolvieron", y a qué cuenta llegó, o "Todavía no sé".
- Casos: vacío en cada nivel; solo una alcancía; una natillera atrasada, una que se entrega esta semana y una que entregó menos; una inversión sin plazo; la que gana menos que la inflación, dicho sin asustar; un Principiante que ya tenía un CDT.

LOS TRES NIVELES
- Principiante: una frase que le diga qué sigue. En Guardado se le ofrecen natillera, alcancía, dinero en casa y otro.
- Intermedio: todo lo de arriba; en Guardado se suman CDT y fondos.
- Avanzado: porcentajes, tasas y lo que rinde de verdad después de la inflación; en Guardado se suman acciones y Bitcoin. Sin consejos.
- Lo que la persona ya anotó se ve siempre, en cualquier nivel.

CÓMO ENTREGARLO
- Cada ventana va con la plantilla de "Contexto": cuatro filas (Hoy; Con el cambio, tema claro; Con el cambio, tema oscuro; Tamaños), con los tres niveles de columnas. Lo que se abre al tocar y los casos especiales van en sus propias páginas, justo después, en claro y oscuro. Máximo cinco teléfonos por fila, cada uno una sola vez.
- La imagen con los tres niveles es la fila "Hoy" de su ventana. La que dice "al tocar" solo te muestra lo que se abre hoy: no va en el lienzo.
- Si en "Cambios por aplicar" hay algo de una ventana, aplícalo en ella y sácalo de ahí.
- En Casos especiales van también los montos ocultos y algo que no se pudo guardar.
- En Sistema Finko, sus piezas, su movimiento, las búsquedas que llegan aquí, con máximo dos toques, y su lista de revisión.
- Con las personas del lienzo y sus mismos datos, también Camilo, que casi no ha anotado nada. Lo que inventes, súmalo a "Contexto".
- Las fichas llenan el renglón, sin huecos. Los textos van de corrido y solo bajan si no caben. Ninguna palabra se parte y ninguna cifra se corta.
- Si Tino ayuda en una pantalla, deja su espacio marcado y escribe la idea. No lo dibujes: los dibujos los hago yo. La pantalla se ve completa sin él.
- Lo guardado aquí debe dar igual en Inicio, Mis cuentas, Movimientos y Análisis.

AL TERMINAR CADA PESTAÑA
Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y, en una lista numerada, qué cambia en las demás ventanas por esto y qué se repite en otra. Detente ahí. Si escribo "sigue", apruebo la ventana y la lista: aplícala en cada una, borra lo anterior y haz la pestaña que sigue.
```

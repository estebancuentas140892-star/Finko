# Pedido a Claude Design: Ahorro

> Revisado: 2026-12-24. **Estado: por pegar, después de [las correcciones](correcciones-del-lienzo.md).** Orden en [RELEVO](../RELEVO.md), sección 3.
> **Se pega con** las ocho imágenes `hoy-8` a `hoy-11`, dos por ventana (la app de hoy con datos inventados). Son las ventanas 8 a 11 del lienzo.
> **Al pegarlo se aceptan tres propuestas:** "Sacar" pasa del + a la sección Fondo ([ADR 298](../DECISIONS/298-el-mas-solo-registra.md) ya lo prevé), el aviso de "completa primero tu fondo" pasa a Inicio ([ADR 284](../DECISIONS/284-los-avisos-viven-en-inicio.md) D6 lo dejó pendiente), y un CDT vencido pregunta qué pasó con ese dinero (BUG-047).
> **Al programar:** "Empezar mi fondo" no sale de la app hasta que el + pregunte los meses ([ADR 289](../DECISIONS/289-la-seccion-no-repite-el-mas.md) D3).

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
Son cuatro ventanas: 8 Fondo, 9 Reservas, 10 Metas y 11 Inversión. Crea cada una en su lugar cuando le toque. Las imágenes adjuntas llevan ese número y son la app de hoy, con datos inventados. Sirven para comparar y para saber qué hay, no para copiar su aspecto.
No quites datos ni funciones que ya existen sin preguntarme. Si algo choca con lo ya dibujado o ves una forma más simple, dímelo antes de dibujar.

QUÉ QUIERO
Ahorro todavía no tiene el diseño nuevo. Quiero entender en segundos cuánto tengo guardado, para qué es y cuánto me falta, y poder aportar ahí mismo.

VAMOS POR PARTES
Son cuatro pestañas. Haz solo la primera y detente. Cuando te escriba "sigue", haces la siguiente: 1. Fondo. 2. Reservas. 3. Metas. 4. Inversión.

REGLAS DE AHORRO (súmalas a "Contexto")
- Aportar al fondo no saca dinero de ninguna cuenta: solo lo aparta. Aportar a una reserva, una meta o una inversión sí lo saca.
- Completa no es gastada: una meta o una reserva completa sigue contando hasta que la persona toca "Ya la usé".
- Aquí se aporta, se saca, se corrige y se ve el historial. Crear una nueva es del +.
- El + de cada pestaña lleva su título, sus ejemplos, que cambian cada vez que se abre, y solo las formas que sirven ahí, como en Gastos. Reservas, Metas e Inversión abren directo lo nuevo. Sus formularios ya están en Registrar: no los repitas.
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
- Casos: vacía, con el puente a Reservas; una sola; muchas; atrasada; sin plazo; recién lograda, con "Ya la usé"; la cuenta no alcanza para aportar.

4. INVERSIÓN
Responde "¿qué tengo, cuándo vence y cuánto gana?".
- No se puede perder: cuánto puso y cuánto ganaría al vencer; cuánto puso la persona y cuánto pone el tiempo; en qué etapa va; de cada una, su tasa, su plazo y cuándo vence; y "Son cálculos con la tasa y el plazo que registraste, no una promesa".
- Aquí no se aporta ni hay barra de avance: una inversión se registra completa. "Tasa efectiva anual" se explica en una línea.
- Caso nuevo, un CDT que ya venció: la fila lo dice y pregunta qué pasó con ese dinero. "Lo renové", "Me lo devolvieron", y a qué cuenta llegó, o "Todavía no sé".
- Casos: vacía; una sola; sin plazo; la que gana menos que la inflación, dicho sin asustar.

LOS TRES NIVELES
- Principiante: una frase que le diga qué sigue. No ve Inversión, salvo que ya tenga una.
- Intermedio: todo lo de arriba.
- Avanzado: porcentajes, tasas y lo que rinde de verdad después de la inflación. Sin consejos.

CÓMO ENTREGARLO
- Cada ventana va con la plantilla de "Contexto": cinco filas (Hoy; Con el cambio, tema claro; Con el cambio, tema oscuro; Tamaños; Para tocar), con los tres niveles de columnas. Todo va en una sola página: lo que se abre al tocar y los casos especiales siguen hacia la derecha, en grupos con su título, cada oscuro debajo de su par claro. Máximo cinco teléfonos por grupo, cada uno una sola vez.
- La imagen con los tres niveles es la fila "Hoy" de su ventana. La que dice "al tocar" solo te muestra lo que se abre hoy: no va en el lienzo.
- Si en "Cambios por aplicar" hay algo de una ventana, aplícalo en ella y sácalo de ahí.
- En Casos especiales van también los montos ocultos, algo que no se pudo guardar y un teléfono "Al límite", con los datos de prueba del punto 11 de "Contexto": el nombre pegado, el nombre largo y un total de $999.999.999.999. Nada se sale, se monta ni empuja un botón o el ojo.
- En Sistema Finko, sus piezas, su movimiento, las búsquedas que llegan aquí, con máximo dos toques, y su lista de revisión.
- Con las personas del lienzo y sus mismos datos, también Camilo, que casi no ha anotado nada. Lo que inventes, súmalo a "Contexto".
- Cada dato en su línea y sin punto final: "Debes $5.000.000" y, debajo, "Bancolombia queda en $3.000.000". Máximo dos por ficha o aviso; el resto, al tocar. Una comparación, como "Llevas $186.000 de $150.000", es un solo dato.
- Las fichas llenan el renglón, sin huecos. Los nombres y las explicaciones van de corrido y solo bajan si no caben. Ninguna palabra se parte y ninguna cifra se corta.
- Si Tino ayuda en una pantalla, deja su espacio marcado y escribe la idea. No lo dibujes: los dibujos los hago yo. La pantalla se ve completa sin él.
- Lo guardado aquí debe dar igual en Inicio, Mis cuentas, Movimientos y Análisis.

AL TERMINAR CADA PESTAÑA
Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y, en una lista numerada, qué cambia en las demás ventanas por esto y qué se repite en otra. Detente ahí. Si escribo "sigue", apruebo la ventana y la lista: aplícala en cada una, borra lo anterior y haz la pestaña que sigue.
```

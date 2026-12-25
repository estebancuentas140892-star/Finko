# Pedido a Claude Design: Calendario

> Revisado: 2026-12-24. **Estado: por pegar, después de [las correcciones](correcciones-del-lienzo.md).** Orden en [RELEVO](../RELEVO.md), sección 3.
> **Se pega con** `hoy-16-calendario` y `hoy-16-calendario-al-tocar` (la app de hoy con datos inventados). Es la ventana 16 del lienzo.
> **Al pegarlo se aceptan dos propuestas:** el recordatorio nuevo pasa al +, donde hoy no está, y Avanzado ve cómo queda el dinero día a día. En la app, "Nuevo" sigue en la sección hasta programarlo.
> **Sin resolver:** "Te queda en diciembre" acá y "Puedes gastar" en Inicio se calculan distinto (BUG-041). Es de la lógica y se decide aparte.

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
Es la ventana 16, Calendario: créala en su lugar. Las dos imágenes adjuntas son la app de hoy, con datos inventados. Sirven para comparar y para saber qué hay, no para copiar su aspecto.
No quites datos ni funciones que ya existen sin preguntarme. Si algo choca con lo ya dibujado o ves una forma más simple, dímelo antes de dibujar.

QUÉ QUIERO
Ver qué pagos vienen, cuándo entra dinero y si alcanza, sin hacer cuentas.

REGLAS (súmalas a "Contexto")
- Calendario responde "¿qué sigue y cuándo?". Se llega desde Más y desde su renglón en Inicio, al final de Por resolver.
- Se llena solo con los fijos, las cuotas, los ingresos y el plan de metas y reservas. Aquí no se crean pagos.
- Los avisos viven en Inicio. Calendario muestra las fechas.
- Un recordatorio es para lo que no es un pago: una cita en el banco, renovar el SOAT.
- Finko cerrada no puede avisar. Quien suena es el calendario del teléfono, si la persona lleva ahí sus fechas. Se escribe "Lo verás en Inicio", nunca "Finko te avisa".

NO SE PUEDE PERDER
- Cuánto le queda en el mes, cuánto entra y cuánto sale, y lo próximo con su día.
- El mes completo, y pasar al anterior o al siguiente. Cada día dice si sale un pago, ya se pagó, entra un ingreso, hay un recordatorio o algo se venció. Que se distinga sin depender del color y sin una leyenda larga.
- La lista por días, ordenada por cuándo llega el siguiente ingreso: qué se paga antes y qué después.
- Lo que ya se pagó en el mes, plegado.
- Lo que vuelve otro mes, como "El agua vuelve en enero. Cerca de $61.000, el miércoles 20". Antes salía en Novedades de Inicio y ahora va aquí.
- Tus recordatorios: qué, qué día, a qué hora, cada cuánto, cuántos días antes, y "A mi calendario" para llevarlo al teléfono.

AL TOCAR UN DÍA
Lo de ese día, con lo que entra y lo que sale. Cada cosa abre su detalle en su sección, y ahí se paga. Lo que cobran en otra moneda dice "Cerca de $35.000". En un día que no ha pasado se puede agregar un recordatorio.

EL + DE ESTA SECCIÓN
Pregunta "¿Qué tiene fecha?": Recordatorio, a lo ancho, y debajo Pago fijo e Ingreso, cada nombre en un solo renglón. El recordatorio es nuevo en el +: dibújalo con las mismas piezas de Registrar, y que al escribir "cita en el banco el martes a las 9" se llene solo. Los ejemplos cambian cada vez que se abre.

CASOS
- Vacío: que se entienda para qué sirve, sin mostrar un mes en blanco.
- Un día con seis cosas, y un mes con treinta.
- Un mes pasado y uno futuro. Lo futuro es una cuenta, no un hecho: dilo.
- Algo vencido.
- El dinero no alcanza antes del siguiente ingreso.
- Un pago que cae el 31 en un mes de 30 días, y uno que se paga cada dos meses o una vez al año.
- Sin ingreso anotado.
- Meses de cinco y de seis semanas. En 320 px cada día mide al menos 44.

LOS TRES NIVELES
- Principiante: lo próximo y si alcanza, en una frase.
- Intermedio: todo lo de arriba.
- Avanzado: cómo va quedando el dinero día a día hasta fin de mes. Antes salía en Inicio, como "Flujo hasta el 31".

CÓMO ENTREGARLO
- Va con la plantilla de "Contexto": cinco filas (Hoy; Con el cambio, tema claro; Con el cambio, tema oscuro; Tamaños; Para tocar), con los tres niveles de columnas. Todo va en una sola página: lo que se abre al tocar y los casos especiales siguen hacia la derecha, en grupos con su título, cada oscuro debajo de su par claro. Máximo cinco teléfonos por grupo, cada uno una sola vez.
- "hoy-16-calendario" es la fila "Hoy". La otra solo te muestra lo que se abre hoy: no va en el lienzo.
- Si en "Cambios por aplicar" hay algo de esta ventana, aplícalo y sácalo de ahí.
- En Casos especiales van también los montos ocultos, algo que no se pudo guardar y un teléfono "Al límite", con los datos de prueba del punto 11 de "Contexto": el nombre pegado, el nombre largo y un total de $999.999.999.999. Nada se sale, se monta ni empuja un botón o el ojo.
- En Sistema Finko, sus piezas, su movimiento, las búsquedas que llegan aquí, con máximo dos toques, y su lista de revisión.
- Con las personas del lienzo y sus mismos datos, también Camilo, que casi no ha anotado nada. Lo que inventes, súmalo a "Contexto".
- Cada dato en su línea y sin punto final: "Debes $5.000.000" y, debajo, "Bancolombia queda en $3.000.000". Máximo dos por ficha o aviso; el resto, al tocar. Una comparación, como "Llevas $186.000 de $150.000", es un solo dato.
- Las fichas llenan el renglón, sin huecos. Los nombres y las explicaciones van de corrido y solo bajan si no caben. Ninguna palabra se parte y ninguna cifra se corta.
- Si Tino ayuda en una pantalla, deja su espacio marcado y escribe la idea. No lo dibujes: los dibujos los hago yo. La pantalla se ve completa sin él. Mi idea para esta sección: de espaldas, en vertical, señalando con el lápiz una fecha en un calendario colgado en la pared.
- Lo que falta por pagar debe dar igual en Inicio, Fijos y Deudas.

AL TERMINAR
Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y, en una lista numerada, qué cambia en las demás ventanas por esto y qué se repite en otra. Detente ahí. Si escribo "sigue", apruebo la ventana y la lista: aplícala en cada una y borra lo anterior.
```

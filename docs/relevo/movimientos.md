# Pedido a Claude Design: Movimientos

> Revisado: 2026-12-24. **Estado: por pegar, después de la [tarjeta de crédito](tarjeta-de-credito.md) aprobada,** porque acá salen sus compras, avances y devoluciones.
> **Se pega con** `hoy-14-movimientos` y `hoy-14-movimientos-al-tocar` (la app de hoy con datos inventados). Es la ventana 14 del lienzo.
> **Al pegarlo se acepta una propuesta:** Avanzado ve los totales de lo que está filtrado.
> **Ojo al programar:** la fila de una inversión ya está en la app desde el 2026-12-25 (`movimientosDesdeInversiones()`): se le pone la forma nueva.

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
Es la ventana 14, Movimientos: créala en su lugar. Las dos imágenes adjuntas son la app de hoy, con datos inventados. Sirven para comparar y para saber qué hay, no para copiar su aspecto.
No quites datos ni funciones que ya existen sin preguntarme. Si algo choca con lo ya dibujado o ves una forma más simple, dímelo antes de dibujar.

QUÉ QUIERO
Movimientos es el historial completo de mi dinero: todo lo que entró, salió o cambió de lugar. Quiero encontrar algo de hace meses en segundos y entender por qué una cuenta subió o bajó.

REGLAS (súmalas a "Contexto")
- Movimientos responde "¿qué entró, qué salió y cuándo?".
- Aquí no se crea nada: se llena solo con lo que se hace en las demás secciones.
- El signo dice qué pasó. Con menos, salió. Con más, entró. Sin signo, no es un gasto: un aporte al fondo, un traslado entre cuentas o una compra con tarjeta de crédito.
- La compra con tarjeta no resta el día de la compra: resta el día que se paga la tarjeta. El resumen la dice aparte.
- El color no es la única señal.

NO SE PUEDE PERDER
- Por mes y por día, con lo que quedó de cada uno.
- Cada fila: qué fue, de qué sección viene, con qué cuenta y cuánto. Al tocarla se abre su detalle, y ahí se corrige o se elimina, con Deshacer.
- Tipos de fila: gasto, pago fijo, abono a una deuda, compra con tarjeta, ingreso, aporte al fondo, a una meta o a una reserva, lo que se usó de una de ellas, inversión, traslado, retiro del cajero, avance y devolución de una tarjeta, préstamo a alguien y lo que esa persona devolvió. Muéstralas todas.
- Un cobro en otra moneda: en grande, los pesos que salieron; debajo, lo que cobraron, "USD 10".
- Buscar y filtrar: cuándo, qué, dónde y con quién, y cuánto. El botón dice cuántos va a mostrar: "Ver 59 movimientos". Los filtros puestos se ven y se quitan de a uno.
- Descargar el mes, en PDF o en Excel.
- Cargar los meses anteriores.

MEJORA QUE QUIERO VER
Hoy la lista es muy larga y todo pesa igual. Propón cómo llegar rápido a un mes viejo y cómo leer un día sin repetir la misma cifra dos veces: cuando el día tiene un solo movimiento, hoy sale igual en el título y en la fila.

CASOS
- Vacía, y vacía porque todavía no hay cuentas.
- Una búsqueda sin resultados, con la salida a un toque.
- Un día con doce movimientos y un mes sin ninguno.
- Lo que se anotó antes de tener cuentas.
- Eliminar algo que movió una cuenta: se ve cómo queda el saldo y se puede deshacer.
- Algo que no se corrige aquí, como el gasto de una meta usada: di a dónde ir.

LOS TRES NIVELES
- Principiante: qué fue, cuándo y cuánto, con "Entró" y "Salió" en palabras.
- Intermedio: todo lo de arriba.
- Avanzado: más filas en la misma pantalla y los totales de lo que está filtrado.

CÓMO ENTREGARLO
- Va con la plantilla de "Contexto": cinco filas (Hoy; Con el cambio, tema claro; Con el cambio, tema oscuro; Tamaños; Para tocar), con los tres niveles de columnas. Todo va en una sola página: lo que se abre al tocar y los casos especiales siguen hacia la derecha, en grupos con su título, cada oscuro debajo de su par claro. Máximo cinco teléfonos por grupo, cada uno una sola vez.
- "hoy-14-movimientos" es la fila "Hoy". La otra solo te muestra lo que se abre hoy: no va en el lienzo.
- Si en "Cambios por aplicar" hay algo de esta ventana, aplícalo y sácalo de ahí.
- En Casos especiales van también los montos ocultos, algo que no se pudo guardar y un teléfono "Al límite", con los datos de prueba del punto 11 de "Contexto": el nombre pegado, el nombre largo y un total de $999.999.999.999. Nada se sale, se monta ni empuja un botón o el ojo.
- En Sistema Finko, sus piezas, su movimiento, las búsquedas que llegan aquí, con máximo dos toques, y su lista de revisión.
- Con las personas del lienzo y sus mismos datos, también Camilo, que casi no ha anotado nada. Lo que inventes, súmalo a "Contexto".
- Cada dato en su línea y sin punto final: "Debes $5.000.000" y, debajo, "Bancolombia queda en $3.000.000". Máximo dos por ficha o aviso; el resto, al tocar. Una comparación, como "Llevas $186.000 de $150.000", es un solo dato.
- Las fichas llenan el renglón, sin huecos. Los nombres y las explicaciones van de corrido y solo bajan si no caben. Ninguna palabra se parte y ninguna cifra se corta.
- Si Tino ayuda en una pantalla, deja su espacio marcado y escribe la idea. No lo dibujes: los dibujos los hago yo. La pantalla se ve completa sin él.
- Lo que quedó del mes debe dar igual en Análisis y en Calendario.

AL TERMINAR
Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y, en una lista numerada, qué cambia en las demás ventanas por esto y qué se repite en otra. Detente ahí. Si escribo "sigue", apruebo la ventana y la lista: aplícala en cada una y borra lo anterior.
```

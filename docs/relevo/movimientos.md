# Pedido a Claude Design: Movimientos

> Revisado: 2026-12-24. **Estado: por pegar, después de la [tarjeta de crédito](tarjeta-de-credito.md) aprobada,** porque acá salen sus compras, avances y devoluciones.
> **Se pega con** la imagen `05-movimientos` (la app de hoy con datos inventados).
> **Al pegarlo se acepta una propuesta:** Avanzado ve los totales de lo que está filtrado.
> **Ojo al programar:** la fila de una inversión todavía no existe en la app (BUG-046).

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
La imagen adjunta es la sección como está hoy, con datos inventados. Sirve para saber qué hay, no para copiar su aspecto ni sus cifras.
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
- Las mismas páginas de las demás secciones: Tócalo, Pantalla principal, Acciones paso a paso, Casos especiales, En oscuro, Tamaños (320, 360, 393 y 430 px, y letra al 130 %) y Textos largos y cortos.
- En Casos especiales van también los montos ocultos y algo que no se pudo guardar.
- En Sistema Finko, sus piezas, su movimiento, las búsquedas que llegan aquí, con máximo dos toques, y su lista de revisión.
- Con las personas del lienzo y sus mismos datos, también Camilo, que casi no ha anotado nada. Lo que inventes, súmalo a "Contexto".
- Las fichas llenan el renglón, sin huecos. Los textos van de corrido y solo bajan si no caben. Ninguna palabra se parte y ninguna cifra se corta.
- Si Tino ayuda en una pantalla, deja su espacio marcado y escribe la idea. No lo dibujes: los dibujos los hago yo. La pantalla se ve completa sin él.
- Lo que quedó del mes debe dar igual en Análisis y en Calendario.

AL TERMINAR
Trabaja en la misma pantalla y borra lo que reemplaces. Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y qué otras pantallas se afectan, sin cambiarlas. Detente ahí y espera mi visto bueno.
```

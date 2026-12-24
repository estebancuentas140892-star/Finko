# Pedido a Claude Design: Mis cuentas

> Revisado: 2026-12-24. **Estado: por pegar, después de la [tarjeta de crédito](tarjeta-de-credito.md) aprobada,** porque acá también se ven las tarjetas.
> **Se pega con** la imagen `04-mis-cuentas` (la app de hoy con datos inventados).
> **Al pegarlo se aceptan dos propuestas:** el + de esta sección pregunta lo suyo (cuenta, ingreso o transferencia), que el [ADR 298](../DECISIONS/298-el-mas-solo-registra.md) dejó para cuando hubiera diseño; y Avanzado ve cuánto se le va en cuota de manejo y 4x1000.
> **Al programar:** "Agregar cuenta" e "Ingreso fijo" salen de la sección cuando el + pida el cupo de una tarjeta y un ingreso que todavía no llega ([ADR 289](../DECISIONS/289-la-seccion-no-repite-el-mas.md) D3, MANO.2).

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
La imagen adjunta es la sección como está hoy, con datos inventados. Sirve para saber qué hay, no para copiar su aspecto ni sus cifras.
No quites datos ni funciones que ya existen sin preguntarme. Si algo choca con lo ya dibujado o ves una forma más simple, dímelo antes de dibujar.

QUÉ QUIERO
Abrir Mis cuentas y ver en segundos cuánto dinero tengo y dónde está, y mover, corregir o revisar una cuenta sin buscar.

REGLAS (súmalas a "Contexto")
- Mis cuentas responde "¿cuánto tengo y dónde está?".
- El dinero propio y el prestado nunca se suman. Las tarjetas de crédito van en su propio grupo, con el cupo que queda y cuánto debe.
- Ninguna cuenta queda por debajo de cero.
- Aquí se mueve, se corrige y se ve el historial. Crear algo nuevo es del +.

NO SE PUEDE PERDER
- Cuánto hay en total, y cuánto en bancos y cuánto en efectivo.
- Cada cuenta con su logo, su tipo y su saldo, y si está exenta del 4x1000.
- "Transferir o retirar": a otra cuenta tuya, lo saqué en efectivo, le pagué algo a alguien o le presté dinero. Al retirar se puede anotar lo que cobró el cajero, y el dinero llega a Efectivo.
- Tu ingreso: cuál es, qué día llega, el último que llegó, y los meses anteriores en Movimientos.
- "Distribuir mi ingreso": repartir lo que llegó entre pagos, ahorro y lo que queda, en tres pasos cortos. Hoy parece un formulario: hazlo sencillo.
- Las cuentas archivadas, al pie: cuántas son y cómo volver a usarlas.
- Tus tarjetas, como quedaron en el diseño de la tarjeta de crédito.

AL TOCAR UNA CUENTA
Su saldo y cómo corregirlo, el 4x1000, la cuota de manejo y su día, la llave o el número con "Copiar", ver sus movimientos, archivarla o eliminarla. Se corrige tocando el dato.

EL + DE ESTA SECCIÓN
Pregunta "¿Qué quieres agregar?": una cuenta, un ingreso o una transferencia. Usa los formularios que ya están en Registrar y no los repitas. El ingreso que se repite y todavía no llega también está ahí, en "¿Ya te llegó?". Lleva su título, sus ejemplos, que cambian cada vez que se abre, y solo las formas que sirven aquí.

CASOS
- Vacía: Finko ayuda a poner la primera cuenta, empezando por la que más usa.
- Una sola cuenta, y ocho.
- El saldo de Finko no coincide con el del banco: corregirlo y ver qué cambió.
- La cuenta no alcanza para lo que se quiere pasar.
- Un ingreso que debió llegar y no está anotado: "¿Ya te llegó?".
- Dos ingresos fijos, o uno que cambia cada mes.
- Archivar una cuenta que todavía tiene dinero. Cada cambio se puede deshacer.

LOS TRES NIVELES
- Principiante: cuánto tiene, dónde está y cuándo le llega el siguiente ingreso. Las palabras del banco, explicadas en una línea.
- Intermedio: todo lo de arriba.
- Avanzado: qué parte del dinero está en cada cuenta, que antes salía en Inicio, y lo que se va en cuota de manejo y 4x1000.

CÓMO ENTREGARLO
- Las mismas páginas de las demás secciones: Tócalo, Pantalla principal, Acciones paso a paso, Casos especiales, En oscuro, Tamaños (320, 360, 393 y 430 px, y letra al 130 %) y Textos largos y cortos.
- En Casos especiales van también los montos ocultos y algo que no se pudo guardar.
- En Sistema Finko, sus piezas, su movimiento, las búsquedas que llegan aquí, con máximo dos toques, y su lista de revisión.
- Con las personas del lienzo y sus mismos datos, también Camilo, que casi no ha anotado nada. Lo que inventes, súmalo a "Contexto".
- Las fichas llenan el renglón, sin huecos. Los textos van de corrido y solo bajan si no caben. Ninguna palabra se parte y ninguna cifra se corta.
- Si Tino ayuda en una pantalla, deja su espacio marcado y escribe la idea. No lo dibujes: los dibujos los hago yo. La pantalla se ve completa sin él.
- El total debe dar igual en Inicio.

AL TERMINAR
Trabaja en la misma pantalla y borra lo que reemplaces. Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y qué otras pantallas se afectan, sin cambiarlas. Detente ahí y espera mi visto bueno.
```

# Pedido a Claude Design: Calendario

> Revisado: 2026-12-24. **Estado: por pegar, espera el estilo.** Orden en [RELEVO](../RELEVO.md), sección 3.
> **Se pega con** la imagen `07-calendario` (la app de hoy con datos inventados).
> **Al pegarlo se aceptan dos propuestas:** el recordatorio nuevo pasa al +, donde hoy no está, y Avanzado ve cómo queda el dinero día a día. En la app, "Nuevo" sigue en la sección hasta programarlo.
> **Sin resolver:** "Te queda en diciembre" acá y "Puedes gastar" en Inicio se calculan distinto (BUG-041). Es de la lógica y se decide aparte.

```
Vas a continuar el rediseño de Finko en este lienzo: https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp
Lee completa la página "Contexto", en Sistema Finko, antes de cambiar algo: esas reglas y ese estilo mandan. Escríbeme en español sencillo.
Si no puedes editar este lienzo, dímelo y detente.
La imagen adjunta es la sección como está hoy, con datos inventados. Sirve para saber qué hay, no para copiar su aspecto ni sus cifras.

QUÉ QUIERO
Ver qué pagos vienen, cuándo entra dinero y si alcanza, sin hacer cuentas. Calendario responde "¿qué sigue y cuándo?".

REGLAS (súmalas a "Contexto")
- Se llena solo con los fijos, las cuotas, los ingresos y el plan de metas y reservas. Aquí no se crean pagos.
- Los avisos viven en Inicio. Calendario muestra las fechas.
- Un recordatorio es para lo que no es un pago: una cita en el banco, renovar el SOAT.
- Finko cerrada no puede avisar. Quien suena es el calendario del teléfono, si la persona lleva ahí sus fechas. Se escribe "Lo verás en Inicio", nunca "Finko te avisa".

NO SE PUEDE PERDER
- Cuánto le queda en el mes, cuánto entra y cuánto sale, y lo próximo con su día.
- El mes completo, y pasar al anterior o al siguiente. Cada día dice si sale un pago, ya se pagó, entra un ingreso, hay un recordatorio o algo se venció. Que se distinga sin depender del color y sin una leyenda larga.
- La lista por días, ordenada por cuándo llega el siguiente ingreso: qué se paga antes y qué después.
- Lo que ya se pagó en el mes, plegado.
- Tus recordatorios: qué, qué día, a qué hora, cada cuánto, cuántos días antes, y "A mi calendario" para llevarlo al teléfono.

AL TOCAR UN DÍA
Lo de ese día, con lo que entra y lo que sale. Cada cosa abre su detalle en su sección, y ahí se paga. En un día que no ha pasado se puede agregar un recordatorio.

EL + DE ESTA SECCIÓN
Pregunta "¿Qué tiene fecha?": un recordatorio, un pago fijo o un ingreso. El recordatorio es nuevo en el +: dibújalo con las mismas piezas de Registrar, y que al escribir "cita en el banco el martes a las 9" se llene solo.

CASOS
- Vacío: que se entienda para qué sirve, sin mostrar un mes en blanco.
- Un día con seis cosas, y un mes con treinta.
- Un mes pasado y uno futuro. Lo futuro es una cuenta, no un hecho: dilo.
- Algo vencido.
- El dinero no alcanza antes del siguiente ingreso.
- Un pago que cae el 31 en un mes de 30 días.
- Sin ingreso anotado.
- Meses de cinco y de seis semanas. En 320 px cada día mide al menos 44.

LOS TRES NIVELES
- Principiante: lo próximo y si alcanza, en una frase.
- Intermedio: todo lo de arriba.
- Avanzado: cómo va quedando el dinero día a día hasta fin de mes.

CÓMO REVISAR
Claro y oscuro, en 320, 360, 393 y 430 px, y con la letra al 130 %. Prueba nombres largos y cifras grandes. Ninguna palabra se parte y ninguna cifra se corta. Usa a las mismas personas y datos del lienzo; lo que inventes, súmalo a "Contexto". Lo que falta por pagar debe dar igual en Inicio, Fijos y Deudas.

AL TERMINAR
Trabaja en la misma pantalla y borra lo que reemplaces. Actualiza el "Tócalo" y "Contexto" con lo dibujado, lo aprobado y lo que falta. Dime qué decidiste, qué quitaste y qué otras pantallas se afectan, sin cambiarlas. Detente ahí y espera mi visto bueno.
```

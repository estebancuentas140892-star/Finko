# Pedido a Claude Design: el tope del arriendo con el IPC

> Revisado: 2026-12-24. **Estado: no se dibuja.** El usuario eligió programarlo sin dibujo: queda como especificación de ARR.1, [ADR 297](../DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md).
> No depende de la tarjeta de crédito ni de las correcciones: toca Fijos, Ingresos e Inicio ("Por resolver"). El usuario decide en qué orden se pega.

```
Trabaja en el lienzo "Finko · Rediseño": https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp

Antes de cambiar algo, lee completa la página "Contexto" (en Sistema Finko). Esas reglas mandan. Revisa también Fijos, Inicio ("Por resolver") e Ingresos.

QUÉ QUIERO
En Colombia, el arriendo de vivienda solo puede subir una vez al año, cuando se cumple el contrato, y como máximo lo que subieron los precios el año anterior (el IPC que publica el DANE, Ley 820 de 2003). Mucha gente no lo sabe y paga de más, o se le olvida cambiar el valor en Finko y sus cuentas quedan mal.

Quiero que Finko:
1. Sepa cuándo se cumple el contrato del arriendo que la persona paga.
2. Unas semanas antes, le diga en "Por resolver" cuánto puede subir como máximo, en pesos.
3. Le deje actualizar el valor con un toque, o escribir lo que de verdad le subieron.
4. Si lo que le subieron pasa el máximo, se lo diga sin asustar y le explique qué puede hacer.
5. Haga lo mismo al revés para quien cobra un arriendo (un ingreso "Arriendo"): cuánto puede cobrar como máximo.

REGLAS NUEVAS (súmalas a "Contexto")
- El arriendo de vivienda sube una vez al año, en la fecha en que se cumple el contrato, y como máximo el IPC del año anterior. Finko calcula ese máximo y lo dice en pesos; la persona decide.
- Finko no cambia el valor solo. Propone; al aceptar, el valor nuevo rige desde la fecha en que se cumple el contrato. Los pagos anteriores no cambian.
- El IPC del año sale cerca del 8 de enero. Antes de eso, Finko lo dice y espera: nunca inventa una cifra.
- Solo para el arriendo de vivienda. Un local u oficina tiene otras reglas: no se muestra el tope.

LA FECHA DEL CONTRATO
- Si el fijo del arriendo ya tiene la fecha del primer pago, Finko la usa como fecha del contrato y lo dice ("Tu contrato se cumple cada 15 de febrero").
- Si no, pregunta una sola vez: "¿En qué mes empezó tu contrato?", con el mes y el año. Se puede corregir en la ficha del fijo.

LOS CASOS
Usa a Laura: paga $1.350.000 de arriendo y su contrato se cumple el 15 de febrero. Usa 5,1 % como IPC de ejemplo (en la app sale del DANE): su máximo es $1.418.850.
- Vacío: sin fijo de arriendo, no aparece nada.
- Antes de que salga el IPC: el aviso dice que el máximo se conoce cerca del 8 de enero.
- El aviso en "Por resolver": "Tu arriendo puede subir hasta $1.418.850 desde el 15 de febrero", con "Actualizar a $1.418.850", "Me subieron otro valor" y "Ahora no".
- Me subieron otro valor: Laura escribe $1.400.000 (queda debajo del máximo, se guarda y listo). Otra vez escribe $1.500.000: aviso ámbar, "Es más de lo que permite la ley ($1.418.850). Puedes mostrarle a tu arrendador la Ley 820 de 2003". Se deja guardar igual.
- Con mucho: Camilo paga el arriendo de su apartamento y cobra el de otro. Dos avisos distintos, cada uno con su fecha.
- Pago vencido: si el arriendo de febrero está vencido, el aviso no tapa el pago; el pago vencido conserva el valor viejo.
- Deshacer: al actualizar, se ve qué pasó y se puede deshacer.
- La ficha del fijo del arriendo: la fecha del contrato y, cerca de la fecha, el máximo del año.
- Los tres niveles (el nivel no esconde datos, cambia cuánto se explica):
  Principiante: una frase, el valor nuevo y el botón.
  Intermedio: además, el porcentaje y la fecha.
  Avanzado: además, cómo se calculó (valor por IPC del año anterior) y la ley.

CÓMO REVISAR
Revisa en 320, 360, 393 y 430 px, con la letra al 130 %, en claro y en oscuro, con nombres y valores largos y cortos. El valor nuevo tiene que dar igual en Por resolver, Fijos, Calendario y lo que puedes gastar en Inicio.

Trabaja en la misma pantalla y borra lo que reemplaces. Actualiza Contexto. Dime qué otras pantallas se afectan, sin cambiarlas. Detente ahí.
```

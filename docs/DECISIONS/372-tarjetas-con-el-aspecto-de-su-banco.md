# ADR 372: Las cuentas y las tarjetas llevan el aspecto de su banco

- **Estado:** Vigente (cambia D1 y D2 del [210](210-mis-cuentas-y-me-deben-en-papel.md) en Mis cuentas y D1 del [135](135-mis-cuentas-y-tu-ingreso-en-el-telefono.md); completa el [051](051-tarjeta-de-credito-como-medio-de-pago.md))
- **Fecha:** 2026-12-27
- **Aprobó:** el usuario, sobre una muestra con seis bancos, los tres niveles y los casos especiales

## Contexto

En el teléfono, Mis cuentas era una lista de filas blancas iguales. El usuario pidió que la tarjeta de crédito se vea como la de su banco y que, en vez de los datos personales del plástico, diga lo que hay que saber de ella. Y mirar lo mismo para las cuentas.

## Decisión

**D1. Cada cuenta y cada tarjeta de crédito es una tarjeta con los colores y el logo de su banco.** Es un dibujo de Finko: no copia el plástico ni lleva número, nombre o vencimiento.

**D2. Van montadas, como en una billetera, y una abierta a la vez.** Cerrada dice el nombre y la cifra. Un toque la abre; otro, sobre la abierta, lleva a su ficha. Al entrar está abierta la primera, o la recién agregada.

**D3. Qué dice abierta:**

| | Cuenta | Tarjeta de crédito |
|---|---|---|
| Cifra | Tienes | Debes, con la barra del cupo |
| Datos | 4x1000 y cuota de manejo | Qué paga y qué día, cupo que queda, fecha de corte y cuota de manejo |
| Avanzado suma | nada | interés al mes y cupo total |

**D4. Lo que falta se pide ahí mismo** ("Agrégala", "¿Es exenta?") y abre su pregunta. Nada se supone.

**D5. Dos datos nuevos en la tarjeta de crédito,** opcionales: `diaCorte` y `cuotaManejo` (0 es "no me cobran"). La cuota es un dato: ya viene en el pago mínimo del extracto, así que no crea un gasto fijo ni sube la deuda. En la cuenta, `sinCuotaManejo` distingue "no me cobran" de no haberlo dicho. Son opcionales: no cambian el schema.

**D6. El pago sale del motor de Deudas** (`pagosPendientesDelMes`), para que dé igual en Inicio, Deudas y acá. Si el mes ya está pagado, dice el siguiente.

**D7. La letra se lee siempre.** `tonosDeTarjeta()` oscurece los colores vivos hasta pasar 5,6 a 1 con letra blanca. Una prueba revisa todos los bancos.

**D8. Lo que se movió para que quepa sin deslizar:** salen las pastillas "Bancos y billeteras" y "Efectivo" (lo dice cada tarjeta) y "Transferir o retirar" y "Agregar cuenta" quedan debajo de las tarjetas.

## Lo que se apartó de la muestra

- **"Va para febrero", en Avanzado, no está.** Finko todavía no separa las compras por fecha de corte. En su lugar va el cupo total. Llega con la [tarjeta como medio de pago](../relevo/tarjeta-de-credito.md), punto 4.
- "Agregar cuenta" no salía en la muestra y sigue en la app.
- El computador queda como estaba.

## Alternativas descartadas

- **Una tarjeta entera por cuenta, una debajo de otra.** Con cuatro obliga a deslizar.
- **Un carrusel de lado.** Esconde las demás y no deja comparar.
- **La foto del plástico real.** Es de cada banco, cambia, y la letra no se leería.

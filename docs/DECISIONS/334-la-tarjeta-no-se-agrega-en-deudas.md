# ADR 334: La tarjeta de crédito no se agrega en Deudas

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia D5 del [ADR 330](330-la-barra-de-abajo-en-metal.md) y la lista de "a quién le debes" del [ADR 293](293-el-mas-pregunta-lo-de-la-seccion.md).
- **Alcance:** Deudas vacía y el + de Deudas, en los tres niveles.

## Contexto

"¿A quién le debes?" ofrecía una tarjeta de crédito. El usuario ya había dicho, y está en [OBJETIVO](../OBJETIVO.md), que la tarjeta es un medio de pago: se crea en Mis cuentas y su deuda aparece sola al usarla. También pidió los nombres sin artículo.

## Decisión

- **D1. La tarjeta sale de los dos lugares.** Si la persona dice "debo 2 millones de la tarjeta", Finko la sigue entendiendo.
- **D2. Quien la busque encuentra el camino:** "Otra deuda" dice "¿Es una tarjeta de crédito? Se agrega en Mis cuentas" y la abre.
- **D3. Entra Cooperativa,** para seguir en seis cuadros iguales. Pregunta el nombre sin pasar por los bancos, como Almacén.
- **D4. Una palabra por cuadro:** Persona, Banco, Cooperativa, Almacén, Tienda.

## Lo que falta

Crear la tarjeta en $0 y crearla desde "¿De dónde salió?" cuando todavía no hay ninguna. Las dos esperan el dibujo de [la tarjeta como medio de pago](../relevo/tarjeta-de-credito.md).

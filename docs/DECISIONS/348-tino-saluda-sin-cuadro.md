# ADR 348 - Tino saluda sin cuadro

**Estado:** Aceptada (2026-12-27, SW v1135; D5, SW v1136). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (el pedido y la opción escogida). Claude Opus 5.6 (opciones e implementación).
**Relación:** **cambia** D6 del [344](344-botones-dorados-y-ventanas-de-finko.md) (el globo claro con punta) y completa el [346](346-la-pantalla-del-nombre-queda-fija.md).

---

## Contexto

El globo se veía como un botón con un triángulo pegado, y debía ser parte de la pantalla. Con el teclado abierto, "Continuar" tapaba la parte de aceptar los términos. El aviso "Escribe tu nombre para seguir" hacía crecer el campo.

## Decisión

- **D1. El saludo va suelto sobre el verde,** grande y en dorado, con la frase debajo en blanco. Unas rayitas junto a la nariz dicen que es Tino quien habla. Rige en el nombre, en "¿Dónde tienes tu dinero?" y en Inicio sin cuentas.
- **D2. El saludo ocupa un renglón:** la letra baja si el nombre es largo, y el renglón mide lo mismo con nombre o sin él.
- **D3. Con el teclado abierto solo están el nombre y "Continuar".** Lo de aceptar sale al cerrarlo. Si se toca "Continuar" sin haberlo visto, se muestra sin aviso.
- **D4. El aviso del nombre toma el lugar del rótulo:** el campo no cambia de tamaño.
- **D5. Aceptar los términos es una pieza que se toca completa.** Tiene un sello grande a la izquierda; al aceptar, la pieza se pone verde y el sello, dorado con su chulo. Nunca viene marcada. Los tres documentos van debajo, por fuera, para no abrirlos sin querer. Si falta, el mismo renglón lo pide y la pieza lleva borde dorado grueso.
- **D6. En un celular de menos de 700 px de alto** se juntan los espacios, para que todo siga en una pantalla.

## Alternativas descartadas

- **Nube con punta, nube con bolitas:** ninguna le gustó al usuario.
- **Globo con la forma de las piezas de Finko, hoja de la libreta de Tino:** el usuario escogió sin cuadro.
- **La casilla pequeña con los enlaces dentro de la frase:** se veía ajena a la ventana y era fácil abrir un documento al querer aceptar.

## Verificación

320 x 568 al 130 %, 360 x 640 y 393 x 787 al 115 %; claro y oscuro; nombre corto, compuesto y largo. Con la letra al 130 % en 320 x 568, y para un niño en 360 x 640, hay que deslizar un poco; "Continuar" siempre se ve. El teclado se simula: falta un celular real.

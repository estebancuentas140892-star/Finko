# ADR 218 - Un teclado para cada dato: una sola bandeja y el control según el dato

**Estado:** Aceptada. En curso: ENT.1 aplicada el 2026-12-06; faltan ENT.2 a ENT.5.
**Fecha:** 2026-12-06
**Autores:** el pedido de Esteban ("Realiza los cambios sugeridos en este enlace"), con el lienzo de Claude Design "Finko · Un teclado para cada dato" (`https://claude.ai/artifact/2D2WxWGhr8jfw8vJ1fJgFw`, fuera del repo; la arquitectura, los cuatro teclados, el texto nativo, las fechas, los estados, las transiciones, la adaptación al espacio, el mismo sistema en cada módulo y las pruebas de ancho); Claude Opus 5.5 (implementación).
**Relación:** **Extiende** el teclado de Finko del [ADR 142](142-formularios-por-tarea.md) D3, la bandeja del papel del [ADR 208](208-papel-y-teclado.md) (el ícono de DEU.2) y del [ADR 209](209-un-papel-para-cada-operacion.md) D3 (la tira), y los modos de número del [ADR 216](216-formularios-de-ahorro-con-la-tarjeta-viva.md) D15. **Deja sin efecto** la escala propia del Límite ([ADR 196](196-los-limites-del-lienzo.md) D4 y [ADR 199](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D12: teclas de 52 a 56). **Respeta** el [ADR 156](156-registrar-gasto-en-el-telefono-tablero-integral.md) D4 (Nuevo gasto sin salida al teclado del teléfono) y el contrato de siempre: cada campo guarda lo mismo, con el mismo formato, sin migración.

---

## Contexto

El lienzo recorrió los formularios del teléfono y encontró que el teclado de Finko funciona, pero no llega a todos los números ni se ve igual en todas partes:

1. **Cuatro presentaciones del mismo teclado**: la bandeja del papel (teclas de 52 y un ícono), Monto · Revisar (teclas de 60 y un enlace de texto), las preguntas sin papel (teclas de 60 y el enlace) y el Límite (teclas propias de 52 a 56, sin salida).
2. **Tres maneras de ofrecer el teclado del teléfono**: un ícono, un enlace "Usar el teclado del teléfono" o nada.
3. **Ninguna forma de esconder el teclado** para mirar el papel sin confirmar el dato.
4. **Números que todavía abren el teclado del sistema**: tasas, cuotas que faltan, comisiones (ENT.2 a ENT.4), y textos que no dicen qué teclado necesitan (ENT.5).

El lienzo propone cinco rebanadas, cada una aprobable por separado. ENT.1 va primero: después, cambiar de teclado es cambiar de juego de teclas.

## Decisión

### D1. Una sola bandeja y una sola escala de teclas (ENT.1)

La bandeja del papel (`.papel-teclado`) es la pieza única. Fuera del papel, la misma pieza se llama `.bandeja`:

- **Monto · Revisar** (`data-etapas-monto`): arriba siguen las etapas y la cifra grande con su lectura; la pregunta ("¿Cuánto te llegó?") baja a la bandeja (`.bandeja--etapa`, `.bandeja__q`), con las fichas, el teclado y "Continuar".
- **Preguntas sin papel** (Ingreso fijo, Inversiones, Nueva reserva): el teclado va en `.bandeja--suelta`, con sus dos botones arriba. La pregunta se queda como título grande de la pantalla y la bandeja no la repite.
- **El Límite**: ya estaba en `.papel-teclado`; pierde sus teclas propias.

Las teclas miden **52 px**, 48 bajo 380 de ancho, 46 bajo 760 de alto y 44 bajo 600 (el modo compacto del lienzo), con 8 de separación y nunca menos de 44 (la zona de toque de Finko, ADR 199). El número crece como mucho un 15 % con la letra del sistema (`min(1.5rem, 27.6px)`).

**Alternativas descartadas:** conservar las teclas de 60 de Monto · Revisar (la pantalla salta al pasar de un formulario a otro y el lienzo pide la misma rejilla y el mismo alto); dejar el Límite en 56 con 844 de alto o más (era la única bandeja distinta); repetir la pregunta en la bandeja sin papel (dos veces la misma frase en la pantalla).

### D2. La salida al teclado del teléfono es siempre el ícono, con "Ocultar" al lado (ENT.1)

La cabecera de la bandeja (`.kp__cab`) trae dos botones de 44 x 44 arriba a la derecha, junto a la pregunta: el ícono del teclado del teléfono ("Usar el teclado del teléfono"; con ese teclado puesto, queda marcado y dice "Usar el teclado de Finko") y **"Ocultar el teclado"** (el chevron hacia abajo). El enlace de texto desaparece de todas las bandejas, y el Límite gana la salida que no tenía.

Nuevo gasto sigue sin salida y sin "Ocultar" (ADR 156 D4): su monto es una etapa propia, sin papel detrás que mirar.

### D3. Recoger la bandeja sin confirmar (ENT.1)

"Ocultar", o deslizar la bandeja hacia abajo 56 px o más con el teclado a la vista (más vertical que de lado), la recoge en **una barra de 76 px** con la pregunta, lo escrito ("$320.000", o "Sin escribir") y "Seguir". La barra es un solo botón: tocarla en cualquier parte abre la bandeja con lo escrito intacto. Con el teclado del teléfono, "Ocultar" además lo baja.

- **Recoger no borra, no valida y no avanza**: el valor vive en el campo real, no en la bandeja.
- **El papel toma todo el alto**: con la bandeja recogida el papel vuelve a medir (evento `bandeja:cambio`) y deja la tira (ADR 209 D3). La hoja se ajusta a lo que muestra, así que baja hasta donde termina el papel.
- **Deslizar sobre la bandeja con el teclado a la vista recoge, no cierra la hoja** (`ui/hojas.js`). Recogida, la hoja se arrastra como siempre.
- **Cada pregunta abre con la bandeja abierta**, y en Monto · Revisar, volver al monto también.

**Alternativas descartadas:** cerrar la hoja con el gesto también sobre la bandeja (dos gestos iguales con efectos opuestos en el mismo sitio); un botón "Seguir" aparte del resto de la barra (el lienzo dice "«Seguir» o tocar la barra en cualquier parte"); esconder la bandeja entera sin barra (se pierde la pregunta y lo escrito de vista).

### D4. Mantener "borrar" vacía la cifra (ENT.1)

Borrar quita el último dígito; **mantenerlo 550 ms** vacía la cifra (y vibra 12 ms si el teléfono puede). El toque que sigue a esa pulsación no borra de nuevo, y las teclas no abren el menú de mantener presionado.

## Consecuencias

- `htmlTecladoFinko({ icono, ocultar })` arma la cabecera; `montarTecladoFinko` escucha "Ocultar" y el borrar mantenido, y vigila la bandeja que lo contiene. `recogerBandeja(bandeja, recoger, { pregunta, valor })`, `escritoEnBarra(valor, modo)` y `tecladoALaVista(bandeja)` son públicas.
- La pregunta de la barra sale de `[data-bandeja-q]` o del título del motor (`[data-preguntas-t]`).
- Las pruebas E2E que buscaban el enlace "Usar el teclado del teléfono" en Monto · Revisar o la falta de salida en el Límite cambian por el ícono.

## Pruebas

- Unitarias (`teclado-finko.test.js`): la cabecera con sus dos nombres, sin cabecera cuando no hay salida, `escritoEnBarra`, recoger y abrir con lo escrito intacto, el aviso `bandeja:cambio`, el borrar mantenido y el toque corto.
- E2E (`bandeja-unica.test.js`, 393 x 852 y 360 x 740): las teclas de 52 y 46, los dos botones sin tapar la pregunta, axe y zonas de 44 en la bandeja abierta y recogida, "Ocultar" y la barra, el gesto que recoge sin cerrar la hoja (y el corto que no), la pregunta siguiente con la bandeja abierta, el borrar mantenido, Monto · Revisar con el ícono que va y vuelve, y la bandeja suelta del Ingreso fijo. `gastos-pestanas.test.js`: el Límite con el ícono y "Ocultar".
- Falta el teléfono real (Redmi con la letra al 115 % y un iPhone), como pide el ADR 142.

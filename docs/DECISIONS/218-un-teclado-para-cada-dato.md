# ADR 218 - Un teclado para cada dato: una sola bandeja y el control según el dato

**Estado:** Aceptada. Aplicada entera el 2026-12-06 (ENT.1 a ENT.5). Falta probarla en un teléfono real.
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

### D5. El teclado de porcentaje (ENT.2)

Las tasas que se escriben (la de una deuda con entidad, "Te cobra interés" de una deuda con una persona, el interés de Me deben y la tasa de una inversión) abren el teclado de Finko en modo `porcentaje`: el del decimal, con la coma en el lugar de "000".

- **El "%" y la unidad van pegados a la cifra** y aparecen con la primera tecla ("28,5 % E.A.", "2 % al mes"). La unidad la pone el formulario (`data-teclado-unidad`: `EA`, `mensual` o `anual`), nunca el teclado, y no entra al campo.
- **La lectura dice la unidad completa**: "Veintiocho coma cinco por ciento efectivo anual" (`porcentajeEnPalabras`). El interés mensual de una deuda suma "Equivale a X % efectivo anual" (`tasaMensualToEA`, que el dominio ya tenía). Me deben no la suma: su dominio no calcula la equivalencia.
- **Se ve con coma y se guarda con punto.** El campo muestra "28,5"; el formulario entrega "28.5" con el evento `formdata`, que dispara `new FormData(form)` (`entregarConPunto`). Todo guardado y toda validación de estos formularios leen `FormData`, así que `validar*`, `normalizar*` y el motor de deudas leen lo mismo de siempre. Nadie divide entre 100. Lo que el campo traía al editar ("28.5") se muestra con coma.
- **Hasta 3 enteros y los decimales del campo** (`data-teclado-decimales` o su `step`): 2 en deudas, 1 en Me deben. La coma se apaga después de escribirla y los números se apagan con los decimales llenos (`kp__k--off`, `aria-disabled`).
- **La inversión** usa E.A. y 2 decimales, aunque el lienzo dice "al año" y 1: su tarjeta viva ya dice "10,2 % EA" y los CDT traen dos decimales, que `normalizarInversion` conserva. Su ficha "Es variable · 0 %" sale de la ayuda que ya existía.
- En la tarjeta viva (`data-papel-en-tarjeta`) la cifra ya se ve arriba: allí no se repiten la unidad ni la lectura.

**Alternativas descartadas:** escribir punto en el campo (lo que dejaba `mejorarNumero`: la pantalla diría "28.5", que en Colombia es otra cosa); una cifra pintada encima del campo (el cursor y el teclado del teléfono quedan desalineados); convertir en cada dominio al guardar (cinco lugares para el mismo cambio).

### D6. Un aviso para la tasa demasiado baja (ENT.2)

Escribir 0,28 pensando en 28 % es el error más común. **Solo en la tasa E.A. de una entidad, por debajo de 1 %**, el renglón va en ámbar y el aviso dice "0,28 % E.A. es muy bajo para un crédito. ¿Es 28 %?", con dos botones: **"Usar 28 %"** (escribe la corrección) y **"Dejar 0,28 %"** (respeta lo escrito y el aviso se va). Nunca corrige solo (ADR 142 D9), no bloquea y no cambia `validarCompromiso`. La regla es pura: `avisoTasaBaja({ tipo, tasa })`. La tasa del avance de una tarjeta llega con ENT.4, en su mini-hoja.

### D7. El teclado de cantidad, con su unidad y su rango (ENT.3)

Las cuotas que faltan de una deuda con entidad y el plazo de una inversión abrían el teclado numérico del teléfono. Ahora usan el modo `entero` del teclado de Finko: sin coma y sin "000", el hueco vacío, con la misma rejilla y el mismo alto que el de dinero.

- **La unidad va pegada a la cifra y en la lectura**: "1 cuota", "12 cuotas", "Doce cuotas", "6 meses" (`cantidadEnPalabras`). La pone el formulario (`data-teclado-unidad`: `cuotas` o `meses`, en `UNIDADES_CANTIDAD`, con singular, plural y género: "Una cuota", "Veintiuna cuotas", "Doscientas cuotas") y nunca entra al campo, que guarda "24" como siempre.
- **El mínimo y el máximo salen del campo** (`min`, `max`): las cuotas, de 1 a 600. Pasarse no borra ni corrige: "Seguir" no avanza, el renglón va en ámbar y la bandeja dice qué hacer ("600 cuotas es lo máximo.", "Lo mínimo es 1 cuota."). Escribir otra vez quita el aviso. Vacío, la pregunta sigue siendo opcional.
- **Fichas cuando el dominio las conoce**: el plazo de la inversión ofrece "Sin plazo fijo · 0", que sale de su ayuda ("Pon 0 si no tiene un plazo fijo"). Las cuotas no tienen fichas: no hay un número típico.
- **Lo que ya estaba**: los meses del fondo de emergencia eligen entre fichas desde AHO.4 (3, 6 y "Otro"), así que no cambian.

**Alternativas descartadas:** un teclado aparte para la cantidad (el lienzo pide el mismo teclado con otro juego de teclas); recortar el número al máximo al escribirlo (lo escrito desaparece sin explicación); avisar solo al guardar (el error llega tarde, en otra pantalla).

### D8. Los montos sueltos de "Revisar", en una mini-hoja con la bandeja (ENT.4)

La comisión de un retiro, la de un avance y la tasa de la tarjeta en un avance vivían en "Revisar" como campos sueltos que abrían el teclado del teléfono. Ahora cada uno es **una fila del recibo con su valor** ("Comisión $8.900", "Tasa 25,5 % E.A.", "Sin escribir" si está vacía); tocarla abre **una mini-hoja** con la pregunta como título, el campo de siempre, la misma bandeja del teclado de Finko (con su ícono, sin "Ocultar": la mini-hoja se cierra) y "Listo".

- **El campo no cambia**: se mueve a la mini-hoja con su `name`, su formato y su validación; un error al guardar pone su fila en alerta.
- **Listo, Enter y cerrar la mini-hoja hacen lo mismo**: vuelven al recibo con la fila al día. Enter no guarda el formulario.
- **La tasa del avance** usa el teclado de porcentaje (E.A., 2 decimales) y el aviso de la tasa baja de D6, con "Usar" y "Dejar" dentro de la mini-hoja.
- **El nombre corto de la fila** sale de `data-fila` en su grupo; sin él, la fila dice el rótulo.
- **Lo que ya estaba**: el lienzo cuenta cinco montos fuera del teclado de Finko. Lo que ya tienes en el fondo, el compromiso del fondo y el ingreso aproximado lo usan desde AHO.4 (AHO.4b y AHO.4e), así que ENT.4 solo toca las comisiones y la tasa del avance.

**Alternativas descartadas:** una pregunta más en el papel para cada comisión (alarga un registro donde casi siempre es cero); el teclado de Finko suelto debajo de "Revisar" (dos bandejas en la misma pantalla); un `type="number"` con el teclado del teléfono (lo que había).

### D9. El teclado del teléfono, configurado por propósito (ENT.5)

Nombres, notas, descripciones y búsquedas siguen con el teclado del sistema: conserva autocorrección, tildes, sugerencias, dictado y lectores de pantalla, y no hay ventaja que justifique un QWERTY propio. Lo que cambia es **cómo se configura**. Cada campo dice su propósito con `data-texto` y `vestirTextos(form)` le pone los atributos (`ui/texto-telefono.js`):

| Propósito | Ejemplos | Mayúsculas | Autocorrección | Teclado | Enter |
|---|---|---|---|---|---|
| `persona` | ¿A quién le debes?, ¿A quién le prestaste?, el titular | cada palabra | no | texto | siguiente |
| `entidad` | otra entidad, la meta, la inversión, la reserva, la cuenta, el servicio, la categoría | cada palabra | sí | texto | siguiente |
| `nota` | la nota, ¿Para qué fue?, la descripción de un ingreso o un fijo | al empezar | sí | texto | listo |
| `busqueda` | el buscador del desplegable de Finko | no | no | búsqueda | buscar |
| `identificador` | el número de una cuenta | no | no | numérico | listo |
| `referencia` | la referencia o el contrato de un pago | no | no | texto | listo |
| `llave` | la llave de Bre-B | no | no | según el tipo | listo |

- **La llave cambia de teclado con su tipo**: celular, el de marcar; correo, el de correo; documento, el numérico; alfanumérica u otra, texto (`TECLADO_LLAVE`). En Mis cuentas, `_sincronizarLlaves` usa el mismo mapa.
- **La referencia de un pago usa texto**, aunque el lienzo la pone con el número de cuenta como numérica: hay contratos y referencias con letras, y el teclado numérico no deja escribirlas.
- **Se viste al preparar el formulario** (`_prepararForm`) y en Nuevo gasto al montarse (su nota y su categoría nueva). Vale para `input` y `textarea`: en el papel del teléfono, el nombre de una meta, una inversión o una reserva es un `textarea` de un renglón.

### D10. Saltar a mes y año en el calendario de Finko, y apagar lo que ya pasó (ENT.5)

Una meta a dos años no debería costar 24 toques. En el calendario de Finko, **el nombre del mes es un botón** que cambia la rejilla por los doce meses del año; ahí las flechas cambian de año y tocar el año vuelve a los días. **Elegir un mes vuelve a sus días** con el mismo alto de bandeja (la rejilla de meses toma el alto de la de días). Vale en todos los calendarios: las fechas de Ahorro, Nuevo gasto, Me deben, Deudas y cada "Otra fecha".

- **`futura`**: en una fecha por venir, los días, los meses y la flecha hacia atrás que ya pasaron se apagan (`disabled`). Se usa en la fecha de una meta nueva, la de una reserva nueva y el pago único de una deuda.
- **No se usa en "¿Cuándo te lo devuelve?" ni en la fecha de la ficha de una meta**: un préstamo se puede anotar cuando la fecha pactada ya pasó (Me deben dice "vencido"), y la ficha de la meta ya explica una fecha que no sirve. Los dos tienen el salto.

**Alternativas descartadas:** el selector de fechas del sistema (ADR 142 D2); una rueda de años (más gestos que tres toques); apagar lo pasado en todos los calendarios (un gasto de ayer o un préstamo vencido son fechas pasadas legítimas).

## Consecuencias

- `htmlTecladoFinko({ icono, ocultar })` arma la cabecera; `montarTecladoFinko` escucha "Ocultar" y el borrar mantenido, y vigila la bandeja que lo contiene. `recogerBandeja(bandeja, recoger, { pregunta, valor })`, `escritoEnBarra(valor, modo)` y `tecladoALaVista(bandeja)` son públicas.
- La pregunta de la barra sale de `[data-bandeja-q]` o del título del motor (`[data-preguntas-t]`).
- Las pruebas E2E que buscaban el enlace "Usar el teclado del teléfono" en Monto · Revisar o la falta de salida en el Límite cambian por el ícono.
- ENT.2: `UNIDADES_TASA`, `porcentajeEnPalabras`, `decimalesDe` y `entregarConPunto` son públicas en `ui/teclado-finko.js`; `escritoEnBarra` recibe la unidad. En el motor de preguntas, `_vestirPorcentaje` pone la cifra con su unidad y su lectura, y el teclado de una tasa anidada va dentro de su grupo (el interés de una persona se esconde con su interruptor). `mejorarNumero` deja el modo del teclado de Finko y, en una tasa, cambia el punto por coma.
- ENT.3: `UNIDADES_CANTIDAD` y `cantidadEnPalabras` son públicas en `ui/teclado-finko.js`; `escritoEnBarra` dice la unidad de una cantidad. En el motor, `_vestirPorcentaje` viste también una cantidad con unidad (singular o plural según la cifra) y `seguir()` se detiene en `_fueraDeRango(bloque)`, que pone `p.kp-cifra__rango[data-rango-aviso]` antes del teclado.
- ENT.4: `vestirCifra` (antes `_vestirPorcentaje`) es pública en `ui/preguntas.js`; `_montarSuelto(form, campo)` en `ui/captura-telefono.js` arma la fila (`.recibo--sueltos`), la mini-hoja (`htmlMiniHoja`) y su bandeja (`.bandeja--mini`). La pregunta de la barra también sale de `.mini-hoja__t`. En Deudas, `_vigilarTasaBaja(tasa, baja, tipo)` sirve a la deuda y al avance. Las pruebas del avance y del retiro en el teléfono tocan la fila, las teclas y "Listo".
- ENT.5: `ui/texto-telefono.js` es nuevo (`PROPOSITOS_TEXTO`, `TECLADO_LLAVE`, `atributosTexto`, `vestirTexto`, `vestirTextos`). `montarCalendario(raiz, { valor, futura, alElegir })` gana `futura`, `mesPasado` es pública y la raíz dice `data-calf-vista="dias|meses"`; el título es `button.calf__mes[data-calf-meses]`.

## Pruebas

- Unitarias (`teclado-finko.test.js`): la cabecera con sus dos nombres, sin cabecera cuando no hay salida, `escritoEnBarra`, recoger y abrir con lo escrito intacto, el aviso `bandeja:cambio`, el borrar mantenido y el toque corto.
- E2E (`bandeja-unica.test.js`, 393 x 852 y 360 x 740): las teclas de 52 y 46, los dos botones sin tapar la pregunta, axe y zonas de 44 en la bandeja abierta y recogida, "Ocultar" y la barra, el gesto que recoge sin cerrar la hoja (y el corto que no), la pregunta siguiente con la bandeja abierta, el borrar mantenido, Monto · Revisar con el ícono que va y vuelve, y la bandeja suelta del Ingreso fijo. `gastos-pestanas.test.js`: el Límite con el ícono y "Ocultar".
- ENT.2, unitarias: `porcentajeEnPalabras` con sus tres unidades, `decimalesDe`, la coma y los números apagados, un decimal en Me deben, lo que el campo traía y `FormData` con punto (`teclado-finko.test.js`); `avisoTasaBaja` (`compromisos.test.js`); la tasa de la inversión en modo porcentaje (`inversiones.test.js`). E2E (`teclado-porcentaje.test.js`): la tasa E.A. con su unidad, su lectura y sus teclas apagadas, guardada como 0.285; el aviso de 0,28 con "Usar 28 %" y "Dejar"; el interés de Me deben con un decimal; axe en cada uno.
- ENT.3, unitarias (`teclado-finko.test.js`): `cantidadEnPalabras` en singular, plural y femenino hasta 600, `escritoEnBarra` con la unidad. E2E (`teclado-cantidad.test.js`): las cuotas sin coma ni "000", "1 cuota" y "Doce cuotas"; 700 no sigue, con el aviso ámbar, lo escrito intacto y el aviso que se va al escribir; el plazo con "Sin plazo fijo" que escribe 0; axe en cada uno.
- ENT.4, E2E (`montos-sueltos.test.js`): la comisión del retiro y la tasa y la comisión del avance como filas, la mini-hoja con su bandeja y "Listo", la fila al día, el aviso de 0,25 % E.A. con "Usar 25 %" dentro de la mini-hoja; guardadas como siempre (`comision: 7200` en el retiro; `tasa: 0.25` y `comision: 9870` en el avance); axe en la mini-hoja. `avance.test.js` y `retiro.test.js` siguen el camino nuevo.
- ENT.5, unitarias (`texto-y-calendario.test.js`): cada propósito con sus atributos, la llave según su tipo y al cambiarlo; `mesPasado`, el salto a los meses y de año, volver a los días, `futura` en días, meses y flechas, y mostrar otra fecha desde afuera. E2E (`texto-y-fechas.test.js`): el nombre y la nota de una meta con sus atributos; la fecha con ayer apagado, los doce meses en el mismo alto, un año adelante y junio, guardada; axe.
- Falta el teléfono real (Redmi con la letra al 115 % y un iPhone), como pide el ADR 142.

# ADR 210 - Mis cuentas y Me deben en papel

**Estado:** Aceptada (2026-12-02). Se aplica por rebanadas: MCD.1a (D1, D2 y D13 en la vista; aplicada el 2026-12-02), MCD.1b (D6; aplicada el 2026-12-02), MCD.1c (D3 a D5; aplicada el 2026-12-02), MCD.1d (D3, lo opcional; aplicada el 2026-12-02), MCD.1e (D7; aplicada el 2026-12-02), MCD.1f (D8 y D9; aplicada el 2026-12-02), MCD.1g (D10; aplicada el 2026-12-02), MCD.1h (D11; aplicada el 2026-12-02) y MCD.1i (D12; aplicada el 2026-12-02). Completa.
**Fecha:** 2026-12-02
**Autores:** el pedido de Esteban ("vamos a aplicar los cambios sugeridos en este enlace"), con el lienzo de Claude Design "Finko · Mis cuentas y Me deben" (`https://claude.ai/artifact/GaW72MnS1eq6ejhw1Y5wgC`, fuera del repo; páginas "Mis cuentas", "Me deben" y "Pruebas de ancho"); Claude Opus 5.5 (implementación)
**Relación:** **Extiende** el [ADR 209](209-un-papel-para-cada-operacion.md) (un papel para cada operación) a Mis cuentas y Me deben, y el [ADR 208](208-papel-y-teclado.md) (papel y teclado) a sus formularios. En el teléfono **revisa** el [ADR 135](135-mis-cuentas-y-me-deben-en-el-telefono.md) D1 a D8 (la vista de las dos secciones, la hoja de la cuenta y la del préstamo), el [ADR 080](080-mis-cuentas-un-primario-y-lo-informativo-al-pie.md) D5 (las tarjetas suben de "Solo informativo" a su bloque, D1) y el [ADR 109](109-mis-cuentas-en-filas-con-hoja.md) (la hoja de detalle pasa a ser el papel, D6). No cambian el modelo, los `validar*` ni los `normalizar*`, la regla del [ADR 051](051-tarjeta-de-credito-producto-integrado.md) (la tarjeta es una deuda, no una cuenta: vive en `compromisos`), el orden por urgencia del [ADR 088](088-me-deben-urgencia-de-cobro-y-direccion-con-forma.md) ni borrar un préstamo, que ya revierte sus cuentas (HF.1d-1, [ADR 143](143-todo-cambio-de-saldo-deja-registro.md) D4). Escritorio (desde 1024 px) no cambia: sin migración.

---

## Contexto

El lienzo trae 28 pantallas a 393 x 873 (Mis cuentas: la vista en claro y oscuro, sin cuentas, la ficha de una cuenta y la de la tarjeta, la cuenta guardada, eliminar y el alta por tipo en ocho pasos; Me deben: la vista en claro y oscuro, sin préstamos, la ficha del préstamo, la pagada, borrar, registrar en cuatro pasos y "Me pagó" en dos) y una página de pruebas a 320, 360, 375 y 430 px con el texto del sistema al 100, 115 y 130 %. Lo que comparte con Gastos es la manera de escribir: el papel arriba con su sello, la pregunta y su control abajo, el papel que crece con lo respondido y la línea "Falta". Lo propio: Mis cuentas habla en azul y dice "Tienes"; Me deben usa un vale con talón, y el talón es lo que baja cuando te pagan.

Comparado con la app de hoy (capturas del 2026-12-02 en el commit 0058539a): el total de Mis cuentas dice "3 cuentas activas" en vez de cuánto es de bancos y cuánto efectivo; la línea de una cuenta con nombre propio se corta con puntos suspensivos ("Ahorros · Bancolombia · exent..."); "Transferir entre cuentas" y "Retirar efectivo" son dos botones; las tarjetas viven al pie en "Solo informativo"; la ficha de una cuenta y la de un préstamo son tablas de datos con "Editar" y "Eliminar" abajo; agregar una cuenta tiene "Paso 1 de 3"; registrar un préstamo es un formulario con barra de pasos y "Siguiente".

## Decisión

### D1. La vista de Mis cuentas

- **Cabecera**: la teja, "Mis cuentas", el ojo y un botón redondo primario "+" (agregar), con la línea "Dónde está tu dinero y de dónde viene" debajo.
- **El total**: "Tu dinero en cuentas" con dos pastillas, "Bancos y billeteras" y "Efectivo", cada una con su cifra (sin efectivo, una sola). El fondo es el bosque con anillos de los demás totales del teléfono (Gastos, Me deben).
- **Tus cuentas** ("Suman a tu dinero"): cada fila con su logo, el nombre y una línea de qué es ("Ahorros · exenta del 4x1000", "Corriente · paga 4x1000", "Billetera digital", "Lo que llevas encima") y el saldo. La lista cierra con "+ Agregar cuenta".
- **"Transferir o retirar"** es una fila ("Entre tus cuentas o a efectivo") que abre el mismo elegir de la hoja de registrar (MC.20b): los dos botones de hoy se vuelven uno.
- **Tus tarjetas** ("Dinero prestado: no suma") sube de "Solo informativo" a su bloque, bajo las cuentas: la tarjeta dibujada con su logo, "Usaste $1.250.000 de $4.000.000", lo disponible a la derecha y la barra de lo usado.
- **Tu ingreso**: cada fuente dice cuándo llega y a qué cuenta ("Llega el 30 · a Bancolombia"); debajo, "Reparte tus $3.200.000" con "Lo que toca pagar y apartar con él".
- **Solo informativo**: queda el 4x1000 estimado del mes.

### D2. Sin cuentas

La cabecera sin el ojo ni el "+", "Agrega tu primera cuenta" con "Empieza por la que más usas, como la de tu sueldo." y debajo, en la misma pantalla, los tipos de D3: el primer toque ya elige qué agregar.

### D3. Agregar: cada tipo pregunta solo lo suyo

La hoja "Agregar" pregunta "¿Qué quieres agregar?" en dos grupos: **Dinero tuyo** (Efectivo, "Solo te preguntamos cuánto tienes"; Cuenta de ahorros; Cuenta corriente) y **Dinero prestado** (Tarjeta de crédito, "También aparece en Deudas"). Sin "Paso 1 de 3".

- **Efectivo**: una pregunta, "¿Cuánto efectivo tienes hoy?" ("Es la única pregunta: el efectivo no paga 4x1000 ni cuota de manejo"), y "Guardar efectivo".
- **Cuenta de ahorros o corriente**: dónde (el banco), "¿Cuánto tienes hoy en esta cuenta?" ("Míralo en la app de Bancolombia") y "¿Es tu cuenta marcada del 4x1000?" con "Sí, es la marcada" y "No". Con eso el papel está completo: "Agrega si quieres" ofrece la cuota de manejo ("¿Qué día te la cobran?", con los días) y los datos para que te consignen (la llave de Bre-B por tipo, "Otra llave" y "N.° de cuenta"); "Guardar cuenta".
- **Tarjeta de crédito**: D7.

### D4. El papel de la cuenta

Sello "Finko" con el tipo ("Efectivo", "Cuenta de ahorros", "Tarjeta de crédito"); quién (el logo, el banco y el tipo); la cifra "Tienes hoy" con su lectura en palabras; las filas del 4x1000, la cuota y la llave. El renglón de ahora va en azul (el color de Mis cuentas); la línea "Falta" dice lo pendiente ("Falta si es tu cuenta marcada del 4x1000").

### D5. Guardada

La hoja se cierra y queda un aviso "Guardaste Banco de Bogotá" con "Tu dinero en cuentas sube a $4.807.500" y "Ver", que abre su ficha. La fila nueva va arriba de la lista, con fondo azul y "Nueva" bajo el saldo, hasta salir de la sección.

### D6. La ficha de una cuenta es su papel

La hoja lleva el nombre de la cuenta, la papelera y la ✕. El papel con el sello "Cuenta": quién, "Tienes $2.400.000" y las filas del 4x1000, la cuota de manejo, "Para recibir" (con "Copiar") y "Guardado aquí". Cada renglón se toca para cambiarlo (como el ADR 209 D13); lo que no tiene va bajo "Agrega si quieres" ("Número de cuenta"). Abajo, "Ver sus movimientos". La papelera confirma diciendo qué cambia al eliminarla: "Tu dinero en cuentas −$2.400.000" y, si tiene cuota de manejo, que deja de estar en tus gastos fijos. "Eliminar la cuenta" en rojo y "Cancelar".

### D7. La tarjeta de crédito

Sigue siendo una deuda de `compromisos` (ADR 051): Mis cuentas la muestra y la abre, no la guarda.

- **Su ficha**: el papel con el sello "Tarjeta de crédito", la tarjeta dibujada (chip, logo, banco y cupo), "Te queda disponible" y el medidor "Usaste $1.250.000 de tu cupo"; las filas de la cuota del mes, cuándo se paga y la tasa. Abajo, "Pagar $350.000" y, en par, "Sacar un avance" y "Ver en Deudas".
- **Agregarla**: el papel de la tarjeta (dibujo con el cupo), "¿Cuánto debes hoy en ella?" ("Lo que has usado y aún no pagas. Si no la has usado, deja 0") con el medidor y "Te queda disponible" en vivo ("Pasaste el cupo por" en rojo, si pasa); luego cuánto pagas y qué día ("Pagas $350.000 el 15 de cada mes"), "Agrega si quieres" con la tasa y una nota, "Lo que debes también queda en Gastos, en Deudas." y "Guardar tarjeta".

### D8. La vista de Me deben

- **Cabecera**: la teja rosa, "Me deben", el ojo y el "+" (registrar un préstamo), con "Dinero que prestaste y te van a devolver".
- **El total** en el bosque con anillos: "Te deben $650.000", "Te han devuelto $450.000 de $1.100.000" con su barra, y las iniciales de quienes te deben con "3 personas te deben".
- **Los grupos** de siempre (ADR 088), con su suma a la derecha (la de "La fecha ya pasó" en rojo). Cada préstamo: las iniciales en rosa, "$300.000 por cobrar · de $500.000", la barra de lo devuelto, la fecha pactada ("Pactó devolver el 28 de nov" en rojo; "en 12 días" en ámbar) y "Solo seguimiento" como etiqueta. El círculo lleva "Me pagó" debajo; sale la nota "Toca el círculo cuando te paguen".
- **Ya te pagaron**: la marca verde, "Laura" y "$150.000 · te pagó todo". La lista cierra con "+ Registrar un préstamo", y al final el puente "¿Tú le debes a alguien? Eso va en Gastos › Deudas".

### D9. Nadie te debe

Un vale vacío dibujado, "Nadie te debe dinero" con "Cuando le prestes a alguien, anótalo. Verás cuánto te ha devuelto y cuánto falta.", "Registrar un préstamo" y el puente a Deudas.

### D10. El vale: la ficha de un préstamo

El cuerpo del vale (sello "Préstamo"): quién con para qué fue, "Le prestaste $500.000", "El 3 de nov · salió de Bancolombia" y "Pactó devolver" (en rojo si ya pasó: "El 28 de nov · hace 3 días"). La perforación. El talón rosa: "Te debe $300.000", "Te devolvió el 40%", su barra y cada pago ("24 de nov · Entró a Bancolombia · +$100.000"). Los renglones del cuerpo se tocan para cambiarlos; abajo, "Me pagó". La papelera confirma: "¿Borrar el préstamo a Andrés Gómez?", "Queda como si no hubiera existido, también sus 2 pagos", qué vuelve a cada cuenta y "Borrar el préstamo". **Pagado**: el talón en verde con el sello "Pagado", "Te pagó todo $150.000" y cuánto tardó ("Te pagó en 19 días, antes del 30 de nov que acordaron"), sin "Me pagó".

### D11. Registrar un préstamo: el vale se arma

"¿A quién le prestaste?" se escribe en el vale, con las personas a las que ya le prestaste como fichas; "¿Cuánto le prestaste?" con el teclado de Finko, y el talón repite "Te debe"; "¿De dónde salió el dinero?" ("Se descuenta de esa cuenta. Cuando te pague, vuelve a entrar.") con las cuentas y su saldo, y "No salió de una cuenta" ("Solo para llevar el registro"). Completo: "Salió de · Te quedan $1.900.000", la fecha ("Hoy") y "Agrega si quieres" con cuándo te lo devuelve, para qué fue y si le cobras interés; "Guardar préstamo".

### D12. Me pagó: el talón baja

El vale "Devolución": quién con "Le prestaste $500.000" y "Ya te pagó $200.000 en 2 pagos". En el talón, "Te paga hoy" con el teclado de Finko y la ficha "Todo lo que falta"; la barra crece y una línea dice qué queda ("Después te debe $100.000", "Con esto te pagó todo" en verde, "Solo te debe $300.000" si se escribe de más). Luego "Entra a Bancolombia · Tendrás $2.600.000" y la fecha; el talón lista los pagos anteriores y el de hoy resaltado, "Después te debe" y "Te habrá devuelto el 80%". El botón dice la cifra: "Registrar $200.000".

### D13. Nada se corta

De 320 a 430 px y con el texto del sistema al 100, 115 y 130 %: las líneas bajan de renglón, la cifra va bajo el nombre si no cabe a su lado, sin puntos suspensivos ni letra más pequeña (ADR 209 D4).

## Alternativas descartadas

- **Las iniciales en vez del logo del banco.** El lienzo dibuja "BC" o "DV" porque no tiene los logos; la app sí, y son lo que se reconoce de un vistazo.
- **Quitar lo que el lienzo no dibuja** (agregar un ingreso fijo o de una vez, editar el nombre de la cuenta, el interés del préstamo). Borraría funciones: va en el control que corresponde o bajo "Agrega si quieres", y cada rebanada dice dónde.
- **La tarjeta como un tipo de cuenta.** Revertiría el ADR 051: la tarjeta es dinero prestado y vive en Deudas; Mis cuentas la muestra y abre su papel.
- **El total en azul.** El lienzo lo pone en el bosque, como los demás totales del teléfono: el azul queda en la teja y en el renglón de ahora.
- **Todo en una tarea.** Nueve pantallas con lógica en dos dominios (y la tarjeta en un tercero): una rebanada por pantalla, con su commit, deja cada una probada antes de la siguiente.

## Ajustes al aplicar

Se escriben con cada rebanada.

**MCD.1a (la vista de Mis cuentas):**

- **Revisa también el [ADR 157](157-gastos-encabezados-sin-registro-y-lista-del-mes.md) D2 en esta sección**: la frase bajo el título y el "+" vuelven a la cabecera del teléfono, como dibuja el lienzo. Las demás secciones siguen sin ellos.
- **El orden lo pone el CSS.** La sección se vuelve una columna flexible y las tarjetas suben con `order`, bajo "Transferir o retirar" y antes de tu ingreso; el marcado y escritorio no cambian. De paso se ve "Solo informativo", que `.tesoreria-lb` dejaba oculto bajo 1440 px desde el ADR 080.
- **"Transferir o retirar" abre la hoja de registrar ya en "¿A dónde fue el dinero?"** (acción `registrar-transferir` en `ui/registrar.js`): es el mismo elegir de MC.20b, con una cuenta tuya, el cajero, un pago o un préstamo. Escritorio sigue con sus dos botones.
- **Lo que el lienzo no dibuja se queda**: "Ingreso fijo" y "De una vez" bajo tu ingreso (se apilan si no caben), y el banner de propósito de la sección vacía. Borrarlos quitaba funciones.
- **La línea del ingreso** en la fila dice cuándo llega y a qué cuenta (`lineaLlegaIngreso`); la hoja de la fila sigue con cuántos días faltan (`cuandoLlegaIngreso`), porque la parte corta no viaja a ella (`data-solo-fila`). El monto va en la tinta, como el lienzo.
- **"Reparte tus $X" es la misma tarjeta, compactada** en una fila con "Lo que toca pagar y apartar con él": su botón de siempre la cubre entera, así hay un solo control con la acción (una fila aparte duplicaba `toggle-distribuir-ingreso` y en escritorio se tocaba la oculta). Ya repartido, la fila lo dice sin botón; con la pregunta de si llegó el ingreso (MC.13f), la tarjeta sigue entera.
- **El 4x1000 nombra la cuenta** ("desde Davivienda", "desde Davivienda y Nequi"; con tres o más, cuántas) con `cuentasConGastoGMF`, y sale la frase de la nómina y la AFC, que la marcada ya resuelve (ADR 165). Es el único texto que cambia también en escritorio.
- **Un nombre igual al banco** ("Bancolombia") se trata como el del banco: la línea dice "Ahorros · exenta del 4x1000" y no repite el banco ni se corta. A 320 px con la letra al 130 % la cifra baja a su renglón, a la derecha.
- **La tarjeta en la lista** es la dibujada del alta (GAS.8e) con su logo en la esquina, "Usaste $1.250.000 de $4.000.000", lo disponible y la barra en frambuesa; su fila sigue abriendo la hoja de la tarjeta hasta MCD.1e.

**MCD.1b (la ficha de la cuenta):**

- **Cada renglón abre "Editar cuenta" en su pregunta** (`editar-cuenta` con `data-paso`): el formulario de siempre en su resumen, ya en la pregunta tocada. El paso es el id de la pregunta (`banco`, `saldo`, `gmf`) o el rótulo de lo opcional ("Cuota de manejo", "Datos para que te consignen"). `abrirEnPaso` pasa de `compromisos/index.js` a `ui/preguntas.js` para servir a los dos dominios. Hasta MCD.1c el formulario no es papel.
- **"Número de cuenta" y los datos para recibir abren la misma pregunta**: es un solo bloque opcional (MC.19). Sin ningún dato, "Agrega si quieres" dice "Datos para recibir".
- **El dato enmascarado se sigue viendo al tocarlo** (MC.19, ADR 170 D5) y no viaja en el HTML; el renglón de "Para recibir" no se toca, solo "Copiar" y el dato. A 320 px "Copiar" baja a su renglón.
- **"Guardado aquí" dice si está dentro del saldo** (el fondo) **o si ya salió** (una meta o una reserva), con su bolsillo: "Meta · bolsillo Viaje: ya salió de este saldo". El lienzo lo dibuja con flecha; aquí no lleva a otra sección (no hay a dónde: la meta tiene su propia ficha).
- **Eliminar dice qué cambia** con la tarjeta de `confirmar` (`htmlEfectosEliminarCuenta`): "Tu dinero en cuentas −$2.400.000" y, si tiene la cuota vinculada, que deja de estar en tus fijos. La tarjeta va antes de "No se puede deshacer." (el orden de `confirmar`).
- **El efectivo** dice "Efectivo" en el sello y solo tiene quién y "Tienes". A 320 px el nombre de la hoja baja bajo la papelera y la ✕, para no partirse con la letra al 130 %.
- **Sale la hoja de tabla** (`htmlGuardadoAqui`, `htmlParaRecibir`); sus reglas de CSS (`.guardado-aqui`, `.detalle-cuenta__llave`) quedan sin uso en esta hoja y se podan con la próxima rebanada que toque Mis cuentas.

**MCD.1c (agregar por tipo y la guardada):**

- **"Agregar" sin pasos**; el paso del banco conserva la búsqueda y "¿No está tu entidad? Escríbela", y la primera cuenta, a Tino.
- **El papel de la cuenta** dice qué es en el sello y en el título ("Efectivo", "Cuenta de ahorros"), con el logo real; el 4x1000 explica sus dos opciones. Escritorio no cambia.
- **El efectivo guarda de un toque**: su única pregunta lleva "Guardar efectivo" (`data-seguir-guarda`, nuevo en `ui/preguntas.js`).
- **"Guardaste" es el aviso de la app** con "Ver" (abre la ficha); con el ojo puesto no dice la cifra. Todo aviso con acción la baja a su renglón si no cabe (320 px al 130 %).
- **"Nueva" no se guarda**: dura hasta cambiar de sección. La pinta el CSS bajo el saldo (no entra en su texto) y el lector la oye en el nombre de la fila.
- **Se poda `.guardado-aqui`**, que MCD.1b dejó sin uso; `.detalle-cuenta__llave` se queda: la usa la ficha de la deuda.

**MCD.1d (lo opcional del alta):**

- **La cuota son dos preguntas** (cuánto, con el teclado de Finko, y qué día) y **los datos para recibir, una** (la llave por tipo, "Otra llave" y "N.° de cuenta"). "Agrega si quieres" prende su interruptor (`data-opcional-abre`) y "Quitar" lo apaga (`data-saltar-quita`), nuevos en `ui/preguntas.js`. Escritorio sigue con el interruptor.
- **La llave se escribe abajo y no en el papel**: puede haber varias; el renglón del papel la repite. "Bre‑B" lleva guion que no corta.

**MCD.1e (la tarjeta):**

- **Toda tarjeta tiene la ficha del lienzo**, también en Deudas (allí su salida es "Ver en Mis cuentas"): el dibujo abre el cupo y la cifra, lo que debes. "Ver sus pagos" se queda.
- **El alta pregunta primero el cupo** (en la tarjeta es pregunta, no opcional) y salta la entidad y el tipo, que vienen de "Agregar". Sin "Cuotas que faltan" ni "Recibí este dinero"; el débito automático sí.
- **"Si no la has usado, deja 0" no se dice**: una deuda pide saldo mayor que cero (`validarCompromiso`) y el modelo no cambia.

**MCD.1f (la vista de Me deben):**

- **Revisa el ADR 157 D2 aquí también**: la frase y el "+" vuelven a la cabecera. Sin préstamos, el banner de propósito se queda y el vacío del lienzo va debajo.
- **Con fecha pactada, la fila dice solo la fecha**; sin ella, desde cuándo y para qué. Lo devuelto va en verde y las iniciales crecen con la letra.

**MCD.1g (el vale):**

- **"Salió de" no se toca**: la cuenta no cambia al editar (EDIT.1). Lo que falta va en "Agrega si quieres" (para qué fue, cuándo te lo devuelve, el interés).
- **Borrar usa la tarjeta de `confirmar`**: la frase arriba, lo que vuelve o sale de cada cuenta y la nota de lo prestado y lo devuelto.

**MCD.1h (registrar un préstamo):**

- **En el teléfono la cuenta se pregunta** (sin elegir de entrada); escritorio sigue con la de mayor saldo. "No salió de una cuenta" es una opción más, también en escritorio.
- **La fecha va hecha** ("Hoy") y se toca para cambiarla. Al editar no se pregunta la cuenta (EDIT.1).

**MCD.1i ("Me pagó"):**

- **"Entra a" va hecha** con la cuenta del préstamo y se toca para cambiarla. Lo que se escribe de más se dice ("Solo te debe") y se registra hasta lo que falta, como antes.
- **La hoja se llama "Me pagó"**; el vale dice quién. Sin fecha: el pago es de hoy.

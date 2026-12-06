# ADR 216 - Los formularios de Ahorro con la tarjeta viva

**Estado:** Aceptada el 2026-12-05. Aplicada entera por rebanadas: AHO.4a (aportar a una meta), AHO.4b (nueva meta y editar), AHO.4c (la ficha y cambiar solo la fecha), AHO.4d (activar y ajustar el fondo) y AHO.4e (aportar al fondo y tu compromiso) el 2026-12-05; AHO.4f (reserva nueva), AHO.4g (aportar y usar una reserva) y AHO.4h (registrar una inversión) el 2026-12-06.
**Fecha:** 2026-12-05
**Autores:** el pedido de Esteban ("apliquemos todos los cambios sugeridos en este enlace"), con el lienzo de Claude Design "Finko · Formularios de Ahorro" (`https://claude.ai/artifact/VF3Y9e9MS8AzhTRAPsizCJ`, fuera del repo; diagnóstico, lenguaje, Metas, Fondo, Reservas, Inversión, campos y estados, oscuro, pruebas de ancho y letra, antes y después); Claude Opus 5.5 (implementación).
**Relación:** **Revisa**, solo bajo 1024px, el [ADR 212](212-ahorro-del-lienzo.md) D5 (la libreta de una meta), D7 (nueva meta en papel), D8 (aportar a una meta en papel) y D9 (aportar al fondo en papel): el papel deja Ahorro y en su lugar va la tarjeta viva. **Revisa** el [ADR 062](062-toast-de-consecuencia-en-abono-y-aporte.md) para los aportes de Ahorro: el aviso dice la cifra y cómo quedó, y trae "Deshacer". **Extiende** el motor de preguntas y papel de los [ADR 208](208-papel-y-teclado.md) y [209](209-un-papel-para-cada-operacion.md) con una piel nueva. **Aplica** el [ADR 023](023-lenguaje-de-iconografia-propio.md) a las plantillas de reserva. Respeta el [ADR 009](009-consolidado-de-ahorro.md) (aportar al fondo no descuenta saldo) y la identidad del [ADR 127](127-identidad-bosque-y-sol.md). Escritorio no cambia.

---

## Contexto

El lienzo revisó los once formularios de Ahorro en el teléfono (crear, aportar, consultar y editar una meta; activar, ajustar, aportar y el compromiso del fondo; crear, aportar y usar una reserva; registrar una inversión) y encontró cinco problemas:

1. **Tres lenguajes en una sección.** Papel en Metas y en el aporte al fondo; preguntas sin vista previa en Reservas e Inversión; modal clásico en Ajustar fondo, Compromiso y Aportar a una reserva.
2. **El papel vuelve el ahorro un recibo.** Sello, lomo y cortes dicen "comprobante"; la figura que se llena, lo propio de Ahorro, queda chica y vacía en una teja de 44 px.
3. **Muchas palabras alrededor de una cifra.** La consecuencia del aporte se dice en frase, en barra y en porcentajes; el aporte al fondo explica dos veces que no sale de tus cuentas.
4. **Pasos de más.** "Listo" y después "Aportar", cuando la cifra viene propuesta y la cuenta, elegida.
5. **Instrucciones en vez de opciones.** "Pon 0 para quitar", "Déjalo en 0", "Usar este monto".

La manera de escribir de Gastos, Deudas, Mis cuentas y Me deben (una pregunta a la vez, el teclado de Finko, lo que viene puesto no se pregunta) funciona y se conserva. Lo que cambia es la vista previa.

## Decisión

### D1. La tarjeta viva y su gramática

El papel es la metáfora de Gastos: dinero que sale y deja un comprobante. Ahorro es dinero que se queda y crece, así que su vista previa es una **tarjeta viva**: el tono profundo de su lente, como las tarjetas de identidad (ADR 127), igual en claro y en oscuro, sin sello, sin lomo y sin cortes.

- **Lleno** es lo que ya tienes, **rayado** lo que suma este movimiento y **punteado** lo que sale (usar una reserva).
- **Un tono por lente:** Metas en morado, Fondo y Reservas en el verde de Ahorro, Inversión en turquesa, la salida en tinta y coral. La meta pasa al verde al lograrse.
- **La figura es la medida de la lente** y es la misma de la lista: la silueta de la meta, los meses del fondo, la barra de la reserva con su rayita de hoy, lo tuyo y lo del tiempo en la inversión.
- **La cifra manda:** grande, con su cursor y su lectura en palabras. Si no cabe, se achica hasta un límite; nunca se parte.

La tarjeta es una piel del motor de papel (`data-papel-viva` en el formulario; `ui/tarjeta-viva.js` arma sus piezas). El motor, las preguntas, el teclado y la tira son los de siempre.

### D2. Lo respondido es una ficha que se toca

Completa, la tarjeta es el resumen: cada dato es una ficha de 44 px que abre solo su control. No hay pantalla de Revisar.

### D3. Tres tamaños, que decide la pantalla

**Completa** en el resumen y la ficha; **compacta** mientras respondes en una pantalla baja (figura de 80 y sin la lectura en palabras); **tira de 64 px** si aun así no cabe, que se abre con su botón. La pregunta y el botón final nunca se van.

### D4. Una línea de consecuencia y el camino

La consecuencia se dice una vez: una pastilla y una frase ("80 % → 90 % · Después te faltan $245.000"). Lo pendiente cabe en una línea "Falta...". Al elegir una fecha aparece **el camino**: un punto por aporte entre hoy y la fecha, con la cuota según tu frecuencia real de cobro (metas, reservas y el compromiso del fondo).

### D5. Un toque para aportar

La cifra viene propuesta y la cuenta elegida, así que el botón ya dice "Aportar $100.000" y aporta, sin "Listo" de por medio. Lo logístico vive abajo, cerca del pulgar: **"Sale de"** con lo que le queda a la cuenta, que se toca para cambiarla. Si no alcanza, "Sale de" pasa a ámbar con lo que tiene y lo que falta, y el botón dice **"Elegir otra cuenta"**. Sin cifra el botón se ve apagado; tocado, la pregunta dice lo que falta.

### D6. El fondo se mide en tiempo

Activar y ajustar son doce botones para los meses (1 a 12, 3 por defecto, puntos en el 3 y el 6 con el porqué); la tarjeta dibuja los meses y los llena con lo que ya tienes ("Te cubre 1 mes y 9 días de 3"). "Nada todavía" es una ficha. Sin gastos fijos los meses se dibujan sin pesos y una línea dice qué hacer.

### D7. Ajustar el fondo dice lo que ajusta

Ajustar abre completo, sin repetir nada. El monto se llama **"Al empezar"** y la tarjeta cuenta tus aportes aparte. "Desactivar fondo" queda abajo, separado y con lo que pasa.

### D8. Aportar al fondo y tu compromiso

El aporte viene con lo que falta del compromiso del período y dice lo que ganas: "Cubres hasta el 18 de enero · 5 días más". **"Sigue en tus cuentas"** es una pastilla que reemplaza los renglones de explicación. La fecha viene en hoy y la nota es opcional. El compromiso es una pregunta con las fichas "Sugerido" y "Sin compromiso" (se van "Usar este monto" y "Pon 0 para quitar"); con $0 el botón dice "Quitar compromiso" y el camino dice cuándo llegas a tus meses.

### D9. Guardado: un aviso con "Deshacer"; el logro, con Tino

La hoja se cierra y queda un aviso con la cifra y cómo quedó ("Aportaste $245.000 a Viaje" · "Llevas el 90 % · te faltan $245.000") y **"Deshacer"**, que devuelve todo como estaba (la meta, la cuenta y el registro del aporte). Cuando un aporte logra la meta, la hoja no se cierra: se vuelve **la celebración**, con Tino (el único lugar del flujo donde aparece), lo reunido, "Listo" y "Ver la meta". El aviso de celebraciones no la repite.

### D10. Reservas: el pago al final del camino

Crear una reserva empieza por las plantillas en tejas con **íconos de Finko**, no emoji (seis a la vista, "14 más" y "Escribir otro"). Tocar una pone el nombre y el ícono y avanza. La frecuencia de aporte viene de tu cobro y se toca en la tarjeta. La repetición se sigue activando en su ficha.

### D11. Aportar y usar una reserva se ven distintos

Aportar es el patrón del aporte a una meta, con la barra y la rayita de hoy ("Te pones al día"). **"Ya la usé"** es una hoja corta en tinta y coral: la barra vacía y punteada, qué pasa después (vuelve a $0 con la próxima fecha, o se cierra si no se repite) y que queda como gasto en Otros sin tocar tus cuentas.

### D12. El error va en el dato, en ámbar

Siempre en la pregunta con el problema, encima de su control y con cómo resolverlo; nunca un aviso suelto lejos de él.

### D13. El ojo esconde pesos, no progreso

Con el ojo cerrado se esconden los pesos que ya existen (lo reunido, lo que falta, el saldo de la cuenta); el porcentaje, la figura y la cifra que escribes, no.

### D14. Nada se corta

A 320 px con la letra al 130 %, nada se sale ni se parte: lo que no cabe baja de renglón, toma la fila o se recoge en la tira. Lo prueba `ahorro-tarjeta-viva.test.js`, con axe y zonas de 44 px en los dos temas.

### D15. La inversión: lo tuyo y lo del tiempo

Registrar una inversión empieza por las cinco clases en tejas, con una línea que las distingue; se va el desplegable. Elegir avanza al nombre (se escribe en la tarjeta) y a cuánto (teclado de Finko). "¿De dónde salió el dinero?" muestra tus cuentas con lo que les quedaría; las que no alcanzan lo dicen en ámbar. "Ya la tenía" es una opción más: no mueve tus cuentas. La tasa llega desde "Agrega si quieres" con un teclado de coma decimal, y la barra suma lo que pone el tiempo mientras escribes: lo tuyo lleno, lo del tiempo rayado. Sin tasa ni plazo no hay proyección, y la tarjeta lo dice en vez de mostrar ceros. Lista, "Al vencer" va en grande y la tasa, el plazo y el origen son fichas. Al editar, el origen no se vuelve a preguntar.

### Para decidir (resuelto con la opción del lienzo)

- **Las plantillas de reserva con íconos de Finko:** sí. Se guarda el nombre del ícono de Finko; los emoji ya guardados se siguen leyendo (AHO.4f).
- **"Empezar mi meta"** es el remate de la meta nueva (antes "Guardar meta").
- **El camino del compromiso** dice cuándo llegas al fondo completo: es un cálculo con datos que ya existen, no un campo.
- **Retirar dinero** de una meta, del fondo o de una inversión no existe y no se diseña; si se quiere, es una función nueva con su ADR.

## Aplicación por rebanadas

| Rebanada | Qué |
|---|---|
| AHO.4a | La tarjeta viva (piezas y motor) y aportar a una meta (D1 a D5, D9, D12 a D14). |
| AHO.4b | Nueva meta y editar (D1 a D4, D9, D12 a D14). |
| AHO.4c | La ficha de la meta y cambiar solo la fecha (D2, D4, D9, D13, D14). |
| AHO.4d | Fondo: activar y ajustar (D6, D7, D13, D14). |
| AHO.4e | Fondo: aportar y el compromiso (D8, D14). |
| AHO.4f | Reserva nueva con íconos de Finko (D10). |
| AHO.4g | Reserva: aportar y "Ya la usé" (D11). |
| AHO.4h | Inversión: registrar y editar (D15). |

## Consecuencias

- Ahorro habla un solo lenguaje en el teléfono. El papel sigue siendo de Gastos, Deudas, Mis cuentas y Me deben.
- Cero campos nuevos: el mismo FormData, las mismas validaciones y el mismo modelo. El único dato que cambia de forma es el ícono de una reserva nueva (AHO.4f).
- El motor de preguntas gana cuatro cosas que cualquier formulario en papel puede usar: el botón que se rotula solo (`data-seguir-guarda`, `data-seguir-icono`, `data-seguir-apagado`), el evento cancelable `preguntas:seguir`, la copia de la teja con ids propios para la tira (`_copiaTeja`) y el rótulo de la tira (`data-papel-tira-k`).
- "Deshacer" de un aporte revierte en la memoria lo que el aporte cambió (la meta y el saldo de cada cuenta de la que salió), no un respaldo entero.

## Ajustes al aplicar

**AHO.4a (la tarjeta viva y aportar a una meta):**

- **La tarjeta es la receta del héroe de identidad** (`--hero-c` toma el tono de la lente) y redefine dentro de sí los tokens de texto, para que todo lo que pinta el motor (la falta, la fila de "Sale de") se lea en blanco sobre el tono profundo.
- **La cifra se mide por su largo:** el dominio pone `--tv-largo` (los caracteres de la cifra) y la letra es `clamp(1rem, 100cqi / (largo × 0,64), 2rem)` sobre la caja del texto. La cifra de la tira hace lo mismo, de 14 a 19 px. Así $1.000.000.000 cabe a 320 px con la letra al 130 %.
- **"Sale de" vive en la bandeja**, sobre las fichas y el teclado, y repite en la tarjeta completa como fila. El botón de la pregunta se rotula solo: "Aportar $X", "Aportar" apagado (gris, sin `aria-disabled`, para que tocarlo diga el error) o "Elegir otra cuenta" con el ícono de cuentas. Con "Elegir otra cuenta", el dominio cancela `preguntas:seguir` y abre la pregunta de la cuenta.
- **La figura no va vacía:** la silueta de la meta con lo que llevas lleno y lo que suma rayado (patrón a 45°), recortada por la silueta. La tira copia la figura con ids `-tira` para que su recorte se vea.
- **El ámbar del aviso en claro** se mezcla al 6 % con el fondo de la tecla: al 10 % el texto quedaba en 4,4 de contraste.
- **La celebración borra la marca de cambios de la hoja** antes de pintarse, para que "Listo" cierre sin preguntar si descartas. `celebraciones.js` no repite el logro si la hoja lo está celebrando.
- **`consecuenciaDeAporte` pasa a `avisoDeAporte`**: título y detalle del aviso, con el porcentaje tope en 99 hasta lograrla.
- **El escritorio no cambia:** el formulario de siempre con "Registrar aporte".

**AHO.4b (nueva meta y editar):**

- **El nombre se escribe en la tarjeta**, grande y con el cursor del tono, en un `textarea` de un renglón que baja cuando el nombre es largo (`data-enter-sigue`: Enter sigue y el motor le quita los saltos). Un `input` cortaba "Computador para estudiar" a 393 px.
- **La tarjeta dice lo de ahora con la fase de la pregunta** (`data-viva-fase` del formulario): "Tu meta" con el nombre grande mientras se escribe y se elige qué es; "Necesitas" con la cifra grande y el nombre chico al escribir cuánto y al elegir cuándo; la tarjeta completa en el resumen, con la figura de 108 px y qué es, cuánto y cuándo en fichas.
- **Antes de elegir qué es, la figura es un cuadro punteado** con "Elige qué es: le da su forma". "Prefiero no elegir" deja "Sin categoría" y la diana de siempre.
- **El camino cuenta los aportes con tu frecuencia de ingreso**: "6 aportes de $533.334 · uno por quincena · en 85 días" y un punto por aporte hasta la bandera con la fecha corta ("28 feb"). Sin fecha, "la meta queda abierta, sin plan de aportes"; con la fecha pasada, la línea va en el rojo de salida y no hay plan.
- **La pregunta se queda abajo**: en la tarjeta viva el motor deja el título y la ayuda de la pregunta en la bandeja, también la del nombre. "Agrega si quieres" (dónde lo guardas, sé más específico, nota) y la pista "Toca un dato de tu meta para cambiarlo." van en la bandeja de la tarjeta completa, no dentro de la tarjeta.
- **Los días del calendario miden 44 px** en la tarjeta viva aunque la pantalla sea baja (el papel los baja a 36 bajo 760 px de alto).
- **El aviso al guardar es "Guardaste «X»"** con el primer aporte del plan ("Tu primer aporte: $533.334 el 15 de diciembre"; el año solo si falta casi un año) o "Aporta cuando quieras desde Metas", y "Deshacer": borra la meta nueva o devuelve la editada como estaba, también lo que la edición le agregó.
- **El botón de crear dice "Empezar mi meta"**; al editar, "Guardar cambios".
- **La libreta de la meta nueva (AHO.1d) se retira** con su CSS (`.meta-papel*`); la silueta del formulario de escritorio sigue igual.

**AHO.4c (la ficha de la meta y cambiar solo la fecha):**

- **La ficha es la tarjeta de crearla, en grande** (la figura de 112 px): "Reuniste" con la cifra, "80 % de $2.500.000" y el plan en una línea ("Te faltan $500.000 · 5 aportes de $100.000, uno por quincena"). Con la fecha pasada, la línea va en rojo; sin fecha, "aporta cuando quieras". Reemplaza la libreta de AHO.1c (sello, lomo y perforación).
- **Cada dato es un renglón que se toca:** Necesitas, Para el ("15 de febrero · en 72 días"), Es para ("Viajes · Vuelos o tiquetes"), Guardado en ("Nequi, bolsillo Viaje") y la nota. Lo que falta va con el "+" punteado (Para cuándo, Qué es, Dónde lo guardas, Nota), no en "Agrega si quieres". Todos abren el editar en su pregunta, menos "Para el" y "Para cuándo".
- **"Para el" cambia la hoja, no abre otra:** la misma tarjeta con "Tu plan" y, abajo, solo el calendario, "Cancelar" y el botón apagado ("Elige otro día") hasta elegir un día que venga. Elegido, la tarjeta dice "Antes" tachado y "Ahora", y el botón "Cambiar al 30 de enero". Un día que ya pasó, u hoy, no deja plan: lo dice en rojo y el botón sigue apagado. El calendario no pregunta "Sin fecha": quitar la fecha sigue en el editar.
- **Al cambiar**, la fecha se guarda con su plan regenerado, la hoja vuelve a la ficha con el foco en "Para el" y el aviso dice "Cambiaste la fecha de «X»" y "Ahora: ...", con "Deshacer" (devuelve la fecha y el plan; si la ficha sigue abierta, se repinta).
- **"Tus aportes"** cuenta los aportes y dice de cada uno el día ("Martes 1 de diciembre"), de dónde salió ("Desde Nequi", "Distribuir, desde Bancolombia") y cómo quedó la meta ("Quedó en $2.010.000"); al final, "Antes". "Aportar $X" va fijo al fondo de la hoja.
- **La lograda:** Tino arriba, la tarjeta en verde y "La lograste el lunes 30 de noviembre."; sin "Aportar" ni datos por agregar.

**AHO.4d (activar y ajustar el fondo):**

- **Tocar el 3 que ya viene puesto lo confirma y sigue**: en "¿Cuántos meses quieres cubrir?" no hay botón de seguir (es una pregunta de elegir), como en el lienzo.
- **"Listo" sin cifra vale $0**, igual que "Nada todavía": el lienzo dice "Si aún no tienes nada, deja $0". Con $0 y gastos fijos, la tarjeta completa dice "Te cubre 0 días".
- **"Al empezar" va también al activar de nuevo con aportes ya hechos**: la cifra que se escribe es lo que tenías al empezar y los aportes se cuentan aparte, como al ajustar.
- **Sin gastos fijos**, la tarjeta completa dice "3 meses" con "de gastos fijos · tienes $X" y la línea "Cuando anotes tus gastos fijos, Finko calcula cuánto te cubre." (el lienzo, en ese caso, decía "0 días").
- **"Desactivar fondo" sigue pidiendo confirmar**: la línea de lo que pasa no reemplaza la confirmación de siempre.
- **En 320 px los meses van de a cuatro por fila**: seis no llegan a 44 px (D14).
- **El motor**: una ficha con `"cero": true` vale $0; `data-tras-pie` pone algo debajo del botón de guardar.

**AHO.4e (aportar al fondo y tu compromiso):**

- **La fecha se elige con el calendario de Finko** y la ficha "Hoy"; elegir lleva a la tarjeta completa, con "Fecha" y el botón. "+ Nota" abre la nota como opcional; con texto, la nota es un renglón de la tarjeta completa.
- **"Sin compromiso" solo sale si hay uno que quitar.** Sin compromiso, la cifra viene vacía y el botón "Guardar compromiso" queda apagado en $0: "Quitar compromiso" no tiene sentido si no hay nada que quitar.
- **El camino del compromiso estima la llegada con los días del período** (15 la quincena, 30 el mes) desde hoy, y dice "mediados" hasta el 15 y "finales" después; el año, si no es el de hoy. Sin gastos fijos, o con el fondo completo, una línea lo dice en vez del camino.
- **"Afinar con tu ingreso"** va debajo de las fichas; su pregunta muestra el campo con su rótulo (la cifra grande tapaba la pregunta) y "Listo" vuelve a la cifra con el sugerido nuevo.
- **La línea "Cumples tu compromiso" va en blanco**, no en el verde menta del lienzo: el menta sobre la tarjeta verde no llega al contraste.
- **La pastilla "Sigue en tus cuentas" no agranda la fila de "Apartas"**: así la tarjeta compacta cabe a 393 px sin recogerse en la tira. El fondo no tiene teja: su tira empieza por lo que dice.
- **El botón con la cifra baja de renglón** en la tarjeta viva (D14), también en metas.
- **Sale la libreta verde de AHO.1f** ([ADR 212](212-ahorro-del-lienzo.md) D9): `papelAporteFondo()`, su CSS y el color "verde" del papel.

**AHO.4f (reserva nueva):**

- **Editar una reserva sigue con el formulario de siempre**: el lienzo dibuja crearla, no editarla.
- **Los íconos de las catorce plantillas que el lienzo no dibuja** son del sprite de Finko: la revisión técnico-mecánica `i-check-circle`, el mantenimiento del vehículo `i-key`, el del hogar `i-ajustes`, los documentos `i-doc`; Arriendo `c-hogar`, Matrícula `c-libro`, Reparaciones `c-paraguas`, Cumpleaños `c-torta`. El escritorio guarda lo mismo: el dato es uno solo y allí la ficha de la plantilla no muestra el ícono.
- **"Escribir otro" guarda `i-apartados`** (el del lienzo) y deja el nombre de una plantilla vacío para escribirlo; un nombre propio se queda.
- **La teja de la tarjeta se toca** para volver a las plantillas: es el único modo de cambiar el pago sin borrar el nombre.
- **La frecuencia es una pregunta que no se pregunta**: viene marcada con tu cobro y solo se abre tocando "Cada mes"; sus opciones dicen "Cada mes", "Cada quincena", "Cada semana" y "Cada día".
- **El camino usa el cálculo de siempre** (`calcularAporteSugerido`, días del período desde hoy), no las fechas de fin de mes del prototipo; el primer aporte del aviso es el primero de ese plan.
- **Hoy o una fecha pasada** lo dice en ámbar en la tarjeta: "Elige un día después de hoy: así caben tus aportes."

**AHO.4g (aportar y usar una reserva):**

- **"Te toca" es lo de este período**: lo que falta repartido en los períodos que quedan hasta la fecha (`calcularAporteSugerido`), el mismo número del botón de la fila. Viene puesto y un toque aporta; "Lo que falta" la completa.
- **La rayita, "al día" y "atrás" salen del plan de siempre** (`planDeReferencia`): la rayita marca lo que llevarías con los aportes del plan que ya pasaron y "atrás" se cuenta en aportes enteros, como la fila ("Vas un aporte atrás"). Si ya ibas al día, la línea dice "Sigues al día". Sin fecha no hay plan: la línea dice el avance en porcentaje, como en una meta.
- **La reserva reunida pasa la tarjeta a logro**, como la meta, pero sin la celebración con Tino: el lienzo no la dibuja para reservas. El aviso dice "La reuniste completa".
- **"Ya la usé" sigue solo en las reservas que se repiten.** La que no se repite se cierra sola al reunirla (AP.5, sin cambio), y el aviso del aporte lo dice: "La reuniste completa: se cierra porque no se repite". La hoja sabe decir "Se cierra: no se repite" si una reserva así llega a "Lista".
- **"Ya la usé" trae "Deshacer"** en el aviso, como los aportes (D9): el gasto en Otros se borra y la reserva vuelve a su cifra y su fecha. Antes era una confirmación de 40 palabras; el escritorio la conserva.
- **Lo reunido de más se queda** para el ciclo que empieza (`reiniciarCiclo`): la barra lo muestra y la leyenda dice "Queda en $X".
- **Con 873 px de alto la tarjeta del aporte se recoge en su tira** desde el comienzo: la barra suma 64 px y, compacta, sobran 33 px sobre el teclado (D3). Se abre con la flecha; en pantallas más altas se ve entera.
- **La hoja de "Ya la usé" usa los bordes de la zona del papel** (16 px) y no lleva teja junto al título, como las hojas de la tarjeta viva: así "−$2.400.000.000" cabe a 320 px con la letra al 130 %.

**AHO.4h (registrar una inversión):**

- **La pregunta de la clase se llama `clase`, no `tipo`**: la regla de Deudas que esconde el papel en la pregunta `tipo` ("¿Con quién es?") la escondía también aquí. El campo sigue siendo `tipo`.
- **Una cuenta que no alcanza no se elige** ([ADR 163](163-ninguna-cuenta-por-debajo-de-cero.md)): dice "No alcanza · tiene $X" en ámbar y queda apagada. Si la cifra cambia y la cuenta elegida deja de alcanzar, se suelta y la pregunta vuelve a pedir el origen.
- **"Viene sugerida por la fecha de inicio" es el orden**: "Ya la tenía" va primero cuando la fecha tiene más de 30 días (`origenSugerido`). Nada viene marcado: elegir avanza, y una cuenta marcada sola descontaría sin que la toques.
- **El plazo también se agrega desde "Agrega si quieres"**, con un teclado de meses sin coma ni "000": el lienzo dibuja la tasa, y sin plazo no hay proyección.
- **La proyección es la de la lista** (`proyectarInversion`, el CDT neto de la retención): el "+$474.300" de la tarjeta es el mismo número que "Pusiste a crecer" muestra después.
- **La tasa se escribe con coma** y se guarda con punto: `validarTasaEAInversion` y `normalizarTasaEAInversion` aceptan "10,2".
- **El aviso al guardar trae "Deshacer"** (D9): "Guardaste CDT Bancolombia" y "Bancolombia queda con $2.460.000"; sin cuenta que cambie, lo que tendrás al vencer o "No movió tus cuentas". Deshacer borra la nueva y devuelve el dinero a su cuenta; la editada vuelve a como estaba, con su saldo.
- **Al editar, el origen es una ficha que no se toca** ("Salió de Bancolombia", sin lápiz), como pide el lienzo y el [ADR 053](053-invariante-de-patrimonio.md).
- **"Wenia" en "¿Dónde la tienes?" marca Cripto** en las tejas, como antes elegía el tipo en el desplegable (MK.3b).
- **El motor**: `data-teclado="decimal"` o `"entero"` (con `data-teclado-max`) monta el teclado de Finko con coma, o sin "000", en un campo de texto; `data-papel-en-tarjeta` deja un opcional lleno en la tarjeta en vez de repetirlo como fila de "Agrega si quieres".
- **El escritorio no cambia**: "Registrar inversión" con su formulario.

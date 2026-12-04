# ADR 212 - Ahorro del lienzo: Todo, la libreta y aportar en papel

**Estado:** Aceptada. En aplicación por rebanadas: AHO.1a (D1 y D2), AHO.1b (D3 y D4), AHO.1c (D5 y D6), AHO.1d (D7), AHO.1e (D8), AHO.1f (D9) y AHO.1g (D10 y D11) el 2026-12-03: el lienzo queda aplicado entero. **D1 y D2 revisadas por el [ADR 213](213-ahorro-sin-todo-como-gastos.md)** (2026-12-04): sin Todo, y la cabecera es la de Gastos.
**Fecha:** 2026-12-03
**Autores:** el pedido de Esteban ("vamos a aplicar los cambios sugeridos en este enlace"), con el lienzo de Claude Design "Finko · Ahorro" (`https://claude.ai/artifact/KY5c3WW4FUfFRmyDGRZGdQ`, fuera del repo; 21 tableros: inventario, Todo en los dos temas, las cuatro lentes, la meta, la meta lograda, Metas vacía, nueva meta en cuatro pasos, aportar a una meta y al fondo, y pruebas a 320, 360, 375 y 430 px); Claude Opus 5.5 (implementación)
**Relación:** **Revisa** el [ADR 125](125-ahorro-abre-en-el-fondo.md): "Ahorro" vuelve a tener una pantalla de arriba, Todo (`#ahorro`), pero no es la casa de DIS.18: suma, no resume carriles, y es una lente más del riel, no un nivel encima. **Revisa** para este bloque la R9 del [ADR 098](098-finko-movil-2-primera-entrega.md) D3 y el [ADR 104](104-una-sola-barra-para-ir-de-lado.md): con cinco lentes el riel se desliza cuando no cabe. **Revisa** el [ADR 133](133-ahorro-del-adulto-en-el-telefono.md) D5 (la fila y la hoja de una meta) y, para los nombres del estante, el [ADR 202](202-cada-dato-en-su-sitio.md) D5 (el lienzo los deja partir con guion). **Extiende** el papel y el teclado de los [ADR 208](208-papel-y-teclado.md) y [209](209-un-papel-para-cada-operacion.md) a nueva meta y a los aportes. Escritorio no cambia; el ojo sigue siendo uno por sección ([ADR 166](166-un-ojo-por-seccion.md)).

---

## Contexto

El inventario del lienzo compara la app de hoy contra lo propuesto: Ahorro abre en el Fondo (ADR 125) y nada dice cuánto tienes guardado en total; el título cambia en cada lente y "Fondo de emergencia" ocupa dos renglones; las filas de Metas y Reservas se ven iguales; nueva meta y aportar no tienen papel ni teclado; el aporte no dice qué cambia antes de confirmarlo; la ficha de una meta es una tabla de datos y sus aportes no se ven; "te faltan" queda solo en un renglón a 393 px.

Lo que el lienzo dice que **no existe y no se inventa**: retirar dinero de una meta, dinero inicial al crear una meta, fecha o nota en el aporte a una meta o reserva, historia anterior a la v50, qué pasa con el dinero de una meta lograda, y transferencias.

## Decisión

### D1. Una cabecera para el bloque, con un riel de cinco

En las cinco lentes, la misma fila: la teja verde de Ahorro, "Ahorro" y el ojo (el de la lente, ADR 166). Debajo, el riel `Todo | Fondo | Reservas | Metas | Inversión`: la vigente en píldora con una rayita del acento. Si no cabe (320 px, o la letra grande), se desliza y el lado que tiene más se desvanece; la vigente queda entera a la vista; ninguna palabra se parte. Bajo el riel, para qué sirve la lente ("Para cuando algo se dañe o te quedes sin ingresos"); en Todo esa línea va bajo el nombre: "Lo que guardas y para qué". El encabezado propio de cada sección se oculta en el teléfono, con su primario dentro para el botón central.

### D2. Todo: lo guardado y lo que pide tu atención

`#ahorro` es la lente Todo y la entrada "Ahorro" de la barra de abajo abre ahí. Arriba, el bosque con anillos: "Tienes guardado", la suma y cuatro píldoras (Fondo, Reservas, Metas, Inversión) que llevan a su lente. Metas cuenta solo las metas en curso. Debajo:

- **Tus metas**: "3 en curso · 25% reunido" y un estante con las tres más cercanas (con plazo primero), cada una con su silueta, su porcentaje ("Casi" desde el 80 %) y su nombre; tocar abre la meta.
- **Pide tu atención**: la reserva que vence en 30 días y no está reunida ("Vence el 15 de dic, en 12 días", y "Vas un aporte atrás" si va atrás) con su "+"; la reserva lista ("Ya la reuniste: márcala cuando la uses") con su visto; el compromiso del fondo que falta ("Te faltan $150.000 · quedan 12 días") con su "+".
- **Últimos aportes**: los tres más nuevos de metas, reservas y fondo, con su día ("Martes 1 de dic · desde Nequi"; el del fondo, "sigue en tus cuentas") y "Ver todos", que abre Movimientos con "Ahorro y metas".

### D3. Metas

La tarjeta morada "Reunido en tus 3 metas" con su barra y "25% de $31.300.000 · te faltan $23.400.000"; el aviso del fondo con "Ir al fondo"; "Con plazo": la más cercana en grande (silueta de 92, porcentaje, "En 27 días", cuánto falta, lo reunido de cuánto, la fecha entera, el plan "2 aportes de $245.000, uno por quincena" y "Aportar $245.000") y las demás en filas con su silueta; "Sin plazo" con "Ponle fecha"; "Cumplidas" con "Lograda el 30 de nov"; al final, "Nueva meta". Sale la pista "Toca + para aportar".

### D4. Metas vacía

Tino en un sol, "¿Para qué quieres ahorrar?", lo que hace una meta y "Crear mi primera meta"; debajo, el aviso de que los pagos que ya sabes que llegan van en Reservas, con su enlace.

### D5. La libreta de una meta

La ficha de una meta es papel: lomo morado y sello "META"; la silueta de 96 con "Reuniste" y el porcentaje; renglones que se tocan para cambiarlos (Necesitas, Para el, Guardado en, Es para) y el plan, que no se toca; un corte perforado y "Tus aportes" como libreta, con el día, de dónde salió y el saldo que va quedando, y al final "Antes: lo que ya tenías al empezar a anotar". Al pie, "Toca un renglón para cambiarlo." y "Aportar".

### D6. La meta lograda

Tino "Lograste tu meta", la silueta llena en verde, "Reuniste" y el sello "LOGRADA" con su fecha; "Necesitabas" en verde, dónde estaba guardado y para qué era; la libreta; sin "Aportar".

### D7. Nueva meta en papel y teclado

"Tu meta" en papel, pregunta por pregunta: qué es (tejas con silueta: Viajes, Vivienda, Vehículo, Computador, Celular, Educación, Hijo(s), Boda, Emprendimiento y "Otra: eliges su ícono"; o "Prefiero no elegir"), cuánto (el teclado de Finko, la cifra en palabras), para cuándo (un calendario con "Sin fecha"; el papel dice "En 209 días" y el plan) y al final "Agrega si quieres": dónde lo guardas, más específico y nota. "Guardar meta".

### D8. Aportar a una meta en papel

El papel "APORTE" con la meta y lo que llevas; "Aportas" con la cifra en palabras; lo que cambia antes de confirmar ("Después llevas $2.255.000 de $2.500.000 · 90%", la barra antes y lo agregado, "Antes 80% / Después 90%", "Después te faltan $245.000" o "Con esto cumples tu meta"); fichas "Tu cuota" y "Lo que falta"; y "Sale de" con lo que le queda a la cuenta.

### D9. Aportar al fondo en papel

El papel verde "FONDO": cuánto cubre hoy, "Apartas", hasta qué día cubres tus gastos fijos después y cuántos días ganas; el compromiso del periodo y si este aporte lo cumple; "No sale de tus cuentas"; la fecha y la nota.

### D10. Fondo, Reservas e Inversión

Ajustes de cada lente a la anatomía del lienzo: en el Fondo, "Tienes" y "Te faltan" en dos tarjetas y los aportes sin teja; en Reservas, la pastilla con el aviso y la pista al pie; en Inversión, la etapa con lo que pusiste y lo que pone el tiempo.

### D11. Nada cortado

De 320 a 430 px y con la letra del sistema del 100 al 130 %, nada se corta ni se sale de su caja; las cifras de diez dígitos caben.

## Consecuencias

- `#ahorro` vuelve al router como sección (`sec-ahorro`); deja de redirigir al fondo. La fila "Ahorro" del sidebar de escritorio sigue abriendo el fondo: Todo es del teléfono, aunque se pinta si se llega por la URL.
- Todo suma cuatro dominios y por eso vive en `ui/ahorro-todo.js` (ADN 10). Sus filas usan las acciones de cada dominio; no muta nada.
- El primario de cada lente sigue en su encabezado oculto: lo lee el botón central.

## Ajustes al aplicar

**AHO.1a (cabecera, riel y Todo):**

- **El ojo sigue siendo uno por lente**: el del lienzo es uno solo para el bloque, pero el ADR 166 da a cada sección el suyo; Todo tiene el suyo (`ahorro`).
- **La pestaña mide 40, como el lienzo, y se toca en 44** (R4): un `::before` que no se ve, la receta del riel de Gastos.
- **La rayita de la vigente usa el acento de la app**, no el verde de Ahorro: es la del lienzo (`--acc`).
- **El desvanecido va solo del lado que tiene más**: el lienzo lo dibuja a los dos lados; al principio del riel taparía "Todo".
- **Con más de tres metas en curso**, el estante muestra las tres más cercanas y "Ver tus N metas" lleva a Metas; sin metas en curso, "Tus metas" no aparece. Sin pendientes ni aportes, sus bloques tampoco.
- **"Hoy" y "Ayer"** en los últimos aportes, como el papel; el resto con el día de la semana.
- **Un aporte repartido entre dos cuentas** se ve como dos filas, una por cuenta, como en Movimientos.
- **Los nombres del estante parten con guion** a 320 px con la letra al 130 % ("Carta-gena"): es lo que hace el lienzo (`hyphens: auto`) en una columna de 85 px.
- **`tituloCompromiso()`** pasa a `ahorro/logic.js`: lo dicen la tarjeta del fondo y la fila de Todo con las mismas palabras.

**AHO.1b (Metas y Metas vacía):**

- **Solo la más cercana va en grande**; las demás con plazo, en fila debajo, en la misma sección.
- **Si la fecha ya pasó**, la grande dice "La fecha ya pasó", no tiene plan y su botón dice "Aportar", sin cifra; igual con el ojo cerrado.
- **"Lograda el 30 de nov" sale del último aporte** (`fechaMetaAlcanzada`); sin aportes con fecha (anterior a la v50 o lograda al bajar el objetivo) dice "Meta lograda": la historia que no existe no se inventa.
- **"Ponle fecha" abre el editar de la meta**: no hay un formulario solo para la fecha.
- **"de $31.300.000" en la tarjeta morada es del teléfono**; el escritorio no cambia.
- **Los títulos de grupo van siempre**, también con un solo grupo, como el lienzo.
- **El aviso de Reservas usa el ícono de Reservas de la app**, el mismo de su riel.
- **El banner de propósito de Metas no sale junto al vacío** en el teléfono: el vacío del lienzo ya dice para qué sirve una meta (como Calendario, CYA.1).
- **Los nombres no se cortan con puntos**: bajan de renglón; en una tarjeta de menos de 290 px la teja baja a 44, como el lienzo.

**AHO.1c (la libreta y la meta lograda):**

- **La libreta es el papel de la ficha** (`.ficha-papel`, como el vale de un préstamo, ADR 210 D10) con lomo morado en vez del borde rasgado; su CSS va en la capa `captura`, con el resto del papel.
- **Cada renglón que se toca abre el editar de la meta**: el formulario aún no se abre en una pregunta (llega con AHO.1d).
- **Lo que falta se ofrece en "Agrega si quieres"** (Para cuándo, Dónde lo guardas, Qué es), como el vale; la lograda no lo ofrece.
- **Si la fecha ya pasó**, "Para el" va en rojo con "La fecha ya pasó" y en vez del plan dice "Te faltan".
- **"Antes" sale de la resta**: lo reunido menos los aportes anotados; si no queda nada, no hay renglón "Antes". Sin aportes ni dinero: "Todavía no le has aportado."
- **El mes del aporte lleva el año corto** ("DIC 25") solo si no es el de este año.
- **La cifra de lo reunido se achica con el papel** (hasta 12,5 % de su ancho) y no se parte: diez dígitos caben a 320 px con la letra al 130 %.
- **La papelera va junto a la ✕** y pide confirmar, como en el vale; "Editar la meta" y "Eliminar esta meta" salen de la hoja.

**AHO.1d (nueva meta en papel y teclado):**

- **Es el motor de papel y teclado** (`ui/preguntas.js`, DEU.2): el nombre se escribe en el papel; "¿Qué es?", "¿Cuánto necesitas reunir?" y "¿Para cuándo la quieres?" van abajo, una a la vez. Elegir lleva a lo que falta; con todo respondido, el papel es el resumen y abajo queda "Guardar meta".
- **Si el papel no cabe sobre el control, se recoge en su tira** (GAS.20a, ADR 209 D3): pasa con el calendario y, en una pantalla baja (390 × 844), también con las tejas. El calendario es el de Finko, con días de 44 px (R4), no los de 40 del lienzo.
- **"Prefiero no elegir" es una respuesta**: la meta queda sin categoría y no se vuelve a preguntar.
- **"Otra: eliges su ícono" lleva a "¿Qué ícono le pones?"**, con la rejilla de íconos de siempre; elegir uno sigue.
- **"Sin fecha" también es una respuesta**: sin plan, y en el papel "Para cuándo · Sin fecha". Una fecha que ya pasó se dice en rojo y no tiene plan.
- **La teja del papel va vacía** (solo la forma); lo reunido lo dice el héroe del final. La tira copia la teja y un recorte copiado no se ve.
- **Lo opcional sigue el orden del lienzo**: Dónde lo guardas, Sé más específico (con sus opciones en una frase, "Vuelos, hospedaje, plan o pasaporte") y Nota. El motor gana `data-papel-mas` y `data-papel-mas-sub` para lo que dice cada uno y su línea de debajo.
- **Editar usa el mismo papel**: abre completo con "Guardar cambios", y cada renglón de la libreta (AHO.1c) abre su pregunta (`data-paso`). El héroe dice "lleva $X" en vez de "empieza en $0".
- **El escritorio no cambia**: el formulario de siempre, con la fecha del sistema y los chips.
- **El error de lo que se escribe en el papel va en su rojo** (`--fk-papel-rojo`): el papel es claro también en el tema oscuro, y el rojo del tema no daba el contraste AA sobre él.

**AHO.1e (aportar a una meta en papel):**

- **Es el motor de papel y teclado, como abonar a una deuda** (GAS.20c, ADR 209 D9): "¿Cuánto aportas?" abajo con el teclado de Finko; la cuenta viene elegida, así que con la cifra el papel queda completo y abajo "Aportar $X".
- **Viene con tu cuota**: "Tu cuota" es el aporte del plan, sin pasar de lo que falta; "Lo que falta" la completa. Sin plazo no hay cuota: solo "Lo que falta" y el campo vacío.
- **El antes y el después salen con la cifra**: "Después llevas $2.255.000 de $2.500.000 · 90%", la barra con lo que ya tenías (lleno) y lo que sumas (rayado) y "Antes 80% / Después 90%". "Después te faltan $X" se dice con el papel completo; si el aporte la completa, "Con este aporte logras tu meta" (y lo que sobra).
- **"Sale de" va al final y se toca para cambiar la cuenta** (con las cuentas abiertas). Dice lo que le queda y, si es donde la guardas, "es donde la guardas, bolsillo X"; si no alcanza, lo que tiene y lo que falta, en ámbar.
- **La teja va vacía, como en la nueva meta** (AHO.1d): si el papel no cabe sobre el teclado se recoge en su tira, y la tira copia la teja; un recorte copiado no se ve. Lo que llevas lo dicen "Llevas" y la barra.
- **La hoja dice la operación ("Aportar a una meta") y el papel, la meta**: su silueta vacía en la teja (la tira la copia) y "Llevas $X de $Y". Con el ojo cerrado, lo reunido no se dice (R20).
- **El escritorio no cambia**: el formulario de siempre con "Registrar aporte".

**AHO.1f (aportar al fondo en papel):**

- **Es el motor de papel y teclado, como el aporte a una meta** (AHO.1e): "¿Cuánto apartas?" abajo con el teclado de Finko; la fecha viene en hoy, así que con la cifra el papel queda completo y abajo "Aportar $X". La libreta es verde, el color del fondo.
- **Viene con lo que te falta del compromiso** del período ("Tu compromiso"); sin compromiso, con el aporte sugerido de siempre (AH.5a). "Lo que falta" es lo que le falta al fondo para su meta.
- **Los días que ganas salen con la cifra**: "Después cubres tus gastos fijos hasta el Sábado 16 de enero", "Antes, hasta el 11 de enero: 5 días más" y la barra partida en los meses de la meta, con lo que tenías lleno y lo que sumas rayado. La fecha usa la cuenta de siempre del fondo (`fechaCobertura`: 30,44 días por mes), así que puede correr un día frente al lienzo. Sin gastos fijos no hay días que contar: dice cuánto tendrás.
- **El compromiso del período con este aporte**: "Con esto lo cumples" en verde, "Te faltan $X" o "Ya lo habías cumplido", con "$300.000 de $150.000" debajo. Sin compromiso no va el renglón.
- **"No sale de tus cuentas"** (ADR 009): el dinero sigue donde está; si el fondo dice dónde lo guardas, lo nombra.
- **La fecha dice "Hoy, jueves 3 de diciembre"** y se toca para cambiarla ("¿Cuándo lo apartaste?").
- **El escritorio no cambia**: "Registrar aporte" con el formulario de siempre.

**AHO.1g (Fondo, Reservas e Inversión; nada cortado):**

- **Fondo**: "Tienes" y "Te faltan" en dos tarjetas (cumplida, "Cumpliste tu meta de"; en cero sigue la frase de la meta, DIS.16). La fecha de la frase va sin año cuando está cerca ("12 de enero"). Se va el rótulo "Tu colchón para emergencias": la línea de para qué ya lo dice. Los aportes van en una tarjeta, sin teja y con el día ("Domingo 15 de nov"); tres a la vista y el resto tras "Ver los N aportes" (un `<details>`, sin JavaScript).
- **La fila de un aporte en el teléfono conserva "Eliminar este aporte"** (oculto en la fila, como antes): la hoja de la fila lo copia (ADR 098 D4).
- **Reservas**: la pastilla dice "1 vence en 30 días · faltan $X" y el grupo "Faltan $X"; la pista va al pie, corta ("La rayita marca dónde deberías ir hoy."), y al final "Nueva reserva", como "Nueva meta" (AHO.1b).
- **Inversión**: "Pusiste a crecer" con la etiqueta verde "+$X al vencer"; la etapa es "Tu etapa" con su nombre en una etiqueta, "Lo que pusiste y lo que pone el tiempo", la barra (lo tuyo lleno, lo del tiempo rayado) y "Tú $X / El tiempo $Y". Sin nada que proyectar, solo lo tuyo. La lección de cada momento (la frase, la nota de la inflación y lo que sigue) queda en escritorio.
- **Inversión, el aviso del fondo dice cuánto lleva**: "Tu fondo de emergencia va en 1 mes y 1 semana de 3. Conviene completarlo antes de invertir más.", con las palabras de Metas (`mesesEnPalabras`). Sin gastos fijos, el aviso de siempre.
- **Inversión, las filas**: la cifra a la derecha del nombre y debajo la tasa y cuándo vence ("10,2% EA · vence el 3 de jun de 2027") o, sin plazo, dónde está ("Sin plazo · en Bancolombia"). La nota de que son cálculos y no una promesa sigue al pie: el lienzo no la muestra, pero es la honestidad de la proyección.
- **D11, nada cortado, se midió**: en cada lente, la nueva meta y los aportes, a 320 px con la letra al 130 % y al 115 %, a 393 y a 430 px, con una cifra de diez dígitos ($1.250.000.000), buscando con `Range` las palabras y cifras partidas o fuera de su caja. Lo que salió y cómo se resolvió: el total grande de Reservas e Inversión se encoge con su caja (`min(2.5rem, 13cqi)`); en la fila de una reserva las cifras no se parten y, con la letra grande, la teja y el aire ceden (consulta de contenedor); "Cambiar" del compromiso e "Ir al fondo" bajan a su renglón cuando la frase no cabe; el nombre de una meta en Todo se encoge con su frasco antes de partirse ("Carta-gena"); y el nombre largo de una inversión se parte en su columna con la cifra a la derecha.

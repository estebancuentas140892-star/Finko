# ADR 207 - Los formularios de deuda

**Estado:** Aceptada y aplicada (2026-11-30, DEU.1). Sus D3 a D9 y D11 los cambia el [ADR 208](208-papel-y-teclado.md) (DEU.2, la Propuesta 2 del mismo lienzo).
**Fecha:** 2026-11-30
**Autores:** el pedido de Esteban ("Vamos a aplicar los cambios propuestos en este enlace"), con el lienzo de Claude Design "Finko · Formularios de deuda" (`https://claude.ai/artifact/Mvv32FWcgJQdVPN1FJh2ps`, fuera del repo); Claude Opus 5.5 (implementación)
**Relación:** **Cambia** el [ADR 191](191-las-deudas-del-lienzo.md): D1 (el primer paso de la entidad deja de ser *Crédito* con el tipo arriba y pasa a ser *Entidad* con el tipo debajo; el de la persona se llama *Persona*; la cuota y el día de la persona usan los 31 días), D2 (desde la pestaña Deudas del teléfono Registrar tampoco pregunta "¿Con quién es?"), D3 (el orden de lo opcional en la factura) y D4 (las formas de pagar en una línea, sin débito automático). Cambia el ícono de "Para pagar" del [ADR 185](185-gastos-movil-cada-lugar-con-una-funcion.md) D7 (billete por llave). Aplica el [ADR 148](148-el-boton-central-registra-segun-la-seccion.md) D4 (el botón central dice lo que abre) a la puerta de Deudas. No cambian `validarCompromiso`, `normalizarCompromiso`, `datosDeFormaPago`, los nombres de los campos ni el modelo: sin migración.

---

## Contexto

El lienzo parte de capturas de `main` del 28 de noviembre a 393 x 873 (el Redmi Note 11) y señala once problemas: Registrar y el "Agregar" del encabezado no saben en qué puerta de Deudas estás y abren "¿Con quién es?", que repite lo ya elegido; el paso Crédito pide dos decisiones con la entidad abajo, su última fila queda bajo el botón y "Otra" abre su campo fuera de la vista, sin lugar para cooperativas ni almacenes; los dos formularios se titulan "Nueva deuda"; la cuota de la entidad no tiene pregunta; la persona elige el día de otra forma (5, 10, 15, 20, 30 u Otro) y "Cómo pagas" son cajas dentro de cajas; en la factura, "Te prestó el" se parte y su fecha se corta, y el débito automático, que es de los bancos, aparece para una persona. Propone el arreglo en catorce pantallas (oscuro, claro y 360 x 740), una tabla de campos por formulario y una página de entradas.

## Decisión

### D1. Desde la pestaña, directo al formulario (DEU.1a)

En la pestaña Deudas del teléfono, con deudas, Registrar y el "Agregar" del encabezado abren el formulario del tipo de la puerta que se ve ("Con entidades" o "Con personas"), en su primer paso. Su nombre accesible lo dice ("Agregar deuda con una entidad"), el botón central lo hereda y se pone al día al cambiar de puerta. Sin deudas no hay puerta: Registrar pregunta "¿Con quién es?". En escritorio y en Por pagar con el chip Deudas tampoco hay pista y se sigue preguntando. Los caminos de la primera vez y "Agregar deuda con..." ya entraban directo.

### D2. La hoja dice el tipo

Al crear, la hoja se titula "Deuda con una entidad" o "Deuda con una persona", con la teja de su tipo (la de deudas o la de personas). Mientras pregunta "¿Con quién es?" se llama "Nueva deuda" y toma el título del tipo al elegirlo. Editar sigue siendo "Editar deuda" (con la teja del tipo) y la tarjeta que llega de Mis cuentas, "Nueva tarjeta de crédito".

### D3. Entidad: los logos, "Otra" escrita y el tipo debajo

El paso se llama *Entidad* y su pregunta va grande: "¿Con qué entidad es?". Primero los once logos en cuatro columnas, con "Bogotá" y "Popular" bajo el suyo (como ya pasaba con Occidente y Colpatria); debajo, "Otra: cooperativa, almacén o app" como campo siempre a la vista: escribir la elige (la teja pasa del "+" a las iniciales y aparece el visto) y borrarla la suelta. Después, "¿Qué crédito es?" con las mismas seis píldoras y, en un renglón, "¿Es una tarjeta de crédito? Agrégala en Mis cuentas". A 393 x 873 todo cabe sobre "Continuar".

### D4. Cuánto nombra la entidad

"¿Cuánto debes hoy?" sigue igual; su ayuda nombra la entidad elegida: "Lo que te falta pagarle a Davivienda, no lo que te prestaron."

### D5. Cuota: su pregunta, los 31 días y una línea que confirma

"¿Cuánto pagas cada mes?" con "Está en tu extracto o en la app de Davivienda."; "Cuota" sobre el campo; "¿Qué día pagas?" con los 31 días y "Último día del mes"; debajo, "Pagas **$400.000** el **28** de cada mes." (o "el **último día** de cada mes").

### D6. La factura de la entidad

En "Agrega si quieres": *Tasa de interés* primero, con "Hace más preciso tu plan" debajo; *Cuotas que faltan*; el cupo y la frecuencia cuando aplican; *Débito automático*; *Recibí este dinero* con "Si llegó a una de tus cuentas"; *Nota*. Cada ayuda en un renglón bajo su rótulo. La fila de la cuota dice "$400.000 el 28 de cada mes", sin el punto medio.

### D7. Persona: quién es para ti

El paso se llama *Persona*, con "¿A quién le debes?" grande; el campo conserva las iniciales. "Es tu" pasa a "¿Quién es para ti?" con las mismas siete píldoras.

### D8. Cuánto lo nombra

"¿Cuánto le debes a Juan Diego?" con "Lo que te falta pagarle, no lo que te prestó."

### D9. Cómo le vas a pagar

"¿Cómo le vas a pagar?" y las tres formas en una línea: *Cada mes*, *En una fecha*, *Cuando pueda*; debajo, solo lo de la elegida, sin tarjetas alrededor. *Cada mes*: la cuota y "¿Qué día le pagas?" con los mismos 31 días de la entidad, y "Le pagas **$100.000** el **10** de cada mes.". *En una fecha*: "¿Qué día le pagas todo?" con el calendario de Finko en la pantalla y "Le pagas todo el **martes 15 de diciembre**.". *Cuando pueda*: "Sin cuota ni fecha: abonas cuando puedas.". El paso hecho dice "Cada mes", "En una fecha" o "Cuando pueda".

### D10. La factura de la persona

"Le pagas" y "Te prestó el" van con las filas: el rótulo arriba y la fecha entera abajo ("Hoy, 30 de noviembre"). En "Agrega si quieres": *Te cobra interés*, *Para pagar* (con "Llave o número de cuenta" y la llave como ícono), *Recibí este dinero* y *Nota*. Sale *Débito automático*: es de los bancos. Una deuda guardada que ya lo tiene lo conserva, para poder apagarlo. La ayuda "Los prestamistas particulares suelen cobrar entre 5 % y 20 % al mes" solo sale con *Prestamista*.

### D11. Lo mismo en los dos

Cuatro pasos (quién, cuánto, cómo pagas y revisar), una pregunta grande en cada uno, el mismo selector de día y la misma factura.

## Alternativas descartadas

- **Dejar "¿Con quién es?" también desde la pestaña.** Repite una elección que la puerta ya hizo; es el problema 2 del lienzo.
- **Conservar los días rápidos de la persona.** Dos selectores de día para lo mismo; el lienzo los unifica.
- **Quitar el débito automático también de las deudas guardadas que lo tienen.** Dejaría a alguien sin forma de apagarlo.

## Ajustes al aplicar

- **Lo que el lienzo dejaba "Para confirmar"** se aplica como lo propone (precedente: los tableros se aplican tal cual): sale el débito automático de la persona, "Bogotá" y "Popular" van bajo su logo, y las tejas con iniciales del lienzo son de muestra: en la app van los logos de siempre.
- **360 x 740.** Las cuatro columnas caben con los nombres a 11 px y tejas de 42; las tres formas de pagar van en un renglón a 13 px. Logos, "Otra" y los seis tipos caben sobre "Continuar"; la pista de la tarjeta queda 47 px más abajo y se ve al desplazar. A 320 px van tres columnas, el título de la hoja ocupa dos renglones y el paso se desplaza; nada se parte ni se sale de su caja.
- **Las iniciales de "Otra"** salen de las dos primeras palabras, como en el resto de la app: "Cooperativa Confiar" da "CC" (el lienzo dibuja "CF").
- **El calendario** es el de Finko de siempre (flechas a los lados del mes); la fecha de "Te prestó el" sigue con su fila de fecha del teléfono.
- **Escritorio** usa el mismo formulario sin el armazón de preguntas: también ve el selector de tres formas, los 31 días y el calendario en lugar del selector de fecha del sistema. No hay pestañas ni puertas en escritorio, así que D1 no aplica ahí.
- **`scripts/capturas.mjs`**: los pasos se llaman `deuda-entidad-1-entidad` y `deuda-persona-1-persona`, y la forma de pagar se elige en el selector nuevo.

## Consecuencias

- `views/lista.js` exporta `tipoDeLaPuertaVisible()`; `ui/shell.js`, `sincronizarBotonCentral()`.
- `ui/preguntas.js` gana `data-resumen-hint` (la ayuda bajo el rótulo de un opcional en línea) y `data-resumen-fila` (un opcional con valor va con las filas).
- `views/formularios.js` gana `fechaLargaDeuda()` y `htmlConfirmaPagoDeuda()`, puras.
- Pruebas: unitarias de los pasos, la línea y la fecha; E2E en `formularios-deuda.test.js` y las de `movil-mv2.test.js` con los textos nuevos.

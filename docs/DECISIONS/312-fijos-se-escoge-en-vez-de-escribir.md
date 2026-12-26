# ADR 312 - Fijos con el estilo nuevo: se escoge en vez de escribir

**Estado:** Aceptada y aplicada (2026-12-26, SW v1091).
**Fecha:** 2026-12-25
**Autores:** el usuario (aprobó el dibujo el 2026-12-25 con tres mejoras, y los grupos con los más usados primero), Claude Design (lo dibujó) y Claude Opus 5.6 (lo programó).
**Relación:** solo en el teléfono, **cambia** la forma del [277](277-fijos-se-pagan-contandolo.md) y del [278](278-una-factura-con-varios-servicios.md), **completa** el paso "¿Qué quieres crear?" del [293](293-el-mas-pregunta-lo-de-la-seccion.md) y el nombre corto del [291](291-el-servicio-por-su-nombre-corto.md). **Usa** la tarjeta y los botones del [309](309-inicio-por-grupos.md), las piezas del [310](310-dia-a-dia-con-el-estilo-nuevo.md) y los logos del [311](311-los-logos-parejos-y-con-brillo.md). Las cuentas de cuánto falta y qué está vencido no cambian. El computador solo toma el orden nuevo de los logos.

---

## Contexto

Fijos ya respondía "¿qué me falta pagar?", pero con renglones sueltos, el mismo dibujo en todos y el valor pequeño. Lo vencido no se distinguía. Y para crear un pago había que escribir "Spotify", aunque Finko ya conoce Spotify, su logo y su categoría.

## Decisión

### D1. Lo que toca va en una tarjeta, como en Inicio

- Lo vencido y el pago de esta semana llevan la tarjeta de Inicio: una franja arriba que dice cuándo (roja si ya venció, ámbar si viene), el día, el nombre con su logo y el valor en grande.
- Hasta tres vencidos salen en tarjeta. Con más, el más viejo, y los demás en una lista.
- Un solo botón lleno por pantalla: el del primero. Los otros van en tono suave.
- Lo demás son casillas juntas: día, nombre, hasta dos datos, el valor y una casilla para marcarlo.

### D2. El botón dice lo que pasó

"Ya lo pagué"; "Anotar cuánto llegó", si el valor cambia cada mes; "Ya lo descontaron", si lo cobra el banco. Uno que descuenta el banco no se marca antes de su fecha.

### D3. Al crear, se escoge

- Después de "¿Qué es?" viene una cuadrícula: "¿Qué servicio es?", "¿Cuál suscripción es?" o "¿Qué pagas?". Un toque deja puestos el nombre, el logo y la categoría.
- "No está aquí" va siempre de último y deja escribir.
- Quien ya había escrito el nombre no lo escoge otra vez: pasa directo al formulario.
- "¿Qué empresa es?" muestra solo las que cobran ese servicio (`servicios`, en cada marca). En Luz o Agua el logo de la empresa no se pone solo: lo escoge la persona.
- Una compra a cuotas pregunta cómo se paga. Con tarjeta de crédito es un gasto con esa tarjeta o, si no hay ninguna en Finko, una deuda de tipo tarjeta. Así no queda dos veces.

### D4. Los más usados primero

- Un grupo de ocho o más muestra cinco y "5 más", que se abre ahí mismo y se recoge con "Menos". Hasta siete, van completos.
- Con más de tres grupos, abren los dos primeros. Los demás dicen qué traen: "Claude, ChatGPT y Gemini".
- Lo que ya está escogido no se esconde: toma el quinto lugar, o deja abierto su grupo.
- El orden está en `MAS_USADOS` (`core/constants.js`). No sale de lo que usa la persona: cambiaría de sitio cada vez.
- La forma de cada casilla sale de su lugar: la figura es redonda por fuera y ningún renglón queda con una sola.

### D5. Finko entiende el nombre aunque se escriba distinto

- "DireCtV" queda "DirecTV" con su logo, al crear y al corregir.
- "Netlfix" pregunta "¿Es Netflix?". Nunca lo cambia solo: podría ser otra cosa.
- Las mayúsculas se ordenan una vez. Si la persona lo vuelve a escribir a su manera, así se queda.

### D6. La factura espera con su pago

Una factura deja su valor sin pagarlo ([298](298-el-mas-solo-registra.md)), y ahora también su foto: el fijo guarda `factura` (vencimiento, foto y, si trajo varios servicios, el reparto) y al pagar pasa al gasto. Es un campo opcional, sin migración.

### D7. Finko no promete avisar

Cerrada no puede. Sale "Finko te lo recuerda antes" y "te avisa": queda "Lo verás en Inicio unos días antes" y, en pausa, "No sale en Inicio".

## Lo que se apartó del lienzo

| En el lienzo | En la app | Por qué |
|---|---|---|
| Hoja de calendario roja solo en los vencidos | también la franja, y en "Esta semana" | los botones y la franja se aprobaron después |
| Botones en verde | en el color de Fijos | [309](309-inicio-por-grupos.md) D8 |
| Nombre de la empresa en un renglón | puede tomar dos si es largo | con la letra al 130 % en 320 px no cabe |
| Al abrir un pago, la hoja cubre la barra de abajo | la barra se queda, por ahora | la puso ahí el [293](293-el-mas-pregunta-lo-de-la-seccion.md) para pagar desde el +, que ya no paga. Se corrige con los bancos (ADR 315) |
| "¿A cuáles corresponde?" sin casilla | con casilla | la persona ve qué queda marcado |
| "Cambiar" dentro del título de la factura | un enlace debajo de la lista | con tres servicios el título se partía |

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Todos los logos a la vista | el usuario la vio llena: ocho grupos y 30 logos |
| Una hoja aparte para "Ver todos" | son dos toques más y se pierde de vista lo que ya se estaba mirando |
| Corregir "Netlfix" solo | un nombre propio parecido quedaría cambiado sin que la persona lo note |
| Poner solo el logo de EPM en la luz | en muchas ciudades la cobra otra empresa |

## Cómo se verifica

- `tests/unit/cuadricula.test.js`: los renglones, "5 más", "Menos", lo recogido y lo escogido.
- `tests/unit/nombre-escrito.test.js`: el servicio, el parecido y las mayúsculas.
- `tests/e2e/fijos-telefono.test.js`, `mano.test.js`, `factura-servicios.test.js` y `gastos-recurrentes.test.js`: pagar, crear, corregir, repartir y pasar de un lado al otro, en 320, 390 y 430 px.

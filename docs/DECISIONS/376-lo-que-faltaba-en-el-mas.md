# ADR 376: Lo que faltaba en el +

- **Fecha:** 2026-12-28
- **Estado:** Vigente. Cierra la tabla del [ADR 289](289-la-seccion-no-repite-el-mas.md) D3, menos "Solo una parte" de Límites y "Agregar cuenta".
- **Alcance:** el + en el teléfono y la pregunta del ingreso en Inicio. El computador no cambia.

## Contexto

El + no pedía el cupo de una tarjeta, los datos para pagar una deuda, un ingreso que no ha llegado ni los meses del fondo. Por eso Deudas, Mis cuentas y Fondo conservaban su propio botón para agregar. El dibujo ya estaba aprobado.

## Decisión

- **D1. Con quién es la deuda:** almacén y tienda van aparte. En el almacén se paga por cuotas y se dice cuándo termina; lo que fía la tienda no pide cuotas ni interés.
- **D2. El interés se escribe al mes o al año,** como lo diga el extracto, y Finko dice a cuánto equivale. Empieza en "Al mes". "No me cobran interés" es una respuesta.
- **D3. "Se paga sola" y "Datos para pagar"** van en los tres niveles, dentro de "Agregar más datos". Para pagarse sola necesita la cuota y el día. Los datos se copian desde la deuda, y un número de tarjeta no se guarda.
- **D4. Cuenta pregunta qué se agrega:** una cuenta o una tarjeta de crédito, que exige su cupo. La tarjeta en $0 queda en Mis cuentas; con deuda, también en Deudas ([340](340-la-tarjeta-empieza-en-cero.md) D2).
- **D5. "¿Ya te llegó?" en un ingreso.** Con "Todavía no" pide el día y no suma a ninguna cuenta. Ese día Inicio pregunta: "Sí" lo anota y sube la cuenta; "Todavía no" vuelve a preguntar mañana.
- **D6. La pregunta va después de lo vencido y de lo que se paga hoy, y antes de lo que vence otro día:** de su respuesta depende si alcanza.
- **D7. Uno de una sola vez no cuenta en "Te faltan"** hasta que la persona diga que llegó. El que se repite cuenta como siempre.
- **D8. El fondo pregunta para cuántos meses,** con el valor de cada opción según sus pagos.
- **D9. Salen los botones** "Agregar una deuda" e "Ingreso fijo". "Empezar mi fondo" abre el mismo +.

## Lo que se apartó del lienzo

- "No sé cuánto debo" no va: una deuda en $0 cuenta como terminada.
- Adjuntar el extracto espera a MEJ.7.
- El corte y la cuota de manejo se completan en la tarjeta ([372](372-tarjetas-con-el-aspecto-de-su-banco.md) D4).
- Cooperativa se conserva: es posterior al dibujo ([334](334-la-tarjeta-no-se-agrega-en-deudas.md) D3).

## Alternativas rechazadas

- **Sumar el ingreso esperado de una vez a lo que puede gastar:** gastaría un dinero que no tiene.
- **Quitar "Agregar cuenta":** el [ADR 372](372-tarjetas-con-el-aspecto-de-su-banco.md) D8 la dejó bajo las tarjetas, y con el + tomaría tres toques.

## Consecuencias

- Un ingreso guarda `porConfirmar` y `fechaInicio`, y la frecuencia "Única vez" cuando no se repite. Son opcionales: no cambia la versión de los datos.
- Sale el código que solo servía a los botones retirados en el teléfono.

# ADR 284 - En el teléfono, lo que hay que resolver está en Inicio

**Estado:** Aceptada y aplicada (2026-12-22, SW v1054).
**Fecha:** 2026-12-22
**Autores:** pedido directo (las secciones están llenas de avisos y la gente no debe ir una por una buscando qué tiene pendiente), con el lienzo de Claude Design ("Por resolver"). Claude Opus 5.6 (implementación).
**Relación:** en el teléfono **sustituye** la lista de pagos y su cierre del [270](270-inicio-por-niveles-en-el-telefono.md) (D3 y D5), "También necesita tu atención" y la hoja "Avisos de hoy" del [099](099-inicio-movil-hoy-en-una-lista.md), [150](150-estados-de-pago-y-logos-en-inicio.md) y [184](184-inicio-dos-fichas-en-la-banda-y-atencion-hoy-en-filas.md), y "Por completar" del [149](149-inicio-centro-de-atencion-rapida.md) (D3); el ícono de aviso de las pestañas del [276](276-dia-a-dia-por-piezas.md) (D6); la tarjeta "¿Lo pasamos a Fijos?" del [279](279-fijo-o-del-dia-a-dia.md); la alerta de Límites del [188](188-gastos-especificacion-integral.md) (D5); y el aviso del interés que falta del [283](283-deudas-dice-por-cual-empezar.md). **Retira** a Tino en la hamaca del [155](155-inicio-tino-descansa-en-la-hamaca.md). **Conserva** el motor de avisos ([066](066-motor-unico-de-avisos.md)), "Novedades" ([149](149-inicio-centro-de-atencion-rapida.md) D2), el [230](230-niveles-de-experiencia.md) y el computador como estaba.

---

## Contexto

El mismo pendiente salía en varias partes: un fijo vencido estaba en Inicio, en la pestaña, en Fijos y en el Calendario. Otros, como el interés que falta, solo se veían entrando a su sección. Para saber qué hacer había que recorrerlas todas.

## Decisión

### D1. Una lista, en Inicio

"Por resolver" junta lo que espera una decisión: pagos, dinero que no alcanza, límites pasados, interés sobre el máximo legal, avisos de hoy, datos que faltan y gastos que se repiten. Cada uno dice qué pasa en una frase y trae su botón.

### D2. Lo urgente primero, y solo tres

Orden fijo: vencido, hoy, próximos siete días, débito sin saldo, lo que falta para pagar, límites, interés muy alto, los demás avisos, datos que faltan, lo que se repite. Inicio muestra tres y "Ver todos (N)" trae el resto. Solo el primero lleva el botón fuerte.

- Lo que el banco descuenta solo no aparece antes de su fecha.
- De los datos que faltan sale uno por clase, con cuántos más hay.
- "Marcar varios pagos juntos" va al pie de "Ver todos".

### D3. Rojo solo para lo vencido

Un límite pasado, el dinero que falta y un interés muy alto van en ámbar. Lo demás, sin color.

### D4. Se puede decir "ahora no"

Un dato que falta o un límite pasado se dejan para otro mes (`config.dejadoEsteMes`, clave y mes). Vuelven el mes siguiente si nada cambió. Lo vencido no se puede ocultar. Sin pendientes, Inicio dice "Estás al día".

### D5. Lo que queda del mes, en una fila

Los pagos que faltan van en la fila "Calendario", con cuántos son y cuánto suman, y lo que queda libre. Avanzado conserva su saldo proyectado. Lo que falta deja de repetirse bajo la cifra de arriba.

### D6. Las secciones dicen el estado, no avisan

Salen las señales de las pestañas de Gastos, la franja de Límites, la tarjeta del gasto repetido, la pregunta de necesidad o deseo y el aviso del interés que falta. La fila sigue diciendo "Venció el viernes 18", "Te pasaste $45.000" o "Falta su interés".

Un aviso solo sale de su sección cuando ya está en Inicio. Se quedan donde estaban: el plan del mes superado y "ponle un límite" (Límites), la reserva atrasada, "completa primero tu fondo", la inversión que vence, cuál cuenta está exenta del 4x1000, y los de Análisis y Ajustes.

## Alternativas descartadas

- **Un número en las pestañas o en la barra.** Dice que hay algo, no qué, y devuelve a la persona a buscar.
- **Quitar todos los avisos ya.** Los que no tienen lugar en Inicio se perderían.
- **Mostrar la lista completa en Inicio.** Con quince pendientes, el dinero queda dos pantallas abajo.
- **"Usaste parte de tu fondo", como en el lienzo.** Finko no sabe si un gasto salió del fondo: sería una suposición.

## Consecuencias

- Con tres pendientes o menos no se ofrece pagar varios juntos desde Inicio; sigue en Registrar.
- El límite por partes se sube en su formulario; el simple, en una hoja con el valor que alcanza ya escrito.
- `modules/ui/por-resolver.js` es puro salvo la hoja; `atencion-hoy.js` le pasa los datos.

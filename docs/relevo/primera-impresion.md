# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-29.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | en la app (ADR 388) | Astrid, 2026-12-29, escogió la casilla de aceptar [al borde, como la caneca](como-te-llamas/aceptar.webp). "Soy Tino" solo se dice si él se ve; si no, "Finko te ayuda con tu dinero". Su idea de [arriba en plata](como-te-llamas/claro.webp) mejoró, pero no le convenció. De [cuatro propuestas](como-te-llamas/propuestas.webp) le encantó la 1: paisaje, una sola tarjeta y un botón "Leer". Pidió las formas de Finko en los cuadros y, mientras se escribe, el paisaje sin Tino, con el saludo y las casillas de antes ([claro](como-te-llamas/final-claro.webp), [oscuro](como-te-llamas/final-oscuro.webp), [`final.cjs`](como-te-llamas/final.cjs)). En claro, casillas sueltas (sin la tarjeta) con la misma pieza de aceptar y "Leer" del oscuro. Las puntas: el paisaje termina en curva con su línea dorada sobre el teclado ([imagen](../aprobado/como-te-llamas-paisaje.jpg)). Programado en el PR 287 con su fondo de día (`assets/paisaje/dia.webp`). Falta el de noche, que dibuja Astrid (prompt 42). También pidió que abra de día o de noche según la hora, solo al inicio; cuando la persona escoge un tema, queda el suyo. Hoy, sin `fk_theme`, siempre abre oscuro (`temaElegido()` en `shell.js`). Queda: 6 a. m. a 6 p. m. claro, salvo que el celular esté en oscuro; se decide al abrir la primera vez y se guarda al terminar; a quien ya usa Finko no le cambia |
| ¿Dónde tienes tu dinero? | en la app, con el Tino que anota | su dibujo: [boceto](tino/boceto-donde.webp), [ventana vacía](tino/ventana-donde.webp) y prompt 35 de [`prompts-de-tino.md`](prompts-de-tino.md). Falta su visto al boceto. ADR 389 |
| Dime cuánto hay | en la app (ADR 390), con las cejas nuevas (SW v1183) | nada |
| ¿Dónde más tienes? | en la app, con Tino | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | en la app (ADR 390, SW v1183) | que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va directo a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.

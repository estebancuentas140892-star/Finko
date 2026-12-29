# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-29.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | en la app (ADR 388) | la idea de Astrid, 2026-12-29: arriba, en claro, el tono de la casilla del nombre; al escribir, el fondo de abajo en todo, la casilla sin hundirse y el conjunto junto al teclado ([claro](como-te-llamas/claro.webp), [oscuro](como-te-llamas/oscuro.webp); los estilos, en [`muestra.cjs`](como-te-llamas/muestra.cjs)). "Soy Tino" solo se dice si él se ve: sin él, "¡Hola, Laura!" y "Finko te ayuda con tu dinero" (Astrid, 2026-12-29). Falta su visto. Y la casilla de aceptar no le gusta: escoge entre [tres](como-te-llamas/aceptar.webp), se recomienda la redonda ([`aceptar.cjs`](como-te-llamas/aceptar.cjs)) |
| ¿Dónde tienes tu dinero? | en la app, con el Tino que anota | su dibujo: [boceto](tino/boceto-donde.webp), [ventana vacía](tino/ventana-donde.webp) y prompt 35 de [`prompts-de-tino.md`](prompts-de-tino.md). Falta su visto al boceto. ADR 389 |
| Dime cuánto hay | en la app (ADR 390), con las cejas nuevas (SW v1183) | nada |
| ¿Dónde más tienes? | en la app, con Tino | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | en la app (ADR 390, SW v1183) | que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va directo a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.

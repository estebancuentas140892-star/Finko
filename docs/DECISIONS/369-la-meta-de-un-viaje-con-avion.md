# ADR 369: La meta de un viaje, con un avión que avanza

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Ajusta D3 del [ADR 212](212-ahorro-del-lienzo.md) y D3 del [ADR 216](216-formularios-de-ahorro-con-la-tarjeta-viva.md), solo para los viajes.
- **Alcance:** el teléfono, en los tres niveles y los dos temas. El computador conserva su tarjeta.

## Contexto

La meta más cercana mostraba una silueta que se llenaba y el avance no se sentía. El usuario trajo una referencia: una franja morada con una línea punteada y un avión entre dos ciudades. Aprobó la muestra el 2026-12-27, antes de que Ahorro tenga su dibujo.

## Decisión

- **D1. La ruta es el avance.** El avión empieza en 0, se mueve con cada aporte y llega al otro punto al completar la meta. Lo volado va lleno y lo que falta, punteado.
- **D2. En los extremos, "Llevas" y "Necesitas",** no ciudades: Finko no sabe de dónde sale la persona y no le pide un dato más.
- **D3. Dónde sale:** en grande si es la meta más cercana; delgada en la fila de los demás viajes; y en la ventana de aportar, donde el avión va a donde llega con lo que se escribe.
- **D4. Al llegar dice "¡Llegaste!"** y ofrece "Ya la usé" ([ADR 295](295-errores-pequenos-de-la-revision.md)). Ya usada, baja a su fila.
- **D5. El movimiento es uno y corto,** solo cuando el avance cambia. Con movimiento reducido, el avión aparece en su lugar.
- **D6. Es un viaje la meta que lleva la figura del avión** (`esViaje()`): no hay un dato nuevo que guardar.

## Alternativas rechazadas

- **Los códigos de las ciudades,** como en la referencia: piden dos datos que no ayudan a decidir.
- **Una franja aparte en la ventana de aportar:** empujaba el botón fuera de la pantalla en 393 x 787. Va en la tira que ya existía.
- **Un recorrido propio para cada tipo de meta:** se decide después de ver este en uso.

## Consecuencias

- La ruta es decorativa para el lector de pantalla: el porcentaje y las cifras van escritos.
- Una tarjeta viva puede llevar algo suyo a la tira con `data-papel-tira-extra` (`ui/preguntas.js`).
- El pedido de Ahorro para Claude Design ya dice que esta tarjeta está aprobada.

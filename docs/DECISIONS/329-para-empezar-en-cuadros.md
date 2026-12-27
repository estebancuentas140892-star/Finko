# ADR 329: Para empezar, en cuadros

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Cambia la pantalla vacía de Fijos del [ADR 277](277-fijos-se-pagan-contandolo.md) y la de Deudas del [ADR 283](283-deudas-dice-por-cual-empezar.md).
- **Alcance:** el teléfono. Fijos y Deudas cuando no hay nada anotado; por dentro no cambian.

## Contexto

Las sugerencias para empezar eran botones planos, azules en Fijos y rosados en Deudas, de anchos distintos y con un botón verde debajo. El usuario dijo que no respetaban el diseño de Finko: los bancos y las categorías ya van en cuadros de metal con las puntas según el lugar.

## Decisión

- **D1. Son los mismos cuadros de los bancos,** cada uno en su color y con la línea negra de las categorías: `htmlCuadrosParaEmpezar()` en `infra/cuadros.js`, con los estilos de `.pu-lugares`.
- **D2. "Otro pago" y "Otra deuda" son el último cuadro, en plata,** como "Otro lugar". Reemplazan al botón verde. En Fijos sale Gimnasio para que queden seis.
- **D3. Fijos pregunta "¿Qué pagas cada mes?"** y dice que se verá en Inicio al acercarse la fecha. Antes prometía un recordatorio, y los avisos solo salen al abrir la app.

## Alternativas rechazadas

- **Botones del mismo tamaño con el color de la sección.** Siguen siendo planos y no se distinguen entre sí.
- **Conservar el botón verde debajo de los cuadros.** Son dos maneras de hacer lo mismo, y el + ya está abajo.

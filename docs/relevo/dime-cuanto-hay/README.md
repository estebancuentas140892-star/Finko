# "¿Cuánto tienes?", con las teclas

> La ventana del valor mientras se escribe. Aprobada por Esteban el 2026-12-31, de día y de noche. **En el lienzo; falta en la app.** Reemplaza la de sin Tino, que escogió Astrid el 2026-12-29.
> El porqué: [ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md), D12 a D14. Imagen: [de día y de noche](../../aprobado/dime-cuanto-hay.jpg). Sin teclas: [en franjas](../franjas/README.md).
> Se borra cuando esté en la app.

## Quién toma qué

| Cuenta | Qué |
|---|---|
| Carlos Mario, PR 308 | **las teclas y la franja de abajo, en toda la app.** Reemplazan las teclas con caja |
| Astrid, PR 309 | la pregunta, Tino, el valor y cuándo sale "Continuar" |

## Cómo es cada parte

| Parte | De día | De noche |
|---|---|---|
| Números, sueltos, sin caja, 33 px | letra verde noche | blanca |
| Signos, sueltos | `#17694b` | `#8fdcb6` |
| Borrar, el más oscuro y hundido | `#cfa877` a `#d8b487`, letra `#0f3a2c` | `#0a1220` a `#0e1829`, blanca |
| %, más claro | `#e3c79f` a `#ecd4b0`, letra `#0f3a2c` | `#1f3350` a `#26405f`, blanca |
| "Listo", en la misma franja | `#83c58a` a `#a9db98`, letra `#0c3a29` | `#48a07a` a `#66bb92`, letra `#08281d` |
| Cuadro del valor, hundido, del color del fondo | `#d3b48c` a `#e2c7a2` | `#0f1b2c` a `#17273d` |
| Cuadro con aviso | `#f0c26b` a `#f6d38c`, letra `#3d2300` | `#4a3615` a `#5d4620`, letra `#ffe9bd` |

- **Arriba:** el saludo, pequeño, junto a volver, sin el sol ni la luna (Esteban, 2026-12-31: van solo en "¿Cómo te llamas?"), tampoco en el paisaje ([`paisaje/`](../tino/paisaje/); falta su visto); la pregunta, en grande, con el nombre del lugar.
- **Parado, el paisaje sigue por detrás de las teclas,** sin separación ni línea (Esteban, 2026-12-31). Una sombra suave marca dónde empiezan: de día `0 -7px 16px -2px rgb(38 62 20/.42), 0 -2px 4px rgb(38 62 20/.28)`; de noche `0 -8px 20px -2px rgb(0 4 8/.85), 0 -2px 5px rgb(0 4 8/.6)`.
- **Acostado,** siguen 9 px lisos entre las mitades: `#8cc08f` de día y `#1f6b6e` de noche, sin sombra.
- **El valor va abajo, en la misma pieza de las teclas,** y Tino apoya la libreta completa en ese borde (Esteban, 2026-12-31): esa es su gracia. Solo la mano y la libreta pasan por delante; el resto, por detrás.
- **Debajo del valor, una sola línea:** la cuenta ("120.000 ÷ 3"), el aviso o "En total tienes $2.330.000". Nunca dos.
- **Borrar y % se separan por el tono,** sin raya. "Borrar" es palabra, no ícono: quita el último número, y apretado, todo.
- **Sin caneca,** con las teclas y sin ellas. Para quitar un lugar se borra el valor y se toca Volver. No se pregunta "¿Estás seguro?", porque volver a escogerlo es un toque. Si tenía un valor guardado, se dice qué se quitó y sale "Deshacer".
- **"Listo" acepta $0** (Esteban, 2026-12-31): no tener nada es normal. No se pide escribir el 0; dice "Está bien empezar en cero". Hoy la app sí lo pide: se cambia.
- **"Continuar"** (antes, "Ver mi dinero") **y "Otro lugar"** (antes, "Agregar otro lugar") salen al tocar "Listo".
- **Si la cuenta no da** (dividir entre cero), "Listo" se apaga: queda en el tono de la franja.
- **Celular bajito** (menos de 700 px): sin Tino. El logo va dentro del cuadro, junto al valor.
- **Acostado:** el cuadro a la izquierda, con el logo y la pregunta adentro; las teclas a la derecha, en cuatro columnas. Los dos paneles, redondos. En el más pequeño, el logo va arriba y al centro.
- **Al bajar las teclas** el cuadro queda como dice la [ventana sin teclas](../franjas/README.md).

Estilos: [`con-teclas.css`](con-teclas.css) y, encima, [`valor-abajo.css`](valor-abajo.css), que manda. Cómo se armó sobre la app, en orden: [`montaje.js`](montaje.js), [`valor-abajo.js`](valor-abajo.js) y [`tino-abajo.js`](tino-abajo.js), que calcula el tamaño y el lugar de Tino. Los dibujos de día y de noche salen de `tino-escribe` y `tino-escribe-f`, ya terminados, en [`finales/`](../tino/finales/).

## Qué se miró

Solo dibujado, de día y de noche: 320x568 con letra al 130 %, 360x640, 393x873, 430x932, 780x360 y 568x320. Con una cuenta, dividir entre cero, sin valor, cero, otro banco, nombre propio, un valor muy alto y el total arriba. Todo cabe sin deslizar.

**Propuesta, falta su visto** (2026-12-31): "Borrar" a 20 px, como "Listo", y la coma a 48 px (42 acostado), sin mover ninguna fila: [`propuesta-borrar-y-coma.css`](propuesta-borrar-y-coma.css). Las teclas son de toda la app: también iría en el PR 308.

**Falta:** las pruebas, un celular de verdad, medir el contraste, y que cada número suelto muestre que se tocó y dónde está el foco, sin achicar el espacio para tocarlo (44 px o más).

**Descartado** (Esteban): teclas con caja, con curvas y puntas, "Listo" en verde oscuro o como botón aparte, los 9 px de separación con el celular parado y, desde hoy, el cuadro verde o lejos de las teclas, la caneca, "Borrar" con ícono y las rayas entre Borrar y %.

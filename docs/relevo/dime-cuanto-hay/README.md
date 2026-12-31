# "¿Cuánto tienes?", con las teclas

> La ventana del valor mientras se escribe. La escogió Esteban el 2026-12-31. **En el lienzo; falta en la app.** Reemplaza la de sin Tino, que escogió Astrid el 2026-12-29.
> El porqué: [ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md), D12 a D14. Imagen: [de día y de noche](../../aprobado/dime-cuanto-hay.jpg). Sin teclas: [en franjas](../franjas/README.md).
> Se borra cuando esté en la app.

## Quién toma qué

| Cuenta | Qué |
|---|---|
| Carlos Mario, PR 308 | **las teclas y la franja de abajo, en toda la app.** Reemplazan las teclas con caja |
| Astrid, PR 309 | la pregunta, Tino, la casilla y cuándo sale "Continuar" |

## Cómo es cada parte

| Parte | De día | De noche |
|---|---|---|
| Números, sueltos, sin caja, 33 px | letra verde noche | blanca |
| Signos, sueltos | `#17694b` | `#8fdcb6` |
| Borrar y %, franja hundida de borde a borde | `#dcc096` a `#e3caa3`, letra `#0f3a2c` | `#0c1627` a `#111e33`, blanca |
| "Listo", en la misma franja | `#83c58a` a `#a9db98`, letra `#0c3a29` | `#48a07a` a `#66bb92`, letra `#08281d` |
| Casilla del valor, un hueco verde claro | `#cfe6bd` a `#e8f5d8` | `#1a4a37` a `#245f47` |
| Caneca, en la esquina hundida de la casilla | `#aecfae` a `#c3dfbd` | `#0f3024` a `#174634` |
| Casilla con aviso | `#f0c26b` a `#f6d38c`, letra `#3d2300` | `#4a3615` a `#5d4620`, letra `#ffe9bd` |

- **Arriba:** el saludo, pequeño, junto a volver, sin el sol ni la luna (Esteban, 2026-12-31: van solo en "¿Cómo te llamas?"); la pregunta, en grande, con el nombre del lugar.
- **Parado, el paisaje sigue por detrás de las teclas,** sin separación ni línea (Esteban, 2026-12-31). Una sombra suave marca dónde empiezan: de día `0 -7px 16px -2px rgb(38 62 20/.42), 0 -2px 4px rgb(38 62 20/.28)`; de noche `0 -8px 20px -2px rgb(0 4 8/.85), 0 -2px 5px rgb(0 4 8/.6)`.
- **Acostado,** siguen 9 px lisos entre las mitades: `#8cc08f` de día y `#1f6b6e` de noche, sin sombra.
- **La caneca, con la tapa abierta y en metal, como Volver** (Esteban, 2026-12-31): [`caneca.svg`](caneca.svg), de 31 px en una esquina de 58. De día, verde (`#0f3829`, `#2a7257`); de noche, plateada (`#b9c4ce`, blanco). Con aviso, café de día y crema de noche.
- **Tino escribe detrás de la casilla.** Solo la mano y la libreta pasan por delante. Con un aviso o el total arriba, todo él va detrás y no tapa el texto.
- **"Continuar"** (antes, "Ver mi dinero") **y "Agregar otro lugar"** salen al tocar "Listo".
- **Si la cuenta no da** (dividir entre cero), "Listo" se apaga: queda en el tono de la franja.
- **Celular bajito** (menos de 700 px): sin Tino. El logo va grande y suelto.
- **Acostado:** la casilla a la izquierda, con la pregunta adentro; las teclas a la derecha, en cuatro columnas.
- **Al bajar las teclas** la casilla cambia a tostado de día y azul de noche, como dice la ventana sin teclas.

Estilos: [`con-teclas.css`](con-teclas.css). Cómo se armó sobre la app: [`montaje.js`](montaje.js). Los dibujos de día y de noche salen de `tino-escribe` y `tino-escribe-f`, con [`luz-suave.py`](../tino/luz-suave.py) y después [`mismo-color.py`](../tino/mismo-color.py).

## Qué se miró

Solo dibujado, de día y de noche: 320x568 con letra al 130 %, 360x640, 393x873, 430x932, 780x360 y 568x320. Con una cuenta, dividir entre cero, sin valor, cero, un valor muy alto y el total arriba. Todo cabe sin deslizar.

**Falta:** las pruebas, un celular de verdad, medir el contraste, y que cada número suelto muestre que se tocó y dónde está el foco, sin achicar el espacio para tocarlo (44 px o más).

**Descartado** (Esteban): teclas con caja, con curvas y puntas, "Listo" en verde oscuro, "Listo" como botón aparte, la casilla tostada con las teclas arriba, y los 9 px de separación con el celular parado.

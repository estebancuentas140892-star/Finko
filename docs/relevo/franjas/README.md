# La primera vez, sin botones ovalados

> Tres ventanas, escogidas por Esteban el 2026-12-31. **"¿Cómo te llamas?" ya está en la app** ([407](../../DECISIONS/407-decir-tu-nombre-en-la-app.md)): sus colores son `--fk-nom-*` y su hoja, `styles/nombre.css`. De ahí parten las otras dos, el valor cuando bajan las teclas y "¿Dónde más tienes?", que esperan su visto. Las programa quien lleva la ventana 1.
> El porqué: [ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md), D3, D8 a D10, D15 y D16. Imagen: [las tres, de día y de noche](../../aprobado/primera-impresion-franjas.jpg). Estilos: [`ventanas.css`](ventanas.css), con [`capas.js`](capas.js) para el paisaje y Tino por detrás.
> Se borra cuando esté en la app.

## Cómo es cada parte

| Parte | De día | De noche |
|---|---|---|
| Lo principal ("Continuar", "Intentar otra vez") | franja recta de borde a borde, `#83c58a` a `#a9db98`, letra `#0c3a29` | `#48a07a` a `#66bb92`, letra `#08281d` |
| Lo secundario, debajo | franja hundida, la misma de "Lo hago después" | igual |
| Casilla para escribir | tostado, `#cda775` a `#dabb8e`; ejemplo `#54401f`, letra `#0f3d2b` | `#0c1829` a `#16263c`; ejemplo `#8fa2b5` |
| Caneca, en la esquina derecha de la casilla | `#bb8d54` a `#cca470`; ícono `#0f3829` a `#2a7257`; por corregir, `#d59f3f` a `#e6b867` | `#060b15` a `#0c1625`; ícono `#b9c4ce` a blanco; por corregir, `#2c1e08` a `#413014` |
| Casilla por corregir | ámbar, `#f0c26b` a `#f6d38c` | `#4a3615` a `#5d4620` |

- **Dos opciones** ("Es para un niño" y "Tengo un código familiar"; "Son $50.000" y "Son $50"): sueltas, con una línea fina entre ellas.
- **Arriba:** el saludo, pequeño; la pregunta, en grande. "¿Dónde más tienes?" es el título de la lista.
- **"En total tienes"** va sin barra: el primer renglón, con una línea verde debajo.
- **Los lugares que faltan** van en la misma fila, solo con el logo. "Otro lugar" va debajo de "Continuar".
- **Acostado,** cada mitad es una pieza entera: la de Tino, curva a la derecha; el panel, curvo a la izquierda (28 px), y 9 px parejos entre las dos. Las franjas se recortan con el panel: **nada cruza la separación.** Tino llega hasta el borde de abajo.
- **El sol o la luna,** solo en "¿Cómo te llamas?". Acostado, en la mitad de Tino.
- **Tino** es el de siempre en cada ventana, con la luz suave.

## La separación, "Tu nombre" y las rayitas (Esteban, 2026-12-31)

- **Parado, sin separación en ninguna:** "¿Cómo te llamas?", "¿Dónde tienes tu dinero?", "¿Cuánto tienes?", "¿Dónde más tienes?" e Inicio. Lo de abajo empieza curvo, 28 px, encima del paisaje, que sigue 34 px por detrás. Sin línea.
- **El borde, con sombra suave:** de día `0 -7px 16px -2px rgb(38 62 20/.42), 0 -2px 4px rgb(38 62 20/.28)`; de noche `0 -8px 20px -2px rgb(0 4 8/.85), 0 -2px 5px rgb(0 4 8/.6)`. Solo hacia arriba.
- **Las capas:** paisaje, cuerpo de Tino, lo de abajo con su sombra y, por delante, la mano o el carriel (`finales/*-f-*.webp`).
- **Acostado,** 9 px lisos entre las dos mitades, sin sombra: `#8cc08f` de día y `#1f6b6e` de noche.
- **"¿Cómo te llamas?", acostado, sin "Leer"** (Esteban, 2026-12-31): los tres documentos van a la vista, en un renglón debajo de la casilla: "Términos y condiciones", "Tratamiento de mis datos" y "Política de privacidad". Cada uno abre el suyo (`abrir-legal`), sin pasar por la lista. 48 px de alto; letra de 15 px, y 14 en el pequeño. Parado sigue "Leer". Descartado: en su propia franja.
- **Acostado, con la letra muy grande,** los textos tienen tope según el ancho: ninguno se parte ni toca la esquina del sol.
- **Con contraste alto,** la sombra desaparece: el borde lo marca una línea.
- **"¿Dónde más tienes?":** Tino grande, de la barriga hacia arriba, sin rayitas. Con cinco lugares no cabe y no sale.
- **"Tu nombre":** más delgado, con la rayita de escribir (`#2f7d5b` de día, `#8bdcb0` de noche). Lo que escribe la persona va grueso.
- **Las rayitas del habla:** de día en cobre, `#cb591b`, y más gruesas. El paisaje se corre para que la palmera no quede detrás. **En Inicio falta correrlo.**
- **"Continuar"** reemplaza a "Ver mi dinero" (Esteban, 2026-12-31): dice qué sigue. "Intentar otra vez" queda igual.
- **La caneca** (Esteban, 2026-12-31): [tapa abierta](caneca.svg), hundida en la esquina de la casilla, como el botón de volver. 64 px de ancho y el ícono de 34; en la casilla del nombre, 30. En la app, `i-trash` se usa en muchas pantallas: cambiarlo las cambia todas, y "Aseo", en Servicios, usa el mismo.
- **Casilla de los términos, de noche:** `#081220` a `#101d30`, con filo.
- **Franjas de abajo:** el mismo aire arriba y abajo del texto. En iPhone, por encima de la barra del celular.

## La mano de Tino

Cambia el tamaño y el lugar del ADR 392, D12; lo demás sigue igual.

- Sale solo si toca "Continuar" sin aceptar, con "Toca aquí para aceptar los términos".
- Va **dentro de la casilla**, que mide 44 px y no se sale de ella. La casilla pasa a ámbar claro, `#f3c25f` a `#fadb95`, igual de día y de noche, y se ve hundida; al aceptar, a verde con el chulo.
- Aprieta dos veces y se queda quieta. Con menos movimiento, no se mueve.
- **Solo señala: nunca marca la casilla.** Acepta la persona.

## Qué se miró

Solo dibujado, de día y de noche: 320x568, 360x640, 360x780, 393x873, 430x932, 780x360 y 568x320, con letra al 130 %, nombre largo, un mensaje pegado como nombre, un valor muy alto, uno muy bajo, cinco lugares y sin espacio en el celular. Todo cabe sin deslizar. El ejemplo sobre el tostado da cerca de 5 a 1, y "Continuar" de noche, 4,95 o más.

**Falta, en las otras dos:** las pruebas, un celular de verdad, que las franjas se hundan al tocarlas y que el foco del teclado se vea.

## Qué no cambia

- **La ventana del valor con las teclas** va aparte: [cómo](../dime-cuanto-hay/README.md).
- "Agregar otro lugar" y "Otro lugar" siguen con sus dos nombres, por decidir.

**Descartado** (Esteban): botones ovalados, la franja en verde oscuro, casillas de día claras (se perdían con el fondo) y la mano grande por fuera de la casilla o la casilla sin mano.

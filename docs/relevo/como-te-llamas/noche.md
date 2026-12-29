# El tema oscuro de "¿Cómo te llamas?"

> **Falta que escoja** (2026-12-29): 1, 2 o 3.

![Las tres combinaciones](noche.jpg)

**Lo que dijo Astrid, en orden:**

1. El oscuro era el mismo diseño del claro: casillas de día sobre la noche.
2. Le gustó "Todo de noche" (casillas oscuras, letra clara), pero todo se veía demasiado verde.
3. Le gustó el azul noche, y también el gris piedra. **Regla: no todo del mismo color; cada espacio lleva el suyo.**
4. La luz amarilla de abajo de las casillas se notaba demasiado: se quitó. En los dos bordes grandes quedó a la mitad.

**Las tres:** [cielo azul y lomas verdes](paisaje-noche.webp), "Continuar" y el chulo en verde, lo que falta en ámbar.

- **1.** Todas las casillas, gris piedra.
- **2.** El nombre en azul y lo demás en gris (recomendada).
- **3.** El nombre en azul, los términos en gris y las dos salidas en café.

- **Descartado:** plateadas en el oscuro, solo el nombre en claro, todo verde, todo azul, y el brillo amarillo en las casillas.
- El claro no cambia, ni las formas ni los lugares.
- **Qué más cambiaría:** el oscuro de toda la app es verde noche. Esta pantalla ahora, y las demás en su turno, con muestra y cada una con su color.

Los estilos de la 2, para pasarlos a tokens del oscuro cuando escoja:

```css
.pu--nombre .pu-leer button,.pu--nombre .pu-leer-uno,.pu--nombre .pu__salidas>.pu-enlace,.pu--nombre .pu-aceptar .pu-leer-uno{background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.2),inset 0 -2px 0 rgba(0,0,0,.28),0 0 8px rgba(0,0,0,.35),0 7px 14px rgba(0,0,0,.42);color:#f3f7f5}

.pu--nombre .pu-aceptar{background:linear-gradient(165deg,#363e46,#2b3239)}

.pu--nombre .pu-cuadro>.pu__pie>.pu-boton{background:radial-gradient(48% 60% at 92% 0,rgba(255,255,255,.42),transparent),linear-gradient(165deg,#249a63,#17804f 50%,#0f6640)}

.pu--nombre .pu-casilla--falta .pu-casilla__marca{background:radial-gradient(circle at 50% 45%,#f7cd6b,#dba23a 60%,#a9721d);box-shadow:inset 0 5px 9px rgba(60,34,0,.6),inset 0 0 7px rgba(60,34,0,.45)}

.pu--nombre .pu-aceptar :checked+.pu-casilla__marca{background:linear-gradient(165deg,#249a63,#17804f 50%,#0f6640)}
.pu--nombre .pu-nombre{background:linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.2),inset 0 -2px 0 rgba(0,0,0,.28),0 0 8px rgba(0,0,0,.35),0 7px 14px rgba(0,0,0,.42),0 0 9px rgba(0,0,0,.5);color:#f3f7f5}
.pu--nombre .pu-nombre ::placeholder{color:rgba(243,247,245,.8)}

.pu--nombre .pu-nombre:has(>.pu-falta){background:linear-gradient(rgba(247,192,64,.26),rgba(247,192,64,.26)),linear-gradient(165deg,#4d565f,#3a424a 50%,#2b3239)}

.pu--nombre .pu-nombre:focus-within{background:linear-gradient(180deg,#171b1f,#22282d);box-shadow:inset 0 5px 9px rgba(0,0,0,.55),inset 0 0 7px rgba(0,0,0,.5),inset 0 -1.5px 1px rgba(255,255,255,.1)}
.pu--nombre.pu--nombre .pu-nombre:has(>.pu-falta){background:linear-gradient(165deg,#7a5c1e,#584215 50%,#443310)}
body.dark-theme .pu--saludo.pu--saludo,body .primer-uso .pu--saludo.pu--saludo{--fk-saludo-abajo:linear-gradient(180deg,#343c44,#15181c);--fk-saludo-hueco:#050607;--fk-saludo-brillo:inset 0 -16px 20px -15px rgba(255,200,74,.28);--fk-saludo-abajo-luz:inset 0 16px 20px -15px rgba(255,200,74,.22),0 -6px 16px rgba(0,0,0,.42);--fk-aceptar-hueco:#14181b;--pu-paisaje:url(el paisaje, llevado a azul) center bottom / cover no-repeat #12291f}
body:has(.pu--saludo),.primer-uso:has(.pu--saludo){background:#15181c}
.pu--nombre.pu--nombre.pu--nombre .pu-nombre:not(:has(>.pu-falta)):not(:focus-within){background:linear-gradient(165deg,#3a5676,#2a415e 50%,#1e3049)}
.pu--nombre.pu--nombre.pu--nombre .pu-nombre:not(:has(>.pu-falta)):focus-within{background:linear-gradient(165deg,#101c2d,#18293f)}
/* La 1 no lleva las reglas azules de .pu-nombre. La 3 suma: */
.pu--nombre.pu--nombre.pu--nombre .pu__salidas>.pu-enlace:first-child{background:linear-gradient(165deg,#6b4d3d,#503829 50%,#3b291f)}
.pu--nombre.pu--nombre.pu--nombre .pu__salidas>.pu-enlace:last-child{background:linear-gradient(165deg,#6b4d3d,#503829 50%,#3b291f)}
```

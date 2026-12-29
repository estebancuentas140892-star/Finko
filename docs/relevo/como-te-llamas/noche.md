# El tema oscuro de "¿Cómo te llamas?"

> **Falta que escoja el color** (2026-12-29). Astrid notó que el oscuro era el mismo diseño del claro. De dos propuestas le gustó "Todo de noche" (casillas oscuras, letra clara, brillo dorado abajo, sin líneas), pero **"se ve todo demasiado verde"**.

![La que le gustó y tres colores](noche.jpg)

- **1. Azul noche** (recomendada): [cielo](paisaje-azul.webp), lomas, casillas y fondo en azul. Solo "Continuar" y el chulo son verdes.
- **2. Café, como Tino.** El paisaje sigue verde.
- **3. Gris piedra.** El paisaje sigue verde.
- **Descartado:** las casillas plateadas en el oscuro y solo el nombre en claro.
- El claro no cambia, ni las formas ni los lugares. Lo que falta va en ámbar.
- **Qué más cambiaría:** el oscuro de toda la app es verde noche (la barra, Inicio, las ventanas). Lo recomendado: esta pantalla ahora, y las demás en su turno, con muestra.

Los estilos de la prueba, para pasarlos a tokens del oscuro cuando escoja:

```css
/* 1. Azul noche */
.pu--nombre .pu-leer button,.pu--nombre .pu-leer-uno,.pu--nombre .pu__salidas>.pu-enlace,.pu--nombre .pu-aceptar .pu-leer-uno{background:linear-gradient(165deg,#3a5676,#2a415e 50%,#1e3049);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.2),inset 0 -14px 16px -15px rgba(255,205,96,.75),inset 0 -2px 0 rgba(0,0,0,.28),0 0 8px rgba(0,0,0,.35),0 7px 14px rgba(0,0,0,.42);color:#f3f7f5}

.pu--nombre .pu-aceptar{background:linear-gradient(165deg,#253a55,#1e3049)}

.pu--nombre .pu-cuadro>.pu__pie>.pu-boton{background:radial-gradient(48% 60% at 92% 0,rgba(255,255,255,.42),transparent),linear-gradient(165deg,#249a63,#17804f 50%,#0f6640)}

.pu--nombre .pu-casilla--falta .pu-casilla__marca{background:radial-gradient(circle at 50% 45%,#f7cd6b,#dba23a 60%,#a9721d);box-shadow:inset 0 5px 9px rgba(60,34,0,.6),inset 0 0 7px rgba(60,34,0,.45)}

.pu--nombre .pu-aceptar :checked+.pu-casilla__marca{background:linear-gradient(165deg,#249a63,#17804f 50%,#0f6640)}
.pu--nombre .pu-nombre{background:linear-gradient(165deg,#3a5676,#2a415e 50%,#1e3049);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.2),inset 0 -14px 16px -15px rgba(255,205,96,.75),inset 0 -2px 0 rgba(0,0,0,.28),0 0 8px rgba(0,0,0,.35),0 7px 14px rgba(0,0,0,.42),0 0 9px rgba(0,0,0,.5);color:#f3f7f5}
.pu--nombre .pu-nombre ::placeholder{color:rgba(243,247,245,.8)}

.pu--nombre .pu-nombre:has(>.pu-falta){background:linear-gradient(rgba(247,192,64,.26),rgba(247,192,64,.26)),linear-gradient(165deg,#3a5676,#2a415e 50%,#1e3049)}

.pu--nombre .pu-nombre:focus-within{background:linear-gradient(180deg,#101c2d,#18293f);box-shadow:inset 0 5px 9px rgba(0,0,0,.55),inset 0 0 7px rgba(0,0,0,.5),inset 0 -14px 16px -15px rgba(255,205,96,.7)}
.pu--nombre.pu--nombre .pu-nombre:has(>.pu-falta){background:linear-gradient(165deg,#7a5c1e,#584215 50%,#443310)}
body.dark-theme .pu--saludo.pu--saludo,body .primer-uso .pu--saludo.pu--saludo{--fk-saludo-abajo:linear-gradient(180deg,#294363,#111d2e);--fk-saludo-hueco:#04080e;--fk-aceptar-hueco:#0f1b2c;--pu-paisaje:url(el paisaje, llevado a azul) center bottom / cover no-repeat #13233a}
body:has(.pu--saludo),.primer-uso:has(.pu--saludo){background:#111d2e}
/* 2 y 3: los mismos, con estos colores */
/* #64483a #4b3529 #38271e #f3f7f5 #46332a #249a63 #17804f #0f6640 #f7cd6b #dba23a #a9721d #1f1510 #2d2019 #7a5c1e #584215 #443310 #4a372b #1f1712 #0a0705 */
/* #4d565f #3a424a #2b3239 #f3f7f5 #363e46 #249a63 #17804f #0f6640 #f7cd6b #dba23a #a9721d #171b1f #22282d #7a5c1e #584215 #443310 #3a434b #161a1e #060708 */
```

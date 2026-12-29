# El tema oscuro de "¿Cómo te llamas?"

> **Falta que escoja** (2026-12-29). Astrid notó que el oscuro es el mismo diseño del claro: solo cambia el paisaje, y las placas plateadas quedan como de día.

![Hoy, A y B](noche.jpg)

- **A. Todo de noche** (recomendada): placas verde noche, texto claro y brillo dorado abajo, sin líneas.
- **B. Solo el nombre en claro,** color luna; lo demás como la A.
- En las dos, "Continuar" es un verde más vivo y lo que más resalta. Lo que falta va en ámbar.
- El claro no cambia, ni las formas ni los lugares.
- **Qué más cambiaría:** el plateado (`--fk-metal-plata`) también está en las otras pantallas de Primera impresión, en los botones de Inicio, en las ventanas ("Ahora no"), en la factura y en las teclas del tema. Lo recomendado: solo esta pantalla ahora, y cada una en su turno, con muestra.

Los estilos de la prueba, para pasarlos a tokens del oscuro cuando escoja:

```css
.pu--nombre .pu-leer button,.pu--nombre .pu-leer-uno,.pu--nombre .pu__salidas>.pu-enlace,.pu--nombre .pu-aceptar .pu-leer-uno{background:linear-gradient(165deg,#2c5a52,#1f463f 50%,#17362f);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.2),inset 0 -14px 16px -15px rgba(255,205,96,.75),inset 0 -2px 0 rgba(0,0,0,.28),0 0 8px rgba(0,0,0,.35),0 7px 14px rgba(0,0,0,.42);color:#f3f7f5}
.pu--nombre .pu-aceptar{background:linear-gradient(165deg,#1d423b,#17362f)}
.pu--nombre .pu-cuadro>.pu__pie>.pu-boton{background:radial-gradient(48% 60% at 92% 0,rgba(255,255,255,.42),transparent),linear-gradient(165deg,#249a63,#17804f 50%,#0f6640)}
.pu--nombre .pu-casilla--falta .pu-casilla__marca{background:radial-gradient(circle at 50% 45%,#f7cd6b,#dba23a 60%,#a9721d);box-shadow:inset 0 5px 9px rgba(60,34,0,.6),inset 0 0 7px rgba(60,34,0,.45)}
.pu--nombre .pu-aceptar :checked+.pu-casilla__marca{background:linear-gradient(165deg,#249a63,#17804f 50%,#0f6640)}
.pu--nombre .pu-nombre{background:linear-gradient(165deg,#2c5a52,#1f463f 50%,#17362f);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.2),inset 0 -14px 16px -15px rgba(255,205,96,.75),inset 0 -2px 0 rgba(0,0,0,.28),0 0 8px rgba(0,0,0,.35),0 7px 14px rgba(0,0,0,.42),0 0 9px rgba(0,0,0,.5);color:#f3f7f5}
.pu--nombre .pu-nombre ::placeholder{color:rgba(243,247,245,.8)}
.pu--nombre .pu-nombre:has(>.pu-falta){background:linear-gradient(rgba(247,192,64,.26),rgba(247,192,64,.26)),linear-gradient(165deg,#2c5a52,#1f463f 50%,#17362f)}
.pu--nombre .pu-nombre:focus-within{background:linear-gradient(180deg,#0f2a25,#16352f);box-shadow:inset 0 5px 9px rgba(0,0,0,.55),inset 0 0 7px rgba(0,0,0,.5),inset 0 -14px 16px -15px rgba(255,205,96,.7)}
.pu--nombre.pu--nombre .pu-nombre:has(>.pu-falta){background:linear-gradient(165deg,#7a5c1e,#584215 50%,#443310)}
/* B: el nombre en claro */
.pu--nombre .pu-nombre{background:linear-gradient(165deg,#fbf6e6,#ebe6d3 50%,#cfccb8)}
.pu--nombre.pu--nombre .pu-nombre:has(>.pu-falta){background:linear-gradient(165deg,#fbe3a3,#efd083 50%,#d3b05c)}
```

# Cómo diseñamos Finko

> Este archivo responde **una sola pregunta: cómo se ve, habla y se comporta Finko hoy.**
> Rige el **teléfono**. El computador sigue con [DESIGN_SYSTEM](DESIGN_SYSTEM.md) hasta que se diseñe.
> NO contiene: para qué sirve cada sección y qué ya se descartó ([OBJETIVO](OBJETIVO.md)), los valores exactos (sección 1), las piezas ([DESIGN_SYSTEM](DESIGN_SYSTEM.md)) ni el porqué ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-25. Comparado con "Contexto": 2026-12-25.

---

## 1. Quién manda si algo no coincide

| Sobre... | Manda | Por qué |
|---|---|---|
| las reglas de diseño | **este archivo** | lo leen las dos cuentas. La página "Contexto" del lienzo es su copia |
| una pantalla que ya está en la app | **la app y su ADR** | es lo que la gente usa. El lienzo se corrige |
| una pantalla aprobada que falta programar | **el lienzo** | es lo último que el usuario aprobó |
| un color, un tamaño o un espacio | **`tokens.css` y `themes.css`** | tienen pruebas de contraste |

**Para que sigan iguales:**

1. Regla nueva del usuario: se escribe acá el mismo día, y el siguiente pedido la lleva para "Contexto".
2. Si nació en el lienzo, se trae acá antes de programar ese diseño.
3. Antes de cada pedido se compara "Contexto" con este archivo.
4. Si se contradicen, decide el usuario.

El lienzo es uno solo, ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp).

**Así se ve hoy la app:** [`capturas/`](capturas/README.md). **Nadie inventa su propio estilo:** si algo no tiene diseño, se pide uno (sección 7).

---

## 2. Para quién

- **Los tres niveles** son la misma app con distinta profundidad. El nivel no borra ni bloquea información, ni quita lo que todos saben. Qué espera cada persona: [`contexto/niveles.md`](contexto/niveles.md).
- **Personas de los ejemplos:** Laura, Marta, Daniel, Camilo y Elena. Inventadas, con los mismos datos siempre.

---

## 3. Cómo se comporta

- **Como en la vida real.** Una tarjeta, un banco o un préstamo funcionan en Finko como funcionan afuera. Lo que se anota una vez se refleja donde corresponde.
- **No inventa.** Si falta un dato, lo dice o lo pide. Si es un cálculo, lo aclara.
- **No promete avisos.** Cerrada no puede avisar: se escribe "Lo verás en Inicio", nunca "te avisamos". Quien suena es el calendario del teléfono ([ADR 292](DECISIONS/292-tus-recordatorios.md)).
- **Todo se puede deshacer.** Al guardar, cambiar o borrar se ve qué pasó.
- **Una sola cuenta del dinero** ([ADR 270](DECISIONS/270-inicio-por-niveles-en-el-telefono.md)): *disponible* es lo que hay en las cuentas; *libre*, lo disponible menos el fondo; *puedes gastar*, lo libre menos los pagos hasta fin de mes. *Te faltan* sí cuenta el ingreso que llega antes de cada pago ([ADR 302](DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)). Un fondo que no está a la mano va aparte. Lo que va a reservas, metas e inversiones ya salió de la cuenta.

---

## 4. Cada cosa en su lugar

Regla del usuario ([ADR 298](DECISIONS/298-el-mas-solo-registra.md)):

| Lugar | Para qué |
|---|---|
| **Inicio** | Alertar de lo importante y llevar a donde se resuelve |
| **Cada sección y apartado** | Guardar el historial de lo que se hizo ahí. En ella se paga, se abona, se aporta, se cobra y se corrige |
| **El +** | Llenar los datos de un registro nuevo, a mano, por voz o con el lector. Queda en el historial de su sección |

- **Inicio es un cartel** ([ADR 287](DECISIONS/287-inicio-es-un-cartel.md)): cuánto dinero hay, dónde, y [tres grupos](relevo/barra-de-abajo.md), **una cosa a la vez**: Urgente (un pago vencido), Pendientes (tiene fecha o le falta un dato) y Consejos (lo demás).
- **Los avisos viven en Inicio** ([ADR 284](DECISIONS/284-los-avisos-viven-en-inicio.md)). Las secciones dicen cómo va cada cosa, sin alertas.
- **Un consejo al día** ([ADR 286](DECISIONS/286-finko-te-aconseja-en-inicio.md)), con sus números, "Ver por qué" y "Ahora no". Nunca recomienda un banco.
- **El + es el centro** ([ADR 293](DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md)): en Inicio es "Apunte rápido"; en cada sección, lo suyo, con las formas que sirven ahí.
- **El + no ofrece pagar.** Si la persona dice "pagué la luz", Finko lo marca en ese pago y no crea otro. Una factura deja su valor, sin pagarla. Excepción: guardar y sacar del fondo, mientras no se pueda en su sección.
- **El teclado del dinero hace cuentas** (sin programar): ÷, ×, − y + en todo nivel. Sin "=": se ve la cuenta y vale el total.
- **La sección no repite el +** ([ADR 289](DECISIONS/289-la-seccion-no-repite-el-mas.md)). Solo una sección vacía lleva botón, y abre ese mismo +.

---

## 5. Cómo se ve

**Un solo estilo para todo Finko** ([ADR 301](DECISIONS/301-el-estilo-nuevo.md)): una sola letra (Onest), tarjetas blancas con sombra suave, pocas cajas y cifras grandes. [Así se ve](relevo/estilo/README.md).

- **Su firma** es la hoja del logo, en fichas, íconos y casillas.
- **Portada y hoja** ([ADR 285](DECISIONS/285-el-aspecto-del-telefono.md)): arriba, el degradado del color de la sección con la cifra en grande; encima sube una hoja clara y curva ([su ficha](contexto/aspecto-telefono.md)). Inicio y la barra de abajo, en [verde noche](relevo/barra-de-abajo.md).
- **Íconos de trazo grueso,** como los de la barra. Cada apartado lleva su [sello](relevo/estilo/sellos-de-apartados.jpg), plateado sobre su color ([ADR 272](DECISIONS/272-un-color-para-cada-parte.md)), y su nombre: iguales en Más y en su encabezado. Categorías: el ícono solo, con brillo. El dorado dice dónde estás (ventana o grupo) y marca Registrar.
- **Rojo** solo para lo vencido y borrar (o un logo), **ámbar** para tener cuidado, **verde** para lo que va bien.
- **Las puntas se acomodan al lugar:** las fichas juntas forman una figura, redonda por fuera y en punta entre ellas. Sola, toda redonda; si está llena y trae opciones debajo, en punta abajo. Los íconos, los logos y las casillas cambian [según cuántos hay](relevo/estilo/README.md), en grupos centrados.
- **Botones:** uno lleno por pantalla, con el degradado de su apartado y con su ícono plateado. El secundario va junto, como otra casilla, en un [tono suave](relevo/estilo/botones-de-apartados.jpg) con borde. Sin apartado, en verde noche.
- **Un pago** ([así se ve](relevo/estilo/tarjeta-de-inicio.jpg)): una franja dice cuándo, roja si venció y ámbar si vence pronto. El valor, en grande; el nombre, encima. En Inicio; luego, en Fijos, Deudas y Calendario.
- **Logos** de empresas y bancos ([así se ven](relevo/estilo/logos-de-empresas.jpg)): del mismo peso, centrados a la vista, sobre su color y con brillo. Los de nombre largo, juntos al final. Si falta ([ADR 281](DECISIONS/281-el-logo-de-la-empresa.md)), las iniciales. En Inicio, el ícono de su categoría.
- **Tino:** máximo uno por pantalla, cercano, con humor y haciendo algo propio del lugar. Sin fondo y con la forma del espacio: vertical (2 a 3) junto a un texto, horizontal (3 a 2) solo o arriba, franja (2 a 1) a lo ancho. **Lo dibuja el usuario:** Claude solo deja el espacio y describe la idea.
- **No va:** vidrio borroso, otros brillos, videos, animaciones que no paran, rachas, puntos ni lecciones.

---

## 6. Cómo se escribe y cómo se lee

- De tú, corto y amable. "Dinero", no "plata". Lo técnico se explica en una línea.
- Pesos así: $1.350.000. Un cobro en dólares también se dice en pesos.
- Letra de 16 px en lo que se lee y de 13 a 15 en los apoyos. Lo que se toca mide 44 px o más, con 8 de separación.
- **Cada dato en su línea,** sin punto final: "Debes $5.000.000" y, debajo, "Bancolombia queda en $3.000.000". Máximo dos por ficha; el resto, al tocar. "$186.000 de $150.000" es un solo dato.
- **Un nombre o una explicación van de corrido:** "Win+ Fútbol" no se parte. Bajan si no caben.
- **El nombre de una casilla, en un renglón:** si no cabe, se acorta. Si aun así baja, su ícono no se mueve.
- **Sin huecos,** y sin achicar la letra o lo que se toca.
- **Los ejemplos cambian** cada vez, y son propios de su sección.
- Ninguna palabra se parte y ninguna cifra se corta, tampoco **al límite:** un nombre de 60 letras o un valor de 12 cifras ([la regla](contexto/telefonos.md)).
- Contraste de 4,5 a 1 en textos y de 3 a 1 en gráficas. El color nunca es la única señal.
- **Se revisa siempre** en 320, 360, 393 y 430 px, letra al 130 %, claro, oscuro y al límite.

---

## 7. Pedirle algo a Claude Design

El texto se guarda primero en [`relevo/`](relevo/) y su estado va en [RELEVO](RELEVO.md), secciones 1 y 3. Lleva, en este orden:

1. El enlace del lienzo y "Lee completa la página Contexto antes de cambiar algo".
2. Qué quiere el usuario y para qué.
3. Las reglas nuevas, para "Contexto".
4. Los casos: vacío, con mucho, al límite, el error, el pago vencido y deshacer.
5. Cómo revisar (sección 6) y que las sumas cuadren.
6. "Borra lo que reemplaces. Actualiza Contexto. Dime en una lista qué cambia en las demás ventanas y qué se repite. Detente ahí."

**El lienzo se ordena como la app** (regla del usuario). Cada "ventana" es **una sola página**, sin 2.1:

- **El orden:** de 1 Primera impresión a 18 Ajustes ([la lista](relevo/correcciones-del-lienzo.md)). Sistema Finko, al final.
- **Adentro, cinco filas:** Hoy; Con el cambio, claro; Con el cambio, oscuro; Tamaños (en claro); Para tocar. Cada teléfono sale una vez.
- **Claro y oscuro siguen a la derecha en grupos** de máximo cinco: los niveles, lo que se abre y los casos especiales.
- **Una sola imagen vigente** de cada pantalla, también en `capturas/`.
- **"Hoy"** es la app, con los datos del lienzo. Se borra al publicar.
- **Un cambio se hace en su ventana,** sobre el mismo teléfono. "Sigue" la aprueba con su lista de cambios.
- **Nada se repite:** cada dato vive en una ventana, e Inicio lleva allá.

---

## 8. Al recibir un diseño aprobado

1. Mirarlo completo, con sus casos y el "Tócalo".
2. Decir **antes** de programar qué contradice de la app o de este archivo.
3. Usar las piezas que ya existen. Una pieza nueva entra a [DESIGN_SYSTEM](DESIGN_SYSTEM.md).
4. Escribir el ADR, con lo que se apartó del lienzo y por qué.

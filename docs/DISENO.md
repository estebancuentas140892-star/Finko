# Cómo diseñamos Finko

> Este archivo responde **una sola pregunta: cómo se ve, habla y se comporta Finko hoy.**
> Rige el **teléfono**; el computador, [DESIGN_SYSTEM](DESIGN_SYSTEM.md).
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

1. Regla nueva del usuario: se escribe acá el mismo día, y el siguiente pedido la lleva a "Contexto".
2. Si nació en el lienzo, se trae acá antes de programarla.
3. Antes de cada pedido se comparan. Si se contradicen, decide el usuario.

El lienzo es uno solo, ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp).

**Así se ve hoy la app:** [`capturas/`](capturas/README.md). **Nadie inventa su estilo:** si algo no tiene diseño, se pide (sección 7).

---

## 2. Para quién

- **Los tres niveles** son la misma app con distinta profundidad. El nivel no borra ni bloquea información. Qué espera cada persona: [`contexto/niveles.md`](contexto/niveles.md).
- **Personas de los ejemplos:** Laura, Marta, Daniel, Camilo y Elena. Inventadas, con los mismos datos siempre.

---

## 3. Cómo se comporta

- **Como en la vida real.** Una tarjeta, un banco o un préstamo funcionan como afuera. Lo que se anota una vez se refleja donde toca.
- **No inventa.** Si falta un dato, lo dice o lo pide. Si es un cálculo, lo aclara.
- **Nunca parece que movió dinero.** Finko anota y guía: no paga, descuenta ni transfiere. Cada frase explica de dónde sale el número ("Es lo que te queda al descontar tus pagos") o qué hacer, nunca "Ya descontamos tus pagos". Lo de la persona o su banco sí: "Pagaste la cuota".
- **No promete avisos.** Se escribe "Lo verás en Inicio", nunca "te avisamos": quien suena es el calendario del teléfono ([ADR 292](DECISIONS/292-tus-recordatorios.md)).
- **Todo se puede deshacer** y se ve qué pasó.
- **Una sola cuenta del dinero** ([ADR 308](DECISIONS/308-el-total-y-lo-que-puedes-gastar.md)): *en total* es lo de las cuentas, con el fondo; *puedes gastar*, ese total menos el fondo y los pagos hasta fin de mes. *Te faltan* sí cuenta el ingreso que llega antes de cada pago ([ADR 302](DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)). En Inicio, en grande, lo que puede gastar o le falta; el total, en la primera casilla ([314](DECISIONS/314-puedes-gastar-en-grande.md)). Reservas, metas e inversiones ya salieron de la cuenta.

---

## 4. Cada cosa en su lugar

Regla del usuario ([ADR 298](DECISIONS/298-el-mas-solo-registra.md)):

| Lugar | Para qué |
|---|---|
| **Inicio** | Alertar de lo importante y llevar a donde se resuelve |
| **Cada sección y apartado** | Guardar el historial de lo que se hizo ahí. En ella se paga, se abona, se aporta, se cobra y se corrige |
| **El +** | Llenar los datos de un registro nuevo, a mano, por voz o con el lector. Queda en el historial de su sección |

- **Inicio es un cartel** ([ADR 287](DECISIONS/287-inicio-es-un-cartel.md)): cuánto puede gastar, dónde está su dinero y [tres grupos](DECISIONS/309-inicio-por-grupos.md), **una cosa a la vez**: Urgente (un pago vencido), Pendientes (tiene fecha o le falta un dato) y Consejos (lo demás).
- **Los avisos viven en Inicio** ([ADR 284](DECISIONS/284-los-avisos-viven-en-inicio.md)). Las secciones no alertan.
- **Un consejo al día** ([ADR 286](DECISIONS/286-finko-te-aconseja-en-inicio.md)), con sus números, "Ver por qué" y "Ahora no". Nunca recomienda un banco.
- **El + es el centro** ([ADR 293](DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md)): en Inicio es "Apunte rápido"; en cada sección, lo suyo.
- **El + no ofrece pagar.** "Pagué la luz" se marca en ese pago, sin crear otro. Una factura deja su valor, sin pagarla. Excepción: guardar y sacar del fondo, mientras no se pueda en su sección.
- **El teclado del dinero hace cuentas** (sin programar): ÷, ×, − y + en todo nivel. Sin "=": se ve la cuenta y vale el total.
- **La sección no repite el +** ([ADR 289](DECISIONS/289-la-seccion-no-repite-el-mas.md)). Solo la vacía lleva botón, y abre ese +.

---

## 5. Cómo se ve

**Un solo estilo para todo Finko** ([ADR 301](DECISIONS/301-el-estilo-nuevo.md)): una sola letra (Onest), tarjetas blancas de sombra suave, pocas cajas y cifras grandes. [Así se ve](relevo/estilo/README.md).

- **Su firma** es la hoja del logo, en fichas y casillas.
- **Portada y hoja** ([ADR 285](DECISIONS/285-el-aspecto-del-telefono.md)): arriba, el degradado de la sección con la cifra en grande; encima, una hoja clara y curva ([su ficha](contexto/aspecto-telefono.md)). Inicio y [la barra de abajo](DECISIONS/307-la-barra-con-la-moneda-dorada.md), en verde noche.
- **Íconos de trazo grueso,** como los de la barra. Cada apartado, su [sello](relevo/estilo/sellos-de-apartados.jpg), plateado sobre su color ([ADR 272](DECISIONS/272-un-color-para-cada-parte.md)), y su nombre: iguales en Más y en su encabezado. Categorías: el ícono solo, con brillo. El dorado dice dónde estás y marca Registrar.
- **Rojo** solo para lo vencido y borrar (o un logo), **ámbar** para tener cuidado, **verde** para lo que va bien.
- **Las puntas se acomodan al lugar:** las fichas juntas forman una figura, redonda por fuera y en punta entre ellas. Sola, toda redonda; llena y con opciones debajo, en punta abajo. Los íconos, los logos y las casillas cambian [según cuántos hay](relevo/estilo/README.md), en grupos centrados.
- **Botones:** uno lleno por pantalla, con el degradado de su apartado y con su ícono plateado. El secundario, junto a él, en un [tono suave](relevo/estilo/botones-de-apartados.jpg) con borde. Sin apartado, en verde noche.
- **Un pago** ([así se ve](relevo/estilo/tarjeta-de-inicio.jpg)): una franja dice cuándo, roja si venció y ámbar si vence pronto. El valor, en grande; el nombre, encima. Luego, en Fijos, Deudas y Calendario.
- **Logos** de empresas y bancos ([así se ven](relevo/estilo/logos-de-empresas.jpg)): un solo aspecto, de igual peso y centrados, en el grupo de lo que prestan. El nombre, en una línea; primero, los más usados. Con poca memoria, [la sencilla](DECISIONS/313-completo-y-sencillo.md). Si falta, [las iniciales](DECISIONS/281-el-logo-de-la-empresa.md). En Inicio, el ícono de su categoría.
- **Tino:** máximo uno por pantalla, cercano, con humor y haciendo algo propio del lugar. Sin fondo y con la forma del espacio: vertical (2 a 3) junto a un texto, horizontal (3 a 2) solo o arriba, franja (2 a 1) a lo ancho. **Lo dibuja el usuario;** Claude describe la idea.
- **No va:** vidrio borroso, otros brillos, videos, animaciones que no paran, rachas, puntos ni lecciones.

---

## 6. Cómo se escribe y cómo se lee

- De tú, corto y amable. "Dinero", no "plata". Lo técnico, en una línea.
- Pesos así: $1.350.000. Un cobro en dólares, también en pesos.
- Letra de 16 px en lo que se lee y de 13 a 15 en los apoyos. Lo que se toca, 44 px o más, con 8 de separación.
- **Cada dato en su línea,** sin punto final: "Debes $5.000.000" y, debajo, "Bancolombia queda en $3.000.000". Máximo dos por ficha; el resto, al tocar. "$186.000 de $150.000" es un solo dato.
- **Un nombre o una explicación van de corrido:** "Win+ Fútbol" no se parte. Bajan si no caben.
- **El nombre de una casilla, en un renglón:** si no cabe, se acorta. Si baja, su ícono no se mueve.
- **Sin huecos,** y sin achicar la letra o lo que se toca.
- **Los ejemplos cambian** y son de su sección.
- Ninguna palabra se parte y ninguna cifra se corta, tampoco **al límite:** un nombre de 60 letras o un valor de 12 cifras ([la regla](contexto/telefonos.md)).
- Contraste: 4,5 a 1 en textos y 3 a 1 en gráficas. El color nunca es la única señal.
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
- **Una sola imagen vigente** de cada pantalla. **"Hoy"** es la app, con los datos del lienzo: se borra al publicar.
- **Un cambio se hace en su ventana,** sobre el mismo teléfono. "Sigue" la aprueba con su lista de cambios.
- **Nada se repite:** cada dato vive en una ventana, e Inicio lleva allá.

---

## 8. Al recibir un diseño aprobado

1. Mirarlo completo, con sus casos y el "Tócalo".
2. Decir **antes** de programar qué contradice de la app o de este archivo.
3. Usar las piezas que ya existen. Una pieza nueva entra a [DESIGN_SYSTEM](DESIGN_SYSTEM.md).
4. Escribir el ADR, con lo que se apartó del lienzo y por qué.

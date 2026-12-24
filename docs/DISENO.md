# Cómo diseñamos Finko

> Este archivo responde **una sola pregunta: cómo se ve, habla y se comporta Finko hoy.** Lo leen las dos cuentas antes de tocar una pantalla o de pedirle algo a Claude Design.
> Rige el **teléfono**. El computador sigue con [DESIGN_SYSTEM](DESIGN_SYSTEM.md) hasta que se diseñe.
> NO contiene: para qué sirve cada sección y qué ya se descartó ([OBJETIVO](OBJETIVO.md)), los valores exactos (`styles/tokens.css` y `themes.css`), las piezas y las reglas con número ([DESIGN_SYSTEM](DESIGN_SYSTEM.md)), dónde vive cada pantalla ([`contexto/`](contexto/README.md)) ni el porqué ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-24. Comparado con la página "Contexto" del lienzo: 2026-12-24.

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
3. Antes de cada pedido se compara "Contexto" con este archivo. Lo distinto se pide.
4. Si se contradicen, decide el usuario.

El lienzo es uno solo, ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp): lo que se dibujó en otro se trae a este.

**Así se ve hoy la app:** [`capturas/`](capturas/README.md). Se miran antes de programar una pantalla. **Ninguna sesión inventa su propio estilo:** si algo no tiene diseño, se pide uno (sección 7).

---

## 2. Para quién

- Para cualquier edad en Colombia, sobre todo quien no sabe de finanzas y quien entra poco: al volver encuentra algo útil, sin culpa.
- **Los tres niveles** son la misma app con distinta profundidad. El nivel nunca borra ni bloquea información. Qué espera cada persona: [`contexto/niveles.md`](contexto/niveles.md).
- **Personas de los ejemplos:** Laura, Marta, Daniel, Camilo y Elena. Son inventadas, con los mismos datos en todas las pantallas.

---

## 3. Cómo se comporta

- **Como en la vida real.** Una tarjeta, un banco o un préstamo funcionan en Finko como funcionan afuera. Lo que se anota una vez se refleja donde corresponde.
- **La persona no llena datos.** Finko los entiende y ella corrige lo que esté mal.
- **No inventa.** Si falta un dato, lo dice o lo pide. Si es un cálculo, lo aclara.
- **No promete avisos.** Cerrada no puede avisar: se escribe "Lo verás en Inicio", nunca "te avisamos". Quien suena es el calendario del teléfono ([ADR 292](DECISIONS/292-tus-recordatorios.md)).
- **Todo se encuentra en máximo dos toques,** sin instrucciones ni tutoriales.
- **Todo se puede deshacer.** Al guardar, cambiar o borrar se ve qué pasó.
- **Una sola cuenta del dinero** ([ADR 270](DECISIONS/270-inicio-por-niveles-en-el-telefono.md)): *disponible* es lo que hay en las cuentas; *libre*, lo disponible menos el fondo; *puedes gastar*, lo libre menos los pagos hasta fin de mes. *Te faltan* sí cuenta el ingreso que llega antes de cada pago ([ADR 302](DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)). Un fondo que no está a la mano va aparte. Lo que va a reservas, metas e inversiones ya salió de la cuenta.

---

## 4. Cada cosa en su lugar

Regla del usuario (2026-12-24, [ADR 298](DECISIONS/298-el-mas-solo-registra.md)). Antes de dibujar o programar algo, se mira en cuál de los tres va:

| Lugar | Para qué |
|---|---|
| **Inicio** | Alertar de lo importante y llevar a donde se resuelve |
| **Cada sección y apartado** | Guardar el historial de lo que se hizo ahí. En ella se paga, se abona, se aporta, se cobra y se corrige |
| **El +** | Llenar los datos de un registro nuevo, a mano, por voz o con el lector. Queda en el historial de su sección |

- **Inicio es un cartel** ([ADR 287](DECISIONS/287-inicio-es-un-cartel.md)): cuánto dinero hay, Por resolver, Calendario, Ten cuidado, Finko te aconseja, Dónde está tu dinero, Tu semana y Novedades.
- **Los avisos viven en Inicio** ([ADR 284](DECISIONS/284-los-avisos-viven-en-inicio.md)). Las secciones dicen cómo va cada cosa, sin tarjetas de alerta.
- **Un consejo a la vez** ([ADR 286](DECISIONS/286-finko-te-aconseja-en-inicio.md)), con los números de la persona, "Ver por qué" y "Ahora no". Nunca recomienda un banco.
- **El + es el centro** ([ADR 293](DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md)): en Inicio es "Apunte rápido"; en cada sección pregunta lo de esa sección. Solo salen las formas que sirven ahí.
- **El + no ofrece pagar.** Si la persona dice "pagué la luz", Finko lo marca en ese pago y no crea otro. Una factura deja su valor, sin pagarla. Única excepción: guardar y sacar del fondo, mientras sacar no exista en su sección.
- **La sección no repite el +** ([ADR 289](DECISIONS/289-la-seccion-no-repite-el-mas.md)). Solo una sección vacía lleva botón, y abre ese mismo +.

---

## 5. Cómo se ve

**Estilo nuevo, aprobado el 2026-12-24 y sin programar.** Todo lo nuevo lo usa: [así se ve](relevo/estilo/README.md) y [qué cambia](relevo/tres-disenos.md). Conserva esta lista, con una sola letra (Onest), tarjetas blancas con sombra suave y la barra de abajo flotante. La app sigue con el de hoy hasta programarlo completo.

- **Portada y hoja** ([ADR 285](DECISIONS/285-el-aspecto-del-telefono.md)): arriba, el degradado del color de la sección con la cifra en grande; encima sube una hoja clara y curva. Cómo se pone en otra sección y cuáles ya la tienen: [`contexto/aspecto-telefono.md`](contexto/aspecto-telefono.md).
- **Un color para cada parte** ([ADR 272](DECISIONS/272-un-color-para-cada-parte.md)), igual en todas las pantallas y siempre con su nombre o ícono.
- **Rojo** solo para lo vencido, **ámbar** para tener cuidado, **verde** para lo que va bien.
- **Lo que informa lleva la forma del logo; lo que se toca es redondo.** Un solo botón lleno por pantalla.
- **Pocas cajas y cifras grandes.** Las fichas llenan el renglón, sin huecos, y van juntas las que quepan.
- **Logos de empresas y bancos** ([ADR 281](DECISIONS/281-el-logo-de-la-empresa.md)); sin logo oficial, las iniciales sobre su color.
- **Tino:** máximo uno por pantalla, cercano, con algo de humor y haciendo algo que tenga que ver con el lugar. Va sin fondo y con la forma del espacio: vertical (2 a 3) al lado de un texto, horizontal (3 a 2) solo o arriba, franja (2 a 1) a lo ancho. **Lo dibuja el usuario:** Claude deja el espacio marcado y le describe la idea; nunca lo crea ni lo redibuja.
- **No va:** vidrio borroso, brillos, videos, animaciones que no paran, rachas, puntos ni lecciones.

---

## 6. Cómo se escribe y cómo se lee

- De tú, corto y amable. "Dinero", no "plata". Lo técnico se explica en una línea.
- Pesos así: $1.350.000. Un cobro en dólares también se dice en pesos.
- Letra de 16 px en lo que se lee y de 13 a 15 en los apoyos. Lo que se toca mide al menos 44 px, con 8 de separación.
- **Cada dato en su línea,** sin punto final: "Debes $5.000.000" y, debajo, "Bancolombia queda en $3.000.000". Máximo dos por ficha; el resto, al tocar. "$186.000 de $150.000" es un solo dato.
- **Un nombre o una explicación van de corrido:** "Win+ Fútbol" no se parte. Bajan si no caben.
- **El espacio se aprovecha,** sin huecos y sin achicar la letra ni lo que se toca.
- **Los ejemplos cambian.** Cada campo tiene varios, propios de su sección, y muestra uno distinto cada vez.
- Ninguna palabra se parte y ninguna cifra se corta. Un texto baja de renglón antes que achicarse ([`contexto/telefonos.md`](contexto/telefonos.md)).
- Contraste de 4,5 a 1 en textos y de 3 a 1 en gráficas. El color nunca es la única señal.
- **Se revisa siempre** en 320, 360, 393 y 430 px, letra al 130 %, claro y oscuro, y textos largos y cortos.

---

## 7. Pedirle algo a Claude Design

El texto se guarda primero en [`relevo/`](relevo/) y su estado va en [RELEVO](RELEVO.md), secciones 1 y 3. Lleva, en este orden:

1. El enlace del lienzo y "Lee completa la página Contexto antes de cambiar algo".
2. Qué quiere el usuario y para qué.
3. Las reglas nuevas, para "Contexto".
4. Los casos: vacío, con mucho, el error, el pago vencido y deshacer.
5. Cómo revisar (sección 6) y que las sumas cuadren.
6. "Trabaja en la misma página y borra lo que reemplaces. Actualiza Contexto. Dime en una lista numerada qué cambia en las demás ventanas y qué se repite. Detente ahí."

**El lienzo se ordena como la app** (regla del usuario, 2026-12-24). Cada página es una "ventana":

- **El orden:** 1 Primera impresión, 2 Inicio, 3 Registrar, 4 Día a día, 5 Fijos, 6 Deudas, 7 Límites, 8 Fondo, 9 Reservas, 10 Metas, 11 Inversión, 12 Más y el buscador, 13 Mis cuentas, 14 Movimientos, 15 Me deben, 16 Calendario, 17 Análisis, 18 Ajustes. Sistema Finko, al final.
- **Adentro, cuatro filas:** Hoy; Con el cambio, claro; Con el cambio, oscuro; Tamaños (320, 360, 393 y 430, en claro). Las columnas son los niveles y cada teléfono sale una vez.
- **Lo que se abre al tocar y los casos especiales** van en su propia página, en claro y oscuro. Máximo cinco teléfonos por fila.
- **Una sola imagen vigente** de cada pantalla, también en `capturas/` y en lo que se adjunta. Lo aprobado solo se cambia por algo aprobado.
- **"Hoy"** es la app, con su versión y los datos del lienzo. Se borra al publicar.
- **Un cambio que toca otra ventana se hace allá.** "Sigue" aprueba la ventana y su lista de cambios en las demás.
- **Nada se repite:** cada dato vive en una ventana, e Inicio lleva allá.

---

## 8. Al recibir un diseño aprobado

1. Mirarlo completo, con sus casos especiales y el "Tócalo".
2. Compararlo con la app y con este archivo. Decir qué contradice **antes** de programar.
3. Usar las piezas que ya existen. Una pieza nueva entra a [DESIGN_SYSTEM](DESIGN_SYSTEM.md).
4. Escribir el ADR, con lo que se apartó del lienzo y por qué. Desde ahí manda el ADR.
5. Si cambió una regla, actualizar este archivo en el mismo PR.

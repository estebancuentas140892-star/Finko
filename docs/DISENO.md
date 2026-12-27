# Cómo diseñamos Finko

> **Cómo se ve, habla y se comporta Finko hoy.** Se lee antes de tocar una pantalla o de pedirle algo a Claude Design.
> Rige el **teléfono**. El computador sigue con [DESIGN_SYSTEM](DESIGN_SYSTEM.md) hasta que se diseñe.
> NO contiene: para qué sirve cada sección y qué se descartó ([OBJETIVO](OBJETIVO.md)), los valores exactos y las piezas (DESIGN_SYSTEM), dónde vive cada pantalla ([`contexto/`](contexto/README.md)) ni el porqué ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-27.

---

## 1. Quién manda si algo no coincide

| Sobre... | Manda | Por qué |
|---|---|---|
| las reglas de diseño | **este archivo** | lo leen las dos cuentas. "Contexto", en el lienzo, es su copia |
| una pantalla que ya está en la app | **la app y su ADR** | es lo que la gente usa. El lienzo se corrige |
| una pantalla aprobada que falta programar | **el lienzo** | es lo último que el usuario aprobó |
| un color, un tamaño o un espacio | **`tokens.css` y `themes.css`** | tienen pruebas de contraste |

**Para que sigan iguales:**

1. Regla nueva del usuario: se escribe acá el mismo día, y el siguiente pedido la lleva para "Contexto".
2. Si nació en el lienzo, se trae acá antes de programar ese diseño.
3. Antes de cada pedido se compara "Contexto" con este archivo.
4. Si se contradicen, decide el usuario.

El lienzo es uno solo, ["Finko · Rediseño"](https://claude.ai/artifact/AjaiWJmgME51bEEkrdmgCp).

**Así se ve hoy la app:** [`capturas/`](capturas/README.md). **Nadie inventa su estilo:** sin diseño, se pide uno (sección 7).

---

## 2. Para quién

- Para cualquier edad en Colombia, sobre todo quien no sabe de finanzas y quien entra poco: al volver halla algo útil, sin culpa.
- **Los tres niveles** son la misma app ([ficha](contexto/niveles.md)). Más nivel no es más información, es decidir algo más avanzado. Nunca borra ni bloquea.
- **Personas de los ejemplos:** Laura, Marta, Daniel, Camilo y Elena. Inventadas, siempre iguales.
- **Nada abruma** (regla del usuario): a la vista, lo principal. Consejos y detalles, en su ventana, cuando quiera. Sin presionar.

---

## 3. Cómo se comporta

- **Como en la vida real.** Una tarjeta, un banco o un préstamo funcionan como afuera. Lo anotado se refleja donde va.
- **La persona corrige, no llena.**
- **Ayuda a decidir, no rellena** (regla del usuario). Finko pregunta, deja escoger y muestra qué pasa con sus números. Lo demás no va.
- **No inventa.** Si falta un dato, lo pide. Si es un cálculo, lo aclara.
- **No promete avisos.** Cerrada no puede: se escribe "Lo verás en Inicio", nunca "te avisamos". Quien suena es el calendario del teléfono ([292](DECISIONS/292-tus-recordatorios.md)).
- **Todo se puede deshacer.** Al guardar o borrar se ve qué pasó.
- **Una sola cuenta del dinero** ([270](DECISIONS/270-inicio-por-niveles-en-el-telefono.md)): *disponible* es lo que hay en las cuentas; *libre*, lo disponible menos el fondo; *puedes gastar*, lo libre menos los pagos hasta fin de mes. *Te faltan* sí cuenta el ingreso que llega antes de cada pago ([302](DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)). Un fondo que no está a la mano va aparte. Lo de reservas, metas e inversiones ya salió.

---

## 4. Cada cosa en su lugar

Regla del usuario ([298](DECISIONS/298-el-mas-solo-registra.md)). Antes de dibujar o programar, se mira en cuál va:

| Lugar | Para qué |
|---|---|
| **Inicio** | Alertar de lo importante y llevar a donde se resuelve |
| **Cada sección y apartado** | Guardar su historial. Ahí se paga, se abona, se aporta, se cobra y se corrige |
| **El +** | Llenar los datos de un registro nuevo, a mano, por voz o con el lector. Queda en su sección |

- **Inicio es un cartel** ([287](DECISIONS/287-inicio-es-un-cartel.md)): cuánto dinero hay y dónde ([304](DECISIONS/304-la-portada-de-inicio-verde-noche.md)), Por resolver, Ten cuidado, Finko te aconseja, Tu semana y Novedades.
- **Los avisos viven en Inicio** ([284](DECISIONS/284-los-avisos-viven-en-inicio.md)). Las secciones dicen cómo va cada cosa, sin tarjetas de alerta.
- **Un consejo a la vez** ([286](DECISIONS/286-finko-te-aconseja-en-inicio.md)), con los números de la persona, "Ver por qué" y "Ahora no". Nunca recomienda un banco.
- **El + es el centro** ([293](DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md)): solo Inicio pregunta qué se anota. Hablar y leer un documento pesan igual ([324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md)).
- **El + no ofrece pagar.** Si la persona dice "pagué la luz", Finko lo marca en ese pago y no crea otro. Una factura deja su valor, sin pagarla. Única excepción: guardar y sacar del fondo, mientras sacar no exista en su sección.
- **La sección no repite el +** ([289](DECISIONS/289-la-seccion-no-repite-el-mas.md)). Solo una sección vacía lleva botón, y abre ese mismo +.

---

## 5. Cómo se ve

**Un solo estilo para todo Finko** ([301](DECISIONS/301-el-estilo-nuevo.md)): una sola letra (Onest), tarjetas blancas con sombra suave y la [barra de abajo](DECISIONS/318-la-barra-con-los-iconos-llenos.md) en verde noche. [Así se ve](relevo/estilo/README.md).

- **Portada** ([335](DECISIONS/335-arriba-sin-nombre-y-en-placa.md)): como Inicio, sin el nombre. Degradado liso y curvo abajo; a la izquierda, rótulo dorado, cifra y ojo. Sus cuadros, al borde.
- **Un color para cada parte** ([272](DECISIONS/272-un-color-para-cada-parte.md)), siempre con su nombre o ícono.
- **Las categorías:** [dibujos](DECISIONS/322-el-metal-de-los-bancos-en-los-iconos-propios.md) de metal vivo, con líneas negras.
- **Rojo** solo para lo vencido (o un logo), **ámbar** para tener cuidado, **verde** para lo que va bien.
- **Las puntas se acomodan al lugar:** juntas, redondas por fuera y en punta entre ellas. Sola, redonda; llena y con opciones, en punta abajo. En cuadrícula, todas iguales y todo al centro. En una lista, el primer ícono, como el logo; el último, su espejo.
- **Detalle** completo o sencillo, según el celular ([313](DECISIONS/313-completo-y-sencillo.md)).
- **Botones:** solo, redondo; dos juntos encajan, curvos afuera y rectos al centro. Uno lleno por vista: [esmeralda](DECISIONS/350-piezas-de-color-y-botones-que-se-aprietan.md) acepta; oro, el + (y la luz dorada, [dónde estás](DECISIONS/352-la-barra-con-relieve-y-la-placa-pareja.md)); plata deshace; cobre corrige; acero cambia; rojo elimina.
- **Pocas cajas, cifras grandes;** la ficha llena el renglón.
- **Logos** en su metal, nunca planos ([281](DECISIONS/281-el-logo-de-la-empresa.md)); en claro, con borde y sombra de su propio color ([349](DECISIONS/349-el-aviso-de-un-pago-y-los-logos-en-claro.md)). Sin logo, iniciales.
- **Las piezas se separan por color, sin línea** ([350](DECISIONS/350-piezas-de-color-y-botones-que-se-aprietan.md)), que no compite con los valores.
- **Tino:** uno por pantalla. Lo que hace cuenta de qué trata el lugar ([lista](relevo/dibujos-de-tino.md)). Sin fondo, grande y [detrás del cuadro](DECISIONS/328-tino-detras-del-cuadro.md), que hace el corte, o a ras de su línea. **Lo dibuja el usuario.**
- **No va:** vidrio borroso, brillos (salvo barra e íconos), videos, animaciones sin fin, rachas ni puntos.

---

## 6. Cómo se escribe y cómo se lee

- De tú, corto y amable. "Dinero", no "plata". Lo técnico se explica en una línea.
- Pesos así: $1.350.000. Los dólares, también en pesos.
- Letra de 16 px en lo que se lee; 13 a 15 en los apoyos. Lo que se toca mide al menos 44 px, con 8 de separación.
- **Cada dato en su línea,** sin punto final: "Debes $5.000.000". Máximo dos por ficha; el resto, al tocar.
- **Un nombre o una explicación van de corrido:** "Win+ Fútbol" no se parte.
- **Todo en una sola pantalla**, en secciones y formularios. Deslizar es el último recurso (una lista larga). Se reparte **sin apretar:** primero lo necesario; lo demás, en su ventana o en un renglón que lo diga. El botón principal siempre se ve.
- **Sin huecos.** **Un título o texto corto va centrado en su cuadro.**.
- **Lo que se toca va abajo,** cerca del pulgar, salvo que tape algo.
- **Los ejemplos cambian,** propios de su sección.
- Ninguna palabra se parte y ninguna cifra se corta. Un texto baja de renglón antes que achicarse ([ficha](contexto/telefonos.md)).
- Contraste de 4,5 a 1 en textos y 3 a 1 en gráficas. El color nunca es la única señal.
- **Se revisa siempre** en 320, 360, 393 y 430 px, letra al 130 %, claro y oscuro, y **con los casos extremos:** nombre larguísimo o sin nombre; valor exagerado, en cero, negativo y oculto; lista vacía y llena.

---

## 7. Pedirle algo a Claude Design

Se guarda primero en [`relevo/`](relevo/); su estado, en [RELEVO](RELEVO.md). Lleva:

1. El enlace del lienzo y "Lee completa la página Contexto antes de cambiar algo".
2. Qué quiere el usuario y para qué.
3. Las reglas nuevas, para "Contexto".
4. Los casos extremos, el error, el pago vencido y deshacer.
5. Cómo revisar (sección 6) y que las sumas cuadren.
6. "Borra lo que reemplaces. Actualiza Contexto. Dime en una lista qué cambia en las demás ventanas y qué se repite. Detente ahí."

**El lienzo se ordena como la app.** Cada "ventana" es **una sola página**, sin 2.1:

- **El orden:** 1 Primera impresión, 2 Inicio, 3 Registrar, 4 Día a día, 5 Fijos, 6 Deudas, 7 Límites, 8 Fondo, 9 Reservas, 10 Metas, 11 Inversión, 12 Más y el buscador, 13 Mis cuentas, 14 Movimientos, 15 Me deben, 16 Calendario, 17 Análisis, 18 Ajustes. Sistema Finko, al final.
- **Adentro, cinco filas:** Hoy; el cambio en claro; en oscuro; Tamaños (en claro); Para tocar. Cada teléfono, una vez.
- **Claro y oscuro siguen a la derecha en grupos** de máximo cinco: los niveles, lo que se abre y los casos especiales.
- **"Hoy"** es la app. Se borra al publicar.
- **Un cambio se hace en la página de su ventana,** sobre el mismo teléfono, sin crear otro. "Sigue" la aprueba con su lista de cambios.

---

## 8. Al recibir un diseño aprobado

1. Mirarlo completo, con sus casos especiales y el "Tócalo".
2. Compararlo con la app y este archivo. Decir qué contradice antes de programar.
3. Usar las piezas que ya existen. Lo nuevo entra a [DESIGN_SYSTEM](DESIGN_SYSTEM.md).
4. Escribir el ADR, con lo que se apartó del lienzo y por qué. Desde ahí manda el ADR.

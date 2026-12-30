# Cómo diseñamos Finko

> **Cómo se ve, habla y se comporta Finko.**
> Rige el **teléfono**. El computador, [DESIGN_SYSTEM](DESIGN_SYSTEM.md).
> NO contiene: qué se busca y qué se descartó ([OBJETIVO](OBJETIVO.md)), los valores exactos y las piezas (DESIGN_SYSTEM), dónde vive cada pantalla ([`contexto/`](contexto/README.md)) ni el porqué ([DECISIONS](DECISIONS/README.md)). Techo: 10 KB.
> Revisado: 2026-12-30.

---

## 1. Quién manda si algo no coincide

| Sobre... | Manda | Por qué |
|---|---|---|
| las reglas de diseño | **este archivo** | lo lee cada cuenta. "Contexto", en el lienzo, es su copia |
| una pantalla que ya está en la app | **la app y su ADR** | es lo que se usa. El lienzo se corrige |
| una pantalla aprobada que falta programar | **el lienzo** | es lo último que el usuario aprobó |
| un color, un tamaño o un espacio | **`tokens.css` y `themes.css`** | tienen pruebas de contraste |

**Para que sigan iguales:**

1. **Lo acordado se aplica en el lienzo ese día** ([cómo](relevo/lienzo-al-dia.md)).
2. Regla nueva: se escribe acá y en "Contexto" el mismo día.
3. Lo que nace en el lienzo se trae acá.
4. Si chocan, él decide.

---

## 2. Para quién

- **Los tres niveles** son la misma app ([ficha](contexto/niveles.md)). Más nivel es decidir algo más avanzado, no más datos. Nunca borra ni bloquea. **Cada texto se entiende en su nivel.**
- **En los ejemplos:** Laura, Marta, Daniel, Camilo y Elena.
- **Nada abruma:** a la vista, lo clave

---

## 3. Cómo se comporta

- **Como en la vida real.** Lo anotado se refleja donde va.
- **La persona corrige, no llena.**
- **Ayuda a decidir, no rellena.** Finko pregunta, deja escoger y muestra qué pasa con sus números.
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
- **Los avisos viven en Inicio** ([284](DECISIONS/284-los-avisos-viven-en-inicio.md)). Las secciones van sin tarjetas de alerta.
- **Un consejo a la vez** ([286](DECISIONS/286-finko-te-aconseja-en-inicio.md)), con los números de la persona, "Ver por qué" y "Ahora no". Nunca recomienda un banco.
- **El + es el centro** ([293](DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md)): solo Inicio pregunta qué se anota. Hablar y leer un documento pesan igual ([324](DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md)).
- **El + no ofrece pagar.** "Pagué la luz" marca ese pago y no crea otro. Una factura deja su valor, sin pagarla. Excepción: guardar y sacar del fondo, mientras no exista en su sección.
- **La sección no repite el +** ([289](DECISIONS/289-la-seccion-no-repite-el-mas.md)). Solo una sección vacía lleva botón: ese mismo +.

---

## 5. Cómo se ve

**Se mira antes:** el [manual de marca](marca/README.md) y el ejemplo, ["¿Dónde tienes tu dinero?"](aprobado/la-referencia.jpg). Tino grande y con gracia; paisaje de día y noche; casillas neutras, color en el logo; pocas palabras.

**Un solo estilo** ([301](DECISIONS/301-el-estilo-nuevo.md)): una sola letra (Onest; [factura](DECISIONS/347-la-factura-de-papel-termico.md), de impresora), tarjetas blancas y [barra](DECISIONS/318-la-barra-con-los-iconos-llenos.md) en verde noche.

- **Portada** ([335](DECISIONS/335-arriba-sin-nombre-y-en-placa.md)): como Inicio, sin el nombre. Degradado liso y curvo abajo: su línea dorada sube a los lados; a la izquierda, rótulo dorado, cifra y ojo. Cuadros, al borde.
- **Un color por parte** ([272](DECISIONS/272-un-color-para-cada-parte.md)), con su nombre.
- **Íconos:** [una sola familia](DECISIONS/396-una-sola-familia-de-iconos.md), sin cuadro ni líneas negras, con pocos huecos. **El color se adapta al tema. Cada uno: claro en pequeño, de Colombia y distinto a los demás.**
- **[Un color, una idea](DECISIONS/365-un-color-una-sola-idea.md).** El dorado nunca avisa. **Rojo,** vencido (o un logo); **naranja o ámbar,** cuidado; **verde,** entra o va bien, no lo que falta pagar.
- **Las puntas se acomodan al lugar:** juntas, redondas afuera y en punta entre ellas. **Un conjunto lo cierra su última pieza; todas, a la misma distancia.** Sola, redonda; con opciones, punta abajo. [En cuadrícula](DECISIONS/397-las-puntas-en-cuadricula.md): esquina, curva afuera y en la contraria; lados, dos puntas afuera; el medio, curva. En una lista, el primer ícono, como el logo; el último, espejo.
- **Avisos:** sello solo en el grande. Una casilla se hunde al escribir y va en ámbar suave al corregir.
- **Detalle** completo o sencillo, por celular ([313](DECISIONS/313-completo-y-sencillo.md)).
- **Botones:** solo, redondo; dos juntos encajan, curvos afuera y rectos al centro. Uno lleno por vista: [esmeralda](DECISIONS/350-piezas-de-color-y-botones-que-se-aprietan.md) acepta; azul noche, lo secundario; oro, el +; luz dorada, dónde estás; plata deshace; cobre corrige; acero cambia; rojo elimina. [Volver y X](DECISIONS/367-volver-y-cerrar.md).
- **[Cuentas y tarjetas](DECISIONS/372-tarjetas-con-el-aspecto-de-su-banco.md):** color de su banco.
- **Pocas cajas,** separadas por color. La cifra manda.
- **Claro:** [verde muy claro y parejo](DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md), sin gris ni negro. El papel, solo la factura.
- **Oscuro:** [cada espacio, su color](DECISIONS/392-como-te-llamas-con-paisaje.md); nunca todo de uno.
- **Todo flota:** relieve, brillo y sombra; contorno, solo foco.
- **Logos** en su metal ([281](DECISIONS/281-el-logo-de-la-empresa.md)); en claro, con borde y sombra de su propio color ([349](DECISIONS/349-el-aviso-de-un-pago-y-los-logos-en-claro.md)). O iniciales.
- **Tino:** lo último de cada ventana. Uno por pantalla, grande y [detrás del cuadro](DECISIONS/328-tino-detras-del-cuadro.md), o a ras. **Claude [lo describe](relevo/dibujos-de-tino.md) y el usuario lo dibuja.**
- **No va:** vidrio borroso, brillos (salvo barra, íconos y luz), videos, animación sin fin, rachas, puntos ni lecciones.

---

## 6. Cómo se escribe y cómo se lee

- De tú, corto y amable. "Dinero", no "plata".
- Pesos así: $1.350.000. Dólares, igual.
- Letra de 16 px; 13 a 15 en los apoyos. Lo que se toca, 44 px o más, separado 8.
- **Cada dato o frase en su línea,** sin punto final: "Debes $50.000". Máximo dos por ficha; más, al tocar.
- **Nombres, títulos y consejos, de corrido.** Si un nombre no cabe, va con otro igual.
- **Todo en una sola pantalla**, en secciones y formularios. Deslizar, solo en una lista larga. El botón principal siempre se ve.
- **Sin huecos.** Lo corto, centrado; lo largo, a la izquierda ([400](DECISIONS/400-como-se-distribuye-el-texto.md)).
- **Con una mano.** Abajo se toca, arriba se lee. **Volver, arriba a la izquierda; cerrar, a la derecha.** Las secciones, sin flecha. Deslizar a la derecha vuelve ([381](DECISIONS/381-llenar-facil-y-la-factura-al-final.md)).
- **Ejemplos** de su sección.
- **Guiar, sí; lo obvio, no.** Cada pregunta, una vez.
- **Explicar un cobro sin confundir:** qué es, cuándo pasa, quién paga, quién recibe y un ejemplo con cifras. Antes se busca qué se puede entender mal ([ejemplo](relevo/cobros-de-la-tarjeta.md)).
- Ninguna palabra se parte ni cifra se corta. Baja antes que achicarse ([ficha](contexto/telefonos.md)).
- Contraste de 7 a 1 en textos (mínimo 4,5), 3 a 1 en gráficas. Una comparación no parece botón. El color nunca va solo.
- **Se revisa** en 320, 360, 393 y 430 px, letra al 130 %, claro y oscuro, y **con los casos extremos:** nombre larguísimo o sin nombre; valor exagerado, en cero, negativo y oculto; lista vacía y llena; cada logo, ícono o dibujo, [en cada tamaño](contexto/niveles.md).

---

## 7. Pedirle algo a Claude Design

Se guarda primero en [`relevo/`](relevo/). Lleva:

1. El enlace del lienzo ([RELEVO](RELEVO.md), 3) y "Lee completa la página Contexto antes de cambiar algo".
2. Qué quiere el usuario y para qué.
3. Las reglas nuevas, para "Contexto".
4. Los casos extremos, el error, el pago vencido y deshacer.
5. Cómo revisar (sección 6) y que las sumas cuadren.
6. "Borra lo que reemplaces. Actualiza Contexto. Dime en una lista qué cambia en las demás ventanas y qué se repite. Detente ahí."

**El lienzo se ordena como la app.** Cada "ventana" es **una sola página**, sin 2.1:

- **El orden:** 1 Primera impresión, 2 Inicio, 3 Registrar, 4 Día a día, 5 Fijos, 6 Deudas, 7 Límites, 8 Fondo, 9 Reservas, 10 Metas, 11 Guardado, 12 Más y el buscador, 13 Mis cuentas, 14 Movimientos, 15 Me deben, 16 Calendario, 17 Análisis, 18 Ajustes. "Contexto", al final.
- **Una a la vez.** Hoy, la 1.
- **Adentro:** el **recorrido** en la app de hoy, cada función con su paso a paso y todos sus casos, en claro y oscuro; al final, **"Qué encontré"**. [Una sola ventana](relevo/lienzo-al-dia.md).

---

## 8. Al recibir un diseño aprobado

1. Mirar todos sus casos.
2. Compararlo con la app y este archivo. Decir qué contradice.
3. Usar las piezas que ya existen. Lo nuevo entra a [DESIGN_SYSTEM](DESIGN_SYSTEM.md).
4. Escribir el ADR, con lo que se apartó del lienzo y por qué. Desde ahí manda el ADR.

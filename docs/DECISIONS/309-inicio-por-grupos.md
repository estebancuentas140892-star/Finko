# ADR 309 - Inicio en grupos y una cosa a la vez, con el sello de cada apartado

**Estado:** Aceptada. El usuario escogió la forma, los sellos, los cuadros, los botones y la tarjeta el 2026-12-25.
**Fecha:** 2026-12-25
**Autores:** Esteban (pidió la idea y escogió entre tres). Claude Opus 5.6 (bocetos e implementación).
**Relación:** en el teléfono **sustituye** la lista única del [284](284-los-avisos-viven-en-inicio.md) (D2 y D4), los bloques "Ten cuidado" y "Novedades" del [287](287-inicio-es-un-cartel.md), la tarjeta de "Finko te aconseja" del [286](286-finko-te-aconseja-en-inicio.md) y la de "Tu semana" del [269](269-tu-semana-con-tino.md). **Cambia** el [023](023-lenguaje-de-iconografia-propio.md) en los íconos de los apartados de Inicio y, del [307](307-la-barra-con-la-moneda-dorada.md), la alternativa que dejaba esos íconos solo en la barra. **Cambia** también los botones del [301](301-el-estilo-nuevo.md), solo en esta parte de Inicio (D8). **Conserva** que los avisos viven en Inicio (284 D1), qué avisa cada cosa y qué aconseja Finko (286 D2), y los tres pasos de la semana (269). El computador y el perfil niño no cambian.

---

## Contexto

- Al abrir Inicio salía todo junto: pagos, límites, consejos, novedades y la semana. El usuario dijo que abruma, y que meter demasiado puede confundir y alejar a la persona.
- Pidió que fuera paso a paso, y poder distinguir de una mirada a qué pertenece cada cosa.
- Propuso separar en urgente, pendientes y consejos, con su color y su ícono.
- Los íconos de la barra le gustaron tanto que los quiso en los apartados.
- Al verla dibujada pidió tres cosas más: que el valor fuera el protagonista, que lo vencido se notara de una mirada y que saliera el logo del banco y no el de una tarjeta cualquiera.

## Decisión

### D1. Tres cuadros dicen cuánto hay

| Grupo | Color | Qué va |
|---|---|---|
| **Urgente** | rojo | Solo un pago vencido |
| **Pendientes** | ámbar | Lo que tiene fecha o le falta un dato: pagos de la semana, el arriendo, una inversión por vencer, una reserva atrasada, un recordatorio, un gasto sin nombre |
| **Consejos** | verde | Lo demás: límite pasado, interés muy alto, lo que se repite, si fue un gusto, gastar más de lo que entra, avances, límite cerca, fondo usado, el consejo del día, las novedades y Tu semana, en ese orden |

- Cada cuadro lleva el degradado de su color, el ícono plateado de línea gruesa y, en blanco, su nombre y cuántas cosas trae. Igual en claro y en oscuro.
- El abierto tiene su color vivo y la marca dorada de la barra. En los cerrados se apaga solo el fondo: la letra y el ícono se leen igual.
- Uno vacío no sale.
- Se abre solo el primero que tenga algo por ver.
- La primera vez, una línea dice para qué sirve cada grupo.

### D2. Debajo, una sola cosa

La tarjeta dice, en este orden:

1. **Cuándo,** en una franja pegada arriba y en días: "Venció hace 2 días", "Vence mañana", "Acordó pagarte ayer". Desde los dos meses, en meses.
   - Roja si un pago venció; ámbar en todo lo demás que tiene fecha.
   - Lo que no tiene fecha (un dato que falta, un consejo, un límite) no lleva franja.
2. **De qué se trata:** un cuadro de 46 px, el apartado en pequeño y el nombre solo ("Arriendo", "Cuota de Davivienda"). El cuadro lleva lo primero que haya:
   - el logo del banco o de la empresa, con su color;
   - el ícono de su categoría, sobre el color del apartado;
   - el sello del apartado (D3).
3. **Cuánto,** en 32 px: es lo que más se ve. Si no cabe, baja de tamaño antes de cortarse. Sin valor, el nombre crece y manda.
4. **Lo que haga falta saber,** un dato por línea.
5. **Los botones** (D8).

- "Después siguen 3 más" abre todo lo del grupo. La hoja de Pendientes cierra con el Calendario, y ofrece marcar varios pagos juntos.

### D3. El sello de cada apartado

- Un cuadro con el color de la portada del apartado y su ícono de línea gruesa y plateada, como los de la barra. Igual en claro y en oscuro.
- Va de 46 px, en la tarjeta y en las listas, cuando no hay un logo ni una categoría que mostrar (D2). El nombre del apartado sale siempre, encima.
- Los logos de bancos y empresas no cambian. El dorado dice dónde está la persona, la ventana o el grupo abierto, y marca Registrar.
- **Más y el encabezado de cada ventana** toman el mismo sello cuando le toque el turno a esa ventana. Los botones y las categorías llevarán el ícono solo, con su color, también por turnos.

### D4. "Ahora no" nunca pierde nada

| Qué se deja | Qué pasa |
|---|---|
| Algo urgente o pendiente | Pasa al final de su grupo, sigue contando y vuelve al otro día |
| Un consejo o una novedad | No vuelve en una semana |
| Un dato que falta, una inversión vencida | Calla el mes, como antes |

- Siempre sale el aviso con "Deshacer". En Inicio va arriba: abajo tapaba los botones de la cosa que sigue. Y cede su lugar: si enseguida se paga otra cosa, sale de una "Pagaste..." con su "Deshacer" (`cede`, en `ui/toast.js`).
- Al dejar o resolver lo último de un grupo se abre el siguiente. Si ya se vio todo: "Por hoy es todo", y los cuadros siguen arriba.
- Se guarda en `config.cosasDejadas` (`{ clave: día }`), sin cambiar el esquema.

### D5. En Avanzado, la que sigue y las demás

Ese nivel ve la misma tarjeta y, debajo, hasta cuatro más del grupo en renglones, con sus botones. En un renglón la fecha va bajo el nombre ("venció el viernes 18"), sin franja. Los cuadros y la hoja son los mismos.

### D6. Nada se dice dos veces

- Si el consejo del día habla del mismo límite o de los mismos avances, sale solo el consejo.
- "Todavía no podemos aconsejarte" ya no sale: sin consejo, no hay nada que contar.

### D7. Cuando no hay nada

"Estás al día" y el renglón del Calendario, con los consejos que haya.

### D8. Los botones llevan el color de su apartado

- Son dos piezas de una sola figura. **La que resuelve** va llena, con el degradado del apartado, su letra en blanco y un ícono plateado que dice qué hace: listo, ir, agregar o ver por qué.
- **"Ahora no"** y lo demás van en el tono suave del mismo color, con borde. En oscuro, el mismo color adaptado al fondo.
- Dos respuestas que valen igual ("Necesidad", "Deseo") van las dos llenas.
- Con la letra grande o textos largos, una debajo de la otra.
- Rojo, solo para lo vencido y para borrar. Lo que no es de ningún apartado va en verde noche.
- Las demás ventanas toman estos botones cuando les toque su turno.

## Lo que se apartó del boceto

| En el boceto | En la app | Por qué |
|---|---|---|
| La etiqueta era una pastilla con el color del apartado | El sello y el nombre, sin pastilla | Lo aprobado después: el sello sobre su mismo color se perdía |
| Solo se veía Daniel | Lo que dicen D4 a D7 | El boceto no traía esos casos |
| Los cuadros cerrados, opacos por completo | Solo el fondo se apaga | La letra perdía contraste |
| Pendientes, de `#b87606` a `#6a4000` | Empieza en `#a56704` | El blanco queda en 4,6 a 1; antes, en 3,7 |
| "Consejo" como apartado de la tarjeta | El apartado de verdad (Día a día, Límites) | El cuadro abierto ya dice que es un consejo; lo que faltaba era de dónde sale |
| El degradado de la franja, a 100 grados | El mismo del cuadro abierto | A lo ancho no se distinguen, y así es un solo color por grupo |
| El nombre de los cuadros, fijo | Crece con el ancho del teléfono | Cabe en 320 px con la letra al 130 % |

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Solo los tres grupos, con su lista | Al abrir uno volvía a salir todo de una vez |
| Solo una cosa a la vez, sin grupos | No se sabía cuánto faltaba ni qué tan urgente era |
| Que "Ahora no" borre un pago vencido | Se perdería lo más importante |
| Los cuadros en verde noche con el nombre dorado, o blancos con un sello redondo | El usuario escogió que cada uno llevara su color |
| El valor pequeño junto al nombre, o lo vencido con el borde rojo | Se veía tranquilo: no decía que hay que darle prioridad |
| Un ícono de tarjeta en el pago de la tarjeta | El usuario quiere ver de qué banco es |
| Todo el renglón del color de su apartado | Si todo tiene color fuerte, nada resalta |

## Consecuencias

- `ui/inicio-grupos.js` es puro: reparte y pinta. `por-resolver.js`, `inicio-cuidado.js`, `consejos.js`, `inicio-mes.js`, `semana.js` y `atencion-hoy.js` solo arman cada cosa.
- Un aviso nuevo dice de qué apartado es (`parte`) y cae en su grupo solo: rojo es Urgente, con fecha es Pendientes, lo demás es Consejos.
- Una cosa con fecha trae `cuando` (lo que dice su franja) y `titulo` (su nombre solo). Los renglones y el nombre de los botones siguen con la frase completa (`que` y `pasa`).
- Los tonos de los botones son los tokens `--fk-tono-*`, y sus íconos, `boton-*.svg`.
- Los sellos son `assets/svg/iconos/secciones/sello-*.svg`, `sello()` en `infra/icons.js` y los tokens `--fk-sello-*`. Los cuadros usan `sello-urgente`, `sello-pendientes` y `sello-consejos`, y los tokens `--fk-gru-*`.
- Salen `#panel-semana`, los bloques "Ten cuidado" y "Novedades" del teléfono, y la tarjeta del consejo.

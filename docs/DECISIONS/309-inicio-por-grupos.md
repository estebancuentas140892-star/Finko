# ADR 309 - Inicio en grupos y una cosa a la vez, con el sello de cada apartado

**Estado:** Aceptada. El usuario escogió la forma y los sellos el 2026-12-25.
**Fecha:** 2026-12-25
**Autores:** Esteban (pidió la idea y escogió entre tres). Claude Opus 5.6 (bocetos e implementación).
**Relación:** en el teléfono **sustituye** la lista única del [284](284-los-avisos-viven-en-inicio.md) (D2 y D4), los bloques "Ten cuidado" y "Novedades" del [287](287-inicio-es-un-cartel.md), la tarjeta de "Finko te aconseja" del [286](286-finko-te-aconseja-en-inicio.md) y la de "Tu semana" del [269](269-tu-semana-con-tino.md). **Cambia** el [023](023-lenguaje-de-iconografia-propio.md) en los íconos de los apartados de Inicio y, del [307](307-la-barra-con-la-moneda-dorada.md), la alternativa que dejaba esos íconos solo en la barra. **Conserva** que los avisos viven en Inicio (284 D1), qué avisa cada cosa y qué aconseja Finko (286 D2), y los tres pasos de la semana (269). El computador y el perfil niño no cambian.

---

## Contexto

- Al abrir Inicio salía todo junto: pagos, límites, consejos, novedades y la semana. El usuario dijo que abruma, y que meter demasiado puede confundir y alejar a la persona.
- Pidió que fuera paso a paso, y poder distinguir de una mirada a qué pertenece cada cosa.
- Propuso separar en urgente, pendientes y consejos, con su color y su ícono.
- Los íconos de la barra le gustaron tanto que los quiso en los apartados.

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

- Una tarjeta: de qué apartado es, qué pasa, cuánto, el botón que lo resuelve y "Ahora no".
- Con el logo de la empresa o el ícono de su categoría a la derecha, si lo tiene.
- "Después siguen 3 más" abre todo lo del grupo. La hoja de Pendientes cierra con el Calendario, y ofrece marcar varios pagos juntos.

### D3. El sello de cada apartado

- Un cuadro con el color de la portada del apartado y su ícono de línea gruesa y plateada, como los de la barra. Igual en claro y en oscuro.
- En la tarjeta va de 34 px con su nombre al lado. En una lista, en el lugar del ícono; si la fila ya trae un logo, va pequeño junto al nombre.
- Los logos de bancos y empresas no cambian. El dorado dice dónde está la persona, la ventana o el grupo abierto, y marca Registrar.
- **Más y el encabezado de cada ventana** toman el mismo sello cuando le toque el turno a esa ventana. Los botones y las categorías llevarán el ícono solo, con su color, también por turnos.

### D4. "Ahora no" nunca pierde nada

| Qué se deja | Qué pasa |
|---|---|
| Algo urgente o pendiente | Pasa al final de su grupo, sigue contando y vuelve al otro día |
| Un consejo o una novedad | No vuelve en una semana |
| Un dato que falta, una inversión vencida | Calla el mes, como antes |

- Siempre sale el aviso con "Deshacer". En Inicio va arriba: abajo tapaba los botones de la cosa que sigue.
- Al dejar o resolver lo último de un grupo se abre el siguiente. Si ya se vio todo: "Por hoy es todo", y los cuadros siguen arriba.
- Se guarda en `config.cosasDejadas` (`{ clave: día }`), sin cambiar el esquema.

### D5. En Avanzado, la lista

Ese nivel ve hasta cinco del grupo abierto, con sus botones. Los cuadros y la hoja son los mismos.

### D6. Nada se dice dos veces

- Si el consejo del día habla del mismo límite o de los mismos avances, sale solo el consejo.
- "Todavía no podemos aconsejarte" ya no sale: sin consejo, no hay nada que contar.

### D7. Cuando no hay nada

"Estás al día" y el renglón del Calendario, con los consejos que haya.

## Lo que se apartó del boceto

| En el boceto | En la app | Por qué |
|---|---|---|
| La etiqueta era una pastilla con el color del apartado | El sello y el nombre, sin pastilla | Lo aprobado después: el sello sobre su mismo color se perdía |
| Solo se veía Daniel | Lo que dicen D4 a D7 | El boceto no traía esos casos |
| Los cuadros cerrados, opacos por completo | Solo el fondo se apaga | La letra perdía contraste |
| Pendientes, de `#b87606` a `#6a4000` | Empieza en `#a56704` | El blanco queda en 4,6 a 1; antes, en 3,7 |
| El nombre de los cuadros, fijo | Crece con el ancho del teléfono | Cabe en 320 px con la letra al 130 % |

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Solo los tres grupos, con su lista | Al abrir uno volvía a salir todo de una vez |
| Solo una cosa a la vez, sin grupos | No se sabía cuánto faltaba ni qué tan urgente era |
| Que "Ahora no" borre un pago vencido | Se perdería lo más importante |
| Los cuadros en verde noche con el nombre dorado, o blancos con un sello redondo | El usuario escogió que cada uno llevara su color |
| Todo el renglón del color de su apartado | Si todo tiene color fuerte, nada resalta |

## Consecuencias

- `ui/inicio-grupos.js` es puro: reparte y pinta. `por-resolver.js`, `inicio-cuidado.js`, `consejos.js`, `inicio-mes.js`, `semana.js` y `atencion-hoy.js` solo arman cada cosa.
- Un aviso nuevo dice de qué apartado es (`parte`) y cae en su grupo solo: rojo es Urgente, con fecha es Pendientes, lo demás es Consejos.
- Los sellos son `assets/svg/iconos/secciones/sello-*.svg`, `sello()` en `infra/icons.js` y los tokens `--fk-sello-*`. Los cuadros usan `sello-urgente`, `sello-pendientes` y `sello-consejos`, y los tokens `--fk-gru-*`.
- Salen `#panel-semana`, los bloques "Ten cuidado" y "Novedades" del teléfono, y la tarjeta del consejo.

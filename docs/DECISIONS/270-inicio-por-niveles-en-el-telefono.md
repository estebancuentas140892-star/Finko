# ADR 270 - Inicio por niveles en el teléfono: una cifra, una lista y dónde está tu dinero

**Estado:** Aceptada. Etapa 1 aplicada (2026-12-22, SW v1039); faltan D8 y D9.
**Fecha:** 2026-12-22
**Autores:** pedido de la persona dueña del proyecto (una app que luzca moderna, sin repetir datos, que se entienda la primera vez); aprobó el lienzo de Claude Design. Claude Opus 5.6 (revisión del diseño e implementación).
**Relación:** solo cambia el teléfono; escritorio sigue con los ADR 057 y 070. **Sustituye en el teléfono** la pantalla del [ADR 034](034-inicio-v2.md), los bloques "Atención hoy" y "Esta semana" del [099](099-inicio-movil-hoy-en-una-lista.md) D1, D3 y D5, el saldo centrado sobre la banda del [126](126-inicio-del-adulto-en-el-telefono.md) D2 y D4 y del [152](152-inicio-rediseno-saldo-al-centro-y-pago-en-hojas.md) D1, D3, D4 y D8, las filas del [184](184-inicio-dos-fichas-en-la-banda-y-atencion-hoy-en-filas.md) D2, la hamaca colgada del saldo del [155](155-inicio-tino-descansa-en-la-hamaca.md) y del [181](181-inicio-bancos-y-efectivo-y-la-hamaca-que-cabe.md) D2 a D4, y lo de Inicio del [202](202-cada-dato-en-su-sitio.md) D2 y D9 y del [203](203-lo-esencial-en-la-fila-el-resto-en-la-factura.md) D8. **Corrige** el [230](230-niveles-de-experiencia.md) D15: "Puedes gastar" ya no cuenta el fondo, en los dos anchos. **Modifica** el [149](149-inicio-centro-de-atencion-rapida.md) D1 (el orden). **Conserva** las hojas del pago (152 D5 a D7, [153](153-inicio-control-del-pago-y-desplegable-de-cuentas.md)), los estados de una obligación ([151](151-el-estado-de-una-obligacion-se-decide-una-vez.md)), un solo Tino a la vez ([268](268-regreso-sin-regano.md), [269](269-tu-semana-con-tino.md)) y los tres niveles.

---

## Contexto

1. Inicio repetía: los pagos salían en "Atención hoy" y otra vez, en otra forma, en "Esta semana", y los gastos fijos volvían más abajo.
2. Decía cuánto hay, pero no si alcanza. Para saberlo había que restar a mano.
3. La misma pantalla servía a quien nunca ha llevado cuentas y a quien ya las domina.
4. "Puedes gastar" (ADR 230 D15) incluía el dinero del fondo de emergencia: invitaba a gastar lo guardado.

## Decisión

### D1. Una sola cuenta del dinero

`infra/inicio.js`, sin DOM, con cuatro palabras que valen en toda la pantalla: **disponible** (lo que suman las cuentas), **guardado** (el fondo, que vive dentro del saldo, ADR 020), **libre** (disponible menos guardado) y **lo que queda** (libre menos los pagos hasta fin de mes). Metas y reservas no se restan: ya salieron del saldo (ADR 145). El fondo nunca cuenta más que el dinero que hay.

### D2. Qué cifra va primero

- **Principiante:** "Puedes gastar", con un cuadro por cada día que falta, si le queda algo y hay un fijo o una deuda anotados. Si no queda, o Finko no sabe qué hay que pagar, va "Tu dinero disponible": nunca "Puedes gastar $0" ni una promesa sin datos.
- **Intermedio y Avanzado:** el disponible, partido en "Libre" y "Tu fondo", cada uno con el ancho de su parte. Sin fondo no se parte.
- Con el ojo puesto va siempre el disponible, tapado: el rótulo y los anchos tampoco dicen si alcanza.

### D3. Una lista, de aquí a fin de mes

Lo vencido y lo de hoy, cada pago con su botón ("Pagar $65.000"); después lo que viene, por día, con lo que entra, lo que te deben y lo que quieres guardar mezclado en su fecha; y al final qué queda o qué falta. La lista suma lo mismo que se descontó arriba, y eso lo cuida una prueba. Tres pagos y tres próximos a la vista; con más, "Ver y pagar los N" y una fila al Calendario. Lo del otro mes que cae en siete días va aparte, con el nombre del mes. Sin nada por pagar, "Todo al día" dentro de la lista. Principiante lee días y fechas; Avanzado, filas densas y signo.

### D4. Dónde está tu dinero

Bancos y Efectivo bajan de la banda a su propia pieza, después de los pagos y en el mismo sitio en los tres niveles. Cada uno sigue abriendo su grupo. Con una sola cuenta, la ficha lleva su nombre. Cuando arriba va "Puedes gastar", esta pieza dice el disponible.

### D5. El límite, como consejo o como barra

El límite que se pasó o está cerca deja la lista de Novedades y tiene su pieza. Principiante lo lee como consejo; los demás ven la barra con la marca del límite.

### D6. Gastos del mes, una vez

Una fila con el día a día del mes, igual a la cifra de Gastos, y su puerta. Los fijos no se repiten: ya están en la lista.

### D7. Piezas de color y formas propias

Papel de fondo y piezas con un color por significado (`--fk-pz-*`): rojo lo vencido, lavanda lo que viene, menta lo guardado y lo que va bien, girasol lo de hoy y Registrar, bosque el resultado. Esquinas desiguales (`--fk-forma-*`). El color nunca va solo: cada estado lleva ícono y palabra. Todo lo de Inicio en el teléfono vive en `styles/inicio.css`, con su capa entre `identidad` y `captura`; las reglas viejas se borraron. "Registrar" pasa a pieza girasol en toda la app del teléfono.

### D8. Si no alcanza, opciones y un plan

"Ver opciones" abre una hoja con salidas concretas para lo que falta: usar el fondo, esperar un ingreso o acordar otra fecha. Cada una dice cómo quedaría el fondo y hasta qué día hay tiempo. El plazo lo pone el primer pago que el dinero libre no cubre, en orden de fecha.

La persona guarda un plan (`config.planPagos`) y la pieza lo dice en lugar de repetir cuánto falta. El plan no mueve dinero ni guarda cifras. Vale por el mes y mientras falte; "Esperar" caduca la víspera del pago, y ahí Finko vuelve a mostrar las opciones: es el recordatorio que promete la hoja, sin depender de notificaciones.

Con el ojo puesto no hay botón ni plan: los dos dicen montos.

### D9. El fondo que no está a la mano

La primera vez que se tocan las opciones, Finko pregunta si el fondo se puede usar: hoy mismo, yendo al banco o cuando llegue una fecha (`fondoEmergencia.acceso` y `accesoHasta`, opcionales, sin migración). En los dos últimos casos, en el teléfono, **sale del disponible y de "Bancos"** y va en su propia pieza, que se toca para cambiar la respuesta. Cuando llega la fecha se vuelve a preguntar.

El día de ir al banco es el último hábil antes del pago. `infra/festivos.js` calcula los festivos (Ley 51 de 1983): no son un dato externo que se venza. El sábado no cuenta como hábil, porque no todas las oficinas abren.

### D10. Lo propio de Avanzado

Después del flujo van el patrimonio (lo que tienes y lo que debes en dos columnas del mismo alto, donde cada bloque ocupa su parte), hasta seis indicadores y cada cuenta con su porcentaje. Las cifras son las de Análisis (`calcularActivos()`, `calcularPasivos()`). Si una deuda no dice su total no se calcula a medias: una línea dice cuál falta y la abre. El límite y los gastos del mes pasan a ser indicadores, y "Tu semana" se dice en una línea. Con el ojo puesto no hay porcentajes ni columnas.

## Alternativas descartadas

- **Dejar "Puedes gastar" con el fondo adentro y advertirlo:** una advertencia no arregla una cifra que invita a gastar lo guardado.
- **Un orden distinto por nivel:** al cambiar de nivel habría que volver a buscar cada cosa. Cambia cómo se dice, no dónde está.
- **Que el plan pase el dinero del fondo a los pagos:** Finko no mueve dinero, y anotarlo antes de que pase dejaría saldos falsos.
- **Preguntar dónde está el fondo al crearlo:** es una pregunta más para algo que quizá nunca haga falta.
- **Seguir corrigiendo las reglas viejas en `identidad.css`:** eran cerca de 150, repartidas en tres archivos y pisándose entre sí.

## Consecuencias

- **Una cifra que la persona ya veía cambia:** en Principiante, "Puedes gastar" baja lo que tenga en el fondo. Y quien responda que su fondo no está a la mano ve bajar su disponible en el teléfono; el computador sigue mostrando el total, porque su Inicio todavía no se rediseña.
- Con la app nueva hay dos aspectos a la vez en el teléfono: Inicio con piezas y el resto con el anterior, hasta que lleguen sus diseños.
- `ui/hamaca.js` queda sin uso; borrarlo con sus pruebas espera confirmación.

# Ficha de contexto: Por resolver

> Revisado: 2026-12-28.

> Lo que hay para hoy en Inicio, en el celular: tres grupos y una cosa a la vez ([ADR 309](../DECISIONS/309-inicio-por-grupos.md)). Junta los avisos y los pendientes ([ADR 284](../DECISIONS/284-los-avisos-viven-en-inicio.md)).
>
> **Qué NO buscar acá:** el resto de Inicio y el computador ([`inicio.md`](inicio.md)); el motor de avisos y sus interruptores ([ADR 066](../DECISIONS/066-motor-unico-de-avisos.md)).

- **Objetivo**       : que la persona sepa en Inicio qué debe pagar o decidir, sin entrar a cada sección.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px).
- **Verificado contra**: ASP.3 (2026-12-28, SW v1166).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Los grupos, la tarjeta, la lista y la hoja | `modules/ui/inicio-grupos.js` | puro: `enGrupos()` reparte; `htmlGrupos()`, `htmlCosa()` y `htmlTodos()` pintan. Qué trae una cosa: `Cosa`, arriba del archivo |
| Lo pendiente, su orden y sus frases | `modules/ui/por-resolver.js` | `pendientesDeInicio()` devuelve `lista` y `consejos`; aquí viven la hoja `#modal-resolver`, abrir un grupo y "Ahora no" |
| Lo que conviene vigilar | `modules/ui/inicio-cuidado.js` (`cuidadosDeHoy()`) | por vencer y reserva atrasada, a Pendientes; lo demás, a Consejos |
| El consejo, Tu semana y las novedades | `consejos.js` (`cosaDelConsejo()`), `semana.js` (`cosaDeLaSemana()`), `atencion-hoy.js` (`cosasDeNovedades()`) | cada uno arma su cosa |
| La franja que dice cuándo | `cuando` en cada cosa; `franjaDe()` y `haceCuanto()` en `por-resolver.js` | roja si `tono` es `rojo`; ámbar en lo demás. Con ella va `titulo`, el nombre solo |
| El cuadro de cada cosa | `dibujo` (`tejaDePago()`, `logoDeEntidad()`, `iconoCategoria()`) o `sello()`; `styles/ubicarse.css` | logo, categoría sobre `--fk-sello-*` o `sello-*.svg` |
| La sección de cada cosa | `_esquina()` en `inicio-grupos.js`, filo en `por-resolver.css` | color e ícono; el nombre, solo para lectores ([345](../DECISIONS/345-la-tarjeta-de-un-pago.md)) |
| El valor, al lado o debajo | `LETRAS_CON_VALOR` en `inicio-grupos.js` | el nombre nunca se parte para hacerle campo |
| Los botones | `_boton()` en `inicio-grupos.js`, `.res-boton` | tokens `--fk-tono-*`; `hace` dice qué ícono lleva el lleno |
| De dónde salen los datos | `modules/ui/atencion-hoy.js` | `_deAhora()` junta los datos y `renderAtencionHoy()` pinta |
| "Calendario": al final de Pendientes o cuando no queda nada | `modules/ui/inicio-mes.js` | `htmlCalendario()` ([ADR 301](../DECISIONS/301-el-estilo-nuevo.md) D4) |
| Lo que va debajo de "Puedes gastar" o "Te faltan", y el plan | `modules/ui/inicio-mes.js` (`htmlPortada()`, `htmlPlan()`) | van en la portada, en `#panel-falta`: no son de la lista ([314](../DECISIONS/314-puedes-gastar-en-grande.md)) |
| "Usaste $X de tu fondo" | `modules/ui/inicio-mes.js` (`cosaDelFondoUsado()`) | sale si las cuentas tienen menos que el fondo marcado |
| "No se guardó el pago" | `modules/ui/pago-sin-guardar.js`, `modules/infra/guardado.js` | `quedoElPago()` después de pagar: si no cupo, deshace y lo dice ([377](../DECISIONS/377-los-tres-casos-de-inicio.md) D1) |
| "¿Todavía tienes eso?" y "¿Cuánto tienes hoy?" | `modules/ui/regreso.js` (`cosaDelRegreso()`, `htmlCuantoTienes()`) | cuándo sale: `tipoDeRegreso()` en `infra/regreso.js` |
| "¿Gastaste algo hoy?" | `modules/ui/inicio-mes.js` (`htmlAnotaHoy()`) | sin fijos ni deudas, en lugar del Calendario |
| Los datos que faltan | `modules/ui/recibo-fijo.js` (`fijo-dato`), `recibo-deuda.js` (`deuda-dato`) | abren la ficha en el dato que falta |
| Lo que se dejó | `config.cosasDejadas` | `{ clave: día }`: lo pendiente, hasta mañana; un consejo, una semana |
| Lo que se dejó para otro mes | `config.dejadoEsteMes` | `{ clave: 'YYYY-MM' }`: datos que faltan e inversión vencida |
| La inversión que ya venció | `modules/infra/avisos.js` (`_deInversiones()`), `modules/ui/atencion-hoy.js` (`pendientesDeGrupo()`) | "Revisar" abre su ficha; "Ahora no" la deja para el mes siguiente. |
| El arriendo | `modules/ui/por-resolver.js` (`pendientesDelArriendo()`, `htmlOtroValor()`, `htmlHojaContrato()`), `modules/infra/arriendo.js` | [ADR 297](../DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md); el IPC del año, a mano en `constants.js` |
| Estilos | `styles/por-resolver.css` y la sección 5 de `styles/aspecto.css` | cuadros `.gru-*`, tokens `--fk-gru-*`; en la hoja y en Avanzado, `.res-fila` |

**Reglas**

- Un aviso nuevo entra acá con su `parte`, nunca en su sección: rojo es Urgente, con fecha o sin un dato es Pendientes y lo demás es Consejos. La fila de la sección dice el estado ("Venció el viernes 18"), sin pedir nada.
- El orden de cada grupo es el de la lista que lo arma, y rojo es solo para lo vencido.
- El último botón de una cosa es el que la resuelve: va lleno y con ícono.
- Un botón que deja la cosa lleva `salta: true`. Sin él, la tarjeta pone "Ahora no" sola.
- Cada dato en su línea y sin punto final: `htmlEnLineas()`.
- Los pagos de la lista y los del Calendario salen de la misma cuenta (`pagosDeInicio()`): si se toca una, la otra también.
- "Te faltan" lee `minimo`, no `queda`: ya cuenta lo que llega antes ([ADR 302](../DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)). Si un ingreso lo cubre, lo dice la frase bajo la cifra.
- La hoja se cierra sola cuando se toca algo que abre otra pantalla; las acciones propias empiezan por `resolver-`.
- Con el ojo cerrado se tapan todos los montos, también los que van dentro de una frase.
- El arriendo espera mientras haya un pago anterior a su fecha sin hacer: ese va primero y con su valor. Sin el IPC del año, dice que lo espera; nunca usa el del año anterior.

**Pendiente**

- Pagar desde el Calendario y anotar desde el + no comprueban si cupo (ADR 377).
- El ícono de Deudas (`trending-down`) es provisional.
- Sin lugar en Inicio todavía, siguen en su sección: ver Consecuencias del ADR 287.
- Verlo en un iPhone y un Android reales, y con lector de pantalla.

**Cambios realizados**

- 2026-12-22 INI.11 (ADR 284): la lista, la hoja y el Calendario; salen los avisos repetidos de las secciones.
- 2026-12-23 MEJ.6c ([ADR 292](../DECISIONS/292-tus-recordatorios.md)): tus recordatorios entran con los demás avisos, con "Ver" al Calendario.
- 2026-12-23 ([ADR 295](../DECISIONS/295-errores-pequenos-de-la-revision.md) D7): el aviso de la copia abre "Guardar una copia"; "cuál deuda pagar primero" solo con más de una.
- 2026-12-24 ARR.1 ([ADR 297](../DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md)): cuánto puede subir el arriendo, el que se paga y el que se cobra, y el mes del contrato como dato que falta.
- 2026-12-24 BUG-041 (ADR 302): "Te faltan" cuenta el ingreso que llega antes del pago.
- 2026-12-24 ASP.2 (ADR 301): "Te faltan" sube a la portada, Calendario pasa a ser el último renglón y un CDT sin fecha es un dato que falta.
- 2026-12-25 BUG-047: entra la inversión que ya venció.
- 2026-12-25 INI.14 (ADR 309): tres grupos, una cosa a la vez, la franja que dice cuándo, el valor en grande, los sellos y los botones con el color de su apartado. Entran el consejo, "Ten cuidado", Novedades y Tu semana.
- 2026-12-27 INI.16 (ADR 345): la sección se dice con color e ícono, y el nombre va de corrido.
- 2026-12-28 ASP.3 (ADR 377): el pago que no se guardó, "¿Todavía tienes eso?" y "¿Gastaste algo hoy?".

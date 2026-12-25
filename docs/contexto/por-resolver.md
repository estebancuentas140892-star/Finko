# Ficha de contexto: Por resolver

> Revisado: 2026-12-25.

> La lista de Inicio en el celular que junta avisos y pendientes ([ADR 284](../DECISIONS/284-los-avisos-viven-en-inicio.md)).
>
> **Qué NO buscar acá:** el resto de Inicio y el computador ([`inicio.md`](inicio.md)); el motor de avisos y sus interruptores ([ADR 066](../DECISIONS/066-motor-unico-de-avisos.md)).

- **Objetivo**       : que la persona sepa en Inicio qué debe pagar o decidir, sin entrar a cada sección.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px).
- **Verificado contra**: BUG-047 (2026-12-25, SW v1085).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| La lista, el orden y sus frases | `modules/ui/por-resolver.js` | puro, salvo la hoja `#modal-resolver` y "Ahora no" |
| De dónde salen los datos | `modules/ui/atencion-hoy.js` | `_deAhora()` junta los datos y `renderAtencionHoy()` pinta |
| El último renglón, "Calendario" | `modules/ui/inicio-mes.js` | `htmlCalendario()` ([ADR 301](../DECISIONS/301-el-estilo-nuevo.md) D4) |
| "Te faltan", el plan y el fondo aparte | `modules/ui/inicio-mes.js` (`htmlFalta()`, `htmlPlan()`, `htmlFondoAparte()`) | van en la portada, en `#panel-falta`: no son de la lista (301 D3) |
| "Usaste $X de tu fondo" | `modules/ui/inicio-mes.js` (`htmlUsado()`) | sale si las cuentas tienen menos que el fondo marcado |
| Los datos que faltan | `modules/ui/recibo-fijo.js` (`fijo-dato`), `recibo-deuda.js` (`deuda-dato`) | abren la ficha en el dato que falta |
| Lo que se dejó para otro mes | `config.dejadoEsteMes` | `{ clave: 'YYYY-MM' }` |
| La inversión que ya venció | `modules/infra/avisos.js` (`_deInversiones()`), `modules/ui/atencion-hoy.js` (`pendientesDeGrupo()`) | "Revisar" abre su ficha; "Ahora no" la deja para el mes siguiente. La que está por vencer va en "Ten cuidado" |
| El arriendo | `modules/ui/por-resolver.js` (`pendientesDelArriendo()`, `htmlOtroValor()`, `htmlHojaContrato()`), `modules/infra/arriendo.js` | [ADR 297](../DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md); el IPC del año, a mano en `constants.js` |
| Estilos | `styles/por-resolver.css` y la sección 5 de `styles/aspecto.css` | los renglones son `.ini-renglones` con `.ini-icono` |

**Reglas**

- Un aviso nuevo que pide pagar o decidir entra acá; si solo hay que vigilarlo, en "Ten cuidado" (`ui/inicio-cuidado.js`, ADR 287). Nunca en su sección. La fila de la sección dice el estado ("Venció el viernes 18"), sin pedir nada.
- El orden vive en un solo sitio, y rojo es solo para lo vencido. Lo primero va en su tarjeta; lo demás comparte otra, hasta tres renglones.
- Cada dato en su línea y sin punto final: `htmlEnLineas()`.
- Los pagos de la lista y los del Calendario salen de la misma cuenta (`pagosDeInicio()`): si se toca una, la otra también.
- "Te faltan" lee `minimo`, no `queda`: ya cuenta lo que llega antes ([ADR 302](../DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)). Si un ingreso lo cubre, lo dice la frase bajo la cifra.
- La hoja se cierra sola cuando se toca algo que abre otra pantalla; las acciones propias empiezan por `resolver-`.
- Con el ojo cerrado se tapan todos los montos, también los que van dentro de una frase.
- El arriendo espera mientras haya un pago anterior a su fecha sin hacer: ese va primero y con su valor. Sin el IPC del año, dice que lo espera; nunca usa el del año anterior.

**Pendiente**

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

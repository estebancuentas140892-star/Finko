# Registro de errores

> Revisado: 2027-01-02 (el último: un aviso sin color en el computador).

**Para qué sirve este archivo**

- Guarda los errores **verificados** contra el código: archivo, función y línea.
- Una sospecha sin verificar no va aquí: es una tarjeta de investigación en [`BOARD.md`](BOARD.md).
- Al solucionar un error, se **borra** de aquí y el arreglo queda en el [`CHANGELOG.md`](CHANGELOG.md) con su ID.

**Error que se repite: fechas fijas en los tests**

- **Síntoma:** un test se pone rojo según el día en que se corre, casi siempre a principio de mes.
- **Causa:** fechas escritas a mano, o un día calculado con `% 28`.
- **Regla:** derivar las fechas del reloj y **fijar el reloj** (`vi.setSystemTime`) cuando el test mide una distancia exacta.
- Ha pasado 5 veces (3 el 2026-08-01 y 2 el 2026-10-16).

---

## Cómo registrar un error

```markdown
### BUG-NNN - <título corto>
- Estado    : pendiente | en proceso | solucionado
- Prioridad : alta | media | baja
- Problema  : qué se ve mal, con pasos para reproducirlo
- Causa     : causa raíz, si ya se identificó (si no, "sin investigar")
- Archivo   : ruta completa desde la raíz del proyecto
- Función   : función, componente o módulo afectado
- Líneas    : rango aproximado
- Secciones : secciones de la app afectadas
```

- Numerar `BUG-001`, `BUG-002`... de forma consecutiva.
- No reutilizar un número aunque su error se haya borrado. El último usado es `BUG-074`.

---

## Pendientes

Vistos en la app con datos inventados y confirmados en el código el 2026-12-23 (revisión como tres personas). Ninguno tiene dueño: Esteban elige cuáles se hacen y en qué orden.

### BUG-052 - El plan de deudas cree que la cuota de la tarjeta sube para siempre
- Estado    : pendiente
- Prioridad : media
- Problema  : una compra a cuotas sube la cuota de la tarjeta, y el plan promete terminar antes de lo real. Era la segunda parte del BUG-043; va con el diseño nuevo de la tarjeta.
- Causa     : el plan toma `cuotaMensual` de hoy para todos los meses, sin ver cuándo termina cada compra.
- Archivo   : `modules/dominio/compromisos/logic/estrategia.js`, `motor-deudas.js` y `deudas-plan.js`, en la misma carpeta
- Función   : `simularPagoDeuda()` y las que le pasan `cuotaMensual`
- Líneas    : 33, 81-101 y 53
- Secciones : Deudas

### BUG-060 - "Tarjeta Davivienda, 800 mil" en el + de Deudas se guarda como un crédito
- Estado    : pendiente
- Prioridad : media
- Problema  : en el + de Deudas, una tarjeta dicha con su valor queda como crédito de un banco, así que no sirve para pagar con ella ni avisa si ya está. En Inicio, "debo 800 mil de la tarjeta" va bien. Va con el diseño nuevo de la tarjeta.
- Causa     : sin "debo" no se reconoce como tarjeta, y queda "Libre inversión".
- Archivo   : `modules/dominio/documentos/apartado.js`
- Función   : `apartadoDelDictado()`, `categoria` de la deuda
- Líneas    : 537-539
- Secciones : Anotar, Deudas

### BUG-065 - "Saqué 100 mil de la meta" se entiende como un retiro del cajero
- Estado    : pendiente
- Prioridad : baja
- Problema  : sacar de una meta, una reserva, una inversión o un fondo de afuera (pensiones, empleados), dicho con una frase, propone pasar el dinero de una cuenta a Efectivo. Se ve antes de guardar.
- Causa     : `_RETIRO` calza con "saqué" sin mirar de dónde, y esas partes no tienen un formulario para sacar.
- Archivo   : `modules/dominio/documentos/entender.js`
- Función   : `otraParteDicha()`
- Líneas    : 258-300
- Secciones : Anotar, Ahorro. Va con el diseño nuevo de Ahorro, que dibuja cómo se saca

### BUG-068 - En el computador, un nombre larguísimo se aprieta o se corta
- Estado    : pendiente
- Prioridad : baja
- Problema  : a 1280 px, con un nombre de 60 letras y 12 cifras, en Me deben el nombre queda en una columna de 27 px. En Calendario se corta el nombre del pago y la línea de arriba. En "Lo que tienes que pagar", de Inicio, lleva puntos.
- Causa     : la fila de Me deben no baja sus botones de renglón (`.list-item__body` con `min-width: 0`), y los otros van con `nowrap` y puntos.
- Archivo   : `styles/components/atoms.css`, `styles/components/config.css`, `styles/components/domain.css`
- Función   : `.list-item__body`, `.cal-detail__name`, `.hero-agenda__linea`, `.prioridades-card__name`
- Líneas    : 148; 1162 y 1530; 3212
- Secciones : Me deben, Calendario e Inicio, solo en el computador. Va con su diseño

### BUG-069 - "Solo informativo" sale sin nada debajo en Mis cuentas
- Estado    : pendiente
- Prioridad : baja
- Problema  : en el teléfono, al final de Mis cuentas, el título "Solo informativo" queda solo. Se ve con tres cuentas y una tarjeta de crédito, sin 4x1000 del mes.
- Causa     : sin investigar. La regla que lo esconde pregunta si hay tarjetas, y ahora las tarjetas salen arriba (ADR 372).
- Archivo   : `styles/components/domain.css`, `index.html`
- Función   : `.tesoreria-informativo:not(:has(...))`
- Líneas    : 2497 y 1334
- Secciones : Mis cuentas

### BUG-071 - Una cuenta corriente de un banco fuera de la lista no se puede marcar como corriente
- Estado    : pendiente
- Prioridad : media
- Problema  : en Mis cuentas, al crear una cuenta con "Otro" banco solo se puede escoger "Ahorros" u "Otro". Una corriente queda como "Otro", y Finko pregunta si es exenta del 4x1000. Si la persona dice que sí, no se lo descuenta, y una corriente sí lo paga.
- Causa     : `TIPOS_POR_CLASE.otro` no trae "Corriente". Arreglo: agregarlo. Va con el diseño nuevo de Mis cuentas.
- Archivo   : `modules/core/constants.js`
- Función   : `TIPOS_POR_CLASE`
- Líneas    : 570
- Secciones : Mis cuentas

### BUG-072 - En Gasté, lo que se debe en la tarjeta se sale de su cuadro
- Estado    : pendiente, se va con el formulario nuevo
- Prioridad : baja
- Problema  : en "¿Con qué pagaste?", a 320 px, "Debes $1.450.000" no cabe en el cuadro de la tarjeta y se lee "Debes $1.450.0". A 393 px se ve completo.
- Causa     : `small` con `nowrap` en un cuadro de media pantalla. No se corrige: la conversación del PR 281 reemplaza esta ventana, con cada cuenta a lo ancho. Al programarla, mirar una tarjeta con deuda a 320 px.
- Archivo   : `styles/tres-preguntas.css`
- Función   : `.preg-rejilla--cuentas small`
- Líneas    : 84
- Secciones : Registrar

### BUG-073 - En alto contraste, la barra de abajo queda transparente
- Estado    : pendiente, se corrige con la barra nueva
- Prioridad : media
- Problema  : con los colores de alto contraste del celular, los botones de la barra quedan escritos encima de lo que hay detrás y no se leen.
- Causa     : el fondo de la barra es solo un degradado, y ese modo lo quita. Arreglo: `background: Canvas` y un borde, ya en `docs/relevo/barra-de-abajo/barra.css`.
- Archivo   : `styles/aspecto.css`
- Función   : `.sidebar`, en el teléfono
- Líneas    : 436-449
- Secciones : todas

### BUG-074 - En el computador, "Tus pagos suman más que tu dinero libre" no se resalta
- Estado    : pendiente
- Prioridad : baja
- Problema  : en Inicio, ese aviso sale del mismo color que los demás textos, sin nada que lo distinga.
- Causa     : el código pone `hero-inicio__libre-t--falta` y el estilo esperaba `hero-inicio__libre--falta`, que nunca se ponía. Ese estilo suelto salió con la limpieza.
- Archivo   : `modules/infra/render.js`
- Función   : `_libreEscritorio()`
- Líneas    : 166
- Secciones : Inicio, computador

# Ficha de contexto: "Llenar a mano" (el + en el teléfono)

> Revisado: 2026-12-23.

> El formulario único del botón central ([ADR 288](../DECISIONS/288-un-solo-formulario-desde-el-mas.md)).
>
> **Qué NO buscar acá:** contar algo por voz, foto o mensaje ([`anotar.md`](anotar.md)); los formularios del computador (la ficha de cada sección).

- **Objetivo**       : llenar cualquier cosa de Finko con el mismo orden y sin datos de más.
- **Estado actual**  : los doce tipos y sus cinco segundas opciones (abono, sacar del fondo, dinero para una meta o reserva, me pagaron), en el teléfono. En Día a día, Fijos, Deudas y Límites el + pregunta antes lo de esa sección.
- **Verificado contra**: MANO.2 (2026-12-23, SW v1064).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Qué se puede llenar | `modules/ui/mano-tipos.js` | puro: `FORMULARIOS`, `GRUPOS`, `sugeridoEn(lugar)`. Los tipos se llaman como en `anotar-tipos.js` |
| Lo que pregunta cada sección | `modules/ui/mano-opciones.js` | puro: `LUGARES` (título, ejemplos, formas), `htmlOpciones()`, `esDeOtroLugar()`. Lo pintan `anotar.js` y `mano.js` |
| ¿Ya te llegó? | `modules/ui/ingresos-por-llegar.js` | los ingresos con `porConfirmar`, en "Por resolver" |
| Las cuentas | `modules/ui/mano-datos.js` | puro: `falta()`, `aviso()`, `detalle()`, `comoQueda()`, `loQueQueda()` al cambiar de tipo, `deLaAnotacion()` desde una frase |
| Guardar | `modules/ui/mano-guardar.js` | `guardarLoDeMano()` y `sumarALaDeuda()`: devuelven `parte`, `ver` y `deshacer` |
| El HTML | `modules/ui/mano-vista.js`, `styles/mano.css` | reusa las fichas y las hojas chicas de `anotar-vista.js` |
| La pantalla | `modules/ui/mano.js` | `_m` es lo que se llena, `_p` cómo está la pantalla, `HOJAS` las hojas chicas |
| El color | `styles/aspecto.css`, sección 10 | `--fk-portada-<parte>-1/-2` según `data-parte` |
| Dónde se toca el + | `modules/ui/anotar-puerta.js` | `_lugar()`; Fijos y Deudas comparten sección |

**Riesgos**

- `#modal-mano` no lleva `<form>`: `hojas.js` preguntaría "¿Salir sin guardar?", y aquí queda un borrador.
- Mientras se escribe solo se pintan `#mano-si`, las fichas y el pie. Repintar el campo cierra el teclado.
- El HTML de `detalle()` y `comoQueda()` ya sale escapado; el de `aviso()` se escapa en la vista.
- `falta()` y `aviso()` se revisan antes de guardar: `guardarLoDeMano()` no valida.
- `categoriaDicha`, `bancoDicho` y `repiteDicho` marcan lo que eligió la persona: sin ellas, el nombre lo vuelve a decidir.
- Los botones de `mano-opciones.js` los conecta `conectarMano()`: quien los pinte la llama antes.
- `claseDicha` y `cambiaDicho` hacen lo mismo con la clase de un pago fijo y "Cambia cada vez".
- `_nombreCompleto()` no repinta: corre en un `change`, justo antes del toque que sacó a la persona del campo. `nombreCorto` recuerda lo que ya se completó.

**Cambios pendientes**: "Apunte rápido" en Inicio y la tarjeta de crédito como medio de pago; "Ingreso fijo" y "Agregar cuenta" siguen en Mis cuentas hasta su rediseño; probar en un iPhone y un Android reales.

**Cambios realizados**

- 2026-12-23 MANO.1: la pantalla, desde el + (detalle en CHANGELOG).
- 2026-12-23 MANO.1b: las secciones no repiten el +; vacías, su botón lo abre (`registrar-segun-seccion`).
- 2026-12-23 LIM.3: el límite llega con su valor y se puede cambiar (`cambiaSuLimite()`); "Solo una parte" abre el formulario anterior ([ADR 290](../DECISIONS/290-limites-dice-cuanto-queda.md)).
- 2026-12-23 MANO.2: el + según la sección y los datos que faltaban ([ADR 292](../DECISIONS/292-el-mas-segun-la-seccion.md)).
- 2026-12-23 MK.7: el nombre corto de un servicio se completa ([ADR 291](../DECISIONS/291-el-servicio-por-su-nombre-corto.md)).

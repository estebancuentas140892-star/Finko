# Ficha de contexto: "Llenar a mano" y "Apunte rápido" (el + en el teléfono)

> Revisado: 2026-12-29.

> El formulario único del botón central ([ADR 288](../DECISIONS/288-un-solo-formulario-desde-el-mas.md)) y su versión corta, la de Inicio ([ADR 293](../DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md) D6 a D8).
>
> **Qué NO buscar acá:** contar algo por voz, foto o mensaje ([`anotar.md`](anotar.md)); los formularios del computador (la ficha de cada sección).

- **Objetivo**       : llenar cualquier cosa de Finko con el mismo orden y sin datos de más.
- **Estado actual**  : los doce tipos, en el teléfono, solo para registrar lo nuevo. Nada paga ni aporta a lo que ya existe, salvo sacar del fondo ([ADR 298](../DECISIONS/298-el-mas-solo-registra.md)). `pago-fijo`, `abono` y `me-pagaron` siguen: llegan de una frase o de la sección. "Apunte rápido" (así se llama en el código; en pantalla empieza por "¿Qué quieres anotar?" y "Cuéntame tu gasto", [ADR 381](../DECISIONS/381-llenar-facil-y-la-factura-al-final.md)) abre con el + de Inicio, de Día a día y de donde no se anota nada propio ([ADR 324](../DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md)).
- **Verificado contra**: MANO.11 (2026-12-29, SW v1179).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Qué se puede llenar | `modules/ui/mano-tipos.js` | puro: `FORMULARIOS`, `GRUPOS`, `sugeridoEn(lugar)`. Los tipos se llaman como en `anotar-tipos.js`; `de` dice dentro de cuál se muestra uno que no se ofrece |
| Las cuentas | `modules/ui/mano-datos.js` | puro: `falta()`, `aviso()`, `detalle()`, `comoQueda()`, `loQueQueda()` al cambiar de tipo, `deLaAnotacion()` desde una frase |
| Guardar | `modules/ui/mano-guardar.js` | `guardarLoDeMano()` y `sumarALaDeuda()`: devuelven `parte`, `ver` y `deshacer` |
| El HTML | `modules/ui/mano-vista.js`, `styles/mano.css` | reusa las fichas y las hojas chicas de `anotar-vista.js` |
| La pantalla | `modules/ui/mano.js` | `_m` es lo que se llena, `_p` cómo está la pantalla, `HOJAS` las hojas chicas |
| "Apunte rápido" | `modules/ui/apunte.js`, `styles/apunte.css` | la misma pantalla con `_p.rapido`: palabras y piezas propias en `apunte.js`; lo que se mueve, en el bloque "APUNTE RÁPIDO" de `mano.js` |
| Cómo empieza | `modules/ui/entrada.js`, `styles/entrada.css` | puro, salvo `acomodarTino()`: qué se anota y cómo. `_p.pantalla` es `que` o `como`; la mueven `_entrar()` y `_volverUnPaso()` en `mano.js` |
| Gasté y Recibí, como un chat | `modules/ui/tres-preguntas.js`, `styles/tres-preguntas.css` | puro: la pregunta, lo ya dicho y sus opciones. Los pasos: `EN_QUE`, `CUANTO`, `CON_QUE`, `CUANDO`, `POR_QUE` y `MAS`; `seSalta()` quita las que no van; `sinResponder()` dice cuál sigue. Las palabras de cada tipo, en `_DE`; `conPreguntas()` dice cuáles van |
| La factura con su sello | `modules/ui/factura-sellada.js`, `styles/factura-sellada.css` | `abrirFactura(id)`: recién anotado (la llama `quedo-en.js`) o al tocar un gasto (`gasto-detalle`, en `recibo-gasto.js`) o un ingreso (`ingreso-detalle`). Lo que cambia entre los dos, en `_DE` |
| La factura que se llena, en los otros tipos | `modules/ui/factura-viva.js`, `styles/factura-viva.css` | puro: renglones, lo que falta y el papel ([ADR 326](../DECISIONS/326-la-factura-se-va-llenando.md) y [347](../DECISIONS/347-la-factura-de-papel-termico.md)). Qué lleva cada una lo dice `datosDeLaFactura()`: la de `apunte.js` y la de `anotar-vista.js` |
| Las formas de contarlo | `modules/ui/formas.js` | puro: `htmlFormas()`, en el + y en Inicio recién llegado (`registrar-forma`) |
| Leer una frase | `modules/ui/lo-dicho.js` | `leerFrase()`, la misma de "¿Qué anotamos?" |
| "Quedó en ..." | `modules/ui/quedo-en.js` | el aviso de todo lo guardado desde el +; `otro` cambia "Ver" por "Anotar otro" |
| El color | `styles/aspecto.css`, sección 10 | `--fk-portada-<parte>-1/-2` según `data-parte` |
| Dónde se toca el + | `modules/ui/anotar-puerta.js` | `_lugar()`; Fijos y Deudas comparten sección |

**Riesgos**

- `#modal-mano` no lleva `<form>`: `hojas.js` preguntaría "¿Salir sin guardar?", y aquí queda un borrador.
- Mientras se escribe solo se pintan `#mano-si`, las fichas y el pie. Repintar el campo cierra el teclado.
- Un dato con `valor` es renglón; sin él, botón. El código de barras lo esconde el CSS (`:has`) mientras quede un campo vacío o un `data-necesario`.
- En `que` y `como` el formulario queda vacío y escondido detrás de `#mano-entrada`: lo que se lleva está en `_m`, y volver no lo pierde.
- Un paso que cambia de color llama a `pedirFranja()`: sin eso, la franja de la hora se queda con el anterior.
- `_pintarFichas()` no repinta si nada cambió: cortaría el resalte de lo que acaba de entrar.
- `#modal-factura` va después de `#modal-dia` en `index.html`: se abre encima. En `botones-y-ventanas.css` y `claro.css`, `.fsel` está en los `:not()`: sin eso, la ventana sale clara.
- Escoger una categoría pasa sola a "¿Con qué pagaste?"; las pruebas usan `helpers/registrar.js`.
- El HTML de `detalle()` y `comoQueda()` ya sale escapado; el de `aviso()` se escapa en la vista.
- `falta()` y `aviso()` se revisan antes de guardar: `guardarLoDeMano()` no valida.
- `categoriaDicha`, `bancoDicho` y `repiteDicho` marcan lo que eligió la persona: sin ellas, el nombre lo vuelve a decidir.
- En "Apunte rápido" lo que se guarda es `_loQueSeGuarda()`, no `_m`: si `_p.parece` trae otra cosa ("Pagué la luz"), es esa. `_pensar()` lo recalcula al escribir el nombre o el valor y al pintar.
- El valor escrito a mano gana al de la frase: `montoDicho` recuerda cuál vino de ella.
- `_p.escribe` separa los dos momentos: con las formas a la vista o escribiendo (`data-escribe`). `_empezarAEscribir()` corre en el `focusin` y no repinta el campo tocado, o se perdería el foco.
- Un retiro no es un tipo: es `transferir` con `destinoId` en Efectivo (`_esRetiro()`). Cambiar a Transferencia le busca otro destino.
- El teclado de Finko se monta de nuevo en cada `_pintar()`, porque el campo del valor es otro.
- Una cuenta que no existe va como `nueva:Nombre` en `destinoId`: se lee con `destinoDe()`, nunca con `cuentaDe()`.
- `conCual` con `cuentaId: null` es "pagó con una de sus tarjetas y no dijo cuál" (BUG-057): `falta()` lo pide. `undefined` sigue siendo "no dijo nada", y ahí va la cuenta de siempre.
- `_nombreCompleto()` no repinta: corre en un `change`, justo antes del toque que sacó a la persona del campo. `nombreCorto` recuerda lo que ya se completó.

**Cambios pendientes**: MANO.2, lo que falta para quitar los últimos "Agregar" (tabla en el [ADR 289](../DECISIONS/289-la-seccion-no-repite-el-mas.md) D3); probar en un iPhone y un Android reales.

**Cambios realizados**

- 2026-12-23 MANO.1: la pantalla, desde el + (detalle en CHANGELOG).
- 2026-12-23 MANO.1b: las secciones no repiten el +; vacías, su botón lo abre (`registrar-segun-seccion`).
- 2026-12-23 LIM.3: el límite llega con su valor y se puede cambiar (`cambiaSuLimite()`); "Solo una parte" abre el formulario anterior ([ADR 290](../DECISIONS/290-limites-dice-cuanto-queda.md)).
- 2026-12-23 MANO.3: clases por tipo, el límite de una parte dentro del formulario y "Quedó en ..." en todo ([ADR 293](../DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md)).
- 2026-12-23 MANO.4: "Apunte rápido".
- 2026-12-23 MK.7: el nombre corto de un servicio se completa ([ADR 291](../DECISIONS/291-el-servicio-por-su-nombre-corto.md)).
- 2026-12-24 MANO.5: salen pagar, abonar, aportar y "Me pagaron"; las palabras largas ya no se parten en 320 y 360 px.
- 2026-12-27 MANO.6: formas abajo, cinco tipos, la categoría junto al nombre y el mismo + en Día a día.
- 2026-12-25 BUG-057: "con tarjeta de crédito" y varias tarjetas: pregunta con cuál.
- 2026-12-29 MANO.9: el + empieza por qué y cómo, con Tino; deslizar a la derecha vuelve.
- 2026-12-29 MANO.10: Gasté en tres preguntas, y la factura al final.
- 2026-12-29 MANO.12: Recibí (antes Me llegó), y los dos como un chat, con necesidad o deseo.
- 2026-12-28 MANO.8: cabe sin deslizar; una medida nueva se mira también en 360 x 740 ([ADR 375](../DECISIONS/375-registrar-cabe-sin-deslizar.md)).

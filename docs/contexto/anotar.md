# Ficha de contexto: "¿Qué anotamos?" (Registrar en el teléfono)

> Revisado: 2026-12-27.

> La pantalla única para anotar en el celular ([ADR 275](../DECISIONS/275-una-sola-pantalla-para-anotar.md)).
>
> **Qué NO buscar acá:** el motor del lector y la hoja de voz de Fijos, Deudas y Por pagar ([`documentos.md`](documentos.md)); el formulario completo del gasto ([`gastos-registro.md`](gastos-registro.md)); Registrar en el computador ([`captura.md`](captura.md)).

- **Objetivo**       : contar algo como salga, ver qué entendió Finko, corregir lo que esté mal y guardar.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px). El computador conserva su hoja de tejas.
- **Verificado contra**: ADR 364 (2026-12-27, SW v1158).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| La puerta | `modules/ui/anotar-puerta.js` | envuelve las acciones que abrían la hoja anterior; en el teléfono carga `anotar.js` a demanda. En Inicio, Día a día y donde no se anota nada propio abre "Apunte rápido" ([`mano.md`](mano.md)) |
| Sin ninguna cuenta | `modules/ui/pedir-lugar.js` | pide el lugar antes de abrir o al guardar, con las tarjetas del primer uso, y sigue ([ADR 364](../DECISIONS/364-un-lugar-antes-de-registrar.md)). Una forma nueva de sacar dinero la llama con lo que salió |
| Lo de cada sección | `modules/ui/anotar-seccion.js` | puro: `SECCIONES` (pregunta y formas de cada sección donde se anota, [ADR 324](../DECISIONS/324-registrar-y-la-primera-vez-como-inicio.md)), `desdeElLugar()` lee la frase según dónde se dijo y "Esto parece ..." ([ADR 293](../DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md)). Solo registra ([298](../DECISIONS/298-el-mas-solo-registra.md)) |
| El + dentro de un detalle | `modules/ui/barra-en-hoja.js` | copia de la barra mientras `#modal-fijo` o `#modal-deuda` están abiertos |
| Leer con lo de la persona | `modules/ui/lo-dicho.js` | `leerFrase()`, `noSeEntendio()` y por qué falló la voz; la comparte "Apunte rápido" |
| La pantalla | `modules/ui/anotar.js` | estado `_e` (texto, tipo elegido, correcciones, archivo leído), `_pantalla*` decide qué se ve y `_guardar*` guarda |
| Lo que se pinta | `modules/ui/anotar-vista.js`, `styles/anotar.css` | la capa es `captura`, para ganarle a la mini-hoja |
| La factura | `modules/ui/factura-viva.js` | la misma del + ([`mano.md`](mano.md)), en papel térmico y con lo que falta en su renglón ([ADR 347](../DECISIONS/347-la-factura-de-papel-termico.md)), resaltado ([366](../DECISIONS/366-se-nota-que-se-puede-llenar.md)); Pagos fijos sigue con sus fichas hasta su rediseño |
| Qué propone y qué revisa | `modules/ui/anotar-datos.js` | puro: lo repetido, la cuenta de siempre, no alcanza, ya anotado, límite |
| Las clases de cosas | `modules/ui/anotar-tipos.js` | título y ejemplos; lo que no se guarda aquí se termina en [`mano.md`](mano.md) |
| Entender | `modules/dominio/documentos/entender.js` | puro: frase a lista de anotaciones, sobre `dictado.js` y `apartado.js` |
| Nombres cortos | `modules/infra/marcas.js` | `nombreDelServicio()` y `servicioPorNombre()`. Un nombre corto nuevo va en `MARCAS`: `aliases`, o `aSolas` si también es otra cosa ([ADR 291](../DECISIONS/291-el-servicio-por-su-nombre-corto.md)) |
| Pagos fijos | `modules/ui/anotar-fijo.js`, `documentos/pago-dicho.js` | pagar uno que existe o crear uno ([`fijos-telefono.md`](fijos-telefono.md)) |
| ¿Lo pagas cada mes? | `modules/infra/suele-ser-fijo.js` | puro: qué nombres suenan a fijo. La respuesta vive en `_e.cadaMes` y `_e.antes` guarda cómo volver |
| En otra moneda | `modules/infra/cobro-textos.js`, `modules/ui/en-moneda.js` | [ADR 280](../DECISIONS/280-lo-que-cobran-en-dolares.md): el estimado y cómo se dice; "¿Cuánto te cobraron?" y "¿En qué moneda?", también en los recibos. En Principiante se ofrece solo a quien ya la usa ([ADR 230](../DECISIONS/230-niveles-de-experiencia.md) D17) |
| Colilla | `modules/dominio/documentos/colilla.js` | puro: neto, ganado, descuentos y fecha |
| Oír | `modules/ui/voz.js` | la comparte la hoja de dictar. `anotar-hablar` abre la ventana y `anotar-empezar` enciende el micrófono; en "Apunte rápido", `apunte-hablar` y `apunte-empezar`; `_p.dicho` es lo que oyó, y corregirlo lo lee otra vez con `_loOido()`, que reemplaza lo cambiado a mano ([ADR 338](../DECISIONS/338-la-persona-enciende-el-microfono.md)) |
| Llenar un formulario | `modules/ui/formulario-sabido.js` | `ponerSabido(form, valores)` antes de abrirlo |

**Reglas de uso**

- En el teléfono ninguna sección lleva su propia caja de voz o foto: el botón central pregunta lo de la sección ([ADR 293](../DECISIONS/293-el-mas-pregunta-lo-de-la-seccion.md), [282](../DECISIONS/282-registrar-es-la-puerta-para-contar.md) y [288](../DECISIONS/288-un-solo-formulario-desde-el-mas.md)).
- Guardar pasa siempre por la función del dominio (`anotarGastos`, `anotarIngreso`, `anotarPagoPersonal`, `anotarDelExtracto`): devuelven `deshacer`.
- `soloValor` en un pago fijo: en el + de Fijos nadie dijo que lo pagó, así que se guarda cuánto llegó (`_soloElValor()` en `anotar-fijo.js`; con varios servicios, `guardarReparto(..., { soloValor })`). Lo apagan "pagué", el mensaje del banco y un comprobante ([298](../DECISIONS/298-el-mas-solo-registra.md) D3).
- Lo corregido a mano se guarda aparte de lo leído: seguir escribiendo no borra una corrección.
- `bancoNuevo` en un gasto solo avisa; en un ingreso crea la cuenta al guardar.

**Riesgos**

- La barra copiada va debajo de las hojas chicas del detalle (`z-index` en `mano.css`): encima tapa su botón de guardar.
- La frase cambia de tipo según la sección solo si da para las dos cosas (`enFijos`, `firme` en `entender()`): un gasto dicho en Deudas sigue siendo un gasto.
- **Pagar la tarjeta y pagar con la tarjeta** se separan en `pagoDeTarjeta()` (`dictado.js`): ella es lo que se paga, o va después de "con". Lo que sigue a "con" o "desde" (`sinConQue()`) nunca nombra la deuda, salvo que se hable de abonar o de una cuota. Qué tarjeta: `_tarjetaQuePaga()` (`apartado.js`), que nunca elige entre dos. Un banco nombra la deuda o el fijo si es a quien se le paga; con qué se paga solo desempata (`dichosPorSuNombre()`). Nu y Nubank son uno (`comoNubank()`).
- **Deber la tarjeta** es `deudaDeTarjeta()` (`dictado.js`): "debo... de la tarjeta" no compra nada, y el valor de una que apenas aprobaron es su cupo. Un banco dicho a secas es la cuenta; la tarjeta pide "la", "tarjeta" o cuotas (`tarjetasDelDictado()`).
- **Con cuál tarjeta** (BUG-057): si pudo ser más de una, `entender()` deja `conCual` y ninguna cuenta. La pantalla lo pide (`faltaLaTarjeta()` en `anotar-datos.js`) y no guarda sin eso. Las cuotas dichas esperan a la tarjeta.
- **El mensaje de que se pagó la tarjeta** trae `pagaTarjeta` (`mensajes.js`): va "a" o "de" la tarjeta; lo comprado va "con" ella. En `anotar.js`, lo comprado con tarjeta de crédito nunca toma la cuenta del banco que escribe.
- **Sacar dinero del cajero** es `_RETIRO` (`entender.js`) o `retiro` en el mensaje (`mensajes.js`). Viaja como `retiro` hasta `_completar()` (`mano.js`), que pone de qué banco salió y Efectivo como destino, y lo borra. "Retiro" solo no basta: hay retiros espirituales y un pueblo que se llama así.
- **Sacar del fondo** es `_DEL_FONDO` (`entender.js`), que va antes que `_RETIRO` y lleva a `fondo-sacar` ([`mano.md`](mano.md)): el fondo es parte de las cuentas, así que ninguna cambia. Con "para" o "en" después del fondo es un gasto. `_sePasa()` frena si el fondo está vacío: sin eso quedaría un fondo negativo. Metas, reservas e inversiones: BUG-065.
- Un valor en otra moneda llega con `monto: null`, `moneda` y `montoOriginal`: nunca pasar `montoOriginal` como pesos. `_enPesos()` lo calcula en `a.enMoneda`; antes de copiar `a` al estado, `_sinEstimado()`, o el estimado pasa por lo que cobraron.
- `_pintar()` reemplaza el HTML. Repintar en un `change` se come el toque que sacó a la persona del campo: por eso el valor espera `ESPERA_TOQUE`.
- El navegador corta la escucha en cada pausa: `otraRonda()` (`voz.js`) empieza otra y junta lo dicho en `antes`. No usar `continuous`: repite palabras en los teléfonos. Sin verificar en un iPhone ni un Android reales.
- En iPhone la voz puede fallar con la app instalada: queda escribir, y el micrófono del teclado.

**Cambios pendientes**: un ingreso y una compra a cuotas en otra moneda (hoy piden los pesos); repartir una factura en varias categorías; llenar las cuotas de una deuda desde su papel; probar voz y cámara en un iPhone y un Android reales.

**Cambios realizados**: 2026-12-22 REG.2: la pantalla (detalle en CHANGELOG). 2026-12-22 FIJ.3: "¿Lo pagas cada mes?". 2026-12-22 MON.3: otra moneda. 2026-12-23 MANO.1: "Llenar a mano" en lugar de las tejas. 2026-12-23 MK.7: nombres cortos. 2026-12-23 MANO.3: el + pregunta lo de la sección. 2026-12-24 BUG-042: pagar la tarjeta es un abono. 2026-12-24 BUG-053 a 056: deberla, su mensaje y la cuenta del mismo banco. 2026-12-24 MANO.5: el + solo registra. 2026-12-24 BUG-058: Nu y Nubank son uno. 2026-12-24 BUG-059: con qué se paga no nombra un fijo. 2026-12-24 BUG-051: el retiro llega a Efectivo. 2026-12-24 BUG-064: "saqué del fondo" baja el fondo. 2026-12-25 BUG-057: con varias tarjetas se pregunta con cuál. 2026-12-27 VOZ.1: empezar y terminar de hablar. 2026-12-27 VOZ.2: solo para hablar, y corregir lo que oyó.

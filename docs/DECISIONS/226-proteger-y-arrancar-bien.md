# ADR 226 - Proteger tus datos y arrancar bien (Etapa 1 de la nueva etapa de mejoras)

**Estado:** Aceptada y aplicada (2026-12-17, SW v948).
**Fecha:** 2026-12-17
**Autores:** Esteban (pedido: borrar con más protección, la pregunta del 4x1000 con "exenta", abrir siempre en Inicio y compartir Finko; aprobó el plan por etapas en una tarjeta de decisión); Claude Opus 5.5 (auditoría e implementación).
**Relación:** **Amplía** el [ADR 136](136-ajustes-del-adulto-en-el-telefono.md) D3 (la hoja de borrar: el aviso "Guardar respaldo primero" pasa a una casilla marcada siempre). **Cambia** el texto de la pregunta del [ADR 165](165-el-4x1000-segun-la-cuenta.md) D2 (no su lógica). **Amplía** el [ADR 098](098-finko-movil-2-primera-entrega.md) D1 y D2 (volver a Inicio tras un rato fuera). Usa la palabra de confirmación del [ADR 093](093-perfiles-en-el-dispositivo-y-modo-nino.md) (P1). No toca el ADN ni el schema (sigue en v60). Sin servicios nuevos ni costos.

---

## Contexto

La auditoría de la nueva etapa (documento "Finko: auditoría y plan de la nueva etapa de mejoras") encontró cuatro cosas que conviene resolver antes de agregar funciones:

1. **Borrar todo** se confirmaba con un toque. Con candado, no pedía el PIN; no decía qué se iba; el respaldo solo se ofrecía si nunca se había guardado uno; y la hoja no decía que la copia en la nube no se borra.
2. **Un guardado tardío resucitaba los datos borrados.** Al probar el flujo de punta a punta, una tarea en segundo plano (el dólar del día, `guardarCotizacion`) llamaba a `save()` en los 800 ms entre el borrado y la recarga; el `pagehide` lo escribía y Finko volvía con todo. `borrarTodo()` cancelaba el guardado pendiente, pero no los que llegaban después.
3. **La pregunta del 4x1000** decía "¿Es tu cuenta marcada exenta del 4x1000?". "Marcada" es jerga del banco: la gente no sabe qué significa.
4. **Abrir Finko** dejaba la pantalla en la sección y la altura de la última vez, aunque hubiera pasado un día. Tras el onboarding, el teclado del paso del nombre podía dejar la página corrida.

Y un pedido nuevo: **compartir Finko** con alguien.

## Decisión

### D1. Borrar todos tus datos, con cuatro protecciones

`_resetearApp()` en `config/index.js`, en este orden:

1. **Lo que se va, contado.** La hoja muestra una fila por colección con datos ("2 gastos", "1 cuenta", "3 pagos fijos y deudas"...), con `resumenParaBorrar()` (`config/borrado.js`, pura) y `htmlResumenBorrado()` (`config/view.js`). Sin registros: "Todavía no tienes registros: se borran tu nombre y tus ajustes."
2. **La palabra ELIMINAR.** El botón "Borrar todo" queda apagado hasta escribirla (mayúsculas o minúsculas), con la `palabra` de `confirmar()` que ya usaba el perfil niño.
3. **Respaldo antes de borrar.** Casilla "Descargar un respaldo antes de borrar", marcada por defecto (nueva opción `casilla` de `confirmar()`). Si se deja marcada y la descarga falla, no se borra nada y se dice. Si la persona la desmarca, se respeta.
4. **El PIN**, si hay candado (`confirmarPin`).

Con cuenta en la nube, la hoja agrega: "Tu copia en la nube no se borra: para eso usa «Borrar de la nube» en Copia en la nube." Ajustes dice "antes de borrar, Finko te ofrece descargar un respaldo".

**Guardado sellado (`core/storage.js`).** `borrarTodo()` y `restaurarBlob()` con resultado `'ok'` sellan el guardado: hasta la recarga, `save()` no agenda nada y `_flush()` no escribe. `loadData()` lo reabre. Así ningún guardado tardío (dólar, nube, cualquier otro) resucita lo borrado ni pisa un respaldo recién restaurado. La regla 5 del ADN no cambia: todo sigue pasando por `save()`.

**Qué no cambia:** borrar un gasto, una cuenta o un movimiento sigue con su confirmación y su "Deshacer" de siempre. Esas acciones se pueden revertir; borrar todo no.

### D2. Abrir en Inicio

- **Tras 30 minutos o más en segundo plano** (`UMBRAL_INICIO_MS`), al volver, Finko abre Inicio arriba, como las apps de los bancos. Antes de eso sigue donde estaba. Solo en el teléfono (bajo 1024 px) y no en el perfil niño. Si hay una hoja abierta o un campo con el foco, no se mueve: perder lo que se estaba escribiendo es peor que no volver. Vive en `ui/volver.js` (`debeVolverAInicio()`, pura; `visibilitychange`). Usa `location.replace('#dash')`, así el gesto de volver no regresa a la pantalla de hace media hora.
- **Al terminar el onboarding**, se suelta el foco del campo y la página salta a 0 (y otra vez en el cuadro siguiente, por si el teclado termina de bajar después).
- **Al abrir la app instalada**, ya abría Inicio (`start_url: "/"`); no cambia.

En las pruebas (360x780, Chromium) no se pudo reproducir un corrimiento vertical al abrir: Inicio arrancaba en 0. Las causas probables en un teléfono real son las dos que este D2 corrige (teclado tras el onboarding y volver tras un rato fuera). Si sigue pasando, hace falta el modelo de teléfono y los pasos.

### D3. La pregunta del 4x1000 dice "exenta"

- Pregunta: **"¿Esta cuenta está exenta del 4x1000 (GMF)?"**
- Opciones: **"Sí, está exenta"** (no paga 4x1000 hasta el tope del mes) y **"No está exenta"** (paga 4x1000 en cada retiro). Las líneas de abajo no cambian.
- Ayuda (`AYUDA_GMF_EXENTA` en `infra/gmf.js`): "Es la que inscribiste en tu banco, casi siempre la de nómina. Solo puede haber una entre todos tus bancos."
- El resto de textos dice "tu cuenta exenta" en vez de "tu cuenta marcada" (papel de la cuenta, aviso de Mis cuentas, cambio de exención, transferencias).

Ni el dato ni el cálculo cambian: sigue siendo `exenta4x1000` y la lógica del ADR 165.

### D4. Comparte Finko

`ui/compartir-finko.js`, en Ajustes (grupo Información, primera fila) y en la hoja "Tu perfil" del avatar:

- **Con la hoja del sistema** (Web Share API: Android, iPhone, Chrome de escritorio), "Compartir" la abre con WhatsApp, Telegram, correo y lo que la persona tenga. Desde la hoja de perfil es un solo toque.
- **Sin ella** (Firefox de escritorio, navegadores viejos), WhatsApp (`wa.me`), Telegram (`t.me/share`), Correo (`mailto:`) y "Copiar enlace" quedan a la vista. Si la hoja del sistema falla, se copia el enlace.
- **Qué se comparte:** "Te recomiendo Finko: una app gratis para organizar tu dinero, tus gastos y tus deudas. No necesitas crear una cuenta." y el enlace de la raíz del origen (`location.origin`), así un cambio de dominio no toca el código. **Nunca un dato de la persona.**
- Tino acompaña el bloque (pose `compartir`). Ícono nuevo `i-compartir` en la biblioteca (`assets/svg/iconos/simbolos/`), publicado con `sync-sprite.py`.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Pedir el PIN también para borrar un gasto o una cuenta | Esas acciones tienen "Deshacer"; pedir el PIN en cada una frena el uso diario sin proteger más |
| Respaldo automático en silencio, sin casilla | La descarga aparece en el teléfono sin que la persona la pida; con la casilla se ve y se puede quitar |
| Volver a Inicio en cada regreso del segundo plano | Contestar un mensaje y volver a Finko te sacaría de lo que estabas haciendo |
| Hoja propia de compartir con íconos de cada app | Los logos de WhatsApp y Telegram son marcas de terceros; la hoja del sistema ya los muestra |
| Enlace fijo `finko-brown.vercel.app` | Se rompe al pasar a un dominio propio (OPERACION.md) |
| "Archivar cuenta" en esta etapa | Necesita lista de archivadas y reactivar: pasa a la Etapa 2 con las cuentas e ingresos |

## Consecuencias

- **Pruebas:** unitarias en `config.test.js` (resumen, palabra, casilla), `storage.test.js` (sellado), `volver.test.js` (30 minutos), `compartir-finko.test.js`, `hoja-perfil.test.js`, `gmf.test.js`, `mis-cuentas-papel.test.js` y `form-errors.test.js`; E2E en `proteger-y-compartir.test.js` (borrado real con descarga y recarga; compartir con y sin la hoja del sistema) y `smoke.test.js` (Inicio en 0 tras el onboarding).
- **Límites:** el regreso tras 30 minutos depende de `visibilitychange`; si el sistema cerró Finko del todo, la app abre desde cero en Inicio igual. La hoja del sistema no se puede probar de verdad en el navegador de pruebas: se prueba con un doble.

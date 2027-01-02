# Tablero de trabajo pendiente

> Revisado: 2026-12-29.

**Para qué sirve este archivo**

- Lista **solo lo que falta por hacer**. Al cerrar una tarea, su tarjeta se borra y su historia queda en el [`CHANGELOG.md`](CHANGELOG.md).
- Los errores conocidos están en [`BUGS.md`](BUGS.md).
- Cómo funciona cada sección por dentro: [`contexto/`](contexto/README.md).
- El detalle completo de cada tarjeta vive en [`board/`](board/), un archivo por sección.

---

## Cómo usar este tablero

1. Elegir **una** tarjeta de "Pendientes" (o del backlog del usuario si hay una nueva).
2. Abrir la ficha de su sección en [`contexto/`](contexto/README.md): si el bloque de la funcionalidad existe y está vigente, trabajar desde ahí sin re-explorar el proyecto; si no existe, el primer paso de la tarea es el análisis profundo + escribir el bloque (`/CLAUDE.md` sección 3).
3. Abrir su bloque en [`RELEVO.md`](RELEVO.md), con el PR en borrador: ese es el "En proceso".
4. Trabajarla en una sola sesión cuando sea posible; verificar en la app + tests verdes.
5. Al cerrar: ejecutar la skill `cerrar-tarea`, que es dueña de la secuencia completa (compuertas, orden de documentos, techos). De esa secuencia, lo que toca a este archivo es **borrar la tarjeta**.

Campos de una tarjeta:

```markdown
### <ID> - <título corto>
- Prioridad  : alta | media | baja
- Estado     : pendiente | opcional | requiere ADR
- Área       : design | code | ambos (plantilla completa: skill `triaje-tarea`)
- Objetivo   : qué resuelve, en una frase
- Secciones  : secciones de la app afectadas
- Archivos   : rutas relativas involucradas
- Depende de : otra tarjeta o "nada"
- Modelo     : capacidad + nivel sugeridos (ver la skill `elegir-modelo`)
```

Antes de crear una tarjeta nueva: skill `triaje-tarea`, dueña de las reglas (sin duplicados, dividir lo grande, fuente única por funcionalidad, continuidad de la tarea activa).

---

## Índice de pendientes

Las tarjetas del tablero, **en orden de valor** desde la poda del 2026-11-13 ([ADR 138](DECISIONS/138-la-poda-del-tablero-del-13-de-noviembre.md): lo que salió y por qué vive ahí), para elegir la próxima sin cargar el archivo completo (principio 9). "Depende de" va acortado a la referencia clave; el texto completo vive en la tarjeta, más abajo por sección.

| ID | Título | Sección | Prioridad | Depende de |
|---|---|---|---|---|
| MEJ | Nueva etapa de mejoras: MEJ.6b a MEJ.8 (pedido del 2026-12-17) | Transversal | alta | nada |
| LEC | Lector de recibos y documentos: LEC.6b (pedido del 2026-12-17) | Transversal | alta | LEC.6b: tiempos en teléfono e informe final |
| LIM.1a | Publicar la limpieza ya hecha y aprobada (PR 294) | Transversal | alta | que se una el PR 287 |
| LEG.2 | Publicar la privacidad y los términos puestos al día | Ajustes, Primera impresión | alta | el visto de Astrid; después de LIM.1a |
| LIM.1 | Borrar lo que ya sobraba (`pnpm run sin-uso --todo`: unas 320 piezas), por partes. Incluye la oferta de salario y las deudas de antes que quedaron sin entrada | Inicio, Deudas | media | que se unan los PR abiertos que tocan esos archivos |
| LIM.4 | Borrar los estilos y el código que la pantalla nueva de Límites dejó sin uso | Límites | baja | nada |
| MANO.2 | Lo que falta en el + para quitar los últimos "Agregar" ([ADR 289](DECISIONS/289-la-seccion-no-repite-el-mas.md) D3) | Deudas, Mis cuentas, Fondo | media | nada, ya está dibujado |
| NIV | Niveles de experiencia: NIV.2d a NIV.5 (reparto en pesos, Avanzado, evolución del patrimonio, sugerir avanzar) | Transversal | alta | nada |
| ASP.3 | Lo que falta del estilo nuevo en Inicio: "¿Todavía tienes eso?" y el primer renglón de quien empieza | Inicio | media | nada, ya está dibujado |
| ORI.2 | Los dibujos nuevos de Tino (faltan cinco SVG de once; mientras, interinas) | Transversal | media | SVG de Esteban |
| REV.3b | La app instalada tiene tus datos y la versión publicada (absorbe REV.5) | Transversal | alta | una prueba en un iPhone real y los datos del teléfono de Esteban |
| GAS.8 | Gastos en el teléfono: cada cosa con su forma y su color (tablero "Gastos de Finko · Rediseño móvil") | Gastos, Límites y Mis cuentas | alta | nada |
| GAS.5 | Pedido "Gastos día a día" (Tino con libreta espera el SVG de Esteban) | Gastos y transversal | alta | nada |
| SUS.1d | Vampiro: lo que pagas sin comprar nada | Transversal | no iniciar | que Esteban elija la superficie (Análisis o Atención hoy) |
| ANA.2 | Análisis en el escritorio con la estructura del teléfono | Análisis | no iniciar | ANA.1 completa y un tablero de escritorio |
| NUBE.4 | Bancos: extracto, conciliación y Finko Conectado (absorbe HF.4 y HF.5a) | Transversal | no iniciar | su propio ADR (finanzas abiertas) |
| A.5 | Dominio custom en Vercel | Mantenimiento | baja | que el usuario tenga el dominio registrado |
| E.2-2027 | Actualizar SMMLV + UVT a valores 2027 y el IPC de 2026 | Mantenimiento | alta (enero 2027) | la resolución de la UVT 2027 y el boletín del IPC |
| E.3 | Verificar GMF y otras tasas si hay reforma tributaria | Mantenimiento | baja | que ocurra una reforma |
---

## Pendientes por sección

**Criterios de prioridad: la auditoría de UX del 2026-07-21**

La auditoría recorrió toda la app como un usuario colombiano real y encontró 7 patrones. No son tareas: sirven para ordenar la lista.

| Patrón | Qué significa | Estado |
|---|---|---|
| P1 | La app vuelve a pedir datos que ya tiene | Abierto: queda `consumosTC` y `consignaciones` del monitor de renta |
| P2 | Trabajo manual, uno por uno | Cerrado |
| P3 | Editar destruye en vez de corregir | Cerrado (EDIT.1 y MC.17f) |
| P4 | Historial de solo lectura | Cerrado |
| P5 | Módulos que no comparten datos con el saldo | Cerrado |
| P6 | Se informa pero no se puede actuar | Cerrado con LIM.1c ([ADR 044](DECISIONS/044-motor-unico-de-sugerencia-por-categoria.md)) |
| P7 | Un mismo concepto con cuatro implementaciones | Abierto (ARQ.1 y ARQ.2 cerradas, ver `contexto/transversal.md`) |

> Nota: la tabla "hallazgos por módulo" del informe no llegó en texto. Para triarla hallazgo por hallazgo hay que recuperarla de la fuente.

Cada sección con tarjetas vivas tiene su satélite en `docs/board/`, mismo nombre que su ficha de [`contexto/`](contexto/README.md). El satélite es la fuente de la tarjeta completa; acá solo el enganche.

### Inicio (dominio `resumen`)

> **Iniciativa "IN.9 - Inicio en escritorio", cerrada** (sus cinco rebanadas, 2026-08-02). Detalle e historia: [`contexto/inicio.md`](contexto/inicio.md) y CHANGELOG. **PI8 sigue abierto** (contraste de los tokens `--fk-dom-*`, bajo el mínimo WCAG 1.4.11) y no viaja con INT.1: merece tarjeta de accesibilidad propia. Móvil no cambia salvo lo que IN.9a decidió.
>
> **DSK.1 acotó IN.9**: el [ADR 070](DECISIONS/070-inicio-centro-de-atencion-en-escritorio.md) reemplaza el reparto de escritorio que fijaron D3 y D4 del [ADR 057](DECISIONS/057-inicio-en-escritorio.md). "Personalizar accesos" no tiene entrada: el [ADR 101](DECISIONS/101-finko-del-adulto-decide-no-ensena.md) sacó Accesos rápidos de Inicio y "Tu progreso" del adulto. `resumen/logic.js`, sin consumidor desde el [ADR 087](DECISIONS/087-inicio-en-movil-tambien-avisa-y-no-resume.md), se retiró en ORD.1.

### Calendario (dominio `agenda`)

_(Anti-duplicado, triaje 2026-07-08: las tres partes del brief "Auditoría UX/UI Calendario" ya tienen fuente única y no generan tarjeta aquí. Tinte de color en las tarjetas de evento → **IV.2c**; logos de marca en eventos → [ADR 029](DECISIONS/029-catalogo-de-marcas-por-categoria.md); picker de icono y categorías personalizadas reutilizables → iniciativa **CAT** en Transversal.)_

### Gastos (dominio `gastos`)

Tres tarjetas: **GAS.8**, el tablero "Gastos de Finko · Rediseño móvil" ([ADR 182](DECISIONS/182-gastos-cada-cosa-con-su-forma-y-su-color.md)); **GAS.5**, lo que falta del pedido "Gastos día a día" ([ADR 161](DECISIONS/161-dia-a-dia-tino-anota-sin-flecha.md)), y **GAS.C2**, en pausa desde la factura del [ADR 180](DECISIONS/180-la-pantalla-final-de-registro-es-una-factura.md), el arte que faltaba del comprobante ([ADR 158](DECISIONS/158-el-recibo-de-gasto-es-un-comprobante.md)). Detalle: [`board/gastos.md`](board/gastos.md).

### Ahorro (dominio `ahorro`)

**AHO.1**, Ahorro del lienzo ([ADR 212](DECISIONS/212-ahorro-del-lienzo.md)): AHO.1a a AHO.1g cerradas el 2026-12-03: el lienzo "Finko · Ahorro" queda aplicado entero (la cabecera, el riel de cinco, Todo, Metas, la libreta, la nueva meta, los aportes, Fondo, Reservas e Inversión). Falta el Redmi al 115 %. Detalle: [`board/ahorro.md`](board/ahorro.md). **AHO.2** ([ADR 213](DECISIONS/213-ahorro-sin-todo-como-gastos.md), 2026-12-04): sin la lente Todo; la cabecera de Ahorro es la de Gastos. **AHO.3** ([ADR 214](DECISIONS/214-compromiso-del-fondo-en-inicio.md), 2026-12-04): el compromiso del fondo que falta avisa en Inicio. **AHO.4** ([ADR 216](DECISIONS/216-formularios-de-ahorro-con-la-tarjeta-viva.md), 2026-12-05): los formularios de Ahorro con la tarjeta viva; AHO.4a a AHO.4h cerradas: aplicada entera (metas, fondo, reservas e inversión); falta el Redmi al 115 %.

### Mis cuentas (dominio `tesoreria`)

### Por pagar (dominio `compromisos`)

MANO.2: [`board/deudas.md`](board/deudas.md)

### Configuración (dominio `config`)

_(CFG.1 a CFG.6 cerraron completas. CFG.6, la auditoría móvil de Ajustes, cerró el 2026-11-03 con el [ADR 112](DECISIONS/112-ajustes-como-indice-en-el-telefono.md) sin esperar las fichas 17 a 19 de MOV.1: el [ADR 101](DECISIONS/101-finko-del-adulto-decide-no-ensena.md) ya había sacado Logros del adulto.)_

---

## Transversal (afecta varias secciones)

LEC, MEJ, NIV, ORI.2, REV.3b, SUS.1d y NUBE.4 → [`board/transversal.md`](board/transversal.md) (LEC: iniciativa "lector de recibos", en curso, [ADR 228](DECISIONS/228-lector-de-documentos-en-el-telefono.md); NIV: iniciativa "niveles de experiencia", en curso, [ADR 230](DECISIONS/230-niveles-de-experiencia.md); GUI: iniciativa "captura guiada", en curso, [ADR 219](DECISIONS/219-captura-guiada.md); ENT: iniciativa "un teclado para cada dato", completa, [ADR 218](DECISIONS/218-un-teclado-para-cada-dato.md); ORI: iniciativa "orientación, vacíos y Tino en el teléfono", [ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md); SIT: iniciativa "cada dato en su sitio", SIT.1 y SIT.2 completas, [ADR 202](DECISIONS/202-cada-dato-en-su-sitio.md); MK.3: iniciativa "las marcas que faltaban", [ADR 172](DECISIONS/172-las-marcas-que-faltaban.md); SUS: iniciativa "Finko reconoce el tipo de gasto", [ADR 146](DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md); FORM: iniciativa "formularios por tarea", [ADR 142](DECISIONS/142-formularios-por-tarea.md); HF: iniciativa "un hecho financiero se informa una sola vez", [ADR 091](DECISIONS/091-un-hecho-financiero-se-informa-una-vez.md), seis tarjetas desde el [ADR 138](DECISIONS/138-la-poda-del-tablero-del-13-de-noviembre.md); APR: iniciativa "Aprende y aplícalo", [ADR 092](DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md) y [ADR 093](DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md), en Propuesta)

---

## Secciones sin tarjetas pendientes

Se listan solo para que una idea nueva de estas secciones no vuelva a generar una tarjeta duplicada: su fuente única ya está decidida.

| Sección | Dónde vive su trabajo futuro |
|---|---|
| Movimientos | Ledger accionable, con búsqueda y filtros, completo. Deshacer una transferencia (**MC.17f**) cerró el 2026-08-12; editar un aporte puntual no tiene tarjeta propia (ver `contexto/movimientos.md`) |
| Me deben | Iniciativa **PE.6** completa (**PE.6a-e**; PE.6d cerró el 2026-08-12, [ADR 047](DECISIONS/047-me-deben-v2-intereses-e-historial.md)), ver `contexto/me-deben.md` |
| Metas | Iniciativa "Metas v2" completa: **MT.6a-d** cerradas ([ADR 048](DECISIONS/048-metas-v2-subcategorias-y-plan-de-aportes.md), [ADR 064](DECISIONS/064-estructura-de-dos-niveles.md)), ver `contexto/metas.md` |
| Inversión | Sin pendientes propios. "Editar sin destruir" ya cerró (**EDIT.1**, 2026-08-02); su infraestructura compartida cerró con **ARQ.1** (2026-08-02) |
| Apartados | Iniciativa "Apartados v2" completa (**AP.5** cerrada, 2026-08-01). "Editar sin destruir" ya cerró (**EDIT.1**, 2026-08-02); el catálogo de plantillas queda fuera de **CAT.3** (razón en el [ADR 058](DECISIONS/058-categorias-personalizadas-globales.md)) |
| "Editar sin destruir" (EDIT.1) | **Iniciativa completa** (2026-08-04): Metas (`contexto/metas.md`, EDIT.1a), Apartados, Inversión y Me deben, las 4 secciones que la tenían, editan sin recrear |
| Biblioteca gráfica e iconografía | Completas ([ADR 023](DECISIONS/023-lenguaje-de-iconografia-propio.md), [025](DECISIONS/025-logotipos-de-marca-y-tejas.md), [026](DECISIONS/026-biblioteca-de-recursos-graficos.md), [027](DECISIONS/027-logos-de-marca-a-color-excepcion-monocromo.md)). La regla de fidelidad de los SVG que entrega Esteban y el costo de agregar un glifo viven en [`assets/svg/README.md`](../assets/svg/README.md). **IV.4 cerrada (2026-08-15)**: metáfora de Avalancha/Bola de nieve, ver CHANGELOG |

---
## Mantenimiento


#### A.5 - Dominio custom en Vercel
- Prioridad  : baja
- Estado     : pendiente (espera a que el usuario registre un dominio)
- Objetivo   : cambiar de `finko-brown.vercel.app` a un dominio propio. No requiere cambios de código.
- Secciones  : Infraestructura
- Archivos   : guía completa en [`OPERACION.md`](OPERACION.md) runbook 1
- Depende de : que el usuario tenga el dominio registrado
- Modelo     : sin código, solo config en Vercel

#### E.2-2027 - Actualizar SMMLV + UVT a valores 2027
- Prioridad  : alta (cuando llegue la fecha)
- Estado     : en curso (2026-12-28). Salario y auxilio, confirmados con los decretos 1985 y 1986 del 23-12-2026
- Objetivo   : lo que falta en `constants.js`: (1) la UVT de `LEGAL_POR_ANIO[2027]`, hoy la del proyecto de la DIAN, con la resolución definitiva y su número; (2) el IPC de 2026 en `IPC_ARRIENDO_POR_ANIO` cuando el DANE publique el boletín (cerca del 8 de enero): sin él, el tope del arriendo espera ([ADR 297](DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md)). Procedimiento paso a paso: [`OPERACION.md`](OPERACION.md) runbook 2.
- Secciones  : Transversal (constantes legales), Inicio (Por resolver)
- Archivos   : `modules/core/constants.js`
- Depende de : la resolución de la UVT 2027 (DIAN) y el IPC de diciembre de 2026 (DANE)
- Modelo     : Ligero

#### E.3 - Verificar GMF y otras tasas si hay reforma tributaria
- Prioridad  : baja
- Estado     : pendiente (ad-hoc, solo si hay reforma)
- Objetivo   : revisar si una reforma tributaria cambia el GMF (4x1000) u otras constantes.
- Secciones  : Transversal (constantes legales)
- Archivos   : `modules/core/constants.js`
- Depende de : que ocurra una reforma
- Modelo     : Ligero

_(La inflación mensual solo se muestra si llega de una fuente que se consulte sola ([ADR 225](DECISIONS/225-inflacion-y-usura-al-dia.md) D5). El IPC anual de `IPC_ARRIENDO_POR_ANIO` es otra cifra: la que fija la ley para el arriendo, una al año ([ADR 297](DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md) D1).)_

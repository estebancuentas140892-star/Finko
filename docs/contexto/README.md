# Fichas de contexto: cómo funciona cada sección por dentro

> Revisado: 2026-12-24.

**Para qué sirve esta carpeta**

- Hay **una ficha por sección** de la app, y dentro de cada ficha, un bloque por funcionalidad.
- Cada funcionalidad se analiza a fondo **una sola vez**: lo que se encuentra queda escrito aquí para no volver a recorrer el código.
- El índice de fichas está en la sección 4.
- Reglas relacionadas: secciones 2 y 3 de [`/CLAUDE.md`](../../CLAUDE.md) y las skills `triaje-tarea` y `cerrar-tarea`.

---

## 1. Qué resuelve y cómo convive con los otros docs

| Pregunta | Documento |
|---|---|
| ¿Qué tiene cada pantalla y en qué archivo está cada pieza? | [`MAPA.md`](../MAPA.md) |
| ¿Dónde miro ante un síntoma? | [`ARCHITECTURE.md`](../ARCHITECTURE.md) sección 13, el mapa operativo (índice grueso, por dominio) |
| ¿Qué piezas exactas componen ESTA funcionalidad, qué riesgos tiene, qué le falta? | La ficha de su sección en esta carpeta |
| ¿Qué está pendiente y con qué prioridad? | [`BOARD.md`](../BOARD.md) |
| ¿Qué se hizo y cuándo? | [`CHANGELOG.md`](../CHANGELOG.md) |
| ¿Qué errores conocidos hay? | [`BUGS.md`](../BUGS.md) |

La ficha no repite esos documentos: los enlaza. Su valor es el detalle fino (archivo, función, relaciones y riesgos) que de otra forma solo se obtiene leyendo el código.

---

## 2. Reglas de uso

### 2.1 Antes de trabajar una funcionalidad

1. Abrir la ficha de su sección (índice en la sección 4). Si el bloque de la funcionalidad existe y está vigente, trabajar desde ese contexto: **no recorrer el proyecto de nuevo**.
2. Verificar vigencia con el campo `Verificado contra`:
   ```bash
   git log --oneline <commit>.. -- <archivos listados en el bloque>
   ```
   Si hubo commits que tocaron esos archivos, actualizar solo lo que cambió antes de usar la ficha.
3. Si la ficha manda un pendiente "a la ficha 18" de MOV.1: esa ficha no se va a escribir (MOV.1 cerró con 17 de 25). El destino de cada pendiente está en la tabla del [ADR 138](../DECISIONS/138-la-poda-del-tablero-del-13-de-noviembre.md) D1.
4. Si el bloque no existe: hacer el análisis profundo una sola vez (archivos, funciones, estilos, recursos gráficos, dependencias, relaciones, riesgos) y escribir el bloque **antes** de codificar. Este análisis inicial admite un modelo de mayor capacidad si la complejidad lo justifica; las iteraciones posteriores, con ficha vigente, usan la capacidad más eficiente que mantenga la calidad (ver la skill `elegir-modelo`).

### 2.2 Al cerrar una tarea

Actualizar el bloque tocado como **paso 1** de la secuencia de cierre de docs (ver la skill `cerrar-tarea`): estado actual, cambios realizados (1 línea + referencia al CHANGELOG), cambios pendientes, y `Verificado contra` con el commit nuevo.

### 2.3 Qué NO va en una ficha

- Historia detallada de cada cambio (vive en CHANGELOG; la ficha lista 1 línea por hito).
- Tarjetas de trabajo con prioridad (viven en BOARD; "Cambios pendientes" es para cabos técnicos sueltos; si uno crece, se promueve a tarjeta).
- Qué tiene la pantalla y en qué archivo está cada pieza: vive en el [`MAPA`](../MAPA.md).
- Contenido especulativo: **las fichas nacen bajo demanda**, la primera vez que se trabaja una funcionalidad. No se pre-generan fichas de secciones que nadie está tocando: envejecen mal y cuestan tokens sin retorno.

### 2.4 Anclas de localización

- **Ancla primaria:** nombre de función, export, clase CSS o `data-action`. Sobrevive a ediciones y se encuentra con `grep -n`.
- **Línea:** solo referencia orientativa (`~120`). Si al abrir el archivo no coincide, manda el ancla; la línea se corrige al actualizar el bloque.
- **Un archivo compartido tiene una sola ficha dueña de sus anclas** (principio 1 aplicado a las tablas "Dónde vive"). Caso resuelto en DOC.3: las anclas de navegación de `ui/shell.js` (`markActiveNav()`, `MAS_SECTIONS`, `GRUPO_AHORRO`, `GRUPO_GASTOS`) viven solo en [`sistema-visual.md`](sistema-visual.md); `ahorro.md` y `escritorio.md` enlazan en vez de remapearlas.

---

## 3. Plantilla de bloque

Copiar dentro de la ficha de la sección correspondiente:

```markdown
## <Nombre de la funcionalidad>

- **Objetivo**          : qué resuelve, 1 o 2 líneas.
- **Estado actual**     : estable | en evolución (tarjeta <ID>) | con errores (BUG-xxx).
- **Verificado contra** : commit `<hash corto>` (YYYY-MM-DD).

**Dónde vive**

| Pieza | Archivo | Ancla | Línea |
|---|---|---|---|
| Cálculo de X | `modules/dominio/<d>/logic/x.js` | `calcularX()` | ~120 |
| Render de X | `modules/dominio/<d>/views/x.js` | `renderX()` | ~40 |
| Acción del botón | `modules/dominio/<d>/index.js` | `data-action="x:guardar"` | ~15 |

**Recursos**: símbolos del sprite (`i-*`/`c-*`/`b-*`), clases CSS y su archivo,
tokens `--fk-*`, constantes de `core/constants.js`, claves del estado `S`.

**Dependencias y relaciones**: eventos del EventBus que emite/escucha, helpers de
`infra/` que usa, quién consume sus exports.

**Riesgos**: qué se rompe fácil al tocarla, invariantes que respetar, migraciones asociadas.

**Cambios pendientes**: cabos técnicos sin tarjeta formal.

**Cambios realizados**: `YYYY-MM-DD <id o commit>: qué` (detalle en CHANGELOG).

**Observaciones**: decisiones no obvias, ADRs relacionados, trampas conocidas.
```

Los campos sin contenido se escriben como "ninguno conocido" o se omiten: un bloque corto y cierto vale más que uno largo y especulativo.

---

## 4. Índice de fichas

Una ficha por sección de la app (mismo agrupamiento que [`BOARD.md`](../BOARD.md)). "Sin crear" significa que ninguna funcionalidad de esa sección se ha trabajado todavía bajo esta metodología.

| Sección de la app | Ficha | Estado |
|---|---|---|
| Inicio | [`inicio.md`](inicio.md) | activa (estructura del dashboard, análisis conjunto IN.4/IN.6/IN.7/CAL.1/TX.8) |
| Gastos | [`gastos.md`](gastos.md) | activa (la pantalla, sus cuatro pestañas y sus resúmenes) |
| Papel y teclado en Gastos | [`papel.md`](papel.md) | activa (GAS.20, ADR 209: un papel para cada operación; nace el 2026-12-01) |
| Gastos, el registro | [`gastos-registro.md`](gastos-registro.md) | activa (formulario de gasto, confirmación tras guardar y "Repetir"; partida de `gastos.md` el 2026-11-19) |
| Gastos fijos, sus etapas | [`gastos-fijos.md`](gastos-fijos.md) | activa (pausar, reactivar y el último pago de un fijo; aparte de `gastos.md` desde el 2026-12-18) |
| Calendario | [`calendario.md`](calendario.md) | activa (calendario mensual, CAL.2 leyenda dinámica) |
| Deudas | [`deudas.md`](deudas.md) | activa (registro de deudas, D.14 acreditar cuenta de origen) |
| Deudas en el teléfono | [`deudas-telefono.md`](deudas-telefono.md) | activa (ADR 283: qué pagar, por cuál empezar, cuánto baja) |
| Por resolver (avisos en Inicio, teléfono) | [`por-resolver.md`](por-resolver.md) | activa (ADR 309: tres grupos y una cosa a la vez) |
| Finko te aconseja (Inicio, teléfono) | [`consejos.md`](consejos.md) | activa (ADR 286: un consejo a la vez; va en el grupo Consejos, ADR 309) |
| Aspecto del teléfono (portadas) | [`aspecto-telefono.md`](aspecto-telefono.md) | activa (ADR 285: portada de color, hoja y botones redondos) |
| Mis cuentas | [`mis-cuentas.md`](mis-cuentas.md) | activa (cuentas, MC.14 datos de transferencia) |
| Apartados | [`apartados.md`](apartados.md) | activa (aportar a un apartado, AP.5a monto prellenado) |
| Metas | [`metas.md`](metas.md) | activa (metas de ahorro, EDIT.1a editar sin destruir el progreso) |
| Ahorro | [`ahorro.md`](ahorro.md) | activa (fondo de emergencia, AH.5a monto prellenado en Registrar aporte) |
| Inversión | [`inversion.md`](inversion.md) | activa (la sección por momentos, DIS.17 arquitectura O) |
| Límites en el teléfono | [`limites-telefono.md`](limites-telefono.md) | activa (ADR 290: cuánto queda, cada límite, lo que no tiene) |
| Límites de gasto | [`limites.md`](limites.md) | activa (tres grupos por rol, DIS.7 auditoría de diseño) |
| Me deben | [`me-deben.md`](me-deben.md) | activa (préstamos conectados a cuentas y patrimonio, PE.7) |
| Movimientos | [`movimientos.md`](movimientos.md) | activa (ledger unificado y accionable; buscador que entiende criterios y hoja de filtros, MOV.4) |
| Análisis | [`analisis.md`](analisis.md) | activa (panel de análisis, PERF.2) |
| Configuración | [`configuracion.md`](configuracion.md) | activa (panel de Ajustes) |
| Transversal no visual (persistencia y cuota, pipeline de render, CTA de cuenta, motor de avisos, infra compartida, aviso de versión, guía, legal) | [`transversal.md`](transversal.md) | activa |
| Sistema visual (identidad de color por sección, tejas de marca y biblioteca gráfica, navegación) | [`sistema-visual.md`](sistema-visual.md) | activa (partida de `transversal.md` el 2026-07-24) |
| Identidad visual v3 (paleta del isotipo, tipografía, tarjetas de identidad, banda de marca, barra de abajo) y Tino en el adulto | [`identidad.md`](identidad.md) | activa (ADR 127, 2026-11-05) |
| En todos los teléfonos (cómo se adaptan Inicio, Gastos y Movimientos al ancho, al alto y a la letra del sistema) | [`telefonos.md`](telefonos.md) | activa (ADR 199, 2026-11-25) |
| La orientación del teléfono (el (?) y la hoja "¿Para qué sirve?", los puentes, la primera visita, los vacíos cortos) | [`orientacion.md`](orientacion.md) | activa (ORI.1, ADR 215, 2026-12-04) |
| Volver después de varios días ("Qué bueno verte" y la hoja "Ponte al día") | [`regreso.md`](regreso.md) | estable (REG.2, ADR 337, 2026-12-27) |
| "Llenar a mano" (el + en el teléfono) | [`mano.md`](mano.md) | activa (MANO.1, ADR 288, 2026-12-23) |
| "¿Qué anotamos?" (Registrar en el teléfono) | [`anotar.md`](anotar.md) | activa (REG.2, ADR 275, 2026-12-22) |
| Día a día en el teléfono (las piezas, la semana y el recibo que se corrige) | [`dia-a-dia.md`](dia-a-dia.md) | activa (DIA.1, ADR 276, 2026-12-22) |
| Fijos en el teléfono (cuánto falta, pagar contándolo, corregir dato por dato) | [`fijos-telefono.md`](fijos-telefono.md) | activa (FIJ.1, ADR 277, 2026-12-22) |
| Resumen semanal ("Tu semana con Tino") | [`semana.md`](semana.md) | estable (SEM.1, ADR 269, 2026-12-22) |
| Captura (lenguaje de formularios v2, selector compacto de ícono) | [`captura.md`](captura.md) | activa (partida de `transversal.md` el 2026-07-24) |
| Un teclado para cada dato (la bandeja única del teclado de Finko, los juegos de teclas, el teclado del teléfono por propósito) | [`entrada.md`](entrada.md) | activa (ENT, ADR 218, 2026-12-06) |
| Categorías (taxonomía global CAT.1, categorías personalizadas del usuario) | [`categorias.md`](categorias.md) | activa (partida de `transversal.md` el 2026-08-14) |
| Logros (catálogo, evaluación, toast, "Tu progreso") | [`logros.md`](logros.md) | activa (partida de `transversal.md` el 2026-08-14) |
| Aprende (ruta de unidades y lección a pantalla completa, iniciativa APR) | [`aprende.md`](aprende.md) | activa (APR.1a, 2026-10-24) |
| Perfil niño y Familia (perfiles en el dispositivo, "¿Quién usa Finko?", tutor) | [`nino.md`](nino.md) | activa (APR.3a, 2026-10-25) |
| Nube (cuenta opcional y respaldo en Supabase, iniciativa NUBE) | [`nube.md`](nube.md) | activa (NUBE.1, 2026-10-27) |
| Lector de documentos (escanear recibos y facturas, iniciativa LEC; los mensajes del banco, MEJ.4) | [`documentos.md`](documentos.md) | activa (LEC.6a y MEJ.4, ADR 228, 231, 232 y 234, 2026-12-18) |
| Niveles de experiencia (Principiante, Intermedio y Avanzado sobre los mismos datos, iniciativa NIV) | [`niveles.md`](niveles.md) | activa (NIV.1, ADR 230, 2026-12-17) |
| Tu informe (el informe de un periodo en PDF y en Excel, Etapa 5 de la nueva etapa de mejoras) | [`informes.md`](informes.md) | activa (MEJ.5, ADR 233, 2026-12-18) |
| Escritorio (shell de escritorio: sidebar, barra superior, atajos, iniciativa INT.1) | [`escritorio.md`](escritorio.md) | activa (partida de `transversal.md` el 2026-08-14) |

Al crear una ficha: actualizar su fila a "activa" y ordenar los bloques dentro del archivo por importancia de la funcionalidad.

---

## 5. Los 11 principios de organización documental

Gobiernan toda la documentación viva, no solo las fichas. Se citan aquí porque una ficha que los rompe deja de ser fuente única.

1. **Un dato, un dueño.** Cada hecho vive en un solo archivo oficial; los demás enlazan sin resumir.
2. **No documentar lo que el código o git ya dicen.** Sin inventarios archivo por archivo ni copias de valores de tokens CSS.
3. **La historia se escribe una sola vez.** El commit lleva el detalle; CHANGELOG una fila; la ficha una línea por hito (regla 2.3); el tablero borra la tarjeta.
4. **Techo por archivo, verificado al cerrar tarea.** Ficha: **40 KB** (objetivo 25). Superarlo obliga a podar o partir por eje real (precedentes: `transversal.md` partido en tres el 2026-07-25, y otra vez en cuatro el 2026-08-14 con DOC.3). Antes de partir, podar: en las fichas que rompieron el techo, el bloque "Cambios realizados" reproducía el CHANGELOG en párrafos y era cerca de la mitad del archivo (regla 2.3: una línea por hito).
5. **El tablero solo contiene pendientes.**
6. **La norma va en CLAUDE.md; el procedimiento en skills; la referencia en docs.**
7. **La historia congelada no se reescribe.** Los ADR son inmutables.
8. **Casi nunca se crea un `.md` nuevo.** Whitelist: ficha bajo demanda, ADR real, mes de changelog.
9. **Todo archivo de más de 20 KB abre con un índice tabular en sus primeras 40 líneas.**
10. **Revisión trimestral ligera.** Tamaños contra techos, tarjetas con más de 90 días sin actividad, duplicados por `grep` de IDs.
11. **Vigencia obligatoria.** Sello `Revisado: YYYY-MM-DD` en todo documento activo (esta carpeta incluida); más de 90 días sin cambios pasa a "por validar" contra el código.

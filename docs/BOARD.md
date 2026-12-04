# Tablero - Finko Claude

> Revisado: 2026-12-01.

> Tablero Kanban de trabajo pendiente. Reemplaza a `TASKS.md` y `ROADMAP.md` (retirados 2026-07-02, ver [CHANGELOG](CHANGELOG.md)).
> Regla de oro: **solo lo pendiente vive aquí.** Al cerrar una tarea, su tarjeta se borra de este archivo y su historia completa queda en [`CHANGELOG.md`](CHANGELOG.md) (ver la skill `cerrar-tarea`).
> Errores conocidos: ver [`BUGS.md`](BUGS.md).
> Contexto técnico por sección (dónde vive cada funcionalidad): ver [`contexto/`](contexto/README.md).
> Última actualización: 2026-12-04 (ORI.1a cerrada, [ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D2 a D4, pedido directo con el lienzo "Finko · Orientación, vacíos y Tino (móvil)": nace ORI.1 con ORI.1b a 1g); antes, 2026-12-04 (AHO.3 cerrada, [ADR 214](DECISIONS/214-compromiso-del-fondo-en-inicio.md)); antes, 2026-12-04 (AHO.2 cerrada, [ADR 213](DECISIONS/213-ahorro-sin-todo-como-gastos.md)); antes, 2026-12-03 (AHO.1g cerrada, [ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D10 y D11); antes, 2026-12-03 (AHO.1f cerrada, [ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D9); antes, 2026-12-03 (AHO.1e cerrada, [ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D8); antes, 2026-12-03 (AHO.1d cerrada, [ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D7); antes, 2026-12-03 (AHO.1c cerrada, [ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D5 y D6); antes, 2026-12-03 (AHO.1b cerrada, [ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D3 y D4); antes, 2026-12-03 (AHO.1a cerrada, [ADR 212](DECISIONS/212-ahorro-del-lienzo.md) D1 y D2, pedido directo con el lienzo "Finko · Ahorro": nace AHO.1 con AHO.1b a 1g); antes, 2026-12-03 (CYA.2c cerrada, cierra CYA.2 y el lienzo "Finko · Calendario y Análisis", [ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D16); antes, 2026-12-03 (CYA.2b cerrada, [ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D15: sigue CYA.2c); antes, 2026-12-03 (CYA.2a cerrada, [ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D10 a D14: siguen CYA.2b y 2c); antes, 2026-12-03 (CYA.1 cerrada, [ADR 211](DECISIONS/211-calendario-y-analisis-en-el-telefono.md) D1 a D9, pedido directo con el lienzo "Finko · Calendario y Análisis": nace CYA.2 con Análisis); antes, 2026-12-02 (MCD.1i cerrada, cierra MCD.1, ADR 210 D12); antes, 2026-12-02 (MCD.1h cerrada, ADR 210 D11); antes, 2026-12-02 (MCD.1g cerrada, ADR 210 D10); antes, 2026-12-02 (MCD.1f cerrada, ADR 210 D8 y D9); antes, 2026-12-02 (MCD.1e cerrada, ADR 210 D7); antes, 2026-12-02 (MCD.1d cerrada, ADR 210 D3); antes, 2026-12-02 (MCD.1c cerrada, ADR 210 D3 a D5); antes, 2026-12-02 (MCD.1b cerrada, ADR 210 D6); antes, 2026-12-02 (MCD.1a cerrada, ADR 210 D1, D2 y D13); antes, 2026-12-02 (entra la iniciativa MCD.1, [ADR 210](DECISIONS/210-mis-cuentas-y-me-deben-en-papel.md), pedido directo con el lienzo "Finko · Mis cuentas y Me deben": MCD.1a a 1i); antes, 2026-12-01 (GAS.20g cerrada, cierra GAS.20, ADR 209 D13); antes, 2026-12-01 (GAS.20e cerrada, ADR 209 D6); antes, 2026-12-01 (GAS.20f cerrada, ADR 209 D12); antes, 2026-12-01 (GAS.20c y 20d cerradas, ADR 209 D9 a D11); antes, 2026-12-01 (GAS.20b cerrada, ADR 209 D4 y D7); antes, 2026-12-01 (GAS.20a cerrada, [ADR 209](DECISIONS/209-un-papel-para-cada-operacion.md), pedido directo con la página "Propuesta 3" del lienzo "Finko · Formularios de deuda": nace GAS.20 con GAS.20b a 20g); antes, 2026-11-27 (MOV.5 cerrada, [ADR 204](DECISIONS/204-movimientos-con-la-fila-de-dia-a-dia.md), pedido directo sobre la recomendación del ADR 203 D10, sin tarjeta previa); antes, 2026-11-27 (SIT.2c cerrada, cierra SIT.2, [ADR 203](DECISIONS/203-lo-esencial-en-la-fila-el-resto-en-la-factura.md) D8 y D9); antes, 2026-11-27 (SIT.2b cerrada, [ADR 203](DECISIONS/203-lo-esencial-en-la-fila-el-resto-en-la-factura.md) D5 a D7); antes, 2026-11-27 (SIT.2a cerrada, [ADR 203](DECISIONS/203-lo-esencial-en-la-fila-el-resto-en-la-factura.md), pedido directo con la entrega de Claude Design "lo esencial en la fila": nace SIT.2 con SIT.2b y 2c); antes, 2026-11-26 (SIT.1d cerrada, cierra SIT.1, [ADR 202](DECISIONS/202-cada-dato-en-su-sitio.md) D8 y D9); antes, 2026-11-26 (SIT.1c cerrada, [ADR 202](DECISIONS/202-cada-dato-en-su-sitio.md) D7); antes, 2026-11-26 (SIT.1b cerrada, [ADR 202](DECISIONS/202-cada-dato-en-su-sitio.md) D6); antes, 2026-11-26 (SIT.1a cerrada, [ADR 202](DECISIONS/202-cada-dato-en-su-sitio.md), pedido directo con el lienzo "Finko móvil: cada dato en su sitio": nace SIT.1 con SIT.1b a 1d); antes, 2026-11-25 (MOV.4 cerrada, [ADR 200](DECISIONS/200-movimientos-buscar-y-filtrar.md), pedido directo con el lienzo "Rediseño de Movimientos: Finko móvil", sin tarjeta previa); antes, 2026-11-25 (TEL.1c cerrada, cierra TEL.1, [ADR 199](DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D11 a D19); antes, 2026-11-25 (TEL.1b cerrada, [ADR 199](DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D1 y D5 a D10); antes, 2026-11-25 (TEL.1a cerrada, [ADR 199](DECISIONS/199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md), pedido directo con el lienzo "Finko · Inicio, Gastos y Movimientos en todos los teléfonos": nace TEL.1 con TEL.1b y 1c); antes, 2026-11-22 (GAS.17 cerrada, [ADR 198](DECISIONS/198-gastos-accesibles.md); antes, GAS.16 cerrada, [ADR 197](DECISIONS/197-las-opciones-en-una-linea.md); antes, GAS.15k cerrada, [ADR 196](DECISIONS/196-los-limites-del-lienzo.md) D3 y D4; GAS.15 cerrada; antes, GAS.15j cerrada, [ADR 196](DECISIONS/196-los-limites-del-lienzo.md) D1 y D2; antes, GAS.15i cerrada, [ADR 195](DECISIONS/195-los-fijos-del-lienzo.md) D5 y D6; antes, GAS.15h cerrada, [ADR 195](DECISIONS/195-los-fijos-del-lienzo.md) D1 a D4; antes, GAS.15g cerrada, [ADR 194](DECISIONS/194-el-historial-del-lienzo.md) D3; antes, GAS.15f cerrada, [ADR 194](DECISIONS/194-el-historial-del-lienzo.md); antes, GAS.15e cerrada, [ADR 193](DECISIONS/193-el-gasto-del-lienzo.md); antes, GAS.15d cerrada, [ADR 192](DECISIONS/192-los-resumenes-del-lienzo.md); antes, GAS.15c cerrada, [ADR 191](DECISIONS/191-las-deudas-del-lienzo.md) D8; antes, GAS.15b cerrada, [ADR 191](DECISIONS/191-las-deudas-del-lienzo.md); antes, GAS.15a cerrada, [ADR 190](DECISIONS/190-el-plan-de-deudas-del-lienzo.md), pedido directo: aplicar lo que falta del lienzo "Gastos · Rediseño integral": nace GAS.15; antes, GAS.14e cerrada, cierra GAS.14, [ADR 189](DECISIONS/189-revision-tecnica-de-gastos-y-motor-de-deudas.md) D5; antes, GAS.14d cerrada, [ADR 189](DECISIONS/189-revision-tecnica-de-gastos-y-motor-de-deudas.md) D4; antes, 2026-11-21, GAS.14c cerrada, [ADR 189](DECISIONS/189-revision-tecnica-de-gastos-y-motor-de-deudas.md) D3; antes, GAS.14b cerrada, [ADR 189](DECISIONS/189-revision-tecnica-de-gastos-y-motor-de-deudas.md) D2; antes, GAS.14a cerrada, [ADR 189](DECISIONS/189-revision-tecnica-de-gastos-y-motor-de-deudas.md), pedido "Revisión técnica e implementación de mejoras en Gastos": nace GAS.14 con GAS.14b a 14e; antes, GAS.13h cerrada, cierra GAS.13, [ADR 188](DECISIONS/188-gastos-especificacion-integral.md) D7; antes, GAS.13g cerrada, [ADR 188](DECISIONS/188-gastos-especificacion-integral.md) D6; antes, GAS.13f cerrada, [ADR 188](DECISIONS/188-gastos-especificacion-integral.md) D6; antes, GAS.13e cerrada, [ADR 188](DECISIONS/188-gastos-especificacion-integral.md) D5; antes, GAS.13d cerrada, [ADR 188](DECISIONS/188-gastos-especificacion-integral.md) D4; antes, GAS.13c cerrada, [ADR 188](DECISIONS/188-gastos-especificacion-integral.md) D3; antes, GAS.13b cerrada, [ADR 188](DECISIONS/188-gastos-especificacion-integral.md) D2; antes, GAS.13a cerrada, [ADR 188](DECISIONS/188-gastos-especificacion-integral.md), tablero "Gastos · Rediseño integral": nace GAS.13 con GAS.13b a 13g; antes, 2026-11-20, GAS.12c y 12d cerradas, cierran GAS.12, [ADR 187](DECISIONS/187-cada-pestana-con-su-cifra-y-cada-vencimiento-con-su-pago.md) D3 y D4; antes, GAS.12b cerrada, [ADR 187](DECISIONS/187-cada-pestana-con-su-cifra-y-cada-vencimiento-con-su-pago.md); antes, GAS.12a cerrada, [ADR 187](DECISIONS/187-cada-pestana-con-su-cifra-y-cada-vencimiento-con-su-pago.md), pedido directo "Correcciones de cálculos y vencimientos, Gastos de Finko": nace GAS.12 con GAS.12b a 12d; antes, GAS.11d cerrada, cierra GAS.11, [ADR 186](DECISIONS/186-movimientos-encuentra-y-hormiga-por-frecuencia.md) D7; antes, GAS.11c cerrada, [ADR 186](DECISIONS/186-movimientos-encuentra-y-hormiga-por-frecuencia.md) D6; antes, GAS.11b cerrada, [ADR 186](DECISIONS/186-movimientos-encuentra-y-hormiga-por-frecuencia.md) D5; antes, GAS.11a cerrada, [ADR 186](DECISIONS/186-movimientos-encuentra-y-hormiga-por-frecuencia.md), pedido directo "Implementación y correcciones funcionales de Gastos": lo que el tablero de GAS.10 dejó fuera; nace GAS.11 con GAS.11b a 11d; antes, 2026-11-19, GAS.10g cerrada, cierra GAS.10 y GAS.9 (su GAS.9f era este tablero), [ADR 185](DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D8; antes, GAS.10f cerrada, [ADR 185](DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D7; antes, GAS.10e cerrada, [ADR 185](DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D6; antes, GAS.10d cerrada, [ADR 185](DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D5; antes, GAS.10c cerrada, [ADR 185](DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D4; antes, GAS.10b cerrada, [ADR 185](DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D3; antes, GAS.10a cerrada, [ADR 185](DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md), pedido directo con el tablero "Finko · Gastos móvil, propuesta integral", que es el que esperaba GAS.9f: nace GAS.10 con GAS.10b a 10g; antes, INI.7b cerrada, cierra INI.7, [ADR 184](DECISIONS/184-inicio-dos-fichas-en-la-banda-y-atencion-hoy-en-filas.md) D2; antes, INI.7a cerrada, [ADR 184](DECISIONS/184-inicio-dos-fichas-en-la-banda-y-atencion-hoy-en-filas.md), pedido directo con el tablero "Mejoras visuales de Inicio - Bancos, Efectivo y Atención hoy": nace INI.7 con INI.7b; antes, GAS.9g cerrada, [ADR 183](DECISIONS/183-gastos-que-cuadran.md); antes, GAS.9e cerrada, [ADR 183](DECISIONS/183-gastos-que-cuadran.md); antes, GAS.9d cerrada, [ADR 183](DECISIONS/183-gastos-que-cuadran.md); antes, GAS.9c cerrada, [ADR 183](DECISIONS/183-gastos-que-cuadran.md); antes, GAS.9b cerrada, [ADR 183](DECISIONS/183-gastos-que-cuadran.md); antes, GAS.9a cerrada, [ADR 183](DECISIONS/183-gastos-que-cuadran.md), pedido directo de correcciones de Gastos: nace GAS.9 con GAS.9b a 9e; antes, GAS.8h cerrada, ADR 182 D8; antes, GAS.8g cerrada, ADR 182 D7; antes, GAS.8f cerrada, ADR 182 D6; antes, GAS.8e cerrada, ADR 182 D5; antes, GAS.8d cerrada, ADR 182 D4; antes, GAS.8c cerrada, ADR 182 D3; antes, GAS.8b cerrada, ADR 182 D2; antes, GAS.8a cerrada, [ADR 182](DECISIONS/182-gastos-cada-cosa-con-su-forma-y-su-color.md), pedido directo con el tablero "Gastos de Finko · Rediseño móvil": nace GAS.8 con GAS.8b a 8h; antes, INI.6d cerrada, cierra INI.6; antes, INI.6c cerrada; antes, INI.6b cerrada; antes, INI.6a cerrada, [ADR 181](DECISIONS/181-inicio-bancos-y-efectivo-y-la-hamaca-que-cabe.md), pedido directo con el tablero "Mejoras visuales de Inicio": nace INI.6 con INI.6b a 6d; antes, MK.3b cerrada, cierra MK.3; antes, AH.9 cerrada, ADR 174; antes, MC.20c cerrada, cierra MC.20; antes, MC.20b cerrada, ADR 171; antes, MC.20a cerrada, ADR 171; antes, FAC.1 cerrada, [ADR 180](DECISIONS/180-la-pantalla-final-de-registro-es-una-factura.md), pedido directo sin tarjeta; GAS.C2 en pausa; antes, GAS.7g cerrada, cierra GAS.7; antes, GAS.7f cerrada; antes, 2026-11-18, GAS.7e cerrada; antes, GAS.7d cerrada; antes, GAS.7c cerrada; antes, GAS.7b cerrada; antes, entra la iniciativa GAS.7, Gastos en cuatro pestañas, [ADR 179](DECISIONS/179-gastos-en-cuatro-pestanas.md), tablero "Gastos móvil, rediseño de navegación"; GAS.7a cerrada; antes, GF.3 cerrada, [ADR 178](DECISIONS/178-elegir-es-seguir-en-el-gasto-fijo.md), pedido directo sin tarjeta; antes, GAS.6 y MK.3a cerradas, [ADR 173](DECISIONS/173-videojuegos-en-entretenimiento.md) y [172](DECISIONS/172-las-marcas-que-faltaban.md); antes, PAG.1 cerrada, [ADR 175](DECISIONS/175-a-donde-se-paga.md); antes, MC.19a y MC.19b cerradas juntas, cierra MC.19, [ADR 170](DECISIONS/170-tus-llaves-a-un-toque.md); antes, AVC.1d cerrada, cierra AVC.1; antes, AVC.1c cerrada: nace AVC.1d, deshacer desde la hoja de la tarjeta, que el ADR 169 D6 pedía y ninguna rebanada tomó; antes, GF.2 cerrada, [ADR 177](DECISIONS/177-el-gasto-fijo-en-cuatro-pasos-con-nombre.md), pedido directo sin tarjeta; antes, ANA.1d cerrada, cierra ANA.1; antes, ANA.1c cerrada; antes, ANA.1b cerrada; antes, ANA.1a cerrada; antes, entra la iniciativa ANA.1, Análisis en dos lentes, [ADR 176](DECISIONS/176-analisis-en-dos-lentes.md), tablero "Finko · Rediseño de Análisis"; antes, AVC.1b cerrada; antes, AVC.1a cerrada; antes, entra PAG.1, ¿a dónde se paga?, [ADR 175](DECISIONS/175-a-donde-se-paga.md), punto 9b del mismo pedido, que queda completo; antes, entra AH.9, ¿dónde lo guardas?, [ADR 174](DECISIONS/174-donde-lo-guardas.md), punto 2 del mismo pedido; antes, entra GAS.6, Videojuegos en Entretenimiento, [ADR 173](DECISIONS/173-videojuegos-en-entretenimiento.md), puntos 3 y 4 del mismo pedido: Celular sigue solo como gasto fijo; antes, entra la iniciativa MK.3, las marcas que faltaban, [ADR 172](DECISIONS/172-las-marcas-que-faltaban.md), puntos 3a, 4b, 5, 6 y 7 del mismo pedido; antes, entra la iniciativa MC.20, transferir y retirar, [ADR 171](DECISIONS/171-transferir-y-retirar-a-donde-fue-el-dinero.md), punto 11 del mismo pedido; antes, entra la iniciativa MC.19, tus llaves a un toque, [ADR 170](DECISIONS/170-tus-llaves-a-un-toque.md), punto 9a del mismo pedido; antes, entra la iniciativa AVC.1, un avance no es un gasto, [ADR 169](DECISIONS/169-un-avance-no-es-un-gasto.md), punto 10 del pedido "Revisión de servicios, categorías y movimientos"; antes, VIS.1b cerrada, cierra VIS.1; antes, VIS.1a cerrada, [ADR 168](DECISIONS/168-lo-importante-sin-desplazar.md); antes, OJO.1 cerrada, [ADR 166](DECISIONS/166-un-ojo-por-seccion.md); antes, GMF.1b cerrada; antes, GMF.1a cerrada, [ADR 165](DECISIONS/165-el-4x1000-segun-la-cuenta.md); antes, LIM.2 cerrada, [ADR 164](DECISIONS/164-limite-por-subcategoria.md); antes, SAL.1 cerrada, [ADR 163](DECISIONS/163-ninguna-cuenta-por-debajo-de-cero.md); antes, GAS.5c cerrada, [ADR 162](DECISIONS/162-en-que-fue-y-necesidad-o-deseo-en-cada-gasto.md); antes, GAS.5b cerrada: nace GAS.5 con lo que falta del pedido "Gastos día a día"; antes, GAS.5a cerrada, [ADR 161](DECISIONS/161-dia-a-dia-tino-anota-sin-flecha.md), pedido directo "Gastos día a día"; antes, GAS.C cerrada, [ADR 158](DECISIONS/158-el-recibo-de-gasto-es-un-comprobante.md), pedido directo: nace GAS.C2 con el arte que falta; antes, GAS.3 cerrada, ADR 156). Antes, 2026-11-16 (INI.4 cerrada, [ADR 155](DECISIONS/155-inicio-tino-descansa-en-la-hamaca.md), tablero "Inicio Tino descansa", sin tarjeta previa: pedido directo; antes, MOV.3b cerrada, ADR 154 D6; antes, MOV.3 cerrada, [ADR 154](DECISIONS/154-deshacer-un-movimiento.md), pedido directo; antes, INI.3 cerrada, [ADR 153](DECISIONS/153-inicio-control-del-pago-y-desplegable-de-cuentas.md), sin tarjeta previa: pedido directo; antes, INI.2f cerrada, cierra INI.2; antes, INI.2e cerrada; antes, INI.2d cerrada; antes, INI.2c cerrada; antes, INI.2b cerrada; antes, INI.2a cerrada, [ADR 152](DECISIONS/152-inicio-rediseno-saldo-al-centro-y-pago-en-hojas.md): nace INI.2 con INI.2b a 2f; antes, AH.1e cerrada; antes, AH.1d cerrada, cierra AH.1; antes, AH.1c cerrada; antes, AH.1b cerrada; antes, AH.1a cerrada, [ADR 150](DECISIONS/150-estados-de-pago-y-logos-en-inicio.md): nace AH.1 con AH.1b a AH.1d). Antes, 2026-11-15 (SUS.1c cerrada; antes, SUS.2d cerrada, cierra SUS.2; antes, SUS.2c cerrada; antes, SUS.2b cerrada; antes, SUS.2a cerrada, [ADR 147](DECISIONS/147-gusto-o-necesidad-hormiga-sin-adivinar.md); antes, SUS.1b cerrada; antes, SUS.1a cerrada, [ADR 146](DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md): nace la iniciativa SUS con SUS.1b a SUS.1d; antes, HF.3e cerrada, [ADR 144](DECISIONS/144-lo-que-finko-muestra-fuera-de-la-app.md); antes, REV.3a cerrada; antes, HF.1d-2 cerrada, cierra HF.1d; antes, HF.1d-1 cerrada, [ADR 143](DECISIONS/143-todo-cambio-de-saldo-deja-registro.md); antes, la iniciativa FORM.2, formularios por tarea, [ADR 142](DECISIONS/142-formularios-por-tarea.md), queda completa: FORM.2a a 2h cerradas; el canvas de diseño ya se aplicó y se borró). Antes, 2026-11-13 (REV.2c cerrada; REV.2b, ADR 141; REV.2a, ADR 140; antes, la poda, ADR 138). Historia completa de cierres (qué tarjeta, qué cambió, por qué) en [`CHANGELOG.md`](CHANGELOG.md); este archivo ya no la repite (regla de oro de arriba).

---

## Cómo usar este tablero

1. Elegir **una** tarjeta de "Pendientes" (o del backlog del usuario si hay una nueva).
2. Abrir la ficha de su sección en [`contexto/`](contexto/README.md): si el bloque de la funcionalidad existe y está vigente, trabajar desde ahí sin re-explorar el proyecto; si no existe, el primer paso de la tarea es el análisis profundo + escribir el bloque (`/CLAUDE.md` sección 3).
3. Moverla a "En proceso" con la fecha de inicio.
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
| ORI.1 | Orientación, vacíos y Tino en el teléfono: ORI.1b a 1g | Transversal | alta | nada |
| REV.3b | La app instalada tiene tus datos y la versión publicada (absorbe REV.5) | Transversal | alta | una prueba en un iPhone real y los datos del teléfono de Esteban |
| GAS.15 | Las pantallas del lienzo "Gastos · Rediseño integral" (páginas 3 a 7 y 9) | Gastos y Deudas | alta | nada |
| GAS.8 | Gastos en el teléfono: cada cosa con su forma y su color (tablero "Gastos de Finko · Rediseño móvil") | Gastos, Límites y Mis cuentas | alta | nada |
| GAS.5 | Pedido "Gastos día a día" (Tino con libreta espera el SVG de Esteban) | Gastos y transversal | alta | nada |
| SUS.1d | Vampiro: lo que pagas sin comprar nada | Transversal | no iniciar | que Esteban elija la superficie (Análisis o Atención hoy) |
| ANA.2 | Análisis en el escritorio con la estructura del teléfono | Análisis | no iniciar | ANA.1 completa y un tablero de escritorio |
| NUBE.4 | Bancos: extracto, conciliación y Finko Conectado (absorbe HF.4 y HF.5a) | Transversal | no iniciar | su propio ADR (finanzas abiertas) |
| A.5 | Dominio custom en Vercel | Mantenimiento | baja | que el usuario tenga el dominio registrado |
| E.2-2027 | Actualizar SMMLV + UVT a valores 2027 | Mantenimiento | alta (enero 2027) | publicación oficial de los decretos 2027 |
| E.3 | Verificar GMF y otras tasas si hay reforma tributaria | Mantenimiento | baja | que ocurra una reforma |
---

## Pendientes por sección

> **Lente de la auditoría de UX/producto (2026-07-21).** Recorrido de toda la app simulando a un usuario colombiano real. Sus 7 patrones son criterio de priorización, no tareas, y explican casi toda la lista de abajo. **Cerrados:** P2 (trabajo manual uno por uno), P4 (ledger de solo lectura), P5 (módulos que no comparten datos con el saldo) y P3 editar sin destruir (EDIT.1 cerrada el 2026-08-04 en sus 4 secciones; MC.17f cerrada el 2026-08-12 cierra el caso distinto de deshacer una transferencia). **Abiertos:** P1 datos que la app ya tiene y vuelve a pedir (queda solo `consumosTC`/`consignaciones` del monitor de renta, sin tarjeta propia: CFG.2a y CFG.2c cerraron el 2026-08-13 y la mitad `cuentaId` de MC.13e-2f ya había cerrado), ~~P6 se informa pero no se acciona~~ (**cerrado el 2026-08-13 con LIM.1c**: el motor único del [ADR 044](DECISIONS/044-motor-unico-de-sugerencia-por-categoria.md) convierte el patrón en un tope con monto y puerta; ANL.1 había cubierto la mitad "informar bien", no la de accionar, por decisión del [ADR 046](DECISIONS/046-analisis-interpreta-criterio-y-lenguaje.md) D3), P7 un concepto con cuatro implementaciones (ARQ.1 y ARQ.2 cerradas el 2026-08-02, ver `contexto/transversal.md`).
>
> **Alcance honesto del triaje:** se trió todo lo que el informe entregó enumerado. Su tabla "hallazgos por módulo" vino como vista filtrable y las fichas individuales no llegaron en texto: si Esteban quiere ese detalle triado uno por uno, hay que recuperarlo de la fuente.

Cada sección con tarjetas vivas tiene su satélite en `docs/board/`, mismo nombre que su ficha de [`contexto/`](contexto/README.md). El satélite es la fuente de la tarjeta completa; acá solo el enganche.

### Inicio (dominio `resumen`)

> **Iniciativa "IN.9 - Inicio en escritorio", cerrada** (sus cinco rebanadas, 2026-08-02). Detalle e historia: [`contexto/inicio.md`](contexto/inicio.md) y CHANGELOG. **PI8 sigue abierto** (contraste de los tokens `--fk-dom-*`, bajo el mínimo WCAG 1.4.11) y no viaja con INT.1: merece tarjeta de accesibilidad propia. Móvil no cambia salvo lo que IN.9a decidió.
>
> **DSK.1 acotó IN.9**: el [ADR 070](DECISIONS/070-inicio-centro-de-atencion-en-escritorio.md) reemplaza el reparto de escritorio que fijaron D3 y D4 del [ADR 057](DECISIONS/057-inicio-en-escritorio.md). "Personalizar accesos" no tiene entrada: el [ADR 101](DECISIONS/101-finko-del-adulto-decide-no-ensena.md) sacó Accesos rápidos de Inicio y "Tu progreso" del adulto. `resumen/logic.js` sigue sin consumidor desde el [ADR 087](DECISIONS/087-inicio-en-movil-tambien-avisa-y-no-resume.md): limpieza de paso, sin tarjeta (ADR 138 D1); `movimientosRecientes()` ya lo usa "Más".

### Calendario (dominio `agenda`)

_(Anti-duplicado, triaje 2026-07-08: las tres partes del brief "Auditoría UX/UI Calendario" ya tienen fuente única y no generan tarjeta aquí. Tinte de color en las tarjetas de evento → **IV.2c**; logos de marca en eventos → [ADR 029](DECISIONS/029-catalogo-de-marcas-por-categoria.md); picker de icono y categorías personalizadas reutilizables → iniciativa **CAT** en Transversal.)_

### Gastos (dominio `gastos`)

Cuatro tarjetas: **GAS.15**, las pantallas del lienzo "Gastos · Rediseño integral" ([ADR 190](DECISIONS/190-el-plan-de-deudas-del-lienzo.md)); **GAS.8**, el tablero "Gastos de Finko · Rediseño móvil" ([ADR 182](DECISIONS/182-gastos-cada-cosa-con-su-forma-y-su-color.md)); **GAS.5**, lo que falta del pedido "Gastos día a día" ([ADR 161](DECISIONS/161-dia-a-dia-tino-anota-sin-flecha.md)), y **GAS.C2**, en pausa desde la factura del [ADR 180](DECISIONS/180-la-pantalla-final-de-registro-es-una-factura.md), el arte que faltaba del comprobante ([ADR 158](DECISIONS/158-el-recibo-de-gasto-es-un-comprobante.md)). Detalle: [`board/gastos.md`](board/gastos.md).

### Ahorro (dominio `ahorro`)

**AHO.1**, Ahorro del lienzo ([ADR 212](DECISIONS/212-ahorro-del-lienzo.md)): AHO.1a a AHO.1g cerradas el 2026-12-03: el lienzo "Finko · Ahorro" queda aplicado entero (la cabecera, el riel de cinco, Todo, Metas, la libreta, la nueva meta, los aportes, Fondo, Reservas e Inversión). Falta el Redmi al 115 %. Detalle: [`board/ahorro.md`](board/ahorro.md). **AHO.2** ([ADR 213](DECISIONS/213-ahorro-sin-todo-como-gastos.md), 2026-12-04): sin la lente Todo; la cabecera de Ahorro es la de Gastos. **AHO.3** ([ADR 214](DECISIONS/214-compromiso-del-fondo-en-inicio.md), 2026-12-04): el compromiso del fondo que falta avisa en Inicio.

### Mis cuentas (dominio `tesoreria`)

### Por pagar (dominio `compromisos`)

Sin tarjetas: AVC.1 y PAG.1 cerradas el 2026-11-18. Detalle: [`board/deudas.md`](board/deudas.md).

### Configuración (dominio `config`)

Sin tarjetas abiertas: [`board/configuracion.md`](board/configuracion.md)

_(CFG.1 a CFG.6 cerraron completas. CFG.6, la auditoría móvil de Ajustes, cerró el 2026-11-03 con el [ADR 112](DECISIONS/112-ajustes-como-indice-en-el-telefono.md) sin esperar las fichas 17 a 19 de MOV.1: el [ADR 101](DECISIONS/101-finko-del-adulto-decide-no-ensena.md) ya había sacado Logros del adulto.)_

---

## Transversal (afecta varias secciones)

ORI.1, REV.3b, SUS.1d y NUBE.4 → [`board/transversal.md`](board/transversal.md) (ORI: iniciativa "orientación, vacíos y Tino en el teléfono", [ADR 215](DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md); SIT: iniciativa "cada dato en su sitio", SIT.1 y SIT.2 completas, [ADR 202](DECISIONS/202-cada-dato-en-su-sitio.md); MK.3: iniciativa "las marcas que faltaban", [ADR 172](DECISIONS/172-las-marcas-que-faltaban.md); SUS: iniciativa "Finko reconoce el tipo de gasto", [ADR 146](DECISIONS/146-finko-reconoce-el-tipo-de-gasto.md); FORM: iniciativa "formularios por tarea", [ADR 142](DECISIONS/142-formularios-por-tarea.md); HF: iniciativa "un hecho financiero se informa una sola vez", [ADR 091](DECISIONS/091-un-hecho-financiero-se-informa-una-vez.md), seis tarjetas desde el [ADR 138](DECISIONS/138-la-poda-del-tablero-del-13-de-noviembre.md); APR: iniciativa "Aprende y aplícalo", [ADR 092](DECISIONS/092-aprende-y-aplicalo-la-capa-de-aprendizaje.md) y [ADR 093](DECISIONS/093-perfiles-en-el-dispositivo-y-modo-nino.md), en Propuesta)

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
- Estado     : pendiente, programada para enero 2027
- Objetivo   : reemplazar `2027: null` por la entrada completa en `LEGAL_POR_ANIO` con los valores oficiales de Mintrabajo (SMMLV) y DIAN (UVT). Procedimiento paso a paso: [`OPERACION.md`](OPERACION.md) runbook 2.
- Secciones  : Transversal (constantes legales)
- Archivos   : `modules/core/constants.js`
- Depende de : publicación oficial de los decretos/resoluciones 2027
- Modelo     : Ligero

#### E.3 - Verificar GMF y otras tasas si hay reforma tributaria
- Prioridad  : baja
- Estado     : pendiente (ad-hoc, solo si hay reforma)
- Objetivo   : revisar si una reforma tributaria cambia el GMF (4x1000) u otras constantes.
- Secciones  : Transversal (constantes legales)
- Archivos   : `modules/core/constants.js`
- Depende de : que ocurra una reforma
- Modelo     : Ligero

_(Nota de mantenimiento anual: junto con E.2, cada enero agregar también la entrada del año en `IPC_OBSERVADO_POR_ANIO` con el cierre del DANE, ver E.5 en el CHANGELOG de 2026-07.)_

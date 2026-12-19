# Ficha de contexto: Tu informe

> Revisado: 2026-12-18 (MEJ.5).

> El informe de un periodo en PDF o en Excel, armado en el teléfono con lo que la persona registró. Etapa 5 de la nueva etapa de mejoras, [ADR 233](../DECISIONS/233-informes-en-excel-y-pdf.md). Reglas de uso y plantilla en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el respaldo JSON y el CSV de gastos ([`configuracion.md`](configuracion.md)); el CSV de un mes y el historial unificado que el informe lee ([`movimientos.md`](movimientos.md)); el panel de Análisis ([`analisis.md`](analisis.md)).

---

## Tu informe en PDF y en Excel (MEJ.5, [ADR 233](../DECISIONS/233-informes-en-excel-y-pdf.md))

- **Objetivo**          : que la persona tenga, sin internet y sin librerías, un archivo con lo que entró, lo que salió, sus cuentas y sus deudas de un periodo, para leerlo o pasarlo a quien le ayuda con sus cuentas.
- **Estado actual**     : estable. **MEJ.5 cerrada (2026-12-18)**: la hoja "Tu informe" con periodo y formato, el PDF (elegido de entrada) y el Excel.
- **Verificado contra** : commit `c2f16c00` (2026-12-18, SW v961).

**Dónde vive**

| Pieza | Archivo | Ancla | Nota |
|---|---|---|---|
| Lo que dice el informe (D2, D5) | `modules/dominio/informes/logic.js` | `datosDelInforme()`, `rangoDelInforme()`, `etiquetaDePeriodo()`, `numeroDeInforme()`, `PERIODOS_INFORME`, `AVISO_INFORME`, `DIA_AJUSTES_CON_FILA` | puro. Lee `movimientos/logic.js` y `compromisos/logic/modelo.js` (ADR 060) |
| El Excel (D3) | `modules/dominio/informes/excel.js` | `excelDelInforme()`, `_hojaDeTabla()` | Resumen, Movimientos, Gastos, Ingresos, Cuentas y Deudas (si hay). El resumen lee los totales de las otras hojas con fórmulas |
| El PDF (D4) | `modules/dominio/informes/pdf.js` | `pdfDelInforme()`; dentro: `cabeceraPrincipal()`, `cabeceraSiguiente()`, `tabla()`, `asegurar()` | una tabla que no cabe sigue en otra página con sus encabezados; el pie (aviso y "Página X de Y") se pinta al final con `enPagina()` |
| La hoja (D1) | `modules/dominio/informes/view.js` | `htmlHojaInforme()`, `textoDelPeriodo()`, `textoDelBoton()`, `FORMATOS_INFORME` | CSS `.informe*` en `styles/components/domain.css` (bloque "TU INFORME") |
| Abrir y descargar | `modules/dominio/informes/index.js` | acción `informe-abrir`; `change` y `submit` sobre `[data-informe-form]`; `_descargar()`, `_archivo()`, `_cargarLogo()` | carga `excel.js` y `pdf.js` con `import()` al abrir la hoja |
| Las dos puertas | `index.html` / `modules/dominio/config/view.js` | `#modal-informe`, tarjeta `.informe-entrada` en `#sec-analisis`; fila `informe-abrir` primera en "Más opciones" de `_renderDatos()` | CSS `.informe-entrada*` en `styles/components/analysis.css` |
| Los generadores | `modules/infra/zip.js` / `xlsx.js` / `pdf.js` | `armarZip()`, `crc32()`; `armarXlsx()`, `ESTILOS_XLSX`; `crearPdf()`, `aWinAnsi()`, `anchoDeTexto()`, `recortarTexto()`, `partirEnRenglones()` | puros. ZIP sin comprimir (MEJ.7 lo reusa); PDF 1.4 con Helvetica en WinAnsi, sin fuentes incrustadas |
| La descarga | `modules/infra/csv.js` | `descargarArchivo(nombre, contenido, tipo)` | `descargarCSV()` la usa |

**Recursos**: modal `#modal-informe` (teja `i-doc`), ícono `i-download`; el isotipo `assets/icons/icon-192.png` para el logo del PDF; colores de marca escritos en `infra/xlsx.js` e `informes/pdf.js` con el token que citan (`--fk-brand-bosque`, `--fk-brand-crema`, texto del tema claro).

**Dependencias y relaciones**: lee `S` (gastos, ingresos, aportes, transferencias, compromisos, ajustes, metas, apartados, cuentas) con `movimientosCompletos()`; no emite ni escucha eventos. En el perfil del niño `informe-abrir` no hace nada (`esPerfilNino()`).

**Riesgos**:
- Los saldos al inicio y al final se reconstruyen desde el saldo de hoy (ADR 143 D1). Antes del 2026-11-15 los ajustes a mano no dejaban fila: por eso el informe dice "aproximado" (D5). Si cambia esa fecha o el modelo de ajustes, revisar `DIA_AJUSTES_CON_FILA`.
- `pdf.js` solo escribe WinAnsi: un carácter nuevo que el español use y no esté en `aWinAnsi()` (por ejemplo otra comilla) se pierde en el PDF. Sumarlo a `_CP1252` o a `_CAMBIOS`.
- Los anchos de columna del PDF suman 532 puntos (carta con márgenes de 40). Una columna nueva obliga a rehacer los anchos de esa tabla.
- `excel.js` arma las fórmulas del resumen con filas fijas (encabezados en la fila 5, categorías desde la 17): mover una fila del resumen obliga a mover sus fórmulas.

**Cambios pendientes**: ninguno conocido. Gráficos dentro del Excel quedaron fuera (ADR 233, alternativas).

**Cambios realizados**: 2026-12-18 MEJ.5: la hoja "Tu informe", el Excel y el PDF (detalle en CHANGELOG).

# Ficha de contexto: Tu semana con Tino

> Revisado: 2026-12-24 (BUG-041).

> La tarjeta del lunes en Inicio y su hoja de tres pasos. Reglas de uso en [`README.md`](README.md).

- **Objetivo**          : un motivo para volver cada semana, con hechos y sin castigo ([ADR 269](../DECISIONS/269-tu-semana-con-tino.md)).
- **Estado actual**     : estable, solo en el teléfono.
- **Verificado contra** : SEM.1 (2026-12-22, SW v1037), a 320, 360 y 390 px en los dos temas.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Cuándo sale | `modules/infra/semana.js`, `modules/ui/semana.js` | `semanaPendiente()`, `semanaALaVista()` |
| Los datos de cada paso | `modules/infra/semana.js` | `resumenSemana()`, `loBueno()`, `comoTeFue()`, `opcionesParaCuidar()`, `pagosDeLaSemana()` |
| La tarjeta y los pasos | `modules/ui/semana.js` | `htmlComoTeFue()`, `htmlLoBueno()`, `htmlLoQueSigue()`, `htmlPaso()` |
| Contenedores | `index.html` | `#panel-semana`, `#modal-semana` |
| Estilos | `styles/identidad.css` | bloque "SEM.1 (ADR 269)"; la tarjeta y las filas usan las del regreso (`.regreso__*`) |
| Pruebas | `tests/unit/semana.test.js`, `tests/e2e/semana.test.js` | |

**Dependencias**: `esDelDiaADia()`, `vencimientoDeCadaPago()`, `pagosPendientesDelMes()`, `compromisosProximos()`, `S.config.semanaVista` y `S.config.semanaCuidar`.

**Riesgos**

- Una prueba E2E de Inicio en teléfono con el reloj entre lunes y miércoles, gastos de antes y la guía completa verá esta tarjeta, y no la hamaca.
- Los estilos de la tarjeta son los de [`regreso.md`](regreso.md): un cambio allá se ve acá.

**Cambios pendientes**: ninguno.

**Cambios realizados**: 2026-12-22 SEM.1. 2026-12-24 BUG-041 ([ADR 302](../DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)): los pagos de la semana cuentan el ingreso que llega antes.

# ADR 299 - Finko guarda el total de cada fin de mes (NIV.3a)

**Estado:** Aceptada y aplicada (2026-12-24, SW v1073).
**Fecha:** 2026-12-24
**Autores:** Esteban (aprobó el 2026-12-24 las estadísticas de Avanzado y "guardar cada mes desde ya"). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **Adelanta** la parte de datos del [230](230-niveles-de-experiencia.md) D11 (la foto mensual del patrimonio) y **cambia** cómo se guarda: sin bump de schema. Usa las cifras de "Lo que realmente tienes", como las dejó el [295](295-errores-pequenos-de-la-revision.md). La pantalla viene después: [propuesta aprobada](../relevo/estadisticas-avanzado.md).

---

## Contexto

1. Avanzado tendrá una gráfica que responde "¿Crece lo que tengo?": lo que tienes menos lo que debes, mes a mes.
2. Finko solo guarda lo de hoy. **Un mes que no se guarda no se puede recuperar después.**
3. La pantalla espera el diseño de Análisis. Si se guarda desde ya, la gráfica nace con historia.

## Decisión

### D1. Una fila por mes, por partes

`S.cierresMes`: `{ id: 'YYYY-MM', cuentas, metas, apartados, inversiones, porCobrar, deudas }`, en pesos.

- Las cifras salen de `calcularActivos()` y `calcularPasivos()`: las mismas de "Lo que realmente tienes". Una cifra no da distinto en dos secciones.
- "Lo que tienes" es la suma de las cinco primeras. No se guarda aparte: una suma guardada puede contradecir a sus partes.
- Por partes, porque la gráfica va a tener que explicar por qué subió o bajó, y eso tampoco se recupera después.

### D2. El mes en curso sigue a los datos; el que terminó no se toca

- Se pone al día al abrir, con cada cambio y al volver a la app en otro mes (`vigilarCambioDeMes()`).
- Al cambiar de mes, la fila anterior queda como estaba. Es el cierre de verdad **aunque la persona no abra Finko el último día**: con la app cerrada, nada cambia.
- Si nada cambió, no se escribe.

### D3. Nada inventado

- Un mes en que no se abrió Finko no se rellena. Quien lea la historia decide cómo mostrar el hueco.
- Quien aún no anota nada no empieza una historia en cero.

### D4. En los tres niveles y sin mostrarse

Quien pase a Avanzado encuentra su historia. No hay pantalla, aviso ni dato nuevo a la vista en ningún nivel.

### D5. Sin bump de schema

Ausente se lee como `[]` (`_applyToS`), como los recordatorios del [292](292-tus-recordatorios.md) D1. Va sola en el respaldo, vuelve al recuperarlo y se borra con "borrar todo". Un respaldo de antes abre igual.

### D6. Con cuenta, cada mes viaja por separado

Entra en `COLECCIONES` (`infra/nube-sync.js`): dos teléfonos con meses distintos quedan con los dos. En el mismo mes gana el último cambio, como en lo demás.

Son datos derivados: no cuentan como "tienes datos" al volver a Finko (`infra/regreso.js`), al entrar a la cuenta (`infra/nube.js`) ni en la lista de lo que se va a borrar (`config/borrado.js`).

## Límites conocidos

- Un gasto anotado en enero con fecha de diciembre no corrige el cierre de diciembre. La pantalla puede ajustarlo con `fecha` y `fechaCreacion`.
- Si la persona devuelve el reloj del teléfono, el mes de ese reloj se actualiza con lo de hoy.
- Un respaldo recuperado trae los cierres que tenía ese día.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Guardar solo dos totales: tienes y debes | no deja explicar por qué cambió, y ese detalle no se recupera |
| Guardar el último día del mes | casi nadie abre la app justo ese día |
| Reconstruir los meses de atrás desde los movimientos | metas, inversiones y deudas no guardan toda su historia: serían cifras inventadas |
| Bump de schema con migración (lo que pedía el 230 D11) | no hay nada que migrar: la lista nace vacía |
| Esperar a tener la pantalla | cada mes de espera es un mes menos en la gráfica |

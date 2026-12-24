# Ficha de contexto: Límites en el teléfono

> Revisado: 2026-12-23.

> Los límites en el celular ([ADR 290](../DECISIONS/290-limites-dice-cuanto-queda.md)).
>
> **Qué NO buscar acá:** el computador, el plan por grupos y el límite de una sola parte ([`limites.md`](limites.md)); el formulario del + ([`mano.md`](mano.md)); el aviso en Inicio ([`por-resolver.md`](por-resolver.md)).

- **Objetivo**       : saber cuánto queda para gastar y en qué.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px).
- **Verificado contra**: LIM.3 (2026-12-23, SW v1061).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Las cuentas | `modules/dominio/presupuesto/limites-mes.js` | puro: `limitesDelMes()`, `sinLimite()`, `valorSugerido()`, `conMontoNuevo()`, `gastosPequenos()` |
| La pantalla | `modules/dominio/presupuesto/telefono.js` | `htmlLimitesTelefono()`; la llama `renderPanelPresupuesto()` de `view.js` |
| Lo que se abre | `modules/ui/recibo-limite.js` | `#modal-limite`: un límite, quitar, el mes, los gastos pequeños |
| Poner y cambiar | `modules/ui/mano.js` | `abrirMano({ tipo: 'presupuesto', con })`; `cambia` es la categoría que se vino a cambiar |
| Estilos | `styles/limites.css` | la portada y las rayas, en `aspecto.css` |

**Riesgos**:

- El mes va 0-11 en `limites-mes.js` y 1-12 en `logic.js`.
- Todo cambio de `montoMensual` pasa por `conMontoNuevo()`. Si no, los meses pasados se miden con el límite nuevo.
- `recibo-limite.js` se inicia después de los dominios: envuelve `limite-detalle` y `nuevo-presupuesto`, que en el computador siguen siendo los de siempre.
- Los gastos pequeños ya están contados en su categoría: no se suman al total.
- El límite de gastos pequeños del ADR 092 solo se ve si ya existía; abre su hoja anterior.

**Cambios pendientes**: "Solo una parte" dentro del + (MANO.2); borrar lo que quedó sin uso (LIM.4).

**Cambios realizados**: 2026-12-23 LIM.3: la sección nueva, "cerca" desde el 80 % y el límite de cada mes (detalle en CHANGELOG).

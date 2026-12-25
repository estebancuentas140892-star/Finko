# Ficha de contexto: Finko te aconseja

> Revisado: 2026-12-24.

> El consejo de Inicio en el celular ([ADR 286](../DECISIONS/286-finko-te-aconseja-en-inicio.md)).
>
> **Qué NO buscar acá:** lo pendiente ([`por-resolver.md`](por-resolver.md)); el plan de pago ([`deudas-telefono.md`](deudas-telefono.md)).

- **Objetivo**       : ayudar a decidir con los datos de la persona, sin llenar la pantalla.
- **Estado actual**  : aplicada en el teléfono (bajo 1024 px).
- **Verificado contra**: ASP.2 (2026-12-24, SW v1081).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Cuál sale, sus textos y sus cifras | `modules/ui/consejos-cuales.js` | puro; el orden está en `_EN_ORDEN` |
| La tarjeta, la hoja `#modal-consejo` y los botones | `modules/ui/consejos.js` | acciones `consejo-*` |
| Cuándo se pinta | `modules/ui/atencion-hoy.js` | `_deAhora()` lo calcula con las cifras de Inicio |
| Lo que se dejó | `config.consejosDejados` | `{ clave: 'YYYY-MM-DD' }`, una semana |
| Estilos | `styles/consejos.css` | capa `captura` |

**Reglas**

- Título y máximo dos líneas, iguales en los tres niveles; el detalle va en `porque` ([ADR 301](../DECISIONS/301-el-estilo-nuevo.md) D6).
- Uno a la vez, y ninguno más el día en que ya respondió a uno.
- Sin ritmos del día 1 al 7, ni para quien dejó de anotar.
- No regaña, no promete un aviso que la app no da y no recomienda bancos.
- Con el ojo cerrado no hay cifras ni barras.
- La cifra se pide a la función de su sección; no se vuelve a calcular.

**Pendiente**

- Verlo en un iPhone y un Android reales, y con lector de pantalla.
- Ajustar el orden y los umbrales con el uso.

**Cambios realizados**

- 2026-12-24 ASP.2 (ADR 301): un dato por línea y el mismo texto en los tres niveles.
- 2026-12-24 BUG-041 ([ADR 302](../DECISIONS/302-lo-que-falta-cuenta-lo-que-llega-antes.md)): lo que falta cuenta el ingreso que llega antes; lo que sobra, no.
- 2026-12-23 INI.13: avances seguidos y límite que se acerca. Leen los avisos del motor que también usa "Ten cuidado".
- 2026-12-23 CON.1 (ADR 286): la tarjeta, sus ocho consejos y sus hojas.

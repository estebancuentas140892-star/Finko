# El paso entre claro y oscuro (Astrid, 2027-01-02)

> Para qué sirve este archivo:
> - Qué pidió Astrid y cómo se hace hoy.
> - Qué muestra quedó para escoger.

**Pedido:** el salto es muy fuerte; quiere ver cómo se va aclarando u oscureciendo. En iPhone se ve bien y en su Redmi Note 11 no.

**Hoy** (`modules/ui/shell.js`, `conFundido()`): fundido del navegador de 220 ms (`styles/themes.css`). Sin ese fundido, cambian solo colores lisos en 280 ms y los degradados saltan. Con animaciones quitadas en el celular, cambio directo.

**Causa en el Redmi: sin confirmar.** La muestra la dice en pantalla.

**Muestra** (privada, con datos inventados; el Inicio real): <https://claude.ai/artifact/49UdYr4BzwLm6jLutxir1s>

| Opción | Qué hace |
|---|---|
| 1. Poco a poco (recomendada) | El mismo fundido, en 900 ms |
| 2. Amanecer | El claro sube desde abajo; el oscuro baja desde arriba |
| 3. Penumbra | Un velo cubre, cambia y se retira. No depende del fundido del navegador |

**Reglas:** se respeta "reducir movimiento". No se programa hasta que Astrid escoja. Publicar, con Opus.

**Toca también:** el cambio de nivel usa el mismo `conFundido()`.

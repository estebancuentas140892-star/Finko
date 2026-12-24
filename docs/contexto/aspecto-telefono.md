# Ficha de contexto: El aspecto del teléfono

> Revisado: 2026-12-23.

> La portada de color, la hoja y los botones redondos del celular ([ADR 285](../DECISIONS/285-el-aspecto-del-telefono.md)).
>
> **Qué NO buscar acá:** qué muestra cada sección (su ficha); el computador y el niño, que no cambian.

- **Objetivo**       : que Finko se vea moderno sin perder rapidez ni contraste.
- **Estado actual**  : aplicado bajo 1024 px en Inicio, Gastos (cuatro pestañas), Más, Buscar, Registrar y Primer uso.
- **Verificado contra**: portada de Límites (2026-12-23, SW v1062).

**Dónde vive**

| Pieza | Archivo | Nota |
|---|---|---|
| Todo el aspecto | `styles/aspecto.css` | capa `aspecto`, después de todas las secciones; índice en su cabecera |
| Los colores | `--fk-portada-*`, `--fk-raya-*`, `--fk-ini-*` | `tokens.css` (oscuro) y `themes.css` (claro) |
| Qué bloque dibuja la portada | clase `.portada` | el último bloque de arriba de cada sección |
| El color de la barra del sistema | `modules/ui/shell.js` | `sincronizarColorBarra()`; una pantalla completa lo pide con la clase `con-portada` |

**Poner la portada en otra sección**: dar `--portada-1` y `--portada-2` a la sección, `isolation: isolate`, y la clase `.portada` al último bloque de arriba. Se ajusta con `--portada-aire` (espacio antes de la hoja), `--hojas-suben` y `--degrada-antes`.

**Riesgos**

- No terminar un selector en `:is(…)`, `*` o `:not(…)`: se compara con toda la página y costó un 35 % más de estilo.
- axe no ve el degradado. Un color nuevo se agrega a `tests/unit/portadas.test.js`.
- Las reglas llevan `body:not(.kid)`: el niño tiene su propia piel.
- La hoja no es un elemento: es el fondo de la página. Lo que siga a la portada no debe llevar un fondo de lado a lado hasta pasar la curva.

**Pendiente**

- Ahorro, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes, cuando estén dibujadas.
- Verlo en un iPhone y un Android reales.

**Cambios realizados**

- 2026-12-23: Límites deja el color de Día a día y usa el suyo.
- 2026-12-23 ASP.1 (ADR 285): portada, hoja, botones y Deudas corta en Principiante.

# ADR 313 - El diseño completo es el de todos, y el sencillo solo donde hace falta (PERF.20)

**Estado:** Aceptada (2026-12-25).
**Fecha:** 2026-12-25
**Autores:** Esteban (pidió el mismo diseño en todos, adaptado a cada celular, con el moderno como original). Claude Opus 5.6 (medición, propuesta e implementación).
**Relación:** conserva el aspecto del [285](285-el-aspecto-del-telefono.md) y el [301](301-el-estilo-nuevo.md). Completa el [294](294-los-archivos-se-juntan-al-publicar.md), que arregló abrir la app, no usarla.

---

## Contexto

1. Finko iba mejor en un iPhone que en un Redmi Note 11 (4 GB, procesador de gama media).
2. La sospecha era el diseño nuevo: sombras, degradados y brillos. Se midió antes de quitar algo.
3. Lo que frenaba era otra cosa, y estaba en todos los celulares: en uno rápido no se nota.

| Causa | Qué hacía |
|---|---|
| `body:has(.modal-overlay[data-open]) .install-banner` | Cada toque recalculaba la página entera (unos 2.100 elementos) tres o cuatro veces |
| `transition-duration: 0.01ms` sobre todo, con "Quitar animaciones" | Cada elemento que cambiaba arrancaba una transición de todas sus propiedades: quien quitaba el movimiento tenía la app más lenta |

Las cifras: [`BASELINE.md`](../../scripts/perf/BASELINE.md), PERF.20.

## Decisión

### D1. Ningún `:has()` cuelga de lo que contiene toda la pantalla

`html`, `body`, `.app-shell` y `#main-content` no llevan `:has()`. En su lugar: un hermano (`~`), un atributo que ya existe o una clase puesta desde JS. Lo cuidan `estilos-rapidos.test.js`, que lee los estilos, y `equipo-limitado.test.js`, que cuenta en el navegador cuántos elementos recalcula un toque.

### D2. Sin movimiento es `transition: none`

Con "Quitar animaciones" las transiciones no existen, en vez de durar casi nada. Ningún código espera `transitionend`. Las animaciones sí conservan su duración mínima: el aviso de lo guardado espera `animationend`.

De paso, Registrar vuelve a abrir listo para escribir el valor con "Quitar animaciones": antes el campo no quedaba activo.

### D3. El diseño completo es el de todos

Las sombras no se notan en la medición, y los degradados y los logos con brillo pesan poco al lado de lo que se arregló. No se simplifica nada para todos.

### D4. El sencillo sale según lo que el equipo puede, no por su marca

`infra/equipo.js` pone `data-detalle="sencillo"` en `<html>` antes de pintar:

| Equipo | Diseño |
|---|---|
| 3 GB de memoria o menos | Sencillo |
| 4 GB y procesador de cuatro núcleos | Sencillo |
| Los demás, también el Redmi Note 11 | Completo |
| iPhone y Firefox, que no dicen su memoria | Completo |

- **Qué cambia hoy:** el mismo diseño, sin movimiento. El navegador hace cerca de la mitad del trabajo de estilo al cambiar de ventana.
- **Los logos:** cuando se apruebe su versión sencilla, sale con ese mismo atributo.
- No se guarda ni viaja a la nube: es del equipo, no de la persona.

## Límites conocidos

- Se midió en un celular lento simulado. Falta sentirlo en el Redmi Note 11.
- Un iPhone muy viejo recibe el diseño completo: Safari no deja saber qué equipo es.
- No se puede cambiar a mano. Una opción en Ajustes necesita su dibujo.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Quitar sombras y brillos a todos | No era la causa, y el diseño moderno es el original |
| Decidir por marca o modelo | La lista envejece, y el nombre del modelo no siempre llega |
| La nota de procesador de Chrome (`cpuPerformance`) | Cuenta sobre todo los núcleos: el Redmi Note 11 sacaría la misma nota que uno de gama alta. Safari se opone a tenerla |
| Medir los cuadros mientras se usa | Con el ahorro de batería, un iPhone va a la mitad de cuadros y pasaría por lento. Se retoma si un equipo con el diseño completo se sigue sintiendo lento |

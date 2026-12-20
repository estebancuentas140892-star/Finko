# ADR 249 - La pantalla no se agranda con los dedos

**Estado:** Aceptada y aplicada (2026-12-20, SW v1005).
**Fecha:** 2026-12-20
**Autores:** pedido de la persona dueña del proyecto ("con los dedos se puede ampliar la pantalla y muchas personas mayores pueden hacer esto por error"); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Supera** la decisión de mayo de 2026 (punto 7 de la entrada de `viewport-fit=cover` en [changelog 2026-05](../changelog/2026-05.md)): "permite zoom del usuario (accesibilidad: no bloqueamos zoom)". **Se apoya en** [ADR 229](229-tu-letra-y-tus-categorias.md) ("Tu letra") y [ADR 199](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) (legible de 320 a 440 px con la letra del sistema al 130 %). No toca el ADN.

---

## Contexto

En el teléfono, un pellizco o un doble toque ampliaba la página hasta 5 veces (`maximum-scale=5`). Una persona mayor lo hace sin querer al tocar con dos dedos o al tocar dos veces un botón: la pantalla queda cortada a los lados, los botones fuera de la vista y no sabe cómo volver. Finko ya se diseña para leerse sin ampliar (ADR 199), y quien necesita letra más grande tiene "Tu letra" (ADR 229), que agranda todo sin cortar nada.

## Decisión

### D1. Sin pellizco ni doble toque en el teléfono

- `html { touch-action: pan-x pan-y; }` (`styles/reset.css`): se desplaza en las dos direcciones; el pellizco y el doble toque para ampliar quedan fuera. Lo respetan Chrome en Android y Safari en iOS para el doble toque.
- Safari en iOS no respeta `touch-action` para el pellizco: `modules/ui/sin-zoom.js` cancela `gesturestart`, `gesturechange` y `gestureend`.

### D2. El viewport no cambia

`maximum-scale=5` se queda. iOS ignora `maximum-scale` y `user-scalable` desde la versión 10, y bajarlos lo marca axe como falla grave (`meta-viewport`, WCAG 1.4.4). Con D1 alcanza.

### D3. La lupa del sistema y el zoom del computador siguen

El zoom de accesibilidad del sistema (iOS: Ajustes > Accesibilidad > Zoom; Android: Ampliación) no pasa por la página y sigue funcionando. En el computador, Ctrl y + también.

## Alternativas rechazadas

- **`user-scalable=no` y `maximum-scale=1`.** iOS lo ignora y axe falla en todas las pruebas de accesibilidad.
- **Cancelar `touchmove` con dos dedos.** Un oyente no pasivo en el documento frena el desplazamiento de toda la app.
- **Dejar el zoom.** Es el error que la persona vio en sus usuarios: ampliar por accidente, no por necesidad.

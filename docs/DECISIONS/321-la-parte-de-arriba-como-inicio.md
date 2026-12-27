# ADR 321 - La parte de arriba de cada sección, como la de Inicio

**Estado:** Aceptada y aplicada (2026-12-26, SW v1096).
**Fecha:** 2026-12-26
**Autores:** el usuario (lo pidió) y Claude Opus 5.6 (lo programó).
**Relación:** solo en el teléfono, **cambia** la portada del [285](285-el-aspecto-del-telefono.md) (la hoja que sube, las hojas del logo y la cifra centrada) y lleva a todas las secciones la forma del [308](308-el-total-y-lo-que-puedes-gastar.md), D4. **Conserva** un color para cada parte ([272](272-un-color-para-cada-parte.md)) y las pestañas de Gastos. El computador y el niño no cambian.

---

## Contexto

La portada de Gastos llevaba dos hojas del logo en blanco translúcido, y su cifra iba centrada. Inicio ya era otra cosa: lisa, alineada a la izquierda y con la curva de la barra de abajo. Ahorro, Mis cuentas, Movimientos, Me deben, Calendario, Análisis y Ajustes ni siquiera tenían portada. El usuario pidió quitar la figura y organizar todas igual que Inicio.

## Decisión

### D1. Sin figuras encima del color

Salen las hojas del logo de todas las portadas, también del primer uso, y los aros claros de las tarjetas de Mis cuentas, Calendario y Análisis.

### D2. Una sola forma

- El degradado termina con la curva y la línea de la barra, y una sombra suave. Ya no sube una hoja clara. Solo el primer uso la conserva, porque ahí no hay barra.
- El color cambia solo de izquierda a derecha, y poco: el nombre, las pestañas y la cifra se ven como un solo bloque, también al bajar. La primera versión (SW v1096) oscurecía hacia abajo y dejaba una línea bajo las pestañas; el usuario la vio y se corrigió el mismo día.
- Todo a la izquierda, en el orden de Inicio: de qué es la cifra, en dorado claro; la cifra, de blanco a plata; y lo que la acompaña.
- Los íconos de arriba, plateados y sin círculo. Se tocan en los mismos 44 px o más.

### D3. Cada sección con su color

- Cambia el color, no la forma. Movimientos, Calendario, Análisis y Ajustes estrenan el suyo, el mismo de su sello en Más.
- En Mis cuentas y Calendario, la cifra principal pasa a la portada. En Ahorro la cierran las pestañas, que siguen a la vista al bajar.
- En Movimientos, Me deben, Análisis y Ajustes la portada es el nombre: lo que sigue es una lista, unas opciones o una tarjeta que ya se entiende sola.

### D4. Las pestañas de Ahorro, como las de Gastos

Con la letra grande quedan dos y dos, sin deslizar, como decidió el [276](276-dia-a-dia-por-piezas.md) para Gastos. Antes eran un renglón que se deslizaba ([215](215-orientacion-vacios-y-tino-en-el-telefono.md), D6): podía esconder una pestaña, y su borde desvanecido dejaría un hueco en la portada.

### D5. El dorado es más claro que el de Inicio

El dorado de Inicio no alcanza el contraste sobre naranja y amarillo. Las demás usan `--fk-portada-rotulo`, que se lee en todos los colores, en claro y en oscuro (`portadas.test.js`).

## Alternativas rechazadas

| Alternativa | Por qué no |
|---|---|
| Todas en el verde de Inicio | Se pierde el color que dice en qué parte se está |
| Quitar la figura solo en Gastos | Quedarían dos formas de portada, y el pedido era para todas |
| Subir también la cifra de Análisis | Va después de sus pestañas y del mes: arriba quedaría lejos de lo que la cambia |

## Consecuencias

- Las siete secciones que faltan por dibujar cambian solo arriba. Por dentro esperan su dibujo (RELEVO, sección 3), y ese dibujo parte de esta portada.
- Fijos cambia solo por la hoja de estilos compartida: sus archivos no se tocaron.

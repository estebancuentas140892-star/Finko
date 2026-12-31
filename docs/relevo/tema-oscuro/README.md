# El tema oscuro de toda la app

> **Para qué sirve este archivo:** que cualquier cuenta siga el tema oscuro que pidió Esteban el 2026-12-31. Es una muestra: la app no cambia.

**El pedido:** con el tema claro quedó totalmente satisfecho ([ADR 360](../../DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md)). Quiere uno oscuro igual, en todos los apartados, y ver "ese azul": el fondo de la calculadora de noche (`--fk-teclas-hueco`, PR 309).

## Las cuatro opciones ([imagen](las-cuatro.jpg))

Cambian el fondo, las tarjetas neutras, las teclas y los botones de plata. La portada de cada apartado, la barra y el + no cambian.

| Opción | Fondo | Tarjetas |
|---|---|---|
| **1. Azul y piedra** (recomendada, [en todos los apartados](1-todos-los-apartados.jpg)) | su azul | gris piedra |
| 2. Todo azul | su azul | azul más claro |
| 3. Verde de noche | el verde del claro, de noche | verde |
| 4. Gris piedra | gris | gris piedra |

**Por qué la 1:** es el azul que señaló, con las mismas teclas grises de la calculadora, y cumple "cada espacio, su color" ([ADR 392](../../DECISIONS/392-como-te-llamas-con-paisaje.md) D13). La 2 y la 3 dejan casi todo de un color.

## Cómo sacar las muestras

`FK_OTRA=<copia de claude/project-thread-qj7g1a> node docs/relevo/tema-oscuro/muestra.mjs <carpeta> [opciones] [pantallas]`. Colores en `1-*.css` a `4-*.css`; lo común, en `comun.css`.

## Medido y por corregir

- Texto blanco sobre tarjeta, 10 a 1; texto de apoyo sobre tarjeta, 7,4 o más.
- **Se quedan cortos sobre la tarjeta nueva y hay que aclararlos** (menos de 4,5): los tonos fuertes de Metas, Mis cuentas y Movimientos, `--fk-danger` y `--fk-info-text`.
- **En la 1 y la 2,** Fijos y Mis cuentas ya son azules arriba: se separan menos del fondo que los demás.
- **Sin probar:** otros tamaños de celular, letra al 130 %, Principiante y Avanzado, y el resto de ventanas.

## Siguiente paso

Que escoja. Lo escogido se monta en el lienzo y, aprobado, va a la app con su ADR (el archivo espejo de `styles/claro.css`).

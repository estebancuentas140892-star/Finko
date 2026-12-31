# El tema oscuro de toda la app

> **Para qué sirve este archivo:** que cualquier cuenta siga el tema oscuro que pidió Esteban el 2026-12-31. Es una muestra: la app no cambia.

**El pedido:** con el tema claro quedó totalmente satisfecho ([ADR 360](../../DECISIONS/360-el-fondo-verde-claro-y-los-botones-que-flotan.md)). Quiere uno oscuro igual, en todos los apartados, y ver "ese azul": el fondo de la calculadora de noche (`--fk-teclas-hueco`, PR 309).

## Qué escogió

**"Azul y piedra"** (Esteban, 2026-12-31; [imagen](../../aprobado/tema-oscuro.jpg)): fondo y ventanas con el azul de la calculadora; tarjetas, teclas y botones de plata en gris piedra. No cambian la portada de cada apartado, la barra ni el +. **Escoger no es aprobar:** está en el lienzo, "Otras ventanas", "Toda la app: el tema oscuro", y falta su visto.

**No escogió:** todo azul, verde de noche ni todo gris.

## Cómo sacar las muestras

`FK_OTRA=<copia de claude/project-thread-qj7g1a> node docs/relevo/tema-oscuro/muestra.mjs <carpeta> [opciones] [pantallas]`. Con `ANCHO`, `ALTO`, `LETRA` y `NIVEL`, los demás casos.

## Medido

- Texto blanco sobre tarjeta, 10 a 1; texto de apoyo, 7,6. Sobre los botones grises, 4,7.
- Se aclararon Metas, Mis cuentas, Movimientos, lo vencido y los avisos azules, que quedaban en menos de 4,5.
- Visto en 320, 393 y 430 px, letra al 130 % y en los tres niveles: nada se sale por los lados.
- **Sin probar:** alto contraste, celular acostado, celular limitado y las ventanas que no están en el lienzo.

## Siguiente paso

Con su visto: ADR, `styles/oscuro.css` (espejo de `styles/claro.css`, sale de `comun.css` y `1-azul-y-piedra.css`) y las pruebas completas. El niño y el computador conservan los suyos. Primera impresión y Registrar ya tienen su noche: se une con los PR 309 y 281 sin pisarlos.

**El lienzo está casi lleno:** 494 de 512 archivos. Por eso las capturas van en cinco tiras, una por grupo.

# ADR 353: Las categorías con grosor, y dos tonos que se confundían

- **Fecha:** 2026-12-27
- **Estado:** Vigente. Completa el [ADR 322](322-el-metal-de-los-bancos-en-los-iconos-propios.md) y cambia dos tonos del [ADR 319](319-los-iconos-propios-y-moto-aparte-de-carro.md).
- **Alcance:** todos los íconos propios (`p-*`): categorías de Día a día y de Fijos, y las partes de Más. Los dibujos del usuario no cambian.

## Contexto

Con los logos con más cuerpo ([349](349-el-aviso-de-un-pago-y-los-logos-en-claro.md)) y la barra con relieve ([352](352-la-barra-con-relieve-y-la-placa-pareja.md)), las categorías se veían planas y pequeñas al lado. El usuario pidió que fueran más visibles y fáciles de identificar, y escogió el grosor de la barra.

## Decisión

- **D1. Cada ícono lleva un canto en un tono hondo de su propio color,** y su sombra. No el gris de la barra: las categorías van sobre fondos claros.
- **D2. Volumen dentro del metal:** un brillo en el borde de arriba y sombra hacia el pie. Va en el dibujo que escribe `scripts/metal-iconos.js`; el canto, en `infra/cantos.js`, que escribe el mismo script.
- **D3. El canto es un `box-shadow`, no un filtro,** para que una lista larga se deslice bien. La pizza y la claqueta sí usan filtro, porque dejan un vacío por fuera y su canto sigue la figura. En un celular limitado no hay sombra difusa ni filtro.
- **D4. En Día a día, más grandes:** 48 px en la lista (antes 42) y 40 en "En qué se va" (antes 34). La fila mide lo mismo.
- **D5. Antojos pasa a crema y Mascotas, a un morado más oscuro.** Se confundían con Mercado y con Familia. `metal-iconos.test.js` avisa si dos categorías de Día a día vuelven a parecerse.

- **D6. El logo del banco sale de encima del dibujo** y va pequeño, junto al valor. Tapaba una esquina, y con ella parte de lo que hace reconocible al dibujo. En la lista de una sola categoría sigue siendo el ícono de la fila, salvo que haya logo de la empresa.

## Alternativas rechazadas

- **El borde y la sombra de los logos, sin canto:** se probó junto a esta; más discreto, se separaba menos del fondo.
- **El ícono de 56 px, con el banco encima:** crece, pero sigue tapado, y la lista se alarga.
- **Dibujos con menos líneas para tamaños pequeños:** queda para después, si hace falta. Los dibuja el usuario.

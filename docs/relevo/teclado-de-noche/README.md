# El teclado, de noche y de día

- Pedido de Carlos Mario, 2026-12-30: de noche se ve plano. Solo dibujo: **nada está en la app.**
- Rama `claude/project-thread-vmou19`. Cambia lo de noche del [387](../../DECISIONS/387-el-teclado-hace-cuentas.md).
- Se dibujó sobre la primera vez nueva (PR 302, ADR 394 D4, D11 y D20), de la cuenta de Astrid.

## Las teclas

"Me gusta mucho como se ve", 2026-12-30. Falta su visto. El gris de las casillas (`--fk-noche-piedra`), con degradado y relieve:

- **Números:** `linear-gradient(165deg, #4d565f, #3a424a 50%, #2b3239)`.
- **Signos y %:** `linear-gradient(165deg, #66727d, #525d67 50%, #3f4850)`.
- **Relieve de las dos:** `inset 0 1.5px 0 rgb(255 255 255 / 0.2), inset 0 -2px 0 rgb(0 0 0 / 0.28), 0 3px 7px rgb(0 0 0 / 0.4)`.
- "Borrar" sigue azul y "Listo", verde. No vuelve el brillo dorado (394 D20).

## El fondo de noche

**Escogió el azul del cielo,** 2026-12-30 ([imagen](fondos.jpg), B). Falta su visto.

- `radial-gradient(110% 60% at 50% 0, #34506f, transparent 75%), linear-gradient(180deg, #22374f, #17273c 55%, #0e1927)`.
- Luz de arriba: `inset 0 1.5px 0 rgb(255 255 255 / 0.16), inset 0 14px 22px -14px rgb(255 255 255 / 0.14)`.
- **En el lienzo:** las tres funciones de la ventana 1 que usan el teclado. No se tocó "Entrar con tu familia", que Astrid ya aprobó: usa las mismas teclas y se acuerda con su cuenta.

## De día

Le gustan las teclas con el mismo estilo; **el fondo azulado, no** ([imagen](dia-y-noche.jpg)). Cambia lo del 381 D37, que de día no las tocaba.

- **Números:** `linear-gradient(165deg, #ffffff, #f7faf8 50%, #dce7e1)`.
- **Signos y %:** `linear-gradient(165deg, #e0f0e6, #cbe2d5 50%, #aecfbd)`, letra `#0b4a33`.
- **Relieve:** `inset 0 1.5px 0 #ffffff, inset 0 -2.5px 0 rgb(13 74 56 / 0.17), 0 3px 7px rgb(13 60 44 / 0.32)`.

**Primera ronda de fondos** ([imagen](fondos-de-dia.jpg)). Los cuatro llevan luz arriba (`radial-gradient(110% 60% at 50% 0, <luz>, transparent 75%)`) y un degradado hacia abajo:

| Opción | Luz | Degradado |
|---|---|---|
| A. Verde claro | `#e4f2e9` | `#c3dccd, #a3c6b3 55%, #83ae98` |
| B. Verde de las lomas | `#dcefbd` | `#bddd9f, #9ccb8a 55%, #77b07a` |
| C. Crema del amanecer | `#fff9e8` | `#f8ebcb, #efdcb2 55%, #dfc592` |
| D. Verde oscuro de Finko | `#2f7a63` | `#1f5a49, #164438 55%, #0e3029` |

**Segunda ronda,** 2026-12-30: el D le gusta, pero parece de tema oscuro. Va ese verde, aclarado ([imagen](verde-de-dia.jpg)). **Escogió el G. Intenso,** 2026-12-30; falta su visto. Luz de arriba: `inset 0 1.5px 0 rgb(255 255 255 / 0.4), inset 0 14px 22px -14px rgb(255 255 255 / 0.45)`. [Los dos juntos](escogido.jpg).

| Opción | Luz | Degradado |
|---|---|---|
| E. Suave | `#c4e6d5` | `#9fd0ba, #7fbba2 55%, #62a389` |
| F. Medio | `#9fd6bf` | `#76b99f, #569f84 55%, #40876d` |
| **G. Intenso** (escogida) | `#7cc2a6` | `#559b80, #3b8068 55%, #2a6852` |

## Sigue

1. **En el lienzo ya están los dos,** en las 19 pantallas de la ventana 1 que usan el teclado. Esperar a que apruebe con sus palabras: no se le pide.
2. Programarlo en los colores (`--fk-tecla-*` y el fondo), no por pantalla: primera vez, Registrar, Fijos, Deudas y Límites (381 D37, en el PR 281).
3. Acordar con los PR 302 y 281, que tocan esas mismas teclas.
4. Registrar está en pausa hasta terminar Primera impresión: su lienzo se pone al día cuando se retome.

# El teclado de noche

- Pedido de Carlos Mario, 2026-12-30: de noche se ve plano. Solo dibujo: **nada está en la app.**
- Rama `claude/project-thread-vmou19`. Cambia lo de noche del [387](../../DECISIONS/387-el-teclado-hace-cuentas.md). De día no cambia.
- Se dibujó sobre la primera vez nueva (PR 302, ADR 394 D4, D11 y D20), de la cuenta de Astrid.

## Las teclas

"Me gusta mucho como se ve", 2026-12-30. Falta su visto. El gris de las casillas (`--fk-noche-piedra`), con degradado y relieve:

- **Números:** `linear-gradient(165deg, #4d565f, #3a424a 50%, #2b3239)`.
- **Signos y %:** `linear-gradient(165deg, #66727d, #525d67 50%, #3f4850)`.
- **Relieve de las dos:** `inset 0 1.5px 0 rgb(255 255 255 / 0.2), inset 0 -2px 0 rgb(0 0 0 / 0.28), 0 3px 7px rgb(0 0 0 / 0.4)`.
- "Borrar" sigue azul y "Listo", verde. No vuelve el brillo dorado (394 D20).

## El fondo

Pidió uno que no sea plano y combine con Finko. **Falta que escoja** ([imagen](fondos.jpg)):

| Opción | Colores |
|---|---|
| **A. Verde noche** (recomendada) | `radial-gradient(110% 60% at 50% 0, #1f5a49, transparent 75%), linear-gradient(180deg, #143f34, #0b2a24 55%, #071c18)` |
| B. Azul del cielo | `radial-gradient(110% 60% at 50% 0, #34506f, transparent 75%), linear-gradient(180deg, #22374f, #17273c 55%, #0e1927)` |
| C. Paisaje de noche | `assets/paisaje/noche.webp`, con un velo oscuro |

## Sigue

1. Mostrarle cómo queda el que escoja y esperar a que lo apruebe.
2. Programarlo en los colores (`--fk-tecla-*` y el fondo), no por pantalla: primera vez, Registrar, Fijos, Deudas y Límites (381 D37, en el PR 281).
3. Acordar con los PR 302 y 281, que tocan esas mismas teclas.

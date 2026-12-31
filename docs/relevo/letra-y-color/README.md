# La letra y el color de la primera vez, en toda la app

> **Para qué sirve este archivo:** que cualquier cuenta siga lo que pidió Esteban el 2026-12-31: llevar a toda la app la letra, el color y los botones de "¿Dónde tienes tu dinero?" ([ADR 405](../../DECISIONS/405-el-tema-oscuro-azul-y-piedra.md)).
> Estado: muestra. **Falta que escoja hasta dónde llega.** La app no cambió. ADR reservado: 406.

## Qué se encontró

Medido en 14 secciones, a 393 px, en claro:

- **29 tamaños de letra.** La cifra principal va de 33 a 58 px, según la sección.
- **55 textos por debajo de 13 px:** Calendario 15, Análisis 15, Me deben 8, Fondo 6. En Me deben, "Me pagó" va en 11.
- **El verde que no toca:** Me deben y Ajustes llevan un cuadro verde dentro de una sección morada y otra gris.
- **El botón principal, apagado:** "Aportar al fondo" pesa menos que en el resto.

## La propuesta: cada texto y cada botón, un solo papel

| Papel | Letra | Ejemplo |
|---|---|---|
| Cifra | 48, gruesa | $700.000 |
| Lo que manda | 28, gruesa | "¿Dónde tienes tu dinero?" |
| Título de un grupo | 22, seminegrilla | "La fecha ya pasó" |
| Botón para avanzar | 20, seminegrilla, esmeralda | "Aportar al fondo" |
| Botón suave y cifra de una fila | 18, seminegrilla | "Ajustar", $300.000 |
| Nombre y frase | 16 | "Andrés Gómez" |
| Apoyo | 14 | "Martes 1 de dic" |

- **Color:** la portada, de su sección, con el rótulo dorado. Las tarjetas, blancas con relieve; piedra de noche. El botón suave, el verde de "Lo hago después"; azul de noche.
- **Los títulos de grupo van en tinta,** no en el verde del saludo: "La fecha ya pasó" en verde diría que va bien (ADR 365).
- Los íconos, sin cuadro (DISENO, 5).

## Las opciones

1. **Solo la letra.**
2. **Letra, color y botones.** Recomendada: respeta la línea dorada de las portadas (405, D3).
3. **Todo, con la separación verde y petróleo.** Cambia 405 D3.

`muestra.css` trae las tres y `muestra.mjs` saca las imágenes: `CHROMIUM=<navegador> node docs/relevo/letra-y-color/muestra.mjs <carpeta>`.

## Al seguir

1. Con lo que escoja: ADR 406, la tabla en DISENO y los valores en `tokens.css`.
2. Pasarlo al lienzo, y con su aprobado, a la app.
3. **No se toca** lo que llevan otros: Primera impresión (PR 309), Registrar (281), teclado (308), Mis cuentas (322 y 328), Fijos (150).
4. **Por resolver:** a 320 px "Aportar al fondo" baja a dos renglones y algunos valores pasan debajo del título.

**Sin probar:** letra al 130 %, 360 y 430 px, acostado, los tres niveles, contraste medido y las otras secciones.

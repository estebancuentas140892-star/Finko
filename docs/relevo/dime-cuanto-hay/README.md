# Las teclas en relieve

> Las escogió Esteban el 2026-12-31 para "¿Cuánto tienes?", y ahí están en la app ([ADR 408](../../DECISIONS/408-cuanto-tienes-en-la-app.md), D9 a D11). Imagen: [de día y de noche](../../aprobado/dime-cuanto-hay.jpg).
> **Falta llevarlas a los demás valores:** PR 308, de la cuenta de Carlos Mario. Se borra cuando estén.

- **El código ya existe:** `styles/valor.css`, "LAS TECLAS, EN RELIEVE", con `--fk-val-tecla` y `--fk-val-tecla-honda` en `tokens.css` y `themes.css`. Se comparte, no se copia.
- **La tecla no lleva relleno:** es del color del fondo, y la forman una luz arriba a la izquierda y una sombra abajo a la derecha. Necesita un fondo liso: arena de día, azul de noche.
- **El orden:** `, ÷ % ×`, `1 2 3 −`, `4 5 6 +`, `7 8 9` y `000 0 Borrar`. "Listo" ocupa las dos últimas filas, a la derecha.
- **Solo "Listo" va rellena** (Astrid, 2027-01-02). Borrar, con la palabra, sin relleno, como los números: [falta en la app](../listo-y-borrar/README.md), que aún la trae en verde noche de día y azul de noche. Nada en naranja ni en rojo.
- El menú del % ocupa lo mismo que las teclas.

**Descartado** (Esteban): números sueltos sin tecla, teclas marfil encima del fondo, la franja de abajo de borde a borde, los signos aparte ("Calcular"), la caneca, "Listo" pequeño como un número borrar con flecha o con un dibujo, y el naranja en borrar.

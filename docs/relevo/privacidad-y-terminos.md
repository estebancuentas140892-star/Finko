# Privacidad y términos: cómo seguir

> **Para qué sirve este archivo:** que otra cuenta termine y publique el [PR 303](https://github.com/estebancuentas140892-star/Finko/pull/303) sin leer el chat. Rama `claude/project-thread-539ubl`. El porqué, en el [ADR 398](../DECISIONS/398-privacidad-y-terminos-por-preguntas.md). Se borra al publicar.
> Revisado: 2027-01-02.

## Qué escogió Astrid

- Tres documentos, por preguntas. **Tema claro, cosas claras; tema oscuro, cosas oscuras:** de día, el verde claro de las lomas con letra oscura; de noche, esmeralda (ADR 398, D12).
- Las preguntas, **seguidas**; la que se abre se pone verde. No en tres grupos ni con toda la hoja verde.
- El título verde es la primera casilla y encaja con las de abajo: mismo ancho, sin líneas, sin tocar los lados. De día, el fondo es crema.
- **Publicar sin los datos de quien responde.** Los textos dicen "está por definir". Ella los da después.
- **Ver la ventana "Actualizamos nuestras políticas" antes de publicar.** Nada se publica sin eso.

## Qué ya está, subido

- Los tres documentos, "Lo que aceptas" y sus estilos: bloque "EL SELLO FINKO", al final de `styles/saludo.css`.
- Los textos sin espacios vacíos, y la prueba que lo vigila (`tests/unit/legal-al-dia.test.js`).
- `main` traído hasta el ADR 410. El SW va en v1203: al unir se toma el siguiente a `main`.
- "Lo que cambió" y "Lo que aceptas", con los temas nuevos y un color por cosa (D13 y D14). Las llaves de Bre-B, en Tus datos (D15).

## Siguiente paso, exacto

1. **"Lo que cambió"** (antes, "Actualizamos nuestras políticas") ya está rehecha, en claro y oscuro: ADR 398, D11. `initAceptacionLegal()`, en `modules/ui/aceptacion-legal.js`; estilos `.acepta`, al final de `styles/saludo.css`.
2. **Se le mostró a Astrid;** se espera lo que diga. Va de día y de noche en el lienzo, en "Leer lo que aceptas".
3. Pasar todas las pruebas, sellar, unir y mirar Vercel (skill `cerrar-tarea`).
4. Avisar al hilo de Primera impresión (rama `claude/project-thread-qj7g1a`), que saca del lienzo "Leer lo que aceptas". Y anotar en el relevo que `domain.css`, del PR 294, ya está limpio.

## En qué van las pruebas

- Para no pasar el tope de peso se trajo del PR 294 la limpieza de `styles/components/domain.css` (estilos que nadie usa).
- Con el diseño del 2 de enero: las 9.340 de unidad, en verde, y las fotos a 320, 360, 393, 430, acostado y computador, en claro y oscuro.
- **Falta, cuando lo apruebe:** la vuelta completa del navegador (nunca terminó con el diseño final), letra al 130 %, sin internet y los tres niveles.

## Lo que falta fuera del código

- Quién responde: nombre, dirección, correo y teléfono. La ley lo pide.
- **No lo ha revisado un abogado.** La lista, en [`legal/README.md`](../legal/README.md).
- La casilla de crear cuenta no pregunta si la persona es mayor de edad.
- El CHANGELOG y el HANDOFF se escriben al publicar. Los tres documentos dicen 30 de diciembre de 2026: se pone la fecha del día.

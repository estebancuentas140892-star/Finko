# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-29.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | en la app, con paisaje de día y de noche (ADR 392, SW v1184) | su visto a la mano de Tino, en el lienzo |
| ¿Dónde tienes tu dinero? | en la app, con el Tino que anota. El suyo, en la rama y en el lienzo (4) | **el diseño de la 4.1 ya tiene su visto y es [el ejemplo](../aprobado/la-referencia.jpg) para la app** (394 D14). Falta su visto al texto nuevo (D13), a "Otro lugar" en azul noche (D15) y a los otros cuadros del 4. El logo de Bancolombia ya no junta sus franjas (D16); falta lo mismo en el resto de la app. En Inicio sin cuentas sigue el que anota, hasta su turno |
| Dime cuánto hay | en la app (ADR 390), con las cejas nuevas (SW v1183) | nada |
| ¿Dónde más tienes? | en la app, con Tino | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | en la app (ADR 390, SW v1183). El diseño nuevo, solo en el lienzo (3) | su visto al 3 y que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

**El mismo estilo en las demás** (ADR 394): PR 295, rama `claude/project-thread-qj7g1a`. Programado y en el lienzo; **no está en la app**. Las de niños y las de Inicio no cambian.

- **Escogido por Astrid en el chat,** 2026-12-29, para "Entra con tu familia": casillas como huecos, sin línea amarilla; título dorado de noche y verde de día, con la ventana clara en el tema claro; "Pídelo a quien ya usa Finko" en su placa, de plata en claro y de piedra en oscuro; textos y botones principales más gruesos; y los pasos Ajustes, Familia y Su teléfono con tres íconos propios. **Escogidos** ([imagen](../aprobado/primera-impresion-iconos.jpg), [cómo se hacen](iconos-familia/iconos.py)): mandala de huecos grandes, los tres bajo una sola ruana y celular con sombrero. **Propuesta por responder:** que la ruana reemplace también la figura provisional de la categoría Familia y la de "Tu perfil".
- **Escogidos por Astrid,** 2026-12-29: los colores ([395](../DECISIONS/395-los-colores-no-se-confunden.md)). Los tres pasos sin repetir color ([imagen](colores/tres-pasos.jpg)): Ajustes piedra, Familia orquídea y teléfono celeste. Y las secciones más separadas ([imagen](colores/guia.jpg)), todas a la vez. Programado; **falta su visto en el lienzo.**
- **Escogido por Astrid,** 2026-12-29: el triángulo con sombrero vueltiao para los avisos ([cómo se hace](iconos-aviso/iconos.py), 394 D8). En naranja vivo, falta algo: lo pidió Astrid, porque el ámbar es el dorado de Registrar ([comparación](iconos-aviso/naranja.jpg)). **Propuesta, falta su visto:** el mismo en rojo para "No se guardó tu dinero"; amplía la regla "rojo, solo vencido", así que con su visto se corrigen DISENO y OBJETIVO. Un límite pasado sigue en ámbar. Las demás ventanas lo reciben en su turno (hoy usan `alert`, en unos 40 archivos).
- **Lienzo repasado** cuadro por cuadro el 2026-12-29, 5:30 p. m.: muestra lo mismo que la rama, en claro y oscuro. Después, Astrid pidió todo el cuadro 4 sobre las casillas claras de la 4.1 (de la cuenta de Carlos Mario): ya están programadas en esta rama y son la única versión. Astrid escogió ese día el mismo verde para todos los botones principales de Primera impresión, "Continuar" y "Entrar" incluidos (394 D10).
- **Se espera su visto,** por número de cuadro: del 2 al 9. También cuáles errores se corrigen: 1, 3, 4 y 6.
- **Falta probar,** cuando apruebe: todas las pruebas del navegador, los tres niveles y el sello. Pasaron las unitarias y las de la familia.
- **Para publicar:** versión del SW siguiente a la de `main`, CHANGELOG, HANDOFF, y sacar del lienzo lo publicado.

**La mano de Tino** en "¿Cómo te llamas?": llegó el dibujo de Astrid, con tres dedos que aprietan ([prompt 43](prompts-de-tino.md)). Está en la rama y en el lienzo. **Falta su visto.**

**Quitar el teclado de letras de Finko** (ADR 393): Astrid prefiere el del celular. Programado y sin publicar, en su turno: [`cambios.patch`](teclado-letras/cambios.patch), hecho sobre `49dbe3165`. Se aplica con `git apply --3way`, se corre `node scripts/huellas.js` y se prueba todo.

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va al lienzo; con el visto ahí, a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.

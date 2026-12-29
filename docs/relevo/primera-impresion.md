# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-29.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | en la app, con paisaje de día y de noche (ADR 392, SW v1184) | la mano de Tino (prompt 43) |
| ¿Dónde tienes tu dinero? | en la app, con el Tino que anota | su dibujo: [boceto](tino/boceto-donde.webp), [ventana vacía](tino/ventana-donde.webp) y prompt 35 de [`prompts-de-tino.md`](prompts-de-tino.md). Falta su visto al boceto. ADR 389 |
| Dime cuánto hay | en la app (ADR 390), con las cejas nuevas (SW v1183) | nada |
| ¿Dónde más tienes? | en la app, con Tino | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | en la app (ADR 390, SW v1183). El diseño nuevo, solo en el lienzo (3) | su visto al 3 y que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

**El mismo estilo en las demás** (ADR 394): PR 295, rama `claude/project-thread-qj7g1a`. Programado y en el lienzo; **no está en la app**. Las de niños y las de Inicio no cambian.

- **Escogido por Astrid en el chat,** 2026-12-29, para "Entra con tu familia": casillas como huecos, sin línea amarilla; título dorado; "Pídelo a quien ya usa Finko" en su placa, de plata en claro y de piedra en oscuro; textos y botones principales más gruesos; y los pasos Ajustes, Familia y Su teléfono con tres íconos propios. **Escogidos** ([imagen](../aprobado/primera-impresion-iconos.jpg), [cómo se hacen](iconos-familia/iconos.py)): mandala de huecos grandes, los tres bajo una sola ruana y celular con sombrero. **Propuesta por responder:** que la ruana reemplace también la figura provisional de la categoría Familia y la de "Tu perfil".
- **Falta que escoja** el color de los tres pasos ([opciones](iconos-familia/colores.jpg)); los dibujos no cambian. 1: verde con un toque de color. 2, recomendada: un color sereno cada uno (esmeralda; vinotinto, metal en claro `#b9647f #8c3352 #58122b #a34b68`, canto `#2e0613`, y en oscuro `#ffe0e8 #e9a5b8 #bf607c #f1bac8`, canto `#561229`; azul petróleo, en claro `#5b93ab #256580 #0c3d52 #3f7b94`, canto `#04222f`, y en oscuro `#d8f0fa #8fc4dc #4b8fae #a7d3e6`, canto `#123f54`). 3: verde y crema. Motivo: el fucsia llama más que "Entrar" y el mandala se parece al aviso ámbar. El lienzo espera.
- **Escogido por Astrid,** 2026-12-29: el triángulo con sombrero vueltiao para los avisos ([cómo se hace](iconos-aviso/iconos.py), 394 D8). En ámbar, falta algo. **Propuesta, falta su visto:** el mismo en rojo para "No se guardó tu dinero"; amplía la regla "rojo, solo vencido", así que con su visto se corrigen DISENO y OBJETIVO. Un límite pasado sigue en ámbar. Las demás ventanas lo reciben en su turno (hoy usan `alert`, en unos 40 archivos).
- **Se espera su visto,** por número de cuadro: del 2 al 9. También cuáles errores se corrigen: 1, 3, 4 y 6.
- **Falta probar,** cuando apruebe: todas las pruebas del navegador, los tres niveles y el sello. Pasaron las unitarias y las de la familia.
- **Para publicar:** versión del SW siguiente a la de `main`, CHANGELOG, HANDOFF, y sacar del lienzo lo publicado.

**La mano de Tino** en "¿Cómo te llamas?": va la del dedo corto. Falta que escoja la inclinación (inclinada o hacia arriba; se recomienda hacia arriba) y que llegue su SVG. Prompt 43 de [`prompts-de-tino.md`](prompts-de-tino.md); boceto, [`mano-casilla.cjs`](tino/mano-casilla.cjs).

**Quitar el teclado de letras de Finko** (ADR 393): Astrid prefiere el del celular. Programado y sin publicar, en su turno: [`cambios.patch`](teclado-letras/cambios.patch), hecho sobre `49dbe3165`. Se aplica con `git apply --3way`, se corre `node scripts/huellas.js` y se prueba todo.

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va al lienzo; con el visto ahí, a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.

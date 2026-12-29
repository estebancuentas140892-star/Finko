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
- **El color de los tres pasos.** Le gustó la 2, un color sereno cada uno (esmeralda, vinotinto y azul petróleo), y ya está en la rama. Pidió después que ningún color se confunda en toda la app. **Falta que escoja** ([imagen](colores/tres-pasos.jpg)): la 2 tal cual, o la 2 sin repetir color (recomendada): Ajustes piedra, Familia orquídea, teléfono celeste. En claro, metal y canto: `#a39a85 #756c58 #4a4335 #8b816c #26221a`; `#d98ab0 #b04375 #7a1f4c #c2608f #47102b`; `#8fbfd6 #3f83a4 #1d5872 #6aa5c0 #0a3346`. En oscuro: `#ffffff #e4e0d6 #aaa596 #ece8de #4a463c`; `#ffe3ef #f0a0c6 #cc5f94 #f5b9d4 #6a1a41`; el teléfono, igual que hoy.
- **Los colores de las secciones** ([imagen](colores/guia.jpg)), falta su visto. La portada en claro pasaría a: Día a día `#8e2900`, Fijos `#0074b1`, Deudas `#7b093a`, Límites `#6e6d00`, Fondo `#007d3f`, Reservas `#395005`, Metas `#4c1a71`, Guardado `#007174`, Mis cuentas `#1d2fac`, Movimientos `#461f00`, Me deben `#871389`, Calendario `#5b4ba8`, Análisis `#3f4c63`, Ajustes `#655c4a`; Familia, nueva, `#b04375`. La pareja más parecida pasa de 2,9 a 9,4 de diferencia (OKLab), y para quien confunde colores, de 0,6 a 4,4. El texto blanco se lee a 5 a 1 o más. Con su visto: ADR nuevo que ajusta el 272 y el 365. El lienzo espera.
- **Escogido por Astrid,** 2026-12-29: el triángulo con sombrero vueltiao para los avisos ([cómo se hace](iconos-aviso/iconos.py), 394 D8). En naranja vivo, falta algo: lo pidió ella, porque el ámbar parecía el dorado del título ([comparación](iconos-aviso/naranja.jpg)); falta su visto del tono. **Propuesta, falta su visto:** el mismo en rojo para "No se guardó tu dinero"; amplía la regla "rojo, solo vencido", así que con su visto se corrigen DISENO y OBJETIVO. Un límite pasado sigue en ámbar. Las demás ventanas lo reciben en su turno (hoy usan `alert`, en unos 40 archivos).
- **Se espera su visto,** por número de cuadro: del 2 al 9. También cuáles errores se corrigen: 1, 3, 4 y 6.
- **Falta probar,** cuando apruebe: todas las pruebas del navegador, los tres niveles y el sello. Pasaron las unitarias y las de la familia.
- **Para publicar:** versión del SW siguiente a la de `main`, CHANGELOG, HANDOFF, y sacar del lienzo lo publicado.

**La mano de Tino** en "¿Cómo te llamas?": va la del dedo corto. Falta que escoja la inclinación (inclinada o hacia arriba; se recomienda hacia arriba) y que llegue su SVG. Prompt 43 de [`prompts-de-tino.md`](prompts-de-tino.md); boceto, [`mano-casilla.cjs`](tino/mano-casilla.cjs).

**Quitar el teclado de letras de Finko** (ADR 393): Astrid prefiere el del celular. Programado y sin publicar, en su turno: [`cambios.patch`](teclado-letras/cambios.patch), hecho sobre `49dbe3165`. Se aplica con `git apply --3way`, se corre `node scripts/huellas.js` y se prueba todo.

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va al lienzo; con el visto ahí, a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.

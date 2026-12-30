# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-30.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | en la app, con paisaje, la mano de Tino y el aviso naranja (ADR 392 y 394) | lo que diga de "Qué encontré", en la ventana 1 |
| ¿Dónde tienes tu dinero? | por publicar: es [el ejemplo](../aprobado/la-referencia.jpg) para toda la app (394 D14) | nada. En Inicio sin cuentas sigue la de antes, hasta su turno |
| Dime cuánto hay | en la app como antes (ADR 390); el estilo nuevo, por publicar | su visto |
| ¿Dónde más tienes? | en la app como antes; el estilo nuevo, por publicar | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | en la app como antes (ADR 390); el estilo nuevo, por publicar | su visto, y que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

**Astrid pidió publicar solo "Si se equivoca con el nombre"** (2026-12-29): el triángulo con sombrero, la mano de Tino y el verde de "Continuar". Salió sin nada de las demás pantallas. **Todo lo que dice "por publicar"** está programado en la rama `claude/project-thread-qj7g1a` y espera su visto a la ventana 1.

## Qué espera su visto

- **La ventana 1,** función por función: "apruebo Decir tu nombre" ([cómo](lienzo-al-dia.md)), y cada cosa de "Qué encontré". Son seis, ya completas en el lienzo.
- **La X nueva en todas las ventanas** (394 D21). La de Registrar es de la cuenta de Carlos Mario y ya va igual.
- **Los colores de las catorce secciones** ([imagen](colores/guia.jpg), [395](../DECISIONS/395-los-colores-no-se-confunden.md) D1), todos a la vez. Listos en [`por-aprobar.patch`](colores/por-aprobar.patch): `git apply --3way`, `node scripts/huellas.js` y probar.
- **El triángulo rojo** en "No se guardó tu dinero" (en el mismo archivo). Hoy va en naranja. Amplía la regla "rojo, solo vencido": con su visto se corrigen DISENO y OBJETIVO.
- **La ruana** ([imagen](../aprobado/primera-impresion-iconos.jpg)) también en la categoría Familia y en "Tu perfil", donde hay una figura provisional.
- **Los logos pequeños del resto de la app:** Bancolombia y Daviplata, de 28 px para abajo (394 D16), en el turno de cada sección.

**Quitar el teclado de letras de Finko** (ADR 393): Astrid prefiere el del celular. Programado y sin publicar, en su turno: [`cambios.patch`](teclado-letras/cambios.patch), hecho sobre `49dbe3165`. Se aplica con `git apply --3way`, se corre `node scripts/huellas.js` y se prueba todo.

**Otros textos que se repiten,** por decidir (Astrid, 2026-12-29: cada pregunta, una vez):

- En "Dime cuánto hay", Tino dice "Dime cuánto hay y yo lo anoto" y la casilla pregunta "¿Cuánto tienes ahí?". Propuesta: Tino dice "Yo lo anoto".
- "Agregar otro lugar" y "Otro lugar" son el mismo botón. Propuesta: "Otro lugar" en los dos.
- En Inicio sin cuentas, "Toca un lugar y dime cuánto hay" y "¿Dónde tienes tu dinero?". En el turno de Inicio.

## Pasos, en orden

1. **Cada dibujo que llegue** se mide y va al lienzo; con el visto ahí, a la app ([cómo](dibujos-de-tino.md)).
2. Cuando el usuario diga que Primera impresión quedó lista, sigue Inicio.

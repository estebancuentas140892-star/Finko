# Primera impresión: en qué va, para quien siga

> Una sola pregunta: **qué falta en cada pantalla y cuál es el paso siguiente.** Lo aprobado: [APROBADO](../APROBADO.md), ventana 1.
> Revisado: 2026-12-30.

## Qué falta, por pantalla

| Pantalla | Hoy | Falta |
|---|---|---|
| ¿Cómo te llamas? | en la app, con paisaje, la mano de Tino y el aviso naranja (ADR 392 y 394) | nada |
| ¿Dónde tienes tu dinero? | en la app: es [el ejemplo](../aprobado/la-referencia.jpg) para toda la app (394 D14) | nada. En Inicio sin cuentas sigue la de antes, hasta su turno |
| Dime cuánto hay | en la app (ADR 390 y 394) | nada |
| ¿Dónde más tienes? | en la app, con Tino | **Se propuso quitarlo** de esta, porque ya sale en las otras tres. Astrid no ha respondido: no se toca |
| Entra con tu familia | en la app (ADR 390 y 394) | que la pruebe con dos teléfonos |
| Las de niños | en la app, como antes | para después: el hijo de Tino con su mamá |

**Astrid aprobó los cuadros 2, 3 y 4** en el lienzo el 2026-12-29 (ADR 394). Ese día corrigió el 3 y el 4 (D17 a D20): **no se publica ninguno hasta su "apruebo el 3 y el 4"**. "En la app", arriba, vale desde esa publicación. Los cuadros 5, 7, 8 y 9 son esas mismas pantallas con un error, al cerrar la app, en otros celulares y con ayudas: en la app ya llevan el estilo.

## Qué espera su visto

- **Los cuadros 5 a 9,** por su número, y cuáles errores se corrigen: 1, 3, 4 y 6.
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

# ADR 306 - Un nombre larguísimo o un valor exagerado se ven completos (BUG-066)

**Estado:** Aceptada y aplicada en el teléfono (2026-12-25, SW v1084).
**Fecha:** 2026-12-25
**Autores:** Esteban (la regla: "si la persona copia un nombre larguísimo, si hay un valor exagerado al lado del ojo, hay que tener en cuenta todos los escenarios"). Claude Opus 5.6 (implementación).
**Relación:** **Cambia** el mínimo de las cifras grandes del [199](199-inicio-gastos-y-movimientos-en-todos-los-telefonos.md) D9. **Extiende** a toda la app sus D2 a D4, que eran de Inicio, Gastos y Movimientos. **Conserva** que nada lleva puntos y que ninguna palabra común se parte.

---

## Contexto

1. Con $9.850.000.002, la cifra de arriba se partía en dos renglones o se cortaba en nueve secciones. Un nombre pegado, sin espacios, empujaba el botón o se salía de la ficha.
2. Los formularios dejan escribir 60 letras y 12 cifras: esos casos se pueden dar.
3. Cada pantalla los resolvía a su manera, o no los había visto.

## Decisión

### D1. Qué hace cada cosa

| Caso | Qué pasa |
|---|---|
| Nombre largo | Baja los renglones que necesite, completo |
| Palabra pegada de más de 20 letras | Se parte al llegar al borde. Es la única que puede |
| Cifra al lado de un nombre o un botón | Si no caben juntos, baja entera a su renglón |
| Cifra grande de la portada o de una hoja | Se achica hasta caber |
| Cifra de una ficha | No se achica: la ficha toma todo el renglón |

### D2. Un solo mínimo para las cifras grandes

El 199 tenía uno por tipo: 28, 22 y 34 px. Con 12 cifras, el de 34 las cortaba. Ahora todas pueden bajar hasta 16. Con valores comunes no cambia nada; con 12 cifras quedan cerca de 28.

### D3. "Menos del 1 %"

Una parte pequeña decía "0 %", como si no hubiera nada.

### D4. Lo que hay que probar, siempre igual

Los datos de prueba y la lista de casos están en [`contexto/telefonos.md`](../contexto/telefonos.md), "Casos al límite". `tests/e2e/telefonos.test.js` los recorre en las 16 pantallas, los tres niveles y tres anchos, y en lo que se abre desde cada una.

## Alternativas rechazadas

- **Puntos al final ("Mantenimiento gen...").** La persona no sabría cuál es cuál, y el 199 D2 ya los quitó.
- **Abreviar la cifra ("$999 mil M").** Una cifra de dinero se lee completa.
- **Permitir menos letras o cifras.** Le quita algo a quien sí lo necesita para resolver un problema de la pantalla.
- **Achicar también la cifra de una ficha.** En media ficha quedaría en unos 12 px.

## Consecuencias

- Una pantalla nueva con una cifra grande le pone `data-cabe`; una pareja de fichas decide su clase con `juntasSegun()`.
- El computador no está cubierto: con esos nombres se aprietan Me deben y Calendario (BUG-068). Espera su diseño.

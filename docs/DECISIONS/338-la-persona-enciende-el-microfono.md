# ADR 338 - La persona enciende y apaga el micrófono

**Estado:** Aceptada (2026-12-27, SW v1124; D7 y D8, v1130). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (la pidió). Claude Opus 5.6 (propuesta e implementación).
**Relación:** **cambia** cómo empieza y termina la voz del [275](275-una-sola-pantalla-para-anotar.md) D8 y del [242](242-cuentale-a-finko.md). **Conserva** el dibujo del [336](336-tino-en-buscar-y-en-el-lector.md) D6.

---

## Contexto

"Hablar" encendía el micrófono al abrir la ventana. La persona no alcanzaba a leer los ejemplos ni a pensar qué decir, y una pausa corta cerraba la escucha con la frase a medias.

## Decisión

- **D1. "Hablar" abre la ventana con el micrófono apagado.** Dice "Puedes decir", con los ejemplos. Se enciende al tocar "Empezar a hablar".
- **D2. Un solo botón, en el mismo lugar:** "Empezar a hablar" pasa a "Terminar". Las ondas y "Te escucho" solo salen con el micrófono encendido.
- **D3. Una pausa no la termina.** El navegador corta cuando la persona calla: Finko empieza otra ronda y junta lo dicho.
- **D4. Se apaga sola** tras 20 segundos sin oír nada, o al salir de Finko. Lo que oyó no se pierde.
- **D5. Un doble toque no la apaga.** "Terminar" sin haber dicho nada deja empezar otra vez.
- **D6. En el computador** el botón ya empezaba y terminaba: solo gana D3 a D5.
- **D7. Esa ventana es solo para hablar** (pedido del usuario al verla): Tino, los ejemplos o lo que se oye, y el botón. Salen "¿Cuánto fue?" y "Mejor lo escribo": escribir tiene su lugar. La flecha vuelve a las otras formas.
- **D8. Lo que oyó se puede corregir.** La factura abre con "Finko oyó" y la frase: al tocarla se corrige, y la factura se llena otra vez. Igual si no entendió. En las secciones ya se corregía en la caja.

## Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| Una cuenta regresiva antes de oír | apura, y la persona sigue sin decidir cuándo |
| Mantener oprimido para hablar | cansa, y es difícil para quien tiene poca movilidad en las manos |
| Mostrar la frase para revisarla antes de la factura | un paso más cada vez, también cuando oyó bien |
| `continuous`, del navegador | hay reportes de palabras repetidas en iPhone y Android |

## Consecuencias

- Hablar pide un toque más.
- En Android puede sonar un pitido en cada pausa: lo pone el teléfono al empezar otra ronda.
- Si el teléfono no deja empezar otra ronda, Finko lee lo que ya oyó, como antes.

## Verificación

`voz.test.js`, `apunte.test.js` y `anotar.test.js`, en los tres niveles y con una voz simulada. Falta un iPhone y un Android reales: ahí se confirma D3.

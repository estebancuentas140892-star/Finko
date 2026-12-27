# ADR 355 - Los cuadros de los bancos, parejos

**Estado:** Aceptada (2026-12-27, SW v1142). Falta el visto del usuario en su celular.
**Fecha:** 2026-12-27
**Autores:** Linay (el pedido, punto por punto). Claude Opus 5.6 (reparto e implementación).
**Relación:** **ajusta** el [324](324-registrar-y-la-primera-vez-como-inicio.md) y el [329](329-para-empezar-en-cuadros.md), y completa el [351](351-la-pantalla-del-nombre-en-piezas.md).

---

## Contexto

En "¿Dónde tienes tu dinero?" y su ventana, "Bancolombia" y "Escribir otro" rozaban el borde, los nombres de dos renglones subían su logo, "Otro lugar" se veía plano y "Lo hago después" no era de la misma familia.

## Decisión

- **D1. La letra la mide el nombre más largo:** a todos les queda aire a los lados.
- **D2. El logo va a la misma altura** con uno o dos renglones.
- **D3. Un salto de renglón es la última opción.** Si toca, esos nombres van juntos en su fila: Nu, Lulo Bank y BBVA; los tres "Banco..."; AV Villas, Colpatria y Otro. "Colpatria" es solo cómo se lee en el cuadro: la cuenta guarda "Scotiabank Colpatria".
- **D4. "Otro" es un cuadro más,** en acero (otra opción, ADR 350) y con el relieve de los logos. También en Fijos y Deudas vacíos.
- **D5. "Lo hago después" va en plata** y cierra el conjunto, como "Continuar" en la pantalla del nombre.
- **D6. La ventana se llama "¿Dónde más?",** en un renglón.

## Alternativas descartadas

- **Achicar solo el nombre largo:** cada cuadro tendría una letra distinta.

## Verificación

320 x 568, 360 x 640 y 393 x 787 al 115 %; 320 al 130 %; claro y oscuro; con un banco ya usado. Al 130 % en 320 los cuadros van de a dos y hay que deslizar. Falta un celular real.

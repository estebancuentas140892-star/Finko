# ADR 242 - Cuéntale a Finko: anotar un gasto diciéndolo

**Estado:** Aceptada y aplicada (2026-12-19, SW v987), sobre la hoja del lector ([ADR 228](228-lector-de-documentos-en-el-telefono.md)) y la misma puerta que los mensajes del banco ([ADR 231](231-los-pagos-que-avisa-tu-banco.md)).
**Fecha:** 2026-12-19
**Autores:** pedido de la persona dueña del proyecto ("activar el micrófono, decirle algo como: ayer salí con mi mamá a comprar en el supermercado y gasté un total de 120000 pesos, y que Finko categorice y realice una colilla sin necesidad de copiar todo manualmente"; quiere solo servicios gratuitos); Claude Opus 5.5 (análisis e implementación).
**Relación:** **Usa** la hoja de resultado y sus destinos (gasto, pago de un fijo, abono a una deuda, ingreso), `categoriaDelComercio()`, `propuestaDeIngreso()` y `gastoYaAnotado()` del ADR 231. No toca el ADN.

---

## Contexto

1. **Convertir la voz en texto ya lo hace el teléfono, gratis.** El micrófono del teclado (iPhone y Android) escribe en cualquier campo. Chrome y Safari traen además la API de reconocimiento de voz (`SpeechRecognition`, `webkitSpeechRecognition`).
2. **En el iPhone esa API es frágil.** Con Finko instalado en la pantalla de inicio, Safari puede responder `service-not-allowed` o no estar ([error 225298 de WebKit](https://bugs.webkit.org/show_bug.cgi?id=225298), foros de Apple de 2024 y 2025). El micrófono del teclado funciona siempre.
3. **Entender la frase no pide una IA.** Lo que hace falta de un gasto contado cabe en reglas: un monto ("120000 pesos", "ciento veinte mil", "35 mil", "80 lucas", "un millón y medio"), una fecha ("ayer", "anoche", "el lunes", "el 15 de diciembre"), un lugar tras "en" y palabras que nombran la categoría ("supermercado", "taxi", "droguería"). Como el ADR 231 D4: en el teléfono, sin internet, sin mandar los gastos a nadie y sin costo.

## Decisión

### D1. Una puerta más de la misma hoja

Registrar suma "Cuéntale a Finko", primera fila de la lista del escáner. Abre la hoja del lector en el estado "dictar": un recuadro, "Hablar" (si el navegador tiene la API) y "Revisar el gasto". El recuadro recibe también el micrófono del teclado y se puede corregir a mano.

### D2. "Hablar" con la API del navegador, el teclado como respaldo

`es-CO`, sin escucha continua. Lo oído va al recuadro mientras se habla y, al terminar, Finko lo lee solo. Si el teléfono no deja usar el micrófono, no oye nada o no hay red, la hoja lo dice y señala el micrófono del teclado. Sin la API, "Hablar" no aparece y la hoja invita a usar el teclado. El navegador decide dónde se convierte la voz en texto (en Chrome y Safari, en los servidores de Google o de Apple, como el dictado del teclado): Finko solo recibe el texto.

### D3. Reglas en el teléfono y la colilla para revisar

`interpretarDictado()` (pura, `documentos/dictado.js`) devuelve la misma `Interpretacion` que un mensaje del banco, más `categoria` y `nota`:
- **Monto:** el número con "pesos", "$", "mil", "millones", "lucas" o "palos", o mayor que 100. Gana el que sigue a "total"; si no, el que sigue a "gasté" o "pagué"; si no, el mayor. Los demás quedan como "Otros valores que dijiste" y el valor sale con "Revisa".
- **Fecha:** nunca futura ("el lunes" es el último; "el 20 de diciembre", dicho el 19, es del año anterior). Sin fecha, el formulario pone hoy.
- **Categoría:** la que la persona ya le dio a ese lugar o la de un comercio conocido (ADR 231); si no, la palabra de la frase que aparece primero. Sin ninguna, la elige la persona.
- **Nota:** el lugar ("Supermercado", "Éxito") o lo que se compró ("Transporte", "Comida"), con la compañía ("con mi mamá"), hasta 60 caracteres.
- **Dinero que entra** ("me pagaron", "recibí", "me consignaron"), si no se dice "gasté" o "pagué": el destino es el ingreso.

La hoja muestra la colilla (valor, fecha, categoría y nota) y los mismos destinos del ADR 231. (2026-12-20: la colilla ya no es un paso antes del formulario, ver [ADR 248](248-de-lo-dicho-a-la-factura-en-un-paso.md).) **Nada se guarda sin confirmar en el formulario.** Lo dicho no se guarda.

### D4. La voz es la puerta del gasto nuevo (2026-12-19, DIC.1b)

Con D1, en el teléfono el botón central de Gastos seguía abriendo el formulario a mano y "Cuéntale a Finko" quedaba escondido al final de Registrar. Ahora "Registrar gasto" de Gastos (y con él el botón central), y la teja "Gasto" de Registrar, abren la hoja en "dictar". Debajo del recuadro van "Escanear un recibo" y el enlace "Escribir a mano", que abre el formulario de siempre. Registrar ya no lleva la fila "Cuéntale a Finko": la teja "Gasto" es esa puerta.

El formulario a mano no se quita: sirve donde hablar no es práctico (oficina, bus), cuando el micrófono del iPhone instalado falla y sin internet. Los accesos que ya traen un dato (la teja de una categoría en Día a día, "Registrar un gasto del 5" en Análisis, lo leído por el escáner) siguen abriendo el formulario directo.

## Alternativas descartadas

- **Una IA en la nube** (la Edge Function del ADR 241 con un modelo de texto): entiende frases más raras, pero manda los gastos a un tercero, falla sin red, gasta el cupo gratuito que usa el lector de recibos y pide desplegar otra función. Las reglas cubren la forma en que la gente cuenta un gasto; si los casos reales muestran frases que no entienden, se reabre con un ADR.
- **Un modelo de voz en el teléfono** (Whisper en el navegador): cientos de MB de descarga y lento en un teléfono de gama media. El dictado del sistema ya es gratis y bueno.
- **Guardar el gasto sin pasar por el formulario:** más rápido, pero un monto mal oído quedaría anotado. La regla del ADR 228 se mantiene.

## Consecuencias

- El gasto contado se anota en tres toques: "Registrar gasto" (o el botón central), "Hablar" (o el micrófono del teclado) y "Registrar como gasto" (con la categoría puesta, el formulario salta a revisar). A mano cuesta un toque más que antes ("Escribir a mano").
- Varios gastos en una frase ("50 mil en mercado y 20 mil en taxi") quedan en uno: el mayor, con el otro a la vista para revisar.
- Las reglas se afinan con frases reales: cada una que no se entienda es una prueba más en `tests/unit/dictado.test.js`.
- Falta verlo en un iPhone y un Android reales: si el iPhone instalado responde a "Hablar" o solo al teclado.

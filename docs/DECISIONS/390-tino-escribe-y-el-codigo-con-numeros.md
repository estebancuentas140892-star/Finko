# ADR 390: Tino anota lo que hay, y el código de la familia son números

- **Fecha:** 2026-12-29
- **Estado:** En curso. D1 a D3, en la app. D4 y D5, aprobadas, con la base escrita y sin aplicar. Cambia el código de 8 letras de NUBE.3 ([ADR 096](096-finko-en-la-nube-con-supabase.md) D5).
- **Alcance:** "Dime cuánto hay" y "Entra con tu familia", en Primera impresión.

## Decisión

- **D1. Tino anota, concentrado,** en "Dime cuánto hay". El dibujo es de Astrid.
- **D2. Con la calculadora se va,** y en su lugar queda el saludo. No cabe grande, y pequeño no sale ([386](386-tino-grande-o-no-sale-en-los-pequenos.md)).
- **D3. El verde abarca hasta el botón** y termina en su curva dorada, junto a las teclas.
- **D4. El código de la familia son 8 números, con límite de intentos:** 10 fallos por conexión y 100 entre todas, cada 10 minutos. Así se escribe con las teclas de Finko, sin cambiar de teclado.
- **D5. Un fallo devuelve cero filas, no un error:** en Postgres el error desharía la cuenta de intentos. Quien se pasa recibe 429, que la app ya sabe leer.

## Alternativas rechazadas

- **Tino pequeño junto a la calculadora:** satura y tapa la cuenta.
- **Dejar letras y números:** más combinaciones, pero obliga al teclado del celular y a distinguir signos parecidos.
- **Solo números, sin límite:** quedan 100 millones de códigos, unas 8.500 veces menos que con letras.
- **Contar por `x-forwarded-for`:** la puede escribir cualquiera.

## Lo que se aceptó

Alguien puede gastar los 100 fallos a propósito, y mientras tanto nadie vincula un teléfono. Se prefiere eso a que adivinen un código, que abre lo del niño.

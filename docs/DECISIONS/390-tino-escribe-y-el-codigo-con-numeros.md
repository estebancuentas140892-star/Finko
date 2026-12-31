# ADR 390: Tino anota lo que hay, y el código de la familia son números

- **Fecha:** 2026-12-29
- **Estado:** Aceptada, en la app. La base (`005`) se aplicó el 2026-12-29. Cambia el código de 8 letras de NUBE.3 ([ADR 096](096-finko-en-la-nube-con-supabase.md) D5).
- **Alcance:** "Dime cuánto hay" y "Entra con tu familia", en Primera impresión.

## Decisión

- **D1. Tino anota, concentrado,** en "Dime cuánto hay". El dibujo es de Astrid.
- **D2** (reemplazada en el lienzo por el [405](405-el-tema-oscuro-azul-y-piedra.md) D13: Tino se queda; en la app sigue así)**. Con la calculadora se va,** y en su lugar queda el saludo. No cabe grande, y pequeño no sale ([386](386-tino-grande-o-no-sale-en-los-pequenos.md)).
- **D3. El verde abarca hasta el botón** y termina en su curva dorada, junto a las teclas.
- **D4. El código de la familia son 8 números, con límite de intentos:** 10 fallos por conexión y 100 entre todas, cada 10 minutos. Así se escribe con las teclas de Finko, sin cambiar de teclado.
- **D5. Un fallo devuelve cero filas, no un error:** en Postgres el error desharía la cuenta de intentos. Quien se pasa recibe 429, que la app ya sabe leer.

- **D6. Las teclas del código:** del 1 al 9, "Pegar", 0 y "Borrar", sin "Listo". "Pegar" saca el código de un mensaje completo; un teléfono o una hora no pasan por código, y lo escrito no se borra.
- **D7. La ventana es una hoja verde** que abarca hasta "Entrar" y termina en su curva dorada, junto a las teclas. Cerrar es la esquina ([381](381-llenar-facil-y-la-factura-al-final.md) D21). Lo de atrás no se mueve: `<html>` lleva `data-teclado-hoja`, no `data-teclado`.
- **D8. "Entrar" se ve siempre.** Con la letra grande, "Pídeselo a tu familia" espera a que bajen las teclas.

## Alternativas rechazadas

- **Tino pequeño junto a la calculadora:** satura y tapa la cuenta.
- **Dejar letras y números:** más combinaciones, pero obliga al teclado del celular y a distinguir signos parecidos.
- **Solo números, sin límite:** quedan 100 millones de códigos, unas 8.500 veces menos que con letras.
- **Contar por `x-forwarded-for`:** la puede escribir cualquiera.

## Lo que se aceptó

Alguien puede gastar los 100 fallos a propósito, y mientras tanto nadie vincula un teléfono. Se prefiere eso a que adivinen un código, que abre lo del niño.

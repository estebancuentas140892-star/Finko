# El código de la familia, solo con números

> Astrid escogió "Solo números, con límite de intentos" el 2026-12-29. Aprobada; no está en la app. [Muestra](muestra.webp).

**Cómo es hoy** ([`002-familia.sql`](../../../supabase/002-familia.sql))
- 8 letras o números, vence en 10 minutos, sirve una vez y hay uno por niño.
- Abre solo lo del niño: su perfil, sus movimientos y sus metas. Nunca las cuentas del adulto.
- El teléfono ya vinculado no usa el código: guarda su propia llave. Cambiarlo no lo desconecta.

**Qué cambia**
1. `crear_codigo_nino`: 8 cifras. Con números hay unas 8.500 veces menos combinaciones; 8 alcanzan solo con el punto 2.
2. `canjear_codigo_nino`: límite de intentos, por conexión y en total. Un fallo debe devolver cero filas, no `raise`: el error desharía la cuenta. La app ya lee cero filas como código no válido.
3. La ventana: teclado sin signos, con "Pegar" y "Borrar". Sigue aceptando pegar el mensaje completo.
4. Textos: "Son 8 números". Ajustes, Familia, Su teléfono lo muestra igual: 4827-1596.

**La base ya está escrita y probada, sin aplicar:** [`005-codigo-solo-numeros.sql`](../../../supabase/005-codigo-solo-numeros.sql).
- Máximo 10 fallos por conexión y 100 entre todas, cada 10 minutos. Quien se pasa ve "Muchos intentos seguidos" (la app ya trae ese mensaje).
- Si alguien provoca los 100 fallos a propósito, nadie vincula un teléfono hasta que pasen. Se aceptó: es peor que adivine un código.
- De la conexión se guarda solo una huella, y se borra con el siguiente uso pasados 10 minutos.

**Orden:** primero se pega `005` en el editor SQL de Supabase, y después `pruebas-seguridad.sql`, que debe decir "Success". Sirve con la app de hoy. Luego, la ventana. Los códigos con letras se acaban solos en 10 minutos.

**Cómo se ve** (Astrid, 2026-12-29): el verde abarca hasta "Entrar" y termina en su curva dorada, junto a las teclas. La X es la esquina de la ventana, como volver ([381](../../DECISIONS/381-llenar-facil-y-la-factura-al-final.md) D21). [Los estilos ya probados](hoja.css).

**Se programa sobre el PR 253,** que ya rehízo esta ventana (ADR 385 D9).

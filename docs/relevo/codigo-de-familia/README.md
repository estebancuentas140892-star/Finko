# El código de la familia, solo con números

> Idea de Astrid, 2026-12-29. Falta su visto. No está en la app. [Muestra](muestra.webp).

**Cómo es hoy** ([`002-familia.sql`](../../../supabase/002-familia.sql))
- 8 letras o números, vence en 10 minutos, sirve una vez y hay uno por niño.
- Abre solo lo del niño: su perfil, sus movimientos y sus metas. Nunca las cuentas del adulto.
- El teléfono ya vinculado no usa el código: guarda su propia llave. Cambiarlo no lo desconecta.

**Qué cambia**
1. `crear_codigo_nino`: 8 cifras. Con números hay unas 8.500 veces menos combinaciones; 8 alcanzan solo con el punto 2.
2. `canjear_codigo_nino`: límite de intentos, por conexión y en total. Un fallo debe devolver cero filas, no `raise`: el error desharía la cuenta. La app ya lee cero filas como código no válido.
3. La ventana: teclado sin signos, con "Pegar" y "Borrar". Sigue aceptando pegar el mensaje completo.
4. Textos: "Son 8 números". Ajustes, Familia, Su teléfono lo muestra igual: 4827-1596.

**Orden:** primero la base, con sus pruebas en `pruebas-seguridad.sql`, y después la app. Los códigos con letras se acaban solos en 10 minutos.

**Cómo se ve** (Astrid, 2026-12-29): el verde abarca hasta "Entrar" y termina en su curva dorada, junto a las teclas. La X es la esquina de la ventana, como volver ([381](../../DECISIONS/381-llenar-facil-y-la-factura-al-final.md) D21). [Los estilos ya probados](hoja.css).

**Se programa sobre el PR 253,** que ya rehízo esta ventana (ADR 385 D9).

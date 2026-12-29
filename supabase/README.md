# Supabase: lo que vive en la nube de Finko

> Revisado: 2026-12-29. Decisión: [ADR 096](../docs/DECISIONS/096-finko-en-la-nube-con-supabase.md). Reglas: [SECURITY.md](../docs/SECURITY.md) sección 8. Ficha: [`docs/contexto/nube.md`](../docs/contexto/nube.md).

El proyecto es `finko-prueba` (São Paulo). Estos archivos son la fuente de verdad de su base: se pegan en el editor SQL del proyecto, en orden, y no se edita la base a mano sin dejar el cambio acá.

| Archivo | Qué crea | Aplicado |
|---|---|---|
| [`001-registros.sql`](001-registros.sql) | tabla `registros` (NUBE.2): una fila por registro, hora del servidor, RLS por usuario | 2026-10-27 |
| [`002-familia.sql`](002-familia.sql) | códigos y vínculos del teléfono del niño, y sus funciones (NUBE.3) | 2026-10-27 |
| [`003-borrar-cuenta.sql`](003-borrar-cuenta.sql) | función `borrar_mi_cuenta()`: el usuario y, en cascada, todo lo suyo (NUBE.2b) | 2026-10-28 |
| [`funciones/leer-recibo.js`](funciones/leer-recibo.js) | Edge Function `leer-recibo` (LEC.8, [ADR 241](../docs/DECISIONS/241-leer-recibos-con-ia-abierta.md)): lee la foto de un recibo con IA. Se pega en Edge Functions > Via Editor; pide el secreto `GROQ_API_KEY` | por confirmar en el panel |
| [`004-lector-sin-cuenta.sql`](004-lector-sin-cuenta.sql) | regla que niega `registros` a las sesiones anónimas del lector con IA ([ADR 241](../docs/DECISIONS/241-leer-recibos-con-ia-abierta.md), resolución sin cuenta) | por confirmar en el panel |
| [`005-codigo-solo-numeros.sql`](005-codigo-solo-numeros.sql) | el código de la familia, de 8 números y con límite de intentos (ADR 390). Sirve con la app de antes y con la nueva | 2026-12-29 |
| [`pruebas-seguridad.sql`](pruebas-seguridad.sql) | pruebas de las reglas de acceso; corre en una transacción que se deshace | cada cambio de reglas |
| [`pruebas-borrar-cuenta.sql`](pruebas-borrar-cuenta.sql) | prueba de `borrar_mi_cuenta()`; transacción que se deshace | cada cambio de la función |

**Las pruebas son la compuerta**: cualquier cambio a una tabla, una política o una función de la nube se aplica y enseguida se corre `pruebas-seguridad.sql`, que debe terminar en "Success". Si una regla falla, el editor muestra el `ASSERT` que no se cumplió.

## Abrir Finko a cualquier persona (2026-12-19)

Todo en planes gratis, sin tarjeta. Se hace una sola vez, en este orden. **Visto el 2026-12-29:** las sesiones anónimas y el registro abierto ya están encendidos; falta confirmar `004`, el correo con Brevo y el código en la plantilla:

1. **Sesiones anónimas** (para que la IA lea sin cuenta): Authentication > Sign In / Providers > "Allow anonymous sign-ins" encendido. Luego pegar y correr [`004-lector-sin-cuenta.sql`](004-lector-sin-cuenta.sql) y [`pruebas-seguridad.sql`](pruebas-seguridad.sql) (debe decir "Success").
2. **Registro abierto:** en la misma pantalla, "Allow new users to sign up" encendido y, en Email, "Confirm email" encendido.
3. **Correo con Brevo:** crear una cuenta gratis en brevo.com, verificar el correo remitente (Senders), y en SMTP & API crear una clave SMTP. En Supabase, Authentication > Emails > SMTP Settings: host `smtp-relay.brevo.com`, puerto `587`, usuario y clave los que da Brevo, remitente el correo verificado y nombre "Finko". Luego subir el límite de correos por hora (Authentication > Rate Limits) a 30.
4. **El código en el correo:** Authentication > Emails > Templates, en "Confirm signup" (primera vez) y en "Magic Link" (las siguientes), agregar `{{ .Token }}` al cuerpo, para que en iPhone se pueda escribir el código dentro de Finko instalada.
5. **Probar:** en Ajustes de Finko, escribir un correo y entrar con el código.

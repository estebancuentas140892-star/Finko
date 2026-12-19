-- 004: la sesión anónima del lector con IA no guarda nada en la nube
-- (ADR 241, resolución del 2026-12-19).
--
-- Finko crea una sesión anónima para que cualquier persona lea recibos con
-- IA sin crear cuenta. Esa sesión tiene el rol `authenticated`, como una
-- cuenta, así que las reglas de 001 y 002 la dejarían escribir registros a su
-- nombre. Esta regla restrictiva se suma a las otras: quien entra anónimo no
-- lee, crea, cambia ni borra registros. Sin registros tampoco puede pedir el
-- código de un niño (crear_codigo_nino exige el perfil del niño en su nube).
--
-- Requisito en el panel: Authentication > Sign In / Providers > "Allow
-- anonymous sign-ins" encendido. Se corre una vez; correrla dos veces avisa
-- que la regla ya existe y no cambia nada.

create policy "registros: sin sesiones anonimas" on public.registros
  as restrictive
  for all to authenticated
  using (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false)
  with check (coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false);

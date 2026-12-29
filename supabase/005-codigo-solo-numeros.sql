-- 005: el código de la familia son 8 números, con límite de intentos
-- (ADR 390 D4). Requiere 002-familia.sql.
--
-- Con números hay unas 8.500 veces menos códigos posibles que con letras.
-- Por eso el código viene con un límite: 10 fallos por conexión y 100 entre
-- todas, cada 10 minutos, que es lo que vive un código.
--
-- Sirve con la app de antes y con la nueva: ninguna rechaza números, un canje
-- sin filas ya se lee como código no válido, y el estado 429, como demasiados
-- intentos. Un código con letras pedido antes de correr esto sigue sirviendo
-- hasta que vence. Correrla dos veces no cambia nada.

-- Un renglón por fallo. De la conexión queda solo una huella, y se borra en
-- el primer canje o código que llegue pasados 10 minutos. Sin políticas ni
-- permisos: solo la tocan las funciones de abajo.
create table if not exists public.intentos_codigo (
  id bigint generated always as identity primary key,
  conexion text not null,
  cuando timestamptz not null default clock_timestamp()
);
alter table public.intentos_codigo enable row level security;
revoke all on public.intentos_codigo from public, anon, authenticated;

-- Desde dónde llega el pedido. `cf-connecting-ip` la pone la red de Supabase;
-- `x-forwarded-for` la puede escribir cualquiera, así que no se usa. En IPv6
-- cuenta la red (/64): un solo teléfono cambia de dirección cuando quiere.
-- Sin dirección, todos comparten el mismo cupo.
create or replace function public._conexion()
returns text language plpgsql stable set search_path = '' as $$
declare
  ip inet;
begin
  begin
    ip := nullif(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip', '')::inet;
  exception when others then
    ip := null;
  end;
  if ip is null then
    return 'sin-direccion';
  end if;
  if family(ip) = 6 then
    ip := network(set_masklen(ip, 64));
  end if;
  return encode(sha256(convert_to(ip::text, 'UTF8')), 'hex');
end;
$$;

-- El padre pide un código de 8 números para un niño que ya está en su nube.
-- Un solo código vivo por niño; vence en 10 minutos.
create or replace function public.crear_codigo_nino(p_nino_id text, p_autorizacion jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_codigo text;
begin
  if auth.uid() is null then
    raise exception 'sin-sesion' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.registros
                  where usuario = auth.uid() and coleccion = 'perfiles' and id = p_nino_id and not borrado) then
    raise exception 'nino-sin-sincronizar' using errcode = 'P0001';
  end if;
  delete from public.codigos_nino where vence < now() or (usuario = auth.uid() and nino_id = p_nino_id);
  delete from public.intentos_codigo where cuando < clock_timestamp() - interval '10 minutes';
  -- Si justo otra familia tiene ese código, se saca otro.
  loop
    v_codigo := lpad(((('x' || left(replace(gen_random_uuid()::text, '-', ''), 12))::bit(48)::bigint) % 100000000)::text, 8, '0');
    insert into public.codigos_nino (codigo, usuario, nino_id, autorizacion)
    values (v_codigo, auth.uid(), p_nino_id, coalesce(p_autorizacion, '{}'::jsonb))
    on conflict (codigo) do nothing;
    exit when found;
  end loop;
  return v_codigo;
end;
$$;

-- El teléfono del niño canjea el código (una sola vez) por su token. Un código
-- que no sirve devuelve cero filas y no un error: el error desharía la cuenta
-- de intentos.
create or replace function public.canjear_codigo_nino(p_codigo text, p_dispositivo text default null)
returns table (token text, nino text) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c public.codigos_nino;
  v_conexion text := public._conexion();
  v_token text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  -- De a uno: varios pedidos a la vez no se saltan el límite.
  perform pg_advisory_xact_lock(hashtext('canjear_codigo_nino'));
  delete from public.intentos_codigo where cuando < clock_timestamp() - interval '10 minutes';
  if (select count(*) >= 100 or count(*) filter (where conexion = v_conexion) >= 10 from public.intentos_codigo) then
    raise exception 'demasiados-intentos' using errcode = 'PT429';
  end if;
  delete from public.codigos_nino
   where codigo = upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g')) and vence > now()
   returning * into c;
  if c.codigo is null then
    insert into public.intentos_codigo (conexion) values (v_conexion);
    return;
  end if;
  insert into public.vinculos_nino (token_hash, usuario, nino_id, autorizacion, dispositivo)
  values (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), c.usuario, c.nino_id, c.autorizacion, left(p_dispositivo, 60));
  return query select v_token, c.nino_id;
end;
$$;

revoke execute on function public._conexion() from public, anon, authenticated;

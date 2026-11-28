-- =====================================================
-- AUDITORÍA DE SEGURIDAD (28-11-2026) · ya aplicado en Supabase
-- Proyecto compartido por Apix Gym y Apix Study.
-- =====================================================

-- Límite de peticiones por IP (lo usan las funciones que se llaman sin sesión)
create table if not exists public.limite_peticiones (clave text not null, momento timestamptz not null default now());
create index if not exists limite_peticiones_clave on public.limite_peticiones (clave, momento);
alter table public.limite_peticiones enable row level security;
revoke all on public.limite_peticiones from anon, authenticated;

create or replace function public.ip_peticion() returns text language sql stable set search_path = '' as $$
  select coalesce(nullif(current_setting('request.headers', true)::json->>'cf-connecting-ip', ''),
    nullif(split_part(current_setting('request.headers', true)::json->>'x-forwarded-for', ',', 1), ''), 'sin-ip');
$$;
create or replace function public.comprobar_limite(que text, maximo int, ventana interval)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_clave text := que || ':' || public.ip_peticion();
begin
  delete from public.limite_peticiones where momento < now() - interval '1 day';
  if (select count(*) from public.limite_peticiones l where l.clave = v_clave and l.momento > now() - ventana) >= maximo then
    raise exception 'Demasiadas peticiones. Espera un poco.' using errcode = 'P0429';
  end if;
  insert into public.limite_peticiones (clave) values (v_clave);
  return true;
end $$;
revoke execute on function public.ip_peticion() from public, anon, authenticated;
revoke execute on function public.comprobar_limite(text, int, interval) from public, anon, authenticated;

-- Avisos push de Apix Gym: el código del móvil tiene que ser de 32 caracteres hex
-- (128 bits al azar, solo lo conoce ese móvil) y se limita por IP.
create or replace function public.borrar_avisos(disp text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if disp is null or disp !~ '^[0-9a-f]{32}$' then raise exception 'dispositivo no valido'; end if;
  perform public.comprobar_limite('borrar_avisos', 30, interval '1 hour');
  delete from public.push_dispositivos where dispositivo = disp;
end $$;

create or replace function public.guardar_avisos(disp text, sub jsonb, lista jsonb) returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if disp is null or disp !~ '^[0-9a-f]{32}$' then raise exception 'dispositivo no valido'; end if;
  if jsonb_typeof(lista) <> 'array' or jsonb_array_length(lista) > 40 then raise exception 'lista no valida'; end if;
  if coalesce(sub->>'endpoint', '') !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then
    raise exception 'suscripcion no valida';
  end if;
  perform public.comprobar_limite('guardar_avisos', 120, interval '1 hour');
  insert into public.push_dispositivos (dispositivo, endpoint, p256dh, auth, actualizado)
  values (disp, sub->>'endpoint', sub->'keys'->>'p256dh', sub->'keys'->>'auth', now())
  on conflict (dispositivo) do update set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth, actualizado = now();
  delete from public.push_avisos where dispositivo = disp and enviado = false and tipo = 'plan';
  insert into public.push_avisos (dispositivo, cuando, titulo, texto)
  select disp, (x->>'cuando')::timestamptz, left(x->>'titulo', 80), left(x->>'texto', 240)
  from jsonb_array_elements(lista) x
  where (x->>'cuando')::timestamptz between now() - interval '10 minutes' and now() + interval '40 days';
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.programar_descanso(disp text, segundos integer, titulo text, texto text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if disp is null or disp !~ '^[0-9a-f]{32}$' then return false; end if;
  if segundos is null or segundos < 5 or segundos > 900 then return false; end if;
  if not exists (select 1 from public.push_dispositivos where dispositivo = disp) then return false; end if;
  delete from public.push_avisos where dispositivo = disp and enviado = false and tipo = 'descanso';
  insert into public.push_avisos (dispositivo, cuando, titulo, texto, tipo)
  values (disp, now() + make_interval(secs => segundos), left(titulo, 80), left(texto, 240), 'descanso');
  return true;
end $$;

create or replace function public.cancelar_descanso(disp text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if disp is null or disp !~ '^[0-9a-f]{32}$' then return; end if;
  delete from public.push_avisos where dispositivo = disp and enviado = false and tipo = 'descanso';
end $$;

-- Nombre de usuario libre: 30 consultas cada 10 minutos por IP
create or replace function public.usuario_libre(nombre text) returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if nombre is null or lower(nombre) !~ '^[a-z0-9._]{3,20}$' then return false; end if;
  perform public.comprobar_limite('usuario_libre', 30, interval '10 minutes');
  return not exists (select 1 from public.perfiles where nombre_usuario = lower(nombre));
end $$;

-- buscar_usuario no se usa en la app: cerrada
revoke execute on function public.buscar_usuario(text) from public, anon, authenticated;

-- Solo responden sobre el propio usuario (las políticas RLS siempre las llaman con auth.uid())
create or replace function public.publicaciones_hoy(quien uuid) returns integer language sql stable security definer set search_path = '' as $$
  select case when quien = auth.uid()
    then (select count(*)::int from public.publicaciones where autor = quien and creado > now() - interval '1 day') else 0 end;
$$;
create or replace function public.son_amigos(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() in (x, y) and exists (select 1 from public.amistades
    where aceptada and ((de = x and a = y) or (de = y and a = x)));
$$;

-- Permisos: nada de anon donde hace falta sesión
revoke execute on function public.crear_perfil_nuevo() from public, anon, authenticated;
revoke execute on function public.borrar_mi_cuenta() from public, anon;
revoke execute on function public.solicitar_amistad(text) from public, anon;
revoke execute on function public.publicaciones_hoy(uuid) from public, anon;
revoke execute on function public.son_amigos(uuid, uuid) from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
grant execute on function public.solicitar_amistad(text) to authenticated;
grant execute on function public.publicaciones_hoy(uuid) to authenticated;
grant execute on function public.son_amigos(uuid, uuid) to authenticated;

-- pg_net fuera de public (sus funciones siguen en el esquema "net": los cron no cambian)
drop extension if exists pg_net;
create extension pg_net schema extensions;

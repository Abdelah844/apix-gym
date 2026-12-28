-- Apix Gym · diciembre de 2026
-- Una cuenta que aún no ha confirmado su correo no puede bloquear un nombre de usuario.
-- (Pasaba al equivocarse de correo: el nombre se quedaba cogido para siempre.)

-- 1. ¿Está libre el nombre? Solo cuentan los de cuentas confirmadas
create or replace function public.usuario_libre(nombre text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  if nombre is null or lower(nombre) !~ '^[a-z0-9._]{3,20}$' then return false; end if;
  perform public.comprobar_limite('usuario_libre', 30, interval '10 minutes');
  return not exists (
    select 1 from public.perfiles p join auth.users u on u.id = p.usuario
    where p.nombre_usuario = lower(nombre) and u.email_confirmed_at is not null);
end $$;

-- 2. Al coger un nombre, se le quita a la cuenta sin confirmar que lo tuviera (si luego confirma, la app le pide otro)
create or replace function public.soltar_nombre_sin_confirmar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.nombre_usuario is null then return new; end if;
  update public.perfiles p set nombre_usuario = null
  from auth.users u
  where u.id = p.usuario and p.nombre_usuario = new.nombre_usuario
    and p.usuario <> new.usuario and u.email_confirmed_at is null;
  return new;
end $$;
revoke execute on function public.soltar_nombre_sin_confirmar() from public, anon, authenticated;
drop trigger if exists al_coger_nombre on public.perfiles;
create trigger al_coger_nombre before insert or update of nombre_usuario on public.perfiles
  for each row execute function public.soltar_nombre_sin_confirmar();

-- 3. Limpieza diaria: cuentas que llevan más de 7 días sin confirmar y en las que nadie ha entrado nunca
select cron.schedule('limpiar-cuentas-sin-confirmar', '17 4 * * *', $c$
  delete from auth.users
  where email_confirmed_at is null and phone_confirmed_at is null and last_sign_in_at is null
    and greatest(created_at, coalesce(confirmation_sent_at, created_at)) < now() - interval '7 days'
$c$);

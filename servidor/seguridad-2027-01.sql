-- Apix Gym · enero de 2027
-- Cuatro huecos encontrados en la revisión antes de publicar. Solo cambia permisos: no toca los datos de nadie.

-- 1. Amistades: al aceptar una solicitud solo se puede cambiar «aceptada».
--    Antes se podía cambiar también quién la enviaba, y así hacerse amigo de alguien sin su permiso.
revoke update on public.amistades from authenticated;
grant update (aceptada) on public.amistades to authenticated;

-- 2. Reacciones: al cambiar la tuya, la publicación tiene que ser una que puedas ver (igual que al ponerla)
drop policy if exists "cambiar mi reaccion" on public.me_gusta;
create policy "cambiar mi reaccion" on public.me_gusta for update to authenticated
  using (usuario = (select auth.uid()))
  with check (usuario = (select auth.uid()) and exists (select 1 from public.publicaciones p where p.id = me_gusta.publicacion));

-- 3. Publicaciones: la fecha, el autor y el código los pone el servidor.
--    Antes se podía inventar la fecha y saltarse el límite de 20 al día.
revoke insert on public.publicaciones from authenticated;
grant insert (tipo, texto, detalle) on public.publicaciones to authenticated;

-- 4. Contador de visitas: como mucho 20.000 al día en total, para que nadie pueda llenar la base de datos.
--    No se usa la dirección IP (como en otros límites) porque estas visitas son anónimas.
create or replace function public.contar_visita(p_dispositivo text, p_tipo text, p_instalada boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.visitas v where v.dia = (now() at time zone 'Europe/Madrid')::date) >= 20000 then return; end if;
  insert into public.visitas (dispositivo, tipo, instalada)
  values (p_dispositivo, p_tipo, coalesce(p_instalada, false))
  on conflict (dia, dispositivo) do update set tipo = excluded.tipo, instalada = excluded.instalada;
end $$;

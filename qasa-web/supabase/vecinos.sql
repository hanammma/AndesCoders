-- Qasa · actualización: los vecinos ven fotos y nombres de los reportes, SOLO si quien reporta lo permite.
-- Pegar completo en Supabase > SQL Editor > Run. Se puede volver a correr y no borra datos.
-- (Ya está incluido en esquema.sql para instalaciones nuevas.)

-- Permiso por reporte: compartir la foto con los vecinos y mostrar el primer nombre.
alter table reportes add column if not exists foto_publica boolean not null default false;
alter table reportes add column if not exists nombre_publico text;
alter table reportes drop constraint if exists reportes_nombre_publico_check;
alter table reportes add constraint reportes_nombre_publico_check check (nombre_publico is null or length(nombre_publico) <= 40);

-- Vista pública: sin celular ni ubicación exacta. La foto y el nombre solo si se dio permiso.
create or replace view reportes_publicos with (security_invoker = false) as
  select id, distrito, comunidad, tipo, severidad, cultivo, descripcion,
         round(lat::numeric, 2)::float as lat, round(lon::numeric, 2)::float as lon,
         pide_apoyo, fecha_evento, estado, confirmaciones, creado, otros,
         case when foto_publica then foto end as foto_vecinos, nombre_publico, nota_municipal
  from reportes where creado > now() - interval '15 days';
grant select on reportes_publicos to anon, authenticated;

-- Las fotos compartidas se pueden abrir sin cuenta (las demás siguen privadas).
create or replace function foto_es_publica(ruta text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from reportes where foto = ruta and foto_publica and creado > now() - interval '15 days');
$$;
grant execute on function foto_es_publica(text) to anon, authenticated;
drop policy if exists "ver evidencia publica" on storage.objects;
create policy "ver evidencia publica" on storage.objects for select to anon, authenticated
  using (bucket_id = 'evidencias' and foto_es_publica(name));

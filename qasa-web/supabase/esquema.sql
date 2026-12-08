-- Qasa · base de datos comunitaria (Supabase / Postgres)
-- Pegar completo en Supabase > SQL Editor > Run. Se puede volver a correr: no borra datos.
--
-- Quién ve qué (Row Level Security):
--   · Agricultores y pastores entran sin correo (sesión anónima del teléfono + nombre, celular y comunidad).
--     Crean reportes y ven los suyos. El mapa comunitario usa una vista SIN nombre, celular ni foto.
--   · El personal municipal entra con correo y contraseña y se activa con el código de su distrito.
--     Ve los reportes completos de su distrito (foto, ubicación, celular), cambia su estado y edita sus contactos.
--   · Los contactos de emergencia son públicos: cualquiera los ve en la pantalla de su pueblo.

create extension if not exists pgcrypto;

-- ── Distritos (capitales de la Cordillera Blanca que usa Qasa) ──
create table if not exists distritos (
  nombre    text primary key,
  provincia text not null,
  lat       double precision not null,
  lon       double precision not null
);
insert into distritos (nombre, provincia, lat, lon) values
  ('Caraz','Huaylas',-9.048,-77.81), ('Yungay','Yungay',-9.139,-77.745), ('Mancos','Yungay',-9.19,-77.716),
  ('Yanama','Yungay',-9.022,-77.471), ('Carhuaz','Carhuaz',-9.282,-77.645), ('Marcará','Carhuaz',-9.322,-77.606),
  ('Huaraz','Huaraz',-9.527,-77.528), ('Olleros','Huaraz',-9.665,-77.465), ('Recuay','Recuay',-9.722,-77.456),
  ('Ticapampa','Recuay',-9.759,-77.443), ('Cátac','Recuay',-9.803,-77.43), ('Aija','Aija',-9.78,-77.61),
  ('Chiquián','Bolognesi',-10.152,-77.157), ('Chavín de Huántar','Huari',-9.587,-77.177), ('San Marcos','Huari',-9.522,-77.157),
  ('Huari','Huari',-9.347,-77.17), ('Chacas','Asunción',-9.16,-77.366), ('Piscobamba','Mariscal Luzuriaga',-8.862,-77.358),
  ('Pomabamba','Pomabamba',-8.82,-77.459), ('Sihuas','Sihuas',-8.553,-77.629), ('Corongo','Corongo',-8.569,-77.898)
on conflict (nombre) do nothing;

-- ── Perfiles ──
create table if not exists perfiles (
  id         uuid primary key references auth.users on delete cascade,
  rol        text not null default 'comunidad' check (rol in ('comunidad','municipal')),
  nombre     text not null,
  celular    text,
  comunidad  text,
  distrito   text references distritos(nombre),
  cargo      text,
  creado     timestamptz not null default now()
);

-- Códigos de activación municipal: uno por distrito. El equipo los entrega a cada municipalidad.
-- Para verlos: select * from codigos_municipales order by distrito;
create table if not exists codigos_municipales (
  distrito text primary key references distritos(nombre),
  codigo   text not null unique default upper(encode(gen_random_bytes(4), 'hex'))
);
insert into codigos_municipales (distrito) select nombre from distritos on conflict do nothing;

-- ── Contactos de emergencia por distrito ──
create table if not exists contactos (
  id          uuid primary key default gen_random_uuid(),
  distrito    text not null references distritos(nombre),
  tipo        text not null,          -- COE, salud, PNP, bomberos, agencia agraria, radio, otro
  nombre      text not null,
  telefono    text not null,
  nota        text,
  actualizado timestamptz not null default now(),
  autor       uuid references auth.users
);

-- ── Reportes comunitarios ──
create table if not exists reportes (
  id              uuid primary key default gen_random_uuid(),
  autor           uuid not null references perfiles(id) default auth.uid(),
  distrito        text not null references distritos(nombre),
  comunidad       text,
  tipo            text not null check (tipo in ('helada','granizo','nevada','dano_cultivo','animales','senal','apoyo')),
  severidad       int  not null default 1 check (severidad between 1 and 3),
  cultivo         text,
  descripcion     text,
  lat             double precision,
  lon             double precision,
  foto            text,               -- ruta en el bucket 'evidencias'
  pide_apoyo      boolean not null default false,
  personas        int,                -- familias o personas afectadas (si pide apoyo)
  tmin_qasa       double precision,   -- lo que pronosticaba Qasa para su zona esa noche (para validar el modelo)
  nivel_qasa      int,
  fecha_evento    date not null default (now() at time zone 'America/Lima')::date,
  estado          text not null default 'nuevo' check (estado in ('nuevo','en_atencion','atendido')),
  nota_municipal  text,
  confirmaciones  int not null default 0,
  creado          timestamptz not null default now()
);
create index if not exists reportes_distrito_idx on reportes (distrito, creado desc);

-- ── Varios tipos por reporte, vista pública y resumen por distrito ──
-- Un reporte puede marcar varias cosas: "tipo" es la principal y "otros" las demás.
alter table reportes add column if not exists otros text[] not null default '{}';
alter table reportes drop constraint if exists reportes_otros_check;
alter table reportes add constraint reportes_otros_check
  check (otros <@ array['helada','granizo','nevada','dano_cultivo','animales','senal','apoyo']::text[]);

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


-- Resumen de la comunidad: cuántos reportes hay por distrito, tipo, lo afectado y mes.
-- Solo cuentas: sin nombres, celulares, fotos, ubicaciones ni textos libres.
create or replace view resumen_comunidad with (security_invoker = false) as
  select r.distrito, x.tipo, (x.tipo = r.tipo) as principal,
    case
      when r.cultivo ~* 'papa' then 'papa'        when r.cultivo ~* '\moca|\moqa|\muqa' then 'oca'
      when r.cultivo ~* 'ollu|ullu' then 'olluco' when r.cultivo ~* 'haba|hawas' then 'haba'
      when r.cultivo ~* 'quinu|kinw' then 'quinua' when r.cultivo ~* 'ma[ií]z|\msara' then 'maiz'
      when r.cultivo ~* 'alpaca|llama|paqu' then 'alpaca' when r.cultivo ~* 'oveja|uusha|carner' then 'oveja'
      when r.cultivo ~* 'vaca|toro|ganado|waaka' then 'vaca' when r.cultivo ~* 'cuy|gallina|quwi|wallpa' then 'cuy'
      when r.cultivo ~* 'pasto|qachu|forraje|ichu' then 'pasto'
      when coalesce(trim(r.cultivo), '') = '' then null else 'otro' end as afectado,
    date_trunc('month', r.fecha_evento)::date as mes,
    count(*)::int as n, round(avg(r.severidad), 1)::float as severidad
  from reportes r, unnest(array[r.tipo] || r.otros) as x(tipo)
  group by 1, 2, 3, 4, 5;

grant select on reportes_publicos, resumen_comunidad to anon, authenticated;

-- ── Funciones ──
create or replace function es_municipal_de(d text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'municipal' and distrito = d);
$$;

create or replace function activar_municipal(p_codigo text, p_nombre text, p_cargo text) returns text
language plpgsql security definer set search_path = public as $$
declare d text;
begin
  select distrito into d from codigos_municipales where codigo = upper(trim(p_codigo));
  if d is null then raise exception 'Código no válido'; end if;
  insert into perfiles (id, rol, nombre, distrito, cargo) values (auth.uid(), 'municipal', p_nombre, d, p_cargo)
    on conflict (id) do update set rol = 'municipal', distrito = d, nombre = excluded.nombre, cargo = excluded.cargo;
  return d;
end $$;

-- Rol actual sin pasar por RLS (evita que la política de perfiles se consulte a sí misma)
create or replace function mi_rol() returns text language sql stable security definer set search_path = public as $$
  select rol from perfiles where id = auth.uid();
$$;

-- "Yo también lo vi": cualquiera con sesión suma una confirmación
create or replace function confirmar_reporte(p_id uuid) returns void language sql security definer set search_path = public as $$
  update reportes set confirmaciones = confirmaciones + 1 where id = p_id and auth.uid() is not null;
$$;

-- ── Permisos ──
alter table distritos enable row level security;
alter table perfiles enable row level security;
alter table codigos_municipales enable row level security;   -- sin políticas: nadie la lee desde la web
alter table contactos enable row level security;
alter table reportes enable row level security;

drop policy if exists "distritos publicos" on distritos;
create policy "distritos publicos" on distritos for select using (true);

drop policy if exists "perfil propio" on perfiles;
create policy "perfil propio" on perfiles for select using (
  id = auth.uid() or es_municipal_de(distrito)
  or exists (select 1 from reportes r where r.autor = perfiles.id and es_municipal_de(r.distrito)));
drop policy if exists "crear perfil comunidad" on perfiles;
create policy "crear perfil comunidad" on perfiles for insert with check (id = auth.uid() and rol = 'comunidad');
drop policy if exists "editar perfil propio" on perfiles;
create policy "editar perfil propio" on perfiles for update using (id = auth.uid())
  with check (id = auth.uid() and rol = mi_rol());

drop policy if exists "contactos publicos" on contactos;
create policy "contactos publicos" on contactos for select using (true);
drop policy if exists "municipal edita contactos" on contactos;
create policy "municipal edita contactos" on contactos for all using (es_municipal_de(distrito)) with check (es_municipal_de(distrito));

drop policy if exists "crear reporte" on reportes;
create policy "crear reporte" on reportes for insert with check (autor = auth.uid());
drop policy if exists "ver reportes" on reportes;
create policy "ver reportes" on reportes for select using (autor = auth.uid() or es_municipal_de(distrito));
drop policy if exists "municipal atiende" on reportes;
create policy "municipal atiende" on reportes for update using (es_municipal_de(distrito)) with check (es_municipal_de(distrito));

-- Permisos de la API explícitos (por si el proyecto no los da automáticamente). RLS sigue filtrando fila por fila.
grant usage on schema public to anon, authenticated;
grant select on distritos, contactos, reportes_publicos to anon, authenticated;
grant select, insert, update on perfiles, reportes to authenticated;
grant insert, update, delete on contactos to authenticated;
revoke all on codigos_municipales from anon, authenticated;
grant execute on function es_municipal_de(text), mi_rol(), activar_municipal(text, text, text), confirmar_reporte(uuid) to authenticated;

-- ── Fotos de evidencia (bucket privado) ──
insert into storage.buckets (id, name, public) values ('evidencias', 'evidencias', false) on conflict (id) do nothing;
drop policy if exists "subir evidencia" on storage.objects;
create policy "subir evidencia" on storage.objects for insert to authenticated
  with check (bucket_id = 'evidencias' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "ver evidencia" on storage.objects;
create policy "ver evidencia" on storage.objects for select to authenticated using (
  bucket_id = 'evidencias' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from reportes r where r.foto = name and es_municipal_de(r.distrito))));

-- Las fotos compartidas se pueden abrir sin cuenta (las demás siguen privadas).
create or replace function foto_es_publica(ruta text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from reportes where foto = ruta and foto_publica and creado > now() - interval '15 days');
$$;
grant execute on function foto_es_publica(text) to anon, authenticated;
drop policy if exists "ver evidencia publica" on storage.objects;
create policy "ver evidencia publica" on storage.objects for select to anon, authenticated
  using (bucket_id = 'evidencias' and foto_es_publica(name));

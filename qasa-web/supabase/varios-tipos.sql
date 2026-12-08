-- Qasa · actualización: varios tipos por reporte y resumen de la comunidad por distrito.
-- Pegar completo en Supabase > SQL Editor > Run. Se puede volver a correr y no borra datos.
-- (Ya está incluido en esquema.sql para instalaciones nuevas.)

-- Un reporte puede marcar varias cosas: "tipo" es la principal y "otros" las demás.
alter table reportes add column if not exists otros text[] not null default '{}';
alter table reportes drop constraint if exists reportes_otros_check;
alter table reportes add constraint reportes_otros_check
  check (otros <@ array['helada','granizo','nevada','dano_cultivo','animales','senal','apoyo']::text[]);

-- Vista pública (sin nombre, celular ni foto) con la nueva columna al final.
create or replace view reportes_publicos with (security_invoker = false) as
  select id, distrito, comunidad, tipo, severidad, cultivo, descripcion,
         round(lat::numeric, 2)::float as lat, round(lon::numeric, 2)::float as lon,
         pide_apoyo, fecha_evento, estado, confirmaciones, creado, otros
  from reportes where creado > now() - interval '15 days';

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

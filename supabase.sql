-- =====================================================================
--  BRINDIS · base de datos
--  Pegá TODO este texto en Supabase > SQL Editor y tocá "Run".
--  Se puede correr más de una vez sin romper nada.
--
--  Cómo funciona la seguridad:
--  - Los visitantes NO pueden tocar las tablas directamente.
--  - Solo pueden usar 5 funciones: crear un buzón, ver un buzón (nombre y
--    cantidad de brindis), ver las copas de la mesa (solo el dibujo),
--    dejar un brindis con su copa (y si quiere, un link y una foto), y leer
--    los brindis.
--  - "Leer los brindis" devuelve vacío hasta la fecha de apertura, y esa
--    fecha la controla el reloj del servidor, no el del celular.
-- =====================================================================

-- 1) Tablas -------------------------------------------------------------
create table if not exists public.buzones (
  id       bigint generated always as identity primary key,
  slug     text not null unique,
  titular  text not null check (char_length(btrim(titular)) between 1 and 60),
  apertura timestamptz not null default timestamptz '2027-01-01 00:00:00-03',
  creado   timestamptz not null default now()
);

create table if not exists public.brindis (
  id       bigint generated always as identity primary key,
  buzon_id bigint not null references public.buzones(id) on delete cascade,
  nombre   text not null check (char_length(btrim(nombre)) between 1 and 60),
  mensaje  text not null check (char_length(btrim(mensaje)) between 1 and 500),
  tipo     text not null default 'flauta'  check (tipo   in ('flauta','vino','coctel','chopp')),
  bebida   text not null default 'champan' check (bebida in ('champan','tinto','rosado','cerveza','naranja','azul')),
  adorno   text not null default 'ninguno' check (adorno in ('ninguno','frutilla','limon','sombrilla','estrella','mono')),
  link     text check (link is null or (char_length(link) <= 300 and link ~* '^https?://[^[:space:]]+$')),
  -- la foto se guarda achicada (JPEG) dentro de la base, así queda bajo el mismo candado que el mensaje
  foto     text check (foto is null or (char_length(foto) <= 400000 and foto like 'data:image/jpeg;base64,%')),
  creado   timestamptz not null default now()
);
create index if not exists brindis_buzon_idx on public.brindis (buzon_id);

-- 2) Candado: seguridad por filas encendida y sin acceso directo ---------
alter table public.buzones enable row level security;
alter table public.brindis enable row level security;
revoke all on public.buzones from anon, authenticated;
revoke all on public.brindis from anon, authenticated;
grant usage on schema public to anon, authenticated;

-- 3) Crear un buzón: devuelve el código corto que va en el link ----------
create or replace function public.crear_buzon(p_titular text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_slug text;
begin
  if p_titular is null or char_length(btrim(p_titular)) not between 1 and 60 then
    raise exception 'El nombre tiene que tener entre 1 y 60 letras';
  end if;
  loop
    v_slug := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
    begin
      insert into public.buzones (slug, titular) values (v_slug, btrim(p_titular));
      return v_slug;
    exception when unique_violation then
      -- código repetido (casi imposible): probamos con otro
    end;
  end loop;
end;
$$;

-- 4) Ver un buzón: de quién es, cuándo se abre y cuántos brindis tiene ---
create or replace function public.ver_buzon(p_slug text)
returns table (titular text, apertura timestamptz, cantidad integer, ahora timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select b.titular,
         b.apertura,
         (select count(*)::integer from public.brindis x where x.buzon_id = b.id),
         now()
  from public.buzones b
  where b.slug = p_slug;
$$;

-- 5) Dejar un brindis (con su copa) en un buzón -------------------------
drop function if exists public.dejar_brindis(text, text, text);
drop function if exists public.dejar_brindis(text, text, text, text, text, text);
create or replace function public.dejar_brindis(
  p_slug text, p_nombre text, p_mensaje text,
  p_tipo text default 'flauta', p_bebida text default 'champan', p_adorno text default 'ninguno',
  p_link text default null, p_foto text default null)
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_id bigint;
begin
  select b.id into v_id from public.buzones b where b.slug = p_slug;
  if v_id is null then
    raise exception 'Ese buzón no existe';
  end if;
  insert into public.brindis (buzon_id, nombre, mensaje, tipo, bebida, adorno, link, foto)
  values (v_id, btrim(p_nombre), btrim(p_mensaje), p_tipo, p_bebida, p_adorno,
          nullif(btrim(p_link), ''), nullif(p_foto, ''));
end;
$$;

-- 5b) Ver las copas de la mesa (solo el dibujo, sin nombre ni mensaje) ---
create or replace function public.ver_copas(p_slug text)
returns table (tipo text, bebida text, adorno text)
language sql
stable
security definer
set search_path = public
as $$
  select x.tipo, x.bebida, x.adorno
  from public.brindis x
  join public.buzones b on b.id = x.buzon_id
  where b.slug = p_slug
  order by x.creado asc
  limit 300;
$$;

-- 6) Leer los brindis: vacío hasta la fecha de apertura del buzón --------
drop function if exists public.leer_brindis(text);
create or replace function public.leer_brindis(p_slug text)
returns table (nombre text, mensaje text, tipo text, bebida text, adorno text, link text, foto text, creado timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select x.nombre, x.mensaje, x.tipo, x.bebida, x.adorno, x.link, x.foto, x.creado
  from public.brindis x
  join public.buzones b on b.id = x.buzon_id
  where b.slug = p_slug
    and now() >= b.apertura
  order by x.creado asc;
$$;

-- 7) Permisos: los visitantes solo pueden usar estas 5 funciones ---------
revoke all on function public.crear_buzon(text) from public;
revoke all on function public.ver_buzon(text) from public;
revoke all on function public.ver_copas(text) from public;
revoke all on function public.dejar_brindis(text, text, text, text, text, text, text, text) from public;
revoke all on function public.leer_brindis(text) from public;
grant execute on function public.crear_buzon(text) to anon, authenticated;
grant execute on function public.ver_buzon(text) to anon, authenticated;
grant execute on function public.ver_copas(text) to anon, authenticated;
grant execute on function public.dejar_brindis(text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.leer_brindis(text) to anon, authenticated;

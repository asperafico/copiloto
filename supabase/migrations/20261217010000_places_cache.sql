-- Phase 1: place cache support for the `places` Edge Function.

alter table public.places
  add column description text,
  add column cuisine_label text;

-- Which map tiles were fetched from a provider and when (cache freshness).
create table public.place_fetches (
  tile text primary key,
  source text not null check (source in ('google', 'osm')),
  fetched_at timestamptz not null default now()
);
-- Service role only: RLS on with no policies.
alter table public.place_fetches enable row level security;

-- Places within p_radius metres of a point, nearest first, with plain lat/lon.
create function public.places_nearby(
  p_lat double precision,
  p_lon double precision,
  p_radius double precision,
  p_limit int default 400
)
returns table (
  id text,
  source text,
  name text,
  category text,
  cuisines text[],
  price int,
  rating numeric,
  lat double precision,
  lon double precision,
  opening_hours jsonb,
  meals text[],
  photo_ref text,
  wiki text,
  tags text[],
  diet text[],
  kids boolean,
  iconic boolean,
  description text,
  cuisine_label text
)
language sql
stable
set search_path = ''
as $$
  with origin as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lon, p_lat), 4326)::extensions.geography as g
  )
  select
    p.id, p.source, p.name, p.category, p.cuisines, p.price, p.rating,
    extensions.st_y(p.geom::extensions.geometry) as lat,
    extensions.st_x(p.geom::extensions.geometry) as lon,
    p.opening_hours, p.meals, p.photo_ref, p.wiki, p.tags, p.diet, p.kids, p.iconic,
    p.description, p.cuisine_label
  from public.places p, origin o
  where extensions.st_dwithin(p.geom, o.g, p_radius)
  order by extensions.st_distance(p.geom, o.g)
  limit p_limit;
$$;

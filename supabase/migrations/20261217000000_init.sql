-- Copiloto de Viagem IA — initial schema (SPEC §9).
-- Per-user tables are protected by Row Level Security on user_id.
-- Shared tables (places, narration_cache) are read-only for signed-in users
-- and written only by Edge Functions through the service role.

create extension if not exists postgis with schema extensions;
create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  age_band text check (age_band in ('crianca', 'jovem', 'adulto', 'senior')),
  travel_with text check (travel_with in ('sozinho', 'casal', 'familia', 'amigos', 'negocios')),
  interests text[] not null default '{}',
  budget int check (budget between 1 and 4),
  diet text not null default 'nenhuma'
    check (diet in ('nenhuma', 'vegetariano', 'vegano', 'sem_gluten', 'halal')),
  consents jsonb not null default '{}'::jsonb,
  style_notes jsonb not null default '{}'::jsonb,
  summary text,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------- answers
create table public.answers (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id text not null,
  "values" text[] not null default '{}',
  answered_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

-- ------------------------------------------------------------------ places
create table public.places (
  id text primary key,
  source text not null check (source in ('google', 'osm')),
  name text not null,
  category text not null check (category in (
    'food', 'cafe', 'bar', 'museum', 'attraction', 'historic',
    'viewpoint', 'park', 'hotel', 'shopping'
  )),
  cuisines text[] not null default '{}',
  price int check (price between 1 and 4),
  rating numeric,
  geom extensions.geography(point, 4326) not null,
  opening_hours jsonb,
  meals text[] not null default '{}',
  photo_ref text,
  wiki text,
  -- Scoring inputs used by SPEC §5 that §9 does not list.
  tags text[] not null default '{}',
  diet text[] not null default '{}',
  kids boolean not null default false,
  iconic boolean not null default false,
  updated_at timestamptz not null default now()
);
create index places_geom_idx on public.places using gist (geom);
create index places_category_idx on public.places (category);

-- ------------------------------------------------------------------ events
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in (
    'like', 'dislike', 'visit', 'nav', 'go', 'save', 'more', 'dismiss', 'answer'
  )),
  place_id text,
  weight numeric not null,
  hour_local numeric,
  meal text check (meal in ('breakfast', 'lunch', 'snack', 'dinner', 'late')),
  city text,
  speed_kmh numeric,
  side text check (side in ('direita', 'esquerda', 'frente', 'atras')),
  source text,
  created_at timestamptz not null default now()
);
create index events_user_created_idx on public.events (user_id, created_at desc);

-- -------------------------------------------------------------- affinities
create table public.affinities (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  feature text not null,
  score numeric not null default 0,
  n int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, feature)
);

-- ------------------------------------------------------------- meal_habits
create table public.meal_habits (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal text not null check (meal in ('breakfast', 'lunch', 'snack', 'dinner', 'late')),
  hours numeric[] not null default '{}',
  primary key (user_id, meal)
);

-- ------------------------------------------------------------------ visits
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  place_id text,
  arrived_at timestamptz not null default now(),
  minutes int,
  rating smallint check (rating in (-1, 1)),
  reasons text[] not null default '{}'
);
create index visits_user_arrived_idx on public.visits (user_id, arrived_at desc);

-- ---------------------------------------------------------- place_clusters
-- Only clusters reach the server; exact routine coordinates stay on the device.
create table public.place_clusters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  geom extensions.geography(point, 4326) not null,
  visits int not null default 1,
  typical_hour numeric,
  place_id text
);
create index place_clusters_user_idx on public.place_clusters (user_id);

-- ----------------------------------------------------------- chat_feedback
create table public.chat_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  message_id text not null,
  thumbs smallint not null check (thumbs in (-1, 1)),
  reason text,
  prompt_version text,
  created_at timestamptz not null default now()
);
create index chat_feedback_user_idx on public.chat_feedback (user_id);

-- ---------------------------------------------------------------- memories
create table public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text text not null,
  embedding extensions.vector(1024),
  created_at timestamptz not null default now()
);
create index memories_user_idx on public.memories (user_id);

-- --------------------------------------------------------- narration_cache
create table public.narration_cache (
  place_id text not null,
  lang text not null,
  text text not null,
  created_at timestamptz not null default now(),
  primary key (place_id, lang)
);

-- ====================================================== Row Level Security
alter table public.profiles enable row level security;
alter table public.answers enable row level security;
alter table public.events enable row level security;
alter table public.affinities enable row level security;
alter table public.meal_habits enable row level security;
alter table public.visits enable row level security;
alter table public.place_clusters enable row level security;
alter table public.chat_feedback enable row level security;
alter table public.memories enable row level security;
alter table public.places enable row level security;
alter table public.narration_cache enable row level security;

-- Each user reads, writes and deletes only their own rows.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'answers', 'events', 'affinities', 'meal_habits',
    'visits', 'place_clusters', 'chat_feedback', 'memories'
  ]
  loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)',
      t || '_owner', t
    );
  end loop;
end
$$;

-- Shared data: readable by signed-in users, no client writes.
create policy places_read on public.places
  for select to authenticated using (true);
create policy narration_cache_read on public.narration_cache
  for select to authenticated using (true);

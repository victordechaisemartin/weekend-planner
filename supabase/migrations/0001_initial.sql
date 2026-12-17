-- Weekend organiser template: full database setup.
-- Runs on an empty Supabase project. One project holds one weekend, so the
-- event's name, dates and venue live in the app's settings file, not here.
--
-- After running it, do this once in the Supabase SQL editor:
--   select private.set_invite_code('choose-a-long-code');
--   ...sign up in the app with that code, then:
--   select private.make_admin('you@example.com');

-- ============================================================
-- 1. People
-- ============================================================

create table public.guests (
  id            uuid primary key references auth.users (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 80),
  diets         text[] not null default '{}',
  beer_level    smallint not null default 0 check (beer_level between 0 and 3),
  wine_level    smallint not null default 0 check (wine_level between 0 and 3),
  spirits_level smallint not null default 0 check (spirits_level between 0 and 3),
  snores        boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Kept apart from guests so that nobody can make themselves an admin by
-- editing their own profile.
create table public.admins (
  guest_id   uuid primary key references public.guests (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- One row = this guest is there at this moment. The list of moments
-- ("friday-evening", "saturday-midday"...) comes from the settings file.
create table public.attendance (
  guest_id uuid not null references public.guests (id) on delete cascade,
  moment   text not null check (char_length(moment) between 1 and 60),
  primary key (guest_id, moment)
);

-- ============================================================
-- 2. Private helpers (this schema is not reachable from the app's API)
-- ============================================================

create schema private;

create table private.invite (
  only_row  boolean primary key default true check (only_row),
  code_hash text not null
);

create function private.hash_code(code text) returns text
language sql immutable set search_path = ''
as $$ select encode(sha256(convert_to(btrim(code), 'UTF8')), 'hex') $$;

create function private.set_invite_code(code text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if char_length(btrim(coalesce(code, ''))) < 10 then
    raise exception 'The invite code needs at least 10 characters';
  end if;
  insert into private.invite (code_hash) values (private.hash_code(code))
  on conflict (only_row) do update set code_hash = excluded.code_hash;
end $$;

create function private.make_admin(admin_email text) returns void
language plpgsql security definer set search_path = ''
as $$
declare found_id uuid;
begin
  select g.id into found_id
  from auth.users u join public.guests g on g.id = u.id
  where lower(u.email) = lower(btrim(admin_email));
  if found_id is null then
    raise exception 'No guest with this email. Sign up in the app first.';
  end if;
  insert into public.admins (guest_id) values (found_id) on conflict do nothing;
end $$;

create function private.is_guest() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.guests where id = auth.uid()) $$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where guest_id = auth.uid()) $$;

-- Called by the app right after sign-up. An account without a guest row can
-- see nothing, so the invite code is enforced here and not only on screen.
-- Returns false when the code is wrong.
create function public.join_weekend(invite_code text, guest_name text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if not exists (
    select 1 from private.invite where code_hash = private.hash_code(invite_code)
  ) then
    return false;
  end if;
  insert into public.guests (id, name) values (auth.uid(), btrim(guest_name))
  on conflict (id) do nothing;
  return true;
end $$;

-- ============================================================
-- 3. What admins have opened to guests
-- ============================================================

create table public.visibility (
  feature text primary key check (feature in ('planning', 'scores')),
  visible boolean not null
);
insert into public.visibility values ('planning', false), ('scores', true);

create function private.can_see(feature_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.is_admin() or (
    private.is_guest() and coalesce(
      (select visible from public.visibility where feature = feature_name), false)
  )
$$;

-- ============================================================
-- 4. News
-- ============================================================

create table public.announcements (
  id         uuid primary key default gen_random_uuid(),
  message    text not null check (char_length(btrim(message)) > 0),
  pinned     boolean not null default false,
  created_at timestamptz not null default now()
);

-- One row per person and emoji, so simultaneous reactions cannot overwrite
-- each other.
create table public.announcement_reactions (
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  guest_id        uuid not null references public.guests (id) on delete cascade,
  emoji           text not null check (char_length(emoji) between 1 and 16),
  primary key (announcement_id, guest_id, emoji)
);

-- ============================================================
-- 5. Line-up and planning
-- ============================================================

create table public.artists (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(btrim(name)) > 0),
  alias         text not null default '',
  style         text not null default '',
  photo_path    text,
  revealed      boolean not null default false,
  display_order integer not null default 0
);

-- The app reads the line-up through this function. A hidden artist comes back
-- as an empty card: the name and photo never leave the database.
create function public.lineup()
returns table (id uuid, name text, alias text, style text, photo_path text,
               revealed boolean, display_order integer)
language sql stable security definer set search_path = ''
as $$
  select a.id,
         case when s.shown then a.name end,
         case when s.shown then a.alias end,
         case when s.shown then a.style end,
         case when s.shown then a.photo_path end,
         a.revealed, a.display_order
  from public.artists a
  cross join lateral (select a.revealed or private.is_admin() as shown) s
  where private.is_guest()
  order by a.display_order, a.id
$$;

create table public.schedule_items (
  id         uuid primary key default gen_random_uuid(),
  day_index  smallint not null check (day_index between 0 and 13), -- 0 = first day
  time_label text not null default '',                             -- "18h", "13h-16h"
  activity   text not null default '',
  sort_order integer not null default 0
);

-- ============================================================
-- 6. Transport
-- ============================================================

create table public.cars (
  id         uuid primary key default gen_random_uuid(),
  driver_id  uuid not null references public.guests (id) on delete cascade,
  seats      smallint not null check (seats between 1 and 60), -- driver not included
  address    text not null check (char_length(btrim(address)) > 0),
  lat        double precision check (lat between -90 and 90),
  lng        double precision check (lng between -180 and 180),
  departs_at timestamptz not null,
  note       text,
  stops      jsonb not null default '[]' check (jsonb_typeof(stops) = 'array')
             -- [{"address": "...", "lat": 0, "lng": 0}]
);

create table public.car_passengers (
  car_id    uuid not null references public.cars (id) on delete cascade,
  guest_id  uuid not null references public.guests (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (car_id, guest_id)
);

create table public.bikes (
  id         uuid primary key default gen_random_uuid(),
  rider_id   uuid not null references public.guests (id) on delete cascade,
  address    text,
  lat        double precision check (lat between -90 and 90),
  lng        double precision check (lng between -180 and 180),
  departs_at timestamptz,
  bike_model text,
  note       text,
  created_at timestamptz not null default now()
);

-- Locking the car row makes two people who take the last seat at the same
-- moment wait for each other, so only one succeeds.
create function private.check_car_seats() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare car public.cars; taken integer;
begin
  select * into car from public.cars where id = new.car_id for update;
  if car.driver_id = new.guest_id then
    raise exception 'driver_cannot_join' using errcode = 'P0001';
  end if;
  select count(*) into taken from public.car_passengers where car_id = new.car_id;
  if taken >= car.seats then
    raise exception 'car_full' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger check_car_seats before insert on public.car_passengers
  for each row execute function private.check_car_seats();

create function private.check_car_resize() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.seats < (select count(*) from public.car_passengers where car_id = new.id) then
    raise exception 'too_many_passengers' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger check_car_resize before update of seats on public.cars
  for each row execute function private.check_car_resize();

-- ============================================================
-- 7. Sleeping
-- ============================================================

create table public.sleeping_places (
  id               uuid primary key default gen_random_uuid(),
  host_id          uuid not null references public.guests (id) on delete cascade,
  name             text not null check (char_length(btrim(name)) > 0),
  kind             text not null check (kind in ('tent', 'van', 'room', 'other')),
  capacity         smallint not null check (capacity between 1 and 60), -- host included
  host_sleeps_here boolean not null default true -- false when an admin adds a room for others
);

create table public.sleeping_guests (
  place_id uuid not null references public.sleeping_places (id) on delete cascade,
  guest_id uuid not null references public.guests (id) on delete cascade,
  primary key (place_id, guest_id)
);

create function private.check_sleeping_capacity() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare places integer; taken integer;
begin
  select capacity into places from public.sleeping_places where id = new.place_id for update;
  select count(*) into taken from public.sleeping_guests where place_id = new.place_id;
  if taken >= places then
    raise exception 'place_full' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger check_sleeping_capacity before insert on public.sleeping_guests
  for each row execute function private.check_sleeping_capacity();

create function private.check_sleeping_resize() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.capacity < (select count(*) from public.sleeping_guests where place_id = new.id) then
    raise exception 'too_many_guests' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger check_sleeping_resize before update of capacity on public.sleeping_places
  for each row execute function private.check_sleeping_resize();

create function private.place_host() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.host_sleeps_here then
    insert into public.sleeping_guests (place_id, guest_id) values (new.id, new.host_id);
  end if;
  return new;
end $$;
create trigger place_host after insert on public.sleeping_places
  for each row execute function private.place_host();

-- ============================================================
-- 8. Scores, tournament and bingo
-- ============================================================

create table public.teams (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) > 0),
  color      text not null check (color in
             ('red', 'pink', 'yellow', 'white', 'blue', 'green', 'purple', 'orange')),
  emoji      text not null default '',
  sort_order integer not null default 0
);

create table public.score_categories (
  id            uuid primary key default gen_random_uuid(),
  label         text not null check (char_length(btrim(label)) > 0),
  emoji         text not null default '',
  point_presets integer[] not null default '{1,2,5}',
  sort_order    integer not null default 0
);

create table public.score_entries (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams (id) on delete cascade,
  category_id uuid not null references public.score_categories (id) on delete restrict,
  points      integer not null,
  description text,
  added_by    uuid references public.guests (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table public.tournament_pairs (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) > 0),
  team_id    uuid not null references public.teams (id) on delete cascade,
  pool       text check (pool ~ '^[A-H]$'),
  created_at timestamptz not null default now()
);

create table public.tournament_matches (
  id         uuid primary key default gen_random_uuid(),
  pair1_id   uuid not null references public.tournament_pairs (id) on delete cascade,
  pair2_id   uuid not null references public.tournament_pairs (id) on delete cascade,
  score1     integer not null default 0 check (score1 >= 0),
  score2     integer not null default 0 check (score2 >= 0),
  round      text not null check (round in ('pool', 'quarter', 'semi', 'final')),
  pool       text check (pool ~ '^[A-H]$'),
  completed  boolean not null default false,
  created_at timestamptz not null default now(),
  check (pair1_id <> pair2_id),
  -- a knockout match needs a winner
  check (not completed or round = 'pool' or score1 <> score2)
);

create table public.bingo_squares (
  position   smallint primary key check (position between 0 and 24),
  label      text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard', 'hardcore')),
  is_center  boolean not null default false
);

-- ============================================================
-- 9. Site map
-- ============================================================

-- x and y are fractions of the image size, so pins survive a new image size.
create table public.map_pins (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) > 0),
  emoji       text not null default '📍',
  x           double precision not null check (x between 0 and 1),
  y           double precision not null check (y between 0 and 1),
  color       text not null default '#F4A7B9' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  highlighted boolean not null default false
);

-- ============================================================
-- 10. Indexes for lookups by person or parent
-- ============================================================

create index on public.announcement_reactions (guest_id);
create index on public.cars (driver_id);
create index on public.car_passengers (guest_id);
create index on public.bikes (rider_id);
create index on public.sleeping_places (host_id);
create index on public.sleeping_guests (guest_id);
create index on public.score_entries (team_id);
create index on public.score_entries (category_id);
create index on public.score_entries (added_by);
create index on public.tournament_pairs (team_id);
create index on public.tournament_matches (pair1_id);
create index on public.tournament_matches (pair2_id);

-- ============================================================
-- 11. Permissions: signed-out visitors get nothing at all
-- ============================================================

revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.join_weekend(text, text) to authenticated;
grant execute on function public.lineup() to authenticated;

revoke all on schema private from public;
revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.is_guest(), private.is_admin(), private.can_see(text)
  to authenticated;

-- ============================================================
-- 12. Access rules
-- ============================================================

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;

  -- Every guest can read these.
  foreach t in array array['guests', 'admins', 'attendance', 'visibility', 'announcements',
    'announcement_reactions', 'cars', 'car_passengers', 'bikes', 'sleeping_places',
    'sleeping_guests', 'teams', 'score_categories', 'map_pins'] loop
    execute format('create policy "guests read" on public.%I for select to authenticated
      using ((select private.is_guest()))', t);
  end loop;

  -- Only admins can change these.
  foreach t in array array['announcements', 'artists', 'schedule_items', 'teams',
    'score_categories', 'score_entries', 'tournament_pairs', 'tournament_matches',
    'bingo_squares', 'map_pins'] loop
    execute format('create policy "admins manage" on public.%I for all to authenticated
      using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;

  -- Readable by guests only while an admin keeps the Scores page open.
  foreach t in array array['score_entries', 'tournament_pairs', 'tournament_matches',
    'bingo_squares'] loop
    execute format('create policy "guests read when open" on public.%I for select
      to authenticated using ((select private.can_see(''scores'')))', t);
  end loop;
end $$;

create policy "guests read when open" on public.schedule_items for select to authenticated
  using ((select private.can_see('planning')));

create policy "admins open and close" on public.visibility for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- guests: rows are created only by join_weekend()
create policy "edit own profile" on public.guests for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "leave or be removed" on public.guests for delete to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "set own attendance" on public.attendance for insert to authenticated
  with check (guest_id = (select auth.uid()));
create policy "clear own attendance" on public.attendance for delete to authenticated
  using (guest_id = (select auth.uid()));

create policy "react as yourself" on public.announcement_reactions for insert to authenticated
  with check (guest_id = (select auth.uid()));
create policy "remove own reaction" on public.announcement_reactions for delete to authenticated
  using (guest_id = (select auth.uid()));

-- cars
create policy "drivers add their car" on public.cars for insert to authenticated
  with check (driver_id = (select auth.uid()));
create policy "driver or admin edits" on public.cars for update to authenticated
  using (driver_id = (select auth.uid()) or (select private.is_admin()))
  with check (driver_id = (select auth.uid()) or (select private.is_admin()));
create policy "driver or admin deletes" on public.cars for delete to authenticated
  using (driver_id = (select auth.uid()) or (select private.is_admin()));

create policy "join as yourself" on public.car_passengers for insert to authenticated
  with check (guest_id = (select auth.uid()));
create policy "leave or be removed" on public.car_passengers for delete to authenticated
  using (
    guest_id = (select auth.uid())
    or (select private.is_admin())
    or exists (select 1 from public.cars c
               where c.id = car_id and c.driver_id = (select auth.uid()))
  );

-- bikes
create policy "riders add their bike" on public.bikes for insert to authenticated
  with check (rider_id = (select auth.uid()));
create policy "rider or admin edits" on public.bikes for update to authenticated
  using (rider_id = (select auth.uid()) or (select private.is_admin()))
  with check (rider_id = (select auth.uid()) or (select private.is_admin()));
create policy "rider or admin deletes" on public.bikes for delete to authenticated
  using (rider_id = (select auth.uid()) or (select private.is_admin()));

-- sleeping: only admins can create rooms or turn something into a room
create policy "hosts add their place" on public.sleeping_places for insert to authenticated
  with check (host_id = (select auth.uid())
              and (kind <> 'room' or (select private.is_admin())));
create policy "host or admin edits" on public.sleeping_places for update to authenticated
  using (host_id = (select auth.uid()) or (select private.is_admin()))
  with check ((host_id = (select auth.uid()) and kind <> 'room')
              or (select private.is_admin()));
create policy "host or admin deletes" on public.sleeping_places for delete to authenticated
  using (host_id = (select auth.uid()) or (select private.is_admin()));

create policy "join as yourself" on public.sleeping_guests for insert to authenticated
  with check (guest_id = (select auth.uid()));
create policy "leave or be removed" on public.sleeping_guests for delete to authenticated
  using (
    guest_id = (select auth.uid())
    or (select private.is_admin())
    or exists (select 1 from public.sleeping_places p
               where p.id = place_id and p.host_id = (select auth.uid()))
  );

-- ============================================================
-- 13. Photos (artists and site map). Files must get random names, because
--     anyone who has a file's link can open it.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']);

create policy "admins manage photos" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (select private.is_admin()))
  with check (bucket_id = 'photos' and (select private.is_admin()));

-- ============================================================
-- 14. Live updates
-- ============================================================

alter publication supabase_realtime add table
  public.announcements, public.announcement_reactions, public.guests, public.attendance,
  public.cars, public.car_passengers, public.score_entries, public.visibility;

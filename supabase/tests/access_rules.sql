-- Checks who can read and change what. Changes nothing: it rolls back at the end.
-- Run against a LOCAL database only:
--   psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/access_rules.sql
begin;

create schema t;
grant usage on schema t to anon, authenticated;

create function t.act_as(who uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', who)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function t.signed_out() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end $$;
-- a query returns exactly n rows, or a change touches exactly n rows
create function t.rows(label text, n int, q text) returns void language plpgsql as $$
declare got int;
begin
  execute q; get diagnostics got = row_count;
  if got <> n then raise exception 'FAILED: % (expected %, got %)', label, n, got; end if;
  raise notice 'ok  %', label;
end $$;
create function t.fails(label text, expected text, q text) returns void language plpgsql as $$
begin
  begin execute q;
  exception when others then
    if sqlerrm not ilike '%' || expected || '%' then
      raise exception 'FAILED: % (wrong error: %)', label, sqlerrm; end if;
    raise notice 'ok  %', label; return;
  end;
  raise exception 'FAILED: % (it was allowed)', label;
end $$;
create function t.yes(label text, v boolean) returns void language plpgsql as $$
begin
  if v is not true then raise exception 'FAILED: %', label; end if;
  raise notice 'ok  %', label;
end $$;

-- a = admin, b and c = guests, d = signed up without the invite code
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'bea@example.com'),
  ('00000000-0000-0000-0000-00000000000c', 'cleo@example.com'),
  ('00000000-0000-0000-0000-00000000000d', 'stranger@example.com');

-- ---------- invite code ----------
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.yes('nobody can join before a code is set', not public.join_weekend('', 'Alex'));
reset role;
select t.fails('short invite codes are refused', 'at least 10', $$select private.set_invite_code('short')$$);
select private.set_invite_code('sunny-meadow-42');
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.yes('right code lets you in', public.join_weekend(' sunny-meadow-42 ', 'Alex'));
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.yes('guest b joins', public.join_weekend('sunny-meadow-42', 'Bea'));
select t.act_as('00000000-0000-0000-0000-00000000000c');
select t.yes('guest c joins', public.join_weekend('sunny-meadow-42', 'Cleo'));
select t.act_as('00000000-0000-0000-0000-00000000000d');
select t.yes('wrong code is refused', not public.join_weekend('wrong-code-123', 'Dan'));
reset role;
select private.make_admin('ADMIN@example.com');
select t.fails('a non-guest cannot be made admin', 'Sign up', $$select private.make_admin('stranger@example.com')$$);

insert into public.announcements (id, message) values ('10000000-0000-0000-0000-000000000001', 'Hello');
insert into public.artists (name, photo_path, revealed, display_order) values ('DJ Open', 'x.png', true, 1), ('DJ Secret', 'y.png', false, 2);
insert into public.schedule_items (day_index, activity) values (0, 'Opening');
insert into public.teams (id, name, color) values ('20000000-0000-0000-0000-000000000001', 'Reds', 'red');
insert into public.score_categories (id, label) values ('30000000-0000-0000-0000-000000000001', 'Quiz');
insert into public.score_entries (team_id, category_id, points) values ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 5);

-- ---------- signed-out visitor: nothing, on every table ----------
do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    perform t.signed_out();
    perform t.fails('signed out cannot read ' || r.tablename, 'permission denied', 'select 1 from public.' || r.tablename);
    perform set_config('role', 'none', true);
    perform t.yes('rules are switched on for ' || r.tablename,
      (select relrowsecurity from pg_class where oid = ('public.' || r.tablename)::regclass));
  end loop;
end $$;
select t.signed_out();
select t.fails('signed out cannot join', 'permission denied', $$select public.join_weekend('sunny-meadow-42', 'X')$$);
select t.fails('signed out cannot read the line-up', 'permission denied', $$select * from public.lineup()$$);

-- ---------- account without the code: sees no rows, on every table ----------
reset role;
do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    perform t.act_as('00000000-0000-0000-0000-00000000000d');
    perform t.rows('without a code, no rows from ' || r.tablename, 0, 'select 1 from public.' || r.tablename);
    perform set_config('role', 'none', true);
  end loop;
end $$;
select t.act_as('00000000-0000-0000-0000-00000000000d');
select t.rows('without a code, empty line-up', 0, 'select * from public.lineup()');
select t.fails('cannot create a guest row directly', 'row-level security', $$insert into public.guests (id, name) values ('00000000-0000-0000-0000-00000000000d', 'Dan')$$);
select t.fails('cannot add a car', 'violates', $$insert into public.cars (driver_id, seats, address, departs_at) values ('00000000-0000-0000-0000-00000000000d', 3, 'Paris', now())$$);

-- ---------- guest ----------
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.rows('guest sees the guest list', 3, 'select * from public.guests');
select t.rows('guest edits own profile', 1, $$update public.guests set diets = '{no-pork}' where id = auth.uid()$$);
select t.rows('guest cannot edit someone else', 0, $$update public.guests set name = 'Hacked' where name = 'Cleo'$$);
select t.rows('guest cannot remove someone else', 0, $$delete from public.guests where name = 'Cleo'$$);
select t.fails('guest cannot make themselves admin', 'row-level security', $$insert into public.admins (guest_id) values (auth.uid())$$);
select t.fails('guest cannot call make_admin', 'permission denied', $$select private.make_admin('bea@example.com')$$);
select t.fails('guest cannot read the invite code', 'permission denied', $$select * from private.invite$$);
select t.rows('guest sets attendance', 1, $$insert into public.attendance values (auth.uid(), 'friday-evening')$$);
select t.fails('guest cannot set attendance for others', 'row-level security', $$insert into public.attendance values ('00000000-0000-0000-0000-00000000000c', 'friday-evening')$$);
select t.fails('guest cannot post news', 'row-level security', $$insert into public.announcements (message) values ('spam')$$);
select t.rows('guest cannot edit news', 0, $$update public.announcements set message = 'spam'$$);
select t.rows('guest reacts', 1, $$insert into public.announcement_reactions values ('10000000-0000-0000-0000-000000000001', auth.uid(), '🎉')$$);
select t.fails('same reaction counts once', 'duplicate', $$insert into public.announcement_reactions values ('10000000-0000-0000-0000-000000000001', auth.uid(), '🎉')$$);
select t.rows('hidden artist shows as an empty card', 1, 'select * from public.lineup() where not revealed and name is null and photo_path is null');
select t.rows('revealed artist shows', 1, $$select * from public.lineup() where name = 'DJ Open'$$);
select t.rows('guest cannot read the artists table', 0, 'select * from public.artists');
select t.rows('planning is hidden at first', 0, 'select * from public.schedule_items');
select t.rows('scores are open at first', 1, 'select * from public.score_entries');
select t.fails('guest cannot add a team', 'row-level security', $$insert into public.teams (name, color) values ('Mine', 'red')$$);
select t.fails('guest cannot add a category', 'row-level security', $$insert into public.score_categories (label) values ('Mine')$$);
select t.fails('guest cannot add a pair', 'row-level security', $$insert into public.tournament_pairs (name, team_id) values ('Mine', '20000000-0000-0000-0000-000000000001')$$);
select t.fails('guest cannot fill the bingo', 'row-level security', $$insert into public.bingo_squares (position, label, difficulty) values (0, 'Mine', 'easy')$$);
select t.rows('guest cannot change points', 0, 'update public.score_entries set points = 99');
select t.rows('guest cannot delete points', 0, 'delete from public.score_entries');
select t.rows('guest cannot rename a team', 0, $$update public.teams set name = 'Mine'$$);
select t.rows('guest sees the teams', 1, 'select * from public.teams');
select t.fails('guest cannot add points', 'row-level security', $$insert into public.score_entries (team_id, category_id, points) values ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 99)$$);
select t.fails('guest cannot add an activity', 'row-level security', $$insert into public.schedule_items (day_index, activity) values (0, 'Mine')$$);
select t.fails('guest cannot add an artist', 'row-level security', $$insert into public.artists (name) values ('Me')$$);
select t.rows('guest cannot reveal an artist', 0, 'update public.artists set revealed = true');
select t.rows('guest cannot delete an artist', 0, 'delete from public.artists');
select t.rows('guest can read that planning is hidden', 1, $$select * from public.visibility where feature = 'planning' and not visible$$);
select t.rows('guest cannot open planning', 0, $$update public.visibility set visible = true$$);

-- ---------- cars ----------
select t.rows('guest adds a one-seat car', 1, $$insert into public.cars (id, driver_id, seats, address, departs_at) values ('40000000-0000-0000-0000-000000000001', auth.uid(), 1, 'Lyon', now())$$);
select t.fails('driver cannot join own car', 'driver_cannot_join', $$insert into public.car_passengers (car_id, guest_id) values ('40000000-0000-0000-0000-000000000001', auth.uid())$$);
select t.act_as('00000000-0000-0000-0000-00000000000c');
select t.rows('another guest joins', 1, $$insert into public.car_passengers (car_id, guest_id) values ('40000000-0000-0000-0000-000000000001', auth.uid())$$);
select t.rows('a passenger cannot edit the car', 0, $$update public.cars set seats = 9$$);
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.fails('a full car refuses more people', 'car_full', $$insert into public.car_passengers (car_id, guest_id) values ('40000000-0000-0000-0000-000000000001', auth.uid())$$);
select t.rows('admin can edit any car', 1, $$update public.cars set seats = 2$$);
select t.rows('admin takes the new seat', 1, $$insert into public.car_passengers (car_id, guest_id) values ('40000000-0000-0000-0000-000000000001', auth.uid())$$);
select t.fails('seats cannot drop below passengers', 'too_many_passengers', $$update public.cars set seats = 1$$);
select t.rows('admin can remove a passenger', 1, $$delete from public.car_passengers where guest_id <> auth.uid()$$);
select t.act_as('00000000-0000-0000-0000-00000000000c');
select t.rows('a guest cannot remove a passenger', 0, 'delete from public.car_passengers');
select t.fails('a guest cannot seat someone else', 'row-level security', $$insert into public.car_passengers (car_id, guest_id) values ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000d')$$);
select t.fails('a guest cannot add a car for someone else', 'row-level security', $$insert into public.cars (driver_id, seats, address, departs_at) values ('00000000-0000-0000-0000-00000000000b', 3, 'Paris', now())$$);
select t.rows('a guest cannot delete a car', 0, 'delete from public.cars');
select t.fails('nobody can join a car that is gone', 'foreign key', $$insert into public.car_passengers (car_id, guest_id) values ('40000000-0000-0000-0000-00000000ffff', auth.uid())$$);
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.fails('a driver cannot hand their car to someone else', 'row-level security', $$update public.cars set driver_id = '00000000-0000-0000-0000-00000000000c'$$);
select t.rows('the driver can remove a passenger', 1, 'delete from public.car_passengers');

-- ---------- bikes ----------
select t.rows('guest adds a bike', 1, $$insert into public.bikes (rider_id, address) values (auth.uid(), 'Vierzon')$$);
select t.rows('rider edits their bike', 1, $$update public.bikes set bike_model = 'Tandem'$$);
select t.act_as('00000000-0000-0000-0000-00000000000c');
select t.rows('guests see the bikes', 1, 'select * from public.bikes');
select t.rows('a guest cannot edit a bike', 0, $$update public.bikes set note = 'mine'$$);
select t.rows('a guest cannot delete a bike', 0, 'delete from public.bikes');
select t.fails('a guest cannot add a bike for someone else', 'row-level security', $$insert into public.bikes (rider_id) values ('00000000-0000-0000-0000-00000000000b')$$);
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.rows('admin can delete a bike', 1, 'delete from public.bikes');

-- ---------- live updates ----------
reset role;
select t.rows('journeys, beds, points and matches reach every screen', 8, $$select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename in ('cars', 'car_passengers', 'bikes', 'sleeping_places', 'sleeping_guests', 'score_entries', 'tournament_pairs', 'tournament_matches')$$);
select t.rows('hidden artists are never broadcast', 0, $$select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'artists'$$);

-- ---------- sleeping ----------
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.rows('guest adds a tent for two', 1, $$insert into public.sleeping_places (id, host_id, name, kind, capacity) values ('50000000-0000-0000-0000-000000000001', auth.uid(), 'Blue tent', 'tent', 2)$$);
select t.rows('the host is placed in it', 1, $$select * from public.sleeping_guests where guest_id = auth.uid()$$);
select t.fails('guest cannot add a room', 'row-level security', $$insert into public.sleeping_places (host_id, name, kind, capacity) values (auth.uid(), 'Suite', 'room', 2)$$);
select t.fails('guest cannot turn a tent into a room', 'row-level security', $$update public.sleeping_places set kind = 'room'$$);
select t.act_as('00000000-0000-0000-0000-00000000000c');
select t.rows('second person fits', 1, $$insert into public.sleeping_guests values ('50000000-0000-0000-0000-000000000001', auth.uid())$$);
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.fails('third person does not', 'place_full', $$insert into public.sleeping_guests values ('50000000-0000-0000-0000-000000000001', auth.uid())$$);
select t.rows('admin adds a room for others', 1, $$insert into public.sleeping_places (id, host_id, name, kind, capacity, host_sleeps_here) values ('50000000-0000-0000-0000-000000000002', auth.uid(), 'Room 1', 'room', 2, false)$$);
select t.rows('admin is not placed in that room', 0, $$select * from public.sleeping_guests where place_id = '50000000-0000-0000-0000-000000000002'$$);
select t.act_as('00000000-0000-0000-0000-00000000000c');
select t.rows('a guest cannot edit a place', 0, $$update public.sleeping_places set name = 'mine'$$);
select t.rows('a guest cannot delete a place', 0, 'delete from public.sleeping_places');
select t.rows('a guest cannot remove someone', 0, 'delete from public.sleeping_guests where guest_id <> auth.uid()');
select t.fails('a guest cannot place someone else', 'row-level security', $$insert into public.sleeping_guests values ('50000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a')$$);
select t.fails('a guest cannot add a place for someone else', 'row-level security', $$insert into public.sleeping_places (host_id, name, kind, capacity) values ('00000000-0000-0000-0000-00000000000b', 'Tent', 'tent', 2)$$);
select t.rows('a guest moves: takes the new bed', 1, $$insert into public.sleeping_guests values ('50000000-0000-0000-0000-000000000002', auth.uid())$$);
select t.rows('a guest moves: leaves the old one', 1, $$delete from public.sleeping_guests where guest_id = auth.uid() and place_id <> '50000000-0000-0000-0000-000000000002'$$);
select t.rows('a guest moves back', 1, $$insert into public.sleeping_guests values ('50000000-0000-0000-0000-000000000001', auth.uid())$$);
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.fails('a place cannot be smaller than its guests', 'too_many_guests', $$update public.sleeping_places set capacity = 1 where host_id = auth.uid()$$);
select t.rows('the host can remove a guest', 1, $$delete from public.sleeping_guests where guest_id = '00000000-0000-0000-0000-00000000000c' and place_id = '50000000-0000-0000-0000-000000000001'$$);
select t.fails('a host cannot hand their place to someone else', 'row-level security', $$update public.sleeping_places set host_id = '00000000-0000-0000-0000-00000000000c' where host_id = auth.uid()$$);
select t.act_as('00000000-0000-0000-0000-00000000000a');

-- ---------- admin ----------
select t.rows('admin sees hidden artists', 1, $$select * from public.lineup() where name = 'DJ Secret'$$);
select t.rows('admin sees hidden planning', 1, 'select * from public.schedule_items');
select t.rows('admin changes the order', 2, 'update public.artists set display_order = 3 - display_order');
select t.rows('the new order is followed', 1, $$select * from (select name from public.lineup() limit 1) first where name = 'DJ Secret'$$);
select t.rows('admin adds an artist', 1, $$insert into public.artists (name, display_order) values ('DJ New', 3)$$);
select t.rows('admin deletes an artist', 1, $$delete from public.artists where name = 'DJ New'$$);
select t.rows('admin adds an activity', 1, $$insert into public.schedule_items (day_index, time_label, activity) values (3, '12h', 'Brunch')$$);
select t.rows('admin edits an activity', 1, $$update public.schedule_items set activity = 'Last brunch' where day_index = 3$$);
select t.rows('admin deletes an activity', 1, 'delete from public.schedule_items where day_index = 3');
select t.rows('admin opens planning, closes scores', 2, 'update public.visibility set visible = not visible');
select t.rows('admin adds a team', 1, $$insert into public.teams (name, color) values ('Blues', 'blue')$$);
insert into public.tournament_pairs (id, name, team_id) values
  ('60000000-0000-0000-0000-000000000001', 'A', '20000000-0000-0000-0000-000000000001'),
  ('60000000-0000-0000-0000-000000000002', 'B', '20000000-0000-0000-0000-000000000001');
select t.fails('a knockout match cannot be a draw', 'check constraint', $$insert into public.tournament_matches (pair1_id, pair2_id, round, completed) values ('60000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000002', 'final', true)$$);
select t.rows('admin plans a match', 1, $$insert into public.tournament_matches (pair1_id, pair2_id, round, pool) values ('60000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000002', 'pool', 'A')$$);
select t.rows('admin saves a draw in a pool', 1, 'update public.tournament_matches set score1 = 8, score2 = 8, completed = true');
select t.rows('admin gives a penalty', 1, $$insert into public.score_entries (team_id, category_id, points, added_by) values ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', -2, auth.uid())$$);
-- The app recognises this message: see LINKED_ROW in lib/data/supabase/source.ts
select t.fails('a category with points stays', 'update or delete on table', 'delete from public.score_categories');
select t.rows('admin fills a bingo square', 1, $$insert into public.bingo_squares (position, label, difficulty) values (0, 'Sing', 'easy') on conflict (position) do update set label = excluded.label$$);
select t.rows('admin changes the same square', 1, $$insert into public.bingo_squares (position, label, difficulty) values (0, 'Dance', 'hard') on conflict (position) do update set label = excluded.label$$);
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.rows('planning is now open to guests', 1, 'select * from public.schedule_items');
select t.rows('scores are now closed to guests', 0, 'select * from public.score_entries');
select t.rows('pairs are closed too', 0, 'select * from public.tournament_pairs');
select t.rows('matches are closed too', 0, 'select * from public.tournament_matches');
select t.rows('bingo is closed too', 0, 'select * from public.bingo_squares');
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.rows('admin deletes a pair that has played', 1, $$delete from public.tournament_pairs where name = 'A'$$);
select t.rows('its match goes with it', 0, 'select * from public.tournament_matches');
select t.rows('admin deletes a team', 1, $$delete from public.teams where name = 'Reds'$$);
select t.rows('its points go with it', 0, 'select * from public.score_entries');
select t.rows('a category without points can go', 1, 'delete from public.score_categories');
select t.act_as('00000000-0000-0000-0000-00000000000b');

-- ---------- photos ----------
select t.fails('guest cannot upload photos', 'row-level security', $$insert into storage.objects (bucket_id, name) values ('photos', 'x.png')$$);
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.rows('admin can upload photos', 1, $$insert into storage.objects (bucket_id, name) values ('photos', 'x.png')$$);

-- ---------- site map ----------
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.fails('guest cannot choose the site map', 'row-level security', $$insert into public.site_map (picture_path, width, height) values ('site-map/x.webp', 4, 3)$$);
select t.fails('guest cannot add a pin', 'row-level security', $$insert into public.map_pins (name, x, y) values ('Bar', 0.5, 0.5)$$);
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.rows('admin chooses the site map', 1, $$insert into public.site_map (only_row, picture_path, width, height) values (true, 'site-map/x.webp', 4, 3) on conflict (only_row) do update set picture_path = excluded.picture_path, width = excluded.width, height = excluded.height$$);
select t.rows('admin changes it', 1, $$insert into public.site_map (only_row, picture_path, width, height) values (true, 'site-map/y.webp', 8, 6) on conflict (only_row) do update set picture_path = excluded.picture_path, width = excluded.width, height = excluded.height$$);
select t.fails('there is only one site map', 'violates check constraint', $$insert into public.site_map (only_row, picture_path, width, height) values (false, 'site-map/z.webp', 4, 3)$$);
select t.rows('admin adds a pin', 1, $$insert into public.map_pins (name, x, y) values ('Bar', 0.5, 1)$$);
select t.fails('a pin stays on the picture', 'violates check constraint', $$insert into public.map_pins (name, x, y) values ('Bar', 0.5, 1.1)$$);
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.rows('guests see the site map', 1, $$select * from public.site_map where picture_path = 'site-map/y.webp'$$);
select t.rows('guests see the pins', 1, 'select * from public.map_pins');
select t.rows('guest cannot change the site map', 0, $$update public.site_map set picture_path = 'bad'$$);
select t.rows('guest cannot remove the site map', 0, 'delete from public.site_map');
select t.rows('guest cannot move a pin', 0, 'update public.map_pins set x = 0');
select t.rows('guest cannot delete a pin', 0, 'delete from public.map_pins');
select t.act_as('00000000-0000-0000-0000-00000000000d');
select t.rows('a stranger does not see the site map', 0, 'select * from public.site_map');
select t.rows('a stranger does not see the pins', 0, 'select * from public.map_pins');
select t.signed_out();
select t.fails('nothing without an account', 'permission denied', 'select * from public.site_map');
reset role;
select t.rows('the site map reaches every screen', 2, $$select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename in ('site_map', 'map_pins')$$);
select t.act_as('00000000-0000-0000-0000-00000000000a');
select t.rows('admin removes a pin', 1, 'delete from public.map_pins');
select t.rows('admin removes the picture', 1, 'delete from public.site_map');

-- ---------- leaving ----------
select t.act_as('00000000-0000-0000-0000-00000000000b');
select t.rows('guest can leave', 1, 'delete from public.guests where id = auth.uid()');
reset role;
select t.rows('their car goes with them', 0, 'select * from public.cars');
select t.rows('their reactions go with them', 0, 'select * from public.announcement_reactions');
delete from auth.users where email = 'cleo@example.com';
select t.rows('deleting an account deletes the guest', 0, $$select * from public.guests where name = 'Cleo'$$);

rollback;

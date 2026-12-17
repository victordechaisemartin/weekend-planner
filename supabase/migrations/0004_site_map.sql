-- The picture of the venue, chosen by an admin. Its pins are already in
-- map_pins. Run this once, after 0003_live_tournament.sql.

create table public.site_map (
  only_row     boolean primary key default true check (only_row),
  picture_path text not null check (char_length(picture_path) > 0),
  width        integer not null check (width between 1 and 10000),
  height       integer not null check (height between 1 and 10000)
);

revoke all on public.site_map from anon, authenticated;
grant select, insert, update, delete on public.site_map to authenticated;
grant all on public.site_map to service_role;

alter table public.site_map enable row level security;
create policy "guests read" on public.site_map for select to authenticated
  using ((select private.is_guest()));
create policy "admins manage" on public.site_map for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

alter publication supabase_realtime add table public.site_map, public.map_pins;

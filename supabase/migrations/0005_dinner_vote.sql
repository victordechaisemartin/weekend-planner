-- Dinner vote: one question with 2–5 options, one vote per guest.
-- Run after 0004_site_map.sql.

create table public.dinner_vote (
  id         uuid primary key default gen_random_uuid(),
  question   text not null check (char_length(btrim(question)) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.dinner_option (
  id       uuid primary key default gen_random_uuid(),
  vote_id  uuid not null references public.dinner_vote (id) on delete cascade,
  label    text not null check (char_length(btrim(label)) between 1 and 60),
  position smallint not null check (position between 0 and 4)
);

create table public.dinner_ballot (
  id        uuid primary key default gen_random_uuid(),
  vote_id   uuid not null references public.dinner_vote (id) on delete cascade,
  option_id uuid not null references public.dinner_option (id) on delete cascade,
  guest_id  uuid not null references public.guests (id) on delete cascade,
  unique (vote_id, guest_id)   -- one vote per guest per question
);

-- ---- permissions ----

revoke all on public.dinner_vote   from anon, authenticated;
revoke all on public.dinner_option from anon, authenticated;
revoke all on public.dinner_ballot from anon, authenticated;

grant select, insert, update, delete on public.dinner_vote   to authenticated;
grant select, insert, update, delete on public.dinner_option to authenticated;
grant select, insert, update, delete on public.dinner_ballot to authenticated;

grant all on public.dinner_vote   to service_role;
grant all on public.dinner_option to service_role;
grant all on public.dinner_ballot to service_role;

alter table public.dinner_vote   enable row level security;
alter table public.dinner_option enable row level security;
alter table public.dinner_ballot enable row level security;

-- guests read everything
create policy "guests read dinner_vote" on public.dinner_vote for select to authenticated
  using ((select private.is_guest()));
create policy "guests read dinner_option" on public.dinner_option for select to authenticated
  using ((select private.is_guest()));
create policy "guests read dinner_ballot" on public.dinner_ballot for select to authenticated
  using ((select private.is_guest()));

-- admins manage the vote and its options
create policy "admins manage dinner_vote" on public.dinner_vote for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins manage dinner_option" on public.dinner_option for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- guests cast and change their own ballot
create policy "guests vote" on public.dinner_ballot for insert to authenticated
  with check ((select private.is_guest()) and guest_id = auth.uid());
create policy "guests change vote" on public.dinner_ballot for update to authenticated
  using (guest_id = auth.uid()) with check (guest_id = auth.uid());
create policy "guests delete vote" on public.dinner_ballot for delete to authenticated
  using (guest_id = auth.uid());

-- ---- realtime ----
alter publication supabase_realtime add table public.dinner_vote, public.dinner_option, public.dinner_ballot;

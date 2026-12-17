-- Tournament results appear on everyone's screen as soon as they are saved,
-- like points already do. Run this once, after 0002_live_travel.sql.

alter publication supabase_realtime add table
  public.tournament_pairs, public.tournament_matches;

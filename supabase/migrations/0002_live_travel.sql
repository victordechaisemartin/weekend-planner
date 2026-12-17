-- Bikes and sleeping places appear on everyone's screen as soon as they change,
-- like cars already do. Run this once, after 0001_initial.sql.

alter publication supabase_realtime add table
  public.bikes, public.sleeping_places, public.sleeping_guests;

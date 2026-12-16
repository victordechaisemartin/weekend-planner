# Weekend planner

Template app to organise a weekend with friends. Anyone can copy this repository, so nothing in it
may be specific to one real event.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 3, Supabase, Leaflet.

## Where things live

- `weekend.config.ts`: the event's name, dates, place. Checked by `lib/weekend.ts`.
- `lib/example/`: fictional content (planning, bingo, map pins). Moves to the database later.
- `lib/diets.ts`: the one list of diets.
- `proxy.ts`: redirects signed-out visitors. Security is in the database rules, not here.
- `supabase/migrations/`: the database. Never edit a migration that has been released; add one.
- `supabase/tests/`: access tests. Add one for every new rule.

## Known gap

The pages still query the old tables (`users`, `djs`, `tents`, `bp_duos`...). The migration creates
the new ones (`guests`, `artists`, `sleeping_places`, `tournament_pairs`...). Pages are converted one
feature at a time, through a data layer with a demo version and a Supabase version.

## Rules

- Run `npm run check` after every change.
- One feature at a time. Do not touch files the task does not need.
- Use the shared components in `components/ui`.
- Mobile first.
- No real names, addresses or photos of people, even in examples.

## Design

- Cream `#FFF8F0`, pink `#F4A7B9`, lavender `#C9B8E8`, mint `#B8E4D8`, charcoal `#2D2D2D`
- Event name: `EventTitle` component (Lilita One, white with a charcoal outline)
- Pill-shaped buttons, soft rounded cards, gentle shadows

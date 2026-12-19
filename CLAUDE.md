# Weekend planner

Template app to organise a weekend with friends. Anyone can copy this repository, so nothing in it
may be specific to one real event.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 3, Supabase, Leaflet.

## Where things live

- `weekend.config.ts`: the event's language, name, dates, moments, pages, place. Checked by `lib/weekend.ts`.
- `lib/moments.ts`: names the moments after the real days. Their keys count from the first day, so saved
  answers survive a change of date.
- `lib/env.ts`: demo, real or broken, depending on the Supabase keys.
- `lib/data/types.ts`: the `DataSource` contract. Screens import `data` from `@/lib/data` and nothing
  else.
  - `demo/source.ts`: runs in the browser on `lib/example/weekend.ts`.
  - `supabase/source.ts`: runs on Supabase.
  - `hooks.ts`: `useLive` loads and follows a value, `useSession` says who is there.
- `lib/i18n/`: every word on screen, in `fr.ts` and `en.ts`. No text in components.
- `lib/routes.ts`: which pages are on with these settings (`isOn`), and who is sent where.
- `components/SessionGate.tsx`: in real mode, sends people to sign in, then to the invite code.
- `components/ui/form.tsx`: text fields, choices, levels and switches. `Sheet.tsx` opens a form over the
  page, `ConfirmPanel.tsx` asks before a deletion, `useChanges.tsx` runs changes and reports them.
- `lib/when.ts`: departure times are typed and shown on the clock of the event's time zone.
- `lib/geocode.ts`: finds an address once, when it is saved. Never look one up to draw the map.
- `lib/scores.ts` and `lib/tournament.ts`: ranking and pool standings, tested on their own.
- `lib/data/games.ts`: types and checks for teams, points, tournament and bingo. Both sources have a
  `games.ts` next to their `source.ts`.
- `lib/data/site-map.ts`: the picture of the venue and its pins, built like the games.
  `lib/site-map-file.ts` draws both into one picture to download.
- `lib/guests.ts` and `lib/useGuests.ts`: everyone with their journey and bed, for the dashboard and the
  guest list.
- `lib/schedule.ts`: puts activities in order from hours as people write them ("18h", "1pm-4pm").
- `lib/photo.ts`: shrinks a picture and drops its hidden details. Every picture goes through it.
- `lib/map-services.ts`: who provides the map and the address search.
- `proxy.ts`: applies `lib/routes.ts`. Security is in the database rules, not here.
- `supabase/migrations/`: the database. Never edit a migration that has been released; add one.
- `supabase/tests/`: access tests. Add one for every new rule.

## Adding a feature

News (`app/announcements`, `app/admin/announcements`) is the model, the profile for forms, and the
sleeping places (`app/sleeping`) for lists that guests fill in together, the line-up (`app/admin/lineup`)
for lists that admins edit.

1. Add the feature to `DataSource`, then to the demo and Supabase sources. The demo must refuse what
   the database refuses.
2. Add its example data. If `DemoState` changes shape, raise `VERSION` in `demo/source.ts`.
3. Put its text in `lib/i18n`, in both languages.
4. Write the page on `useLive`. Show loading, empty and error states, and report failed changes.
5. Add the page to `OPTIONAL_PAGES` in `lib/weekend.ts` and to `pagesOf` in `lib/routes.ts`. Links to it
   from other pages depend on `isOn`.

A change that a database rule forbids returns no error, only zero rows. In the Supabase source, ask
for the changed rows and check that there is one.

## Rules

- Run `npm run check` after every change.
- One feature at a time. Do not touch files the task does not need.
- Use the shared components in `components/ui`.
- Mobile first.
- No real names, addresses or photos of people, even in examples.

## Design

**Lammana direction** (replaces Toybox).

### Palette

| Token | Value | Role |
| --- | --- | --- |
| `blush` | `#F5C3BC` | Page background |
| `cream` | `#FDEBD3` | Background blobs, calm cards |
| `sun` | `#F6C445` | Titles, starbursts, marquee, selected state |
| `tomato` | `#EE5427` | Title bands, extrusions, hard shadows, borders |
| `brick` | `#B8300E` | Small coloured labels, links |
| `ink` | `#3D1C10` | Body text, button borders, bottom bar |
| white | `#FFFFFF` | Buttons at rest, cards |

**Contrast rules:** body text is always ink. Brick only for small text on white or ink, or 24 px+ on sun and blush. Tomato on sun, tomato on blush, and sun on blush are only for huge decorative titles with an extrusion — never for text people must read.

### Typography

One variable font: **Archivo** (wdth 62–125, wght 100–900).

- **Titles (`.extrude`):** width 125, weight 900, uppercase, tight leading, sun fill with a stepped tomato text-shadow extrusion (1 px to 8 px on the diagonal) and a 1 px tomato `-webkit-text-stroke`.
- **Labels outside boxes (`.kicker`):** width 62, weight 700, uppercase, brick on blush.
- **Body:** width 100, weight 500 and 700, ink.

Bagel Fat One, Lilita One and Nunito are removed.

### Layout

- Blush page with 2–3 large cream rounded blobs fixed in the corners (`Blobs` component, `aria-hidden`).
- Sun marquee at the top with tomato text and icons scrolling left (`Marquee` component).
- Full-bleed tomato band for each page header: page title in Display (sun + `.extrude`), subtitle as a Kicker in cream.
- White or cream cards with a 3 px tomato border and a hard tomato shadow (`shadow-sticker`). At most one sun card per screen.
- Starbursts (`Starburst` component) for numbers and main actions.

### Buttons

- **Rest:** white, 3 px ink border, `shadow-btn` (4 px tomato hard shadow).
- **Hover:** translate −2 px, `shadow-btn-hover` (6 px).
- **Press:** bg-sun, translate +3 px, `shadow-sticker-press`, scale 0.97.
- **Selected** (active tab, checked choice): stays sun.
- **Main action:** a tomato Starburst with ink kicker text.
- **Danger:** white + brick border at rest, brick fill on press.

### Shared components

`EventTitle`, `Button`, `Sticker`, `Chip`, icons, and `Mascot` are kept and recoloured. New primitives: `Display` (extruded heading, sizes md/lg/xl), `Kicker` (condensed uppercase label), `Starburst` (SVG burst, fill + optional tomato outline, slot for content), `Marquee` (sun band, scrolling tomato text), `Blobs` (cream background shapes), `Reveal` (spring entrance animation).

### Animations

- Cards enter by rising 16 px with a spring (`Reveal`), staggered 60 ms.
- Starbursts spin once every 40 s, faster on hover.
- Display extrusion animates from 0 to 8 px on first appearance.
- Countdown digits slide up when they change.
- Pages transition with View Transitions (old page slides down, new one rises, 250 ms).
- No gradients, no blur. **Everything stops under `prefers-reduced-motion`.**

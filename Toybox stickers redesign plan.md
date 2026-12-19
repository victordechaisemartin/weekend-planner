# Toybox stickers redesign plan

Dec 17, 2026 · @Victor de Chaisemartin

## Summary

The redesign takes 15 Claude Code steps: 3 to set the foundation (rules, tokens, fonts and icons), 4 to restyle what all screens share, 7 to restyle the screens, and 1 to clean up, plus an optional 16th that builds the mockup’s dinner vote. Each step is one prompt, touches one area, and ends with `npm run check` passing, so you can stop after any step and the app still works.

The target is the Toybox stickers mockup ([relook mockups](https://claude.ai/artifact/9m2L3EhdtFNGmEBvSKj1Uh), Toybox artboard):

- Sky blue page `#BFE3FF`, ink `#1A1A2E` for text, borders and shadows, with flat sticker colours: sun `#FFD23F`, tomato `#D2381C`, violet `#7B5CFF`, white.
- Cards are stickers: 3px ink border, 24 to 28px corners, a hard offset shadow (5px 5px 0 ink, no blur), some tilted by 2 degrees.
- Bagel Fat One for titles, Nunito 600/800 for everything else.
- Hand-drawn SVG icons instead of emoji, and a sleepy-moon mascot on the sleeping page.
- A dark pill-shaped bottom bar, with the active item in sun yellow.
- No gradients, no blur, no pastel glow shadows.

**How to use this plan.** Start each step in a fresh Claude Code session (or `/clear`), paste the prompt under the step, review the diff, run the app on a phone-sized window, then commit. Step 1 writes the new design rules into `CLAUDE.md`, so every later session reads them on its own.

**Before step 1.** Your working tree has uncommitted changes in 10 files (README, dashboard, both data sources, types, i18n, tests, package files). Commit or stash them first, so the redesign diffs stay readable.

## What the app looks like today

The app is Next.js 16 with Tailwind CSS 3, and its whole look comes from a few places, which makes a theme swap realistic. The pastel “flower” theme lives in these spots:

| Where | What it holds today | What changes |
| --- | --- | --- |
| `tailwind.config.ts` | cream, pink, lavender, mint, yellow, charcoal, berry | New palette, shadows, radii, fonts |
| `app/globals.css` | Arial body font, a scroll-in `rise` animation | Nunito body, sticker utility classes |
| `app/layout.tsx`, `app/manifest.ts` | Lilita One font, pink theme colour, cream background | Bagel Fat One and Nunito, sky and ink colours |
| `CLAUDE.md`, Design section | The pastel rules Claude Code follows | The Toybox rules |
| `components/ui/` (15 files) | Pill buttons with pink glow, soft cards, emoji in buttons and lists | Sticker versions of each |
| `components/layout/BottomNav.tsx` | White blurred bar, 7 items with line icons | Dark pill bar |
| `components/features/` (40 files) | Cards with `rounded-3xl bg-white shadow-sm`, coloured left borders | Sticker cards |
| `app/` (22 pages) | Page layouts, headers, empty states | Restyled through the components above |
| `lib/i18n/fr.ts`, `en.ts` | 79 lines with emoji in each language | Emoji taken out of the text |
| `lib/sleeping.ts` | One emoji per kind of bed | One SVG icon per kind |
| `components/features/map/travel-map.css` | Cream Leaflet popups | Sticker popups |

The most used classes are `rounded-full` (60 uses), `rounded-3xl` (40), `bg-white` (37) and `shadow-sm` (33). `PastelButton` is used in 14 files. Emoji appear in 35 component and page files.

**Not in the app yet.** The mockup’s dinner vote has no data behind it today. Step 12 adds it as a real feature, after the redesign, following the recipe in `CLAUDE.md`.

## The steps

Steps 1 to 3 set the foundation, 4 to 7 restyle what every screen shares, 8 to 14 do one area of the app each, and 15 removes the old theme. Step 16, the dinner vote, is optional new work. New colours are added beside the old ones in step 2 and the old ones are only deleted in step 15, so the app keeps building between steps.

### Foundation

**Step 1. Write the Toybox rules into CLAUDE.md**

Files: `CLAUDE.md` (Design section only).

```text
Replace the Design section of CLAUDE.md with the Toybox stickers rules. Palette: sky #BFE3FF page, ink #1A1A2E for text, borders and shadows, sun #FFD23F, tomato #D2381C, violet #7B5CFF, white. Cards are stickers: 3px ink border, 24px corners (28px for the hero), hard shadow 5px 5px 0 ink with no blur, at most a 2 degree tilt and only on decorative cards, never on forms or lists. Titles in Bagel Fat One, everything else in Nunito 600 and 800. Icons are inline SVG with a 3px ink stroke from components/ui/icons.tsx. No emoji in the interface, no gradients, no blur, no coloured glow shadows. White text only on tomato, violet and ink. Pressed buttons move 2px down and right and their shadow shrinks to 2px. Keep every other section of CLAUDE.md as it is. Do not touch code.
```

**Step 2. Add the design tokens**

Files: `tailwind.config.ts`, `app/globals.css`, `app/layout.tsx` (body colours only), `app/manifest.ts`.

```text
Add the Toybox tokens from CLAUDE.md to tailwind.config.ts next to the old pastel colours, without removing the old ones yet: colours sky, ink, sun, tomato, violet; boxShadow sticker (5px 5px 0 #1A1A2E), sticker-lg (6px 6px 0), sticker-press (2px 2px 0); borderWidth 3; borderRadius sticker (24px) and hero (28px). In app/globals.css add a components layer with .sticker (border-3 border-ink rounded-sticker shadow-sticker bg-white), .sticker-tilt-left and .sticker-tilt-right (2 degrees), and .press for the pressed effect. Keep the rise animation and wrap tilts and press motion in prefers-reduced-motion where they move. Switch the body in app/layout.tsx to bg-sky text-ink, and the theme and background colours in layout.tsx and manifest.ts to sky and ink. Run npm run check.
```

**Step 3. Fonts, icons and the sleepy moon**

Files: `app/fonts/` (add Bagel Fat One and Nunito, with their OFL licence files; remove Lilita One), `app/layout.tsx`, `components/ui/EventTitle.tsx`, new `components/ui/icons.tsx`, new `components/ui/Mascot.tsx`, `lib/sleeping.ts`.

```text
Add Bagel Fat One and Nunito (weights 600 and 800) as local fonts in app/fonts with next/font/local, each with its OFL licence file, and remove Lilita One. Expose them as --font-display and --font-body and add display and body to fontFamily in tailwind.config.ts; make Nunito the body font. Update EventTitle to Bagel Fat One in ink, without the white outline. Create components/ui/icons.tsx: small React SVG icons drawn in the sticker style (3px ink stroke, round caps, optional flat fill), all aria-hidden by default: bell, music, trophy, car, bike, train, tent, van, house, bed, map, pin, user, pencil, bin, close, plus, check, chevron. Create components/ui/Mascot.tsx: the sleepy moon from the mockup (sun yellow crescent, closed eyes), with an awake variant, sized by a prop and aria-hidden. In lib/sleeping.ts replace the emoji map with a map to these icons. Run npm run check.
```

### Shared components

**Step 4. Buttons, cards and chips**

Files: `components/ui/PastelButton.tsx` (renamed `Button.tsx`), new `components/ui/Sticker.tsx`, new `components/ui/Chip.tsx`, `Tabs.tsx`, `ManageButtons.tsx`, `ConfirmPanel.tsx`, `Toast.tsx`, `LoadFailed.tsx`, and the import line in the 14 files that use `PastelButton`.

```text
Rename components/ui/PastelButton.tsx to Button.tsx and restyle it as a sticker button: 3px ink border, rounded-full, shadow-sticker, Nunito 800, min height 44px, pressed effect from .press. Variants sun (default), tomato, violet, white, ink; map the old pink, lavender and mint names to sun, violet and white so callers keep working, then update the 14 imports. Create Sticker.tsx (a card: colour prop sun, tomato, violet, white, sky; tilt prop left, right or none; as prop for article, section or div) and Chip.tsx (the small rounded-full label with a 3px border, with an optional tilt, like '2 sleeps!' in the mockup). Restyle Tabs as a row of sticker pills with the active one in sun, ManageButtons with the pencil and bin icons instead of emoji, and ConfirmPanel, Toast and LoadFailed as stickers. Run npm run check.
```

**Step 5. Forms, sheets and people lists**

Files: `components/ui/form.tsx`, `Sheet.tsx`, `PhotoField.tsx`, `NameAndEmoji.tsx`, `PeopleList.tsx`.

```text
Restyle the shared form pieces: fields white with a 3px ink border, 16px corners, 16px text, a violet focus ring; labels in Nunito 800 ink; errors in tomato; choices and switches as sticker pills with the chosen one in sun. Sheet opens as a white sticker from the bottom with an ink backdrop and the close icon. PeopleList shows each person in a round sticker avatar with their initial instead of the flower, and the free place as a dashed ink circle with the plus icon. NameAndEmoji keeps the emoji that guests choose for themselves, since that is their data, but shows it inside the same round avatar. Keep all keyboard and screen reader behaviour. Run npm run check.
```

**Step 6. Bottom bar, page header and banners**

Files: `components/layout/BottomNav.tsx`, `components/ui/PageHeader.tsx`, `components/ui/FlowerDivider.tsx` (replaced by `Divider.tsx`), `components/demo/DemoBanner.tsx`, `components/features/admin/AdminNav.tsx`, `components/features/admin/CountChip.tsx`, `app/admin/layout.tsx`.

```text
Restyle BottomNav as the mockup's dark pill: an ink rounded-full bar floating 12px above the bottom edge with safe-area padding, items in white, the active one on a sun pill in ink. Keep all 7 possible items and their isOn filtering; with 6 or more items show the icon on every item and the label only on the active one, so they fit a 360px screen, and keep the label as an accessible name on all. Use the icons from icons.tsx. PageHeader shows the event name in Bagel Fat One and the page title below, without the emoji. Replace FlowerDivider with a Divider made of a short dashed ink line, and update its users. Restyle DemoBanner, AdminNav and CountChip with sticker pills and chips. Raise the bottom padding of main in app/layout.tsx if the floating bar covers content. Run npm run check.
```

**Step 7. Take emoji out of the text**

Files: `lib/i18n/fr.ts`, `lib/i18n/en.ts`, `lib/i18n/i18n.test.ts` if it checks them, and any component that adds an emoji around a translated string.

```text
Remove every emoji from lib/i18n/fr.ts and lib/i18n/en.ts (79 lines in each), keeping the words and keeping both files in step. Where an emoji carried meaning, such as full or free beds, the component should show an icon from icons.tsx next to the text instead. Then search app and components for emoji written directly in JSX and replace them with icons, except the emoji guests choose for themselves and the emoji fields in weekend.config.ts. Run npm run check.
```

### Screens

Each screen step starts with the same line, so Claude Code only uses what steps 1 to 7 built: “Restyle these files with the Toybox rules in CLAUDE.md, using Button, Sticker, Chip, Divider, icons.tsx and Mascot from components/ui. Change only styling and markup, not data or behaviour. Check loading, empty and error states too. Run npm run check.” Then add the step’s own lines below.

**Step 8. News, the home screen**

Files: `app/announcements/page.tsx`, `components/features/announcements/AnnouncementCard.tsx`, `CountdownBanner.tsx`, `app/admin/announcements/page.tsx`.

```text
Make the top of the news page the mockup's hero: a tomato Sticker with 28px corners and shadow-sticker-lg, the dates in Nunito 800, the event name in Bagel Fat One at about 54px in white, and the tagline under it. CountdownBanner becomes a tilted sun Chip in the top row, like '2 sleeps!', with a white 'Weekend mode' chip beside it during the event. Announcement cards are white Stickers; pinned or newest ones in sun, tilted at most 2 degrees.
```

**Step 9. Travel: cars, bikes and the map**

Files: `app/cars/page.tsx`, `components/features/cars/` (6 files), `app/map/page.tsx`, `components/features/map/` (6 files plus `travel-map.css`), `app/admin/map/page.tsx`.

```text
Car, bike and travel cards become Stickers with their kind shown by an icon (car, bike, train) in a small sun square, like the mockup's 'Choo choo' card, with the departure time in Nunito 800. Free seats use PeopleList as restyled in step 5. In travel-map.css, give Leaflet popups a white background, 3px ink border, 20px corners and a hard ink shadow, and make the map pins ink circles with a sun fill. The map container gets the sticker border. If this step grows too large, do cars first and the map in a second session.
```

**Step 10. Sleeping and the sleepy moon**

Files: `app/sleeping/page.tsx`, `components/features/sleeping/SleepingCard.tsx`, `SleepingForm.tsx`.

```text
At the top of the sleeping page, show a violet Sticker with the Mascot and a title in Bagel Fat One: 'Beds: sorted' with the moon asleep when the person has a bed, the awake moon and a call to pick one when they do not (add both texts to fr.ts and en.ts). SleepingCard becomes a Sticker coloured by kind (tent violet, van sun, room white, other sky) instead of a coloured left border, with the kind's icon from lib/sleeping.ts. The free or full badge is a Chip. The snoring badge uses a small moon icon instead of the emoji.
```

**Step 11. Planning and line-up**

Files: `app/planning/page.tsx`, `components/features/planning/` (3 files), `components/features/lineup/` (2 files), `app/admin/planning/page.tsx`, `app/admin/lineup/page.tsx`, `public/artists/*.svg` (4 flower pictures).

```text
The schedule becomes a column of white Stickers, one per activity, with the time in a sun Chip. PosterHeader and LineupPoster become a tomato poster Sticker with names in Bagel Fat One. Replace the four flower pictures in public/artists with simple sticker-style shapes (star, circle, burst, wave) in the palette, keeping the same file names so saved data still points at them.
```

**Step 12. Scores, tournament and bingo**

Files: `app/scores/page.tsx`, `components/features/scores/` (6 files), `components/features/scores/admin/` (6 files), `app/admin/scores/page.tsx`.

```text
Ranking rows are white Stickers; the first three get sun, white and sky with a trophy icon and their place number in Bagel Fat One. TeamChip becomes a Chip in the team's colour with ink text where the contrast allows it. Tournament pools and the knockout are Stickers with 3px ink lines between matches. Bingo squares are small Stickers that turn sun with a check icon when done.
```

**Step 13. Profile, sign-in, invite and setup**

Files: `app/profile/page.tsx`, `components/features/account/AccountCard.tsx`, `app/auth/page.tsx`, `app/auth/reset/page.tsx`, `app/join/page.tsx`, `app/setup/page.tsx`.

```text
These pages have no bottom bar. Centre a white Sticker on the sky page with the event name in Bagel Fat One above it and the Mascot awake beside the title. Fields and buttons come from form.tsx and Button. Errors stay in tomato and stay linked to their field.
```

**Step 14. Admin pages**

Files: `app/admin/page.tsx`, `app/admin/dashboard/page.tsx`, `app/admin/guests/page.tsx`, `app/admin/presence/page.tsx`.

```text
Dashboard numbers are small Stickers in a 2-column grid, each with an icon and a count in Bagel Fat One. The guest and presence lists are white Stickers with rows separated by 2px ink lines. Tables scroll inside their sticker on a phone.
```

### Clean-up

**Step 15. Remove the old theme**

Files: `tailwind.config.ts`, `app/globals.css`, any file still using an old class, `public/cloud.svg`, `README.md` (screenshots or colour notes, if any).

```text
Remove the old colours (cream, pink, lavender, mint, yellow, charcoal, berry) from tailwind.config.ts, the old pink, lavender and mint aliases from Button, and the drift animation if nothing uses it. Search app, components and lib for those class names, for shadow-sm, shadow-md, shadow-lg, bg-gradient, backdrop-blur and for emoji, and fix every remaining use. Delete public/cloud.svg if nothing uses it. Update the README if it describes the old look. Run npm run check.
```

### Optional new feature

**Step 16. Dinner vote**

Files: `lib/data/types.ts`, `lib/data/demo/source.ts`, `lib/data/supabase/source.ts`, `lib/example/weekend.ts`, `lib/i18n/fr.ts`, `en.ts`, a new migration in `supabase/migrations/`, a new test in `supabase/tests/`, `components/features/announcements/` (new `DinnerVote.tsx`), `app/admin/announcements/page.tsx`.

```text
Add a dinner vote following the 'Adding a feature' recipe in CLAUDE.md: admins create a question with 2 to 5 options, each guest has one vote they can change, everyone sees the counts. Add it to DataSource, both sources, example data (raise VERSION in demo/source.ts), a new Supabase migration with row level security and an access test. Show it on the news page as the mockup's white Sticker with a 'vote' ink chip, options as full-width sticker buttons with the count on the right and the leading option in sun.
```

This is new work with a database change, so keep it out of the redesign branch and do it after step 15.

## Checks after each step

- [ ] `npm run check` passes (secrets, types, lint, tests, build). Your `CLAUDE.md` already asks Claude Code to run it.
- [ ] The changed screens look right at 360px and 390px wide, in demo mode, as a guest and as an admin (the demo banner switches between them).
- [ ] Loading, empty and error states still show on the changed screens.
- [ ] Text contrast is at least 4.5:1. White text only on tomato, violet or ink; ink text on sky, sun and white. The `/a11y-enforcer:contrast` skill in Claude Code checks a pair of colours.
- [ ] Keyboard: Tab reaches every button and field, focus is visible, and the sheet still closes with Escape.
- [ ] With reduced motion on, nothing tilts or moves when pressed.
- [ ] Commit, with one commit per step.

**Done when** no file in `app`, `components` or `lib` uses an old colour class, a soft shadow, a gradient or an emoji outside guest data and `weekend.config.ts`, and every screen matches the mockup’s look.

## Open questions

- `weekend.config.ts` has emoji fields (`emoji`, `lineup.emoji`, `tournament.emoji`) that people who copy the template fill in. The plan stops showing them in the interface but keeps the fields so nobody’s config breaks. Removing them is a separate change.
- The mockup’s bottom bar has 4 items; the app can have up to 7. The plan keeps all 7 with labels only on the active one. Merging pages (for example cars and map into “Trips”) would change navigation and routes, so it is left out.

# Weekend planner

A template app to organise a weekend with friends: news, planning, line-up, carpooling, sleeping
places, maps, scores, a tournament and bingo. Made for phones first.

> **Work in progress.** The screens still expect the database of the app this template comes from,
> so it cannot run a real weekend yet. See [Status](#status).

## Start it on your computer

You need Node.js 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without a database, the app shows a setup page.

## Make it yours

Edit `weekend.config.ts`: name, emoji, dates, place and dress code. The app refuses to start if a
value is wrong, and tells you which one.

Keep private addresses, phone numbers and guest names out of the code, above all if your copy of
this repository is public.

## Checks

```bash
npm run check
```

This looks for secrets, then runs the type check, lint, tests and build. GitHub runs the same checks
on every push, and also tests the database access rules.

## Status

- [x] Clean project on current versions of Next.js and React
- [x] Settings file for the event
- [x] New database structure with access rules and tests
- [ ] Screens connected to the new database
- [ ] Demo mode, without a database
- [ ] French and English
- [ ] Setup guide for a real weekend

## Credits

Logo font: [Lilita One](app/fonts/LilitaOne-LICENSE.txt), SIL Open Font License.

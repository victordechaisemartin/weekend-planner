# Weekend planner

A template app to organise a weekend with friends: news, planning, line-up, carpooling, sleeping
places, maps, scores, a tournament and bingo. Made for phones first.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fvictordechaisemartin%2Fweekend-planner)

## Try the demo

You need Node.js 22 or later. No account and no key.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The demo shows an invented weekend. Use the bar at the top to see the app
as a guest or as an admin, and to start again. What you change stays in your browser.

## Demo or real

| Keys in `.env.local` | The app runs |
| --- | --- |
| none | the demo |
| both | a real weekend, on Supabase |
| only one | a page that says which keys it needs |

## Make it yours

Edit `weekend.config.ts`: language (`fr` or `en`), name, emoji, dates, moments when guests say whether
they are there, pages to show, kinds of sleeping places, line-up, tournament, bingo, venue and dress code. The app refuses to start if a value is wrong, and tells you which
one.

Not every weekend needs every page: remove the ones you do without from the `pages` line.

Keep private addresses, phone numbers and guest names out of the code, above all if your copy of
this repository is public.

## Connect a database

For a real weekend, with guests who each have an account:

1. Create a project on [Supabase](https://supabase.com).
2. In its SQL Editor, run each file of `supabase/migrations/` once, in order, from `0001` to
   `0004`. Then choose your invite code (at least 10 characters):
   ```sql
   select private.set_invite_code('choose-a-long-code');
   ```
3. In Authentication → Sign In / Providers, turn off "Confirm email". Supabase's own mail service only writes to the members of your project, so your guests would never get the message. The
   invite code is what keeps strangers out.
4. Copy `.env.example` to `.env.local` and fill in the two values, both in Project Settings: the URL is
   under Data API and the key under API Keys. Then restart the app.
5. Create your account in the app and enter the invite code. Then make yourself an admin, in the SQL
   Editor:
   ```sql
   select private.make_admin('you@example.com');
   ```
6. Send your guests the link and the code.

"Forgot your password?" needs an email service of your own, set up in Supabase under SMTP. Also add
`{{ .Token }}` to the "Magic Link" email template, because the app asks for the code and not for the link.

When a later version adds a file to `supabase/migrations/`, run that file only.

## Maps and addresses

The map and the address search are free services of [OpenStreetMap](https://www.openstreetmap.org), and
need no key. An address is looked up once, when someone saves it, and all the guests can see it: the
form suggests a station or a square rather than a home address. These services are meant for light use,
so a large or commercial event should choose another provider in `lib/map-services.ts`.

## Map of the venue

An admin chooses the picture in Admin → Venue map ("Le plan" in French), then places the pins on it. It
is stored in Supabase and not in this repository. Anyone who has the link of the picture can open it,
even without an account, so leave out the address and any door code.

## Guest list

Admins can download the guest list and the attendance as CSV files, for Excel or another spreadsheet.
They hold personal details, such as diets: do not put them in this repository. `npm run check`
refuses them.

## Checks

```bash
npm run check
```

This looks for secrets, then runs the type check, lint, tests and build. GitHub runs the same checks
on every push, and also tests the database access rules.

## After the weekend

The admin dashboard has two buttons at the bottom for when the weekend is over:

- **Download all data** saves a JSON file with the guest list, cars, sleeping places, planning,
  announcements and line-up. Keep it somewhere safe before you delete anything.
- **Delete personal info** removes every guest's name, diets and profile from the database (cars,
  beds and attendance go with them). Your own admin account stays so you can still sign in.

## Use this template

1. Click **Use this template** at the top of this page on GitHub to get your own copy.
2. Try the demo: `npm install && npm run dev`, open http://localhost:3000.
3. Edit `weekend.config.ts` with your event's name, dates and pages.
4. Connect a database (see [Connect a database](#connect-a-database)).
5. After the weekend: download your data, then delete personal info from the dashboard.

To mark your own copy as a template for others, go to its Settings on GitHub and tick
**Template repository**.

## Status

- [x] Clean project on current versions of Next.js and React
- [x] Settings file for the event
- [x] New database structure with access rules and tests
- [x] Demo mode, without a database
- [x] News, in French and English
- [x] Sign-up with an invite code, profile and attendance
- [x] First sign-up on a real Supabase project
- [x] Cars, bikes and travel map
- [x] Sleeping places
- [x] Planning and line-up
- [x] Scores, tournament and bingo
- [x] Map of the venue
- [x] Admin dashboard, guest list and exports
- [x] On/off switch for each page
- [x] Setup guide for a real weekend

## Credits

Body and display font: [Archivo](https://fonts.google.com/specimen/Archivo) via Google Fonts, SIL Open Font License.

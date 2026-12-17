# Weekend planner

A template app to organise a weekend with friends: news, planning, line-up, carpooling, sleeping
places, maps, scores, a tournament and bingo. Made for phones first.

> **Work in progress.** News, profile and attendance are ready. The other pages are greyed out until
> they are connected to the new database. Real mode has not been tried on a Supabase project yet. See [Status](#status).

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
they are there, place and dress code. The app refuses to start if a value is wrong, and tells you which
one.

Keep private addresses, phone numbers and guest names out of the code, above all if your copy of
this repository is public.

## Connect a database

For a real weekend, with guests who each have an account:

1. Create a project on [Supabase](https://supabase.com).
2. In its SQL Editor, run `supabase/migrations/0001_initial.sql`, then choose your invite code (at least
   10 characters):
   ```sql
   select private.set_invite_code('choose-a-long-code');
   ```
3. In the Authentication settings, for the Email provider, turn off "Confirm email". Supabase's own mail service only writes to the members of your project, so your guests would never get the message. The
   invite code is what keeps strangers out.
4. Copy `.env.example` to `.env.local`, fill in the two values and restart the app.
5. Create your account in the app and enter the invite code. Then make yourself an admin, in the SQL
   Editor:
   ```sql
   select private.make_admin('you@example.com');
   ```
6. Send your guests the link and the code.

"Forgot your password?" needs an email service of your own, set up in Supabase under SMTP. Also add
`{{ .Token }}` to the "Magic Link" email template, because the app asks for the code and not for the link.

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
- [x] Demo mode, without a database
- [x] News, in French and English
- [x] Sign-up with an invite code, profile and attendance
- [ ] First test on a real Supabase project
- [ ] Cars, bikes and travel map
- [ ] Sleeping places
- [ ] Planning and line-up
- [ ] Scores, tournament and bingo
- [ ] Site map
- [ ] Setup guide for a real weekend

## Credits

Logo font: [Lilita One](app/fonts/LilitaOne-LICENSE.txt), SIL Open Font License.

# Main Frame — omnibus platform

The website and booking platform for the Main Frame omnibus, built with Next.js 16 (App Router), React 19, Tailwind CSS 4 and three.js.

- **Public site**: homepage with the 3D globe, the wave schedule, "Book a meeting", registration (a request for access) and login, in seven languages.
- **Client portal**: clients book omnibus waves, send their questions in the fieldwork language, and see their team's bookings, questions and prices.
- **Admin dashboard**: the Main Frame team approves access requests into client groups, manages clients and the wave schedule, and follows bookings, questions and emails.

## Run it

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev      # http://localhost:3000, with a local database and sample data
npm test         # the platform's rules, on both databases it runs on
npm run build    # production build
npm start        # serve the production build (needs DATABASE_URL, see below)
```

In development the database is a SQLite file in your home folder (`~/.mainframe-omnibus/dev.db`), filled with sample data on first start. Every sample account has the password `omnibus-platform` (`alex.morgan@mainframe.eu` is the admin, `anna.keller@northwind-foods.de` a client, …; the list is in `src/platform/demo/accounts.ts`). The sample people are invented, and the platform never emails their addresses, even on a server that sends email. Delete the file to start again.

## Two ways the site runs

| | Demo (GitHub Pages) | Server |
| --- | --- | --- |
| Built by | the deploy workflow (`GITHUB_PAGES=true`) | `npm run build` |
| Platform runs | in the visitor's browser | on the server, behind `/api` |
| Database | SQLite in the browser (sql.js), kept in that browser's `localStorage` | libSQL: a SQLite file, or a hosted Turso database |
| Shared between visitors | no: each browser has its own copy | yes |
| Emails | not sent; listed in the admin's Emails page, with working links | sent through Resend when `RESEND_API_KEY` is set; always listed in the admin's Emails page |
| Login | the sample accounts (password `omnibus-platform`) | real accounts only |

Both run the **same code**: the platform's rules are written once, in `src/platform/core`, against a small database interface (`sql.ts`). The demo answers the pages' API calls inside the browser (`src/platform/demo/runtime.ts`); a server answers them in `src/app/api/[...path]/route.server.ts`.

The demo site looks like the real one: no page says it is a demo, so it can be shown to clients as it is. What a visitor does is saved in their browser only, and no emails are sent; an admin reads them on the Emails page. "Start over", at the bottom of the admin's Settings, puts the sample data back. Until a visitor uses the demo (logs in, registers…), the public pages show the sample schedule without starting the in-browser database at all.

### Going live with a real backend

GitHub Pages can only serve files, so it always stays a demo. To run the platform for real:

1. **Database.** On a host with a persistent disk (a VPS, Docker with a volume), a SQLite file is enough: `DATABASE_URL=file:/path/to/omnibus.db`. On serverless hosts such as Vercel the disk is not kept, so use a hosted libSQL database: create one at [turso.tech](https://turso.tech) and set `DATABASE_URL=libsql://…` and `DATABASE_AUTH_TOKEN`.
2. **Emails.** Create an account at [resend.com](https://resend.com), verify the domain the emails come from, and set `RESEND_API_KEY` and `EMAIL_FROM`.
3. **Host.** Deploy the repository to a Node.js host (for Vercel: import the repository; the default build settings work, and `vercel.json` runs the server in Frankfurt, so put the database in Frankfurt too) with the variables below, then point the domain at it.
4. **First admin.** Set `ADMIN_EMAIL` and `ADMIN_PASSWORD`: that account is created on start if no account has that address. Log in at `/login/` and continue from `/admin/`.

The tables are created on first start. Copy `.env.example` to `.env.local` for local use, or set the variables in the host's settings:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | `file:/path/to.db` or `libsql://…`. Required in production |
| `DATABASE_AUTH_TOKEN` | Token for a hosted database |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Read when the two above are not set: the names Vercel's Turso integration gives them |
| `APP_URL` | The site's public address, used for links in emails (otherwise taken from the request) |
| `SITE_URL` | The site's public address again, read when the site is built: each page then tells search engines where its other language versions are. Redeploy after changing it |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first admin account |
| `RESEND_API_KEY`, `EMAIL_FROM` | Sending emails. Without a key, emails are recorded but not sent |
| `EMAIL_REPLY_TO` | Optional: where answers to the platform's emails go, when the sending address has no mailbox |
| `CRON_SECRET` | Optional: with it, only Vercel's scheduler can start the weekly email and the team's hourly notification email (`/api/cron/…`, see `vercel.json`) |
| `CAL_WEBHOOK_SECRET` | The secret of the Cal.com webhook that reports bookings (see "Meetings on Cal.com"). Without it, Cal.com's reports are refused |
| `SEED_DEMO_DATA` | `true` fills an empty database with sample data (default: on in development, off in production) |
| `PLATFORM_MODE` | `demo` builds the in-browser demo without GitHub Pages' settings |

## How the platform works

**Access.** Nobody signs up. The registration page sends a request for access (name, company, email, VAT / tax ID). The mainframe team is emailed and the request appears on the admin dashboard; the person gets an acknowledgement in their language. An admin approves the request into a **client group** – an existing one or a new one – or declines it. The dashboard suggests the group of colleagues from the same company (same VAT number, same email domain, or a similar company name). Approval emails a link to choose a password, valid for 7 days; the account works from then on. Admins can also create accounts directly, resend links and disable accounts.

**Meetings.** Every "Book a meeting" button leads to a calendar of the team's free times. The visitor picks a day and a time, gives their name, company and email, chooses a video or phone call (a phone call needs a number) and can say what they would like to discuss. The meeting is booked at once: the time disappears from the calendar (one meeting per time, checked again when the booking is saved), the visitor gets a confirmation in their language and can add it to their calendar (.ics), and the team is emailed and sees it on the admin dashboard. When the team should send a video link, the admin's Meetings tab says so. Admins set the availability in Settings: weekdays, hours (e.g. 09:00-12:00, 13:00-17:00, Central European Time), meeting length, notice and how far ahead, and closed days. With no days set, visitors write when suits them instead and the team agrees a time by email. The Meetings tab shows booked meetings on a month calendar; cancelling frees the time and can email the visitor a link to book again.

**Meetings on Cal.com.** With a booking page set in admin Settings → Meetings (Ray's Cal.com page by default), "Book a meeting" shows that Cal.com calendar inside the page. Cal.com books the meeting, emails both sides and sends the Teams link. To show those meetings in the admin's Meetings tab and on the dashboard, Cal.com reports each booking to the platform:
1. Choose a long random text as the secret and set it as `CAL_WEBHOOK_SECRET` on the server (Vercel → Environment Variables), then redeploy.
2. In Cal.com, go to Settings → Developer → Webhooks → New and enter:
   - subscriber URL `https://<the site>/api/webhooks/cal/` (with the final slash: without it the server redirects);
   - triggers: Booking created, Booking rescheduled, Booking cancelled;
   - secret: the same text.

The platform accepts only requests carrying Cal.com's signature (HMAC-SHA256 of the body with that secret). New bookings appear as "Booked on Cal.com", and reschedules and cancellations follow. Bookings made before the webhook existed are not imported. These meetings are changed or cancelled in Cal.com, not in the platform. The in-browser demo has no server, so it cannot receive them.

**Calendars of waves.** The schedule page, the client portal's "Book a wave" and the admin's Waves tab show the waves on a month calendar (each wave's four dates in four colours), with a switch to the list. A date of an open wave leads to booking it. In the client portal, "Book a wave" opens on the list; the calendar is one click away.

**Logging in.** Sessions are cookies (`HttpOnly`, `SameSite=Lax`, `Secure` in production): half a day, or 30 days with "keep me logged in". Passwords are stored as PBKDF2-SHA256 hashes, and session and link secrets only as SHA-256 hashes. Repeated failed logins are slowed down. "Forgot password" sends a reset link, valid for 2 hours, and never says whether an address has an account. Changes to data are refused when they come from another site.

**Waves.** A wave runs in one market and has four dates: questions to be received by, start of fieldwork, end of fieldwork, and data and tabulations delivered. From those dates the platform derives where a wave stands (open for booking, questions closed, in field, data processing, delivered), using today's date in Central European Time. Admins create waves for several markets at once and choose whether each is published (visible and bookable), a draft, or cancelled. A wave is Standard or Free.

**Booking and team pricing.** A client books a wave by sending its first questions. Everyone in the client's group then sees that booking: each question, who added it and when, and the team's total. Colleagues add their own questions to it until the questions are due; people change or remove only their own questions, and only the person who booked can cancel. Prices are per market and per client group:

- the first 3 questions cost the market's base price together: 470.00 € unless the market has its own (Austria 530.00 €, Estonia 805.00 €…; admin Settings → Prices per market);
- each further question costs 95.00 €, in every market;
- a colleague's questions continue the team's count, so the base price is never charged twice for one wave.

So 5 questions from one team in a 470.00 € market cost 470.00 + 2 × 95.00 = 660.00 €, however many colleagues wrote them. A new wave takes its market's base price unless the admin types one in the wave form. In a free wave a team's first 5 questions cost nothing, and each further question costs the extra price (95.00 €). An admin can also cap the questions per team on any wave. These are the defaults in the admin's Settings; each wave keeps the terms it was created with, and each booking keeps the terms it was made at. Prices are shown excluding VAT; there is no online payment.

**Fieldwork language.** Each market has its fieldwork language(s) (`src/platform/core/markets.ts`; an admin can change them per wave). Clients see which language to write in and confirm it when they send questions. Each question also needs its type and instructions (single choice, multiple choice, open-ended…), so the team knows how to set it up.

**Admin dashboard** (`/admin/`, English only): a greeting with what is waiting (requests, meeting requests, new notifications, deadlines), numbers at a glance, notifications as a timeline by day (requests, meetings, bookings, added questions, cancellations, activations), and how close each wave in the next three weeks is to its questions deadline; access requests; meeting requests; clients and groups; waves with their bookings, where admins can correct or remove questions (also after the deadline) and cancel bookings; all bookings, with spreadsheets of the questions (for fieldwork) and of the bookings (for invoicing); every email sent, each viewable as it was sent (the designed version, in a frame that runs no scripts) or as plain text, filtered by clients or team and searchable, and deletable one at a time, by selection or all at once (sent emails stay in the inboxes); settings, with a panel beside them that jumps to each section and keeps "Save settings" in view.

**Deleting (test data).** Admins can delete what testing leaves behind, each after a confirmation, and nothing they delete sends an email (`src/platform/core/cleanup.ts`):
- an access request (Requests), a meeting (Meetings), the dashboard's notifications (Clear all), emails (Emails);
- a booking, active or cancelled, with its questions (the wave's page; to tell the client, cancel instead);
- a person (Clients), unless they made bookings or wrote questions: delete those first, or the whole group;
- a client group (Clients), with everything in it: its people, their logins and requests, its bookings and questions;
- **Clear all data** (Settings): everything except the admin accounts and the settings, and the waves too if ticked; the admin types DELETE. Use it once, to start fresh before the platform is used for real. With "Keep the client accounts and their groups" ticked, the clients stay as they are (group, password, login, unused activation links) and only what they did goes: bookings, questions, requests, meetings, notifications and emails.

Deletes go children first and clear every reference to what they remove; the tests check after each one that no row is left pointing at something gone.

**The signed-in look.** Every page of the portal and the dashboard opens with a dark masthead (`.pf-head` in `src/app/platform.css`): the title in white, faint gold flight threads and a dot grid behind it (inline SVG, so no file path is involved), the page's actions on the right. The client's overview greets them by name with three figures (waves booked, questions, waves open for booking).

**Emails** to clients are in their language: acknowledgement of an access or meeting request, account ready (activation link), password reset, request declined, booking confirmed, and a note to colleagues when someone books for their team. Each email is kept with its designed version (`emails.html`; databases made before December 2026 gain the column on start, and their older emails show as plain text). The Main Frame team is emailed about new access, meeting and wave requests, bookings and cancellations (to the addresses in Settings, or to every admin).

**The team's copy (Bcc).** Every email to a client is also sent, as a blind copy, to the address in admin Settings → Emails (`omnibus@mainframemr.com` by default), except the two that hold a link signing the client in (account activation, password reset): whoever reads that inbox could otherwise use the link. The Emails page shows each copy's address.

**The sender** is `EMAIL_FROM`. Outlook shows the initials of its name, so it is "Main Frame Omnibus <omnibus@mainframemr.com>" (MO), not "Hello Omnibus"; that address's domain must be verified in Resend first.

**The weekly email.** Every Monday at 10:00 in Brussels, each client gets the waves open for booking this month and next (their team's own marked as booked), with buttons to book and to request a wave (`src/platform/core/weekly.ts`). Vercel Cron calls `/api/cron/weekly/summer/` at 08:00 UTC and `/winter/` at 09:00 UTC on Mondays; the call that lands between 10:00 and 12:00 in Brussels sends, once. It is skipped in a week with no waves to show. Clients can turn it off on their Account page; an admin can switch it off and send themselves a preview in Settings → Emails.

**Request a wave.** A client whose market has no wave asks for one from "Book a wave" (or the homepage, or the weekly email): market (or another one, named in a note), the start date they would like (two working days from today at the soonest) and a note. The form shows the market's standard price as soon as a market is chosen, and the request keeps the price it showed. The request waits for the team's approval: the client's team sees it as "Pending approval" on their dashboard and on "Book a wave". It shows on the admin dashboard and under Requests, where an admin approves it by creating its wave (the wave form starts from the request's market, start date and price; the admin sets the other dates, and the wave is published), approves it with the wave already open in that market, or declines it. Each can email the client the answer, in their language: the admin's message, and a link to the wave once approved. A declined request's message is the answer, so it is required. Approved requests show "Approved" with a button to book the wave. The admin's message is kept (`wave_requests.answer`, added on start to databases made before December 21, 2026) and shows as "Our team's reply" with the request on the client's dashboard and on "Book a wave", and in the admin's Done table. While a request waits, the client who made it (not their colleagues) can withdraw it, after confirming: it shows as "Withdrawn", stays in the admin's Done table as "Withdrawn by the client" (it cannot be reopened or approved), and the team gets a notification saying so, which the hourly email lists.

**The team's notification emails.** Everything on the admin dashboard's notifications (access requests, bookings, questions added, changed or removed, cancellations, wave requests and their withdrawal, meetings, activations) is emailed to the team at most once an hour: on the hour from 9:00 to 18:00 Brussels time, listing every notification not read yet, and only when something new has come in since the last email (`src/platform/core/teamDigest.ts`). A question changed several times before anyone reads it is one notification. Vercel Schedules (`vercel.json`, "schedules", in the Europe/Brussels time zone) call `/api/cron/notifications/` every hour from 9:00 to 18:00; on Vercel's free plan a call can come up to 15 minutes late. Settings → Emails sets who gets it and when: Monday to Friday (the default), every day, an email for each event straight away (as before December 18, 2026), or never; it also shows where it stands and sends a preview.

**Logged in, on the homepage.** Once someone is logged in, "Request access" becomes "Book a wave" (the admin dashboard for an admin), the How it works section drops its sign-up buttons, and a wave the client's team has booked shows "Booked by your team", its questions, how many more the price still includes and what each one after them costs, instead of its price (on a small card, in one short line: "1 more included, then 95.00 € each").

## Pages

| Page | Address | Component |
| --- | --- | --- |
| Homepage | `/` and `/<code>/` | `HomePage` |
| Omnibus schedule | `/schedule/` and `/<code>/schedule/` | `SchedulePage` |
| Book a meeting (calendar of free times) | `/meeting/` and `/<code>/meeting/` | `MeetingPage` |
| Registration | `/register/` and `/<code>/register/` | `RegisterPage` |
| Login | `/login/` and `/<code>/login/` | `LoginPage` |
| Password (forgot / choose from a link) | `/password/` and `/<code>/password/` | `PasswordPage` |
| Client portal | `/portal/` and `/<code>/portal/` | `PortalPage` |
| Admin dashboard | `/admin/` | `src/app/(default)/admin/page.tsx` |

Pages are listed in `PAGES` in `src/i18n/config.ts`. Each needs a route in both `src/app/(default)` and `src/app/[lang]`, and its copy in every dictionary. `pageHref(locale, page)` gives a page's address; links between pages and languages are plain `<a>` elements (ordinary page loads), not `next/link`.

The portal and the admin dashboard are single pages whose views are in the address (`?view=wave&id=…`, `?tab=waves`), so a static host can serve them and views can be bookmarked, reloaded and walked through with the back button.

### Account pages

Registration, "Book a meeting", login and the password page share their frame (`AuthLayout.tsx`), their inputs (`Field.tsx`), their rules (`src/lib/validation.ts`) and their styles (`src/app/auth.css`). Each form checks its fields in the browser before sending; the platform checks again. A field's error appears once the field has been left, or once sending was attempted, and focus moves to the first field that needs attention. What has been typed (never a password) is kept in the tab's session storage, so it survives a change of language.

Registration validation (all fields required): names in letters from any alphabet, plus spaces, hyphens, apostrophes and full stops; a company of at least two characters; an email of the form `something@domain.tld`; a VAT / tax ID of 4 to 16 letters and digits with at least two digits, once spaces, dots, dashes and slashes are removed (formats differ by country, so this only rules out what cannot be one).

## Languages

The site is published in English, French, Italian, Spanish, German, Polish and Turkish. English is served at the site root and every other language at `/<code>/` (for example `/fr/`), each as its own static page with the right `<html lang>`, title and `hreflang` links. The admin dashboard is English only.

| Path | What it holds |
| --- | --- |
| `src/i18n/config.ts` | The list of languages, their names and flags, and the pages |
| `src/i18n/dictionaries/<code>.ts` | The public site's copy, one file per language. `en.ts` defines the shape |
| `src/i18n/dictionaries/<code>.platform.ts` | The platform's copy and the emails to clients. `en.platform.ts` defines the shape |
| `src/i18n/index.ts` | Joins the two, and localises country names with `Intl` |
| `src/app/(default)` and `src/app/[lang]` | The two page trees: English, and everything else |
| `src/components/LanguageSwitcher.tsx` | The language menu (header and footer) and the chips in the mobile menu |

A missing string in any language is a type error. Country, language, month and date names are not in the dictionaries: they come from `Intl`. Counts are written as labels ("Questions: 4") so that no language needs plural forms.

To add a language: add it to `LOCALES` and `LANGUAGES` in `config.ts`, add both dictionaries, register them in `index.ts`, and make sure `Flag.tsx` has its flag.

Things that keep long translations fitting:

- The hero headline is written line by line in each dictionary; on desktop its size follows the longest line (`headlineFit` in `Hero.tsx`), so keep lines short.
- "How it works" has six steps: one row from 1280px, two rows of three on tablets, a list on phones; keep the step titles short.
- The header shows the full menu from 1280px; below that it uses the menu button.
- Lists of waves lay themselves out by the width they are given (container queries in `platform.css`), not by the window's.

Changing language is an ordinary page load. The switcher remembers which section you were reading and returns you to it (`RestorePosition`); in the portal it keeps the view you are on.

## Layout of the code

| Path | What it holds |
| --- | --- |
| `src/platform/core` | The platform's rules, used by both the server and the demo: database tables (`schema.ts`), getting in (`accounts.ts`), the client portal (`portal.ts`), the admin dashboard (`admin.ts`), prices (`pricing.ts`), dates and phases (`dates.ts`), emails (`mail.ts`), the API's routes (`router.ts`), sample data (`seed.ts`, `demoSchedule.ts`) |
| `src/platform/server` | The server: libSQL database, cookies, sending emails |
| `src/platform/demo` | The in-browser demo: sql.js, saving to `localStorage`, the sample accounts |
| `src/platform/client` | What the pages use to call the platform (`api.ts`) and to load data and views (`hooks.ts`) |
| `src/app/api/[...path]/route.server.ts` | The API on a server. `next.config.ts` counts `.server.ts` files as routes only in server builds, so the static export leaves it out |
| `src/components/portal`, `src/components/admin` | The client portal's views and the admin dashboard's tabs |
| `src/components/platform` | Shared pieces: the portal and admin frame, dialogs, form fields, wave rows and timelines, the demo notice |
| `src/components` | The public pages, one file per section: `Header`, `Hero`, `UpcomingWaves`, `HowItWorks`, `Markets`, `WhyMainframe`, `CallToAction`, `Footer`. `HomePage` assembles them; `RootShell` is the shared `<html>` wrapper and fonts |
| `src/components/globe` | The hero globe (see below) |
| `src/data` | Generated data: dot masks for the globe and the four area maps, the market list, and one dot shape per market |
| `scripts/generate-geo.mjs` | Builds `src/data` from Natural Earth country shapes |
| `scripts/copy-vendor.mjs` | Copies sql.js into `public/vendor` before each build (not committed) |
| `tests/platform.test.ts` | The platform's rules, run against sql.js and libSQL (`npm test`) |
| `public/brand` | Logo files |

## Deploying the demo

Every push to `main` publishes the site to GitHub Pages through `.github/workflows/deploy.yml`. The workflow builds a static export (`out/`) with the repository name as the base path; `next.config.ts` only switches to that mode when the workflow's `GITHUB_PAGES` variable is set, so local development is unaffected.

Pages has to be enabled once per repository: Settings → Pages → Source → GitHub Actions.

## The globe

`GlobeCanvas.tsx` owns the behaviour: the intro, rotation with inertia, dragging, scroll response, and the flights. A few flights are in the air at any time, each between two hub cities: it draws on as a gold comet, lands (the beacon there flashes, a ripple runs out over the dots, and a label with the market's flag and name shows above the city for a moment), rests, and draws off. A slot that comes free picks a route whose two ends stay in view while it flies, so the flights follow the globe round through Europe, the Americas and Asia-Pacific. Every frame it hands that state to one of two renderers that draw the same scene:

- `renderWebGL.ts` uses three.js and is loaded only when the browser has a real GPU.
- `renderCanvas2d.ts` draws on the CPU. It is used on machines without a GPU (virtual machines, remote desktops), where emulated WebGL is too slow.

The glass sphere and its glow never change as the globe turns, so `plate.ts` renders them once into a still image that sits under the live canvas.

`config.ts` holds what both renderers share: camera, hub cities and routes, the look of a flight (`ARC_STYLE`), orbit rings and timings. The maths in `shaders.ts` and `renderCanvas2d.ts` mirror each other, so a visual change needs making in both.

## The intro video

The button is hidden for now (Ray, December 18, 2026, until the video's text is adjusted): set `SHOW_INTRO_VIDEO` in `src/components/Hero.tsx` back to `true` to show it. The footer's Privacy and Terms links are left out for the same reason, until those pages exist (`src/components/Footer.tsx`).

"Watch the intro" in the hero opens the intro video in a popup (`src/components/IntroVideo.tsx`, styles in `src/app/intro-video.css`). The video is hosted on Cloudinary (cloud `uyz19emc`, public ID `website_intro_optimized`) and plays in Cloudinary's embedded player, in the site's colours and without its logo. Nothing of it loads with the page: the player is added when the popup opens and removed when it closes, and the globe pauses meanwhile.

The round thumbnail and the poster are stills from the video, kept in `public/video/`. To use another video, change the public ID in `IntroVideo.tsx`, replace those two stills (same names and sizes: 176×176 and 540×960 WebP), and update the length and language note in the dictionaries (`hero.video`).

## Keeping it sharp

Text is never placed on a rotated or perspective-transformed element: browsers rasterise such elements and resample them, which leaves text soft, most visibly on machines without a GPU. The country shapes in "Upcoming waves" are therefore SVG dots built from `src/data/market-shapes.json`.

Animations that finish (`.reveal`, `.fade-up`) leave no transform or `will-change` behind, for the same reason. Form states (errors, focus) apply without transitions.

## Changing markets or dot density

The markets the omnibus runs in are listed once, at the top of `scripts/generate-geo.mjs`, grouped in four areas: Europe (29 markets), North America (Canada, United States, Mexico), South America (Brazil, Argentina, Colombia, Peru, Chile) and Asia & APAC (Australia, India, Japan, South Korea, Malaysia, Vietnam, Thailand, Indonesia). That list produces everything market-related in `src/data`:
- the highlighted dots on the globe;
- one dot map per area (`regions.json`), which the Markets section switches between, with each area's markets listed beside it. The section tours the areas by itself – a few markets in each, then the next area (timings at the top of `src/components/Markets.tsx`) – and holds while someone points at the list, or with its pause button;
- the market list (`markets.json`), with each market's area;
- the country shapes on the wave cards;
- the markets an admin can create waves in.

Each area map is drawn around its own centre and fitted to the outline in `REGIONS` in the same script. To add or remove a market, edit that list, make sure `src/components/Flag.tsx` has a flag under the market's two-letter code, add its fieldwork language to `src/platform/core/markets.ts`, then regenerate the data and commit the result:

```bash
npm run geo
```

The languages in the language switcher are a separate, shorter list: the languages the site is translated into, not the markets.

The hub cities and routes in `src/components/globe/config.ts` (`HUBS`, `ROUTE_PAIRS`) only place the globe's beacons and flights; they are a visual sample across the four areas, not the market list.

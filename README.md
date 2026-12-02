# mainframe — omnibus homepage

Marketing homepage for the mainframe omnibus platform, built with Next.js 16 (App Router), React 19, Tailwind CSS 4 and three.js.

This is the visual homepage only. Buttons, log in, booking and the language switcher are not wired up yet.

## Run it

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

## Deploying

Every push to `main` publishes the site to GitHub Pages through `.github/workflows/deploy.yml`. The workflow builds a static export (`out/`) with the repository name as the base path; `next.config.ts` only switches to that mode when the workflow's `GITHUB_PAGES` variable is set, so local development is unaffected.

Pages has to be enabled once per repository: Settings → Pages → Source → GitHub Actions.

## Languages

The site is published in English, French, Italian, Spanish, German, Polish and Turkish. English is served at the site root and every other language at `/<code>/` (for example `/fr/`), each as its own static page with the right `<html lang>`, title and `hreflang` links.

| Path | What it holds |
| --- | --- |
| `src/i18n/config.ts` | The list of languages, their names and flags |
| `src/i18n/dictionaries/*.ts` | All copy, one file per language. `en.ts` defines the shape the others must follow, so a missing string is a type error |
| `src/i18n/index.ts` | Looks up a dictionary and localises country and month names with `Intl` |
| `src/app/(default)` and `src/app/[lang]` | The two page trees: English, and everything else |
| `src/components/LanguageSwitcher.tsx` | The language menu (header and footer) and the chips in the mobile menu |

Country and month names are not in the dictionaries: they come from `Intl`, so adding a market or a month needs no translation work.

To add a language: add it to `LOCALES` and `LANGUAGES` in `config.ts`, add a dictionary, register it in `index.ts`, and make sure `Flag.tsx` has its flag.

Things that keep long translations fitting:

- The hero headline is written line by line in each dictionary; on desktop its size follows the longest line (`headlineFit` in `Hero.tsx`), so keep lines short.
- Labels inside the "How it works" illustrations are sized to their text (`labelWidth` in `HowItWorks.tsx`).
- The header shows the full menu from 1280px; below that it uses the menu button.

Changing language is an ordinary page load. The switcher remembers which section you were reading and returns you to it (`RestorePosition`).

## Pages

| Page | Address | Component |
| --- | --- | --- |
| Homepage | `/` and `/<code>/` | `HomePage` |
| Registration | `/register/` and `/<code>/register/` | `RegisterPage` |
| Login | `/login/` and `/<code>/login/` | `LoginPage` |

Pages are listed in `PAGES` in `src/i18n/config.ts`. Each needs a route in both `src/app/(default)` and `src/app/[lang]`, and its copy in every dictionary. `pageHref(locale, page)` gives a page's address; links between pages and languages are plain `<a>` elements (ordinary page loads), not `next/link`.

### Account pages

Registration and login share their frame (`AuthLayout.tsx`), their inputs (`Field.tsx`), their rules (`src/lib/validation.ts`) and their styles (`src/app/auth.css`).

On wide screens the two columns are lined up: the form card's top edge is level with the top of the headline (the small label sits above that line), and both columns end on the same line. A card that has to grow to reach that line keeps its fields at the top and its button at the bottom. The grid is `.auth-grid` in `auth.css`.

**Neither form talks to a server yet.** Both validate in the browser only; each form's `submit` function is marked as the place where a backend call belongs.

In both forms a field's error appears once the field has been left, or once sending was attempted, and focus moves to the first field that needs attention.

#### Registration

Accounts are created by the mainframe team, so the page is a request for access: first name, last name, company name, email address and company VAT / tax ID. A valid form shows a confirmation.

Validation rules (all fields required):

- Names: letters from any alphabet, plus spaces, hyphens, apostrophes and full stops.
- Company: at least two characters.
- Email: `something@domain.tld`. Deliberately loose; only a sent email proves an address.
- VAT / tax ID: formats differ by country, so the check only rules out what cannot be one. After removing spaces, dots, dashes and slashes it must be 4 to 16 letters and digits, with at least two digits.

What has been typed is kept in the tab's session storage, so it survives a change of language.

#### Login

Email and password, with a show/hide control for the password, a "keep me logged in" checkbox and a "forgot password" link (which has no destination yet). The email must be well formed and the password present; what makes a password acceptable is left to the server.

Because nobody can be signed in yet, a correctly filled form shows a notice saying that logging in is not available, rather than pretending to succeed or to reject the password. Only the email survives a change of language; the password is never stored.

## Layout of the code

| Path | What it holds |
| --- | --- |
| `src/app` | The page trees per language (see Languages) and the stylesheets |
| `src/components` | One file per page section: `Header`, `Hero`, `UpcomingWaves`, `HowItWorks`, `Markets`, `WhyMainframe`, `CallToAction`, `Footer`. `HomePage` assembles them for one language; `RootShell` is the shared `<html>` wrapper and fonts |
| `src/data/schedule.ts` | The sample wave schedule shown in the hero and in "Upcoming waves" |
| `src/components/globe` | The hero globe (see below) |
| `src/data` | Generated data: dot masks for the globe and the Europe map, the market list, and one dot shape per market |
| `scripts/generate-geo.mjs` | Builds `src/data` from Natural Earth country shapes |
| `public/brand` | Logo files |

## The globe

`GlobeCanvas.tsx` owns the behaviour: the intro, rotation with inertia, dragging, scroll response and the ripples that leave each market. Every frame it hands that state to one of two renderers that draw the same scene:

- `renderWebGL.ts` uses three.js and is loaded only when the browser has a real GPU.
- `renderCanvas2d.ts` draws on the CPU. It is used on machines without a GPU (virtual machines, remote desktops), where emulated WebGL is too slow.

The glass sphere and its glow never change as the globe turns, so `plate.ts` renders them once into a still image that sits under the live canvas.

`config.ts` holds what both renderers share: camera, markets, orbit rings and timings. The maths in `shaders.ts` and `renderCanvas2d.ts` mirror each other, so a visual change needs making in both.

## Keeping it sharp

Text is never placed on a rotated or perspective-transformed element: browsers rasterise such elements and resample them, which leaves text soft, most visibly on machines without a GPU. The 3D artwork in "How it works" is therefore vector SVG, drawn with the small isometric kit in `src/components/iso.tsx`, and the country shapes in "Upcoming waves" are SVG dots built from `src/data/market-shapes.json`.

Animations that finish (`.reveal`, `.fade-up`) leave no transform or `will-change` behind, for the same reason.

## Changing markets or dot density

The markets the omnibus runs in are listed once, at the top of `scripts/generate-geo.mjs`. That list produces everything market-related in `src/data`: the highlighted dots on the globe, the Europe map with the list shown in the Markets section, and the country shapes on the wave cards.

To add or remove a market, edit that list, make sure `src/components/Flag.tsx` has a flag under the market's two-letter code, then regenerate the data and commit the result:

```bash
npm run geo
```

The languages in the header's language switcher (`src/components/LanguagePill.tsx`) are a separate, shorter list: the languages the site will be translated into, not the markets.

The six capitals in `src/components/globe/config.ts` only place the globe's beacons and arcs; they are decoration, not the market list.

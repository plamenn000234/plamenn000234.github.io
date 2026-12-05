# How Toquebook works

What runs where, how a change reaches people, and how to bring everything back if an account or a service is lost.
Written for whoever picks the project up next. No passwords, keys or personal addresses here: the repository is public.

## The pieces

| Piece | Address | Where it is built from | Where it runs |
|---|---|---|---|
| App (3.0, Svelte) | app.toquebook.app | `app/src` → built into `v3/` (committed) → `tools/build_app.sh` | Cloudflare Pages project `toquebook-app`, deploys on every push to `main` |
| Website (EN/ES/DE, 7,700+ card pages) | toquebook.app | `tools/build_site.py` → `site/` | Cloudflare Pages project `chefsheet` (custom domains toquebook.app, www), deploys on every push to `main` |
| API (accounts, sync, kitchens, push, stats, weekly digest) | api.toquebook.app | `server/worker.js` (one file) | Cloudflare Worker `patient-firefly-eed2`, D1 database `chefsheet` as `DB`, cron `*/15 * * * *` |
| Android app | Google Play, package `app.chefsheet` | `android/` | built by `.github/workflows/android.yml` into an `.aab`, uploaded by hand in Play Console |
| Old addresses | chefsheet.app, plamenn000234.github.io | — | 301 redirect rule (chefsheet.app → toquebook.app); github.io hands saved data over to the new address once (`app/src/core/move.ts`) |

The app works fully offline without the API. The API only adds: Google sign-in, the cloud copy and sync between devices,
shared kitchens and the prep board, web-push reminders, certificates with a public check page, recipe sharing by link,
mistake reports, anonymous usage counts and the owner's weekly email.

## The content

- Tech cards: `r/<id>.json` (one per card) + `index.json` (the list the app loads first). Spanish copies: `r/es/`.
- Rules every card follows: `tools/recipes/STANDARD.md`. New cards: `tools/add_recipes.py` with a text file in `tools/recipes/`.
- `tools/check_cards.py` must pass (CI runs it). Nutrition and allergens come from `tools/nutrition.py` rows, first match wins.
- Lessons and tests: `learn.json`. Holiday packs: `app/src/core/seasons*.ts` (+ `tools/site-data/` for the site).

## How a change goes live

1. Branch from `main`, change `app/src`, run `npm run build` in `app/` and commit `v3/` too (CI fails if `v3/` does not match).
2. Open a pull request. CI ("Toquebook 3.0 checks", ~15 min): type check, build match, cards check, site build, API tests, browser smoke tests.
3. Merge to `main`: both Cloudflare Pages projects build and go live in a few minutes. Phones get the new version at the next start (service worker).
4. If `server/worker.js` changed, deploy the Worker as well (it does **not** deploy from GitHub): Cloudflare dashboard → Workers → `patient-firefly-eed2` → Edit code → paste `worker.js` → Deploy. Bindings and variables are kept.
5. Android: only when `android/` changes. Run the "Android app" workflow, download the `.aab`, upload it in Play Console, send for review.

Local checks: `cd app && npx svelte-check`, `npx vite build`; from the repo root `python3 -m http.server 8765` and `node server/dev.mjs`, then `cd app && node tests/run.mjs` (`ONLY="part of a name"` runs some). API alone: `node server/test.mjs`.

## Settings that live outside the repository

Names only; the values are in the services themselves.

| Where | Name | What it is |
|---|---|---|
| Worker variables | `GOOGLE_CLIENT_ID` | Web OAuth client ID (public, not a secret) |
| Worker variables | `ADMIN_EMAILS` | who sees `/stats`, the admin screen and fix reports |
| Worker binding | `DB` | D1 database `chefsheet` |
| Worker binding | `DIGEST` (Send email) + variable `DIGEST_TO` | the Monday usage email to the owner |
| Worker (optional) | `CF_API_TOKEN`, `CF_ACCOUNT_ID` | site visits in the weekly email |
| D1 table `kv` | `vapid` | the web-push key pair, created on the first request. Losing it only means browsers subscribe again |
| GitHub secrets | `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` | the Android **upload** key. Play App Signing holds the real signing key, so a lost upload key can be reset in Play Console |
| Google Cloud | project for sign-in | OAuth consent screen (in production), Web + Android OAuth clients |
| Cloudflare | zones toquebook.app, chefsheet.app | DNS, Email Routing (chef@ → the owner's inbox), the redirect rule, the Search Console TXT record |

## Backups and getting things back

| What | Copy today | How to restore |
|---|---|---|
| Code, cards, lessons, store graphics | GitHub (this repo) + every Cloudflare Pages deployment keeps the built site and app | Clone the repo. Without GitHub: download a deployment from Cloudflare Pages, or the owner's monthly offline copy (see below) |
| Accounts, cloud copies, kitchens (D1) | D1 Time Travel: any minute of the last 7 days on the Free plan (30 days on Workers Paid) | Cloudflare dashboard → D1 → `chefsheet` → Time Travel → restore, or `wrangler d1 time-travel restore chefsheet --timestamp=…` |
| A user's own data | on their device; signed-in users also in the cloud copy; any user can save a backup file (Settings) | Settings → Restore |
| Android listing, testers, reviews | Google Play Console | Play Console account recovery |
| Android signing | Play App Signing (required for new apps) keeps the app signing key; the upload key is in GitHub secrets | Lost upload key: Play Console → App integrity → request an upload key reset |

The owner keeps a monthly offline copy of the repository (GitHub → Code → Download ZIP, kept outside GitHub) and the account
recovery codes in a safe place. That checklist is kept privately, not in this public repository.

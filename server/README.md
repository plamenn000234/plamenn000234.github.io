# Toquebook API (Cloudflare Worker + D1)

`worker.js` is the whole server. It is optional for the app: without it everything works offline as before.

## Deploy (Cloudflare dashboard)
1. Workers & Pages → the worker → Edit code → replace everything with `worker.js` → Deploy.
2. Settings → Bindings: D1 database `chefsheet` bound as `DB` (already done).
3. Settings → Variables and Secrets:
   - `GOOGLE_CLIENT_ID` (Text): the Web client ID from Google Cloud (see below).
   - `ADMIN_EMAILS` (Text): emails that may see `/stats` and moderate community recipes, comma separated.
   - iPhone app: `GOOGLE_IOS_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID` (Text), `APPLE_KEY` (Secret). See `ios/README.md`.
   - `ANTHROPIC_API_KEY` (Secret), only for the photo import later.
4. Settings → Triggers → Cron Triggers → Add: `*/15 * * * *` (reminders by web push, every 15 minutes).
5. Tables and the web push key are created on the first request. No SQL to paste, no key to copy.

## Google sign-in
Google Cloud Console → APIs & Services → OAuth consent screen (External, app name Toquebook, scopes: email, profile) →
Credentials → Create OAuth client ID → Web application → Authorized JavaScript origins: `https://plamenn000234.github.io`.
Copy the Client ID into `GOOGLE_CLIENT_ID`. The ID is public, it is not a secret.
The Android app needs a native sign-in (WebView blocks Google sign-in): next Android update calls `window.chefsheetGoogle(idToken)`
after `ChefsheetApp.googleSignIn(clientId)`.

## Endpoints
`/auth/google`, `/auth/apple`, `/auth/logout`, `/me` (GET, PATCH, DELETE = delete account and data), `/sync` (cloud copy),
`/kitchens` (create, join, members and roles, `/board` prep board, `/recipes` shared recipes), `/certs` + `/c/<id>` (public check page),
`/community` (list, search, share, report, admin moderation), `/ev` (anonymous counts) + `/stats` (admin), `/import` (photo, needs the key).
v3: `/scores` + `/kitchens/<id>/scores` + `/leaders` (leaderboards, public only with a nickname), `/me/profile`, `/share` + `/s/<id>` (tech card by link),
`POST /recipe` (reads the recipe data of a web page for "Import recipes"; keeps nothing),
`/fix` + `/admin/fixes` (recipe mistake reports), `/sync?meta=1` and `base` (sync between devices), `/kitchens/<id>/order` (order for the brigade),
`/push`, `/push/key`, `/push/msg` + the cron `scheduled()` (reminders).

## Tests
`node --no-warnings server/test.mjs` runs the API on Node with SQLite in place of D1.
`node --no-warnings server/dev.mjs` serves it on port 8787 for the app tests (sign-in with `dev:<id>:<email>:<name>` tokens; only when `DEV_AUTH=1`, never set on Cloudflare).

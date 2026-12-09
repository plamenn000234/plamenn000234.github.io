# Play Console answers

## Data safety (Toquebook 3.0, from December 2026)
- Does your app collect or share any of the required user data types? **Yes**
- Is all of the user data collected by your app encrypted in transit? **Yes** (HTTPS only)
- Do you provide a way for users to request that their data is deleted? **Yes**: in the app (Settings → Account → Delete account) and by email, see https://toquebook.app/privacy.html#delete
- Account creation: **optional** (Sign in with Google). Delete-account URL: https://toquebook.app/privacy.html#delete
- Data types (none is shared with third parties, none is used for ads):
  - **Personal info → Name, Email address**: collected only with the optional account; optional; purpose **App functionality, Account management**
  - **App activity → Other user-generated content** (cloud copy, shared kitchen, community recipes, certificates): only with the account; optional; **App functionality**
  - **App info and performance → Crash logs, Diagnostics** (error text, file and line, app version, screen name; no identifiers): on by default, can be turned off in Settings; **Analytics** (to fix problems)
  - **App activity → App interactions** (screen and tool names counted per day): off unless the user turns it on; optional; **Analytics**
- Data is not processed ephemerally; it is not sold; no tracking across apps.
- Service providers (09.12.2026): error reports and diagnostics go to **Sentry** and usage counts to **PostHog**, both EU data centres, always through our own server (api.toquebook.app), never straight from the phone. Google Play does not count transfers to service providers that process data on our behalf as "sharing", so **"Data shared" stays No**. The app keeps no PostHog id between starts (memory only) and sends Sentry no user, so **"Device or other IDs" is not collected**. Error traces (10% of sessions, speed of screens) and warning/error logs count as **Diagnostics**, which is already declared. Re-check these answers if session replay, a persistent analytics id or ads are ever added.

## App content
- Privacy policy: https://toquebook.app/privacy.html
- Ads: **No ads**
- App access: **All functionality is available without special access**
- Target audience: **18 and over** (recipes include alcohol)
- Content rating questionnaire: category **Reference, News or Educational**; alcohol references **Yes** (cocktail recipes); everything else **No**
- News app: **No**
- Government app: **No**
- Financial features: **None**
- Health app: **No**
- Data safety: as above

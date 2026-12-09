# Google Play upload from GitHub Actions: one-time setup

Workflow: `.github/workflows/play-upload.yml` (manual, testing tracks only; production stays manual in Play Console).

1. Google Cloud console, project `chefsheet-516215`: APIs & Services -> Library -> enable **Google Play Android Developer API**.
2. IAM & Admin -> Service accounts -> Create: name `play-upload`, no project roles. Open it -> Keys -> Add key -> JSON. A .json file downloads.
3. Play Console -> Users and permissions -> Invite new users -> email = the service account address (`play-upload@chefsheet-516215.iam.gserviceaccount.com`).
   App permissions: Toquebook only -> **View app information** + **Release to testing tracks**. Nothing for production, no account permissions.
4. GitHub repo -> Settings -> Secrets and variables -> Actions -> New repository secret: name `PLAY_SERVICE_ACCOUNT_JSON`, value = the whole content of the .json file.
5. Delete the downloaded .json from the computer.

Use: Actions -> "Upload to Google Play" -> Run workflow (version code empty = current; track alpha; status draft).
Draft = saved in Play; send it for review in Publishing overview. A new key may take up to ~24 h before Play accepts it.

Revoke: delete the key in Google Cloud (Service account -> Keys) and remove the user in Play Console.

## Reviews (added 09.12.2026)
Workflow "Google Play reviews" (tools/play_reviews.py): `list` prints the last 7 days of reviews with text, `reply` posts one reply.
It needs one more app permission for the same service account: Play Console -> Users and permissions -> play-upload@... -> Toquebook -> **Reply to reviews**. Claude replies only with Plamen's OK on each text. Author names are never printed (public logs).

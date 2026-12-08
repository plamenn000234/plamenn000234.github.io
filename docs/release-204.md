# Releasing PR #204 (Rive in the app + 25 design fixes)

Merge only after the production release. Checklist, in order:

1. **Files that leave the branch before merge**
   - `store/reels/yes-chef-08-new-year.mp4`: delete after the YouTube New Year Short is uploaded from its raw URL (08.12).
   - `store/stickers-whatsapp/*.zip`: Plamen shared raw links to them. Move them to a lasting place (a GitHub release
     asset) and update the links, then delete from the branch.
   - `store/signature/`: the Gmail signature GIF is linked by a raw URL pinned to commit 99b22f2. Before the branch is
     deleted, tag that commit (`git tag signature-gif 99b22f2`) so the URL keeps working.
   - `store/screenshots-v9/` STAYS: tools/build_site.py builds the site's screenshots from it.
2. **Merge in two steps** (if something breaks, it is clear what):
   a. Deploy the branch to the test addresses first: Actions → Deploy → Run workflow, ref = branch head, target = preview
      → https://preview.toquebook-app.pages.dev. Run the phone checklist below there.
   b. Squash-merge. Watch the error reports for a day. If Rive misbehaves on real phones, set `"rive": false` in
      app/public/ok.json, build, deploy: every phone shows plain icons from its next start, nothing else changes.
3. **Capacitor (PR #182)**: both PRs rebuild `v3/`. Merge one, then merge main into the other, run `npm run build` in app/,
   commit `v3/`, let checks pass. #182 bundles the app into the APK, so the APK grows by the .riv files (~1.3 MB).
4. **Phone checklist** (Android app 2.8 and Chrome on a cheap phone, 2–3 GB of memory if possible):
   - Today: Fuego appears within ~5 s, flame moves, holiday outfit fits; scroll down and back, he is still there.
   - Switch to another app for a minute and come back: Fuego and the tab icons are drawn (not blank).
   - Recipe with 15+ steps: tick steps quickly, scroll; no stutter, no blank ticks.
   - Cook mode to the end: Service! plays, the bell rings once; Settings → Look → Bell sound off: silent.
   - Kitchen with an empty order: the painted scene plays; the phone does not get warm after 2 minutes.
   - Settings → Look → Animated icons off: the tab icons turn plain at once.
   - Turn on airplane mode, restart the app: everything above still shows.

#!/usr/bin/env bash
# Builds the app address (app.toquebook.app, Cloudflare Pages project "toquebook-app") into app_dist/.
# The app is already built and committed in v3/; this only copies what the app needs, at the same paths
# as on plamenn000234.github.io, so every link and the saved-data hand-over keep working.
set -euo pipefail
rm -rf app_dist && mkdir -p app_dist
cp -r v3 r img lessons .well-known app_dist/
cp -rL es app_dist/es && rm app_dist/es/ing.json app_dist/es/collections.json # the Spanish text of tech cards, for the app in Spanish
cp index.html 404.html index.json learn.json drops.json manifest.json sw.js privacy.html terms.html \
   icon-192.png icon-512.png icon-maskable-512.png app_dist/
# Files of the two previous app builds stay online too: a phone that still has the old version open can load the
# screen it asks for instead of failing ("Unable to preload CSS"). Hashed names, so nothing is overwritten.
if git rev-parse --is-shallow-repository >/dev/null 2>&1 && [ "$(git rev-parse --is-shallow-repository)" = "false" ]; then
  for c in $(git log -3 --format=%H -- v3/assets | tail -n +2); do
    old=$(mktemp -d); git archive "$c" v3/assets | tar -x -C "$old"
    cp -n "$old"/v3/assets/* app_dist/v3/assets/ 2>/dev/null || true; rm -rf "$old"
  done
fi
# tech card link posters for the site (toquebook.app links to app.toquebook.app/og/<id>.jpg): the site project
# stays far below the 20,000-file limit of Cloudflare Pages. The site pages built here are thrown away.
tmp=$(mktemp -d)
SITE_OUT="$tmp/site" CARD_OG_DIR=app_dist/og python3 tools/build_site.py
# the tab icon browsers ask for at the root (was a 404 on app.toquebook.app)
cp "$tmp/site/favicon.ico" app_dist/
rm -rf "$tmp"
# the site (toquebook.app) is the one for search engines; the posters stay open for link previews and Google Images
printf 'User-agent: *\nAllow: /og/\nDisallow: /\n' > app_dist/robots.txt
# the old address checks this before it moves anyone here
printf '{"app":"toquebook"}\n' > app_dist/alive.json
# the Android app 3.1 checks this list and downloads changed tech cards from toquebook-app.pages.dev
cp drops.json app_dist/
python3 tools/data_manifest.py app_dist
# Security headers. The full Content-Security-Policy ran in report-only mode from 13.12 with no reports in Sentry;
# since 14.12 it is enforced (violations are still reported to Sentry, project toquebook-app). It covers only the
# web app on app.toquebook.app: the Android app 3.1 serves its own built-in copy without these headers.
cat > app_dist/_headers <<'H'
/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Content-Security-Policy: frame-ancestors 'self'; default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://api.toquebook.app https://toquebook-app.pages.dev https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/; worker-src 'self' blob:; media-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; report-uri https://o4512571812937728.ingest.de.sentry.io/api/4512571847540816/security/?sentry_key=e6277bfff4620a8a435db1bdc4b6e3a9
/v3/assets/*
  Cache-Control: public, max-age=31536000, immutable
/og/*
  Cache-Control: public, max-age=604800
  Access-Control-Allow-Origin: *
/alive.json
  Access-Control-Allow-Origin: *
  Cache-Control: no-store
/data.json
  Access-Control-Allow-Origin: *
  Cache-Control: no-cache
/index.json
  Access-Control-Allow-Origin: *
/learn.json
  Access-Control-Allow-Origin: *
/drops.json
  Access-Control-Allow-Origin: *
/r/*
  Access-Control-Allow-Origin: *
/es/*
  Access-Control-Allow-Origin: *
/lessons/*
  Access-Control-Allow-Origin: *
/v3/sw.js
  Cache-Control: no-cache
/v3/ok.json
  Cache-Control: no-store
/sw.js
  Cache-Control: no-cache
/v3/index.html
  Cache-Control: no-cache
/.well-known/assetlinks.json
  Content-Type: application/json
H
echo "app_dist: $(find app_dist -type f | wc -l) files"

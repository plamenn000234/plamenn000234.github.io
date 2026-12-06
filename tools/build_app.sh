#!/usr/bin/env bash
# Builds the app address (app.toquebook.app, Cloudflare Pages project "toquebook-app") into app_dist/.
# The app is already built and committed in v3/; this only copies what the app needs, at the same paths
# as on plamenn000234.github.io, so every link and the saved-data hand-over keep working.
set -euo pipefail
rm -rf app_dist && mkdir -p app_dist
cp -r v3 r img .well-known app_dist/
cp index.html 404.html index.json learn.json manifest.json sw.js privacy.html terms.html \
   icon-192.png icon-512.png icon-maskable-512.png app_dist/
# tech card link posters for the site (toquebook.app links to app.toquebook.app/og/<id>.jpg): the site project
# stays far below the 20,000-file limit of Cloudflare Pages. The site pages built here are thrown away.
tmp=$(mktemp -d)
SITE_OUT="$tmp/site" CARD_OG_DIR=app_dist/og python3 tools/build_site.py
rm -rf "$tmp"
# the site (toquebook.app) is the one for search engines; the posters stay open for link previews and Google Images
printf 'User-agent: *\nAllow: /og/\nDisallow: /\n' > app_dist/robots.txt
# the old address checks this before it moves anyone here
printf '{"app":"toquebook"}\n' > app_dist/alive.json
# the Android app 3.1 checks this list and downloads changed tech cards from toquebook-app.pages.dev
cp drops.json app_dist/
python3 tools/data_manifest.py app_dist
cat > app_dist/_headers <<'H'
/*
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy: frame-ancestors 'self'
  X-Frame-Options: SAMEORIGIN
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

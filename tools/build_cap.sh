#!/usr/bin/env bash
# Builds what goes inside the Android app (Capacitor, android-cap/) into cap_dist/: the app (v3/) and all its data
# (tech cards, Learn, pictures), at the same paths as on app.toquebook.app. Capacitor serves these files at
# https://app.toquebook.app/ inside the app, so saved data stays where the 2.x app kept it and nothing needs the network.
set -euo pipefail
rm -rf cap_dist && mkdir -p cap_dist
cp -r v3 r img lessons cap_dist/
cp -rL es cap_dist/es && rm cap_dist/es/ing.json cap_dist/es/collections.json
rm -f cap_dist/v3/sw.js # the files are already on the phone: no offline worker
cp index.json learn.json drops.json manifest.json privacy.html terms.html icon-192.png icon-512.png icon-maskable-512.png cap_dist/
printf '{"app":"toquebook"}\n' > cap_dist/alive.json
python3 tools/data_manifest.py cap_dist
# Start page. Phones that had 2.x keep its offline workers and saved copies for this address: drop them once, so they
# can never answer instead of the built-in app (saved data, bb-* in localStorage, is not touched), then open /v3/.
cat > cap_dist/index.html <<'H'
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Toquebook</title>
<style>html{background:#F3F3F1}</style><script>
(function(){var go=function(){location.replace("/v3/index.html"+location.search+location.hash)};
var t=setTimeout(go,1500);
Promise.all([
 navigator.serviceWorker?navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister()}))}):0,
 self.caches?caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("cs3-")==0||k.indexOf("bb-")==0}).map(function(k){return caches.delete(k)}))}):0
]).then(function(){clearTimeout(t);go()},function(){clearTimeout(t);go()});})();
</script></head><body></body></html>
H
echo "cap_dist: $(find cap_dist -type f | wc -l) files, $(du -sh cap_dist | cut -f1)"

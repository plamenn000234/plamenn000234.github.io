"""Writes data.json into a build folder: a short hash of every data file the app reads (index.json, learn.json,
drops.json, r/*.json, lessons/*.json). The Android app 3.1 has these files built in and compares this list with the one on the
server (toquebook-app.pages.dev/data.json), then downloads only the files that changed.
Usage: python3 tools/data_manifest.py <build folder>"""
import hashlib, json, os, sys

out = sys.argv[1]
files = ["index.json", "learn.json", "drops.json"] + sorted("r/" + f for f in os.listdir(os.path.join(out, "r")) if f.endswith(".json"))
files += sorted("lessons/" + f for f in os.listdir(os.path.join(out, "lessons")) if f.endswith(".json"))  # Learn lesson text, one file per module
f = {}
for p in files:
    with open(os.path.join(out, p), "rb") as h:
        f[p] = hashlib.sha1(h.read()).hexdigest()[:12]
v = hashlib.sha1(json.dumps(f, sort_keys=True).encode()).hexdigest()[:12]
with open(os.path.join(out, "data.json"), "w") as h:
    json.dump({"v": v, "f": f}, h, separators=(",", ":"))
print(f"data.json: {len(f)} files, version {v}")

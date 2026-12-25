"""Writes data.json into a build folder: a short hash of every data file the app reads (index.json, learn.json,
drops.json, r/*.json, lessons/*.json; "es": the Spanish card texts, which only an app in Spanish downloads). The Android app 3.1 has these files built in and compares this list with the one on the
server (toquebook-app.pages.dev/data.json), then downloads only the files that changed.
Usage: python3 tools/data_manifest.py <build folder>"""
import hashlib, json, os, sys

out = sys.argv[1]
files = ["index.json", "learn.json", "drops.json"] + sorted("r/" + f for f in os.listdir(os.path.join(out, "r")) if f.endswith(".json"))
files += sorted("lessons/" + f for f in os.listdir(os.path.join(out, "lessons")) if f.endswith(".json"))  # Learn lesson text, one file per module
def sums(paths):
    return {p: hashlib.sha1(open(os.path.join(out, p), "rb").read()).hexdigest()[:12] for p in paths}


f, es = sums(files), sums(sorted("es/" + x for x in os.listdir(os.path.join(out, "es"))))
v = hashlib.sha1(json.dumps([f, es], sort_keys=True).encode()).hexdigest()[:12]
with open(os.path.join(out, "data.json"), "w") as h:
    json.dump({"v": v, "f": f, "es": es}, h, separators=(",", ":"))
print(f"data.json: {len(f)} + {len(es)} files, version {v}")

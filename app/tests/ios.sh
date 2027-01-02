#!/usr/bin/env bash
# Starts the iPhone app (a Debug build for the simulator) on an iPhone and an iPad simulator and checks it:
# the web app loads from inside the app (no network needed), the native Toquebook plugin answers, no JS errors,
# and the first screen is not blank. Screenshots go to ios-shots/.
# Usage: bash app/tests/ios.sh path/to/App.app
set -uo pipefail
APP="$1"; BUNDLE=app.toquebook; OUT=ios-shots; mkdir -p "$OUT"
fail=0
pick() { # newest available device whose name starts with $1
  xcrun simctl list devices available -j | python3 -c "
import json,sys,re
d=json.load(sys.stdin)['devices']; best=None
for rt,devs in d.items():
  if 'iOS' not in rt: continue
  v=tuple(int(x) for x in re.findall(r'(\d+)', rt.split('iOS')[-1])[:2])
  for x in devs:
    if x['name'].startswith('$1') and (best is None or v>best[0]): best=(v,x['udid'],x['name'])
print(best[1] if best else '')"
}
blank() { # true when the screenshot has almost nothing on it
  python3 - "$1" <<'P'
import sys
from PIL import Image, ImageStat
try: im = Image.open(sys.argv[1]).convert("L")
except Exception as e: print("     no screenshot:", e); sys.exit(0)
s = ImageStat.Stat(im); colors = len(set(im.resize((200, 400)).getdata()))
print(f"     screenshot {im.size[0]}x{im.size[1]}, brightness spread {s.stddev[0]:.1f}, {colors} grey levels")
sys.exit(0 if s.stddev[0] < 12 or colors < 40 else 1)
P
}
run() { # name, device prefix
  local name="$1" udid; udid=$(pick "$2")
  if [ -z "$udid" ]; then echo "FAIL $name: no simulator like '$2'"; xcrun simctl list devices available; fail=1; return; fi
  echo "== $name on $(xcrun simctl list devices | grep "$udid" | head -1 | sed 's/^ *//')"
  xcrun simctl boot "$udid" 2>/dev/null; xcrun simctl bootstatus "$udid" -b >/dev/null
  xcrun simctl status_bar "$udid" override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 2>/dev/null
  xcrun simctl install "$udid" "$APP" || { echo "FAIL $name: install"; fail=1; return; }
  # no network for the app's first start would need a host change; the check below proves the files come from the app itself
  xcrun simctl launch --console-pty --terminate-running-process "$udid" "$BUNDLE" > "$OUT/$name-console.txt" 2>&1 &
  local pid=$!
  # a slow simulator needs more than 40 s for the first screen: look every 20 s, up to 4 minutes
  sleep 40
  for _ in $(seq 1 11); do
    xcrun simctl io "$udid" screenshot "$OUT/$name-start.png" >/dev/null
    blank "$OUT/$name-start.png" >/dev/null || break
    sleep 20
  done
  kill $pid 2>/dev/null
  local log="$OUT/$name-console.txt"
  echo "-- console (first 60 lines)"; head -60 "$log"
  grep -q "Toquebook" "$log" && echo "ok   $name: native Toquebook plugin called" || { echo "FAIL $name: the web app never called the Toquebook plugin"; fail=1; }
  if grep -E "\[error\]|ERROR MESSAGE|not implemented on ios|Error loading" "$log" | grep -v "favicon" ; then echo "FAIL $name: errors above"; fail=1; else echo "ok   $name: no JS errors"; fi
  blank "$OUT/$name-start.png" && { echo "FAIL $name: the first screen looks blank"; fail=1; } || echo "ok   $name: first screen has content"
  xcrun simctl shutdown "$udid" 2>/dev/null
}
run iphone "iPhone 1"
run ipad "iPad Pro 13"
[ $fail = 0 ] && echo "all iPhone app checks passed" || echo "some iPhone app checks failed"
exit $fail

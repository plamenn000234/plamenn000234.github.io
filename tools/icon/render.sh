#!/usr/bin/env bash
# Draws the app icon again and writes every icon file (site, app, Android, Google Play). About 3 minutes on 4 cores.
# Needs Python 3.13: python3 -m venv /tmp/ve && /tmp/ve/bin/pip install bpy scipy pillow && PY=/tmp/ve/bin/python tools/icon/render.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PY=${PY:-python3}; export OUT=${OUT:-$(mktemp -d)} GRID=1400 CX=.04 CY=-.017
S=tools/icon/smear.py
SIZE=1024 SPP=64 HALF=1.06 $PY $S iconSq             # square: Google Play, icon-512, icon-192
SIZE=1024 SPP=48 HALF=1.15 $PY $S iconMask           # maskable: all inside the 80% circle
SIZE=864 SPP=64 HALF=1.56 LAYER=fg $PY $S iconFg     # Android layers, 108 dp: all inside the 66 dp circle
SIZE=864 SPP=12 HALF=1.56 LAYER=cut $PY $S iconCut   # one-colour icon (Android 13 themed icons)
SIZE=432 SPP=24 HALF=1.56 LAYER=bg $PY $S iconBg
$PY tools/icon/assets.py . "$OUT"

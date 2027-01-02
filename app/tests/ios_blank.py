"""Says if a screenshot of the iPhone app shows a real screen. Exit code 1 = it looks blank. Usage: ios_blank.py shot.png [name]"""
import sys
from PIL import Image, ImageStat

shot, name = sys.argv[1], (sys.argv + ["app"])[2]
im = Image.open(shot).convert("L")
spread = ImageStat.Stat(im).stddev[0]
small = im.resize((200, 400))
levels = sum(1 for n in small.histogram() if n)
print(f"     screenshot {im.size[0]}x{im.size[1]}, brightness spread {spread:.1f}, {levels} grey levels")
if spread < 12 or levels < 40:
    print(f"FAIL {name}: the first screen looks blank")
    sys.exit(1)
print(f"ok   {name}: first screen has content")

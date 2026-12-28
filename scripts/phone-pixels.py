# Pixel diff of scripts/phone-pixels.mjs's pairs: lists every pair that differs (bounding box, changed pixels).
#   ~/.venvs/hc-geo/bin/python scripts/phone-pixels.py <OUT dir>
import glob, os, sys
from PIL import Image, ImageChops

d = sys.argv[1].rstrip("/") + "/"
n = bad = 0
for f in sorted(glob.glob(d + "before-*.png")):
    a = Image.open(f).convert("RGB")
    c = Image.open(f.replace("before-", "after-")).convert("RGB")
    n += 1
    if a.size != c.size:
        print("SIZE", os.path.basename(f)[7:], a.size, c.size)
        bad += 1
        continue
    diff = ImageChops.difference(a, c)
    box = diff.getbbox()
    if box:
        px = sum(1 for v in diff.convert("L").get_flattened_data() if v) if hasattr(diff, "get_flattened_data") else sum(1 for v in diff.convert("L").getdata() if v)
        print("DIFF", os.path.basename(f)[7:], box, px, "px")
        bad += 1
print(f"{n} pairs, {n - bad} identical, {bad} differ")

"""Prepare a photo or certificate for the site.

python tools/image.py INPUT KIND NAME [--crop left,top,right,bottom]

KIND is "certificates" or "photos". Writes the large and the small version to
public/media/KIND and prints the "ratio" value to copy into content/content.json.
Each one is made twice: AVIF for nearly every browser, because it is half as heavy, and WebP for the rest.
Needs Pillow 11.3 or newer: pip install pillow
"""
import argparse, os
from PIL import Image, ImageOps

SIZES = {"certificates": (1500, 560), "photos": (1800, 760)}

a = argparse.ArgumentParser()
a.add_argument("input"); a.add_argument("kind", choices=SIZES); a.add_argument("name")
a.add_argument("--crop", help="left,top,right,bottom in pixels, to cut a certificate out of a screenshot")
o = a.parse_args()

im = ImageOps.exif_transpose(Image.open(o.input)).convert("RGB")  # also drops location data
if o.crop:
    im = im.crop(tuple(int(x) for x in o.crop.split(",")))
folder = os.path.join(os.path.dirname(__file__), "..", "public", "media", o.kind)
os.makedirs(folder, exist_ok=True)
for size, end in zip(SIZES[o.kind], ("", "-small")):
    v = im.copy(); v.thumbnail((size, size), Image.LANCZOS)
    path = os.path.join(folder, f"{o.name}{end}"); v.save(f"{path}.webp", quality=82, method=6); v.save(f"{path}.avif", quality=52 if end else 58, speed=3)
    print(f"{o.name}{end}  {v.width}x{v.height}  AVIF {os.path.getsize(path + '.avif')//1024} KB, WebP {os.path.getsize(path + '.webp')//1024} KB")
    if not end: ratio = f"{v.width}/{v.height}"
print(f'"image": "{o.name}", "ratio": "{ratio}"')

"""Turn the renders of the scale models into the files the website needs.

python tools/models/finish.py FOLDER

FOLDER holds what tools/models/render.py wrote. For a model that is wide-NAME.png and tall-NAME.png
with their numbers, wide-NAME-map.png and tall-NAME-map.png. They become the same kinds of files in
public/media/live as tools/live.py makes of a photo, and a link preview in public/og. The barley
plants and the soil of the game go to public/media/plants. What is not in FOLDER is left as it is.
Needs: pip install numpy pillow opencv-python-headless
"""
import os, sys
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); PUBLIC = os.path.join(HERE, "..", "..", "public"); OUT = os.path.join(PUBLIC, "media", "live"); PLANTS = os.path.join(PUBLIC, "media", "plants")
SLUGS = {"rice-and-maize": "heat-and-rain", "solar-pump": "solar-pumps", "city-forest": "miyawaki-forests", "bokashi": "bokashi-bd"}
FAR = 1.53  # as in app/live/sets.js
size = lambda f: f"{os.path.getsize(f) / 1024:.0f} KB"


def save(im, name, width, quality, old=0):
    v = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS) if im.width != width else im
    path = os.path.join(OUT, name); v.save(f"{path}.avif", quality=quality, speed=2)
    if old: v.save(f"{path}.webp", quality=old, method=6)
    print(f"  {name} {v.width}x{v.height} {size(path + '.avif')}" + (f", {size(path + '.webp')}" if old else ""))


def numbers(path, name, width):
    """Four grey panels: how near a point is, how far the wind may bend it, how loose it is, its own moment."""
    a = cv2.imread(path, cv2.IMREAD_UNCHANGED); a = a[..., 2::-1].astype(np.float32) / (65535 if a.dtype == np.uint16 else 255)
    near, tall, own = a[..., 0], a[..., 1], a[..., 2]; k = a.shape[1] / 960
    z = 1 + (1 - near) * (39 / 25.5 - 1); d = np.clip((1 / z - 1 / FAR) / (1 - 1 / FAR), 0, 1)
    there = (tall > 0.003).astype(np.float32); blur = lambda x, s: cv2.GaussianBlur(x, (0, 0), s * k)
    own = np.where(there > 0, own, 0); weight = blur(there, 9); own = blur(own * there, 9) / np.maximum(weight, 1e-3) * (weight > 1e-3) + 0.5 * (weight <= 1e-3)
    # the plain floor next to an edge moves together with the edge, which then stays clean
    reach = round(20 * k); d = blur(cv2.dilate(d, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * reach + 1,) * 2)), 9)
    sway = blur(cv2.dilate(tall, np.ones((round(7 * k) | 1,) * 2, np.uint8)), 2.5)
    w, h = width, round(width * a.shape[0] / a.shape[1]); grey = lambda x: (np.clip(cv2.resize(x, (w, h), interpolation=cv2.INTER_AREA), 0, 1) * 255 + 0.5).astype(np.uint8)
    sheet = np.vstack([np.hstack([grey(d), grey(sway)]), np.hstack([grey(np.zeros_like(d)), grey(own)])])
    path = os.path.join(OUT, f"{name}-map.webp"); Image.fromarray(sheet).save(path, quality=94, method=6); print(f"  {name}-map {sheet.shape[1]}x{sheet.shape[0]} {size(path)}")


folder = sys.argv[1]; os.makedirs(os.path.join(PUBLIC, "og"), exist_ok=True)
here = lambda name: os.path.exists(os.path.join(folder, f"{name}.png"))
for name, slug in SLUGS.items():
    if not here(f"wide-{name}") or not here(f"tall-{name}"): continue
    print(name)
    wide, high = (Image.open(os.path.join(folder, f"{k}-{name}.png")).convert("RGB") for k in ("wide", "tall"))
    save(wide, f"{name}-small", 1040, 52); save(wide, f"{name}-still", 1040, 52, 76)
    cut = round(wide.height * 4 / 3); left = (wide.width - cut) // 2; save(wide.crop((left, 0, left + cut, wide.height)), f"{name}-card", 720, 50, 72)
    save(high, f"{name}-tall", min(1280, high.width), 56); save(high, f"{name}-tall-small", 800, 52); save(high, f"{name}-tall-still", 960, 54, 78)
    numbers(os.path.join(folder, f"wide-{name}-map.png"), name, 320); numbers(os.path.join(folder, f"tall-{name}-map.png"), f"{name}-tall", 320)
    h = round(wide.width * 630 / 1200); top = (wide.height - h) // 2; wide.crop((0, top, wide.width, top + h)).resize((1200, 630), Image.LANCZOS).save(os.path.join(PUBLIC, "og", f"{slug}.jpg"), quality=84, optimize=True, progressive=True)

# edges stay clean when the colours are weighed with how solid they are
plant = lambda name, width: (lambda im: im.convert("RGBa").resize((width, round(width * im.height / im.width)), Image.LANCZOS).convert("RGBA"))(Image.open(os.path.join(folder, f"plant-{name}.png")).convert("RGBA"))
for kind in ("two-gold", "two-black", "six-gold", "six-black"):
    if here(f"plant-{kind}"):
        im = plant(kind, 360); path = os.path.join(PLANTS, f"barley-{kind}"); im.save(f"{path}.avif", quality=54, speed=1); im.save(f"{path}.webp", quality=78, method=6); print(kind, im.size, size(path + ".avif"))
if all(here(f"plant-f{i}") for i in range(6)):
    row = [plant(f"f{i}", 104) for i in range(6)]; sheet = Image.new("RGBA", (104 * 6, row[0].height))
    for i, im in enumerate(row): sheet.paste(im, (i * 104, 0))
    path = os.path.join(PLANTS, "visitors.webp"); sheet.save(path, quality=80, method=6); print("visitors", sheet.size, size(path))
if here("soil"): path = os.path.join(PLANTS, "soil.webp"); Image.open(os.path.join(folder, "soil.png")).convert("RGBA").save(path, quality=70, method=6); print("soil", size(path))

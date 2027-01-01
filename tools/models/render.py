"""Render the scale models and the barley plants of the website.

python tools/models/render.py FOLDER [NAME...]

NAME is a model from models.py (rice-and-maize, solar-pump, city-forest, bokashi), or plants, or
soil. Without a name everything is rendered, which takes about two hours on a small computer
without a graphics card. Add --quick for a small and grainy try in a minute.
Writes to FOLDER what tools/models/finish.py turns into the files for the website.
Needs: pip install bpy (this is Blender. Made with version 5.3)
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from models import MODELS, bpy, clean, data, shoot, studio
import barley
from soil import soil

words = [a for a in sys.argv[1:] if not a.startswith("--")]; quick = "--quick" in sys.argv
folder = os.path.abspath(words[0]); names = words[1:] or [*MODELS, "plants", "soil"]; os.makedirs(folder, exist_ok=True)
to = lambda name: os.path.join(folder, f"{name}.png")


def model(name):
    build, nearer, lower = MODELS[name]
    for kind, size, numbers in (("wide", (1920, 1080), (960, 540)), ("tall", (1280, 1440), (640, 720))):
        clean(); view = build()
        if kind == "tall":
            x, y, z = view["target"]; view.update(dist=view["dist"] * nearer, target=(x, y, z + lower))
        if quick: size = tuple(s // 4 for s in size)
        studio(size, 12 if quick else 128, **view)
        bpy.context.scene.cycles.adaptive_threshold = .1 if quick else .012
        shoot(to(f"{kind}-{name}"))
        data(to(f"{kind}-{name}-map"), numbers, view["dist"] - 4.5, view["dist"] + 9)


for name in names:
    if name == "plants":
        for kind in barley.KINDS: barley.picture(kind, 120 if quick else 400, 8 if quick else 160, to(f"plant-{kind}"))
        for kind in barley.SMALL: barley.picture(kind, 104 if quick else 208, 8 if quick else 120, to(f"plant-{kind}"))
    elif name == "soil": soil(800 if quick else 1600, 8 if quick else 96, to("soil"))
    else: model(name)

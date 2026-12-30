"""Make the two small font files of the site from Archivo (SIL Open Font License 1.1).

python tools/font.py

app/fonts/archivo.woff2       letters, numbers and signs of English text
app/fonts/archivo-more.woff2  accented letters, only loaded when a name or a review has one

Only the weights (400 to 700) and widths (100 to 114) that app/styles/site.css uses are kept, so the
first file is a third of the original. Needs: pip install fonttools brotli, and npm install for the original.
"""
import json, os
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, "..")
SOURCE = os.path.join(ROOT, "node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2")

def make(name, keep):
    f = TTFont(SOURCE); have = set(f.getBestCmap()); o = subset.Options()
    o.layout_features = ["kern", "liga", "tnum", "lnum", "mark", "mkmk", "ccmp", "locl"]; o.hinting = False; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=have & keep); s.subset(f)
    f = instancer.instantiateVariableFont(f, {"wght": (400, 700), "wdth": (100, 114)}); f.flavor = "woff2"
    path = os.path.join(ROOT, "app/fonts", name); f.save(path); print(name, round(os.path.getsize(path) / 1024, 1), "KB", len(have & keep), "letters")

text = {ord(c) for c in open(os.path.join(ROOT, "content/content.json"), encoding="utf-8").read()}
first = set(range(0x20, 0x7F)) | {0xA0, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026} | {c for c in text if c < 0x2500}
make("archivo.woff2", first)
make("archivo-more.woff2", set(range(0xA1, 0x2500)) - first)
extra = sorted(c for c in text if c > 0x7E and c not in (0x2018, 0x2019, 0x201C, 0x201D, 0x2013, 0x2014, 0x2026, 0xA0))
print("unicode-range of the first file: U+0020-007E, U+00A0, U+2013-2014, U+2018-2019, U+201C-201D, U+2026" + "".join(f", U+{c:04X}" for c in extra))

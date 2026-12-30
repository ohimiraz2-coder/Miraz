"""Turn a photo into a living picture for the site.

python tools/live.py NAME PHOTO

NAME is one of the recipes at the end of this file. Writes to public/media/live:
  NAME.avif, NAME-small.avif   the photo, or what is far away in it, for computers and for phones
  NAME-mid, NAME-front         what stands in front, cut out with soft edges
  ...-map.webp                 four grey panels: how near, how far the wind bends it, how loose, its own moment
  NAME-still.avif, .webp       the photo as it was taken, for the first second and for calm devices
  NAME-card.avif, .webp        the same, cropped for the project cards on a phone
How each picture moves is set in app/live/sets.js.

For a new photo: add a line for it to sets.js, copy the recipe that is most like it, look at
depth.png and front.png in the folder tools/check and correct the numbers. People, hands, stakes
and buildings must get no wind. When the wind in sets.js changes, run the tool again.

Needs: pip install numpy pillow opencv-python-headless onnxruntime pymatting
and Depth Anything V1 large (Apache 2.0) as tools/depth.onnx, from
https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v1.0.0/depth_anything_vitl14.onnx
"""
import copy, os, re, sys
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "media", "live")
SETS = os.path.join(HERE, "..", "app", "live", "sets.js")
CHECK = os.path.join(HERE, "check")
CARDS = ("trial", "early")  # shown on project cards

clamp = lambda x, a=0, b=1: np.clip(x, a, b)
def smooth(x, a, b): t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t)
def oval(w, h=None): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (w, h or w))
def blur(x, s): return cv2.GaussianBlur(x.astype(np.float32), (0, 0), s)


def depth(photo, name):
    """How near every point is, 0 to 1. One look at the whole photo, then closer looks at parts of it."""
    kept = os.path.join(CHECK, f"{name}-depth.npz")
    if os.path.exists(kept): k = np.load(kept); return k["whole"].astype(np.float32), k["fine"].astype(np.float32)
    import onnxruntime as ort
    o = ort.SessionOptions(); o.enable_mem_pattern = False; o.enable_cpu_mem_arena = False
    net = ort.InferenceSession(os.path.join(HERE, "depth.onnx"), o, providers=["CPUExecutionProvider"])
    def look(im):
        h, w = im.shape[:2]; k = 518 / min(h, w); W, H = max(14, round(w * k / 14) * 14), max(14, round(h * k / 14) * 14)
        x = (cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC) - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
        return cv2.resize(net.run(None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0].squeeze(), (w, h), interpolation=cv2.INTER_CUBIC)
    h, w = photo.shape[:2]; whole = look(photo); lo, hi = np.percentile(whole, 0.2), np.percentile(whole, 99.8); whole = (whole - lo) / (hi - lo)
    side = int(min(h, w) * 0.62); n = lambda length: int(np.ceil((length - side) / (side * 0.55))) + 1
    edge = np.minimum(np.arange(side), side - 1 - np.arange(side)); win = smooth(np.minimum.outer(edge, edge).astype(np.float32), 0, 0.22 * side) + 1e-4
    total, weight = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
    for y in np.linspace(0, h - side, n(h)).astype(int):
        for x in np.linspace(0, w - side, n(w)).astype(int):
            p, q = look(photo[y:y + side, x:x + side]), whole[y:y + side, x:x + side]
            a, b = np.polyfit(p[::8, ::8].ravel(), q[::8, ::8].ravel(), 1); a = max(a, 1e-4)
            total[y:y + side, x:x + side] += (p * a + b) * win; weight[y:y + side, x:x + side] += win
    fine = total / weight; fine = clamp(fine - blur(fine, w * 0.05) + blur(whole, w * 0.05)); whole = clamp(whole)
    np.savez_compressed(kept, whole=whole.astype(np.float16), fine=fine.astype(np.float16))
    return whole, fine


class Shot:
    def __init__(s, name, photo, near=1, far=6, mix=0.5):
        s.name, s.im = name, cv2.imread(photo)[..., ::-1].astype(np.float32) / 255
        whole, fine = depth(s.im, name)
        s.H, s.W = s.im.shape[:2]; s.A = s.W / s.H; s.h = 864 if s.H >= s.W else round(864 * s.H / s.W); s.w = round(s.h * s.A)
        s.w -= s.w % 2; s.h -= s.h % 2; s.near, s.far = near, far
        s.d = cv2.resize(whole * (1 - mix) + fine * mix, (s.w, s.h), interpolation=cv2.INTER_AREA)
        s.v, s.u = np.mgrid[0:s.h, 0:s.w].astype(np.float32); s.u = (s.u + 0.5) / s.w; s.v = (s.v + 0.5) / s.h
        s.small = cv2.resize(s.im, (s.w, s.h), interpolation=cv2.INTER_AREA); s.hsv = cv2.cvtColor(s.small, cv2.COLOR_RGB2HSV)
        cv2.imwrite(os.path.join(CHECK, "depth.png"), cv2.applyColorMap((s.d * 255).astype(np.uint8), cv2.COLORMAP_INFERNO))

    def z(s, d=None): d = s.d if d is None else d; return 1 / ((1 - d) / s.far + d / s.near)
    def poly(s, *points): m = np.zeros((s.h, s.w), np.uint8); cv2.fillPoly(m, [np.array(points, np.int32)], 1); return m > 0
    def height(s, horizon, eye, d=None): z = s.z(d); return (horizon + eye / z - s.v) * z  # above the ground

    def moment(s, freq=5, deep=1.1, seed=1, d=None):
        """Plants beside each other move alike, plants further away move later."""
        z = s.z(blur(s.d if d is None else d, 3)); x, y = (s.u - 0.5) * s.A * z * freq + 50, np.log(z) * deep + 50
        r = np.random.default_rng(seed).random((256, 256)).astype(np.float32); at = lambda i, j: r[j % 256, i % 256]
        i, j = np.floor(x).astype(int), np.floor(y).astype(int); a, b = smooth(x - i, 0, 1), smooth(y - j, 0, 1)
        return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b

    def calm(s, near, sway, own, seen, limit=0.4):
        """Neighbours move together. Where the wind of sets.js would still pull the photo apart or fold it, it blows less."""
        line = re.search(rf"^  {s.name}: (.*)$", open(SETS).read(), re.M).group(1); n = lambda k: float(re.search(rf"\b{k}: ([\d.]+)", line).group(1))
        own = blur(own, 12); sway = blur(sway, 3); half = slice(None, None, 2), slice(None, None, 2)
        z = s.z(near)[half]; x = (s.u[half] - 0.5) * s.A * z; a = x * 1.4 + z * 0.5; o = own[half] * 3.1416; seen = np.broadcast_to(seen, near.shape)[half]
        for _ in range(5):
            worst = np.zeros_like(z)
            for t in np.arange(0, 42, 0.6): # the same wind as in engine.js
                g = 0.5 + 0.28 * np.sin(a * 1.7 - t * 1.05 + 0.9 * np.sin(z * 0.7 - t * 0.31)) + 0.22 * np.sin(a * 3.1 - t * 1.73 + x * 1.3)
                bend = n("sway") * (n("lean") * (g - 0.5) + (0.3 + 0.7 * g) * (0.6 * np.sin(t * 1.55 + o) + 0.3 * np.sin(t * 2.7 + o * 1.9)))
                worst = np.maximum(worst, np.abs(np.gradient(sway[half] * bend / z * s.h / 2, axis=1)))
            less = blur(cv2.erode(clamp(limit / np.maximum(worst * seen, 1e-3)).astype(np.float32), oval(9)), 8); sway = sway * cv2.resize(less, (s.w, s.h))
        return sway, own

    def save(s, near, sway, loose, own, photo=None, part="", grow=0):
        grey = lambda x: (clamp(x) * 255 + 0.5).astype(np.uint8)
        near = cv2.dilate(near.astype(np.float32), oval(2 * grow + 1)) if grow else near
        if sway.max() > 0:
            cutout = photo is not None and photo.shape[2] == 4; seen = cv2.resize(photo[..., 3].astype(np.float32), (s.w, s.h), interpolation=cv2.INTER_AREA) > 0.05 if cutout else 1
            sway, own = s.calm(near, sway, own, seen)
        near, sway, loose, own = (cv2.resize(np.broadcast_to(x, (s.h, s.w)).astype(np.float32), (s.w // 3, s.h // 3), interpolation=cv2.INTER_AREA) for x in (near, sway, loose, own))
        sheet = np.vstack([np.hstack([grey(near), grey(sway)]), np.hstack([grey(loose), grey(own)])])
        Image.fromarray(sheet).save(os.path.join(OUT, f"{s.name}{part}-map.webp"), quality=95, method=6)
        photo = s.im if photo is None else photo
        for end, size, quality in (("", 1080, 52), ("-small", 720, 48)): s.picture(photo, f"{s.name}{part}{end}", size, quality)

    def picture(s, photo, name, size, quality, old=0):
        """AVIF is half as heavy as WebP. `old` also writes a WebP of that quality, for browsers that do not know AVIF."""
        k = min(1, size / min(photo.shape[:2])); x = cv2.resize(photo.astype(np.float32), (round(photo.shape[1] * k), round(photo.shape[0] * k)), interpolation=cv2.INTER_AREA)
        im = Image.fromarray((clamp(x) * 255 + 0.5).astype(np.uint8)); path = os.path.join(OUT, name); im.save(f"{path}.avif", quality=quality, speed=3)
        if old: im.save(f"{path}.webp", quality=old, method=6)
        print(f"{name}  {x.shape[1]}x{x.shape[0]}  {os.path.getsize(path + '.avif') // 1024} KB")

    def still(s):
        s.picture(s.im, f"{s.name}-still", 720, 50, 66)
        if s.name in CARDS:
            line = re.search(rf"^  {s.name}: .*?at: \[([\d.]+), ([\d.]+)\]", open(SETS).read(), re.M); high = round(s.W * 3 / 4); top = round((s.H - high) * float(line.group(2)))
            s.picture(s.im[top:top + high], f"{s.name}-card", 540, 50, 66)


def fill(im, known):
    """Smooth colour for places that are not known, from everything around them."""
    steps = [(im * known[..., None], known.astype(np.float32))]
    while min(steps[-1][1].shape) > 4: steps.append(tuple(cv2.pyrDown(x) for x in steps[-1]))
    out = steps[-1][0] / np.maximum(steps[-1][1], 1e-4)[..., None]
    for c, w in reversed(steps[:-1]):
        k = clamp(w)[..., None]; out = c / np.maximum(w, 1e-4)[..., None] * k + cv2.pyrUp(out, dstsize=c.shape[1::-1]) * (1 - k)
    return out


def edges(known):
    """For every point, the row and column of the nearest known one."""
    dist, lab = cv2.distanceTransformWithLabels((~known).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    y, x = np.nonzero(known); by, bx = np.zeros((2, lab.max() + 1), np.int32); by[lab[known]], bx[lab[known]] = y, x
    return dist, by[lab], bx[lab]


def lines(im, known):
    """Hidden places filled along the grain of the photo, so that awns and stems go on in their own direction. Also says how clear the grain is."""
    grey = cv2.cvtColor(im.astype(np.float32), cv2.COLOR_RGB2GRAY); sure = cv2.erode(known.astype(np.uint8), oval(9)).astype(np.float32); H, W = known.shape
    gx, gy = cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1); t = np.dstack([gx * gx, gx * gy, gy * gy]) * sure[..., None]
    w = blur(sure, 14); a, b, c = np.moveaxis(fill(blur(t, 14) / np.maximum(w, 1e-3)[..., None], clamp(w * 4)), 2, 0)
    way = (0.5 * np.arctan2(2 * b, a - c)).astype(np.float32); clear = np.sqrt((a - c) ** 2 + 4 * b * b) / (a + c + 1e-6); fx, fy = -np.sin(way), np.cos(way)
    y, x = np.nonzero(~known); total, weight = np.zeros((len(y), 3), np.float32), np.zeros(len(y), np.float32)
    for side in (1, -1):
        px, py, ox, oy = x.astype(np.float32), y.astype(np.float32), fx[y, x] * side, fy[y, x] * side; there = np.zeros(len(y), bool)
        for step in range(1, 240):
            i, j = np.clip(np.rint(py), 0, H - 1).astype(int), np.clip(np.rint(px), 0, W - 1).astype(int); u, v = fx[i, j], fy[i, j]; turn = np.where(u * ox + v * oy < 0, -1, 1).astype(np.float32); u, v = u * turn, v * turn
            px, py, ox, oy = np.where(there, px, px + u), np.where(there, py, py + v), u, v; inside = (px >= 0) & (py >= 0) & (px <= W - 1) & (py <= H - 1)
            now = ~there & inside; now[now] = sure[np.rint(py[now]).astype(int), np.rint(px[now]).astype(int)] > 0
            if now.any(): total[now] += cv2.remap(im.astype(np.float32), px[now][None], py[now][None], cv2.INTER_LINEAR)[0] / step; weight[now] += 1 / step; there |= now
            if there.all(): break
    out = im.astype(np.float32).copy(); out[y, x] = total / np.maximum(weight, 1e-6)[:, None]; seen = np.ones((H, W), np.float32); seen[y, x] = weight > 0
    return out, clear * blur(seen, 2)


def behind(im, known, soft):
    """What was hidden: the grain goes on where there is one, or else the surroundings are folded over their edge."""
    dist, by, bx = edges(known); H, W = known.shape; Y, X = np.mgrid[0:H, 0:W]
    y, x = np.clip(2 * by - Y, 0, H - 1), np.clip(2 * bx - X, 0, W - 1); ok = known[y, x]
    out = np.where(ok[..., None], im[y, x], soft); k = clamp((dist - 14) / 40)[..., None]; out = out * (1 - k) + blur(out, 2.2) * k
    k = (blur(~ok & ~known, 4) * ~known)[..., None]; out = out * (1 - k) + soft * k
    grain, clear = lines(im, known); k = smooth(clear, 0.25, 0.5)[..., None]; return np.where(known[..., None], im, out * (1 - k) + grain * k)


def cut(s, core, inner=3, outer=5, spread=5):
    """Cut `core` (a mask at map size) out of the photo. Gives the cut out, what is behind it, and the depth of both."""
    from pymatting import estimate_alpha_cf, estimate_foreground_ml
    k = 1080 / min(s.W, s.H); W, H = round(s.W * k), round(s.H * k); im = cv2.resize(s.im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float64)
    half = (W // 2, H // 2); m = (cv2.resize(core.astype(np.float32), half) > 0.5).astype(np.uint8)
    tri = np.where(cv2.erode(m, oval(2 * inner + 1)) > 0, 1.0, np.where(cv2.dilate(m, oval(2 * outer + 1)) > 0, 0.5, 0.0))
    a = clamp(cv2.resize(clamp(estimate_alpha_cf(cv2.resize(im, half, interpolation=cv2.INTER_AREA), tri)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC))
    g = im.mean(2).astype(np.float32); box = lambda x: cv2.blur(x, (7, 7), borderType=cv2.BORDER_REFLECT)  # the edge follows the photo
    c = (box(g * a) - box(g) * box(a)) / (box(g * g) - box(g) ** 2 + 2e-4); a = clamp(box(c) * g + box(box(a) - c * box(g)))
    a = clamp((a - 0.04) / 0.92).astype(np.float64)
    front, back = estimate_foreground_ml(im, a, return_background=True); known = a < 0.02
    soft = fill(np.where(known[..., None], im, back).astype(np.float32), (a < 0.35) * np.where(known, 1, 0.35))
    back = np.where(known[..., None], im, behind(im.astype(np.float32), cv2.dilate((a > 0.02).astype(np.uint8), oval(7)) == 0, soft))
    front = np.where((a > 0.05)[..., None], front, fill(front.astype(np.float32), (a > 0.6).astype(np.float32)))
    there = cv2.resize(a.astype(np.float32), (s.w, s.h), interpolation=cv2.INTER_AREA)
    def spreads(d, ok): _, y, x = edges(ok); return d[y, x]
    df = blur(spreads(cv2.medianBlur(cv2.dilate(s.d.astype(np.float32), oval(2 * spread + 1)), 5), there > 0.5), 1.6)
    db = spreads(s.d, cv2.dilate((there > 0.05).astype(np.uint8), oval(9)) == 0); db = np.where(there > 0.02, blur(db, 4), db)
    cv2.imwrite(os.path.join(CHECK, "front.png"), (clamp(front * a[..., None] + np.array([0.25, 0.45, 0.95]) * (1 - a[..., None])) * 255).astype(np.uint8)[..., ::-1])
    return np.dstack([clamp(front), a]), clamp(back), df.astype(np.float32), db.astype(np.float32)


def largest(m, least=0, count=1):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); order = 1 + np.argsort(-st[1:, 4])[:count or None]
    return np.isin(lab, [i for i in order if st[i, 4] > least])


# ---------- recipes, one for each picture ----------

def field(name, photo, horizon, eye, top, seed):
    """A whole field in the wind, in one piece."""
    s = Shot(name, photo); d = blur(s.d, 14) # one soft slope: single plants must not pull at each other
    sway = blur(smooth(s.height(horizon, eye, d), 0, 0.45), 8) * smooth(s.v, *top) * (0.45 + 0.55 * smooth(d, 0.1, 0.42))
    s.save(d, sway, 0.12 * sway, s.moment(4.5, 1.3, seed, d)); s.still()

def ripen(photo): field("ripen", photo, 0.43, 1.05, (0.435, 0.485), 8)
def early(photo): field("early", photo, 0.335, 1.15, (0.345, 0.395), 9)

def prepare(photo):
    s = Shot("prepare", photo, far=5, mix=0.35); d = blur(s.d, 0.8); nil = np.zeros_like(s.d)
    hat = d - cv2.morphologyEx(d, cv2.MORPH_OPEN, oval(61, 41))
    thin = largest((hat > 0.075) & (s.v > 0.38) & (d > 0.55), 900, 0); thin = (thin & ((s.u < 0.8) | (s.v < 0.6))) | ((hat > 0.12) & (s.u > 0.83) & (s.v > 0.7))
    thin = cv2.morphologyEx(thin.astype(np.uint8), cv2.MORPH_CLOSE, oval(5)) > 0
    hand = largest(cv2.morphologyEx(((d > 0.5) & (cv2.dilate(thin.astype(np.uint8), oval(5)) == 0)).astype(np.uint8), cv2.MORPH_OPEN, oval(15)), 6000, 0).astype(np.uint8)
    shut = cv2.erode(cv2.morphologyEx(np.pad(hand, 60, mode="edge"), cv2.MORPH_CLOSE, oval(51))[60:-60, 60:-60], oval(3, 13))
    hand = (hand > 0) | ((shut > 0) & (cv2.dilate(thin.astype(np.uint8), oval(9)) > 0) & (s.u < 0.8)); hand = cv2.morphologyEx(hand.astype(np.uint8), cv2.MORPH_OPEN, oval(21)) > 0
    spike, rest, d1, d2 = cut(s, thin, 2, 4); size = rest.shape[1::-1]; under = cv2.dilate(thin.astype(np.uint8), oval(13)) > 0
    finger = s.poly((322, 405), (341, 402), (356, 399), (385, 393), (396, 391), (396, 425), (322, 425)) # it goes on behind the spike
    skin = fill(rest.astype(np.float32), (cv2.resize((hand & ~under).astype(np.float32), size) > 0.9).astype(np.float32)); k = blur(cv2.resize((finger & under).astype(np.float32), size), 1.2)[..., None]
    rest = rest * (1 - k) + skin * k; hand |= finger; air = under & ~hand & (s.v < 0.48); green = fill(rest.astype(np.float32), (cv2.resize((~hand & ~under).astype(np.float32), size) > 0.9).astype(np.float32))
    k = blur(cv2.resize(air.astype(np.float32), size), 1.2)[..., None]; rest = rest * (1 - k) + green * k
    b = copy.copy(s); b.im = rest.astype(np.float32); b.H, b.W = rest.shape[:2]; b.d = np.where(hand, np.maximum(d2, 0.55), d2).astype(np.float32)
    palm, rest, d3, d4 = cut(b, hand, 3, 4); d4 = blur(d4, 15) * 0.62
    s.save(d4, smooth(-s.v, -1, -0.35) * 0.9 + 0.1, nil + 0.04, s.moment(3, 1.1, 3, d4), rest, grow=1)
    s.save(d3, nil, nil, nil, palm, "-mid")
    s.save(d1, clamp((1.02 - s.v) / 0.62) ** 1.4 * 0.24, nil, np.where(s.u < 0.5, 0.2, np.where(s.u < 0.8, 0.55, 0.9)), spike, "-front"); s.still()

def cross(photo):
    s = Shot("cross", photo, far=5); lift = lambda foot, p: clamp((foot - s.v) / foot) ** p
    gap = s.poly((393, 345), (391, 372), (388, 402), (384, 450), (381, 500), (378, 550), (376, 578), (383, 558), (393, 518), (398, 500), (404, 468), (407, 440), (409, 400), (411, 345)) \
        | s.poly((412, 480), (410, 500), (408, 520), (406, 540), (430, 540), (430, 480)) # the awns between the stem and the leaf are far behind them
    front, back, df, db = cut(s, (blur(s.d, 1.2) > np.where(s.u > 0.86, 0.66, 0.5)) & ~gap)
    db = blur(db, 10); s.save(db, 0.2 + 0.5 * lift(1, 0.8), 0 * s.v + 0.05, s.moment(3, 1, 2, db), back)
    s.save(df, 0.6 * lift(1.02, 1.25), 0.12 * lift(1, 1.5), s.moment(4.5, 0.6, 5, np.full_like(s.d, 0.7)), front, "-front"); s.still()

def trial(photo):
    s = Shot("trial", photo, mix=0.35); d = blur(s.d, 0.7); nil = np.zeros_like(s.d)
    stake = largest((d > 0.82) & (s.u > 0.42) & (s.u < 0.62) & (s.v > 0.47) & ~((s.v > 0.65) & ((s.u < 0.47) | (s.u > 0.575))))
    front, back, df, db = cut(s, stake, 2, 4, 4)
    bags = ((s.hsv[..., 1] < 0.2) & (s.hsv[..., 2] > 0.6) & (s.v > 0.305) & (s.v < 0.69) & (np.abs(s.u - 0.53) > 0.075)).astype(np.float32)
    bags = clamp(blur(cv2.dilate(cv2.morphologyEx(bags, cv2.MORPH_OPEN, oval(3)), oval(11)), 5) * 1.2)
    green = clamp(blur((s.small[..., 1] - s.small[..., 0] * 0.96) * 5, 9)); sway = smooth(s.height(0.27, 0.95, db), 0.06, 0.6) * smooth(s.v, 0.285, 0.33) * (0.2 + 0.8 * green)
    db = blur(db, 7); s.save(db, blur(sway, 6), 0.1 * sway + 0.8 * bags, s.moment(5, 1, 7, db), back); s.save(df, nil, nil, nil + 0.3, front, "-front"); s.still()

def protect(photo):
    s = Shot("protect", photo, mix=0.35); d = blur(s.d, 0.7); X, Y = s.u * s.w, s.v * s.h; nil = np.zeros_like(s.d)
    near = s.poly((255, 640), (270, 575), (284, 556), (300, 556), (345, 630), (340, 655), (306, 650), (306, 864), (248, 864)) & ((d > 0.8) | ((d > 0.5) & (Y < 640) & (X > 276)))
    stakes = near | s.poly((179, 490), (191, 490), (190, 640), (187, 700), (178, 700), (180, 590)) | s.poly((169, 549), (190, 556), (190, 577), (168, 568)) \
        | s.poly((148, 476), (156, 478), (152, 600), (140, 726), (132, 726), (143, 590)) | s.poly((140, 504), (150, 508), (150, 522), (140, 516)) | s.poly((-5, 540), (6, 548), (30, 680), (68, 864), (-5, 864))
    front, back, df, db = cut(s, stakes, 2, 3, 4)
    bags = ((s.hsv[..., 1] < 0.22) & (s.hsv[..., 2] > 0.62) & (s.v > 0.455) & (s.v < 0.62) & (X > 95)).astype(np.float32)
    bags = clamp(blur(cv2.dilate(cv2.morphologyEx(bags, cv2.MORPH_OPEN, oval(3)), oval(9)), 4) * 1.2)
    green = clamp(blur((s.small[..., 1] - s.small[..., 0] * 0.96) * 5, 9)); sway = smooth(s.height(0.418, 0.95, db), 0.1, 0.62) * smooth(s.v, 0.425, 0.47) * smooth(X, 95, 190) * (0.25 + 0.75 * green)
    db = blur(db, 7); s.save(db, blur(sway, 6), 0.1 * sway + 0.9 * bags, s.moment(5, 1, 4, db), back)
    hang = blur(s.poly((286, 560), (300, 560), (350, 640), (345, 660), (292, 640)) * smooth(Y, 572, 640), 5); s.save(df, nil, hang * 0.8, nil + 0.3, front, "-front"); s.still()

def harvest(photo):
    s = Shot("harvest", photo, far=5, mix=0.4); d = blur(s.d, 0.8); g = (s.u < 0.12) & (s.v > 0.45) & (s.v < 0.98); a, b = np.polyfit(s.v[g], d[g], 1)
    load = np.where(s.v <= 0.4, d > 0.42, d - np.maximum(a * s.v + b, 0) > 0.085) & ~((s.v > 0.7) & (s.u < 0.86)); load = largest(cv2.morphologyEx(load.astype(np.uint8), cv2.MORPH_OPEN, oval(4)), 2500, 0)
    front, back, df, db = cut(s, load, 3, 5, 3); db = blur(db, 2); tree = smooth(-s.v, -0.3, -0.2) * smooth(-s.u, -0.46, -0.34)
    s.save(db, tree * 0.55, tree * 0.55, s.moment(9, 1.3, 3, db), back, grow=1)
    straw = clamp(blur((s.small[..., 0] > 0.34) & (s.hsv[..., 0] > 12) & (s.hsv[..., 0] < 62) & (s.hsv[..., 1] > 0.12), 7) * 1.15)
    free = smooth(np.hypot((s.u - 0.6) * s.A, s.v - 0.4), 0.05, 0.24) * straw * smooth(-s.u, -0.8, -0.62) * smooth(s.v, 0.155, 0.22)
    own = blur(cv2.resize(np.random.default_rng(12).random((10, 8)).astype(np.float32), (s.w, s.h), interpolation=cv2.INTER_CUBIC), 6); s.save(df, free * 0.5, free * 0.6, own, front, "-front"); s.still()

def measure(photo):
    s = Shot("measure", photo, far=5, mix=0.3); d = blur(s.d, 1.6)
    straw = smooth(-s.v, -0.425, -0.36) * clamp(blur((s.hsv[..., 0] > 18) & (s.hsv[..., 0] < 58) & (s.hsv[..., 1] > 0.25) & (s.hsv[..., 2] > 0.3), 8) * 1.2) * smooth(d, 0.08, 0.16)
    s.save(d, straw * 0.35, straw * 0.45, s.moment(6, 1.5, 4, d), grow=1); s.still()

def select(photo):
    s = Shot("select", photo, far=3.2, mix=0); d = blur(s.d, 2.2)
    s.save(d, 0 * d, smooth(-s.v, -0.7, -0.5) * 0.35, s.moment(5, 1.5, 4, d)); s.still()


if __name__ == "__main__":
    recipes = [prepare, cross, protect, ripen, harvest, measure, select, trial, early]
    if len(sys.argv) != 3 or sys.argv[1] not in [r.__name__ for r in recipes]: sys.exit(__doc__ + "\nRecipes: " + ", ".join(r.__name__ for r in recipes))
    os.makedirs(OUT, exist_ok=True); os.makedirs(CHECK, exist_ok=True)
    {r.__name__: r for r in recipes}[sys.argv[1]](sys.argv[2])

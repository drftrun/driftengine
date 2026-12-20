"""
Hair, as it grows: a cut is a few hundred locks, each a line from its root to its tip and how wide it is on the way. Nothing
here is a card yet. Whoever draws somebody makes those out of the lines, many and fine or few and broad, so a phone and a
desk wear the same cut, and how full it is stays a thing to set.

A line is kept beside the point of the head nearest to each of its places, so it follows whatever head it is put on.

    blender -b --factory-startup --python grow.py -- <person.npz> <hair.npz>
"""
import math
import sys

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

src, out = sys.argv[sys.argv.index("--") + 1 :]
G = np.load(src)
names = [str(n) for n in G["names"]]
STEPS = 11
#: Grown on a head between the man's and the woman's.
P = (G["male"] + G["female"]) / 2
BOUND = (G["male_bound"] + G["female_bound"]) / 2
EYE, HEAD = BOUND[names.index("leftEye")], BOUND[names.index("head")]
on_head = np.where(G["from_head"] >= 0)[0]
keep = np.zeros(len(P), bool)
keep[on_head] = True
TRI = [tuple(map(int, t)) for t in G["tri"] if keep[t].all() or P[t, 1].min() > HEAD[1] - 0.45]
TREE = BVHTree.FromPolygons([Vector(p) for p in P], TRI)
SCALP = []
for a, b, c in TRI:
    if min(G["scalp"][[a, b, c]]) < 0.5:
        continue
    p, q, r = (Vector(P[v]) for v in (a, b, c))
    n = (q - p).cross(r - p)
    SCALP.append((n.length / 2, (p + q + r) / 3, n.normalized(), float(G["over"][[a, b, c]].mean())))
TOP = max(f[1].y for f in SCALP)
UP = Vector((0, 1, 0))


def ramp(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def spread(count, rng, where=lambda p: True):
    """Places to grow from, evenly over the scalp and never in rows."""
    faces = [f for f in SCALP if where(f[1])]
    area = np.array([f[0] for f in faces])
    pick = rng.choice(len(faces), count * 14, p=area / area.sum())
    p = np.array([faces[k][1] for k in pick]) + rng.normal(0, 0.0025, (len(pick), 3))
    chosen, far = [0], np.linalg.norm(p - p[0], axis=1)
    while len(chosen) < count:
        i = int(far.argmax())
        chosen.append(i)
        far = np.minimum(far, np.linalg.norm(p - p[i], axis=1))
    got = []
    for i in chosen:
        near, n, _, _ = TREE.find_nearest(Vector(p[i]))
        got.append((near, n))
    return got


def drift(p, size=0.045, seed=0.0):
    """A way that changes slowly from place to place: hair that grows side by side goes side by side."""
    q = p / size
    return Vector((math.sin(q.y * 1.7 + q.z * 1.1 + seed) + 0.5 * math.sin(q.x * 2.9 - q.z * 2.3 + seed * 2), math.sin(q.z * 1.5 - q.x * 1.3 + seed * 1.7) + 0.5 * math.sin(q.y * 2.7 + q.x * 2.1 + seed), math.sin(q.x * 1.6 + q.y * 1.2 + seed * 0.6))) / 1.5


class Cut:
    """What has been laid so far. `swings`: how far each step of a lock goes its own way, 0 at the head and 1 where it hangs free."""

    def __init__(self):
        self.lines, self.normals, self.root, self.tip, self.shade, self.swings, self.cards = [], [], [], [], [], [], []

    def lock(self, line, normals, root, tip, shade, swings=0.0, cards=1.0):
        line, normals = [p.copy() for p in line], [n.copy() for n in normals]
        for _ in range(2):
            line = [line[0]] + [(a + b * 2 + c) / 4 for a, b, c in zip(line, line[1:], line[2:])] + [line[-1]]
            normals = [normals[0]] + [(a + b * 2 + c).normalized() for a, b, c in zip(normals, normals[1:], normals[2:])] + [normals[-1]]
        # Every lock has as many steps as every other, evenly along it.
        far = np.concatenate([[0], np.cumsum([(b - a).length for a, b in zip(line, line[1:])])])
        at = np.linspace(0, far[-1], STEPS + 1)
        L, M = np.array(line), np.array(normals)
        self.lines.append(np.stack([np.interp(at, far, L[:, k]) for k in range(3)], 1))
        self.normals.append(np.stack([np.interp(at, far, M[:, k]) for k in range(3)], 1))
        self.root.append(root)
        self.tip.append(tip)
        self.shade.append(shade)
        self.swings.append([min(1.0, max(0.0, swings * (s / STEPS - 0.12) / 0.88)) for s in range(STEPS + 1)])
        self.cards.append(cards)


def comb(start, normal, way, length, layer, fall, lift, curl=None, steps=STEPS, stay=0.0):
    """A line off the skull at `way`, held `layer` metres over it, falling as much as `fall` says. `stay` draws it back to that layer wherever it stands off."""
    at, line, norms = start.copy(), [start - normal * 0.003], [normal]
    way = (way + normal * lift).normalized()
    for s in range(steps):
        t = (s + 1) / steps
        way = (way - UP * fall * 0.24 * (0.35 + t) + (curl(at, t) if curl else Vector((0, 0, 0)))).normalized()
        at = at + way * length / steps
        near, nn, _, _ = TREE.find_nearest(at)
        over, want = (at - near).dot(nn), layer * min(1.0, 0.35 + 1.3 * t)
        if over < want:
            at = near + nn * want
            way = (way - nn * min(0.0, way.dot(nn))).normalized()
        elif stay and over < 0.06:
            at = at - nn * (over - want) * stay
            way = (way - nn * max(0.0, way.dot(nn)) * stay).normalized()
        line.append(at.copy())
        norms.append(nn.copy())
    return line, norms


def crown(p):
    """0 at the sides and the back of the neck, 1 on top."""
    return ramp((p.y - EYE[1] - 0.040) / 0.050)


def front(p):
    return ramp((p.z - (EYE[2] - 0.085)) / 0.05) * crown(p)


def round_(p, whorl):
    """Away from the whorl, along the skull."""
    near, n, _, _ = TREE.find_nearest(p)
    away = p - whorl
    flow = away - n * away.dot(n)
    return flow.normalized() if flow.length > 1e-3 else Vector((1, 0, 0))


def by_ear(p):
    """Where the nearest skin to a hair is an ear, and a hair laid along it would stand straight out."""
    return abs(p.x) > 0.060 and EYE[2] - 0.150 < p.z < EYE[2] - 0.060 and p.y < EYE[1] + 0.030


WHORL = Vector((0.020, TOP - 0.006, EYE[2] - 0.158))


def edges(cut, rng, count, long=(0.014, 0.030), way=Vector((0, -0.9, -0.35))):
    """The short hair at the line itself, which no cut reaches and no head is without."""
    rim = [f for f in SCALP if f[3] < 0.014 and not by_ear(f[1])]
    for k in range(count):
        _, c, n, _ = rim[int(rng.integers(len(rim)))]
        to = way if c.z < EYE[2] - 0.06 else Vector((0.4 * math.copysign(1, c.x), 0.6, -0.8))
        line, norms = comb(c + Vector(rng.normal(0, 0.002, 3)), n, to + Vector(rng.normal(0, 0.2, 3)), rng.uniform(*long), 0.0022, 0.2, 0.12)
        cut.lock(line, norms, 0.0030, 0.0015, 0.62, 0, 0.25)


def short(rng):
    """Two fingers long on top, combed forward and a little over, and shorter down the sides: what most people have."""
    cut = Cut()
    for c, n in spread(470, rng):
        hi, fr = crown(c), front(c)
        flow = round_(c, WHORL).lerp(Vector((-0.45, 0.0, 0.90)), 0.55 * hi)
        if hi < 0.6:
            flow = flow.lerp(Vector((0, -0.95, -0.28)), 0.75 * (1 - hi))
        flow = (flow + drift(c, 0.040) * 0.10 + Vector(rng.normal(0, 0.04, 3))).normalized()
        long = (0.020 + 0.026 * hi - 0.004 * fr) * rng.uniform(0.88, 1.12)
        layer = 0.0022 + (0.0016 + 0.0085 * hi) * rng.uniform(0.1, 1)
        line, norms = comb(c, n, flow, long, layer, 0.40, 0.10 + 0.26 * hi, stay=0.35)
        cut.lock(line, norms, 0.0105, 0.0070, 0.50 + 0.50 * min(1, layer / 0.010), 0)
    edges(cut, rng, 190, (0.009, 0.016))
    return cut


def swept(rng):
    """Long on top, lifted off the forehead and laid back over to one side, short round the ears."""
    cut = Cut()
    for c, n in spread(360, rng):
        hi, fr = crown(c), front(c)
        flow = round_(c, WHORL).lerp(Vector((-0.50, 0.30, -0.78)), 0.80 * hi)
        if hi < 0.6:
            flow = flow.lerp(Vector((0, -0.80, -0.60)), 0.78 * (1 - hi))
        flow = (flow + drift(c, 0.045) * 0.09 + Vector(rng.normal(0, 0.035, 3))).normalized()
        long = (0.022 + 0.066 * hi) * rng.uniform(0.88, 1.10)
        layer = 0.0026 + (0.0022 + 0.0150 * hi + 0.010 * fr) * rng.uniform(0.15, 1)
        line, norms = comb(c, n, flow, long, layer, 0.22, 0.10 + 0.42 * fr, stay=0.30 - 0.22 * fr)
        cut.lock(line, norms, 0.0155, 0.0085, 0.46 + 0.54 * min(1, layer / 0.018), 0.12 * hi)
    edges(cut, rng, 200, (0.010, 0.019))
    return cut


def curly(rng):
    """It goes round and round, and stands as high as it is long."""
    cut = Cut()
    for c, n in spread(360, rng):
        hi = crown(c)
        turn, start, big = rng.choice([-1, 1]), rng.uniform(0, 6.28), rng.uniform(0.006, 0.0105)
        long = (0.050 + 0.030 * hi) * rng.uniform(0.8, 1.15)
        out_ = (n + drift(c, 0.05) * 0.35 - UP * 0.30 * (1 - hi)).normalized()
        u = out_.cross(UP if abs(out_.y) < 0.9 else Vector((1, 0, 0))).normalized()
        v = out_.cross(u)
        line, norms, steps = [c - n * 0.003], [n], 22
        for s in range(steps):
            t = (s + 1) / steps
            a = start + turn * t * 11.5
            r = big * min(1.0, t * 3)
            p = c + out_ * (long * 0.50 * t) + (u * (math.cos(a) - math.cos(start)) + v * (math.sin(a) - math.sin(start))) * r - UP * 0.010 * t * t
            near, nn, _, _ = TREE.find_nearest(p)
            if (p - near).dot(nn) < 0.004:
                p = near + nn * 0.004
            line.append(p)
            norms.append((p - Vector((0, EYE[1] + 0.02, EYE[2] - 0.10))).normalized())
        cut.lock(line, norms, 0.0080, 0.0058, 0.55 + 0.45 * rng.uniform(0, 1), 0.15)
    edges(cut, rng, 150, (0.010, 0.020))
    return cut


def long(rng):
    """Parted at one side, close over the head, and down past the shoulders."""
    cut, part = Cut(), 0.012
    for c, n in spread(400, rng):
        hi, sx = crown(c), 1 if c.x > part else -1
        away = min(1.0, abs(c.x - part) / 0.070)
        behind = ramp((EYE[2] - 0.085 - c.z) / 0.05)
        flow = Vector((sx * (0.95 - 0.80 * away) * (1 - 0.7 * behind), 0.05 - 0.95 * away - 0.5 * behind, -0.10 - 0.42 * behind))
        flow = (flow + drift(c, 0.05) * 0.05 + Vector(rng.normal(0, 0.022, 3))).normalized()
        length = (0.33 + 0.05 * behind + 0.07 * hi) * rng.uniform(0.86, 1.05)
        layer = 0.0030 + (0.0020 + 0.0095 * hi) * rng.uniform(0, 1)
        wave, face = rng.uniform(0, 6.28), 1.0 if c.z > EYE[2] - 0.065 else 0.0

        def curl(p, t, sx=sx, face=face, wave=wave):
            # Off the brow and past the cheek, then down in a slow wave and in again at its ends.
            off = Vector((sx * 0.34, 0, -0.42)) * face * ramp((p.y - (EYE[1] - 0.05)) / 0.05)
            in_ = Vector((-sx * 0.10, 0, 0)) * ramp((EYE[1] - 0.12 - p.y) / 0.10)
            return off + in_ + Vector((math.sin(t * 8 + wave), 0, math.cos(t * 7 + wave))) * 0.055 * t

        line, norms = comb(c, n, flow, length, layer, 2.6, 0.04 + 0.10 * hi, curl, steps=24, stay=0.55)
        cut.lock(line, norms, 0.0165, 0.0100, 0.48 + 0.52 * min(1, layer / 0.012), 0.80)
    # Both sides of the parting, so that no more of the head shows there than does.
    for k in range(70):
        z = EYE[2] - 0.015 - 0.125 * (k % 35) / 35
        p, n, _, _ = TREE.ray_cast(Vector((part, TOP + 0.1, z)), Vector((0, -1, 0)), 0.3)
        if p is None or p.y < EYE[1] + 0.045:
            continue
        sx = 1 if k % 2 else -1
        line, norms = comb(p + Vector((sx * 0.0012, 0, 0)), n, Vector((sx, 0.05, -0.12)) + Vector(rng.normal(0, 0.03, 3)), 0.34 * rng.uniform(0.85, 1.05), 0.0055 + 0.004 * rng.uniform(0, 1), 2.6, 0.10, steps=24, stay=0.6)
        cut.lock(line, norms, 0.0150, 0.0095, 0.85, 0.80)
    edges(cut, rng, 130, (0.012, 0.022))
    return cut


def gathered(cut, rng, knot, count, arch=0.30):
    """All of it drawn back over the skull to one place."""
    for c, n in spread(count, rng):
        hi = crown(c)
        layer = 0.0032 + (0.003 + 0.011 * hi) * rng.uniform(0, 1) ** 1.2
        line, norms, at, steps = [c - n * 0.003], [n], c.copy(), 12
        for s in range(steps):
            t = (s + 1) / steps
            to = knot - at
            at = at + (to.normalized() + UP * arch * hi * (1 - t)).normalized() * to.length / (steps - s)
            near, nn, _, _ = TREE.find_nearest(at)
            want = layer * min(1.0, 0.30 + 2.6 * t) * (1 - 0.45 * t)
            if t < 0.93:
                at = near + nn * max(want, min((at - near).dot(nn), want * 1.6))
            line.append(at.copy())
            norms.append(nn.copy())
        line[-1] = knot + (line[-1] - knot) * 0.25 + Vector(rng.normal(0, 0.003, 3))
        cut.lock(line, norms, 0.0125, 0.0060, 0.46 + 0.54 * min(1, layer / 0.013), 0)
    rim = [f for f in SCALP if f[3] < 0.012 and not by_ear(f[1])]
    for k in range(150):
        _, c, n, _ = rim[int(rng.integers(len(rim)))]
        line, norms = comb(c + Vector(rng.normal(0, 0.002, 3)), n, (knot - c).normalized() + Vector(rng.normal(0, 0.18, 3)), rng.uniform(0.016, 0.038), 0.0022, 0.06, 0.10)
        cut.lock(line, norms, 0.0030, 0.0015, 0.62, 0, 0.25)


def ponytail(rng):
    """Drawn back, tied high, and the rest of it goes where they went."""
    cut = Cut()
    mid = Vector((0, EYE[1] + 0.02, EYE[2] - 0.10))
    at, n, _, _ = TREE.ray_cast(mid, Vector((0, 0.72, -1)).normalized(), 0.4)
    knot = at + n * 0.016
    gathered(cut, rng, knot, 250)
    out_ = (knot - mid).normalized()
    side = Vector((1, 0, 0))
    up = out_.cross(side).normalized()
    ring = lambda a: side * math.cos(a) + up * math.sin(a)
    for k in range(26):
        a, far = k / 26 * 2 * math.pi, 0.004 + 0.014 * rng.uniform(0, 1)
        line = [knot + out_ * far + ring(a + j * 0.35) * 0.0135 for j in range(STEPS + 1)]
        cut.lock(line, [(p - knot).normalized() for p in line], 0.0060, 0.0055, 0.36, 0, 0.3)
    for k in range(70):
        a, r = rng.uniform(0, 2 * math.pi), math.sqrt(rng.uniform(0, 1))
        length, p = 0.33 * rng.uniform(0.72, 1.06), knot + out_ * 0.008 + ring(a) * 0.012 * r
        way = (out_ + UP * 0.42 + ring(a) * 0.55 * r).normalized()
        line, norms, wave, steps = [p.copy()], [ring(a).normalized()], rng.uniform(0, 6.28), 18
        for s in range(steps):
            t = (s + 1) / steps
            sway = Vector((math.sin(t * 7 + wave), 0, 0.4 * math.cos(t * 6 + wave))) * 0.10 * t
            way = (way + Vector((0, -1, -0.03)) * 0.25 + sway - ring(a) * 0.07 * r * t).normalized()
            p = p + way * length / steps
            near, nn, _, _ = TREE.find_nearest(p)
            if (p - near).dot(nn) < 0.020:
                p = near + nn * 0.020
            line.append(p.copy())
            norms.append((norms[0] + Vector((0, 0, -0.6))).normalized())
        cut.lock(line, norms, 0.0130, 0.0060, 0.56 + 0.44 * r, 1.0, 1.4)
    return cut


def bun(rng):
    """Drawn back and wound round itself, low on the back of the head."""
    cut = Cut()
    mid = Vector((0, EYE[1] + 0.02, EYE[2] - 0.10))
    at, n, _, _ = TREE.ray_cast(mid, Vector((0, 0.30, -1)).normalized(), 0.4)
    knot = at + n * 0.014
    gathered(cut, rng, knot, 270, 0.22)
    out_ = (knot - mid).normalized()
    side = Vector((1, 0, 0))
    up = out_.cross(side).normalized()
    for k in range(120):
        # Round a ball, each lock a piece of the way, some over others.
        a, tilt, r = rng.uniform(0, 6.28), rng.uniform(-0.9, 0.9), 0.026 * rng.uniform(0.86, 1.06)
        line, norms = [], []
        for j in range(STEPS + 1):
            b = a + j / STEPS * 2.6
            d = (side * math.cos(b) + up * math.sin(b)) * math.cos(tilt) + out_ * math.sin(tilt + 0.25 * math.sin(b * 2 + a))
            line.append(knot + out_ * 0.016 + d * r * (1.0 if abs(d.dot(out_)) < 0.5 else 0.94))
            norms.append(d)
        cut.lock(line, norms, 0.0120, 0.0100, 0.60 + 0.40 * rng.uniform(0, 1), 0, 0.8)
    return cut


def crest(rng):
    """Shaved at the sides and up in the middle."""
    cut = Cut()
    strip = lambda p: abs(p.x) < 0.020 + 0.004 * math.sin(p.z * 60) and p.y > EYE[1] + 0.030 or (abs(p.x) < 0.018 and p.z < EYE[2] - 0.14 and p.y > EYE[1] - 0.02)
    for c, n in spread(170, rng, strip):
        fr = ramp((c.z - (EYE[2] - 0.11)) / 0.10)
        way = (n + Vector((-c.x * 9, 0, -0.18 + 0.25 * fr)) + Vector(rng.normal(0, 0.07, 3))).normalized()
        line, norms = comb(c, n, way, (0.066 - 0.014 * (1 - fr)) * rng.uniform(0.85, 1.1), 0.006, -0.10, 0.9)
        side = Vector((math.copysign(1, c.x + rng.normal(0, 0.006)), 0.1, 0))
        cut.lock(line, [side] * len(line), 0.0130, 0.0045, 0.55 + 0.45 * rng.uniform(0, 1), 0.12, 1.3)
    return cut


def beard(rng):
    """Short, downwards, and round the mouth: worn with any cut."""
    cut, faces = Cut(), []
    for a, b, c in TRI:
        if min(G["beard"][[a, b, c]]) < 0.35:
            continue
        p, q, r = (Vector(P[v]) for v in (a, b, c))
        n = (q - p).cross(r - p)
        faces.append((n.length / 2, (p + q + r) / 3, n.normalized(), 0))
    global SCALP
    was, SCALP = SCALP, faces
    chin = Vector(P[G["marks"][8]])
    for c, n in spread(620, rng):
        mid = Vector((c.x * 0.5, -1.0, 0.18 if c.y > chin.y - 0.01 else 0.5))
        line, norms = comb(c, n, mid + Vector(rng.normal(0, 0.10, 3)), rng.uniform(0.009, 0.015), 0.0014, 0.2, 0.22)
        cut.lock(line, norms, 0.0052, 0.0030, 0.55 + 0.35 * rng.uniform(0, 1), 0, 0.45)
    SCALP = was
    return cut


CUTS = {"short": (short, 4), "swept": (swept, 7), "curly": (curly, 5), "long": (long, 11), "ponytail": (ponytail, 8), "bun": (bun, 9), "crest": (crest, 3), "beard": (beard, 6)}
got = {}
heads = [Vector(p) for p in P]
NEAR = np.where(keep & (P[:, 1] > HEAD[1] - 0.04))[0]
from mathutils.kdtree import KDTree

kd = KDTree(len(NEAR))
for i in NEAR:
    kd.insert(heads[i], int(i))
kd.balance()
for name, (make, seed) in CUTS.items():
    cut = make(np.random.default_rng(seed))
    L = np.array(cut.lines)
    root = np.array([kd.find(Vector(l[0]))[1] for l in L])
    # A whole lock goes with the place it grows from: a head is another size, and the hair on it is not stretched.
    got.update({f"{name}.at": L.astype(np.float32), f"{name}.normal": np.array(cut.normals, np.float32), f"{name}.on": root, f"{name}.root": np.array(cut.root), f"{name}.tip": np.array(cut.tip), f"{name}.shade": np.array(cut.shade), f"{name}.swings": np.array(cut.swings), f"{name}.cards": np.array(cut.cards)})
    print("HAIR", name, len(L), "locks, longest", round(float(np.linalg.norm(np.diff(L, axis=1), axis=2).sum(1).max()), 3))
got["head"] = P[NEAR] * 0 + P[NEAR]
np.savez_compressed(out, steps=STEPS, **got)

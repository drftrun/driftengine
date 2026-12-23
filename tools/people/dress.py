"""
What real people wear, cut from the body itself. A garment is the part of the skin it covers, lifted off it, drawn smooth
where cloth goes straight over a hollow, and folded where cloth breaks. Each is worked out on the man, the woman, the heavy
one and the strong one at once, so it fits whoever is between them, and it follows the bones the skin under it follows.

    python3 dress.py <person.npz> <clothes.npz>
"""
import sys
from collections import defaultdict

import numpy as np
from scipy.spatial import ConvexHull, cKDTree

src, out = sys.argv[1:3]
G = dict(np.load(src))
names = [str(n) for n in G["names"]]
J = {n: G["male_bound"][k] for k, n in enumerate(names)}
BODY = np.stack([G["male"], G["female"], G["male"] + G["heavy"], G["male"] + G["strong"]])
W = np.zeros((len(G["male"]), len(names)))
np.put_along_axis(W, G["joints"].astype(int), G["share"], 1)
TRI, OPEN = G["tri"], G["open"]
OWN, TRIM, SOLE, DARK = range(4)


def ramp(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def facing(P, tri):
    n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
    o = np.zeros_like(P)
    for k in range(3):
        np.add.at(o, tri[:, k], n)
    return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)


SKIN = [(P, facing(P, TRI)) for P in BODY]
TREES = [cKDTree(P) for P in BODY]
of = lambda w, *ns: w[..., [names.index(n) for n in ns]].sum(-1)
DIGITS = tuple(f"{f}{k}" for f in ("Index", "Middle", "Ring", "Pinky", "Thumb") for k in (1, 2, 3))
ARM = ("UpperArm", "LowerArm", "Hand", "Fingers", *DIGITS)


class Cloth:
    """A surface in every shape at once, with what each point of it follows and how open to the light it is."""

    def __init__(self, P, tri, w, air):
        self.P, self.tri, self.w, self.air = P, np.array(tri), w, air
        self.part = np.zeros(P.shape[1], int)
        #: What is a hem, whose points a lighter garment keeps the longest: a ragged edge is seen before anything else.
        self.hem = np.zeros(P.shape[1])

    def points(self):
        return self.P[0]

    def edges(self):
        e = np.concatenate([self.tri[:, [0, 1]], self.tri[:, [1, 2]], self.tri[:, [2, 0]]])
        return np.unique(np.sort(e, 1), axis=0)

    def rims(self):
        """Its open edges, each as a ring of points in order."""
        seen = {(a, b) for f in self.tri for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}
        nxt = {a: b for a, b in seen if (b, a) not in seen}
        rings = []
        while nxt:
            first = next(iter(nxt))
            ring = [first]
            while ring[-1] in nxt:
                b = nxt.pop(ring[-1])
                if b == first:
                    break
                ring.append(b)
            if len(ring) > 3:
                rings.append(np.array(ring))
        return rings

    def finer(self):
        """Each triangle as four."""
        e = self.edges()
        at = {(a, b): k + self.P.shape[1] for k, (a, b) in enumerate(map(tuple, e))}
        self.P = np.concatenate([self.P, (self.P[:, e[:, 0]] + self.P[:, e[:, 1]]) / 2], 1)
        self.w = np.concatenate([self.w, (self.w[e[:, 0]] + self.w[e[:, 1]]) / 2])
        self.air = np.concatenate([self.air, (self.air[e[:, 0]] + self.air[e[:, 1]]) / 2])
        self.part = np.concatenate([self.part, np.minimum(self.part[e[:, 0]], self.part[e[:, 1]])])
        self.hem = np.concatenate([self.hem, np.minimum(self.hem[e[:, 0]], self.hem[e[:, 1]])])
        t = []
        for a, b, c in self.tri:
            ab, bc, ca = (at[(min(x, y), max(x, y))] for x, y in ((a, b), (b, c), (c, a)))
            t += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
        self.tri = np.array(t)
        return self

    def drawn(self, ease, rounds, share=0.5):
        """Smooth, and nowhere nearer to the skin than `ease` says of each place. Its edges stay where they were cut."""
        e, n = self.edges(), self.P.shape[1]
        rings = self.rims()
        rim = np.zeros(n, bool)
        for r in rings:
            rim[r] = True
        count = np.bincount(e.ravel(), minlength=n)[:, None]
        for turn in range(rounds):
            for s in range(len(self.P)):
                P = self.P[s]
                m = np.zeros_like(P)
                np.add.at(m, e[:, 0], P[e[:, 1]])
                np.add.at(m, e[:, 1], P[e[:, 0]])
                Q = np.where(rim[:, None], P, P * (1 - share) + m / count * share)
                for r in rings:
                    Q[r] = P[r] * 0.5 + (np.roll(P[r], 1, 0) + np.roll(P[r], -1, 0)) * 0.25
                self.P[s] = self.off(Q, s, ease)
        return self

    def off(self, Q, s, ease):
        near, normal = SKIN[s]
        d, i = TREES[s].query(Q, k=4)
        g = 1 / np.maximum(d, 1e-5) ** 2
        g = (g / g.sum(1, keepdims=True))[..., None]
        b, nn = (near[i] * g).sum(1), (normal[i] * g).sum(1)
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
        short = ease - ((Q - b) * nn).sum(1)
        return Q + nn * np.clip(short, 0, 0.05)[:, None]

    def folded(self, high):
        """Pushed out by `high`, told on the man, and a little darker in the valleys."""
        h = high(self.P[0])
        for s in range(len(self.P)):
            self.P[s] += facing(self.P[s], self.tri) * h[:, None]
        self.air = self.air * (1 - 0.40 * np.clip(-h / 0.0035, 0, 1)) * (1 + 0.04 * np.clip(h / 0.006, 0, 1))
        return self

    def hemmed(self, deep=0.0035, back=0.016, only=None, part=None):
        """The edge has the thickness of cloth and turns in, so nobody sees that there is nothing behind it."""
        for ring in self.rims():
            if only is not None and not only(self.P[0][ring].mean(0)):
                continue
            n = self.P.shape[1]
            inward = []
            near = defaultdict(list)
            own = set(ring.tolist())
            for f in self.tri:
                for a in f:
                    if a in own:
                        near[a] += [x for x in f if x not in own]
            rows = [[], []]
            for s in range(len(self.P)):
                P, N = self.P[s], facing(self.P[s], self.tri)[ring]
                into = np.array([P[near[a]].mean(0) - P[a] if near[a] else np.zeros(3) for a in ring])
                into /= np.maximum(np.linalg.norm(into, axis=1, keepdims=True), 1e-9)
                for _ in range(3):
                    into = (np.roll(into, 1, 0) + into * 2 + np.roll(into, -1, 0)) / 4
                rows[0].append(P[ring] - N * deep - into * deep * 0.25)
                rows[1].append(P[ring] - N * deep * 1.4 + into * back)
            self.grow(ring, [np.array(rows[0]), np.array(rows[1])], [0.75, 0.3], part)
        return self

    def grow(self, ring, rows, air, part=None):
        """More rows of cloth off an open edge, each a place for every point of it in every shape."""
        last, k = ring, len(ring)
        self.hem[ring] = 1
        for row, a in zip(rows, air):
            now = np.arange(k) + self.P.shape[1]
            self.P = np.concatenate([self.P, row], 1)
            self.w = np.concatenate([self.w, self.w[ring]])
            self.air = np.concatenate([self.air, self.air[ring] * a])
            self.hem = np.concatenate([self.hem, np.ones(k)])
            self.part = np.concatenate([self.part, self.part[ring] if part is None else np.full(k, part)])
            t = []
            for i in range(k):
                j = (i + 1) % k
                t += [(last[j], last[i], now[i]), (last[j], now[i], now[j])]
            self.tri = np.concatenate([self.tri, np.array(t)])
            last = now
        return last


def join(*cloths):
    n, P, t, w, a, p = 0, [], [], [], [], []
    for c in cloths:
        P.append(c.P); t.append(c.tri + n); w.append(c.w); a.append(c.air); p.append(c.part)
        n += c.P.shape[1]
    c = Cloth(np.concatenate(P, 1), np.concatenate(t), np.concatenate(w), np.concatenate(a))
    c.part = np.concatenate(p)
    c.hem = np.concatenate([one.hem for one in cloths])
    return c


def cut(g):
    """The skin where `g` is over nought, cut along the line where it is nought."""
    P, w, air, tri = [BODY], [W], [OPEN], []
    n, made = len(W), {}

    def split(a, b):
        nonlocal n
        key = (min(a, b), max(a, b))
        if key not in made:
            a, b = key
            t = np.clip(g[a] / (g[a] - g[b]), 0.03, 0.97)
            P.append((BODY[:, a] * (1 - t) + BODY[:, b] * t)[:, None])
            w.append((W[a] * (1 - t) + W[b] * t)[None])
            air.append(np.array([OPEN[a] * (1 - t) + OPEN[b] * t]))
            made[key] = n
            n += 1
        return made[key]

    for f in TRI:
        on = [g[v] > 0 for v in f]
        if not any(on):
            continue
        if all(on):
            tri.append(tuple(f))
            continue
        poly = []
        for a, b in zip(f, np.roll(f, -1)):
            if g[a] > 0:
                poly.append(a)
            if (g[a] > 0) != (g[b] > 0):
                poly.append(split(a, b))
        tri += [(poly[0], poly[k], poly[k + 1]) for k in range(1, len(poly) - 1)]
    P, w, air, tri = np.concatenate(P, 1), np.concatenate(w), np.concatenate(air), np.array(tri)
    # Scraps of it that hang on to nothing are no garment.
    used = np.unique(tri)
    new = np.full(P.shape[1], -1)
    new[used] = np.arange(len(used))
    return Cloth(P[:, used].copy(), new[tri], w[used], air[used])


# ---------------------------------------------------------------- where things are on the body, told on the man

q = BODY[0]
x, y, z = q.T
ax = np.abs(x)
arms = of(W, *[s + n for s in ("left", "right") for n in ARM])
legs = of(W, *[s + n for s in ("left", "right") for n in ("UpperLeg", "LowerLeg", "Foot", "Toe")])
S, E, H = J["leftUpperArm"], J["leftLowerArm"], J["leftHand"]
m = np.stack([ax, y, z], 1)
down_arm = (E - S) / np.linalg.norm(E - S)
#: How far down the arm from the shoulder, in metres. On the trunk it goes below nought.
far = (m - S) @ down_arm
sleeve = np.where((arms > 0.02) | ((ax > 0.12) & (y > 1.28)), far, -0.5)
lower = (q - np.array([0, 1.440, 0.068])) @ np.array([0, 0.894, 0.447])
#: An opening for the neck: lowest in front and behind, and up at the sides, round all the way. `r` is half as wide as it is.
opening = lambda r, low=-0.004, rise=0.048: low + rise * np.clip(ax / r, 0, 1.6) ** 2.2 - lower
LONG = float(np.linalg.norm(E - S) + np.linalg.norm(H - E))
HIP, KNEE, ANKLE = J["hips"][1], J["leftLowerLeg"][1], J["leftFoot"][1]
hands = of(W, *[s + n for s in ("left", "right") for n in ARM[2:]])


def hidden(c_region, depth=0.014):
    """The skin under it that nobody can see: what is farther in from its edge than `depth`."""
    g = c_region.copy()
    on = g > 0
    edge = np.unique(np.concatenate([np.minimum(TRI[:, a], TRI[:, b])[(on[TRI[:, a]] != on[TRI[:, b]])] for a, b in ((0, 1), (1, 2), (2, 0))] + [np.maximum(TRI[:, a], TRI[:, b])[(on[TRI[:, a]] != on[TRI[:, b]])] for a, b in ((0, 1), (1, 2), (2, 0))]))
    d = cKDTree(q[edge]).query(q)[0] if len(edge) else np.full(len(q), 9.0)
    return on & (d > depth)


# ---------------------------------------------------------------- folds


class Folds:
    """Strokes on a tube of cloth: places are (degrees round it from in front, outwards or to their left first; height)."""

    def __init__(self, at, seed):
        self.at, self.rng, self.strokes = at, np.random.default_rng(seed), []

    def stroke(self, a, b, high, wide, bow=0.0, under=0.6):
        self.strokes.append((np.array(a, float), np.array(b, float), high, wide, bow, under))

    def about(self, much):
        return float(self.rng.uniform(-much, much))

    def __call__(self, P):
        round_, up, per = self.at(P)
        total = np.zeros(len(P))
        for a, b, high, wide, bow, under in self.strokes:
            d = (round_ - (a[0] + b[0]) / 2 + 180) % 360 - 180 + (a[0] + b[0]) / 2
            X, Y = (d - a[0]) * per, up - a[1]
            lx, ly = (b[0] - a[0]) * per, b[1] - a[1]
            long = np.sqrt(lx**2 + ly**2) + 1e-9
            t = (X * lx + Y * ly) / long**2
            across = (Y * lx - X * ly) / long - bow * 4 * np.clip(t, 0, 1) * (1 - np.clip(t, 0, 1))
            ends = ramp((t + 0.02) / 0.30) * ramp((1.02 - t) / 0.30)
            w = wide * (0.65 + 0.35 * ends)
            total += high * ends * (np.exp(-((across / w) ** 2)) - under * np.exp(-(((across + 1.25 * w) / (0.62 * w)) ** 2)))
        return 0.012 * np.tanh(total / 0.012)


def trunk(seed):
    return Folds(lambda P: (np.degrees(np.arctan2(P[:, 0], P[:, 2] + 0.01)), P[:, 1], np.full(len(P), np.radians(1) * 0.145)), seed)


def leg(side, seed):
    s = 1 if side == "left" else -1
    ys = [ANKLE, KNEE, J["leftUpperLeg"][1]]
    xs, zs = ([J[n][k] for n in ("leftFoot", "leftLowerLeg", "leftUpperLeg")] for k in (0, 2))

    def at(P):
        X, Z = P[:, 0] * s - np.interp(P[:, 1], ys, xs), P[:, 2] - np.interp(P[:, 1], ys, zs)
        r = 0.068 + 0.030 * np.clip((P[:, 1] - 0.15) / 0.65, 0, 1)
        return np.degrees(np.arctan2(X, Z)), P[:, 1], np.radians(1) * r

    return Folds(at, seed)


def arm_(side, seed):
    s = 1 if side == "left" else -1

    def at(P):
        M = np.stack([P[:, 0] * s, P[:, 1], P[:, 2]], 1) - S
        t = M @ down_arm
        off = M - np.outer(t, down_arm)
        out = np.array([down_arm[1] * -1, down_arm[0], 0])
        return np.degrees(np.arctan2(off @ out, off[:, 2])), t, np.full(len(P), np.radians(1) * 0.052)

    return Folds(at, seed)


def sides(make):
    """The same on both, each its own: two sleeves are never folded alike."""
    a, b = make("left", 3), make("right", 8)
    return lambda P, on=lambda P: 1.0: np.where(P[:, 0] > 0, a(P), b(P))


def hanging(hem, much, tight=False):
    """A top over a trunk: it pulls from under the arms, and gathers low where it has nowhere to go."""
    f = trunk(9)
    a = f.about
    for s in (1, -1):
        for i in range(3):
            f.stroke((s * (72 + a(5)), 1.385 - i * 0.030), (s * (16 + a(6)), 1.22 - i * 0.045), 0.0034 * much, 0.012, s * 0.010, 0.5)
            f.stroke((s * (88 + a(5)), 1.365 - i * 0.032), (s * (158 + a(6)), 1.24 - i * 0.05), 0.0034 * much, 0.013, -s * 0.010, 0.5)
        if tight:
            for i in range(4):
                f.stroke((s * (84 + a(5)), 1.30 - i * 0.02), (s * (30 - i * 6 + a(4)), 1.235 - i * 0.015), 0.0020, 0.0075, s * 0.006, 0.6)
    for i in range(8):
        lo = f.rng.uniform(-180, 180)
        f.stroke((lo, hem + 0.050 + (i % 4) * 0.030 + a(0.006)), (lo + f.rng.uniform(60, 130), hem + 0.062 + (i % 4) * 0.030 + a(0.014)), 0.0032 * much, 0.0125, a(0.010), 0.6)
    on = lambda P: ramp((0.205 - np.abs(P[:, 0])) / 0.05) * ramp((1.44 - P[:, 1]) / 0.05)
    return lambda P: f(P) * on(P)


def sleeves(to, much):
    def make(side, seed):
        f = arm_(side, seed)
        a, elbow = f.about, float(np.linalg.norm(E - S))
        if to > elbow:
            for i in range(5):
                t = elbow - 0.045 + i * 0.021
                f.stroke((-160 + a(16), t + a(0.004)), (-20 + a(16), t + a(0.010)), 0.0036 * much, 0.0085, a(0.005), 0.7)
            for i in range(4):
                lo = f.rng.uniform(-180, 180)
                f.stroke((lo, to - 0.030 - i * 0.020), (lo + f.rng.uniform(110, 190), to - 0.026 - i * 0.020 + a(0.006)), 0.0034 * much, 0.0085, a(0.004), 0.7)
        for i in range(3):
            f.stroke((-120 + a(12), 0.050 + i * 0.024), (30 + a(14), 0.020 + i * 0.030 + a(0.006)), 0.0026 * much, 0.011, a(0.006), 0.5)
        return f

    both = sides(make)
    return lambda P: both(P) * ramp((np.abs(P[:, 0]) - 0.175) / 0.04)


def trousers_(hem, much):
    fork = J["leftUpperLeg"][1] - 0.085

    def make(side, seed):
        f = leg(side, seed)
        a = f.about
        if hem < 0.3:
            for i in range(4):
                z0, lo = hem + 0.020 + i * 0.030 + a(0.004), f.rng.uniform(-180, 180)
                for j in range(2):
                    f.stroke((lo + j * 180 + a(20), z0 + a(0.010)), (lo + j * 180 + f.rng.uniform(110, 180), z0 + a(0.014)), (0.0062 - 0.0009 * i) * much, 0.0115, a(0.006), 0.7)
            for i in range(4):
                f.stroke((122 + a(10), KNEE + 0.030 - i * 0.025), (238 + a(10), KNEE + 0.030 - i * 0.025 + a(0.006)), 0.0052 * much, 0.0100, a(0.005), 0.75)
            for way in (1, -1):
                for i in range(3):
                    f.stroke((way * (140 + a(8)), KNEE + 0.034 - i * 0.030), (way * (36 + a(12)), KNEE + 0.072 - i * 0.062), 0.0032 * much, 0.0125, way * 0.008, 0.5)
        for i, (to, up) in enumerate(((78, 0.135), (64, 0.085), (54, 0.042), (40, 0.0), (22, -0.048))):
            f.stroke((-66 + i * 5, fork + 0.028 - i * 0.010), (to + a(8), fork + up + a(0.008)), 0.0033 * much * (1 - 0.12 * i), 0.0120, -0.010, 0.55)
        for i, (to, up) in enumerate(((150, 0.026), (136, -0.016), (122, -0.058))):
            f.stroke((258 - i * 4, fork + 0.004 - i * 0.014), (to + a(8), fork + up), 0.0036 * much, 0.0125, 0.008, 0.5)
        return f

    both = sides(make)
    return lambda P: both(P) * ramp((1.00 - P[:, 1]) / 0.04) * ramp((np.abs(P[:, 0]) + 0.004) / 0.03)


# ---------------------------------------------------------------- the wardrobe

made = {}


def keep(name, c, region, depth=0.014):
    made[name] = (c, hidden(region, depth) if region is not None else np.zeros(len(q), bool))
    print(f"{name}: {c.P.shape[1]} points, {len(c.tri)} triangles, hides {int(made[name][1].sum())}")


torso = np.where(arms > 0.5, 0.0, 1.0)
everywhere = np.full(len(q), 9.0)


def top(neck, hem, to, ease, rounds, *folds, open_front=None, fine=1):
    # A hem is the trunk's: an arm hangs lower than some of them and keeps its sleeve.
    g = np.minimum.reduce([neck, np.where(arms > 0.3, 9.0, y - hem), np.where(sleeve > -0.4, to - sleeve, 9.0)])
    if open_front is not None:
        gap = np.interp(y, *open_front)
        g = np.minimum(g, np.where(z > 0.0, ax - gap, 9.0))
    c = cut(g)
    for _ in range(fine):
        c.finer()
    p = c.points()
    e = np.array([ease(*v) for v in p]) if callable(ease) else np.full(len(p), ease)
    c.drawn(e, rounds)
    for f in folds:
        c.folded(f)
    return c, g


# Under everything, and what is left when nothing is chosen: nobody real is ever without it.
fork = J["leftUpperLeg"][1] - 0.085
bare = np.where(arms > 0.3, -1.0, 9.0)
g = np.minimum.reduce([1.005 - y, y - (fork - 0.030) - 0.55 * np.clip(ax - 0.05, 0, None), bare])
c = cut(g).finer()
keep("briefs", c.drawn(np.full(c.P.shape[1], 0.0022), 8).hemmed(0.0016, 0.006), g, 0.008)
ELBOW = float(np.linalg.norm(E - S))
shoulder_ease = lambda low, hem: (lambda X, Y, Z: low + (hem - low) * ramp((1.36 - Y) / 0.40))
# T-shirt, vest, long sleeves.
c, g = top(opening(0.080), 0.905, 0.185, shoulder_ease(0.0055, 0.0135), 16, hanging(0.905, 1.0), sleeves(0.185, 1.0))
on_arm = c.w[:, [names.index("leftUpperArm"), names.index("rightUpperArm")]].sum(1)
keep("tshirt", c.hemmed(), g)
scoop = np.where(z > -0.01, 1.350 + 0.10 * np.clip(ax / 0.072, 0, 1.6) ** 4, 1.405 + 0.06 * np.clip(ax / 0.075, 0, 1.6) ** 4) - y
hole = np.interp(y, (1.20, 1.30, 1.36, 1.47), (0.40, 0.170, 0.140, 0.122)) - ax
# The neck opens out as it goes up, and past the ears it would have nothing left to open: no top of this kind is anything above the neck.
scoop = np.minimum(scoop, 1.56 - y)
g = np.minimum.reduce([scoop, hole, y - 0.925, 0.45 - arms])
c = cut(g).finer()
c.drawn(0.0048 + 0.0072 * ramp((1.12 - c.points()[:, 1]) / 0.09), 12)
keep("vest", c.folded(hanging(0.925, 0.8, True)).hemmed(0.0028, 0.012), g)
c, g = top(opening(0.074, 0.008, 0.040), 0.900, LONG - 0.012, lambda X, Y, Z: 0.0060 + 0.0085 * ramp((1.36 - Y) / 0.40) * (abs(X) < 0.2), 14, hanging(0.900, 1.0), sleeves(LONG - 0.012, 1.0))


def level(row, rounds=6):
    """A row of points with no corner in it."""
    for _ in range(rounds):
        row = (np.roll(row, 1, 1) + row * 2 + np.roll(row, -1, 1)) / 4
    return row


def collared(c, high, flare, part=None):
    """A collar off the edge at the neck: up, and away from it."""
    ring = max(c.rims(), key=lambda r: c.P[0][r][:, 1].mean())
    # The seam it is sewn to is an even line first.
    for _ in range(4):
        c.P[:, ring] = level(c.P[:, ring], 2)
    rows = []
    for t, h in ((0.5, 1.0), (1.0, 1.0)):
        row = []
        for s in range(len(c.P)):
            P = c.P[s][ring]
            mid = P.mean(0)
            o = (P - mid) * [1, 0, 1]
            o /= np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-9)
            row.append(P + np.array([0, 0.97, -0.10]) * high * t + o * flare * t * t - o * 0.004 * t * (1 - t) * 4)
        rows.append(level(np.array(row)))
    c.grow(ring, rows, [0.95, 1.0], part)
    return c


keep("shirt", collared(c, 0.030, -0.004).hemmed(), g)
g = np.minimum.reduce([scoop, hole, y - 1.212, 0.45 - arms])
c = cut(g).finer()
keep("band", c.drawn(np.full(c.P.shape[1], 0.0026), 10).hemmed(0.0018, 0.007), g, 0.008)
# An open jacket over a shirt, and a long coat with a belt to it.
c, g = top(opening(0.084, 0.000, 0.040), 0.885, LONG - 0.004, lambda X, Y, Z: 0.0150 + 0.0080 * ramp((1.36 - Y) / 0.40) * (abs(X) < 0.2), 22, hanging(0.885, 1.15), sleeves(LONG - 0.004, 1.35), open_front=((0.85, 1.10, 1.42), (0.085, 0.060, 0.030)))


def lapels(c, high, flare):
    """Up round the back of the neck and down into the front, where it lies open."""
    ring = max(c.rims(), key=len)
    c.P[:, ring] = level(c.P[:, ring], 5)
    rows = []
    for t in (0.55, 1.0):
        row = []
        for s in range(len(c.P)):
            P, N = c.P[s][ring], facing(c.P[s], c.tri)[ring]
            k = ramp((P[:, 1] - 1.30) / 0.12)[:, None]
            o = (P - [0, 0, -0.02]) * [1, 0, 1]
            o /= np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-9)
            row.append(P + k * (np.array([0, 0.95, 0]) * high * t + o * flare * t * t) - (1 - k) * N * 0.0035 * t)
        rows.append(level(np.array(row), 8))
    c.grow(ring, rows, [0.95, 0.9])
    return c


keep("jacket", lapels(c, 0.034, 0.004).hemmed(0.003, 0.014), g)


def skirted(high, low, ease, flare, rows, round_=72, gap=None, holds=0.62, wave=0.0, waves=9, close=9.0):
    """A tube that hangs from the hips round both legs: at each height what goes round everything there, and wider downwards.
    Above `close` it lies on the body, and goes with the skin under it."""
    ys = np.linspace(high, low, rows)
    angle = np.linspace(-np.pi, np.pi, round_, endpoint=False) if gap is None else np.linspace(gap, 2 * np.pi - gap, round_)
    way = np.stack([np.sin(angle), np.cos(angle)], 1)
    P = np.zeros((len(BODY), rows, round_, 3))
    for s, B in enumerate(BODY):
        flat = B[(arms < 0.3)]
        last = np.zeros(round_)
        for k, h in enumerate(ys):
            near = flat[np.abs(flat[:, 1] - h) < 0.018][:, [0, 2]]
            if h < fork:
                pass
            hull = near[ConvexHull(near).vertices]
            mid = np.array([0, 0.0])
            a, b = hull - mid, np.roll(hull, -1, 0) - mid
            e = b - a
            r = np.zeros(round_)
            for i, d in enumerate(way):
                den = d[0] * e[:, 1] - d[1] * e[:, 0]
                t = (a[:, 0] * e[:, 1] - a[:, 1] * e[:, 0]) / np.where(np.abs(den) < 1e-12, 1e-12, den)
                u = (a[:, 0] * d[1] - a[:, 1] * d[0]) / np.where(np.abs(den) < 1e-12, 1e-12, den)
                ok = (t > 0) & (u >= -1e-6) & (u <= 1 + 1e-6)
                r[i] = t[ok].max() if ok.any() else 0.1
            if h >= close:
                # In and out with the body, as cloth that lies on it goes, and not straight across.
                mine = np.arctan2(near[:, 0], near[:, 1])
                long = np.hypot(near[:, 0], near[:, 1])
                r = np.array([long[np.abs((mine - a_ + np.pi) % (2 * np.pi) - np.pi) < 0.11].max(initial=0.05) for a_ in angle])
            r = np.maximum(r + ease, last * (h < close) + flare * abs(ys[1] - ys[0]) * 0.55 * (h < close))
            for _ in range(2):
                r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4 if gap is None else np.convolve(np.pad(r, 1, "edge"), (0.25, 0.5, 0.25), "valid")
            last = r
            drop = (high - h) / (high - low)
            r = r + wave * drop**1.2 * np.cos(angle * waves + 1.3 * np.sin(angle * 2))
            P[s, k] = np.stack([way[:, 0] * r, np.full(round_, h), way[:, 1] * r], 1)
    w = np.zeros((rows * round_, len(names)))
    drop = np.repeat((high - ys) / (high - low), round_)
    side = np.tile(way[:, 0], rows)
    hold = holds * ramp(drop * 1.5 + 0.05)
    left = ramp(side * 1.3 + 0.5)
    w[:, names.index("hips")] = 1 - hold
    w[:, names.index("leftUpperLeg")], w[:, names.index("rightUpperLeg")] = hold * left, hold * (1 - left)
    if close < 9:
        # As the skin goes where it lies on it, and by itself from there down.
        flat = P[0].reshape(-1, 3)
        d, i = TREES[0].query(flat, k=8)
        g_ = 1 / np.maximum(d, 2e-3) ** 2
        g_ *= arms[i] < 0.2
        skin = (W[i] * (g_ / g_.sum(1, keepdims=True))[..., None]).sum(1)
        free = ramp((close + 0.03 - flat[:, 1]) / 0.16)[:, None]
        w = skin * (1 - free) + w * free
    t = []
    for k in range(rows - 1):
        for i in range(round_ if gap is None else round_ - 1):
            j = (i + 1) % round_
            a, b, c_, d = k * round_ + i, k * round_ + j, (k + 1) * round_ + i, (k + 1) * round_ + j
            t += [(a, c_, b), (b, c_, d)]
    air = np.repeat(0.96 - 0.10 * np.linspace(0, 1, rows), round_) * (0.90 + 0.10 * np.tile(np.cos(angle * waves + 1.3 * np.sin(angle * 2)), rows) * (wave > 0))
    c = Cloth(P.reshape(len(BODY), -1, 3), t, w, air)
    # Wound so that it faces outwards.
    n = facing(c.P[0], c.tri)
    if (n * (c.P[0] * [1, 0, 1])).sum() < 0:
        c.tri = c.tri[:, ::-1]
    return c


def ringed(y0, high, ease, part, round_=72, bulge=0.0025):
    """A belt: a band about the body at one height, level with itself."""
    c = skirted(y0 + high / 2, y0 - high / 2, ease, 0.0, 4, round_, holds=0.0)
    edge = np.abs(c.P[0][:, 1] - y0) < high * 0.3
    for s in range(len(c.P)):
        c.P[s] += facing(c.P[s], c.tri) * (edge * bulge)[:, None]
    c.part[:] = part
    c.w = np.zeros_like(c.w)
    c.w[:, names.index("hips")] = 0.65
    c.w[:, names.index("spine")] = 0.35
    return c.hemmed(0.004, 0.004)


coat, g = top(opening(0.084, 0.000, 0.040), 1.050, LONG - 0.004, lambda X, Y, Z: 0.0155 + 0.0040 * ramp((1.36 - Y) / 0.40) * (abs(X) < 0.2), 22, hanging(1.05, 1.0), sleeves(LONG - 0.004, 1.35), open_front=((1.0, 1.10, 1.42), (0.030, 0.034, 0.036)))
tail = skirted(1.075, 0.545, 0.0225, 0.14, 15, 72, gap=0.17, holds=0.55, wave=0.010, waves=7)
keep("coat", join(lapels(coat, 0.042, 0.008).hemmed(0.003, 0.014), tail.hemmed(0.003, 0.014), ringed(1.062, 0.042, 0.0275, TRIM)), np.minimum(g, 1.2 - y * 0))
# Armour: a breastplate and a back, and a cap over each shoulder.
g = np.minimum.reduce([opening(0.096, -0.010, 0.040), y - 1.075, np.interp(y, (1.0, 1.28, 1.34, 1.46), (0.40, 0.175, 0.145, 0.125)) - ax, 0.45 - arms])
chest = cut(g).finer().drawn(np.full(1, 0.0170), 40).hemmed(0.0075, 0.010)
cap_ = np.minimum.reduce([0.135 - sleeve, sleeve + 0.052, np.where(sleeve > -0.4, 1.0, -1.0), (m - S) @ np.array([0.81, 0.59, 0]) + 0.018])
caps = cut(cap_).finer().drawn(np.full(1, 0.0225), 34).hemmed(0.0065, 0.010)
keep("plates", join(chest, caps), None)

# Below the waist.
shin = lambda thigh, knee, ankle: (lambda X, Y, Z: float(np.interp(Y, (0.08, 0.30, KNEE, 0.75, 0.95), (ankle, ankle, knee, thigh, 0.0048))))


def bottoms(name, hem, ease, rounds, much, depth=0.014):
    g = np.minimum.reduce([1.030 - y, y - hem, bare])
    c = cut(g).finer()
    c.drawn(np.array([ease(*v) for v in c.points()]), rounds)
    keep(name, c.folded(trousers_(hem, much)).hemmed(), g, depth)


bottoms("trousers", 0.072, shin(0.0075, 0.0100, 0.0165), 16, 1.0)
bottoms("loose", 0.078, shin(0.0200, 0.0260, 0.0330), 22, 1.5)
bottoms("shorts", 0.580, lambda X, Y, Z: float(np.interp(Y, (0.55, 0.75, 0.95), (0.0240, 0.0150, 0.0050))), 18, 1.0)
keep("skirt", skirted(1.005, 0.560, 0.0060, 0.17, 18, 72, holds=0.90, wave=0.011, waves=9, close=0.900).hemmed(0.003, 0.016), np.minimum.reduce([1.005 - y, y - 0.615, bare]))
keep("belt", ringed(1.012, 0.036, 0.0100, TRIM), None)


def shoe(top_at, rows, ease, sole, part_sole, round_=40, heel=0.0):
    """Off the hull of the foot at each height: a foot has toes and a shoe has none."""
    pieces = []
    for side, s in (("left", 1), ("right", -1)):
        on = of(W, side + "Foot", side + "Toe", side + "LowerLeg") > 0.5
        ys = np.concatenate([[0.0], sole * np.array([0.35, 0.98]), np.linspace(sole + 0.002, top_at, rows)])
        angle = np.linspace(-np.pi, np.pi, round_, endpoint=False)
        way = np.stack([np.sin(angle), np.cos(angle)], 1)
        P = np.zeros((len(BODY), len(ys), round_, 3))
        for b, B in enumerate(BODY):
            flat = B[on]
            low = flat[flat[:, 1] < 0.030][:, [0, 2]]
            for k, h in enumerate(ys):
                use = low if h < sole + 0.003 else flat[(flat[:, 1] > h - 0.008) & (flat[:, 1] < h + 0.020)][:, [0, 2]]
                hull = use[ConvexHull(use).vertices]
                mid = np.array([J[side + "Foot"][0], J[side + "Foot"][2] + 0.022])
                if h > 0.10:
                    mid = hull.mean(0)
                a, c_ = hull - mid, np.roll(hull, -1, 0) - mid
                e, r = c_ - a, np.zeros(round_)
                for i, d in enumerate(way):
                    den = d[0] * e[:, 1] - d[1] * e[:, 0]
                    den = np.where(np.abs(den) < 1e-12, 1e-12, den)
                    t, u = (a[:, 0] * e[:, 1] - a[:, 1] * e[:, 0]) / den, (a[:, 0] * d[1] - a[:, 1] * d[0]) / den
                    ok = (t > 0) & (u >= -1e-6) & (u <= 1 + 1e-6)
                    r[i] = t[ok].max() if ok.any() else 0.04
                for _ in range(1):
                    r = (np.roll(r, 1) + 6 * r + np.roll(r, -1)) / 8
                # A sole stands out a little, and the toe of an upper leans back over it.
                off = ease + (0.0065 if h <= sole else 0.0035 * (1 - ramp((h - sole) / 0.03)))
                P[b, k] = np.stack([mid[0] + way[:, 0] * (r + off), np.full(round_, h), mid[1] + way[:, 1] * (r + off)], 1)
            # Each row between the ones over and under it, so a toe is round and an instep has no steps in it.
            up_ = P[b, 3:]
            for _ in range(5):
                up_[1:-1] = up_[1:-1] * 0.5 + (up_[:-2] + up_[2:]) * 0.25
        w = np.zeros((len(ys) * round_, len(names)))
        flatP = P[0].reshape(-1, 3)
        d, i = cKDTree(q[on]).query(flatP, k=5)
        g_ = 1 / np.maximum(d, 1e-4) ** 2
        w[:] = (W[on][i] * (g_ / g_.sum(1, keepdims=True))[..., None]).sum(1)
        t = []
        for k in range(len(ys) - 1):
            for a in range(round_):
                b = (a + 1) % round_
                t += [(k * round_ + a, k * round_ + b, (k + 1) * round_ + a), (k * round_ + b, (k + 1) * round_ + b, (k + 1) * round_ + a)]
        n = len(flatP)
        t += [(n, b, a) for a, b in zip(range(round_), np.roll(np.arange(round_), -1))]
        P_ = np.concatenate([P.reshape(len(BODY), -1, 3), P[:, 0].mean(1)[:, None]], 1)
        c = Cloth(P_, t, np.concatenate([w, w[:round_].mean(0)[None]]), np.ones(n + 1))
        if (facing(c.P[0], c.tri)[:n] * (flatP - [J[side + "Foot"][0], 0.05, 0.03]) * [1, 0, 1]).sum() < 0:
            c.tri = c.tri[:, ::-1]
        c.part[: 3 * round_] = part_sole
        c.part[-1] = part_sole
        c.air[: round_] = 0.55
        pieces.append(c)
    return join(*pieces)


foot = np.minimum(0.098 - y, np.where(of(W, "leftFoot", "leftToe", "rightFoot", "rightToe", "leftLowerLeg", "rightLowerLeg") > 0.5, 1.0, -1.0))
keep("trainers", shoe(0.098, 12, 0.0048, 0.024, SOLE).hemmed(0.004, 0.012), foot)
boot = np.minimum(0.235 - y, np.where(of(W, "leftFoot", "leftToe", "rightFoot", "rightToe", "leftLowerLeg", "rightLowerLeg") > 0.5, 1.0, -1.0))
keep("boots", shoe(0.235, 18, 0.0080, 0.026, SOLE).hemmed(0.004, 0.014), boot)

# Hands.
wrist = far - LONG
g = np.where(arms > 0.3, wrist + 0.022, -1.0)
c = cut(g)
keep("gloves", c.drawn(np.full(c.P.shape[1], 0.0016), 2, 0.25).hemmed(0.002, 0.006), g, 0.008)


def mitt():
    """A boxing glove: round over the knuckles, a thumb at its side, and a cuff."""
    pieces = []
    for side, s in (("left", 1), ("right", -1)):
        Hn, F = J[side + "Hand"], J[side + "Fingers"]
        d = (F - Hn) / np.linalg.norm(F - Hn)
        palm = np.cross(d, [0, 0, 1.0]) * s
        for what in ("hand", "thumb"):
            if what == "hand":
                ts, rs, mid = np.linspace(-0.060, 0.175, 14), (0.044, 0.045, 0.045, 0.043, 0.049, 0.060, 0.069, 0.074, 0.075, 0.072, 0.064, 0.050, 0.030, 0.004), Hn + palm * 0.006
                axis, flat = d, 0.90
            else:
                axis = d * 0.86 + np.array([0, 0, 0.50])
                axis /= np.linalg.norm(axis)
                ts, rs, mid, flat = np.linspace(0, 0.094, 8), (0.016, 0.024, 0.0275, 0.0285, 0.0275, 0.024, 0.016, 0.003), Hn + d * 0.026 + np.array([0, 0, 0.044]) + palm * 0.010, 1.0
            u = np.cross(axis, [0, 0, 1.0])
            u /= np.linalg.norm(u)
            v = np.cross(u, axis)
            n, P, w = 24, [], []
            for t, r in zip(ts, rs):
                for a in np.linspace(0, 2 * np.pi, n, endpoint=False):
                    P.append(mid + axis * t + (u * np.cos(a) * flat + v * np.sin(a)) * r)
                    k = 0.0 if what == "thumb" else float(ramp((t - 0.04) / 0.06))
                    row = np.zeros(len(names))
                    row[names.index(side + "Hand")], row[names.index(side + "Fingers")] = 1 - k * 0.5, k * 0.5
                    w.append(row)
            tri = []
            for k in range(len(ts) - 1):
                for a in range(n):
                    b = (a + 1) % n
                    tri += [(k * n + a, k * n + b, (k + 1) * n + a), (k * n + b, (k + 1) * n + b, (k + 1) * n + a)]
            P = np.array(P)
            c = Cloth(np.repeat(P[None], len(BODY), 0).copy(), tri, np.array(w), np.ones(len(P)))
            if (facing(P, c.tri) * (P - P.mean(0))).sum() < 0:
                c.tri = c.tri[:, ::-1]
            if what == "hand":
                c.part[: 4 * n] = TRIM
            pieces.append(c)
    return join(*pieces)


keep("mitts", mitt(), np.where(arms > 0.3, wrist + 0.045, -1.0), 0.0)

# On the head, off the skull and not off the face.
over = G["over"]
eye = J["leftEye"]
skull = np.where(over > -0.5, over, -1.0)


def worn(g, ease, rounds, deep=0.0035):
    # A head is as fine as it needs to be already.
    c = cut(g)
    return c.drawn(np.full(c.P.shape[1], ease), rounds, 0.6), g


def brim(c, wide, droop, curl=0.0, only=None, part=None):
    """Out from the edge of it, as wide as `wide` says of each way round."""
    ring = max(c.rims(), key=len)
    rows = []
    for t in (0.34, 0.67, 1.0):
        row = []
        for s in range(len(c.P)):
            P = c.P[s][ring]
            mid = P.mean(0)
            o = (P - mid) * [1, 0, 1]
            o /= np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-9)
            r = wide(o)[:, None]
            row.append(P + o * r * t + np.array([0, 1.0, 0]) * (-droop * r * t * (1.15 - 0.35 * t) + curl * r * (np.abs(o[:, :1]) ** 3) * t * t))
        rows.append(np.array(row))
    # And back again underneath, for a brim is seen from below.
    rows += [rows[2] - [0, 0.0030, 0], rows[0] - [0, 0.0032, 0], c.P[:, ring] - [0, 0.0040, 0]]
    c.grow(ring, rows, [0.95, 1, 1, 0.8, 0.6, 0.4], part)
    return c


crown = np.where(over > -0.5, y - (eye[1] + 0.050 + 0.10 * np.clip(0.02 - z, 0, 0.12) * 0 - 0.22 * np.clip(0.06 - z, 0, 0.16)), -1.0)
c, g = worn(crown, 0.0085, 26)
ahead = lambda o: 0.004 + 0.066 * ramp((o[:, 2] - 0.52) / 0.36)
keep("cap", brim(c, ahead, 0.42), g, 0.010)
c, g = worn(crown - 0.004, 0.0120, 30)
for s in range(len(c.P)):
    # A crown with room in it, pinched a little along the top.
    P = c.P[s]
    t = ramp((P[:, 1] - (eye[1] + 0.07)) / 0.06)
    P[:, 1] += t * 0.030 - ramp((P[:, 1] - (eye[1] + 0.125)) / 0.03) * np.exp(-((P[:, 0] / 0.022) ** 2)) * 0.016
keep("hat", brim(c, lambda o: 0.062 + 0.010 * np.abs(o[:, 2]), 0.10, 0.45), g, 0.010)
g = np.where(over > -0.5, np.maximum(y - (eye[1] + 0.040), np.where(z < 0.045, y - (eye[1] - 0.075), -1.0)), -1.0)
c, g = worn(g, 0.0240, 46)
keep("helmet", c.hemmed(0.010, 0.014), g, 0.012)
slope = y - (eye[1] + 0.052 - 0.16 * np.clip(0.07 - z, 0, 0.2))
g = np.where((over > -0.5) & (y > eye[1] - 0.02), np.minimum(slope + 0.017, 0.021 - slope), -1.0)
c = cut(g)
keep("band2", c.drawn(np.full(c.P.shape[1], 0.0110), 14).hemmed(0.003, 0.004), None)

got = {}
for name, (c, hides) in made.items():
    name = {"band": "underTop", "band2": "band", "briefs": "underwear"}.get(name, name)
    order = np.argsort(-c.w, 1)[:, :4]
    share = np.take_along_axis(c.w, order, 1)
    share /= share.sum(1, keepdims=True)
    got.update({f"{name}.at": c.P[0], f"{name}.woman": c.P[1] - c.P[0], f"{name}.heavy": c.P[2] - c.P[0], f"{name}.strong": c.P[3] - c.P[0], f"{name}.tri": c.tri, f"{name}.joints": order.astype(np.uint8), f"{name}.share": share, f"{name}.part": c.part, f"{name}.open": np.clip(c.air, 0, 1), f"{name}.hides": hides, f"{name}.hem": c.hem})
np.savez_compressed(out, **got)

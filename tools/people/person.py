"""
One person out of two sculpts and one head: the body under the neck from Blender's Human Base Meshes (CC0), the head from
USC ICT's FaceKit (MIT), joined into one skin and stood the way the Studio's skeleton stands. The man is the mesh, and the
woman, and each way that faces differ, is how far every point of it goes from there.

    python3 person.py <bodies.npz> <ict.npz> <rig.json> <out.npz>
"""
import json
import sys
from collections import defaultdict

import numpy as np
from scipy.spatial import cKDTree

from skeleton import carried, places

bodies, ict, rigged, out = sys.argv[1:5]
B, D, RIG = np.load(bodies), np.load(ict), json.load(open(rigged))
TO = dict(zip(RIG["names"], map(np.array, RIG["at"])))
#: A metre of the sculpt, in somebody 1.75 m tall.
TALL = 1.75 / 1.684
#: How many of the ways that faces differ are kept, and how far up from the neck's joint the two necks meet.
WAYS, RING, OVER = 14, 0.060, 0.045
FACE, NAPE, MOUTH, SOCKETS = (0, 9230), (9230, 11144), (11144, 13226), (13226, 14034)


def ramp(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


begin, end, up = places()
SEX = {}
for sex in ("male", "female"):
    P = B[sex].astype(float)
    if sex == "male":
        J, K = dict(begin), dict(end)
    else:
        J = {n: carried(B["male"].astype(float), P, p) for n, p in begin.items()}
        K = {n: carried(B["male"].astype(float), P, p) for n, p in end.items()}
    SEX[sex] = dict(P=P, J=J, K=K)
starts = np.append(B["starts"], len(B["loops"]))
BODY = [tuple(int(v) for v in B["loops"][a:b]) for a, b in zip(starts, starts[1:])]

# ---------------------------------------------------------------- whose head: the measured face nearest to each sculpt's

turn = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) / 100
MEAN, MODES = turn(D["at"].astype(float)), turn(D["identity"].astype(float))
skin = np.arange(11248)
twin, flip = D["twin"], np.array([-1, 1, 1])
even = lambda p: (p + p[twin] * flip) / 2
MODES = np.stack([even(m) for m in MODES])
MEAN = even(MEAN)


#: The 68 places face people mark: jaw 0-16, brows 17-26, nose 27-35, eyes 36-47, lips 48-59 and their inner edge 60-67.
MARKS = [1225, 1888, 1052, 367, 1719, 1722, 2199, 1447, 966, 3661, 4390, 3927, 3924, 2608, 3272, 4088, 3443, 268, 493, 1914, 2044, 1401, 3615, 4240, 4114, 2734, 2509, 978, 4527, 4942, 4857, 1140, 2075, 1147,
         4269, 3360, 1507, 1542, 1537, 1528, 1518, 1511, 3742, 3751, 3756, 3721, 3725, 3732, 5708, 5695, 2081, 0, 4275, 6200, 6213, 6346, 6461, 5518, 5957, 5841, 5702, 5711, 5533, 6216, 6207, 6470, 5517, 5966]


def womans():
    """
    Which way along the measured differences a woman's face lies from a man's: what is known of how they differ, as places
    the marks would go (millimetres, of a whole step), and the mixture of real people's differences that comes nearest to it.
    """
    at = MEAN[MARKS] * 1000
    go = np.zeros((68, 3))
    aside, ahead_, up_ = 0, 1, 2
    for k, (narrow, lift) in enumerate(((0.015, 0), (0.02, 0), (0.035, 0), (0.06, 0.5), (0.085, 1.2), (0.11, 2.2), (0.15, 3.0), (0.16, 3.4), (0, 3.6))):
        for q in {k, 16 - k}:
            go[q, aside] -= at[q, aside] * narrow
            go[q, up_] += lift
    go[17:27, ahead_] += 2.6  # the ridge over the eyes goes back
    go[17:27, up_] += 1.8
    go[27:31, ahead_] += np.array([2.0, 2.0, 1.9, 1.6])
    go[30:36, up_] += 1.4
    go[31:36, aside] -= at[31:36, aside] * 0.10
    go[[37, 38, 43, 44], up_] += 0.7
    go[[40, 41, 46, 47], up_] -= 0.3
    go[36:48, aside] += np.sign(at[36:48, aside]) * 0.4
    go[48:60, aside] -= at[48:60, aside] * 0.05
    go[[50, 51, 52], up_] += 1.1
    go[[49, 53], up_] += 0.7
    go[[56, 57, 58], up_] -= 0.9
    go[48:68, ahead_] -= 0.9
    n = 60
    M = MODES[:n, MARKS].reshape(n, -1).T * 1000
    return np.linalg.solve(M.T @ M + np.eye(n) * 6.0, M.T @ go.ravel())


AXIS = womans()
print("a woman's face is", round(float(np.linalg.norm(AXIS)), 2), "from the middle of them, along", AXIS[:8].round(2))
#: What a face does when nothing is asked of it: a whole rest looks angry, and this is nobody's smile.
REST = {"mouthSmile": 0.16, "browInnerUp": 0.06, "eyeSquint": 0.08, "eyeBlink": 0.13}


def muscles(parts):
    return sum(turn(D[f"x_{m}{s}"].astype(float)) * k for m, k in parts.items() for s in (("",) if f"x_{m}" in D else ("_L", "_R")))


MEAN = even(MEAN + muscles(REST))


def fitted(sex):
    """The measured face this one wears, and where on the sculpt it goes: its eyes where the sculpt's are, as large as its head."""
    J = SEX[sex]["J"]
    w = AXIS * (-0.55 if sex == "male" else 1.0)
    size = 0.985 if sex == "male" else 0.952
    at = (MEAN + np.tensordot(w, MODES[: len(w)], 1)) * size
    ball = at[21451:22221]
    eye = np.array([0, -0.122, 1.574 if sex == "male" else 1.534])
    return w, size, eye - (ball.max(0) + ball.min(0)) / 2 * [0, 1, 1]


heads = {}
for sex in SEX:
    w, size, off = fitted(sex)
    heads[sex] = (w, size, off)


def head_of(sex, more=None):
    w, size, off = heads[sex]
    at = MEAN + np.tensordot(w, MODES[: len(w)], 1)
    if more is not None:
        at = at + more
    return at * size + off


# ---------------------------------------------------------------- one skin out of the two


def along(p, J):
    """How far up the neck a place is, from its joint, in metres."""
    way = (J["head"] - J["neck"]) / np.linalg.norm(J["head"] - J["neck"])
    return (p - J["neck"]) @ way


def collared(sex, at):
    """The head's own neck drawn over onto the body's, the more the nearer it is to where they meet."""
    J, P = SEX[sex]["J"], SEX[sex]["P"]
    way = (J["head"] - J["neck"]) / np.linalg.norm(J["head"] - J["neck"])
    fore = np.cross([1, 0, 0], way)
    near = (np.abs(P[:, 0]) < 0.11) & (along(P, J) > -0.05) & (along(P, J) < 0.12)
    ring = P[near]

    def round_(p):
        s = along(p, J)
        axis = J["neck"] + np.outer(s, way) + np.array([0, 0.004, 0])
        q = p - axis
        return s, np.arctan2(q @ fore, q[:, 0]), np.hypot(q @ fore, q[:, 0]), axis

    s, a, r, _ = round_(ring)
    tree = cKDTree(np.stack([np.cos(a) * 0.07, np.sin(a) * 0.07, s], 1))
    S, A, R, axis = round_(at)
    t = 1 - ramp((S - RING) / OVER)
    move = np.where((t > 0) & (np.abs(at[:, 0]) < 0.13) & (S < RING + OVER))[0]
    d, i = tree.query(np.stack([np.cos(A[move]) * 0.07, np.sin(A[move]) * 0.07, S[move]], 1), k=5)
    g = 1 / np.maximum(d, 1e-4) ** 2
    want = (r[i] * g).sum(1) / g.sum(1)
    R2 = R[move] * (1 - t[move]) + want * t[move]
    moved = at.copy()
    moved[move] = axis[move] + np.outer(np.cos(A[move]) * R2, [1, 0, 0]) + np.outer(np.sin(A[move]) * R2, fore)
    return moved


J0 = SEX["male"]["J"]
H0 = collared("male", head_of("male"))
faces_in = lambda a, b: [tuple(int(v) for v in f if v >= 0) for f in D["faces"][a:b]]
s_head, s_body = along(H0, J0), along(SEX["male"]["P"], J0)
#: The lids' and the lips' own thickness, and no more of what is behind them.
ball = H0[21451:22221]
ball = (ball.max(0) + ball.min(0)) / 2
rim = {v for f in faces_in(*FACE) for v in f}


def behind(part, steps):
    """The rows of a socket nearest to the skin."""
    own, seen, kept = faces_in(*part), set(rim), []
    for _ in range(steps):
        row = [f for f in own if f not in kept and any(v in seen for v in f)]
        kept += row
        seen |= {v for f in row for v in f}
    return kept


inside = behind(SOCKETS, 3) + behind(MOUTH, 4)
top = [f for f in faces_in(*FACE) + faces_in(*NAPE) if min(s_head[v] for v in f) > RING + 0.004]
under = [f for f in BODY if max(s_body[v] if SEX["male"]["P"][v, 2] > 1.36 and abs(SEX["male"]["P"][v, 0]) < 0.13 else -1 for v in f) < RING - 0.004]


UNDER = set(under)


def rims(faces):
    """The open edges, as rings of points in order."""
    once = defaultdict(int)
    for f in faces:
        for a, b in zip(f, f[1:] + f[:1]):
            once[(a, b)] += 1
    nxt = {a: b for (a, b) in once if (b, a) not in once}
    rings = []
    while nxt:
        a = next(iter(nxt))
        ring = [a]
        while nxt.get(ring[-1]) is not None:
            b = nxt.pop(ring[-1])
            if b == ring[0]:
                break
            ring.append(b)
        rings.append(ring)
    return rings


ring_head = min((r for r in rims(top) if len(r) > 30 and s_head[r].mean() < RING + 0.03), key=lambda r: s_head[r].mean())
ring_body = max((r for r in rims(under) if len(r) > 20), key=lambda r: s_body[r].mean())
print("the necks meet: head", len(ring_head), "points at", s_head[ring_head].mean().round(4), "body", len(ring_body), "at", s_body[ring_body].mean().round(4))

# Everything that is used, numbered anew: the body's points, then the head's.
used_body = sorted({v for f in under for v in f})
used_head = sorted({v for f in top + inside for v in f})
nb = {v: i for i, v in enumerate(used_body)}
nh = {v: i + len(used_body) for i, v in enumerate(used_head)}
F = [tuple(nb[v] for v in f) for f in under] + [tuple(nh[v] for v in f) for f in top + inside]


def about(p):
    c = p.mean(0)
    return np.arctan2(p[:, 1] - c[1], p[:, 0] - c[0])


# Between the two rings, a seam: whichever ring is behind goes on next.
pa, pb = SEX["male"]["P"][ring_body], H0[ring_head]
a, b = list(ring_body), list(ring_head)[::-1]
aa, ab = about(pa), about(pb)[::-1]
if np.sum(np.diff(np.unwrap(aa))) < 0:
    a, aa, turned = a[::-1], aa[::-1], True
else:
    turned = False
if np.sum(np.diff(np.unwrap(ab))) < 0:
    b, ab = b[::-1], ab[::-1]
k = int(np.argmin(aa)); a, aa = a[k:] + a[:k], np.roll(aa, -k)
k = int(np.argmin(ab)); b, ab = b[k:] + b[:k], np.roll(ab, -k)
pa, pb = {v: SEX["male"]["P"][v] for v in a}, {v: H0[v] for v in b}
i = j = 0
seam = []
while i < len(a) or j < len(b):
    p, q, p2, q2 = a[i % len(a)], b[j % len(b)], a[(i + 1) % len(a)], b[(j + 1) % len(b)]
    if j >= len(b) or (i < len(a) and np.linalg.norm(pa[p2] - pb[q]) <= np.linalg.norm(pa[p] - pb[q2])):
        seam.append((nb[p], nb[p2], nh[q]))
        i += 1
    else:
        seam.append((nb[p], nh[q2], nh[q]))
        j += 1
F += seam



def smoothed(P, rounds=30):
    """Where the two meet, as one skin has it: each point goes toward the middle of those round it, the less the farther from the seam."""
    P = P.copy()
    for _ in range(rounds):
        middle = np.zeros_like(P)
        np.add.at(middle, EDGES[:, 0], P[EDGES[:, 1]])
        P += (middle / COUNT[:, None] - P) * (CLOSE * 0.6)[:, None]
    return P


EDGES = np.array(sorted({(a, b) for f in F for a, b in zip(f, f[1:] + f[:1])} | {(b, a) for f in F for a, b in zip(f, f[1:] + f[:1])}))
COUNT = np.bincount(EDGES[:, 0], minlength=len(used_body) + len(used_head))
CLOSE = np.zeros(len(COUNT))
CLOSE[sorted({v for f in seam for v in f})] = 1
for _ in range(7):
    went = np.zeros_like(CLOSE)
    np.maximum.at(went, EDGES[:, 0], CLOSE[EDGES[:, 1]] * 0.84)
    CLOSE = np.maximum(CLOSE, went)


RINGS = [np.array([nb[v] for v in ring_body]), np.array([nh[v] for v in ring_head])]


def whole(sex, more=None):
    P = np.concatenate([SEX[sex]["P"][used_body], collared(sex, head_of(sex, more))[used_head]])
    # A cut through a mesh is a saw's edge. Each ring is drawn onto one height before the two are sewn, or the sewing folds.
    J = SEX[sex]["J"]
    way = (J["head"] - J["neck"]) / np.linalg.norm(J["head"] - J["neck"])
    for ring in RINGS:
        for _ in range(6):
            s = along(P[ring], J)
            s = (np.roll(s, 1) + s * 2 + np.roll(s, -1)) / 4
            P[ring] += np.outer((s * 0.3 + s.mean() * 0.7) - along(P[ring], J), way)
            P[ring] = (np.roll(P[ring], 1, 0) + P[ring] * 2 + np.roll(P[ring], -1, 0)) / 4
    return smoothed(P)


# ---------------------------------------------------------------- what each point follows

names = [str(n) for n in B["names"]]
#: Every finger closes about its own knuckles: four of them about one hinge tear.
DIGITS = [f"{f}{k}" for f in ("Index", "Middle", "Ring", "Pinky", "Thumb") for k in (1, 2, 3)]
EXTRA = [s + n for s in ("left", "right") for n in DIGITS] + ["leftEye", "rightEye", "leftLid", "rightLid"]
JOINTS = RIG["names"] + EXTRA


Wb = np.zeros((len(B["male"]), len(JOINTS)))
for j, n in enumerate(names):
    Wb[:, JOINTS.index(n)] += B["weights"][:, j]
d, i = cKDTree(SEX["male"]["P"]).query(H0[used_head], k=6)
g = 1 / np.maximum(d, 1e-4) ** 2
Wh = (Wb[i] * (g / g.sum(1, keepdims=True))[..., None]).sum(1)
# A skull is one bone. Under the jaw it goes over into the neck.
full = ramp((H0[used_head][:, 2] - J0["head"][2] + 0.022) / 0.040) * ramp((0.10 + (J0["head"][1] + 0.02 - H0[used_head][:, 1])) / 0.10 + 0.35)
jaw = ramp((J0["head"][1] - 0.035 - H0[used_head][:, 1]) / 0.03) * ramp((H0[used_head][:, 2] - J0["head"][2] + 0.075) / 0.03)
full = np.maximum(full, jaw)[:, None]
one = np.zeros(len(JOINTS)); one[JOINTS.index("head")] = 1
Wh = Wh * (1 - full) + one * full
# A blink turns the upper lid about the eye: as much of it as the lid really goes.
x = D["x_eyeBlink_L"] + D["x_eyeBlink_R"]
shut = np.linalg.norm(x, axis=1)[used_head]
lid = np.clip(shut / np.percentile(shut[shut > 0.05], 97), 0, 1) ** 0.8 * (turn(x)[used_head][:, 2] < 0)
for side, s in (("left", 1), ("right", -1)):
    k = lid * (H0[used_head][:, 0] * s > 0)
    Wh = Wh * (1 - k[:, None]) + np.eye(len(JOINTS))[JOINTS.index(side + "Lid")] * k[:, None]
W = np.concatenate([Wb[used_body], Wh])
order = np.argsort(-W, 1)[:, :4]
share = np.take_along_axis(W, order, 1)
share /= share.sum(1, keepdims=True)

# ---------------------------------------------------------------- stood as the Studio's people are built

ahead = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)  # the sculpt's axes as ours: x left, y up, z ahead
NEXT = {"UpperArm": "LowerArm", "LowerArm": "Hand", "UpperLeg": "LowerLeg", "LowerLeg": "Foot", "Hand": "Fingers"}


def swing(a, b):
    """The least turn that takes one way to another."""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), a @ b
    m = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + m + m @ m / (1 + c)


def standing(sex):
    """For each joint, the matrix that takes a place on the sculpt to where the Studio's skeleton has it."""
    J = {n: ahead(p) for n, p in SEX[sex]["J"].items()}
    K = {n: ahead(p) for n, p in SEX[sex]["K"].items()}
    tall = 1.75 / float(ahead(whole(sex))[:, 1].max())
    at = {n: J[n] for n in RIG["names"] if n in J}
    for s in ("left", "right"):
        at[s + "Fingers"] = np.mean([J[s + f + "1"] for f in ("Index", "Middle", "Ring", "Pinky")], 0)
    M, bound = {}, {}
    for n in RIG["names"]:
        side = "left" if n.startswith("left") else "right" if n.startswith("right") else ""
        bare, R, S = n[len(side) :], np.eye(3), np.eye(3) * tall
        if bare in NEXT:
            a, b = at[side + NEXT[bare]] - at[n], TO[side + NEXT[bare]] - TO[n]
            R = swing(a, b)
            u = a / np.linalg.norm(a)
            if bare != "Hand":
                S = S + np.outer(u, u) * (np.linalg.norm(b) / np.linalg.norm(a) - tall)
        elif bare == "Fingers":
            R = M[side + "Hand"][0] @ np.linalg.inv(np.eye(3) * tall)
        elif bare in ("Foot", "Toe"):
            a = at[side + "Toe"] - at[side + "Foot"]
            R = swing(np.array([a[0], 0, a[2]]), np.array([0, 0, 1.0]))
            S = np.diag([tall, TO[side + "Foot"][1] / at[side + "Foot"][1], tall * 0.98])
        elif n in ("hips", "spine", "chest"):
            nxt = {"hips": "spine", "spine": "chest", "chest": "neck"}[n]
            S = np.diag([tall, (TO[nxt][1] - TO[n][1]) / (at[nxt][1] - at[n][1]), tall])
        if n == "head":
            S = np.eye(3) * tall
        M[n] = (R @ S, at[n], TO[n].astype(float))
        bound[n] = TO[n].astype(float)
    # A sculpt looks at the floor in front of it. Somebody who is alive holds their head up, over their own neck.
    M["head"] = (M["head"][0], M["head"][1], M["head"][2] + np.array([0, 0.010 if sex == "male" else 0.020, -0.014]))
    M["neck"] = (np.diag([tall, np.linalg.norm(TO["head"] - TO["neck"]) / np.linalg.norm(at["head"] - at["neck"]), tall]), at["neck"], M["neck"][2])
    put = lambda n, p: M[n][0] @ (p - M[n][1]) + M[n][2]
    for s in ("left", "right"):
        hand = s + "Hand"
        # A finger's joints are the hand's own: each is where the sculpt's came to be.
        M[s + "Fingers"] = M[hand]
        for n in DIGITS:
            M[s + n], bound[s + n] = M[hand], put(hand, J[s + n])
        bound[s + "ThumbTip"], bound[s + "IndexTip"] = put(hand, K[s + "Thumb3"]), put(hand, K[s + "Index3"])
        e = ahead(collared(sex, head_of(sex))[21451:22221] if s == "left" else collared(sex, head_of(sex))[23021:23791])
        c = put("head", (e.max(0) + e.min(0)) / 2)
        bound[s + "Eye"], bound[s + "Lid"], M[s + "Eye"], M[s + "Lid"] = c, c, M["head"], M["head"]
        bound["ball"] = float(np.ptp(e[:, 0]) / 2 * tall)
    return M, bound


def stood(sex, P, M=None):
    M = M or standing(sex)[0]
    q, out_ = ahead(P), np.zeros_like(P)
    each = np.stack([(q - M[n][1]) @ M[n][0].T + M[n][2] for n in JOINTS], 1)
    return (np.take_along_axis(each, order[..., None], 1) * share[..., None]).sum(1)


got = {}
for sex in SEX:
    M, bound = standing(sex)
    got[sex] = stood(sex, whole(sex), M)
    got[sex + "_bound"] = np.array([bound[n] for n in JOINTS] + [bound["leftThumbTip"], bound["leftIndexTip"]])
    got[sex + "_ball"] = bound["ball"]
    lo, hi = got[sex].min(0), got[sex].max(0)
    print(sex, "stands from", lo.round(3), "to", hi.round(3), "eye", bound["leftEye"].round(3), "ball", round(bound["ball"], 4))
M = standing("male")[0]
base = stood("male", whole("male"), M)
got["ways"] = np.stack([stood("male", whole("male", MODES[k]), M) - base for k in range(WAYS)])
# Where each corner lies on its sheet. A point has as many places there as there are pieces of the sheet that meet in it.
where = {}
at = np.append(B["starts"], len(B["loops"]))
for a, b in zip(at, at[1:]):
    f = tuple(int(v) for v in B["loops"][a:b])
    if f in UNDER:
        where[tuple(nb[v] for v in f)] = [tuple(u) for u in B["uv"][a:b]]
for f, c in zip(D["faces"], D["corners"]):
    f = [int(v) for v in f if v >= 0]
    if all(v in nh for v in f):
        where[tuple(nh[v] for v in f)] = [tuple(D["uv"][t]) for t in c[: len(f)]]
first = {}
for f in F:
    for v, u in zip(f, where.get(f, ())):
        first.setdefault(v, u)
tri, corner = [], []
for f in F:
    u = where.get(f) or [first.get(v, (0.0, 0.0)) for v in f]
    for k in range(1, len(f) - 1):
        tri.append((f[0], f[k], f[k + 1]))
        corner.append((u[0], u[k], u[k + 1]))
tri, corner = np.array(tri), np.array(corner)
# Every face looks outwards: the seam is wound whichever way the rings came.
P = base
n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
vn = np.zeros_like(P)
for k in range(3):
    np.add.at(vn, tri[:-len(seam), k], n[: -len(seam)])
for k in range(len(tri) - len(seam), len(tri)):
    if n[k] @ vn[tri[k]].sum(0) < 0:
        tri[k], corner[k] = tri[k][::-1].copy(), corner[k][::-1].copy()
print(len(P), "points,", len(tri), "triangles,", len(JOINTS), "joints")
from_head = np.concatenate([np.full(len(used_body), -1), np.array(used_head)])
marks = np.array([nh[v] for v in MARKS])
np.savez_compressed(out, marks=marks, tri=tri, joints=order.astype(np.uint8), share=share, corner=corner, names=np.array(JOINTS), from_head=from_head, from_body=np.concatenate([np.array(used_body), np.full(len(used_head), -1)]), heads=np.array([heads[s][0] for s in SEX]), **got)

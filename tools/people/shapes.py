"""
What else a body can be, and what colour it is where: heavier, stronger, and the blood, the lips, the beard and the hairline
of its skin. All of it told from where the bones and the marks of the face are, so it holds for the man and the woman.

    python3 shapes.py <person.npz>      (adds to it)
"""
import sys

import numpy as np

path = sys.argv[1]
G = dict(np.load(path))
names = [str(n) for n in G["names"]]
N = len(names)
DIGITS = [f"{f}{k}" for f in ("Index", "Middle", "Ring", "Pinky", "Thumb") for k in (1, 2, 3)]
P, J = G["male"], {n: G["male_bound"][k] for k, n in enumerate(names)}
W = np.zeros((len(P), N))
np.put_along_axis(W, G["joints"].astype(int), G["share"], 1)
of = lambda *ns: W[:, [names.index(n) for n in ns]].sum(1)


def ramp(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def normals(P, tri):
    n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
    out = np.zeros_like(P)
    for k in range(3):
        np.add.at(out, tri[:, k], n)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)


NORMAL = normals(P, G["tri"])
EDGE = np.unique(np.sort(np.concatenate([G["tri"][:, [0, 1]], G["tri"][:, [1, 2]], G["tri"][:, [2, 0]]]), 1), axis=0)


def even(d, rounds):
    """Told by rules, and then as smooth as flesh is."""
    n = np.bincount(EDGE.ravel(), minlength=len(P)).astype(float)
    for _ in range(rounds):
        m = np.zeros_like(d)
        np.add.at(m, EDGE[:, 0], d[EDGE[:, 1]])
        np.add.at(m, EDGE[:, 1], d[EDGE[:, 0]])
        d = d * 0.4 + m / (n[:, None] if d.ndim > 1 else n) * 0.6
    return d


#: The limbs, as (bone, where it ends, where along it there is most flesh).
LIMBS = [("UpperArm", "LowerArm", 0.42), ("LowerArm", "Hand", 0.25), ("UpperLeg", "LowerLeg", 0.30), ("LowerLeg", "Foot", 0.28)]


def limbs(much):
    """Each limb thicker about its own bone, most over the belly of it and least at the joints."""
    d = np.zeros_like(P)
    for side in ("left", "right"):
        for bone, to, belly in LIMBS:
            a, b = J[side + bone], J[side + to]
            ab = b - a
            t = (P - a) @ ab / (ab @ ab)
            full = np.where(t < belly, ramp((t + 0.35) / (belly + 0.35)), 1 - 0.72 * ramp((t - belly) / (1.02 - belly)))
            out = P - (a + np.clip(t, -0.1, 1.05)[:, None] * ab)
            d += out * (much[bone] * full * of(side + bone))[:, None]
    return d


def trunk(rows):
    """The trunk wider and deeper, by how far up it is from the fork to the neck. `rows`: (up, wide, forward, back)."""
    low, high = J["leftUpperLeg"][1] - 0.06, J["neck"][1]
    t = (P[:, 1] - low) / (high - low)
    ts, wide, fore, back = np.array(rows).T
    on = of("hips", "spine", "chest", "leftShoulder", "rightShoulder", "neck")
    w, f, b = (np.interp(t, ts, v) for v in (wide, fore, back))
    mid = 0.0
    z = P[:, 2] - mid
    return np.stack([P[:, 0] * w, 0 * w, np.where(z > 0, z * f, z * b)], 1) * on[:, None]


def spot(at, r, push, both=True):
    """A soft push about a place, on both sides."""
    q = P.copy()
    if both:
        q[:, 0] = np.abs(q[:, 0])
    d = np.linalg.norm((q - at) / np.broadcast_to(r, 3), axis=1)
    k = np.clip(1 - d * d, 0, None) ** 2
    v = np.tile(np.array(push, float), (len(P), 1))
    if both:
        v[:, 0] *= np.sign(P[:, 0])
    return v * k[:, None]


hip, chest, neck, head = J["hips"], J["chest"], J["neck"], J["head"]
face = G["marks"]
chin, jaw, cheek = P[face[8]], P[face[4]] * [-1, 1, 1], P[face[31]]
jaw[0] = abs(jaw[0])
heavy = limbs({"UpperArm": 0.50, "LowerArm": 0.20, "UpperLeg": 0.40, "LowerLeg": 0.22})
heavy += trunk([(-0.1, 0.18, 0.14, 0.24), (0.10, 0.27, 0.36, 0.30), (0.30, 0.38, 0.82, 0.26), (0.45, 0.34, 0.74, 0.24), (0.62, 0.21, 0.32, 0.20), (0.80, 0.10, 0.12, 0.14), (1.0, 0.14, 0.12, 0.16)])
heavy += spot([0.0, hip[1] + 0.075, 0.10], (0.17, 0.15, 0.13), [0, -0.006, 0.030], False)
heavy += spot([0.085, chest[1] + 0.02, 0.11], (0.08, 0.08, 0.08), [0.004, -0.012, 0.016])
heavy += spot([0.075, hip[1] - 0.05, -0.10], (0.10, 0.12, 0.10), [0.006, 0, -0.018])
heavy += spot([jaw[0] * 0.92, jaw[1], jaw[2] + 0.015], (0.045, 0.06, 0.07), [0.0105, -0.002, 0.002])
heavy += spot([0.0, chin[1] - 0.018, chin[2] - 0.035], (0.055, 0.035, 0.05), [0, -0.0125, 0.004], False)
heavy += spot([0.045, P[face[33], 1], P[face[33], 2] - 0.02], (0.035, 0.035, 0.04), [0.0048, 0, 0.0025])
strong = limbs({"UpperArm": 0.34, "LowerArm": 0.22, "UpperLeg": 0.20, "LowerLeg": 0.20})
strong += trunk([(-0.1, 0.02, 0.04, 0.06), (0.2, -0.02, 0.0, 0.03), (0.40, 0.0, 0.0, 0.04), (0.62, 0.12, 0.10, 0.16), (0.80, 0.16, 0.16, 0.18), (1.0, 0.16, 0.10, 0.14)])
for s in ("left",):
    a = J[s + "UpperArm"]
    strong += spot([abs(a[0]) + 0.030, a[1] - 0.02, a[2]], (0.075, 0.08, 0.08), [0.017, 0.006, 0])
strong += spot([0.075, chest[1] + 0.085, 0.10], (0.085, 0.07, 0.08), [0.0, 0.0, 0.015])
strong += spot([0.070, neck[1] - 0.01, neck[2] - 0.03], (0.075, 0.055, 0.06), [0.006, 0.015, -0.004])
strong += spot([0.065, hip[1] - 0.04, -0.09], (0.09, 0.10, 0.09), [0.003, 0.004, -0.010])
strong += spot([jaw[0] * 0.96, jaw[1] - 0.004, jaw[2]], (0.035, 0.04, 0.05), [0.0040, 0, 0])
# Hands, feet and faces keep their own shape but for what was told of them above.
still = 1 - np.clip(of("leftFoot", "rightFoot", "leftToe", "rightToe", *[s + n for s in ("left", "right") for n in ("Hand", "Fingers", *DIGITS)]), 0, 1) * 0.85
G["heavy"], G["strong"] = even(heavy, 8) * still[:, None], even(strong, 6) * still[:, None]
for n in ("heavy", "strong"):
    d = np.linalg.norm(G[n], axis=1)
    print(n, "up to", round(float(d.max() * 1000), 1), "mm")

# ---------------------------------------------------------------- the skin

ax = np.abs(P[:, 0])


def near(at, r):
    q = np.stack([ax, P[:, 1], P[:, 2]], 1) - [abs(at[0]), at[1], at[2]]
    return np.clip(1 - np.linalg.norm(q / np.broadcast_to(r, 3), axis=1), 0, 1) ** 1.4


F = P[face]
blood = np.zeros(len(P))
blood += 0.75 * near(F[30] + [0, 0, -0.004], 0.020) + 0.42 * near([0.043, F[33, 1] + 0.008, F[33, 2] - 0.025], (0.032, 0.026, 0.04))
ear = P[(ax > 0.066) & (np.abs(P[:, 1] - F[30, 1]) < 0.05) & (of("head") > 0.9)].mean(0)
blood += 0.60 * near([0.083, F[30, 1] + 0.012, -0.004], (0.022, 0.04, 0.035))
blood += 0.20 * near(F[8] + [0, 0, -0.005], 0.026)
for n, r, k in (("LowerArm", 0.055, 0.40), ("LowerLeg", 0.075, 0.32), ("Foot", 0.07, 0.25)):
    blood += k * near(J["left" + n], r)
for n in DIGITS:
    blood += 0.34 * near(J["left" + n], 0.013)
blood += 0.24 * of("leftHand", "rightHand") * (NORMAL[:, 0] * np.sign(P[:, 0]) < -0.2)
G["blood"] = np.clip(even(blood, 2), 0, 1)

# Lips: inside the line round them, as it is seen from in front.
ring = F[48:60][:, :2]
x, y = P[:, 0], P[:, 1]
inside = np.zeros(len(P), bool)
for k in range(12):
    (x0, y0), (x1, y1) = ring[k], ring[(k + 1) % 12]
    cross = ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0 + 1e-12) + x0)
    inside ^= cross
lips = inside & (P[:, 2] > F[48, 2] - 0.012) & (of("head") > 0.9)
G["lips"] = np.clip(even(lips.astype(float), 1), 0, 1)
# What is behind the lips and the lids is dark and wet.
G["inside"] = (G["from_head"] >= 11248).astype(float)

eye = J["leftEye"]
back = eye[2] - P[:, 2]
LINE = np.array([(-0.10, 0.056), (0.020, 0.056), (0.046, 0.044), (0.064, 0.014), (0.078, -0.020), (0.092, -0.030), (0.106, 0.004), (0.120, -0.030), (0.138, -0.072), (0.40, -0.082)])
# Round over the forehead and back at the temples, and never a ruler's line.
temple = 0.013 * ramp((ax - 0.022) / 0.026) * ramp((0.050 - back) / 0.03) - 0.004 * ramp((0.012 - ax) / 0.012) * ramp((0.03 - back) / 0.02)
uneven = even(np.random.default_rng(2).normal(0, 1, len(P)), 1) * 0.0060
over = P[:, 1] - eye[1] - np.interp(back, LINE[:, 0], LINE[:, 1]) - temple - uneven
ears = np.clip(1 - np.linalg.norm((np.stack([ax, P[:, 1], P[:, 2]], 1) - [0.092, eye[1] - 0.018, eye[2] - 0.102]) / [0.021, 0.040, 0.032], axis=1), 0, 1)
scalp = ramp((over + 0.008) / 0.024) * (of("head", "neck") > 0.6) * (1 - np.clip(ears * 12, 0, 1))
G["scalp"], G["over"] = scalp, np.where(of("head", "neck") > 0.6, over, -1.0)
# A beard: from the sideburns along the jaw, round the mouth and under the chin.
low = ramp((F[30, 1] - 0.012 - y - 0.55 * np.clip(ax - 0.028, 0, None) * 0 + np.clip(ax - 0.040, 0, None) * 1.1) / 0.012)
under = ramp((y - (F[8, 1] - 0.042)) / 0.020)
mouth = np.clip(1 - np.hypot(ax / (F[54, 0].__abs__() + 0.004), (y - F[[51, 57], 1].mean()) / 0.013), 0, 1)
moustache = near([0.0, F[33, 1] - 0.011, F[33, 2]], (0.034, 0.011, 0.03))
front = ramp((P[:, 2] - (eye[2] - 0.085)) / 0.02)
cheeks = ramp((F[48, 1] + 0.030 + np.clip(ax - 0.045, 0, None) * 1.6 - y) / 0.014)
beard = low * under * front * cheeks * (of("head", "neck") > 0.6) * (1 - np.clip(mouth * 4, 0, 1)) * (1 - G["lips"])
G["beard"] = np.clip(even(np.maximum(beard, np.clip(moustache * 2.2, 0, 1) * (1 - G["lips"])), 1), 0, 1)
np.savez_compressed(path, **G)
print("skin: lips", int((G["lips"] > 0.5).sum()), "beard", int((G["beard"] > 0.5).sum()), "scalp", int((scalp > 0.5).sum()), "points")

"""
Where the bones of the sculpted man are, in the metres and the axes his file has: x to his left, y behind him, z up. The
woman's are carried over from his (`carried`), for her mesh is his, point for point.
"""
import numpy as np

# Each of the Studio's joints that the body has a place for, and the one it hangs from.
CENTRE = {
    "hips": (0.0, 0.0, 0.905),
    "spine": (0.0, 0.010, 0.990),
    "chest": (0.0, 0.018, 1.190),
    "neck": (0.0, 0.026, 1.395),
    "head": (0.0, -0.012, 1.500),
}
LEFT = {
    "Shoulder": (0.022, -0.020, 1.365),
    "UpperArm": (0.183, 0.018, 1.335),
    "LowerArm": (0.288, 0.012, 1.105),
    "Hand": (0.378, -0.055, 0.878),
    "UpperLeg": (0.092, -0.008, 0.865),
    "LowerLeg": (0.138, 0.006, 0.455),
    "Foot": (0.172, 0.062, 0.085),
    "Toe": (0.213, -0.060, 0.022),
}
# Each finger's knuckles and its tip, traced along the sculpt's own fingers.
FINGERS = {
    "Thumb": ((0.383, -0.085, 0.857), (0.370, -0.130, 0.836), (0.369, -0.158, 0.819), (0.369, -0.176, 0.805)),
    "Index": ((0.405, -0.124, 0.808), (0.418, -0.151, 0.779), (0.420, -0.161, 0.757), (0.416, -0.170, 0.744)),
    "Middle": ((0.410, -0.111, 0.802), (0.430, -0.128, 0.760), (0.433, -0.137, 0.736), (0.428, -0.146, 0.719)),
    "Ring": ((0.411, -0.091, 0.795), (0.429, -0.100, 0.755), (0.428, -0.107, 0.731), (0.423, -0.114, 0.713)),
    "Pinky": ((0.409, -0.071, 0.791), (0.419, -0.064, 0.760), (0.425, -0.063, 0.738), (0.423, -0.065, 0.721)),
}
TIPS = {"head": (0.0, -0.012, 1.685), "Hand": (0.411, -0.101, 0.799), "Toe": (0.233, -0.130, 0.012)}
PARENT = {
    "spine": "hips", "chest": "spine", "neck": "chest", "head": "neck",
    "Shoulder": "chest", "UpperArm": "Shoulder", "LowerArm": "UpperArm", "Hand": "LowerArm",
    "UpperLeg": "hips", "LowerLeg": "UpperLeg", "Foot": "LowerLeg", "Toe": "Foot",
}


def places():
    """Every bone by name: where it begins, where it ends and what it hangs from."""
    begin, end, up = {}, {}, {}
    for n, p in CENTRE.items():
        begin[n], up[n] = np.array(p), PARENT.get(n)
    for a, b in (("hips", "spine"), ("spine", "chest"), ("chest", "neck"), ("neck", "head")):
        end[a] = np.array(CENTRE[b])
    end["head"] = np.array(TIPS["head"])
    follows = {"Shoulder": "UpperArm", "UpperArm": "LowerArm", "LowerArm": "Hand", "UpperLeg": "LowerLeg", "LowerLeg": "Foot", "Foot": "Toe"}
    for side, s in (("left", 1), ("right", -1)):
        m = np.array([s, 1, 1])
        for n, p in LEFT.items():
            begin[side + n] = np.array(p) * m
            end[side + n] = np.array(LEFT[follows[n]] if n in follows else TIPS[n]) * m
            up[side + n] = PARENT[n] if PARENT[n] in CENTRE else side + PARENT[n]
        for f, ps in FINGERS.items():
            for k in range(3):
                begin[f"{side}{f}{k + 1}"], end[f"{side}{f}{k + 1}"] = np.array(ps[k]) * m, np.array(ps[k + 1]) * m
                up[f"{side}{f}{k + 1}"] = f"{side}{f}{k}" if k else side + "Hand"
    return begin, end, up


def carried(a, b, at):
    """A place in body `a` as the same place in body `b`: the patch of surface round it, as a whole, says where it went."""
    d = np.linalg.norm(a - at, axis=1)
    near = np.argsort(d)[: 60 if d.min() < 0.02 else 160]
    w = 1 / np.maximum(d[near], 0.004) ** 2
    w /= w.sum()
    ca, cb = (a[near] * w[:, None]).sum(0), (b[near] * w[:, None]).sum(0)
    size = np.sqrt((w * ((b[near] - cb) ** 2).sum(1)).sum() / (w * ((a[near] - ca) ** 2).sum(1)).sum())
    out = cb + (at - ca) * size
    if abs(at[0]) < 1e-6:
        out[0] = 0.0
    return out

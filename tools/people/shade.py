"""
Blender, for its rays: how open to the light each point of a body is, told on the man and the woman.

    blender -b --factory-startup --python shade.py -- <person.npz>      (adds `open` to it)
"""
import math
import sys

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

path = sys.argv[sys.argv.index("--") + 1]
G = dict(np.load(path))
ways = []
for k in range(96):
    z = math.sqrt((k + 0.5) / 96)
    a = k * 2.39996
    r = math.sqrt(1 - z * z)
    ways.append((r * math.cos(a), r * math.sin(a), z))
tri = [tuple(map(int, t)) for t in G["tri"]]
total = 0
for sex in ("male", "female"):
    P = [Vector(p) for p in G[sex].astype(float)]
    tree = BVHTree.FromPolygons(P, tri)
    n = [Vector((0, 0, 0)) for _ in P]
    for a, b, c in tri:
        w = (P[b] - P[a]).cross(P[c] - P[a])
        n[a] += w
        n[b] += w
        n[c] += w
    out = np.zeros(len(P))
    for i, (p, m) in enumerate(zip(P, n)):
        m.normalize()
        u = m.orthogonal().normalized()
        v = m.cross(u)
        free = 0.0
        for x, y, z in ways:
            hit = tree.ray_cast(p + m * 0.0006, u * x + v * y + m * z, 0.16)
            free += 1.0 if hit[0] is None else min(1.0, hit[3] / 0.16) ** 1.5
        out[i] = free / len(ways)
    total = total + out / 2
G["open"] = total
np.savez_compressed(path, **G)
print("SHADE", total.min().round(2), total.mean().round(2))

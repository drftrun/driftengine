"""
The same surface with fewer triangles, out of the points it already has: an edge is closed by moving one of its ends onto the
other, the one that changes the shape least first. Nothing is invented, so a lighter body shares every place, weight and
shape with the whole one and costs a list of corners and no more.
"""
import heapq

import numpy as np


def fewer(shapes, tri, goals, weights=None, dear=None, bend=1.0):
    """
    `shapes`: the same points in each shape that matters, so what is flat on one body and not on another is kept. `goals`:
    how many triangles to stop at, most first. `dear`: how much more each point's place matters. Answers a list for each goal.
    """
    tri = np.array(tri)
    n = len(shapes[0])
    S = np.stack(shapes)  # shape, point, 3
    dear = np.ones(n) if dear is None else dear
    Q = np.zeros((len(S), n, 4, 4))
    for s, P in enumerate(S):
        a, b, c = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]
        m = np.cross(b - a, c - a)
        area = np.linalg.norm(m, axis=1, keepdims=True)
        m = m / np.maximum(area, 1e-15)
        plane = np.concatenate([m, -(m * a).sum(1, keepdims=True)], 1)
        K = np.einsum("ni,nj->nij", plane, plane) * area[:, :, None]
        for k in range(3):
            np.add.at(Q[s], tri[:, k], K)
        # An open edge is the shape of a hem: a wall stands on it.
        once = {}
        for t, f in enumerate(tri):
            for u, v in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
                once.setdefault((min(u, v), max(u, v)), []).append(t)
        for (u, v), ts in once.items():
            if len(ts) == 1:
                e = P[v] - P[u]
                w = np.cross(e, m[ts[0]])
                w /= max(np.linalg.norm(w), 1e-12)
                p = np.append(w, -w @ P[u])
                k = np.outer(p, p) * (e @ e) * 12
                Q[s][u] += k
                Q[s][v] += k
    near = [set() for _ in range(n)]
    of = [set() for _ in range(n)]
    for t, f in enumerate(tri):
        for k in range(3):
            near[f[k]].update((f[(k + 1) % 3], f[(k + 2) % 3]))
            of[f[k]].add(t)
    H = np.concatenate([S, np.ones((len(S), n, 1))], 2)
    alive = np.ones(len(tri), bool)
    tri = tri.copy()

    def cost(u, v):
        """What moving `u` onto `v` would cost."""
        h = H[:, v]
        q = float(np.einsum("si,sij,sj->", h, Q[:, u] + Q[:, v], h))
        far = float(((S[:, u] - S[:, v]) ** 2).sum())
        w = 0.0 if weights is None else float(((weights[u] - weights[v]) ** 2).sum()) * far * 0.02 * bend
        return (q + w + far * far * 0.02) * dear[u]

    heap, age = [], np.zeros(n, int)

    def ask(u):
        for v in near[u]:
            heapq.heappush(heap, (cost(u, v), u, v, age[u], age[v]))

    for u in range(n):
        ask(u)
    count, out = len(tri), []
    goals = list(goals)
    while goals and heap:
        while goals and count <= goals[0]:
            out.append(tri[alive].copy())
            goals.pop(0)
        if not goals:
            break
        _, u, v, au, av = heapq.heappop(heap)
        if au != age[u] or av != age[v] or v not in near[u]:
            continue
        both = near[u] & near[v]
        shared = of[u] & of[v]
        # Closing it must not pinch the surface or turn a triangle over.
        if len(both) != len(shared):
            continue
        ok = True
        for t in of[u] - shared:
            f = tri[t]
            g = [v if x == u else x for x in f]
            for P in S:
                a = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]])
                b = np.cross(P[g[1]] - P[g[0]], P[g[2]] - P[g[0]])
                if a @ b < 0.25 * np.sqrt((a @ a) * (b @ b)):
                    ok = False
                    break
            if not ok:
                break
        if not ok:
            continue
        for t in shared:
            alive[t] = False
            for x in tri[t]:
                of[x].discard(t)
        count -= len(shared)
        for t in of[u]:
            tri[t] = [v if x == u else x for x in tri[t]]
            of[v].add(t)
        for x in near[u]:
            near[x].discard(u)
            if x != v:
                near[x].add(v)
                near[v].add(x)
        near[v].discard(v)
        Q[:, v] += Q[:, u]
        of[u], near[u] = set(), set()
        age[u] += 1
        age[v] += 1
        ask(v)
        for x in near[v]:
            heapq.heappush(heap, (cost(x, v), x, v, age[x], age[v]))
    while goals:
        out.append(tri[alive].copy())
        goals.pop(0)
    return out

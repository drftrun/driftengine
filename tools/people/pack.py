"""
Everything the Studio needs to make somebody, in one file: gzip over a line of names and a run of plain arrays. Places are
sixteen bits, and how far each shape goes from there eight or sixteen.

    python3 pack.py <person.npz> <hair.npz> <clothes.npz or -> <out.ts>
"""
import base64
import gzip
import json
import sys
from pathlib import Path

import numpy as np

from fewer import fewer

person, hair, clothes, out = sys.argv[1:5]
G, H = dict(np.load(person)), np.load(hair)
blobs, table, size = [], {}, 0


def put(name, a, kind, scale=1.0, wide=1):
    global size
    a = np.asarray(a)
    b = (np.round(a / scale) if scale != 1.0 else a).astype({"i8": np.int8, "u8": np.uint8, "i16": np.int16, "u16": np.uint16}[kind]).tobytes()
    b += b"\0" * (-len(b) % 4)
    table[name] = [kind, size, int(a.size), float(scale)]
    blobs.append(b)
    size += len(b)


def places(name, a):
    put(name, a, "i16", float(np.abs(a).max()) / 32000)


def moves(name, a, kind="i8"):
    put(name, a, kind, max(float(np.abs(a).max()), 1e-9) / (126 if kind == "i8" else 32000))


def bytes_(name, a):
    put(name, np.clip(a, 0, 1), "u8", 1 / 255)


names = [str(n) for n in G["names"]]
W = np.zeros((len(G["male"]), len(names)))
np.put_along_axis(W, G["joints"].astype(int), G["share"], 1)


def follows(prefix, joints, share):
    put(prefix + "joints", joints, "u8")
    w = np.round(share * 255).astype(int)
    w[:, 0] += 255 - w.sum(1)
    put(prefix + "weights", w, "u8")


face = np.ones(len(W))
# The lids, the lips and the nose keep their points the longest: a face is looked at.
eye = G["male_bound"][names.index("leftEye")]
q = np.stack([np.abs(G["male"][:, 0]), G["male"][:, 1], G["male"][:, 2]], 1)
face += 14 * np.clip(1 - np.linalg.norm(q - eye, axis=1) / 0.030, 0, 1) + 10 * np.clip(G["lips"] * 2, 0, 1) + 6 * np.clip(1 - np.linalg.norm(q - G["male"][G["marks"][30]], axis=1) / 0.03, 0, 1)
face += 2.2 * (G["from_head"] >= 0) * (q[:, 2] > 0.02)
shapes = [G["male"], G["female"], G["male"] + G["heavy"]]
lighter = fewer(shapes, G["tri"], (15000, 5600), W, face)
print("body:", len(G["tri"]), "triangles, then", [len(t) for t in lighter])
first = int(np.argmax(G["from_head"] >= 0))
places("at", G["male"])
moves("woman", G["female"] - G["male"], "i16")
moves("heavy", G["heavy"])
moves("strong", G["strong"])
for k, w in enumerate(G["ways"]):
    moves(f"way{k}", w[first:])
follows("", G["joints"], G["share"])
# The two sheets are of different sizes: both told so that one step of them is two and a half centimetres of skin. A point at a cut in
# a sheet is there once for each side of it, as copies that come after all the points there are.
corner, body_tri = G["corner"].copy(), G["tri"]
for own in ((body_tri >= first).all(1), ~(body_tri >= first).all(1)):
    d = np.linalg.norm(corner[own][:, 0] - corner[own][:, 1], axis=1)
    m = np.linalg.norm(G["male"][body_tri[own][:, 0]] - G["male"][body_tri[own][:, 1]], axis=1)
    corner[own] /= max(np.median(d / np.maximum(m, 1e-9)), 1e-9) * 0.026
count, seen, uv, copies, drawn = len(G["male"]), {}, {}, [], np.zeros_like(body_tri)
for t in range(len(body_tri)):
    for k in range(3):
        v, u = int(body_tri[t, k]), tuple(np.round(corner[t, k], 3))
        if (v, u) not in seen:
            if v not in uv:
                seen[(v, u)], uv[v] = v, u
            else:
                seen[(v, u)] = count + len(copies)
                uv[count + len(copies)] = u
                copies.append(v)
        drawn[t, k] = seen[(v, u)]
uv = np.array([uv.get(i, (0.0, 0.0)) for i in range(count + len(copies))])
uv -= uv.min(0)
print(len(copies), "copies at the cuts of the sheets")
put("uv", uv, "u16", float(uv.max()) / 65535)
put("copies", copies, "u16")
put("tri", drawn, "u16")
for k, t in enumerate(lighter):
    put(f"tri{k + 1}", t, "u16")
for n in ("open", "blood", "lips", "scalp", "beard", "inside"):
    bytes_(n, G[n])
for n in CUTS if (CUTS := sorted({k.split(".")[0] for k in H.files if "." in k})) else ():
    at, on = H[n + ".at"], H[n + ".on"]
    stood = (G["male"] + G["female"]) / 2
    places(f"hair.{n}.at", at - stood[on][:, None])
    put(f"hair.{n}.normal", H[n + ".normal"], "i8", 1 / 126)
    put(f"hair.{n}.on", on, "u16")
    put(f"hair.{n}.wide", np.stack([H[n + ".root"], H[n + ".tip"]], 1), "u8", 0.0001)
    bytes_(f"hair.{n}.shade", H[n + ".shade"])
    bytes_(f"hair.{n}.swings", H[n + ".swings"])
    put(f"hair.{n}.cards", H[n + ".cards"], "u8", 1 / 32)
more = {}
if clothes != "-":
    C = np.load(clothes)
    for n in sorted({k.split(".")[0] for k in C.files if "." in k}):
        g = {k: C[f"{n}.{k}"] for k in ("at", "woman", "heavy", "strong", "joints", "share", "tri", "part", "open", "hides", "hem")}
        w = np.zeros((len(g["at"]), len(names)))
        np.put_along_axis(w, g["joints"].astype(int), g["share"], 1)
        # Cloth is flat for most of its way: the whole of it is as many triangles as show, and then two lighter ones.
        whole = min(len(g["tri"]), 4000 if n in ("cap", "hat", "helmet", "band") else 2800 if n in ("underwear", "underTop") else 9000)
        levels = fewer([g["at"], g["at"] + g["woman"]], g["tri"], [whole, int(whole * 0.40), int(whole * 0.15)], w, 1 + 30 * g["hem"])
        # What no triangle holds on to any more is left out, in the order the first of them asks for the rest.
        used = np.unique(levels[0])
        new = np.full(len(g["at"]), -1)
        new[used] = np.arange(len(used))
        print(f"{n}: {len(used)} points, {[len(t) for t in levels]} triangles")
        places(f"{n}.at", g["at"][used])
        for k in ("woman", "heavy", "strong"):
            moves(f"{n}.{k}", g[k][used], "i8")
        follows(f"{n}.", g["joints"][used], g["share"][used])
        put(f"{n}.part", g["part"][used], "u8")
        bytes_(f"{n}.open", g["open"][used])
        for k, t in enumerate(levels):
            put(f"{n}.tri{k or ''}", new[t], "u16")
        more[n] = {"points": len(used)}
        put(f"{n}.hides", np.packbits(g["hides"].astype(bool), bitorder="little"), "u8")
head = json.dumps(
    dict(
        arrays=table, joints=names, head=first, ways=len(G["ways"]), steps=int(H["steps"]), cuts=list(CUTS), clothes=more, marks=G["marks"].tolist(),
        bound={s: np.round(G[s + "_bound"][: len(names)], 5).tolist() for s in ("male", "female")},
        ball={s: round(float(G[s + "_ball"]), 5) for s in ("male", "female")},
    ),
    separators=(",", ":"),
).encode()
head += b" " * (-len(head) % 4)
raw = len(head).to_bytes(4, "little") + head + b"".join(blobs)
packed = gzip.compress(raw, 9, mtime=0)
#: The licence of the head asks to go wherever the head goes, so it is in the data and not in a comment a bundler takes out.
MIT = (Path(__file__).resolve().parents[2] / "packages/game/src/people/real/ICT-FaceKit.LICENSE.txt").read_text()
notice = "The body is out of Human Base Meshes 1.4.1 by Blender Studio and the Blender community, CC0. The head and the ways it differs are out of ICT-FaceKit, https://github.com/ICT-VGL/ICT-FaceKit, under this licence: " + " ".join(MIT.split())
Path(out).write_text(
    "/**\n * Generated by tools/people/pack.py: do not edit. One person's shapes, hair and clothes: gzip in base64, with _ for /.\n"
    " * Out of Blender's Human Base Meshes (CC0) and USC ICT's FaceKit (MIT, whose notice goes with it wherever it goes).\n */\n"
    f"export const PERSON = {{\n  notice:\n    {json.dumps(notice)},\n"
    f"  data: '{base64.b64encode(packed).decode().replace('/', '_')}',\n}};\n"
)
print("packed", len(raw), "to", len(packed), "bytes,", len(table), "arrays")

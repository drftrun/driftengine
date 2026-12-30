"""
What a real person's face does, and what is behind their lips, as a file of its own that nobody fetches who has no use for it: ten shapes of the
head's own points, by the names `AwakeFace` and `Speaking` have for them, and a mouth with its teeth and tongue.

    python3 face.py <person.npz> <folder of ICT-FaceKit's FaceXModel, as .obj> <out.ts>

It needs generic_neutral_mesh, identity000 to identity003 and the expressions named below. The first are what the way from the model's own measure
to the person's is found by: the head was turned, sized and stood on a skeleton, and four of its ways are in both.
"""
import base64
import gzip
import json
import sys
from pathlib import Path

import numpy as np

from fewer import fewer

person, folder, out = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
G = np.load(person)
#: Which of the model's expressions each shape is, and how much of each.
SHAPES = {
    "blink": {"eyeBlink": 1.0},
    "glare": {"browDown": 0.95, "eyeSquint": 0.9, "noseSneer": 0.18},
    "brows": {"browInnerUp": 0.95, "browOuterUp": 1.0},
    "sorrow": {"browInnerUp": 1.0, "browDown": 0.25, "mouthFrown": 0.5},
    "bare": {"mouthUpperUp": 1.0, "mouthLowerDown": 0.8, "noseSneer": 0.55, "mouthStretch": 0.35},
    "smile": {"mouthSmile": 1.0, "cheekSquint": 0.45},
    "press": {"mouthPress": 0.9, "mouthRollUpper": 0.3, "mouthRollLower": 0.3},
    "jaw": {"jawOpen": 1.0},
    "round": {"mouthPucker": 0.75, "mouthFunnel": 0.45},
    "bite": {"mouthRollLower": 1.0, "mouthUpperUp": 0.18},
}


def obj(name):
    at, faces, of = [], {}, ""
    for line in open(folder / f"{name}.obj"):
        if line.startswith("v "):
            at.append([float(x) for x in line.split()[1:4]])
        elif line.startswith("usemtl"):
            of = line.split()[1]
        elif line.startswith("f "):
            faces.setdefault(of, []).append([int(c.split("/")[0]) - 1 for c in line.split()[1:]])
    return np.array(at), faces


MEAN, FACES = obj("generic_neutral_mesh")
N = len(MEAN)


def part(name):
    both = [folder / f"{name}{s}.obj" for s in ("", "_L", "_R")]
    return sum(obj(p.stem)[0] - MEAN for p in both if p.exists())


# ---------------------------------------------------------------- the way from the model's measure to the person's
first = int(np.argmax(G["from_head"] >= 0))
of = G["from_head"][first:]
# Only what follows the head and nothing else goes by one way. The neck goes by its own share of it.
names = [str(n) for n in G["names"]]
goes = [names.index(n) for n in ("head", "leftLid", "rightLid", "leftEye", "rightEye")]
share = np.where(np.isin(G["joints"][first:], goes), G["share"][first:], 0).sum(1)
whole = share > 0.999
A_in, A_out = [], []
for k in range(4):
    raw = obj(f"identity{k:03d}")[0] - MEAN
    A_in.append(raw[of][whole])
    A_out.append(G["ways"][k][first:][whole])
A_in, A_out = np.concatenate(A_in), np.concatenate(A_out)
# The person's ways are even on both sides and the model's are not quite: over all of them that is noise.
fit, *_ = np.linalg.lstsq(A_in, A_out, rcond=None)
left = np.linalg.norm(A_in @ fit - A_out, axis=1)
print("one centimetre of the model is", np.round(np.linalg.svd(fit)[1] * 1000, 3), "mm; off by", round(float(left.mean() * 1000), 3), "mm on the whole")
size = float(np.linalg.svd(fit)[1].mean())
u, _, vt = np.linalg.svd(fit)
A = u @ vt * size


blobs, table, long = [], {}, 0


def put(name, a, kind, scale=1.0):
    global long
    a = np.asarray(a)
    b = (np.round(a / scale) if scale != 1.0 else a).astype({"i8": np.int8, "u8": np.uint8, "i16": np.int16, "u16": np.uint16}[kind]).tobytes()
    b += b"\0" * (-len(b) % 4)
    table[name] = [kind, long, int(a.size), float(scale)]
    blobs.append(b)
    long += len(b)


moves = {}
for name, parts in SHAPES.items():
    d = sum(part(p) * k for p, k in parts.items())
    moves[name] = d @ A
    own = moves[name][of] * share[:, None]
    # A tenth of a millimetre is nothing anybody sees, and nought packs to nothing.
    own[np.linalg.norm(own, axis=1) < 1e-4] = 0
    put(f"face.{name}", own, "i8", float(np.abs(own).max()) / 126)
    print(f"{name}: up to {np.linalg.norm(own, axis=1).max() * 1000:.1f} mm, {int((own != 0).any(1).sum())} points")

# ---------------------------------------------------------------- behind the lips
base = G["male"][first:][whole]
# The face at rest is not the model's neutral, and the man is not its middle; what is behind his lips goes where his lips are.
lips = np.array([v for v, l in zip(range(len(of)), G["lips"][first:]) if l > 0.6 and whole[v]])
off = (G["male"][first:][lips] - MEAN[of][lips] @ A).mean(0)
tris = lambda faces: [(f[0], f[k], f[k + 1]) for f in faces for k in range(1, len(f) - 1)]
socket = [f for m in FACES.values() for f in m if all(11248 <= v <= 13293 for v in f)]
PIECES = {"socket": (tris(socket), 500, 0), "gums": (tris(FACES["M_GumsTongue"]), 1300, 1), "teeth": (tris(FACES["M_Teeth"]), 3600, 2)}
at, jaw, corners, kind = [], [], [], []
for name, (tri, goal, what) in PIECES.items():
    tri = np.array(tri)
    used = np.unique(tri)
    new = np.full(N, -1)
    new[used] = np.arange(len(used))
    P = MEAN[used] @ A + off
    D = moves["jaw"][used]
    got = fewer([P, P + D], new[tri], [min(goal, len(tri))])[0]
    kept = np.unique(got)
    order = np.full(len(used), -1)
    order[kept] = np.arange(len(kept)) + sum(len(a) for a in at)
    corners.append(order[got])
    at.append(P[kept])
    jaw.append(D[kept])
    kind.append(np.full(len(kept), what))
    print(f"{name}: {len(kept)} points, {len(got)} triangles")
at, jaw = np.concatenate(at), np.concatenate(jaw)
put("mouth.at", at, "i16", float(np.abs(at).max()) / 32000)
put("mouth.jaw", jaw, "i16", float(np.abs(jaw).max()) / 32000)
put("mouth.tri", np.concatenate(corners), "u16")
put("mouth.kind", np.concatenate(kind), "u8")
head_ = json.dumps({"arrays": table, "shapes": list(SHAPES)}, separators=(",", ":")).encode()
head_ += b" " * (-len(head_) % 4)
raw = len(head_).to_bytes(4, "little") + head_ + b"".join(blobs)
packed = gzip.compress(raw, 9, mtime=0)
MIT = (Path(__file__).resolve().parents[2] / "packages/game/src/people/real/ICT-FaceKit.LICENSE.txt").read_text()
notice = "What this face does and what is behind its lips are out of ICT-FaceKit, https://github.com/USC-ICT/ICT-FaceKit, under this licence: " + " ".join(MIT.split())
Path(out).write_text(
    "/**\n * Generated by tools/people/face.py: do not edit. A real person's ten shapes and their mouth: gzip in base64, with _ for /.\n"
    " * Out of USC ICT's FaceKit (MIT, whose notice goes with it wherever it goes).\n */\n"
    f"export const FACE_DATA = {{\n  notice:\n    {json.dumps(notice)},\n"
    f"  data: '{base64.b64encode(packed).decode().replace('/', '_')}',\n}};\n"
)
print("packed", len(raw), "to", len(packed), "bytes")

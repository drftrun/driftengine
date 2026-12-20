"""
Packs recorded people into the one file `@driftengine/animator` reads. See README.md for where they come from.

    python3 pack.py <moments.npz> <out.people> [source]

`moments.npz` holds, at 30 frames a second: `turn` (frames, 20 joints, 4) every joint's turn from how the body it was solved on
was built, x to its left, y behind it, z up; `root` (frames, 3) its hips in metres; `run`, which unbroken stretch each frame is of;
`source`; `joints`, their names; and `axes`, how each joint's own segment lies in that body.

What is written says nothing about that body: a joint's turn is told as how its segment lies, so any body can take it up.
Little-endian:

    "DPPL", version, frames, runs, joints            5 x uint32
    the length of each run                           runs x uint32
    the hips, each run's from its own first frame
    over the floor, and its height, in 1/4000 m      frames x 3 x int16
    each joint's turn, a joint after a joint         joints x frames x uint32

A turn in a uint32 is the three smaller of its four numbers, ten bits each, and which one was left out.
"""
import struct
import sys

import numpy as np

ORDER = ["hips", "spine1", "spine2", "chest", "neck", "head"] + [n + s for s in (".L", ".R") for n in ("clavicle", "upperarm", "forearm", "hand", "thigh", "shin", "foot")]
#: x to the left, y up, z ahead, from x to the left, y behind, z up.
TO = np.array([[1.0, 0, 0], [0, 0, 1], [0, -1, 0]])


def matrix(q):
    x, y, z, w = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(q.shape[:-1] + (3, 3))


def quat(m):
    t = np.stack([m[:, 0, 0] - m[:, 1, 1] - m[:, 2, 2], m[:, 1, 1] - m[:, 0, 0] - m[:, 2, 2], m[:, 2, 2] - m[:, 0, 0] - m[:, 1, 1], m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2]], 1)
    k, q = t.argmax(1), np.empty((len(m), 4))
    for c in range(3):
        a, b, s = (c + 1) % 3, (c + 2) % 3, k == c
        q[s, c], q[s, a], q[s, b], q[s, 3] = 1 + t[s, c], m[s, a, c] + m[s, c, a], m[s, b, c] + m[s, c, b], m[s, b, a] - m[s, a, b]
    s = k == 3
    q[s, 0], q[s, 1], q[s, 2], q[s, 3] = m[s, 2, 1] - m[s, 1, 2], m[s, 0, 2] - m[s, 2, 0], m[s, 1, 0] - m[s, 0, 1], 1 + t[s, 3]
    return q / np.linalg.norm(q, axis=1, keepdims=True)


def packed(q):
    """The three smaller of four numbers, ten bits each, and which was left out in the top two."""
    k = np.abs(q).argmax(1)
    q = q * np.where(q[np.arange(len(q)), k] < 0, -1, 1)[:, None]
    out = k.astype(np.uint32) << 30
    at = np.zeros(len(q), int)
    for c in range(4):
        use = k != c
        v = np.clip(np.round((q[:, c] * np.sqrt(2) * 0.5 + 0.5) * 1023), 0, 1023).astype(np.uint32)
        out |= np.where(use, v << (at * 10).astype(np.uint32), 0).astype(np.uint32)
        at += use
    return out


def main(src, dst, source=None):
    z = np.load(src)
    keep = np.ones(len(z["run"]), bool) if source is None else z["source"] == int(source)
    run, root = z["run"][keep], z["root"][keep].astype(float)
    names = [str(j) for j in z["joints"]]
    turn = z["turn"][keep]
    length = np.diff(np.nonzero(np.diff(run, prepend=-1, append=-1))[0])
    start = np.repeat(np.cumsum(length) - length, length)
    hips = np.stack([root[:, 0] - root[start, 0], root[:, 2], -(root[:, 1] - root[start, 1])], 1)
    assert np.abs(hips).max() * 4000 < 32767, np.abs(hips).max()
    with open(dst, "wb") as f:
        f.write(b"DPPL" + struct.pack("<4I", 1, len(run), len(length), len(ORDER)))
        f.write(length.astype("<u4").tobytes())
        f.write(np.round(hips * 4000).astype("<i2").tobytes())
        if len(run) % 2:  # What comes next is read four bytes at a time.
            f.write(b"\0\0")
        for name in ORDER:
            j = names.index(name)
            m = matrix(turn[:, j].astype(float) / 32767)
            if name in ("spine1", "spine2", "neck"):
                m = TO @ m @ TO.T
            else:  # (ahead, aside, along) as columns, told as (aside, along, ahead).
                m = (TO @ (m @ z["axes"][j]))[:, :, [1, 2, 0]]
            f.write(packed(quat(m)).astype("<u4").tobytes())
    print(dst, len(run), "frames in", len(length), "runs,", round(len(run) / 30 / 60), "minutes")


if __name__ == "__main__":
    main(*sys.argv[1:])

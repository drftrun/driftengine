"""
Blender: the two sculpted bodies as arrays, and how much each of their points follows each bone (bone heat, on the man).

    blender -b --factory-startup --python weights.py -- <human_base_meshes_bundle.blend> <out.npz>
"""
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from skeleton import places  # noqa: E402

src, out = sys.argv[sys.argv.index("--") + 1 :]
BODIES = {s: f"GEO-body_{s}_realistic" for s in ("male", "female")}
with bpy.data.libraries.load(src, link=False) as (there, here):
    here.objects = list(BODIES.values())
got = {}
for sex, name in BODIES.items():
    o = next(o for o in here.objects if o.name == name)
    bpy.context.scene.collection.objects.link(o)
    o.location = (0, 0, 0)
    o.modifiers[0].levels = 0
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", co)
    got[sex] = co.reshape(-1, 3)
    if sex == "male":
        loops = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get("vertex_index", loops)
        starts = np.empty(len(me.polygons), np.int32)
        me.polygons.foreach_get("loop_start", starts)
        uv = np.empty(len(me.loops) * 2, np.float32)
        me.uv_layers[0].data.foreach_get("uv", uv)
        got.update(loops=loops, starts=starts, uv=uv.reshape(-1, 2))
body = bpy.data.objects[BODIES["male"]]
body.modifiers.remove(body.modifiers[0])
body.data.vertices.foreach_set("co", got["male"].ravel())

begin, end, up = places()
names = list(begin)
data = bpy.data.armatures.new("heat")
rig = bpy.data.objects.new("heat", data)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for n in names:
    b = data.edit_bones.new(n)
    b.head, b.tail = Vector(begin[n]), Vector(end[n])
for n in names:
    if up[n]:
        data.edit_bones[n].parent = data.edit_bones[up[n]]
bpy.ops.object.mode_set(mode="OBJECT")
for o in bpy.context.selected_objects:
    o.select_set(False)
body.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE_AUTO")

# Heat leaks across the gap between an arm and the side it hangs by: a point follows only bones it is near.
REACH = {"Hand": 0.13, "Thumb": 0.05, "Index": 0.05, "Middle": 0.05, "Ring": 0.05, "Pinky": 0.05, "LowerArm": 0.16, "UpperArm": 0.20, "Toe": 0.13, "Foot": 0.16}
W = np.zeros((len(got["male"]), len(names)), np.float32)
group = {g.index: names.index(g.name) for g in body.vertex_groups if g.name in names}
for v in body.data.vertices:
    for g in v.groups:
        W[v.index, group[g.group]] = g.weight
P = got["male"]
far = np.zeros_like(W)
for j, n in enumerate(names):
    a, ab = begin[n], end[n] - begin[n]
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    far[:, j] = np.linalg.norm(P - (a + t[:, None] * ab), axis=1)
    bare = n.replace("left", "").replace("right", "").rstrip("123")
    if bare in REACH:
        W[far[:, j] > REACH[bare], j] = 0
    if n.startswith("left"):
        W[P[:, 0] < -0.01, j] = 0
    elif n.startswith("right"):
        W[P[:, 0] > 0.01, j] = 0
bare = W.sum(1) < 1e-4
W[bare] = 0
W[np.where(bare)[0], far[bare].argmin(1)] = 1
print("WEIGHTS", W.shape, "filled by hand", int(bare.sum()))
got["weights"], got["names"] = W / W.sum(1, keepdims=True), np.array(names)
np.savez_compressed(out, **got)

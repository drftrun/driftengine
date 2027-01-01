# Asset pipeline and the `.drft` format

**The specification. True against container format 1.33**, shipped by engine 4.35.4. Seven formats
read directly; the container carries geometry, materials, textures, opacity and reflectivity, and
parity between readers is measured rather than asserted. `HANDBOOK.md` is the handbook for using
it; this file is the reasoning behind it.

**The format is frozen and no longer at 0.x semantics.** It was held unfrozen until textures had
exercised the layout, on the principle that a design which has never carried the thing it was
built for is a guess. Textures shipped, `DRFT_VERSION_MAJOR` is 1 and `DRFT_VERSION_MINOR` is 33,
and the compatibility machinery in §4.4 has been exercised across every minor version between. **A
breaking change is no longer allowed.** Everything from here is additive under rule 4 of §4.4: a
new chunk, a new optional attribute, a new minor version, and an older reader opening the file as
though the addition were absent.

---

## 1. The problem

Every scene in this engine is currently authored in TypeScript, vertex by vertex, through
`MeshBuilder`. That has real virtues — nothing to load, nothing to cache, nothing to 404,
and a world that is generated rather than shipped — and it is why the demos can honestly
claim zero image assets. It is also why a sarcophagus took three passes to stop looking
like a baguette, and why the answer to "make it more detailed" is always "write more
code".

A game beyond a certain size cannot be modelled in a text editor. The engine needs to
accept geometry made in the tools artists actually use, without giving up what makes it
worth using.

---

## 2. Support tiers, and what each one honestly means

The request named `.blend`, `.max`, `.ma`/`.mb`. All four are _authoring_ formats, and the
engineering reality differs enormously between them:

| Format     | Tractability                                                                                                                                                                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.blend`   | **Genuinely readable.** The file carries a `DNA1` block describing its own structs, so a reader can be _generic_ — it learns the layout from the file rather than hard-coding a Blender release. Struct names drift between versions, but a mesh has looked broadly the same for a decade.  |
| `.ma`      | **Partly readable.** ASCII MEL. A subset parser can lift `createNode mesh` plus the `.vt` / `.ed` / `.fc` attributes and reconstruct polygons. It is a program, so anything procedural is out of reach, but a plain exported mesh is not.                                                   |
| `.mb`      | **Barely.** Proprietary binary, no public specification. An IFF-like container can be walked and chunks identified, but reconstructing a scene is guesswork.                                                                                                                                |
| `.max`     | **Barely.** Proprietary OLE compound document, no public specification. Same conclusion.                                                                                                                                                                                                    |
| FBX        | **Readable, and an earlier draft of this document was wrong to write it off.** The licence problem is Autodesk's _SDK_, not the format: the binary container is well understood and permissively licensed readers exist. The baker runs offline in Node, where parsing it is ordinary work. |
| OBJ        | **Trivial, and the cheapest win here.** ASCII, specified since the eighties, unchanged since, with a `.mtl` companion for materials. A complete reader is a couple of hundred lines and cannot rot.                                                                                         |
| STL        | **Trivial.** Binary or ASCII, triangles and a facet normal, nothing else — no colour, no UVs, no hierarchy. Needs vertex welding to shade smoothly, which is the only interesting part.                                                                                                     |
| 3MF        | **Open.** A zip of XML from the 3MF Consortium, with a published specification. Wants a zip reader, which `.usdz` needs too, so the two share the work.                                                                                                                                     |
| DXF        | **Documented but a poor fit.** Autodesk publishes the reference, so it is readable — but it is a CAD interchange format that is mostly 2D entities, and its mesh entities are an afterthought. Readable, rarely worth reading for a game asset.                                             |
| USD / USDZ | **Open.** Pixar's USD is Apache-2.0 with a published specification, and `.usdz` is an uncompressed zip holding a `.usda` (ASCII, straightforward) or `.usdc` (binary crate, specified). Not a proprietary format at all, and it was filed too harshly.                                      |

So rather than one yes-or-no, support is **tiered, and the tier is stated everywhere the
format is named** — in the CLI, in the error messages, and on the website.

| Tier                    | Formats                                         | Promise                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1 — Supported**       | glTF 2.0 / `.glb`, `.drft`                      | Specified, conformance-tested, covered by the compatibility rules in §4.4. Breakage is a bug.                                                                                                                                                                                                                                                                           |
| **1 — Supported**       | `.obj` + `.mtl`, `.stl`                         | Fully specified, stable for decades, and small enough to read completely rather than partly.                                                                                                                                                                                                                                                                            |
| **1 — Supported**       | `.usdz` / `.usda`, `.3mf`                       | Open specifications. Held to the same standard once their phases land.                                                                                                                                                                                                                                                                                                  |
| **2 — Experimental**    | `.fbx`, `.kn5`                                  | Read directly, best effort. The formats an asset store, or a mod community, hands you as the source.                                                                                                                                                                                                                                                                    |
| **2 — Experimental**    | `.dxf`                                          | Documented, but a CAD format whose mesh entities are an afterthought. Read what is there, refuse the rest.                                                                                                                                                                                                                                                              |
| **2 — Experimental**    | `.blend`                                        | Read directly, best effort, Blender 2.79 to 5.x: meshes, normals, materials, lights, cameras, shape keys and keyed animation (§3.2). May fail on a file this project has never seen, and may break when the vendor changes their software. Failure is always a clear refusal naming what was not understood, never a partial import. `.ma` is phase 7 and not read yet. |
| **3 — Delegated**       | anything the user's own installation can export | The CLI drives `blender --background --python` or `mayapy` to emit glTF. As reliable as tier 1, but requires the software to be installed.                                                                                                                                                                                                                              |
| **4 — Recognised only** | `.mb`, `.max`                                   | The CLI identifies the file, explains that no reader exists, and names the export that will work. It does not pretend to try.                                                                                                                                                                                                                                           |

**Tier 2 is deliberately a real attempt and deliberately not a promise.** It is worth
having because it removes a round trip through an export dialog for the common case, and
it costs nothing when it fails, because it fails by saying so. What it must never do is
half-import a scene and leave somebody wondering why their model has holes in it.

**Why tier 3 is legally clean.** Invoking a separate process is not linking. Blender is
GPL, and driving `blender --background` from another program creates no derived work. The
Autodesk tools are the user's own licensed installation doing what it is licensed to do.
The engine ships no vendor code.

**Tier 2 is legally clean too**, which is worth stating because it looks riskier than it
is: reading a file format is not copyright infringement, `.blend`'s layout is public by
construction, and MEL is a documented scripting language. What would be a problem —
shipping Autodesk's SDK, or redistributing GPL code inside a permissively licensed engine — neither tier
does.

## 3. The shape of the pipeline

```
Blender / 3ds Max / Maya          (author, licensed by the user)
        │  export or CLI convert
        ▼
   glTF 2.0 / .glb                (open standard, Khronos, royalty free)
        │  driftengine bake  ← the engine's CLI
        ▼
      .drft                       (baked, versioned, load-fast)
        │  fetch + zero-copy views
        ▼
   MeshData / Mesh / colliders    (what the engine already consumes)
```

Tier 2 readers enter the same pipeline one step earlier, producing the intermediate
representation directly instead of going through an export:

```
   .blend / .ma  ──[ tier 2 reader, best effort ]──▶  intermediate  ──▶  .drft
```

Three properties matter and all come from this split:

- **Everything converges on one intermediate**, so a `.blend` and a `.glb` reach the baker
  as the same structure. A tier 2 reader is a _front end_, not a second pipeline, and it
  cannot produce an asset the glTF path could not.
- **glTF remains the only tier 1 third-party format**, an open standard with a published
  specification and a conformance suite. Everything guaranteed rests on it; nothing
  guaranteed rests on a vendor's internal layout.
- **`.drft` is ours**, so it can be laid out for exactly how this engine uploads data,
  and versioned under rules we control.

All of this is the **baker**, which runs offline in Node. A third-party format is not parsed
at runtime _by default_, so an experimental reader meeting a file it does not understand
costs a failed build rather than a broken frame. See §3.3 for the deliberate exception.

The arrow also runs back up, for an asset an artist will improve and drop back in: `drft export`
writes a `.drft` as glTF that `driftengine bake` reads back to the same file. See §3.4.

### 3.3 Reading a source format at runtime, without baking

**Built in 0.16.0.** `src/asset/readModel.ts` is one dispatcher from a file to meshes, shared by
the baker and by a browser: every capability it may want is a parameter, so the filesystem, the two
decompressors and the resolution of a name a file states are all the caller's to supply. The rule
below is unchanged and is obeyed rather than relaxed — `demo/modelWorker.ts` runs the parse in a
worker and writes a container, which `DrftLoader` then streams exactly as it streams a fetched one,
so a `.glb`, an `.obj` and an `.fbx` all reach the screen by the path a `.drft` takes.

What follows was written before any of it existed and is left standing, because the reasoning held.

**Not built, and already possible.** Every reader in `src/asset/` is pure: no filesystem, no
Node built-in, no global state. `Inflate` is injected into the FBX reader and `assetPath.ts`
produces candidate paths without ever looking one up, both for exactly this reason. That
discipline was paid for up front and this is what it buys — the readers can run in a browser
today, unchanged.

What stops it being the default is cost, not capability, and the costs are worth stating
before anyone reaches for it:

- **Parse time on the main thread.** The 52 MB test car takes about 1.6 s to parse and
  several more to weld 4.5M corners. That is not a hitch, it is a freeze, so a runtime import
  belongs in a worker and the API has to be asynchronous from the first line rather than
  retrofitted.
- **No zero-copy.** `.drft` exists so vertex data lands at an alignment the GPU can take
  directly. A source format is parsed into fresh arrays, so a runtime import gives all of
  that up. It is the right trade for a user dropping a file onto a page and the wrong one for
  a level.
- **Memory.** The same car is 52 MB on disk and about 226 MB unwelded in memory. Baking is
  where that gets fixed, and skipping the bake means paying it.

**Textures are the interesting part, and the answer is already in place.** A runtime import
cannot look beside the model, because there is no "beside" — so the host supplies a resolver
that fetches, exactly as the baker supplies one that reads a directory. `assetCandidates`
does not change: the engine still says what to look for and the caller still says where. An
FBX that **embeds** its images needs no resolver at all, which the `Content` support makes
true today, and that is the case worth supporting first because it is the one that works with
no configuration.

So the honest rule is not "never at runtime" but: **not by default, never on the main thread,
and never inside a frame.** A malformed file must still cost a rejected import and not a
broken render, which is the same refusal the baker already makes, moved.

### 3.1 A bought asset is a _bundle_, and the tool should choose

A download from an asset store is rarely one file. It is typically the source plus
conversions:

```
tomb-props/
  source/tomb-props.fbx          ← what the artist worked in
  gltf/tomb-props.gltf + .bin    ← converted
  glb/tomb-props.glb             ← converted
  usdz/tomb-props.usdz           ← converted
  textures/*.png
```

Every one of those is the same asset, and exactly one of them is the best thing to read.
So the CLI takes the **folder or the archive**, not a file:

```
npx driftengine bake ./tomb-props -o tomb-props.drft
```

It inventories what is present, picks the highest tier available, and says so:

```
  tomb-props/ — found glb, gltf, fbx, usdz
  Using glb (tier 1). fbx would have been tier 2; usdz is equivalent but larger here.
  8 meshes, 4 materials, 6 textures embedded → tomb-props.drft (12.4 MB)
```

**The preference order is by tier, then by fidelity, and it is always printed.** Choosing
silently would be the worst of both: a tool that picked the experimental reader when a
conformance-tested one was sitting in the next folder, and no way for anybody to notice.
`--from fbx` overrides it, for comparing what the readers make of the same asset.

This is the seamless case, and it is seamless precisely because the store already did the
conversion. The tiers are then a safety net for the assets that arrive as one file.

### 3.2 `driftengine bake` — the CLI

A task of the `driftengine` command, in `@driftengine/cli`, and nothing a game has in it.

```sh
npx driftengine bake model.glb -o model.drft --pack --max-texture 2048 --collider hull:8
```

It takes a `.blend` as well, reading it directly first and handing it to the Blender on the machine where it holds something only Blender can work out:

```sh
npx driftengine bake scene.blend -o scene.drft
npx driftengine bake scene.blend -o scene.drft --direct
```

`--direct` refuses to ask Blender, and `--via-blender` asks it at once. A format there is no reader for, a `.max` or a `.ma`, is refused with the
list of those there are.

Every import of a DCC file says which route it took, unprompted:

```
  scene.blend — read directly (tier 2)
  scene.blend — exported by Blender 5.0.1, because:
    Body: the Armature modifier is evaluated by Blender, not read here
```

**What the `.blend` reader reads**, from Blender 2.79 to 5.x and from plain, gzip or zstd files
alike: meshes in every layout Blender has stored them in (the legacy structs, 3.5's named
attributes and 5.0's attribute storage), their normals by Blender's own rule — sharp edges and
faces, auto smooth, custom split normals — UVs, colour attributes and shape keys; Principled
materials wired the way the glTF importer wires them, with packed pictures; point, spot and sun
lights, blackbody colour included; cameras; parents, collection instances and render visibility;
and keyed object animation, layered actions and NLA strips included, sampled to the glTF the
rest of the pipeline reads. **What it refuses**, by name and never half-imported: anything only
Blender can evaluate — modifiers other than the smoothing ones, constraints, rigs and
geometry nodes. With Blender installed the baker then hands the file to it, through the
bundled glTF exporter, and says so; without it, it prints what it refused. A node graph it can
only approximate is read and reported, and delegated where Blender's own exporter knows more.

That line is not decoration. Somebody who reads it knows what they have, and somebody who
skips it still sees the word _experimental_ beside their own filename before anything goes
wrong. A tier 2 reader that cannot understand part of a file **refuses and names what it
did not understand** — it never returns the half of the scene it managed, because a model
with holes in it is a worse outcome than an error.

**Why both paths are legally clean.** Invoking a separate process is not linking: Blender
is GPL, and driving `blender --background` from another program creates no derived work.
Reading a file format is not infringement either — `.blend`'s layout is published by the
file itself, and MEL is a documented language. What would be a problem is shipping
Autodesk's SDK or redistributing GPL code inside a permissively licensed engine, and neither path does
either.

### 3.4 `drft export` — the way back out

The pipeline above runs one way, and an asset meant to be improved in a modelling tool and dropped
back into a game needs the other. `drft export` writes a `.drft` as a glTF 2.0 binary that
`driftengine bake` reads back to the same `.drft`:

```
npx driftengine export model.drft -o model.glb

   .drft ──drft export──▶ .glb ──Blender, or any glTF editor──▶ .glb ──drft bake──▶ .drft
```

The work is `drftToGlb` in `@driftengine/assets`, from what `readDrft` returns to the bytes of a
`.glb`. The way back in is the ordinary bake: `readModel` reads the `.glb`, and `bakeModel`, which
is everything `driftengine bake` does between reading a file and writing one, writes the `.drft`.

**What goes where.** What glTF has a field for goes in that field, so a viewer and an editor show the
meshes, materials, skeleton, clips, attachment points and lamps they expect. What it has no field for
rides in records under `extras.drift`, which the reader takes back to the chunks they came from.

| `.drft`                                                | In the `.glb`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `HEAD`                                                 | The scene's name. The name and unit scale are in the scene's record; the bounds are measured again.                                                                                                                                                                                                                                                                                                                                                                            |
| `MESH`, `MSHQ`                                         | One glTF mesh of one primitive each, in order, on a node of its own at the identity: `POSITION`, `NORMAL`, `TEXCOORD_0`, `TANGENT`, `COLOR_0` where the vertices are not the material's one colour, `JOINTS_0`/`WEIGHTS_0`, `JOINTS_1`/`WEIGHTS_1`, and the engine's own as `_EMISSIVE`, `_SPECULAR`, `_EMISSIVE_COLOR`, `_ROUGHNESS`, `_GRAIN`, `_RELIEF`, `_LAYERS` and `_CHANNEL`. The mesh's record holds its ordinal and which of those it carries.                       |
| `MORP`, `MNRM`, `MARC`                                 | The primitive's morph targets, one `POSITION` accessor a target and a `NORMAL` beside it where the mesh says how far they turn it. A way round is a target after the others, called after the one it is of, and the mesh's record says which are.                                                                                                                                                                                                                              |
| `MATL`, `SUBS`                                         | A metallic-roughness material each, the nearest reading of the engine's fields, with the whole `MATL` entry in its record and the substance as `extras.substance`.                                                                                                                                                                                                                                                                                                             |
| `TEXS`                                                 | An image and a texture each, in order. PNG and JPEG as they are; WebP through `EXT_texture_webp`.                                                                                                                                                                                                                                                                                                                                                                              |
| `NODE`, `PROP`                                         | A node per entry with its name, transform and parent. Its record holds its position in `NODE` and the mesh it names, since the mesh hangs at the identity. That mesh is called what the entry is, so the record holds the name as well: an editor that numbers the second of two (`table.001`) gives the entry its own back. What was written on it goes into its `extras` beside the record, one key a property, where Blender shows them as the custom properties they were. |
| `SKIN`                                                 | A skin. Its joints are the entries of the same names where every joint has exactly one, nested as the skin nests them, so an attachment point hangs from the bone it follows; otherwise joint nodes at the bind pose the inverse binds describe.                                                                                                                                                                                                                               |
| `ANIM`                                                 | An animation per clip, a channel and a linear sampler per track, over the first skin's joints. A clip held past its last key says so in its record.                                                                                                                                                                                                                                                                                                                            |
| `LIMT`                                                 | On the node of each joint: `extras.drift_limit` is its limit without its joint, and `extras.drift_follows` whom it follows, by name. Read from there in any glTF, so a bone's custom properties in Blender say the same.                                                                                                                                                                                                                                                       |
| `SOLD`, `RSTS`                                         | Not carried. A solid is made of the mesh again by `bake --solid`, and what rests is said beside the clips, in the file `--limits` takes.                                                                                                                                                                                                                                                                                                                                       |
| `LITE`                                                 | `KHR_lights_punctual`, each lamp on its entry where every lamp has one standing and pointing where it does, and on a node of its own otherwise. Its record holds its position in `LITE`, where it stands and points, a point light's cone and its range.                                                                                                                                                                                                                       |
| `ENTS`, `COLL`, `REGN`, `INST`                         | The scene's record, as JSON.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `LODM`                                                 | A glTF mesh a level, written as any mesh is and named by no node, so a viewer does not draw the preview over the model; the scene's record names each with a digest of its geometry.                                                                                                                                                                                                                                                                                           |
| `SDFV`, `NNET`, `NGRF`, `NAVM`, `LVOL`, `DTEX`, `LODF` | Their own bytes in a buffer view, written and read back by the chunk's codec, named by the scene's record with a length and a hash.                                                                                                                                                                                                                                                                                                                                            |

**Exact, and measured as exact.** A file `driftengine bake` wrote comes back byte for byte, every chunk.
`packages/assets/src/gltfExport.test.ts` holds a character and a level to that, quantised and not;
and by hand, on 2026-10-18, every Blender-exported fixture under `scripts/fixtures/blend` baked,
exported and baked back to an identical file, quantised and not. Four things make it exact: every array goes out as the float32 the file held; a mesh
at the identity is read without being transformed, since renormalising a float32 normal moves its last
place; influences already heaviest first are not normalised again, which moves a weight in its last
place for about 75 vertices in 100,000; and what glTF rounds or cannot say, a lamp's direction, a clip
held past its last key, an engine-only material field, the sign of a zero, rides in a record.

**What is refused, changed or not seen.** A world built from kit pieces (`KITS`, `MSHC`) and a
Gaussian splat capture (`SPLT`) have no glTF form here, and are refused rather than written as an
asset that would bake back different. A `RAW` or `BC` texture has no glTF image type, so it goes out as
PNG of its top level, which the command can encode and a caller supplies as `encodePng`; the bake
then embeds that PNG. A chunk `readDrft` does not surface (`MSHL`) or does not understand cannot be
exported, and the second is warned of. `HEAD`'s generator is the bake's own. A file written by hand
rather than baked loses what any bake would remove from it: a duplicate vertex, an attribute that
never varies.

**A record is a copy, never an authority.** Each is one string of JSON under `extras.drift`, on the
scene, a node, a mesh, a material or an animation, and each is believed only while the glTF fields
beside it still say what the export wrote: a material's while its colour, factors, maps and modes are
unchanged (alpha excepted where `OPAQUE` gives it no meaning), a lamp's while glTF places it within
float32 rounding of the record, a clip's while its keys end before the recorded duration, a carried
chunk's while its view holds the bytes its length and hash describe. An edit therefore always wins,
and the record fills in only what nobody changed. The one exception is a lamp's range, which the
record supplies wherever glTF states none, because an editor with no field for one cannot have meant
to remove it.

**Positions come back too.** Materials, placements, regions and entry links name a mesh by its
ordinal, and a manifest may name an entry or a lamp by its position, so each mesh, entry and lamp
records its own and the reader puts them back in that order whatever order an editor saved them in.
A mesh, node or lamp added, removed or duplicated in an editor shifts what the positions after it
name, and the reader says so rather than guessing.

**Extras rather than a `DRIFT_*` extension, because of what Blender keeps.** Measured with Blender 5.2:
its importer keeps `extras` on scenes, nodes, meshes and materials as custom properties and writes
them back, keeps a mesh's underscore attributes, and drops every extension it does not know. Export
from it with custom properties, punctual lights and mesh attributes included, `export_extras`,
`export_lights` and `export_attributes` in its Python API: without punctual lights, every lamp is left
out. On an unedited round trip through it, the names, hierarchy, skin, clips, materials, manifest,
colliders, regions, placements and lamps come back, in their order. What does not: joint rest poses
and node rotations come back within about 2.4e-7, and vertex colours within about 0.003, which is
what keeping them as 8-bit sRGB would do; normals it recomputes move in their fourth decimal; an
unnamed material comes back named `Material`; and the outline and the chunks carried in buffer views
are lost, because Blender keeps no mesh a node does not draw and rewrites the binary, and the bake
names each one it could not restore and builds the outline again.

---

## 4. The `.drft` format

### 4.1 Goals

1. **Zero-copy load.** Vertex and index data land in the file at 4-byte alignment so the
   loader constructs `new Float32Array(buffer, offset, count)` over the fetched
   `ArrayBuffer` with no parsing and no copy. This is the whole reason for a custom format;
   glTF+JSON cannot do it without a parse step per attribute.
2. **Compatibility that never breaks backwards.** A file written today opens in every
   future reader. Forever. See §4.4.
3. **Self-contained.** Textures embedded, so a level is one fetch and cannot half-load.
4. **Matches `MeshData` exactly**, so the loader has nothing to translate.
5. **No dependencies** to read. A decoder in plain TypeScript, in `src/asset/`.

### 4.2 Layout

Little-endian throughout. A header, then a chunk table, then chunk payloads.

```
offset  size  field
0       4     magic            'D','R','F','T'
4       2     versionMajor     u16 — incompatible generations
6       2     versionMinor     u16 — additive revisions
8       2     minReaderMajor   u16 — refuse below this
10      2     flags            u16 — bit 0: little-endian (always 1 for now)
12      4     chunkCount       u32
16      4     totalBytes       u32 — checked against the buffer, cheaply catches truncation
20      12    reserved         zeroed, must be ignored by readers
32      ...   chunk table      chunkCount × 16 bytes
...           payloads         each 4-byte aligned
```

Chunk table entry:

```
0   4   fourCC       e.g. 'MESH'
4   4   offset       u32, absolute, 4-byte aligned
8    4  byteLength   u32
12   2  flags        u16 — bit 0: REQUIRED (see §4.4)
14   2  index        u16 — ordinal within this fourCC
```

### 4.3 Chunks in v1

| FourCC | Required | Contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HEAD` | yes      | Asset name, generator string, unit scale, bounding box.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `MESH` | yes      | One mesh: vertex count, index count, and a bitmask of which attributes are present, then the raw arrays in `MeshData` order — positions, normals, colors, emissive, specular, uvs, emissiveColor, roughness, grain, relief, tangents, joints, weights, layers, indices.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `LODM` | no       | A coarse level of detail for the **whole asset**, one chunk per level, coarsest first. Byte for byte a `MESH` payload; its `index` is the level. Added in 1.2.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `NODE` | no       | Scene graph: parent index, TRS, mesh index, name. Absent means one mesh at the origin. **Specified in v1 and implemented in 1.6** — the FourCC and this row existed from the start while no writer emitted one and no reader consumed one. Rigid TRS animation is the first thing to need a hierarchy.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `MATL` | no       | Per-submesh material: base colour, emissive, specular, roughness, texture indices.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `TEXS` | no       | Embedded textures. See §4.5.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `SPLT` | no       | One block of a Gaussian splat capture, several chunks per capture, interleaved across the whole thing so any prefix of the file is a sparse version of it. Its `index` is the block ordinal. Added in 1.5.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `SKIN` | no       | One skin: joint count, a parent index per joint, an inverse bind matrix per joint, and a name block. **Written parents-first and refused in any other order**, because a palette is resolved in index order and a joint read before its parent is a rig wrong in one limb. One chunk per skin. Added in 1.6.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `COLL` | no       | The convex hulls the asset collides as: a hull count, a point total, a start table with its closing entry, then xyz points. **One chunk for the file**, pairing with nothing, because an asset's collision is a fact about the whole asset the way `SUBS` is a fact about all its materials. **Points rather than shapes**, because this package depends on nothing and a serialised shape would mean the format knowing what a face plane is; `hullShape` takes exactly what this carries. **Claimed in v1 and defined in 1.12** — the row and the FourCC existed from the start while no writer emitted one and no reader consumed one, which is the history `NODE` and `ANIM` also had.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `LITE` | no       | Lights authored in the scene, in the source's own units: a light count, a name count, the distinct names, then 64 bytes a light — kind (point, spot, directional), name index, position, direction, colour, intensity (candela, or lux for a directional light), range, the cone's inner and outer angle. **Optional**, because a scene without its lamps is darker rather than wrong. Defined at 1.18; the code was reserved before it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `ANIM` | no       | One animation clip: name, duration, and per track a joint, a path and its keys. One chunk per clip; its `index` is the clip ordinal. Added in 1.6. **This row read "Reserved. Not in v1" until then**, and §4.4's own example of a free additive change was a file carrying it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `MORP` | no       | One mesh's morph target deltas: target count, the mesh ordinal they deform, then three floats a vertex per target, interleaved by vertex. **The mesh ordinal is in the payload rather than the table's `index`**, because `index` is the ordinal within a FourCC — for a file where only the second mesh has targets, the one `MORP` chunk carries 0 and a reader pairing by it would deform the first. A chunk of its own rather than attribute bits in `MESH`, because an attribute covers every vertex once and a delta covers it once _per target_. Added in 1.7.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `MNAM` | no       | What one mesh's morph targets are called: the mesh ordinal they belong to, a count, then each name as a 16-bit UTF-8 byte length and its bytes. **Apart from `MORP` and not at its end**, because a reader of 1.7 reads every float after `MORP`'s header as a delta and would take names for geometry. Pairs by the ordinal in its payload, as `MORP` does. Written from a glTF mesh's `extras.targetNames`, so a face's `smile` and `blink` keep their names. Added in 1.26.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `MNRM` | no       | How far one mesh's morph targets turn its normals: the mesh ordinal, the widest of the turns, then ten bits a way for each target of each vertex, laid out as `MORP` is with the ways round of `MARC` after each vertex's own. Nothing after the header says that they turn none, and no chunk that the file does not know. Added in 1.30.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `MNRP` | no       | An `MNRM` carried packed, in the layout `MSHP` has: a face's turns are mostly nothing, so packed they are a sixth. Added in 1.32, and left by a reader before it, which works the turns out.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `MARC` | no       | Which of one mesh's morph targets go round something, and how: the mesh ordinal, a count, the target each is of, then three floats a vertex a way round, by vertex. **Not among `MORP`'s targets**, where an older reader would ask for a weight for each. Added in 1.30.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `LIMT` | no       | How far the joints of one skin go, and which of them go along with others: the skin's ordinal, then a record a limit, a record a follower and the grids of twists the limits name. **Apart from `SKIN` and ahead of it**, because a skin's names run to its end, and because a stream hands a skin over as it lands. Absent where a skin says neither. Added in 1.28                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `SOLD` | no       | One skin's body as something solid, dressed as it is: a grid of how far each place near it is from its outside, which part of it that is, and places on its outside. What hands are kept out of and laid on. Ahead of its `SKIN`. Absent where a skin has none. Added in 1.29                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `RSTS` | no       | What rests on a body in one clip: which hand, on which parts, from when to when, and which way its fingers point. Ahead of its `ANIM`. Absent where nothing does. Added in 1.29                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `SUBS` | no       | Which substance each material is made of: a count, then per entry a material ordinal, a UTF-8 byte length and the id. **One chunk for the file**, pairing by the ordinal in the payload for the reason `MORP`'s row gives — a file labelling only its fourth material would otherwise carry a chunk at index 0 and a reader pairing by it would set the wrong material on fire. Byte length rather than character count, because an id is text: `chêne` is five characters and six bytes. Written by the baker from a glTF material's `extras.substance`, so an artist labels the oak in Blender and the log burns like oak. Added in 1.8.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `MSHL` | no       | One level of a mesh's cluster graph: a cluster count, an index total, then per cluster a triangle span, a bounding sphere, a normal cone and two errors, then the level's indices. **One chunk per level**, because a level is a complete alternative mesh and folding them together makes one payload whose parts are only meaningful as a set — where separate chunks let a loader take the coarsest first and refine, which is the argument `coarseFirst.ts` already makes for splats. `parentError` is infinite on the coarsest level, which is how it says it has no parent: a float carries that exactly, so no sentinel and no special case. **Additive**, so a reader that does not know the code skips it by its length and loses only the GPU-driven path — which it could not have drawn anyway.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `DTEX` | no       | One material as a **decode program over a latent**, rather than as pictures: **which `MATL` entry it decodes**, a latent grid and its components, the channel specs, the decode graph's nodes, a small network's shape and weights, and a tile table carrying an offset, a length and a **content hash** per tile so two identical tiles can share one payload. **From 1.17 that table is the streaming unit and can be one**: the header carries `tileSize`, the payload is **tile-major** where there are tiles — each tile's texels together, in the grid's order across a row and then down — and the hash is `hashTile`'s **64 bits**, the number residency addresses a tile by. It was a flat list of offsets into a row-major image with a 32-bit hash nothing wrote, and a tile of a row-major image is not contiguous, so no offset and length could name one. `tileCount` of 0 means the payload is one image, which is what every material small enough not to stream still is. **The chunk carries no semantics**, because `@driftengine/drft` has no dependencies and does not know what an operation means — the types are plain arrays that `@driftengine/texture`'s own types satisfy structurally, the arrangement `Terrain` already has with `Heightfield` across the physics boundary. **It validates containment, not meaning**: a tile whose bytes run past the payload and a result register no node writes are refused, because those hand a reader arbitrary memory or an uninitialised value; whether the program is one an interpreter can run is `validateDecodeGraph`'s question. **No per-chunk version**, matching every other chunk here — the file's version covers the format and a second one is a second thing to keep in step. **Additive**, so a reader that does not know the code skips it by its length and loses only the material, which it had no way to decode. **The material index is inside the chunk rather than in the order the chunks appear**, because a file may carry a program for some of its materials and not others — a scene where one surface came from a capture and the rest were authored — and a reader pairing by position would hand the wrong material the wrong texture with nothing to fail on. |
| `SDFV` | no       | One signed distance field per mesh that has one, so indirect light can be traced through the geometry rather than against it: a count, a fixed-stride entry table carrying a mesh ordinal, three dimensions and six bounds, then every entry's samples back to back as `f32`. **The table is separate from the samples** so a reader can find one mesh's field without parsing every field before it, and so every sample block lands on a four-byte boundary and can be viewed rather than copied — `MSHL` takes its views the same way. **`f32` rather than anything smaller**, because a quantised distance is not a safe step and a march that trusts a value rounded up walks through the surface it was meant to stop at. **One chunk for the file with the ordinal per entry**, which is `SUBS`'s rule and `MORP`'s scar. **No per-chunk version**, matching every other chunk here. **Additive**, so a reader that does not know the code skips it by its length and loses only indirect light, which it had no way to trace anyway. Added at 1.13. **The ordinal `0xFFFFFFFF` (`SDFV_WHOLE_FILE`) is one field over all of the file's static geometry**, in the file's own space, from 1.18: a bought scene's walls come as a few meshes spanning the whole of it, so per-mesh fields are metre-wide voxels on exactly the walls light bounces off, where one merged field at 25 cm is a few megabytes. No reader has ever compared an ordinal with the mesh count, so an older one reads the entry and pairs it with nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `NNET` | no       | The weights of the small networks the engine evaluates, each found by a role — a FourCC the consumer chooses, so a file can carry several and a reader asks for the one it wants. A count, a fixed-stride entry table carrying the role, the input and output widths, up to eight hidden widths, the precision and the weight count, then every network's weights back to back in `evalNetwork`'s layout: each layer's matrix row by row, then its biases. **Sixteen or thirty-two bits per network**, half-precision stored as the bits a device uploads; each block is padded to a four-byte boundary so every one can be viewed rather than copied. **The weight count must be the shape's**, because a network with every weight present and a shape that lays them out differently reads as a working file and evaluates wrongly everywhere. **Two networks with one role are refused.** **No per-chunk version**, and **additive**: a reader that does not know the code skips it by its length and loses only the networks. Added at 1.14.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `NGRF` | no       | Networks built from operators rather than dense layers — the form a transformer takes, which `NNET`'s perceptron table cannot describe — each found by a role. A count, then per graph its role, the byte lengths of its structure and its payload, the structure as UTF-8 JSON (inputs, outputs, nodes naming an operator, its input and output values and its attributes, and a tensor directory of name, shape, precision and payload offset) padded to four bytes, then the tensors, each aligned to four bytes so it can be viewed rather than copied. **Sixteen or thirty-two bits per tensor.** **The chunk carries no semantics**: a reader checks the structure field by field and every tensor's bytes against the payload before viewing one, and `@driftengine/texture` validates the graph, naming any operator it lacks. **Two graphs with one role are refused.** **No per-chunk version**, and **additive**. Added at 1.15, when a file holding only networks became an asset: a converted model is weights and nothing else.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `NAVM` | no       | A polygon mesh a character can walk, **with the placement it was built at**: vertex and polygon counts, the slots each polygon has, the origin and cell size, then the vertices as x and z in cell units, the polygons, the polygon across each edge and the region each came from. The placement is inside the chunk because the vertices are _cell indices_ — a mesh that arrives without the origin and the cell size is in the wrong units at the wrong place, and looks loaded. **Containment is checked and walkability is not**: an index past the end of a table is refused on both sides, because it walks a character off the mesh; whether the polygons describe a surface anybody can cross is `@driftengine/nav`'s question. **No per-chunk version**, and **additive**: a reader that does not know the code skips it by its length and loses only the navigation. Added at 1.16.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ENTS` | no       | The things in a scene, as the entity model wrote them: a byte length, then the scene as UTF-8 JSON, padded to four bytes. **Text in a binary container, on purpose.** Every other chunk here holds numbers whose meaning this format knows; a scene holds a _consumer's_ component fields, whose types are declared in that consumer's own code. Encoding them would mean encoding somebody else's type system, extended every time they add a field, and a field the writer did not know would silently not be there. The chunk refuses text that is not a scene — a version, schemas and a list of entities with components — and leaves what a component _means_ to `deserializeWorld`, which answers in words. **No per-chunk version**: the scene carries its own. **Additive**. Added at 1.16.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `INST` | yes      | Meshes drawn many times: a group count, then per group a mesh ordinal, a copy count and one column-major 4×4 float matrix a copy. **Required**, because the mesh a group names holds one copy, and a reader that skipped the chunk would draw one candle where the file means ten thousand. Written **ahead of the meshes**, so a streaming reader knows a mesh is drawn many times before it lands. `HEAD`'s bounds cover every placed copy. The baker writes it from `findRepeats`, which finds copies an export merged into one mesh. Added at 1.18.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `REGN` | yes      | One region of a streamed world. Its id and bounds; its levels of detail finest first, each a geometric error in metres and the ordinals of the meshes it draws; its prop groups (a mesh ordinal, a copy count, a matrix a copy — a prototype may be shared by any number of regions, never also a level mesh); its occluder boxes; and one triangle mesh it collides as. **Required**, because the levels are ordinary meshes and a reader that skipped the chunk would draw every level of every region over itself. One chunk per region, **written just ahead of the meshes it introduces**, so a streaming reader knows a mesh is a region's before it lands: the meshes no region names come first, then each region's new meshes in region order, and the writer refuses any other order. A kit piece may travel with the first region whose assemblies copy it, among that region's new meshes and ahead of them, rather than at the head of the file (1.23): a world's kit is most of its bytes and a walker's first regions need a sliver of it. A piece ahead of the first mesh any region names stays the file's own. A mesh belongs to one region's one level. Added at 1.21.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `LVOL` | no       | A world's fixed lights summed offline into one dense volume: origin, spacing and samples per axis, then runs covering every sample in order — dark air, solid, or literal, a literal sample carrying eight half floats (the colour and whether it is a sample, then the direction light arrives from). Optional: a reader that skips it draws the world lit by the lights it shades exactly and loses the glow of every light past them. Written after the geometry. Added at 1.22.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `PROP` | no       | What an author wrote on the nodes, by name: Blender's custom properties, a glTF node's `extras`. A count, then per described node its position in `NODE`, how many it has, and each name and value as text; a value that was not text is its JSON. The engine gives none of it a meaning. Optional, and written ahead of `NODE`, so a streaming reader hands a node over with what is written on it. Added at 1.25.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `KITS` | yes      | The meshes that are kit pieces, ascending: drawn only as copies inside `MSHC` meshes, never on their own. **Required**, because a reader that skipped it would upload every piece as a part and draw the whole kit at the origin. Written ahead of the geometry, so a streaming reader knows a mesh is a piece before it lands. A piece is never an assembly, never placed by `INST` and never named by a region. Added at 1.23.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `MSHC` | yes      | One mesh as painted copies of kit pieces, **in place of** its `MESH` and in the same ordinal sequence: a table of surfaces — colour, emissive, specular, emissive colour, roughness, grain, relief and layer — and per copy a piece, a surface, a 3×4 matrix and how its texture stretches along each of the piece's axes. Expanded on read into the `MeshData` a `MESH` gives — normals by the inverse transpose, a mirroring copy wound back — or held this small by a streaming consumer that pages its world. **Required**, because an older reader would draw nothing where a district stands. A copy's piece comes before it in the file. Layout below. Added at 1.23.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `MSHQ` | yes      | One mesh in the bytes its data needs, **in place of** its `MESH` and in the same ordinal sequence: the same header and attribute bits, then per attribute an encoding — constant, 16-bit over the attribute's own range, octahedral 16-bit for unit normals and tangents, or raw floats — and 16-bit indices where the mesh has at most 65,536 vertices. Decoded on read into the `MeshData` a `MESH` gives, so nothing downstream changes. **Required**, because an older reader must refuse it rather than read 16-bit numbers as floats; a flag in `MESH`'s reserved word could not be, since readers ignore that word. Layout below. Added at 1.18.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `MSHP` | yes      | An `MSHQ` carried packed, **in place of** it and in the same ordinal sequence: the same payload cut into its arrays, each a meshopt stream, and on read exactly the chunk it stands for, but for which corner a triangle begins at. **Required**, and a code of its own rather than a flag on `MSHQ`, because a reader must ignore a flag it does not know and would then take packed bytes for vertices. Layout below. Added at 1.27.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `MRPP` | no       | A `MORP` carried packed, in the layout `MSHP` has. Optional, as `MORP` is. Added at 1.27.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ANMP` | no       | An `ANIM` carried packed, in the layout `MSHP` has, and counted with the plain ones: `index` is the clip's ordinal whichever way it is carried. Optional, as `ANIM` is. Added at 1.27.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `LMAP` | yes      | One page of baked light: per texel an rgb9e5 word of how much light arrives and, where there is a direction, four bytes of where from. Predicted from its neighbours and coded a byte lane at a time, without loss. **Required**, because without its light a level is nearly black, which is wrong and not merely less. Its `index` is the page. Written just ahead of the first mesh that wears it, so pages stream. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `LMBD` | yes      | Which mesh wears which page and where on it, with a region for each copy of a mesh that is placed many times, and a few places of its surface as they lay when the light was baked, by which a wall that was moved since is told. One chunk for the file, ahead of the geometry. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `LPRB` | no       | The light at places in the air: positions, and nine coefficients a colour at each as half floats, for whoever walks through a level that is baked. Absent, they are lit as they always were. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `SHDW` | no       | A mesh that casts a shadow and is not drawn: a word of flags, bit 0 for a thin part that is worth its triangles only where shadows are fine, then an `MSHQ` payload. **A chunk of its own and not a flag on `MESH`**, since a reader that ignored the flag would draw it. It takes no mesh ordinal. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `SHDP` | no       | An `SHDW` carried packed, in the layout `MSHP` has. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `SHDE` | no       | Surfaces that light goes into, by their place in `MATL`: skin and hair, with their own numbers. Ahead of `MATL`. Absent, they are drawn as plain surfaces. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `DATA` | no       | A game's own numbers or words under a name: a typed array that comes back as it went in, or text. One chunk a block. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `DATP` | no       | A `DATA` carried packed, in the layout `MSHP` has. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `SEAL` | yes      | What opens a sealed file, and the first chunk of one: which key, and the file's own key wrapped by it, with whose the file is and under which terms where that was said. **Required**, so a reader that cannot open the file refuses it by name rather than taking noise for vertices. Added in 1.31.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

`MESH` stores attributes **contiguously and separately**, not interleaved, because that is
exactly how `Mesh` uploads them — one buffer per attribute. Interleaving would mean
de-interleaving at load, which is the copy this format exists to avoid.

Every attribute array must cover every vertex or the file is rejected at load. That rule
is not decorative: a short attribute buffer is drawn by some drivers and causes others to
drop the draw entirely, which cost this project a night of debugging in August 2026. See
`validateMeshData` — the loader reuses it rather than reimplementing the check.

### 4.3.1 Payloads, byte by byte

Written out so a second implementation can be built from this document alone. Little-endian
throughout, every chunk payload starts 4-byte aligned, and every offset below is **relative
to the chunk's own `offset`** from the table.

**Strings** are one shape everywhere: `u32` byte length, then that many UTF-8 bytes, then
zero padding to the next 4-byte boundary. A reader steps over the padding, never past it.

**`HEAD`** — required, exactly one.

```
0    28   f32 x 7    unitScale, then bounds: minX minY minZ maxX maxY maxZ
28   ..   string     asset name, diagnostic only
..   ..   string     generator, the tool and version that wrote the file
```

**`MESH`** — required, one per mesh. Its `index` in the chunk table is its ordinal.

```
0    4    u32        vertexCount
4    4    u32        indexCount
8    4    u32        attribute bitmask, see below
12   4    u32        reserved, zeroed, ignored by readers
16   ..   f32        arrays, contiguous and in the frozen order below
..   ..   u32        indices, indexCount of them, last
```

Attribute bits, and the order the optional arrays appear in the payload. The order is
**ascending bit** and it is frozen, which is what lets a reader stop at the bits it knows:

| Bit | Value    | Array         | Floats per vertex |
| --- | -------- | ------------- | ----------------- |
| —   | always   | positions     | 3                 |
| —   | always   | normals       | 3                 |
| —   | always   | colors        | 3                 |
| —   | always   | emissive      | 1                 |
| 0   | `0x1`    | specular      | 1                 |
| 1   | `0x2`    | uvs           | 2                 |
| 2   | `0x4`    | emissiveColor | 3                 |
| 3   | `0x8`    | roughness     | 1                 |
| 4   | `0x10`   | grain         | 1                 |
| 5   | `0x20`   | relief        | 1                 |
| 6   | `0x40`   | tangents      | 4                 |
| 7   | `0x80`   | joints        | 4                 |
| 8   | `0x100`  | weights       | 4                 |
| 9   | `0x200`  | layers        | 1                 |
| 10  | `0x400`  | channel       | 4                 |
| 11  | `0x800`  | joints2       | 4                 |
| 12  | `0x1000` | weights2      | 4                 |
| 13  | `0x2000` | lightmapUvs   | 2                 |

`lightmapUvs` arrived in **1.31**: where on its page of baked light each vertex is. Until then a mesh
that had them was written without them and nothing said so, as `joints` once were, and a level came
back unlit. `everyField.test.ts` walks every field a mesh has through each form a mesh is written in,
and its list is typed by the mesh, so a field added without a place in the file does not compile.

`joints` and `weights` arrived in **1.11**, together, and they are the entry in this section with
the largest gap between what the format validated and what it wrote. `MeshData` declared both from
the day skinning shipped, and `validateMeshData` checked both — four floats a vertex, and neither
present without the other — while `buildMesh` listed the optional arrays it had bits for and there
were no bits for these. So a baker handed the writer a correctly-validated skinned mesh, got **no
error and no warning**, and produced a file that nothing could skin: `SKIN` carried the joint
names, their parents and their inverse binds intact, pointing at vertices that recorded no
influence on any of them. The two halves of a skin disagreed about whether this format supported
skinning, and the half that was missing was the silent one. Consumers wrote their own binary
container for a single skinned body rather than use this.

Two bits rather than one, because the frozen order is a property of _arrays_ and these are two.
They remain both-or-neither: the writer refuses one without the other before it reaches the bits,
and the reader refuses again on the way in, so a file whose writer set one bit is rejected rather
than half-skinned. Next free bits and appended last, so a 1.10 reader meets the seven arrays it
knows in the seven places it expects them, stops before these, and draws the asset in bind pose —
which is what a reader that has never heard of skinning should produce.

`tangents` arrived in **1.4** and is the first optional attribute wider than three floats a
vertex: four, with the bitangent's handedness in `w`. Next free bit, appended last, so a 1.3
reader meets the six arrays it knows in the six places it expects them and draws the asset with
no tangent frame — which is what a reader that has never heard of tangents should produce, and is
exactly what the shaders of the release that added it do with one, because nothing samples it yet.

`relief` arrived in **1.3** and is the same story one bit along: `MeshData.relief` shipped in
engine 0.23.0 and this table was not updated, so a mesh carrying microscopic relief wrote and read
back without it. Nothing failed, because the round-trip test named each attribute and a new one
adds no line to a list of names. A consumer found it by enumerating the keys instead and reporting
every loss at once, which is now how the suite checks it.

`grain` arrived in **1.1** and is the worked example of the rule above. It belongs beside
`roughness` conceptually and it is written after everything else, because inserting it where
it reads best would have shifted every array following it and repainted the model with no
error raised anywhere. A 1.0 reader meets the arrays it knows in the places it expects them,
stops at the bit it does not, and draws the asset with no grain — which is what a reader that
has never heard of grain should produce.

Every present array covers **every** vertex. A short one is a refusal, not a repair: some
drivers read past the end as zeroes and others drop the draw outright, so a file like that
renders differently on different hardware with no error on either.

**`LODM`** — optional, one per level, **coarsest first**, added in 1.2. The payload is a `MESH`
payload and nothing else, so it takes the same writer and the same reader; what differs is the
FourCC, the flag and the meaning of `index`, which is the **level ordinal** rather than a mesh
ordinal. Each level stands in for the _entire_ asset rather than for one part of it.

**A chunk of its own rather than a level field inside `MESH`**, which is what §4.6 originally
proposed and is the one part of that design that could not stand. Three things break if a coarse
level arrives as a `MESH`, and each of them is silent:

- `MESH` is **required**, so rule 2 of §4.4 does not protect anybody: a 1.1 reader would draw the
  coarse level as a real part, inside the model it stands for.
- `MATL` pairs with `MESH` **by ordinal** and both sides refuse a count mismatch, so one extra
  `MESH` either fails to open or shifts every material by one and repaints the asset.
- The streaming manifest counts `MESH` chunks to say how many parts are coming, so a progress
  readout would promise a part that never arrives.

Optional and skipped in silence, a 1.2 file opens in a 1.1 reader as the model without its
outline — which is what a reader that has never heard of one should produce.

**Written by default since 1.2's second release, and refused with `--no-lod`.** It was off at every
level to begin with, because a level of detail is a _decimation_ and how good it looks belongs to
what was decimated: the hull of the time came back as ridges and facets, and somebody waiting for a
car got a crumpled white shape. An empty stage reads as a load in progress; a bad preview reads as
a broken import. The hull is the surface of an occupancy grid now and cannot produce geometry the
model never had, so the default moved and `DrftLoaderOptions.outline: false` is what refuses it.

**A level is dropped when it would cost more than it saves**, which is the rule that made a default
safe. The grid is a fixed number of cells across whatever it is given, so a model simpler than the
grid comes back as a hull with more triangles than itself: four hand-written triangles produced
9,840, which is 308 KB of outline ahead of a model measured in bytes. Anything not at least twice
as cheap as what it stands for is not written, and both the baker and the browser's converter apply
the same function so a file is the same whichever produced it.

**`SPLT`** — optional, several chunks per capture, in block order.

```
0    4    u32        splats in this block
4    4    u32        splats in the whole capture
8    4    u32        words per splat record
12   4    u32        spherical-harmonic coefficients the source carried and the packer did not read
16   12   f32 x3     the whole capture's minimum corner
28   12   f32 x3     the whole capture's maximum corner
40   ..   u32 x N    the records, `wordsPerSplat` each, in this block's own order
```

**The record is opaque to this format**, and that is deliberate. Its `wordsPerSplat` words mean
whatever the packer that produced them says they mean — for `@driftengine/splats` today, eight
words holding a position, a packed colour, six half-float covariance terms and the splat's extent.
Keeping the meaning out of the container does two things: this file never learns the shader's texel
layout, and a later minor version can widen the record — for view-dependent colour, say — by
raising `wordsPerSplat` and nothing else. A reader that meets a width it does not understand refuses
the capture rather than misreading it.

**Every block repeats the capture's count and bounds**, twenty-eight bytes each. That makes a block
self-describing: a consumer holding only the first one can allocate its final buffers and cull
against the final extent, rather than waiting for a manifest it has already gone past.

**Several chunks rather than one, and this is the whole reason splats are in this container.** A
chunk is reported when its last byte lands, so a single chunk holding a million splats arrives all
at once and streaming buys nothing at all. Split into blocks whose contents are interleaved across
the _whole_ capture, the first block that lands is a complete sparse capture and the load opens on
a recognisable place that densifies — the same argument §4.6 makes for `LODM`, reached by a
different mechanism because a capture has no coarse version to decimate into a separate chunk. The
interleave is `coarseFirstOrder`: sort by Morton code so index order becomes spatial order, then
walk that order bit-reversed so consecutive slots are maximally far apart. Both steps are needed —
without the spatial sort the sequence decimates whatever order the trainer left, which is a slab of
one axis when a capture was written out in scan order, and `demo/dev/splatstream.html?authored=1`
is that failure on screen beside the fixed version.

**A file may carry a capture and no geometry.** The rule that an asset needs at least one `MESH`
became "at least one `MESH` or a capture with splats in it" in 1.5, in the reader, the writer and
the stream together. A capture-only asset is an ordinary asset, and refusing one would be the
container telling a consumer what its scene is allowed to be made of.

**`TEXS`** — optional, one chunk per image, in index order. Written after the geometry, so a model
shows its shape before its pictures, unless the writer is asked for them first (`texturesFirst`):
a world whose every region wears the same texture arrays cannot draw its first region until they
are in. Where they stand changes no meaning; a reader takes them in the order it meets them.

```
0    4    u32        codec: 1 PNG, 2 JPEG, 3 WEBP, 4 RAW (uncompressed RGBA8), 5 BC (1.24)
4    4    u32        width in pixels
8    4    u32        height in pixels
12   4    u32        payload byte length
16   ..   bytes      the image, compressed exactly as it arrived
..   ..   string     what the source called it, at the next 4-byte boundary after the payload
```

Width and height are stored so a consumer can budget before it decodes. They are read from
the image's own header at bake time and are advisory: the decoder remains authoritative.

The name follows the payload rather than preceding it, so the image still begins at a fixed
offset and a reader that predates the name stops before it and is none the wiser. It exists
so a texture can be **addressed** rather than counted: an ordinal is a position in whatever
order a reader happened to meet its records, and asking a consumer to depend on that is
asking it to depend on an accident. A chunk with no room for a name reads as empty.

A `BC` payload (1.24) is block-compressed texels kept as their author stored them, mip chain
included, so a device that samples the format uploads them as they are:

```
0    4    u32        block format, by its own digit: 1, 2, 3, 4, 5 or 7 for BC1 to BC7
4    4    u32        flags: bit 0, the author declared the texels sRGB; other bits ignored
8    4    u32        level count, 1 to the full chain down to 1x1
12   4    u32        reserved, 0
16   ..   bytes      each level's blocks, back to back, largest first
```

A level's size is derived and never stored: level `i` is `max(1, width >> i)` by
`max(1, height >> i)` texels, rounded up to whole 4x4 blocks of 8 bytes (BC1, BC4) or 16 (BC2,
BC3, BC5, BC7). A format number a reader does not know is refused by name; a signed or HDR format
would be a new number rather than a flag. The sRGB flag is the author's statement: how a material
slot samples its texture is the renderer's decision, as for every other codec. A device that
cannot sample a format decodes the blocks at load — `decodeBc` in `@driftengine/assets` — to what
the device would have sampled: BC4 as red alone, BC5 as red and green, a normal map's z rebuilt
by the lit shader.

**`MATL`** — optional, at most one chunk, one entry per `MESH` **paired by ordinal**.

```
0    4    u32        count, which must equal the number of MESH chunks
4    4    u32        stride, bytes per entry
8    ..   entries    count x stride bytes, laid out as below
..   ..   strings    count material names, in the same order
```

Each entry, within its `stride` bytes:

```
0    12   f32 x 3    base colour, linear, 0 to 1
12   4    f32        specular, highlight strength 0 to 1
16   4    f32        roughness, highlight width 0 to 1
20   4    f32        emissive, self illumination 0 to 1
24   12   f32 x 3    emissive colour; a negative component means inherit the base colour
36   4    f32        opacity, 1 opaque
40   4    i32        albedo texture index, or -1 for none
44   4    f32        reflectivity, how much of the environment this surface mirrors, 0 to 1
48   4    i32        normal map texture index, or -1 for none
52   4    i32        ORM map texture index - occlusion R, roughness G, metallic B - or -1
56   4    i32        emissive map texture index, or -1 for none
60   4    f32        roughness scale over the ORM map's G channel, 1 where there is no map
64   4    f32        metallic scale over the ORM map's B channel, 1 where there is no map
68   4    f32        occlusion strength over the ORM map's R channel, 0 where R means nothing
72   4    f32        cutout, the alpha below which a fragment is discarded, 0 to discard nothing
76   4    u32        flags — bit 0: the material blends, its alpha in its texture; bit 1: both faces
                     are seen, glTF's doubleSided (1.18); of a finish (1.25), bit 2: the coat follows
                     the surface's normal map, bit 3: its map's red is read, bit 4: its map's green
80   4    f32        glass transmission, the share of light that passes, 0 not glass to 1 clear (1.19)
84   4    f32        glass frost, 0 see-through to 1 fully diffusing (1.19)
88   12   f32 x 3    glass tint, the colour light takes through it, linear; white is clear (1.19)
100  4    f32        finish: how much of the surface a clear coat covers, 0 none to 1 (1.25)
104  4    f32        the coat's roughness, 0 to 1 (1.25)
108  12   f32 x 3    the sheen's colour, linear; black is no sheen (1.25)
120  4    f32        the sheen's roughness, 0 to 1 (1.25)
124  4    i32        coat map texture index - coat R, roughness G, as data - or -1 for none (1.25)
128  4    i32        sheen map texture index - colour RGB as painted, roughness A - or -1 for none (1.25)
```

So the stride a current writer declares is **100**, or **132** in a file where any material has a finish:
the last eight fields are in every entry of such a file and in none of any other, so a file without one is
byte for byte what 1.24 wrote. An entry without them reads as neither coat nor sheen.

Glass came before them: an entry written
before 1.19 is 80 bytes and reads as transmission 0, frost 0 and a white tint — not glass, which is
what every material that reached a reader before then was drawn as. The flags word came before it:
an entry written before 1.18 is 76 bytes and reads as not blending. `reflectivity` is the worked example of why the
stride is written down: a reader that predates it steps by 48 anyway, takes the ten fields it knows
and defaults reflectivity to 0, which is what a surface that never claimed to mirror anything
should be. This line was missing from this table for a while and the writer was emitting the field
the whole time — a reader built from the document alone would have read 44-byte entries and shifted
every material after the first.

**48 is now the second worked example.** A file written between 2026-08-21 and 2026-08-22 declares
48, and a current reader takes the eleven floats and the albedo index it knows and defaults all
three map indices to -1 — which is what a material that never named a map should be. The three were
appended together rather than one per feature, so the format takes one minor version instead of
three for the same result; a glTF names all four of its maps as plainly as it names the first, so
none of them is speculative. **All four indices are bound**, in the order they
were built: albedo and ORM first, normal and emissive, each without a
further stride change, which is what writing the four together bought. A baker has written all
four since the stride moved to 72, so a file baked before any of those readers existed gains its
maps by being opened in a newer one rather than by being baked again.

**Between those dates the normal index was written, read, and dropped.** `DrftLoader` was the one
layer of three that did not pass it on, so a model wearing a normal map drew smoother than its
maker shipped it and nothing failed anywhere. Binding it moved 47% of an imported figure's pixels.
That is the shape to watch for in this table: an index the container carries and a layer forgets is
invisible from both ends.

**The three scales at 60, 64 and 68 are what glTF's factors mean when a map is present.**
`roughnessFactor` and `metallicFactor` _multiply_ a `metallicRoughnessTexture` rather than standing
in for it, so a reader with nowhere to put them has to discard them — which this one did, and a
character whose base colour averages RGB 26, 27, 27 arrived blown to white because a discarded
factor read as 1. `specular` and `roughness` above remain the scalars a material states when it has
**no** map. **Their defaults are not symmetric and that is deliberate:** the two scales default to
1, the identity, because a file that never stated them meant its map as authored — and the strength
defaults to **0**, because nothing in an older file establishes that its ORM map carries occlusion
in R at all, and defaulting it to 1 would read whatever the exporter left there as a shadow.

**Read entries by the stride the file declares, not by your own.** A newer writer appends a
field and lengthens the stride; stepping by a hard-coded size would shift every entry after
the first and repaint the whole model with no error raised. Take the fields you know, skip to
the next entry, and a file from a later minor version opens correctly.

**All four map indices are checked against the texture count at load**, and a material naming a
texture the file does not carry is refused by name — an index that resolves to the wrong image
fails silently at some later frame, and one that resolves to nothing fails at none. Names are
matched to entries by position, and an absent or short name block reads as empty rather than
failing.

**`MSHQ`** — required, one per mesh, in place of its `MESH` (1.18).

```
0    4    u32        vertexCount
4    4    u32        indexCount
8    4    u32        attribute bitmask, exactly as MESH's
12   4    u32        flags — bit 0: the indices are u16
16   ..              one block per present attribute, in MESH's frozen order
..   ..   u16|u32    indices, indexCount of them, padded to 4 bytes
```

Each attribute block opens with `u8 encoding, u8 components, u16 zero`, then:

| Encoding | Name           | Payload                                                             | Bound                               |
| -------- | -------------- | ------------------------------------------------------------------- | ----------------------------------- |
| 0        | raw            | `components × vertexCount` f32                                      | exact                               |
| 1        | constant       | `components` f32, the value every vertex carries                    | exact                               |
| 2        | 16-bit range   | `components` f32 minima, `components` f32 maxima, then u16s, padded | half a step, `(max − min) / 131070` |
| 3        | octahedral     | two snorm16 a vertex                                                | 5e-5 rad, measured                  |
| 4        | octahedral, ±w | two snorm16 a vertex, then one u8 a vertex (1 is −1), padded        | 5e-5 rad; `w` exact                 |

Joints are always raw. A direction that is not unit length is raw, because an octahedral code would
bend it into one. The writer chooses constant wherever every vertex agrees, which for a bought scene
is colour and emissive, 16 bytes a vertex of nothing.

**`MSHP`**, **`MRPP`**, **`ANMP`** — an `MSHQ`, a `MORP` and an `ANIM` packed (1.27).

```
0    4    u32        byteLength of the payload this stands for
4    4    u32        section count
8    12 × count      a section:
       0   1  u8     how: 0 as it is, 1 vertices, 2 triangles
       1   1  u8     zero
       2   2  u16    bytes an element: a multiple of 4 up to 256 for vertices, 2 or 4 for triangles
       4   4  u32    the bytes it comes to
       8   4  u32    the bytes it takes here
..   ..              the sections' bytes, in order, each from a multiple of 4
```

The sections unpacked and laid end to end are the payload of the plain chunk, which is then read as it always
was. Vertices are the first version of meshoptimizer's vertex stream and triangles its index stream, as
`EXT_meshopt_compression` carries them in a glTF, with no filter. How a writer cuts a payload is its own
business: this one gives every array a section of its own, so that each number is differenced from the same
number of the vertex before, and leaves as it is whatever would come out no shorter. The bounds are
`MSHQ`'s, because what is packed is an `MSHQ`.

**`KITS`** — required, one per file, ahead of the geometry (1.23): a u32 count, then that many u32
mesh ordinals, ascending.

**`MSHC`** — required, one per assembled mesh, in place of its `MESH` (1.23).

```
0    4    u32        attribute bitmask, MESH's, less joints and weights
4    4    u32        surface count
8    ..   f32 × 12   a surface: colour r g b, emissive, specular, emissive colour r g b,
                     roughness, grain, relief, layer (a whole number)
..   4    u32        copy count
..   88 × count      a copy:
       0   4  u32    the piece, a mesh ordinal KITS names, earlier in the file than this one
       4   4  u32    the surface
       8  48  f32×12 matrix: three columns of the linear part, then the translation
      56  12  f32×3  u stretch along the piece's x, y and z
      68  12  f32×3  v stretch along the piece's x, y and z
      80   8  f32×2  u and v offset
```

**A piece is shape; a copy is shape placed and painted.** The piece's own colours and constants are
ignored and the surface's written to every vertex of the copy — except its `channel`, which is
shape too: where the assembly declares `ATTR_CHANNEL`, each copy takes its piece's sway, sky and
opacity, as a tree's sway rises from its root to its leaves however it is placed. A coordinate is multiplied by
`|stretch ⊙ t|` for the piece's unit tangent `t` (the bitangent for v) and then offset, so one unit
box serves every box in a world: its face coordinates run 0..1, and a copy carrying size over tile
repeats its texture in metres on every face. A textured assembly therefore needs tangents on its
pieces, and is refused without them. A copy whose matrix has a zero determinant is refused, because
its normals would be a division by zero.

**`LITE`** — optional, one per file (1.18).

```
0    4    u32        light count
4    4    u32        name count
8    ..              the names, each a u32 byte length then UTF-8, padded to 4
..   64 × count      the lights:
       0   4  u32    kind — 0 point, 1 spot, 2 directional
       4   4  u32    name index
       8  12  f32×3  position, world space
      20  12  f32×3  direction, world space, unit: the node's −z
      32  12  f32×3  colour, linear
      44   4  f32    intensity — candela for a point or spot, lux for a directional light
      48   4  f32    range in metres, 0 for none
      52   8  f32×2  inner and outer cone angle, radians
      60   4  f32    reserved, 0
```

**Each distinct name is written once**, because a pack of ten thousand candles can name every one
alike. The units are the source's and are not converted: what a candela is in a consumer's light
units is that consumer's exposure decision.

**`PROP`** — optional, one per file, ahead of `NODE` (1.25).

```
0    4    u32        how many nodes are described
4    ..              a node: u32 its position in NODE, u32 how many properties, then each
                     property's name and its value, both a u32 byte length then UTF-8, padded to 4
```

A value is text. What was not text where it was written is its JSON, so `true`, `12.5` and `[1,2,3]`
are told from words by parsing them, and a name a game does not know costs it nothing. A node the
chunk names past the end of `NODE` is refused.

**`LIMT`** — optional, one per skin that says anything, ahead of its `SKIN` (1.28).

```
0    4    u32        which skin, by its place among them
4    4    u32        limit count
8    4    u32        bytes a limit, 76. It was 72 before 1.31, without the last of them
12   4    u32        follower count
16   4    u32        bytes a follower, 32
20   4    u32        how many grids of twists
24   76 × limits     a limit:
       0   4  u32    the joint
       4   4  u32    kind — 0 hinge, 1 ball
       8   4  i32    its grid of twists, or −1
      12  12  f32×3  a hinge's line, or which way a ball's bone goes at rest
      24  12  f32×3  a ball: the middle of where its bone may point
      36  12  f32×3  a ball: the way the first of its swing is counted
      48  24  f32×6  a hinge: from, to, play. A ball: its four swings, then its twist from and to
      72   4  u32    a ball: 1 where it folds, as an elbow does, and each of those is asked by itself (1.31)
..   32 × followers  a follower:
       0   4  u32    the joint
       4   4  u32    whose turn it goes along with
       8   4  i32    the joint that is told in, or −1 for the one above it
      12   4  u32    0 all of it, 1 its twist, 2 its swing
      16   4  f32    how much of it
      20  12  f32×3  what a twist goes round
..   ..              a grid: u32 how many a side, then that squared f32 of `from` and as many of `to`
```

Directions are in each joint's own frame at rest and angles are degrees, as `JointLimit` and `JointFollow` of `@driftengine/drft` have them.
A joint the skin has not is refused. **A file says how far joints go and keeps none of them to it**: that is whoever poses the skeleton.

**`SOLD`** — optional, one per skin that is solid, ahead of its `SKIN` (1.29).

```text
u32    skin          its ordinal
f32    cell          how large a cell is, in metres
f32x3  low           where the first one begins
u32x3  cubes         how many cubes of eight cells a side there are each way
u32    kept          how many of them are here
u32    joints        how many parts it has
u32    skins         how many places on its outside
u32    joint[joints]
i32    at[cubes]     where each cube is among those that are kept, or -1: x first, then y, then z
f32x6  skin[skins]   a place and which way it faces
u8     lo[kept*512]  the low bytes of the distances, and then
u8     hi[kept*512]  the high ones: each an i16 less the one before it, in hundredths of a millimetre, less than 0 inside, 32767 where it is near nothing
u8     part[kept*512]  a place in `joint`, or 255
u8     skinPart[skins]
```

It is told at rest, in the mesh's own space, and asked through each joint's palette entry undone, so it holds in any pose. Written as differences and with their
bytes apart because that is what a server's packing makes small.

**`RSTS`** — optional, one per clip in which something rests, ahead of its `ANIM` (1.29).

```text
u32    clip          its ordinal
u32    count
count x:
  u32    joint       the hand that rests
  u32    parts
  f32    from, to    in seconds
  u32    pointing    1 where the three after it say which way its fingers point
  f32x3  fingers     in the model, as the first part is at rest
  u32    on[parts]   the joints it may lie on
```

**`MNRM`** — optional, one per mesh whose morph targets turn it, ahead of its mesh (1.30).

```text
u32    mesh          its ordinal
f32    widest        the longest any way of any turn is
u32    turn[...]     x, y and z in ten bits each from the lowest, each from 0 to 1022 with 511 for none, over `widest`:
                     one for each target of each vertex, every target of a vertex adjacent; none at all where the targets turn nothing
```

**`MARC`** — optional, one per mesh a target of which goes round something, ahead of its mesh (1.30).

```text
u32    mesh          its ordinal
u32    count         how many ways round there are
u32    of[count]     which of `MORP`'s targets each is of
f32x3  delta[...]    how far out of its straight way a vertex is half way along: one for each way round of each vertex
```

A way round is worn by four times the weight of its target times what is left of it, and by none past either end.

#### Added in 1.31, byte by byte

**`LMAP`**, a page of light:

```
0    4    u32        width
4    4    u32        height
8    4    u32        what light is in it: 1 the sun where it falls, 2 what is given back of it, 4 the sky,
                     8 lamps, 16 surfaces that glow
12   4    u32        how many lanes: 7, or 11 with a direction
16   4 × lanes       a lane: how many bytes it takes here
..   ..              the lanes, one after another
```

The lanes hold, for every texel row by row from the top, the difference from what its neighbours let expect: the exponent (one lane), then
green, red less green and blue less green (two lanes each, the low byte and then the high one), then the four bytes of the direction. A
difference is written as 2v, or as -2v - 1 where v is less than nought.

What is expected of a colour comes from its left (`l`), upper (`u`) and upper left (`c`) neighbour, as numbers of the exponent nought: the
smaller of `l` and `u` where `c` is at least the larger, the larger where `c` is at most the smaller, and `l + u - c` between. The exponent that
is expected is the one at which the largest of the three colours has its nine bits, from 0 to 31, and the colours are then taken at the
exponent the texel really has, rounded, 511 at most. The left neighbour of the first texel in a row is the one over it, and over the first
row there is nothing. A page with no direction has light that falls alike on every side of what it lies on, `(0, 0, 0, 1)`.

Each lane is coded by itself:

```
0    1    u8         0 as it is, 1 every byte the same, 2 coded
coded:
1    141             the length of each of 281 codes, four bits each, 0 for one that is not used
..   ..              the bits, lowest first
```

The first 256 codes are the bytes. Code 256 + b is a stretch of 2^b to 2^(b+1) - 1 noughts, and its last b bits come after it. The
codes are canonical Huffman codes, so their lengths say all of them. It is not deflate, though a browser has that: what zlib writes
differs between its versions, and a bake has to give the same bytes on every machine.

A renderer that draws with a page leaves the light the page says it holds out of its own.

**`LMBD`**, who wears what:

```
0    4    u32        how many bindings
a binding:
0    4    u32        the mesh, by its ordinal
4    4    u32        the page
8    16   f32 × 4    where on it: scale across, scale down, offset across, offset down
24   4    u32        how many copies have a region of their own, 0 for a mesh that is placed once
28   4    u32        how many places
32   16 × copies     f32 × 4 a copy, in the order of its `INST` group
..   20 × places     a place: f32 × 2 where on the mesh's own coordinates, f32 × 3 where that lay when it was baked
```

After the last binding, where any mesh has lamps over its own light that are switched by themselves (1.33):

```
0    4    u32        how many groups of lamps
..   4 + n           a group: u32 how many bytes its name has, then those, filled up to a multiple of four
..   8 × bindings    a binding, in the same order: u32 its group counted from 1, 0 for none; u32 the page with that light
```

That page is of the same layout as the mesh's own and stands just ahead of it in the file, so that both go onto the device at once. A
reader of 1.31 or 1.32 stops at the last binding and has the level with those lamps out.

**`LPRB`**, light in the air:

```
0    4    u32        how many places
4    4    u32        what light is in them, the bits of `LMAP`
8    12 × places     f32 × 3 a place
..   54 × places     half floats: nine coefficients, red, green and blue of each
```

**`SHDE`**, skin and hair:

```
0    4    u32        how many
4    40 × count      an entry:
     0   4  u32      the material, by its place in `MATL`
     4   4  u32      1 skin, 2 hair
     8  24  f32 × 6  skin: the colour of what travels under it, how far in metres, how much shows through a thin part
                     hair: how far its scales tilt in radians, how much is scattered from strand to strand, how much comes
                     through from behind
    32   4  i32      the picture that goes with it, or -1
    36   4  u32      nought
```

**`DATA`**, a game's own:

```
0    1    u8         what it is of: 0 text, 1 f32, 2 f64, 3 i8, 4 u8, 5 i16, 6 u16, 7 i32, 8 u32
1    1    u8         nought
2    2    u16        how many numbers go together, 1 for a list
4    4    u32        how many numbers there are, or bytes of text
8    4    u32        how long the name is
12   ..   utf-8      the name, padded
..   ..              the numbers, from a multiple of eight in this payload
```

Names that begin with `driftengine` are the engine's: the solids of a level and what its light was made from are kept that way.

**`MSHQ`** has three encodings more, written only where a writer was told how exact it has to be, since a reader before 1.31 refuses
them: whole numbers of a byte, for joints; steps of a power of two from the least one there is, so two meshes that share an edge
move it alike; and octahedral in fewer than sixteen bits. **Packed chunks** may hold a section as lanes (3) or counted (4) beside
meshopt's two: lanes are the differences from the element before, byte lane by byte lane, and counted is a whole count of a power of
two laid out by columns, which is what a face's shapes want. Both end in the coding above.

**What repeats (1.32).** The planes both of those end in, and a light page's, are coded by how often each byte comes. `packSmallest` tries a fourth way for each of
them, 3 in a plane's first byte: a stretch that was there before is told as how long it is and how far back it begins. After the 3 come the lengths of 296 codes and then of 40,
four bits each, and then the bits, lowest first. The first 256 are the bytes; code 256 + c is a stretch of `step(c) + 2`, and one of the forty after it says how far back,
`step(c)`. `step` goes 1, 2, 3, 4, 6, 8, 12, 16 and on, two to a doubling, each with as many bits after it as lie between it and the next. Three ways more for a section of a packed chunk: one
plane of all its bytes (5), for words and for a face's turns; meshopt's triangles in such a plane (6), after a u32 of how long they are in there; and a table by its columns (7), each
number as its difference from the one a row before, all columns one after another in as many planes as a number has bytes.

#### A sealed file

A sealed `.drft` is a `.drft`: the same header, a table with every chunk's name and order as they were, so it streams as it did. `SEAL` stands first, and every chunk after it has bit 1 of its flags set and its bytes encrypted, sixteen longer than they
were.

```
SEAL      utf-8 JSON, padded: { key, wrapped, nonce, owner?, licence? }
          key      what the game calls the key
          wrapped  the file's own key, encrypted by the game's, base64
          nonce    what it was wrapped with, base64
```

The cipher is AES-256-GCM. Each file has a key of its own, made for it and used for nothing else. The number of a chunk in the file is its
nonce, which with a key used once is never used twice, and its name, its place, its length and how many there are go in with it:
a chunk that was moved, left out or taken from another file does not open. `owner` and `licence` are part of what the key is wrapped
with, so changing them shuts the file.

Any other file is sealed in blocks of 256 KB behind twenty bytes: `DRFS`, the length of its seal, its own length, the length of a block and
how many there are, a u32 each.

What this keeps out and what it cannot is in the manual, under Keeping files sealed.

### 4.4 Compatibility rules

These are the contract, and they are deliberately strict.

1. **Old files always open.** A reader must load any file whose `minReaderMajor` is less
   than or equal to its own major version. There is no expiry and no migration step.
2. **Unknown optional chunks are skipped in silence.** That is what makes additive change
   free: a v1.6 file carrying `ANIM` opens in a v1.0 reader as a v1.0 file would. **That example
   stopped being hypothetical in 1.6**, when `ANIM` was finally defined — and it held: the chunk is
   optional, so a reader that predates it opens the file as the geometry it also carries.
3. **Unknown REQUIRED chunks are a refusal.** If a writer marks a chunk required, it is
   saying the asset is wrong without it. A reader that does not know it must refuse to
   load and say which FourCC it did not understand — never load a partial asset and let
   the wrongness show up as a rendering artefact.
4. **`versionMinor` is additive only.** New optional chunks, new attribute bits, new
   enum values with a defined fallback. It never changes the meaning of an existing byte.
5. **`versionMajor` is the escape hatch, used almost never.** It means the layout is
   incompatible. A newer major file refuses to open in an older reader — with a message
   naming both versions — which is exactly the behaviour asked for: upgrades may be
   unopenable, downgrades never are.
6. **`reserved` must be ignored**, so it can become fields later without a major bump.

A test asserts rule 1 against checked-in fixture files, one per released minor version. **The
practice failed once and is worth knowing about**: 1.3 shipped without one, and the gap was found
while adding 1.4 rather than by anything failing. It was closed by checking out the 1.3 writer and
running it, so those bytes are genuinely that writer's — fabricating them from today's writer with
a version number patched in would have looked like evidence and proved nothing. A
fixture is never regenerated — the point is that the _old bytes_ still load.

### 4.5 Textures

The engine ships no images and the demos will continue not to, but a game will have them.

`TEXS` holds one entry per texture: width, height, a codec enum, and the payload.

| Codec                    | v1       | Notes                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `PNG` / `JPEG` / `WEBP`  | yes      | Decoded with `createImageBitmap`, which every target browser has. Zero dependencies. High resolution is a matter of what is embedded; nothing here caps it.                                                                                                                                                              |
| `KTX2` (Basis Universal) | reserved | One file transcoding to the compressed format each GPU wants. Needs a ~200 KB transcoder, so it is an additive chunk once a game needs it. An uncompressed KTX2 file of ASTC, ETC2 or BC is read outside a container today, by `readKtx2` in `@driftengine/assets`, as the blocks it carries.                            |
| `RAW`                    | yes      | Uncompressed RGBA8, for generated data and tests.                                                                                                                                                                                                                                                                        |
| `BC`                     | 1.24     | BC1–BC5 and BC7 blocks with their stored mip chain, uploaded as they are where the device samples them — a byte a texel for BC7 rather than four — and decoded at load where it does not, which is most phones; there, with a worker, the loader then swaps in an ETC2 chain it encodes. Written by the baker for a DDS. |

Mip levels are stored explicitly when present, because generating them at load costs a
frame hitch on a large atlas and the baker has time the runtime does not.

### 4.6 Streaming: an asset that arrives progressively rather than all at once

**Built, in engine 0.15.0 and 0.17.0.** `DrftStream` and `streamDrft` in `src/asset/drftStream.ts`
read a container while it is arriving, `writeDrft` lays the payloads out in the order a viewer
needs them, and 0.17.0 added the coarse level of point 2 below as the `LODM` chunk: the reveal can
now open on an outline rather than on an empty stage. Everything in this section was written before
any of it existed and is left standing, because the design held — with **one correction, made
after building it**, recorded in point 2 and in §4.3.1: the level is a chunk of its own rather than
a level field inside `MESH`. Progressive textures, point 3, are still not built.

The goal is that a large model appears coarse and completes, the way a progressive image
does, instead of switching from nothing to everything. A car should show as a recognisable
car early and sharpen, and no frame should ever wait on the last byte.

**The chunk table is already a manifest.** It sits immediately after a fixed 32-byte header,
it is `chunkCount x 16` bytes, and it names every chunk's kind, offset and length. For a
187-mesh car that is about 3 KB. So a reader that has the first few kilobytes knows the
entire layout of a 74 MB file without parsing a single payload. Nothing else in the format
has to change for a consumer to fetch chunks selectively over HTTP range requests.

Three things do have to be added, and the order matters.

**1. Order the file by what a viewer needs first. Done.** `writeDrft` emits `HEAD`, then `MATL`,
then the meshes, then the textures, which is the priority order argued for at the end of this
section. `drftStream.test.ts` asserts that paint arrives before the geometry it paints. Offsets are absolute, so chunk order in
the table is free, and payload order in the file is a bake-time choice with no reader cost.
Laying the file out in priority order means a **plain sequential fetch** refines the model as
bytes arrive, with no range requests and no server support beyond serving a file. That is the
property worth designing for: range requests are an optimisation, not a dependency.

**2. Levels of detail, which is what "an outline first" actually requires. Built in 0.17.0.** A
coarse whole model has to exist as geometry before it can be drawn, so it is baked, not derived at
load. `buildCoarseLevel` clusters every mesh onto one grid and returns a single mesh, the baker
writes it as `LODM` ahead of everything else, and `DrftLoader` draws the best level it has until
the real geometry is complete.

The two notes below were right and both were needed. The swap is atomic in both directions: a finer
level takes the coarser one's place in the same call, and the outline leaves in the same frame the
merged model arrives, because a frame drawing both draws one car twice. And a merged silhouette is
what the first chunk is, for the reason given.

**Where this section was wrong: the level is not a field inside `MESH`.** `MESH` is a required
chunk, `MATL` pairs with it by ordinal, and the manifest counts it to say how many parts are
coming — so a coarse level carried as a `MESH` breaks a 1.1 reader in three silent ways. §4.3.1 has
all three. It is `LODM`, optional, and rule 2 then does exactly its job.

**What building it taught, and it is a fact about clustering rather than about this code.** A
coarse level has to be pushed _behind_ the surface it stands for, or it shows through the finished
model wherever the decimation put it in front — measured at four centimetres through the body
panels of a five-metre car. How far back is not a constant: a smooth panel needs almost nothing, a
crease needs most of a cell, and a constant big enough for the crease pulls a wing mirror off the
mirror. So each cluster is pushed until it is behind the plane of every corner that formed it, and
the demands are then smoothed across neighbours because applying each in isolation folds the hull
into spikes. Some folding survives on an asset whose interior parts share cells with its shell,
which was the honest reason **an outline is asked for rather than assumed**: it is a preview
whose quality belongs to the model, and a bad one reads as a broken import where an empty stage
reads as a load in progress. The occupancy hull removed that risk and the default moved with it;
see §4.3.1 for the budget that a default made necessary.

**3. Progressive textures. Half built in 0.17.0, and the half that is missing is a dependency
decision rather than an implementation.** §4.5 stores mip levels explicitly, and ordering them
smallest first as separate chunks would give blur-to-sharp arrival and let a consumer on a
metered connection stop early and keep a smaller texture rather than having none.

**What that needs is for the baker to resize an image, and the baker runs in Node, where there is
no decoder for a JPEG.** The engine embeds compressed bytes untouched and decodes them through
`createImageBitmap`, which is a browser API; producing a smaller version offline means either a
new dependency or shelling out to a tool that happens to be installed, and a bake whose output
depends on what is installed is a bake two machines disagree about. So it is written down here
rather than guessed at.

**What was available without it, and is built:** `DrftLoaderOptions.texturePreview`.
`createImageBitmap` resizes while it decodes, so the loader asks for a small version of each image
first and the full one after, replacing it in the same GPU object through `updateSurfaceTexture`.
A 256 pixel version of a 2048 square is a fraction of the full decode, so a tyre reads as tread
about a second earlier on a real model. It costs a second decode per image, off the main thread,
and nothing at all in the file — which is also why it does not help a metered connection, since
every byte still arrives. That is the part still owed.

#### Open decision, left for the owner: how the baker gets a smaller image

**The question is one sentence.** Mip levels inside the container need the baker to resize a JPEG
or a PNG, and the baker runs in Node, which has no decoder for either. Everything else about the
feature is ordinary work. Three ways to answer it, and the third is a real answer rather than a
placeholder:

1. **A dependency in `scripts/` only.** `sharp` (Apache-2.0, native, fast) or `jimp` (MIT, pure
   JavaScript, slower and no build step). **The bar is lower here than it looks**, and the reason is
   worth stating rather than assumed: the dependency rule in `AGENTS.md` is about what a _game_
   ships, and the baker ships nothing to a player. `src/` would not import it, the payload budget
   would not move, and a consumer without the tool installed can still open every file it wrote.
   It also keeps a bake **reproducible**, which is the property the next option gives up.
2. **Shell out to a tool if one is installed**, the way tier 3 already drives `blender
--background`: `magick` or `ffmpeg` when present, no mips when absent. Legally and structurally
   clean, and it makes the output of a bake depend on what is installed on the machine that ran it
   — so two honest bakes of one asset differ, and `driftengine diff` is right to call that a
   difference. That is the cost, and it is not small for a format whose whole promise is that a
   file is a file.
3. **Leave it.** `texturePreview` already buys the visual half from the bytes in the file, and the
   half that stays unbuilt is specifically _the metered connection_: stopping a download early and
   keeping a smaller texture rather than none. If nobody is loading these over a metered
   connection, this is a feature with no reader.

**If it is built**, the shape is already decided by §4.5 and by rule 4 of §4.4: mips are separate
`TEXS` chunks in level order, smallest first, so a reader that predates them sees the levels it
knows and a stream gets blur-to-sharp for free. It is a **minor** version, nothing already written
changes meaning, and `texturePreview` then becomes redundant for any file that carries them and
stays useful for every file that does not.

**Zero-copy survives this, and that is not obvious.** The header carries `totalBytes`, so a
streaming reader allocates one `ArrayBuffer` of the final size up front and writes arriving
bytes into it at their stated offsets. Every completed chunk is then viewed in place exactly
as it is today. The alternative, accumulating chunks into their own buffers, costs a copy per
chunk and gives up the one property this format exists for.

**What the reader needs that it does not have. Done.** `readDrft` takes a whole buffer, requires
`HEAD` and at least one `MESH`, and refuses anything partial. That is right for a file on disk and
wrong for a stream, so streaming got its own entry point rather than a flag on this one:
`DrftStream` takes bytes and reports each chunk as that chunk completes. The strictness did not
relax, it moved — a chunk is validated when its last byte arrives, the table's rules fire the
moment the table is readable, and the two rules that are about the asset as a whole (a `HEAD`
exists, at least one `MESH` exists, the material count pairs) fire at `end`. Zero-copy survived:
`totalBytes` sizes one buffer up front and every chunk is viewed in place, which
`drftStream.test.ts` pins by asserting every mesh shares one `ArrayBuffer`.

**The reveal is a sequence of stages, and it is opt-in.** The point is not only that a model
sharpens: it is that somebody can _watch it build_ — an outline, then its elements, then paint,
then texture — and that this is a thing a scene chooses rather than a thing the loader imposes.
A menu backdrop wants it; a car already on screen being swapped for a better one does not.

The stages are not invented for this. **They are the chunk kinds already in the format**, which
is the strongest argument that the layout was right:

| Stage    | What arrives                                                                                   | Roughly                                 |
| -------- | ---------------------------------------------------------------------------------------------- | --------------------------------------- |
| Outline  | a coarse merged `LODM`, where one was asked for                                                | 140 KB on the 187-mesh car, at 32 cells |
| Elements | the individual `MESH` chunks                                                                   | most of the file                        |
| Paint    | `MATL` gives every surface its colour, specular, roughness, opacity and the four maps it wears | ~13 KB                                  |
| Texture  | `TEXS`, smallest mip first                                                                     | megabytes                               |

The sizes are the interesting part. `MATL` for the 187-mesh car is 187 entries of the current
72-byte stride plus its names, on the order of **13 KB** against 74 MB of file. So "fully modelled and correctly
painted, textures still arriving" is not a contrived intermediate state — it is reachable almost
the instant the geometry is there, and it looks like a finished clay render rather than like
something broken. That is what makes the staged reveal worth building instead of merely
describable.

It also means the priority ordering has a natural answer rather than a tuned one: coarse mesh,
then `MATL`, then the fine meshes, then textures smallest first. Paint costs almost nothing and
buys the largest single jump in how finished the thing looks.

**One rule that must not be lost.** A partially arrived asset is a _visible_ state, not a
half-loaded one. It renders as a complete coarse model, never as a model with holes in it,
which is the same principle as §2's refusal to half-import: something incomplete but honest,
never something wrong that looks finished.

### 4.6.1 Runtime API

**This section described an API that was never built under these names, and it was corrected on
2026-09-03 by the row that defined `COLL`.** `loadDrft` does not exist: reading a whole file is
`readDrft`, and the streaming loader is `DrftLoader` in `@driftengine/assets`. And `colliders` was
promised as _"a `ColliderSet`, or empty"_, which `@driftengine/drft` cannot produce — the package
depends on nothing, which `boundaries.test.mjs` asserts and `drft-only` measures. Both sentences
predate the split that made it independent.

```ts
const asset = readDrft(bytes); // one decode, no device
const mesh = asset.meshes[0]; // MeshData, ready to upload
asset.colliders; // convex hulls as points, or empty
const shapes = asset.colliders.map((points) => hullShape(points));
```

Turning points into shapes is one line and belongs to whoever has a physics package, which is why
the format carries points. See `drftColliders.ts`.

Rules it inherits from the rest of the engine:

- **Fails loudly at load, never in a frame.** A malformed file throws from `readDrft` with
  a message naming the chunk and the byte offset. Nothing partial is returned.
- **Zero allocation after load.** Drawing an asset allocates nothing.
- **No global state.** Two assets in one context cannot interfere.

---

## 5. Plan

Each phase is independently shippable and leaves the engine working.

| Phase   | Deliverable                                                                                                                                                  | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1**   | ~~`.drft` reader + writer + fixtures~~ **done**                                                                                                              | `src/asset/`. Round trips, the four compatibility rules, malformed-input refusals, and a checked-in v1.0 fixture that is never regenerated. 17 tests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **2**   | ~~`driftengine bake` for glTF 2.0 / `.glb`~~ **reader done**                                                                                                 | `src/asset/gltf.ts`. Geometry, materials, the node graph flattened to world space, normals through the inverse transpose. 15 tests. The CLI that wraps it is phase 2b.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **2b**  | ~~`.obj` + `.mtl`, `.stl`, and the CLI~~ **done**                                                                                                            | `src/asset/obj.ts`, `src/asset/stl.ts`, `scripts/bake.ts`. `npm run bake -- <file-or-folder>`. Bundle inventory and the printed choice landed here rather than at phase 11 — three formats is the point at which choosing between them matters.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **2c**  | Welding and constant-attribute elision                                                                                                                       | **Named by the first real asset.** A 52 MB FBX baked to 226 MB, because every triangle corner became its own vertex and every constant attribute was written per vertex. Two fixes, both mechanical: weld vertices that share a position, normal and UV, and leave an attribute out of the file when it never varies — the engine already reads an absent array as its constant. On the car that is roughly 4.5M corners against perhaps 600k real vertices, and 55 MB of arrays holding one repeated number.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **3**   | Embedded textures                                                                                                                                            | `PNG`/`JPEG`/`WEBP`/`RAW`, `SurfaceTexture` integration, mips.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **4**   | DCC delegation: ~~Blender~~ **done in 4.7.0**                                                                                                                | Blender via `--background --python`; Maya via `mayapy` if present; 3ds Max documented as "export glTF" only, since it has no scriptable free path worth relying on.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **5**   | ~~Colliders~~ **done**; lights                                                                                                                               | `COLL` at 1.12: `drft bake --collider hull` decomposes the geometry with `decomposeConvex` and writes the hulls. `LITE` at 1.18: the baker carries glTF's `KHR_lights_punctual`, placed in world space.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **6**   | ~~Tier 2: `.blend` direct~~ **done in 4.7.0**                                                                                                                | DNA-driven, so the reader learns the layout from the file. Meshes, materials, transforms. Refuses clearly on anything else.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **7**   | Tier 2: `.ma` direct                                                                                                                                         | MEL subset — `createNode mesh` and its `.vt` / `.ed` / `.fc` attributes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **8**   | ~~Tier 4: `.mb` / `.max` recognition~~ **done**                                                                                                              | `src/asset/recognise.ts`. Identified by magic bytes rather than by extension, so a renamed file reaches the reader it deserves in either direction.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **9**   | Website section                                                                                                                                              | §6. Written once phases 1–3 are real, so nothing on the site describes something that does not exist.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **10**  | A seventh demo scene, built from an imported asset                                                                                                           | The end of the arc and the proof of it. Every existing demo stays asset-free — that claim is a differentiator and is not being dropped — so this one is _additional_, and its point is the contrast: six scenes that generate everything, and one that loads a model, side by side in the same engine.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **11**  | ~~`.usdz` / `.usda`, `.3mf`~~ **done**; bundle selection                                                                                                     | `src/asset/usd.ts`, on the shared `zip.ts`. USD needs no inflate: the format requires its entries stored so they can be memory mapped. `.usdc`, the binary crate, is refused by name rather than half-read. 3MF is `src/asset/threemf.ts` on the same reader with the inflate supplied, since a zip stores raw deflate.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ~~12~~  | ~~Tier 2: `.fbx` direct~~ **done early**                                                                                                                     | Permissively licensed readers exist and the container is well understood. Deliberately after glTF and USD: a store that ships those makes this the fallback rather than the path.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **12s** | ~~Streaming: priority layout and an incremental reader~~ **done in 0.15.0**; ~~mesh levels of detail~~ **done in 0.17.0** as `LODM`; progressive mips remain | §4.6. Needed no format break in either half: offsets are absolute, so ordering is a bake choice, `totalBytes` lets a stream keep zero-copy, and a level of detail is a new optional chunk under §4.4 rule 4.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **13**  | `.dxf`                                                                                                                                                       | Last on purpose. Documented, but a CAD format that rarely carries a game asset worth importing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 1.6     | `NODE` finally written, `SKIN` and `ANIM`                                                                                                                    | Additive, as this table predicted.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 1.7     | `MORP`                                                                                                                                                       | Additive.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.8     | `SUBS`                                                                                                                                                       | Additive.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| later   | `KTX2`, `.usdc` binary crate                                                                                                                                 | Additive. Each a minor version.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 1.9     | `LODF`, discrete levels of detail                                                                                                                            | Additive. A hand-authored level is a whole model with its own materials and hierarchy, which `LODM` — one merged, material-less outline for a progressive load — cannot hold without discarding them. **A level is a complete nested `.drft`**, because `MATL` is parallel to `MESH` by ordinal and `NODE.mesh` indexes `MESH`, so appending a level's meshes to the same arrays would leave an older reader drawing every level on top of itself. Nesting means an older reader skips one unknown chunk under rule 2 and opens the file as the full-detail model. Read as bytes and not parsed, so a consumer pays only for the level it picks. Measured on a four-level vehicle: 172, 102, 67 and 38 meshes, each level carrying its own textures because a level whose materials point at another file's images is not a valid asset — which `readDrft` refused, correctly, on the first attempt.                                                                                                                                                                                                                                                                                                                                                     |
| **14**  | ~~`.kn5`~~ **done**                                                                                                                                          | `packages/assets/src/kn5.ts`. A container with no published specification, verified against three files from a shipped car mod that each parse to _exact EOF_ — a walk that consumes a 44.6 MB file to its last byte has no field misread anywhere in it. Geometry, tangents, materials, inline textures, and **the node hierarchy**, which is what the format is worth reading for. **Right-handed, and it took a second file to learn that**: this row said left-handed for two releases, on the strength of the simulator being a DirectX title, and `readModel` mirrored every car it read. A shipped car's rear badge, rasterised out of the file with no conversion, reads forwards; through the mirror it reads backwards. Nothing numeric could catch it — a mirrored car has the same bounds, the same triangle count and the same consistent winding — and the file agrees with itself everywhere else: nose at `+z`, and the steering wheel, the driver's seat, the door named _sinistra_ and the driver's eye position in the car's own configuration all at `+x`, which is the car's left in a right-handed frame. `convertHandedness` stays in `orient.ts` for a format that genuinely is one, and gained the hierarchy half it never had. |
| 1.10    | `MATL` carries a cutout                                                                                                                                      | Additive, behind the stride the chunk already declares: an entry written at 72 opens and defaults the field to 0, which is what every file before it meant. **A cutout is a test and not an opacity**, and the format had only the second, so the two source formats that state an alpha test had nowhere to put it — glTF's `alphaMode: 'MASK'` was dropped outright, and a `.kn5` material's `ksAlphaRef` was being spent on `opacity`, which drew **nine surfaces of a hundred and two invisible** on a shipped car: four tyres, four rims and the side windows. `SurfaceMaterial.cutout` has existed in the renderer since decals landed; this is the wire between them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 1.11    | `ATTR_JOINTS` and `ATTR_WEIGHTS`                                                                                                                             | Additive, the next two free bits appended last. **The container has validated this pair since skinning shipped and wrote neither of them**: `MeshData` declared `joints` and `weights`, `validateMeshData` checked that both are four floats a vertex and that neither appears without the other, and `buildMesh` had no bit to list them under — so `SKIN` round-tripped a skeleton, its bind pose and its clips while the vertices they act on recorded no influence at all. **The write succeeded in silence**, which is what made it worth a version rather than a warning: a baker got a valid-looking file that nothing could skin, and `Mesh.isSkinned` reads `data.joints`, so what came back drew in bind pose for ever. Consumers wrote a private binary for one skinned body rather than use this — about seventy lines across a baker and a loader, and everything `.drft` would have brought with them: shard splitting, coarse-first ordering, the streaming reader. A 1.10 reader meets the seven arrays it knows in the seven places it expects them and draws the asset in bind pose.                                                                                                                                                   |
| 1.12    | `COLL` defined, `DTEX`                                                                                                                                       | Additive, and **recorded here late**: both shipped at 1.12 while this table stopped at 1.11, so the row exists because 1.13 went looking for where to put itself. `COLL`'s FourCC was claimed in v1 and carried no bytes until 1.12, which is the history `NODE` and `ANIM` also had.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 1.13    | `SDFV`                                                                                                                                                       | Additive. An object's signed distance field, baked offline by `bakeObjectSdf` and composed around the camera at runtime — neither end can do the other's job and the container is what joins them. A 1.12 reader skips the code by its length and opens the file as the geometry it also holds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 1.14    | `NNET`                                                                                                                                                       | Additive. Network weights by role, in single or half precision — the chunk Wave 2B planned and Wave 3A's refinement tier consumes. A 1.13 reader skips the code by its length and opens the file as everything else it holds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 1.15    | `NGRF`, and a file of networks alone is an asset                                                                                                             |
| 1.16    | `NAVM` and `ENTS`                                                                                                                                            | Additive. A way across a scene and the things in it — what a capture proposes and an editor saves. A 1.15 reader skips both codes by their length and opens the file as the geometry it always was.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 1.17    | `DTEX` tiles that can be streamed                                                                                                                            | **A break inside `DTEX` and nowhere else.** The chunk gains `tileSize`, its table is the grid in the grid's order, its hash is 64 bits, and a tiled payload is tile-major. Nothing had ever written a tile table, so no file carries one — which is why this is a change rather than a second table beside the first.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 1.18    | `INST`, `MSHQ` and `LITE`                                                                                                                                    | **`INST` and `MSHQ` are required**, so an older reader refuses a file carrying either by name rather than drawing one copy of ten thousand or reading 16-bit numbers as floats. A file carrying neither is byte for byte what 1.17 wrote. Measured on a bought scene of five packs: see `CHANGELOG.json`. `LITE` is optional and was a reserved code: its layout is defined here, and a reader before 1.18 skips it and loses only the lamps. `MATL` grows a flags word after the cutout, bit 0 saying the material blends, read as absent from a shorter entry. `SDFV` gains the ordinal `SDFV_WHOLE_FILE`, one field over the file's static geometry, which an older reader reads and pairs with nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 1.20    | `ATTR_LAYERS`                                                                                                                                                | Additive, the next free bit appended last: which image of a texture array each vertex's face wears, one whole number a vertex, travelling beside `uvs` and refused without them. `MSHQ` carries it exactly, never quantised, because a layer rounded onto its neighbour is another picture. A 1.19 reader meets every array it knows where it expects it, stops before this one, and draws every face at layer 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 1.21    | `REGN`                                                                                                                                                       | **Required**, so an older reader refuses a file carrying regions by name rather than drawing every level of every region at once. A file with no regions is byte for byte what 1.20 wrote.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 1.22    | `LVOL`                                                                                                                                                       | Optional, so a 1.21 reader skips it under rule 2 and loses only the distant glow. A file with no volume is byte for byte what 1.21 wrote.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.23    | `KITS`, `MSHC` and `ATTR_CHANNEL`                                                                                                                            | **Both chunks required**, so an older reader refuses a file built from a kit by name rather than drawing the kit at the origin and nothing where its copies stand. `ATTR_CHANNEL` is additive, the next free bit appended last: a mesh's sway, sky and opacity, which the writer had dropped without a word, so a 1.22 reader draws such a mesh planted, sunlit and opaque. A file with none of the three is byte for byte what 1.22 wrote.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 1.24    | `ATTR_JOINTS2`, `ATTR_WEIGHTS2` and `CODEC_BC`                                                                                                               | The next two free bits appended last: a vertex's fifth to eighth joint influences, heaviest first after the four in `ATTR_JOINTS` and `ATTR_WEIGHTS`, refused without them and without each other. `MSHQ` keeps the joints exact and the weights to sixteen bits. **A 1.23 reader refuses such a mesh by name rather than skinning it with four**: it meets the second set's floats where it expects indices, and its index scan finds them past the vertex count. `CODEC_BC` is a fifth `TEXS` codec, block-compressed texels with their stored chain; a 1.23 loader has no decoder for it, so that image's surfaces draw untextured with a warning naming codec 5 while the rest of the asset loads — the baker's `--decode-dds` writes a PNG for a consumer still on one. A file with none of the three is byte for byte what 1.23 wrote.                                                                                                                                                                                                                                                                                                                                                                                                             |
| 1.25    | `PROP`, `MATL` finish                                                                                                                                        | Optional, so a 1.24 reader skips it under rule 2 and opens the same hierarchy without what was written on it. A file whose nodes carry nothing is byte for byte what 1.24 wrote. A material's finish lengthens `MATL`'s entries under the stride they declare, so a 1.24 reader steps over it and draws the surface bare.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.26    | `MNAM`                                                                                                                                                       | Optional, so a 1.25 reader skips it under rule 2 and morphs the same targets without their names. A file whose targets are unnamed is byte for byte what 1.25 wrote.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 1.27    | `MSHP`, `MRPP`, `ANMP`                                                                                                                                       | `MSHP` **required**, so an older reader refuses a packed file by name; the other two optional, as what they stand for is. Written only where a bake is asked to `--pack`, so every other file is byte for byte what 1.26 wrote but for its minor.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 1.28    | `LIMT`                                                                                                                                                       | Optional, so a 1.27 reader skips it under rule 2 and opens the same skeleton, whose joints are free as every skeleton's were. A file whose skins say nothing is byte for byte what 1.27 wrote but for its version.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 1.29    | `SOLD`, `RSTS`                                                                                                                                               | Optional both, so a 1.28 reader skips them under rule 2 and plays the same clips on the same body, whose hands go into it where they are animated into it. A file that has neither is byte for byte what 1.28 wrote but for its version.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 1.30    | `MNRM`, `MARC`                                                                                                                                               | Optional both, so a 1.29 reader skips them under rule 2 and has the same targets under the same weights, going straight and lit as it lit them. A file that has neither is byte for byte what 1.29 wrote but for its version.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 1.31    | `ATTR_LIGHTMAP_UVS`                                                                                                                                          | The next free bit, appended last: a vertex's place on its page of baked light, exact in `MESH` and to sixteen bits of its own range in `MSHQ`. **A 1.30 reader refuses such a mesh**, since it meets these floats where it expects indices. A file without them is byte for byte what 1.30 wrote but for its version.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 1.31    | `LIMT`, wider                                                                                                                                                | A limit's record is 76 bytes and not 72: whether a ball folds. Its size was always read, so a 1.30 reader takes such a joint for the ball it was before.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 1.31    | `LMAP`, `LMBD`                                                                                                                                               | **Required both**, so a 1.30 reader refuses a level with baked light by name rather than drawing it nearly black. A file with no baked light has neither and opens as before.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 1.31    | `LPRB`, `SHDW`, `SHDP`, `SHDE`, `DATA`, `DATP`                                                                                                               | Optional all, so a 1.30 reader skips them under rule 2: people are lit by the environment, shadows come from what is drawn, skin and hair are plain surfaces, and a game's own data is not there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 1.31    | Finer `MSHQ` encodings, and sections as lanes or counted                                                                                                     | Written only by a bake that was asked to pack. A 1.30 reader refuses such a mesh by name. `quantise` without it writes what 1.30 wrote.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 1.31    | `SEAL` and the sealed flag                                                                                                                                   | **Required**, and first, so a 1.30 reader refuses a sealed file by name before it meets a sealed chunk.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 1.32    | `MNRP`, and sections as a plane, as triangles in one and as columns; a plane told by what repeats                                                            | Written only by a bake that was asked for the smallest file (`packSmallest`, `driftengine bake --smallest`). A 1.31 reader refuses such a file by the way a section or a plane is packed in; one written without it is as it was, byte for byte but for the number of the version                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 1.33    | Groups of lamps after the bindings of `LMBD`                                                                                                                 | Written only where a grade names some. A 1.32 reader stops at the last binding: the level opens with those lamps out, and the pages with their light are on the device for nothing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **15**  | `NODE` written by every reader that can see a graph                                                                                                          | **Done 2026-08-31 and additive by construction.** `MESH` keeps world-space positions, so no existing byte changes meaning under §4.4 rule 4 and a reader that skips `NODE` still draws the model — the degradation rule 2 promises. `localiseNodes` inverts a node's world matrix at load for a consumer that wants parts it can move. The alternative, node-local geometry with `NODE` marked required, was rejected: it would have made every re-baked file unopenable in an older reader to save a load-time matrix inverse.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Not in scope, deliberately:** skeletal animation and skinning (a large subsystem that
deserves its own document), and runtime import of a DCC file — tier 2 readers are part of
the _baker_, which runs offline in Node, so a malformed `.blend` can never reach a frame.

---

## 6. How the website says this

A dedicated section, and the wording matters more than usual because it names other
companies' products.

**Where.** A new `Formats` section on `driftengine.dev`, linked from the capabilities nav,
plus a short paragraph on the demos page explaining why those scenes still load nothing —
that claim is a differentiator and must not be quietly dropped when this ships.

**What it must say.**

1. The engine imports **glTF 2.0**, an open Khronos standard, and its own **`.drft`**.
2. Files from Blender, 3ds Max and Maya are supported **through the user's own
   installation of those programs**, or through any glTF they export.
3. A plain, prominent disclaimer:

   > DriftEngine is not affiliated with, endorsed by, or partnered with the Blender
   > Foundation, Autodesk, Inc., or any other vendor named here. Blender is a trademark of
   > the Blender Foundation; 3ds Max and Maya are trademarks of Autodesk, Inc. Those names
   > are used only to describe which programs' exports this engine can read. Support for
   > any third-party format is provided on a best-effort basis, is not guaranteed, and may
   > stop working when the vendor changes their software.

4. The compatibility promise for `.drft`, stated as plainly as §4.4 states it, because it
   is a genuine reason to adopt the format.

**What it must not say.** No vendor logos. No "official", "certified", "partner",
"plugin for". Describe capability, never endorsement — naming a product to say truthfully
what your software reads is normal nominative use, and a logo or an implied partnership is
not.

I am not a lawyer and this is not legal advice; if the site ever earns revenue it is worth
twenty minutes of one's time.

---

## 7. Risks

| Risk                                                  | Handling                                                                                                                                                                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The format is designed once and lived with for years. | Freeze v1.0 only after phase 3 exercises it with textures. Until then it is `0.x` and may move.                                                                                                              |
| A `.drft` that loads but is subtly wrong.             | Every array length checked at load, via the same `validateMeshData` the runtime uses. Refuse, never approximate.                                                                                             |
| Tier 2 read as a guarantee.                           | The tier is printed by the CLI on every experimental import, appears beside the format everywhere the site names it, and is in the refusal message. A partial import is never produced — it refuses instead. |
| The zero-asset identity is diluted.                   | The six existing demos stay asset-free forever, and the site keeps saying so. Phase 10 adds a seventh that loads one, positioned as the contrast rather than as a replacement.                               |
| A DCC release breaks delegation.                      | It is a CLI invocation with a version check and a clear error, not a parser. It degrades to "please export glTF", which always works.                                                                        |

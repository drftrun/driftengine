---
title: Command-line tools
description: The baker and its options, exporting back to glTF, comparing two containers, a distance-field font, the visual gate, the frame audit and the dev servers.
covers: ['Tooling']
---

# Command-line tools

The engine's tools run from a checkout of its repository, in Node, and none of them ships inside a
package a game installs. They are what produces the files a game loads, a baked `.drft` or a font
atlas, and what checks a change to the engine did what it says. Two are commands a game installs:
`driftengine-pack`, which makes a model file small, with `@driftengine/assets`, and `drift-package`,
the packager, with `@driftengine/package`.

## The baker

```sh
npm run bake -- path/to/model.glb -o public/model.drft
npm run bake -- ./a-bought-bundle -o public/model.drft
npm run bake -- ./a-bought-bundle --from obj -o public/model.drft
```

`bake` reads a model in any format [the importers](importing-models.md) read and writes a
[`.drft` container](drft.md). Given a folder, it looks through it for every model, picks the
best-supported format present, and prints what it chose and what it passed over, because a bought
asset usually ships the same model several times over and the reader used should never be a
surprise. `--from` names the format to take from a folder instead.

On the way it welds the mesh to one vertex per distinct corner, drops attributes every vertex holds
the same value of, derives tangents where a material has a normal map, finds copies an export merged
into one mesh and writes them as one mesh drawn many times, quantises the geometry, embeds the
pictures the model names, and builds the coarse outline a loader draws while the rest arrives. Every
step it took and every warning is printed. One to act on: a piece whose triangles are wound against what they
join shows its inside, so it is dark or not there. The baker says how large it is, what it is made of and where.
Another: faces a few millimetres apart that look at each other, which is a page or a leaf made as two sheets with their insides out.

| Option                        | What it does                                                                                                                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `-o file`                     | Where to write the container.                                                                                                                                                                                                              |
| `--from ext`                  | Take this format from a folder, `obj` or `fbx` for example, instead of the best-supported one.                                                                                                                                             |
| `--up axis`                   | Which way is up in the source, one of `+x`, `-x`, `+y`, `-y`, `+z`, `-z`, over what the file declares. It is never guessed; the baker warns when a model sits below its origin.                                                            |
| `--lod cells`                 | The outline's grid resolution, 40 cells by default.                                                                                                                                                                                        |
| `--no-lod`                    | Write no outline, for a model where the printed triangle count comes out absurd.                                                                                                                                                           |
| `--no-levels`                 | Skip the separate level-of-detail files a bundle ships beside its model, each otherwise baked whole with its own pictures.                                                                                                                 |
| `--max-texture px`            | Halve every picture until its longer side fits in `px`.                                                                                                                                                                                    |
| `--texture-codec jpeg`        | Re-encode opaque PNGs as JPEG, normal maps excepted. `jpeg-all` takes the normal maps too.                                                                                                                                                 |
| `--normals-directx`           | The normal maps point green down, as DirectX tools write them; turn each over on the way in.                                                                                                                                               |
| `--decode-dds`                | Decode each DDS to a PNG rather than keep its BC blocks and mip chain, for a reader older than container 1.24.                                                                                                                             |
| `--blend-as-cutout`           | Bake every blended material as a cutout at 0.5. Foliage is often exported blended; each conversion is printed so a pane of glass is caught.                                                                                                |
| `--simplify m`                | Reduce every mesh to the triangles its shape needs, the surface moving no more than `m` metres.                                                                                                                                            |
| `--sdf m`                     | Write a signed distance field over the static geometry at `m` metres a voxel, for [traced light](../rendering/driftray.md).                                                                                                                |
| `--no-instances`              | Write merged copies as they came, without finding the repeats.                                                                                                                                                                             |
| `--no-quantise`               | Write full-precision geometry. Quantised geometry is about a third of the size, within stated bounds.                                                                                                                                      |
| `--pack`                      | Pack the geometry, shapes and clips, and put triangles in an order a device draws with less work. About a third of the bytes, read back to the bit, for a container that is downloaded. A reader before container 1.27 refuses it by name. |
| `--collider none`             | The default: write no collision shape, since a bake should not invent one.                                                                                                                                                                 |
| `--collider box`              | One box around the model.                                                                                                                                                                                                                  |
| `--collider hull` or `hull:N` | Convex hulls decomposed from the model, 16 at most or `N`, up to 32, for [rigid bodies](../simulation/rigid-bodies.md).                                                                                                                    |
| `--direct`                    | Read a `.blend` with the engine's own reader, whatever it has to approximate.                                                                                                                                                              |
| `--via-blender`               | Export a `.blend` through an installed Blender, found on the path or named by the `BLENDER` environment variable.                                                                                                                          |

`--limits body.json` says how far a character's joints go and what its hands do, and stops the bake for a clip no body
could do, naming the joint, the frame and how far: see [A character's body](../simulation/bodies.md#told-when-it-is-made).

A `.blend` is read directly first. When it holds something only Blender can evaluate, a rig, a
constraint or a modifier, the baker hands it to Blender's own glTF exporter, and says which route it
took and why. Without Blender installed, the direct read stands and the approximations are listed.

## Packing a model file

```sh
npx driftengine-pack person.glb -o public/person.glb
npx driftengine-pack models/*.glb -o public/models/
```

`driftengine-pack` takes a `.glb` or a `.gltf` and writes a `.glb` that says the same in a fifth of the
bytes or less, for a game that loads the file with `readModel` rather than baking it. Nothing in the game
changes but the file. It rounds every number to a step no picture shows, joins the corners that became
one vertex, puts triangles in an order a device draws with less work, and packs what is left with
`EXT_meshopt_compression`, which `readModel` has always read and most other tools read too. It prints the
sizes and the most that anything moved. From a checkout of the engine it is `npm run pack:model -- `.

| Option                 | What it does                                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `-o file` or `folder/` | Where to write it. Several models want a folder. Without it, `name.packed.glb` where you are.                              |
| `--position-error n`   | The furthest a point may move, in the model's units. By default a 131,072nd of its size, 0.015 mm on a person.             |
| `--uv-error n`         | The furthest a texture coordinate may move, 0.000015 by default.                                                           |
| `--normal-bits n`      | Bits in each half of a normal, 8 to 16. 12 by default, which turns none by more than 0.061°.                               |
| `--tangent-bits n`     | The same for tangents.                                                                                                     |
| `--max-texture px`     | Halve every picture until its longer side fits. A JPEG or a WebP needs `@jsquash/jpeg` or `@jsquash/webp` in your project. |
| `--keep-unread`        | Keep what the engine's reader never looks at: the normals of shape keys, and texture coordinates no picture is placed by.  |
| `--keep-order`         | Leave triangles in the order they came. Those of a blended material are always left, since there the order is the picture. |
| `--exact`              | Only pack the streams, every number kept to the bit, for about half the size rather than a fifth.                          |

A packed file takes longer to open, 170 ms rather than 110 for a character of 300,000 vertices on a
desktop, and far less time to arrive: 5 MB rather than 25. `packModel` is the same step as a function,
and takes a `picture` hook for a host that can make pictures smaller itself.

The position error is a share of the model's size, so a large file moves its points further: half a millimetre on a
64 m level. Pieces that have to meet, a kit of walls or floor tiles, want an error in the model's units small enough that
no seam opens, such as `--position-error 0.0001` for a model in metres. One consumer's pieces stayed within 0.03 mm of
each other that way.

## The way back out

```sh
npm run export -- public/model.drft -o model.glb
```

`export` writes a container as a glTF 2.0 binary, so a baked character or level opens in Blender or
any glTF editor, is improved there, and bakes back with `bake`. What glTF has a field for goes in that
field: the meshes, the materials, the skeleton with the bone names a game binds by, every clip by
name, the attachment points as nodes under the bones they follow, and the lamps. What it has no field
for, the entity manifest, the colliders, the regions and the meshes drawn many times, rides in the
file's `extras`, which Blender keeps. Export from Blender with custom properties, punctual lights and
attributes included, or the lamps and the engine's own vertex values are left out of what it saves.

A container the baker wrote comes back byte for byte. What a modelling tool changed comes back as it
changed it: an edited material is read from its glTF fields, a moved lamp stands where it was moved,
and the baker says which of the engine's own values it could not restore. A world built from kit
pieces and a Gaussian splat capture are refused, since glTF has no form for either, and a picture
held as raw texels or block-compressed goes out as PNG. In code, `drftToGlb` does the export and
`bakeModel` is the bake the command runs.

## Comparing two containers

```sh
npx tsx scripts/drft-diff.ts a.drft b.drft
```

`drft-diff` compares what two containers mean, the geometry totals, the materials and the
pictures, and ignores how their bytes are laid out, since two readers of one model can
legitimately group its meshes differently. It is how a `.glb` and an `.fbx` of the same asset are
shown to bake to the same thing, and `npm run bake:check` uses it to prove two bakes of one file
agree.

## A distance-field font

```sh
npm run sdf-font -- --font ./Display.ttf --out ./public/fonts --glyphs ./glyphs.txt
```

`sdf-font` turns a TrueType font and a list of characters into the atlas and metrics that
[distance-field text](../rendering/text-and-overlays.md) draws: `atlas.png`, and `metrics.json`,
which `parseSdfFont` reads. It draws each glyph large through headless Chrome's own text stack and runs a
distance transform over it, so it needs no font parser, and measures kerning by setting each pair.
More `--font` arguments are fallbacks in order, `--runs` adds whole strings drawn as one entry, and
`--size`, `--padding`, `--distance-range`, `--texels-per-em` and `--supersample` (4 by default) tune
the atlas.

## The visual gate

A test cannot see a picture, so a change to rendering is checked by photographing held frames
before and after it:

```sh
npm run demo                               # in one terminal
node scripts/shots.mjs capture before
node scripts/shots.mjs capture after       # after the change, with the server restarted
node scripts/shots.mjs diff before after
```

`?hold=N` freezes every scene at the same frame, so two captures of one build differ in no pixel
and any difference is the change. `--backend=webgl2` photographs the other backend under its own
name, so a comparison never compares a backend with itself. `--delta` is how far a pixel must move
to count, and a faint effect needs it lower than the default. `--islands` sorts the changed pixels
into regions so a defect stands out from noise, and `--base` with `--scenes=0` points the gate at a
page of your own. The capture refuses a software renderer, whose pictures would compare nothing
real.

`probe-check.mjs` drives the backend acceptance probe and prints what it costs to compile every
shader the engine ships on this machine.

## The frame audit

```sh
node scripts/frame-audit.mjs                       # a phone viewport
node scripts/frame-audit.mjs --desktop
node scripts/frame-audit.mjs --url=https://example.com/your-game/
```

A clock on a desktop cannot say why a frame is slow on a phone: a phone's GPU is bound by memory
traffic a desktop's hides. `frame-audit` counts what a frame moves instead, the passes, which
attachments are stored and loaded and how many bytes that is, by wrapping the page's own WebGPU
calls before its scripts run. Those numbers are the same on every device, so they can be read here
and trusted there.

## The dev servers

| Command            | What it serves                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------- |
| `npm run examples` | The examples this manual runs, every one at its own address; `?backend=webgl2` forces the other backend.        |
| `npm run demo`     | The engine's own scenes, the pages the visual gate photographs.                                                 |
| `npm run editor`   | The editor, from this checkout's source. Outside it, `npx @driftengine/editor@latest <folder>` is the same one. |

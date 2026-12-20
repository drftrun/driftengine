# Credits

Everything in this repository is written for it, except where this file says otherwise. Each entry
below names what came from somewhere else, who made it, the licence it carries, and whether any of
it ships in this tree.

## Two tone curves

The numbers of the `agx` and `neutral` output transforms are their publishers'; the code around them
is this repository's. No file of theirs is here.

- **AgX** is by **Troy Sobotka**. Its matrices for the Rec. 2020 primaries are the ones Blender and
  [Filament](https://github.com/google/filament) (**Apache 2.0**) apply, and the polynomial that
  stands for its sigmoid is **Benjamin Wrensch**'s, published in
  [Minimal AgX implementation](https://iolite-engine.com/blog_posts/minimal_agx_implementation).
- **PBR Neutral** is by **the Khronos Group**, published in
  [ToneMapping](https://github.com/KhronosGroup/ToneMapping) under **Apache 2.0**.

## The Earth's air

The constants of `buildAirTable`, how much the air's molecules, haze and ozone scatter and absorb, are the
ones **Eric Bruneton** published in
[Precomputed Atmospheric Scattering](https://ebruneton.github.io/precomputed_atmospheric_scattering/)
and **Sébastien Hillaire** uses in _A Scalable and Production Ready Sky and Atmosphere Rendering
Technique_ (2020), whose way of counting light scattered more than twice is used too. The code is this
repository's, and no file of theirs is here.

## The real people

`@driftengine/game` carries one person whom every real person in a game is made from, in
`packages/game/src/people/real/data.ts`, made by `tools/people` out of two things:

- The body is from [Human Base Meshes 1.4.1](https://www.blender.org/download/demo-files/) by **Blender
  Studio and the Blender community**, dedicated to the public domain under **CC0**.
- The head, and the ways heads differ, are from
  [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit) by the **USC Institute for Creative
  Technologies**, under the **MIT licence**, copyright 2020. Its licence is beside the data and inside
  it, so it goes wherever the data does.

The skeleton and skin weights, the builds, the hair, the clothes and the way it is all put together are
this repository's. Nothing is loaded by a game that has no real person in it.

## naga, in a game's own shaders

`@driftengine/game` carries **naga** 30 by **the gfx-rs developers**, built to WebAssembly from
`tools/naga` by `scripts/naga.mjs`, under **MIT** (it is offered under MIT or Apache 2.0). It turns a
shader that somebody wrote in a game into WGSL in their browser, and it is fetched by nobody who has
written none. Its licence is beside it, in `packages/game/src/shading/naga/`.

## The voxel sandbox demo

`demo/voxelSandbox/` is a port of the **Voxel Sandbox** demo from
[Babylon Lite](https://github.com/BabylonJS/Babylon-Lite), by the **Babylon.js team and the
Babylon Lite contributors**, licensed **Apache 2.0**.

**What was taken.** The design: which blocks exist, how terrain is generated and seeded, how faces
are culled and ambient occlusion is baked, the shape of the water simulation, the mob species and
their walk cycle, the hotbar and the two fog radii. The port follows it module for module and is
meant to be read beside it.

**What was not taken.** Any of their code. None of it is in this tree, none of it is bundled, and
none of it is published. The reference sources are fetched on demand into `.reference/`, which
`.gitignore` covers, and every file under `demo/voxelSandbox/` is written against this engine's own
public API.

This tree is now Apache-2.0 itself, so the licence mismatch that first forced the clean-room rule no
longer exists. The rule stands anyway, and the reason is worth keeping: a port that reads a reference
and writes its own code owes an acknowledgement, which this file is, while a port that copies one
owes a provenance trail through every file it touched. The second is a debt this repository has
never taken on and does not intend to.

**What is different.** The reference writes two GLSL materials; this port writes no shader at all
and draws the same world through the standard material, which is the whole of what it set out to
demonstrate. `demo/voxelSandbox/GAPS.md` records every point where that cost something, and what
the engine would need to close it.

This demo is not affiliated with, endorsed by, or connected to Mojang Studios or Microsoft.
_Minecraft_ is a trademark of Mojang Studios. The genre is the subject here, not the product.

## The block textures

The [Kenney Voxel Pack](https://kenney.nl/assets/voxel-pack) by **Kenney**, released into the
public domain under **CC0 1.0**. CC0 asks for no attribution; this entry is here because a reader
of `demo/voxelSandbox/atlas.ts` should not have to work out where the pixels came from.

The tiles are fetched at runtime into `demo/dev/public/voxelpack/`, which `.gitignore` covers. They
are not committed, not bundled, and absent from the published package.

## Recorded people

DriftAnimator follows recordings from _Optical motion capture dataset of selected techniques in beginner and advanced Kyokushin karate
athletes_ by Agnieszka Szczęsna, Monika Błaszczyszyn and Magdalena Pawlyta (2021),
[figshare 4981073](https://doi.org/10.6084/m9.figshare.c.4981073), which they released under **CC0 1.0**. CC0 asks for no
attribution, and this entry is here because the work deserves one. The file made from them is
`packages/animator/recordings/karate.people`, under CC0 as well.

## The SDF font atlases

**These and the fonts below are the only third-party-derived files actually committed to this tree**,
which is why this entry matters more than those above it. `demo/dev/public/fonts/latin/atlas.png` and
`demo/dev/public/fonts/arabic-run/atlas.png` are signed-distance-field atlases baked by
`npm run sdf-font` from two system fonts. A rasterised, distance-transformed atlas is a derivative
of the original outlines, so each carries its original's licence.

- **DejaVu Sans** — `latin/`. **Bitstream Vera License**, with the DejaVu changes themselves in the
  public domain. Free to use, copy, modify and distribute; the licence text must travel with it,
  and it does: `latin/LICENSE-DejaVu.txt`, beside the atlas.
- **Noto Sans Arabic** — `arabic-run/`. **SIL Open Font License 1.1**, which permits derivatives and
  requires the copyright notice and licence to accompany them; both are in
  `arabic-run/LICENSE-NotoSansArabic.txt`, beside the atlas.

**Both texts were missing until 2026-09-20**, and this document named the obligation for months
while the tree did not meet it — the atlases were committed and their licences were not. Pointing
at `/usr/share/doc/...` is a path on one Debian machine and a URL is a promise about somebody
else's server; neither travels with a clone. `scripts/packages.test.mjs` asserts the pair now.

Only the glyphs the demo draws are baked, which is why each atlas is tens of kilobytes rather than
megabytes. `demo/dev/public/fonts/README.md` names the exact source file, the Debian package it came
from, the glyph set, and the command that regenerates each one.

**Neither reaches a published package.** `demo/` is not inside any package, and every package ships
only its own `dist`, `src`, `README.md`, `LICENSE` and `NOTICE`.

## The fonts

- **Roboto Slab Bold** by **Christian Robertson**, copyright Google 2013, under the **Apache License 2.0**.
  `examples/letters/RobotoSlab-Bold-latin.ttf` is its Latin letters, with the licence beside it in
  `examples/letters/LICENSE-RobotoSlab.txt`; `scripts/fixtures/font/` holds ten of its glyphs for the tests,
  once as they are and once with their outlines rewritten as PostScript curves, with the same licence beside
  them. None of them is in a published package.

## The proprietary model formats this engine reads

`packages/assets/` reads **`.kn5`** (Assetto Corsa, Kunos Simulazioni) and **`.fbx`** (Autodesk),
alongside the open formats. Both readers are independent implementations and neither takes anything
from its originator.

**What was not used.** No SDK, no header, no decompiled binary, no vendored code, and no copied
specification. `.kn5` has no published specification at all: what `packages/assets/src/kn5.ts`
implements was established by observing files, and the evidence it rests on is that three files from
a production car mod each parse to _exact EOF_ — a binary walk that consumes a 44 MB file to its
last byte has no field misread anywhere in it, because one wrong width desynchronises everything
after it.

**What is not distributed.** No `.kn5` or `.fbx` file is committed, bundled or published. The test
fixtures are authored byte by byte by the test itself rather than checked in, and
`npm run kn5:check` takes a path to a file the person running it already has.

Reading a file format is not copyright infringement: a format is a method rather than an expression,
and implementing one for interoperability is expressly permitted — Directive 2009/24/EC Articles 5(3)
and 6 in the EU, whose Article 8 voids contract terms to the contrary. What would be a problem is
shipping Autodesk's SDK or redistributing somebody's car, and neither happens here.

_Assetto Corsa_ and _Kunos Simulazioni_ are trademarks of Kunos Simulazioni S.r.l.; _FBX_ and
_Autodesk_ are trademarks of Autodesk, Inc. This engine is not affiliated with, endorsed by, or
connected to either. The formats are named descriptively, because naming what a reader reads is the
only way to say what it does.

## The city at dusk

`demo/city/` owes nothing to anybody, and says so because a picture of a real city invites the
question. Every block, building, window, sign and street light is generated from one seed by code
written for this repository; no model, texture, photograph, map data or code came from anywhere.
What it follows is public history rather than anybody's expression: the block and street widths of
the Commissioners' Plan of 1811, the setback rule of the 1916 Zoning Resolution, and the look of the
city's buildings at blue hour. No street, building or place in it is a real one.

## The Sponza courtyard in the README's pictures

The five `docs/images/sponza-*.jpg` images are renders of **Intel Sponza (2022)**, a scene
commissioned by **Frank Meinl** and sponsored by **Anton Kaplanyan**, from the
[Intel Sample Library](https://www.intel.com/content/www/us/en/developer/topic-technology/graphics-processing-research/samples.html),
with its add-on packs (curtains, ivy, trees and candles) by the Sponza Addon Package Crew:
**Katica Putica, Cristiano Siqueira, Timothy Heath, Justin Prazen, Sebastian Herholz, Bruce
Cherniak and Anton Kaplanyan**. Reference photographs by **Katica Putica** and **Princino.photo**,
Dubrovnik, Croatia. It is licensed under the
[Creative Commons Attribution 4.0 International licence](https://creativecommons.org/licenses/by/4.0/),
and is provided as is, without warranties, as that licence states.

**What was changed.** The images are this engine's renders of the scene, not copies of it. The packs
were baked to `.drft` with quantised meshes, instanced copies, textures capped at 1,024 pixels and
simplified geometry; a fifth of the candles were kept and those in the camera's path moved; the
stone was declared dielectric where its maps said otherwise; and everything is lit by this engine's
sun, sky, fires and grade. **What is in this tree.** Those five images and nothing else of the
scene: its model, textures and baked packs are neither committed nor published, and
`demo/sponza.ts` loads packs a developer bakes from their own download. Intel does not endorse this
engine, and nothing here says it does.

Its authors ask that a publication using the scene cite it:

```bibtex
@misc{sponza22,
  Author = {Frank Meinl and Anton Kaplanyan},
  Year = {2022},
  Note = {https://www.intel.com/content/www/us/en/developer/topic-technology/graphics-processing-research/samples.html},
  Title = {Intel Sample Library}
}
```

The other three images in `docs/images/` are of this repository's own procedural scenes and owe
nothing to anybody.

## The models DriftCapture runs

A capture turns video into a scene with six published models, each chosen because its code **and**
its weights are licensed so that a game can ship them: the Apache 2.0 licence throughout.
`tools/capture-weights/manifest.json` pins each to a commit and a SHA-256, and records the answer to
whether its card attaches its training datasets' terms to the weights — none does.

| Model                       | Upstream                                                         | Weights, code    | Copyright                                                                                                       |
| --------------------------- | ---------------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------- |
| **Depth Anything 3 Small**  | https://huggingface.co/depth-anything/DA3-SMALL                  | Apache 2.0, both | ByteDance Ltd. and its affiliates                                                                               |
| **Depth Anything 3 Base**   | https://huggingface.co/depth-anything/DA3-BASE                   | Apache 2.0, both | ByteDance Ltd. and its affiliates                                                                               |
| **Depth Anything V2 Small** | https://huggingface.co/depth-anything/Depth-Anything-V2-Small-hf | Apache 2.0, both | The University of Hong Kong and TikTok; the Transformers layout by The HuggingFace Team                         |
| **MobileSAM**               | https://github.com/ChaoningZhang/MobileSAM                       | Apache 2.0, both | TinyViT, its image encoder, Microsoft (MIT upstream); its prompt encoder and mask decoder, Meta Platforms, Inc. |
| **SAM 2.1 tiny**            | https://huggingface.co/facebook/sam2.1-hiera-tiny                | Apache 2.0, both | Meta Platforms, Inc. and affiliates                                                                             |
| **OWLv2 base patch16**      | https://huggingface.co/google/owlv2-base-patch16-ensemble        | Apache 2.0, both | Google AI and The HuggingFace Team                                                                              |

**What was taken.** Each model's architecture, which DriftCapture's definitions follow layer for
layer so that the published weights load into them by name; the code each is written from is pinned
in the manifest beside the weights. **What is not distributed.** Any weight. The manifest records
where each file is and what it hashes to; `tools/capture-weights/fetch.mjs` puts it under `models/`,
which `.gitignore` covers, and a game that ships a converted model ships it with that model's
licence and this attribution.

**What was refused, and why.** The larger Depth Anything models, VGGT, DUSt3R and MASt3R, SAM 3 and
the Marigold intrinsics models are non-commercial, gated, or carry use-based terms that would travel
into a game that shipped one. A model is admitted here on its licence before it is judged on its
output, because a better reconstruction under terms a consumer cannot accept is not an improvement.

## What is deliberately not listed here

**Dependencies are not credited here, because nothing is vendored.** `gl-matrix`, `mp4-muxer`,
`driftscript` and the packaging toolchain arrive through npm and carry their own licences with them
in `node_modules`. Copying their notices into this file would create a second copy to keep true.

**Published algorithms are not credited here either.** GGX, Smith's masking term, Schlick's
approximation, Hammersley sequences, Karis's mobile approximations and the ACES transform matrices
are methods and standard constants, not expression, and no implementation of any of them was copied
into this tree. Each is named at the point it is used, which is where a reader needs it.

## The studio's letters and what it is built with

- **Archivo** by **Omnibus-Type** and **JetBrains Mono** by **JetBrains**, both under the **SIL Open Font License 1.1**.
  Their files are in `editor/public/fonts/` with the licence of each beside them, and are the studio's own letters: a
  game uses the fonts of whoever plays it unless its maker puts one in.
- The studio's code editor is **CodeMirror** by **Marijn Haverbeke** and others (**MIT**), its icons are **Lucide**
  (**ISC**), and its agent speaks to Claude through **Anthropic's SDK** (**Apache-2.0**). None of them is in this
  tree. A build of the studio, and every game it delivers, carries the licences of what is in it as `LICENSES.txt`,
  written by `editor/scripts/licences.mjs` from what the bundler took.

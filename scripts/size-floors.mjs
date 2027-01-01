/**
 * The measured floors, as data two readers share.
 *
 * `size-gate.test.mjs` asserts a bundle still matches one of these. `packages.test.mjs` asserts each
 * package README quotes the right one — because every README in this repository quoted a number
 * that had drifted, each under a sentence claiming it was "a fact about the build rather than a
 * claim in a document". Core said 369.8 KB against a real 524.3; drft said 2.7 against 4.4.
 *
 * They live here rather than in the gate so there is one definition. A README quoting a second copy
 * is what produced the drift, and moving the copy into a test would only move it.
 */
/**
 * Gzipped bytes for each entry point, measured on the commit that introduced this file.
 *
 * A change that moves one of these is not necessarily wrong. It must be deliberate: update
 * the floor in the same commit and say in the message what grew and why.
 */
/*
 * **Every core entry moved on 2026-09-03, and only some of it is refraction's.**
 *
 * The floors were 15.4 KB behind reality when refraction measured them. About 6.1 KB of that is
 * the per-vertex channel from 3.42.0, which shipped without touching this file: it stayed inside
 * the 3% tolerance, so the gate passed and nothing said the instrument had drifted. Refraction is
 * the other 9.3 KB.
 *
 * That is the failure mode this file's own header warns about one level up — a floor that passes
 * at the true number and at every stale one below it — and it is why the number a document quotes
 * has to be measured against `main` rather than read off a floor. Refraction's own figure is a
 * before-and-after of `core-only` across the branch, not a subtraction from these.
 */
/**
 * **Every floor re-measured 2026-09-03, and every one of them was stale.**
 *
 * The drift ranged from 3 bytes to 3,194 and not one entry tripped the 3% gate, which is the
 * failure mode this file's header already describes: *a tolerance gate passes at the true number
 * and at every stale one below it.* What it costs is not the gate, it is the eight package READMEs
 * and eight root-table rows that quote these numbers under a sentence claiming to be a fact about
 * the build. Seven of them were reading low. `@driftengine/terrain` said **0.8 KB** and measures
 * **1.4** — and `ROADMAP.md` has said 1.4 since the day terrain shipped, so the roadmap was right
 * and this file was wrong for a week.
 *
 * **The drift was attributed by A/B rather than apportioned**, because Track J's own additions were
 * the obvious suspect and were almost entirely innocent:
 *
 * - `core-only` measures 645,522 against a floor of 645,523. The loop's tick argument, the savable
 *   generator and `exact.ts` cost a consumer of core **nothing**.
 * - `core-and-audio` is **byte-identical raw** with and without `exact.ts` exported from core's
 *   barrel, so the ~530 bytes every `core-and-*` fixture drifted predate this branch.
 * - `core-and-script` grew 3,194, of which **435 is `exactAcos`** reaching the terrain binding,
 *   measured by removing that one import and re-bundling. The other 2,759 predate the branch, and
 *   the likeliest source is `bindings/editor.ts` arriving in 3.45.0 with forty-three capabilities
 *   and no re-measurement.
 * - `chemistry-only` +11, `physics-only` +7 and `editor-only` +7 are this branch's: `x ** 3` became
 *   `x * x * x` and `2 ** 26` became a literal, which is more characters for the same arithmetic.
 */
/**
 * **Every core entry re-measured 2026-09-09, and every one of them had drifted between 2.7% and
 * 3.0% without tripping the gate.**
 *
 * Which is the failure this file's header describes, arriving for the third time: a 3% tolerance
 * passes at the true number and at every stale one below it, so a floor left alone drifts until one
 * commit of a few hundred bytes tips it over and gets blamed for the whole distance. The commit
 * that hit it here added 172 gzipped bytes to `core-and-script` — a deadline around the WebGPU
 * device request — against 21,007 bytes of accumulated drift it had nothing to do with.
 *
 * **Where the 18.6 KB of `core-only` went**, from the bundle's own metafile against the files added
 * since the last sweep: 46,805 raw bytes in the output come from modules that did not exist on
 * 2026-09-03. The global medium is 36,402 of that — `shaders/globalMedium.ts` and its generated
 * WGSL are 30,619 between them, which is one shader carried twice because the committed WGSL is
 * generated from the GLSL and both ship — and the probe grid is 6,987. The rest is the vertex
 * channel and the environment probe array.
 *
 * `physics-only` moved 226 bytes, which is the worker-count clamp from 3.57.1.
 *
 * **The same sweep's own commit then moved every core entry by 149 to 231 bytes**, which is the
 * deadline around the WebGPU branch and the two stage markers that say where a stalled boot stopped.
 * Recorded exactly rather than left inside the tolerance, because a floor that is only approximately
 * right is the instrument this file exists to keep honest.
 */
/**
 * **Every floor re-measured 2026-09-18, and every one of them was stale again.**
 *
 * The occasion was the renderer gaining a distance field of its own, which tripped the 3% gate on
 * every core entry. The gate was right to fire and mostly not about this change:
 *
 * | | `core-only` |
 * | --- | --- |
 * | Floor as recorded | 690,637 |
 * | `main` at `9851372a`, measured | **709,771** — 19,134 bytes of accumulated drift, 2.77% |
 * | This branch | **715,117** — 5,346 bytes of it this change, 0.75% |
 *
 * **2.77% had accumulated without one commit tripping the gate**, which is the failure mode this
 * file's header describes and the third time it has been recorded here: *a tolerance gate passes
 * at the true number and at every stale one below it.* Every core entry had drifted by 19.1 to
 * 19.3 KB, and the small packages by 79 to 123 bytes.
 *
 * **What this change costs is 5.3 KB on every core entry and nothing anywhere else**, and the
 * uniformity is the evidence for what it is: `createRenderer` now reaches `FieldComposer`, so
 * `COMPOSE_FIELD_WGSL` and `SAMPLE_FIELD_WGSL` are in every bundle that builds a renderer rather
 * than only in one that imported `GiFieldPass`. `physics-only`, `editor-only`, `chemistry-*` and
 * the rest moved by nothing at all, which is what says the cost is the renderer's and not a
 * change in how anything is bundled.
 *
 * **It is paid whether or not `quality.indirectLight` is on**, and that is a real cost rather than
 * a rounding: a shader's source is a string constant, and a bundler keeps it because the module is
 * reachable. Making it conditional means a dynamic import, which is a frame of latency and a
 * code-splitting requirement placed on every consumer's bundler — a worse trade than 5.3 KB for a
 * renderer that can light a scene with no baked lighting.
 */
/**
 * **The core entries re-measured 2026-09-26, the 4.4.0 renderer work, and split by where it landed.**
 *
 * | `core-only` | |
 * | --- | --- |
 * | Floor as recorded | 738,499 |
 * | 4.3.0, measured | 741,604: 3,105 bytes of drift from before |
 * | 4.4.0's first half | 748,810: 7,206 bytes, the courtyard's loader, stream pacing and film look |
 * | This | **762,355**: 13,545 bytes |
 *
 * **The 13.5 KB is four features a scene turns on and the shader text they add to every variant**:
 * horizon-based occlusion in place of the neighbour sum, eye adaptation's meter and its two passes
 * on each backend, two-sided surfaces through the mesh and depth pipelines, and the cutout's mip
 * credit. The shader part is paid twenty-one times, once per generated flat variant, because a
 * variant is larger than deflate's window and nothing dedupes across them.
 *
 * **AgX was built in the same work and taken out**: 11,912 bytes on every core entry for a curve no
 * scene chose once a bought courtyard was measured against its maker's renders, where ACES matched
 * them. The small packages moved by nothing, which says the cost is the renderer's.
 */
/**
 * **Every entry re-measured 2026-09-28, for DriftLight and DriftRay's lamps, written to the byte.**
 *
 * | `core-only` | |
 * | --- | --- |
 * | Floor as recorded | 762,355 |
 * | 4.4.0 before DriftLight, measured | 781,249: 18,894 bytes of drift since the last sweep |
 * | DriftLight | 807,023: 25,774 bytes |
 * | This, with DriftRay lighting a hit with the frame's lamps | **808,253**: 1,230 bytes more |
 *
 * **DriftLight is 25.4 to 25.8 KB on every core entry and nothing on any other**, which says the
 * cost is the renderer's. About 19.5 KB of it is the volume lookup in the generated flat WGSL, paid
 * once per variant for the reason the entry above gives; the rest is the field's CPU half (the
 * sparse layout, the occluded bake and its soft-visibility march) and the two backends' binding of
 * it. It is paid whether or not a scene makes a field, for the reason 2026-09-18 gives about the
 * composer: a method on the renderer keeps its module reachable. What would change that is the
 * field moving to a package of its own that registers with the renderer, which the lit shader's
 * lookup would still be paid for.
 *
 * The 18,894 bytes before it were the rest of 4.4.0's renderer work after the 2026-09-26 sweep and
 * are not apportioned here. The small packages moved by at most 254 bytes, none of it this change.
 */
/**
 * **The core entries re-measured 2026-09-28 for 4.4.1, written to the byte.** Two fixes, and the cost
 * is the occlusion blur's: it now reads one more depth either side of each pixel and predicts every
 * tap from the pixel's own plane, and the estimate is stored at half scale and decoded on the second
 * axis. That is new shader code in both languages, GLSL for WebGL2 and the generated WGSL beside it,
 * which is 331 to 792 bytes on every core entry and nothing on any other. The point-shadow fix is a
 * loop that keeps its places instead of closing them, and costs nothing measurable.
 *
 * **The blur's reasoning moved out of the shader to cost nothing.** Written inside the GLSL first, it
 * put about 400 more bytes on every entry, because a comment in a template literal is part of the
 * string a consumer ships; it lives on `blurWeight` in `ambientOcclusion.ts` now, where it is stripped.
 */
/**
 * **Every entry re-measured 2026-10-07 for 4.10.0, written to the byte.**
 *
 * | `core-only` | |
 * | --- | --- |
 * | Floor as recorded | 879,365 |
 * | 4.10.0, measured | **894,247**: 14,882 bytes |
 *
 * Apportioned by bundling `core-only` at each of the release's commits, with a command-line gzip that
 * reads 800 to 2,000 bytes above this file's, so the steps compare and the totals do not: the fixes
 * to skin palettes, skinned groups, mesh rewrites and the refraction bend, 2,078; the lit block split
 * into a pass's and a material's with the store that keeps materials across frames, −317; the vertex
 * stage's view block, 557; static draws recorded once into render bundles, 3,152; crowds played from
 * bone textures, **8,902** — two backends' textures and binding, the packing and its CPU twin, and an
 * instanced animated vertex stage with its two depth twins in both shading languages; and BC's
 * neighbours for phones, ETC2, EAC and ASTC, 1,362; and a material's own reflectivity and environment
 * gain, 310, measured on this file's own gzip. **The crowds are the step worth a sentence**:
 * every consumer pays them whether or not it draws one, because a method on the renderer keeps its
 * module reachable, which is the reason 2026-09-28 gives for DriftLight. What would change that is
 * the bone animation registering with the renderer from a package of its own.
 *
 * `core-and-assets` moved 639 bytes more than core: the loader's ETC2 client and its swap. The
 * encoder and the KTX2 reader reach a bundle only where a consumer imports them, and the encoder
 * otherwise lives in the BC worker's chunk. The small packages moved by at most 0.24%, none of it
 * this release's.
 */
/**
 * **Every entry re-measured 2026-10-10 for 4.11.0, written to the byte.**
 *
 * | `core-only` | |
 * | --- | --- |
 * | Floor as recorded | 894,247 |
 * | 4.11.0, measured | **919,791**: 25,544 bytes |
 *
 * Apportioned by bundling `core-only` at each of the release's commits from a worktree, with this
 * file's own gzip and every engine package aliased to that commit's source, which reads the recorded
 * floors exactly at the commit before: the rim that blends the base colour, 1,987; an opaque
 * instance's dithered opacity, 1,816; pipelines compiled without holding a frame, in both backends,
 * 1,239; maps placed by the world, planar and triplanar, with the derived tangent frame's fix,
 * **10,990**; the sun's moving layer through a matrix of its own, 5,134; light through a thin
 * surface, 2,998; a material blended from five layers by a mask, **8,327**; the map reads of those
 * two moved out of every permutation's `main` into helpers the generated WGSL stores once, −8,387;
 * and a mesh's vertices and indices in smaller types, 1,440. **The world-placed maps and the layers
 * are the steps worth a sentence**: both are lit-stage code behind lit switches, so a device compiles
 * neither in until a material asks, and both are mostly generated WGSL, where what was in `main` was
 * paid sixteen times — which is why moving their reads into helpers took back as much as the layers
 * had added.
 *
 * `core-and-cloth` moved 2,253 bytes more than core: the garment set, which steps every garment in
 * one pass, and its kernels' bookkeeping, paid only by a game that imports cloth. The small packages
 * moved by at most two bytes, none of it this release's.
 */
/**
 * **Every core entry re-measured 2026-10-10 for 4.11.1, written to the byte.**
 *
 * | `core-only` | |
 * | --- | --- |
 * | Floor as recorded | 919,791 |
 * | 4.11.1, measured | **926,289**: 6,498 bytes |
 *
 * Apportioned as 4.11.0's was, by bundling `core-only` at each of the release's commits from a
 * worktree, which reads the recorded floor exactly at the commit before: a thin surface's light in a
 * colour of its own, with a pane putting it back, 1,229; ambient occlusion that fades with distance,
 * 412; a lightmapped instance's opacity in its region, 322; layers beside a lightmap, laid by the
 * vertex colour, summed, placed by the world with an added mask, laid by facing up and over a normal
 * at the mesh's own coordinates, **3,793**; preparing a draw's pipelines before its first frame, 545;
 * and the badge held for a load, 197. **The layers are the step worth a sentence**: lit-stage code
 * behind the switch 4.11.0 added, so a device compiles none of it in until a material blends layers.
 *
 * `core-and-script` moved 183 bytes more than core: `drift/render`'s `occlusionFade`. The other
 * entries carried by core moved with it, within 220 bytes of its 6,498, and the small packages did
 * not move.
 *
 * **Every figure measured again for 4.22.0, with all of it merged.** `core-only` is 782,900 where 4.21.0 recorded 720,920. Of
 * the 61,980 between them, 23,640 are the water that meets what stands in it, 17,600 a relief, pictures and mirrors, and about
 * 20,100 had gathered since 4.15 inside the 3% this gate lets by, a few hundred bytes at a time. Both backends are in the count,
 * and a page fetches one. The gate sees one step and not the sum of several, so a release measures them all and writes them down.
 *
 * **Every core entry moved on 2026-12-29, for 4.30.1, by some 32 KB of both backends together.** Half is generated WGSL: being
 * under water in every pass that meets a medium, the water's surface from below, rain on it, and what other liquids are. The
 * rest is the same said in GLSL, occlusion at half size, pose bounds and hair that is moved on the card. A page fetches one
 * backend's half of it.
 */
/**
 * **Every figure measured again on 2026-12-29, for what comes after 4.30.2.** `core-only` grew by 4,441: the order pipelines are compiled in, the short shaders for all, and what a loading screen is told of
 * them. `core-and-animation` by 1,307 beside that, for feet that wait for their stride and limbs resolved by themselves, and `core-and-game-player` by 11 KB, for stairs, blows and landings of a game's own people.
 * **20 KB of `core-and-cloth` and most of `core-and-game-player` were there in 4.30.2 already**, within the tolerance and written nowhere, found by bundling that release beside this one.
 *
 * **And on the same day once more, for 4.32.0.** `core-only` grew by 3.9 KB: particles that cover and glow in one draw, a glow for each material, short shaders that stand in for one another, a camera that keeps a place in the picture, bad pixels and the scene's
 * distance. A whole person by 10 KB beside that: going down for something, an arm with nothing to do, a card in a hand, joints that do not leap, stairs. `core-and-script` by 8 KB, for people and a kept camera from a script; what makes them is a door of its own, or a game's page had
 * carried 42 KB more of them.
 *
 * **And for 4.33.0, on 2026-12-30.** `core-only` grew by 7.3 KB: the short shaders of what is prepared and the list of what was compiled late, a cover for each particle, the names of a caller's surface kept apart,
 * lamps' shadows finished at a cut, a highlight that goes out at the edge and a sun's shadow read all over a pixel in every copy of the lit shader, and a face shape added to a mesh. `core-and-animation` has 2.5 KB on top of that, for people whose feet keep their speed.
 */
/*
 * **Every entry taken again 2026-12-30, for 4.34.0**, and held against 4.33.0 module by module, so that each rise has a name.
 *
 * - `core-only` is 19,111 bytes over 4.33.0, and with it every entry that has core in it. Four fifths of that is the text of shaders: smoke that is lit from six sides (a fragment stage of its own, on both backends), wind by place in what sways and in its
 *   shadow, occlusion, lamps that stay out of closed places. The rest is `heldMemory.ts`, which counts what a card holds, and is in every game because the renderer asks it.
 * - `core-and-assets` is 7,926 more than that: pictures packed for the card in the background and kept within a budget, and files that are sealed.
 * - `drft-only` is 3,579 more: runs that are packed in lanes, pages of baked light, their places in the air, a file's own data. A reader of a file with none of it pays for it as well, and that is what one reader for every file costs.
 * - `capture-only` and `physics-only` moved with the container they write and with a tree for rays through many bodies.
 * - `core-and-terrain` is core's own figure and the 1,397 bytes that terrain was measured at: it moved by 68 beside the rest without a line of it changed, and a README that says so would be a release of nothing.
 * - `light-only` is new: a level's light traced and made into pages. No game has it; an editor in a page does.
 */
/*
 * **And what moved for 4.35.0, on 2026-12-31**, held against 4.34.0 module by module.
 *
 * - `core-only` is 14,953 bytes over 4.34.0, and with it every entry that has core in it. Six thousand of them are `pictureCheck.ts`, which finds a picture that came out empty and says what took it; as many are the sun's shadow read four texels at a time, in both copies
 *   of the lit shader; the rest is a renderer that is kept over a lost device, and uploads that say when one failed.
 * - A person is 5,900 more than that: somebody who turns as fast as a person does, an arm from one pose into another, and what each forgets.
 * - `drft-only` is 813 more: a file packed once more by what repeats in it, and lanes unpacked several at a time.
 * - `light-only` is 1,510 more: light traced to the same number however many threads there are, and brighter paths told from stray ones.
 * - Packages that are not released with it stay at core's own figure and what each was measured at, as terrain did before.
 */
export const FLOORS = {
  /*
   * Raised 2026-08-22 by MATL's four texture indices: three more `setInt32`, three more guarded
   * reads, and a loop checking all four against the texture count where it used to check one.
   * 2,685 to 2,800, which is 4.3% of a reader small enough that a hundred bytes shows.
   *
   * **Raised again 2026-08-25 by `SPLT`, to 3,293 — the largest single step this entry point has
   * taken, at 17.6%.** Three things, and the split is worth recording because the shape is not
   * what it looks like:
   *
   * - **`coarseFirst.ts` is most of it.** A Morton quantisation, a bit-spreading function, a
   *   comparison sort and a bit-reversal walk are about a hundred lines of arithmetic that gzip
   *   cannot dedupe against anything, because nothing else in this package looks like it.
   * - The writer's blocking and the reader's join are the ordinary half: a header, a loop, and a
   *   second loop that concatenates.
   * - The chunk constant and its `KNOWN_CHUNKS` entry are free, which is the point of the design
   *   in `CHUNK_SPLT`: the record is opaque, so nothing here learns a texel layout.
   *
   * **What it buys, measured on `demo/dev/splatstream.html`:** the first of sixteen blocks is 662
   * splats out of 24 KB of a 332 KB file, and it draws the whole room rather than a corner of it.
   * Half a kilobyte of reader against a capture that opens in a fourteenth of its bytes.
   *
   * **What would make it wrong** is a consumer that reads `.drft` and never draws a splat paying
   * for this. It does — the package is one entry point — and the fix if anybody minds is a
   * separate export path for the ordering, which is not worth doing before somebody does.
   */
  /*
   * **Raised 2026-08-25 to 3,399 by skinning's two `MeshData` attributes**, +106 and 3.2% — over
   * the tolerance on its own, which is what a reader small enough that a hundred bytes shows looks
   * like. Almost none of it is the two optional fields, which are types and cost nothing at
   * runtime: it is three new `check` calls and the both-or-neither guard in `validateMeshData`,
   * one of which — `tangents` — closes a hole that had been open since 2026-08-22 rather than
   * serving this row at all.
   */
  /*
   * **Raised 2026-08-25 to 4,229 by 1.6's three chunks**, +830 and 24.4% — the largest single step
   * this entry point has taken, past the 17.6% `SPLT` cost that held the record for a day.
   *
   * The split is three codecs rather than one large one, and none of them is arithmetic: `NODE`,
   * `SKIN` and `ANIM` are each a header, a strided walk and a length-prefixed name block, so what
   * gzip sees is three near-identical shapes it can only partly dedupe against each other.
   * `ANIM` is the largest of them because a track's keys are two arrays of a computed length,
   * which is a second walk inside the first.
   *
   * **A quarter is a lot for a reader this small, and it is what the row buys**: a rig survives a
   * bake, which is the difference between skinning being demonstrable and being usable. What would
   * make it wrong is a consumer importing `@driftengine/drft` alone to read geometry and paying
   * for animation it never asks about — the answer then is a second entry point, not a smaller
   * codec.
   */
  /*
   * **Raised again 2026-08-25 to 4,364 by morph targets**, +135 and 3.2%. Almost all of it is the
   * validation: `morphTargets` and `morphTargetCount` are types and cost nothing, where the check
   * around them is the one attribute whose length is not a fixed multiple of the vertex count and
   * so cannot go through `check`.
   */
  /*
   * **Raised again 2026-08-25 to 4,535 by `MORP`**, 1.7's morph chunk. A fourth codec on the
   * shape the three before it set — a header, a strided walk, a float array — plus the pairing
   * pass in the reader that attaches deltas to the mesh their payload names.
   *
   * This entry point has grown from 3,293 to 4,535 in one session, +38%, and every step
   * of it is a chunk that lets a rig survive a bake. The paragraph in ARCHITECTURE.md §2a says the
   * same; if a consumer ever imports this package to read geometry alone and objects to paying for
   * animation, the answer is a second entry point rather than a smaller codec.
   */
  /*
   * **Raised 2026-08-26 to 4,731 by `SUBS`**, 1.8's chunk, +196 and 4.3%. A count, a strided walk
   * over length-prefixed names, and a `TextEncoder`/`TextDecoder` pair — the fifth codec on the
   * shape the four before it set, and the only one whose payload is text rather than numbers, which
   * is where most of the difference is.
   *
   * **What it buys is that an artist labels the oak in Blender and the log burns like oak**, with no
   * code between the two. `§16` of the chemistry design is the argument. What would make it wrong is
   * a consumer reading `.drft` for geometry alone and paying for a chemistry label they never read —
   * and the answer then is the same one this entry point's other notes give: a second entry point,
   * not a smaller codec.
   *
   * **Corrected 2026-09-02 from 4,731, and not by the change that commit made**: nothing under
   * `packages/drft` was touched. See the note on `physics-only`, which was stale in the same way
   * and for as long.
   *
   * **Raised 2026-09-03 to 5,146 by `COLL`**, 1.12's chunk, +299 and 6.2%. A count pair, a start
   * table read and checked whole before a single point is handed out, and one `Float32Array` view
   * the hulls are `subarray`s of. The validation is most of it and is the reason the number is not
   * smaller: a start table that runs backwards would otherwise produce a hull of a length nobody
   * wrote, which is arbitrary geometry rather than an error, so every entry is checked against its
   * neighbour and against the declared total before any of it is used.
   *
   * **What it buys is that an imported model arrives with its collision.** `readModel.ts` declined
   * to put a vehicle's hull inside the model's own file because the format had no answer to whether
   * a hull is triangle soup or a set of convex hulls; `drft bake --collider hull` has one now, and
   * the decomposition that fills it runs at bake time and ships nothing.
   *
   * **`physics-only` did not move, and that took a correction to be true.** `MAX_BODY_PARTS` was
   * declared in `decompose.ts`, and importing that one integer from the runtime put the whole
   * voxeliser, flood fill and merge into every bundle touching physics — 44,617 bytes against a
   * floor of 43,932. The constant moved to `compoundContact.ts`, where a fact about how many shapes
   * a body may hold belongs anyway, and the figure came back inside its band. **A named import of a
   * `const` is enough to defeat tree shaking across a module boundary**, which is the kind of thing
   * only an A/B finds.
   */
  /*
   * **Raised 2026-09-16 to 5,528 by `SDFV`**, and the step is worth splitting because only two
   * thirds of it is the chunk.
   *
   * - **84 bytes of it predate this branch.** Clean `main` measures 5,230 against a floor of
   *   5,146, which is 1.6% and never tripped the 3% gate — the failure this file's header
   *   describes, arriving for the fourth time: *a tolerance gate passes at the true number and at
   *   every stale one below it.* Nobody is to blame for the 84 and it is recorded rather than
   *   folded into the chunk's figure.
   * - **268 bytes is the `SDFV` reader**, measured by deleting the one line in `drftRead.ts` that
   *   dispatches to it and re-bundling: 5,251 against 5,519.
   * - **Of that 268, 87 is the four error messages.** Unique English prose is what gzip can do
   *   least with, and this reader refuses four distinct shapes — a count larger than its table, a
   *   field larger than its chunk, a dimension of zero, and a sample count past the cap. Shortening
   *   them buys back a sixth of the chunk's cost and spends the thing every other refusal in this
   *   package pays for: a message that names the arithmetic. Not taken.
   * - **The remaining 21** is the FourCC, its `KNOWN_CHUNKS` entry and the `fields` field on the
   *   asset, which is what `CHUNK_SPLT`'s design note predicted a new chunk should cost when the
   *   record is opaque.
   *
   * **What would make it wrong** is a consumer that reads `.drft` and never traces indirect light
   * paying for this. It does, because the package is one entry point — the same answer `SPLT` gave,
   * and the same fix if anybody minds: a separate export path, not worth doing before somebody asks.
   */
  /*
   * **`NNET`, 2026-09-17: +528 bytes**, from 5,528 to 6,056 — the reader wired into `readDrft`, its
   * seven refusals and the role check. Same answer as `SDFV` above about who pays for it.
   */
  /*
   * **`NGRF`, 2026-09-19: +854 bytes**, from 6,056 to 6,910 — the graph chunk's writer and reader,
   * wired into `writeDrft` and `readDrft`. Larger than `NNET`'s because a graph's structure is
   * checked field by field on the way in — every input, node, attribute and tensor entry is JSON a
   * file could have made anything of — and each refusal names what it refused. Same answer again
   * about who pays: one entry point, and a separate export path is the fix when somebody minds.
   */
  /*
   * **`DTEX`, 2026-09-20: +745 bytes**, from 6,910 to 7,655 — the chunk wired into `writeDrft` and
   * `readDrft`, and with it the payload's own writer and reader, which had existed unreferenced
   * since the chunk was defined. The reader is most of it: a tile table, a result register and a
   * latent grid are three things a file could have made anything of, and each is refused by name.
   * Same answer as `SDFV`, `NNET` and `NGRF` about who pays — one entry point, and a separate
   * export path is the fix when somebody minds.
   */
  /*
   * **`NAVM` and `ENTS`, 2026-09-20: +684 bytes**, from 7,655 to 8,339 — both chunks wired into
   * `writeDrft` and `readDrft`. `NAVM` is the larger half and the reason is its index tables: a
   * polygon naming a vertex that is not there is the one defect in this pair that costs the
   * consumer rather than the file, so both tables are walked on the way out *and* on the way in.
   * `ENTS` is mostly a refusal per thing a file could have made anything of. Same answer as every
   * chunk before it about who pays: one entry point, and a separate export path is the fix when
   * somebody minds.
   */
  /*
   * **`MSHQ`, `INST` and `LITE`, 2026-09-25: +1,559 bytes**, from 8,339 to 9,898. The quantised
   * decoder is most of it: five encodings, the octahedral decode in float64, and a refusal per
   * header field a file could have made anything of. What it buys is on the other side of the
   * ledger: a bought courtyard's geometry at a third of its bytes, 1.67 GB to 355 MB for the five
   * packs. `readDrft` has to decode a quantised mesh to read one, so this is the price of reading
   * any file a current baker writes, not an opt-in.
   */
  /*
   * **Raised 2026-09-30 by +1,294, the region chunk.** `REGN`'s reader, its writer's ordering plan
   * and the ledger both share, all reached by `readDrft` and `writeDrft` whether a file carries
   * regions or not: a region names meshes that follow it, so the ledger has to exist before the
   * first one is known, and a reader that refuses a malformed city has to hold every rule a
   * well-formed one obeys. The refusals are sentences, which is most of the bytes.
   */
  /* Raised again 2026-09-30 by +452: `LVOL`, a world's summed lights as runs. */
  /*
   * **`KITS` and `MSHC`, 2026-09-30: +2,457**, from 11,720 to 14,177, and split by measurement:
   * **1,192 is `expandAssembly`** (removed with its import: 12,985), which `readDrft` must call
   * because its `meshes` are vertices by contract; **1,265 is the two readers and their refusals** —
   * a copy of a mesh the kit does not name, a piece after its copy, a textured copy of a piece with
   * no tangents, a matrix flattened to nothing. What it buys is a 2 km city at about 40 MB instead of
   * about 900. Same answer as every chunk before it about who pays: one entry point, and a separate
   * export path is the fix when somebody minds.
   */
  /* Raised 2026-10-01 by +120: a mesh's channel and an assembly's sway survive a bake. */
  /* Raised 2026-10-06 by +362, 4.8.6: `MeshData.lightmapUvs` checked, and refused beside grain or relief. */
  /*
   * Raised 2026-12-20 by 3,079: container 1.27's packed chunks are unpacked by the reader, so the meshopt
   * decoder is here now, which was `@driftengine/assets`' until then. It is spent once and a packed character
   * is fifteen megabytes less.
   */
  /*
   * Raised 2026-12-22 by 1,395: `LIMT`, how far joints go and which follow others, and `SOLD` and `RSTS`, a body that is solid and what
   * rests on it. Readers and their refusals, which `readDrft` has to have.
   */
  /*
   * Raised 2026-12-23 by 632: `MNRM` and `MARC`, how far a mesh's morph targets turn it and which of them go round something, and what puts
   * both to the mesh they are of.
   */
  'drft-only': 24_645,
  /*
   * Raised 2026-08-22 by the normal map, and again the same day by the ORM map. Both splits are
   * measured rather than assumed.
   *
   * The normal map cost **+13,509** bytes gzipped on `core-only`, of which the tangent-frame chunk
   * was **578**: it is concatenated identically into all sixteen permutations and gzip dedupes it
   * almost entirely. The rest was its block in `main.ts`, translated by naga into every one of
   * those sixteen — a `texture`, a mat3 and a `mix` come out as a few hundred lines of SSA apiece.
   *
   * **The ORM map cost +6,761, which is half of that, where the note above predicted the same
   * shape again.** The prediction was wrong in the useful direction and the reason is worth
   * keeping: the cost is the *arithmetic* naga translates sixteen times, not the number of things
   * declared. ORM declares three uniforms to the normal map's two and reads one more channel, but
   * its block is a texture fetch and three scalar ops, where the normal map's is a texture fetch,
   * a derived cotangent frame, a mat3 multiply and a mix of two normalised vectors. Declarations
   * are nearly free; a matrix is not.
   *
   * The raw generated WGSL went 766 KB to 856 KB, which is +12% against the bundle's +1.8%. The
   * gap is gzip deduplicating sixteen near-identical copies, and it is why the raw figure is not
   * the one to gate on.
   *
   * **The metal/dielectric split then cost a further +3,622**, on the same reasoning: four mixes,
   * a max and a multiply, sixteen times over. Raised here although it is under the tolerance,
   * because three sub-threshold steps in one day add to one that is not, and a floor that moves
   * with each of them is the only way the eventual failure names a culprit.
   *
   * **Occlusion then cost +669**, which is one multiply sixteen times and is the smallest of the
   * three by an order of magnitude. It is the clearest statement of the rule the ORM figure above
   * arrived at: what this file measures is arithmetic translated sixteen times.
   *
   * All of it is the price of gating on a uniform rather than a fifth permutation flag, and all of
   * it is that choice's cheaper side: a flag takes the exhaustive sweep to thirty-two shaders.
   */
  /*
   * **A further +2,423** for the probe-derived ambient and the widened reflection gate: one cube
   * fetch and a mix inside the eight probe variants, and one more term in a condition. **And
   * +3,299** for the Fresnel on the direct highlight: two pow(1 - x, 5) and two mixes, sixteen
   * times over.
   */
  /*
   * **Raised 2026-08-24 by clustered lighting: +36,838 on `core-only`, 9.2%.** The largest single
   * step this file has recorded, and the biggest feature: a froxel lookup, four `uintBitsToFloat`
   * unpackings, a matrix multiply, a logarithm and a second source for every per-light value,
   * translated into all sixteen permutations.
   *
   * **The number that matters here is the one that was not paid.** Clustering was built first as a
   * fifth permutation flag, which is what `ARCHITECTURE.md` §1 prescribes for a feature inside the
   * lit pass. Measured, that cost **+196,910 bytes gzipped — 49% — on every consumer including
   * those who never enable it**, with the generated WGSL going 914 KB to 1,906 KB raw. Gzip does
   * not rescue it: deflate's window is 32 KB and a permutation is larger, so sixteen near-identical
   * copies do not dedupe into one.
   *
   * **The note above already knew this**, and it is worth saying that the second discovery cost a
   * regeneration rather than a session: the ORM entries chose "gating on a uniform rather than a
   * fifth permutation flag" and called a flag's exhaustive sweep to thirty-two shaders the
   * expensive side. That was reasoning; this is the same conclusion with a number on it, and the
   * number is 5.3 times the feature's own cost.
   *
   * `ARCHITECTURE.md` carries what this means for the mechanism, which is that its cost is zero on
   * the path a driver compiles and 2^n on the path a consumer downloads.
   */
  /*
   * **Raised 2026-08-24 to 450,796, after finding the floor had been wrong for four releases.**
   * `npm run test:scripts` runs this file and had been red since emissive maps landed; the gate
   * did its job and nothing read it, which is worth recording beside the number.
   *
   * Attributed by bundling each commit in an isolated worktree, because the fixture imports
   * `@driftengine/core` by name and the workspace symlink resolves that to the *working tree* —
   * so measuring an old commit without its own `node_modules` measures today's source and returns
   * the same figure for every commit, which is what the first attempt did.
   *
   * | what landed | gzipped | step |
   * |---|---:|---:|
   * | clustered lighting, where this floor was last set | 437,565 | — |
   * | emissive maps | 440,604 | +3,039 |
   * | the flat pass evaluating nine irradiance coefficients | 444,678 | +4,061 |
   * | both backends projecting a probe into those coefficients | 446,883 | +2,205 |
   * | the convex-collision corrections | 449,834 | +2,917 |
   * | the WebGPU acceptance probe | 450,796 | +963 |
   *
   * Two of those are the shape the entries above predict: a shader term costs what naga
   * translates sixteen times, and the irradiance evaluation is nine multiply-adds with no texture
   * fetch, so it is cheaper per line than the normal map's matrix and dearer than ORM's three
   * scalar ops. The collision step is ordinary TypeScript and is the one that would not have been
   * predicted from the shaders at all.
   */
  /*
   * **Moved 2026-08-24 by the minifier rather than by the engine.** esbuild went 0.25.10 to
   * 0.28.2 — the version vite 8 asks for as a peer, which every install was warning about — and
   * the same source came out **156 bytes larger gzipped**, 0.03%. Recorded because it is the kind
   * of drift that would otherwise be attributed to whatever feature landed next: a floor is a
   * measurement of two things, and only one of them is ours.
   */
  /**
   * **Raised 2026-08-25 by the environment prefilter, and the split is worth keeping.**
   *
   * All four fixtures moved by 3.1 to 3.2%, which is one commit's worth of drift and outside the
   * tolerance rather than inside it. Where it went, measured rather than apportioned:
   *
   * | | gzipped |
   * |---|---|
   * | `envBrdfApprox` appearing in all sixteen flat permutations | 6,215 |
   * | `prefilter.wgsl.ts`, a new standalone program | 2,576 |
   * | `prefilterEnvMap`, `equirectToCube`, `prefilterPass`, `environmentTexels` and the renderers | ~5,400 |
   *
   * **The first row is the number to remember.** `envBrdfApprox` is about thirty lines and it costs
   * 6,215 bytes gzipped, because it is emitted sixteen times and a permutation is larger than
   * deflate's 32 KB window so the copies do not dedupe. That is the 2^n cost `ARCHITECTURE.md` §1
   * measured at 196,910 bytes for a fifth flag, seen in miniature and from the other direction:
   * adding *shared* shader code is paid for once per permutation, not once.
   *
   * **What that means for the next decision** — area lights, which are a candidate for a fifth flag
   * — is that the flag would double this corpus and every function in it, not only the new term.
   */
  /**
   * **Raised again 2026-08-25, by spot lights and IES profiles, and the split is the same lesson.**
   *
   * All four fixtures moved by about 14,236 bytes gzipped, and 10,517 of that is the generated
   * flat shader — the cone term and the photometric lookup emitted into all sixteen permutations.
   * The rest is the readers, the atlas packer and the two backends' bindings.
   *
   * **That is the second time in one session that a small addition to the lit pass cost five
   * figures.** `envBrdfApprox` was thirty lines and cost 6,215; the cone plus the profile lookup is
   * perhaps fifty and costs 10,517. The rule is not "shader code is expensive" — it is that
   * anything *shared* by the permutations is paid for sixteen times, because a permutation is
   * larger than deflate's 32 KB window and the copies do not dedupe.
   *
   * **What that means for area lights**, which are the remaining candidate for a fifth flag: a flag
   * doubles the corpus, so it would pay for every function already in it a second time — the
   * 196,910 bytes `ARCHITECTURE.md` §1 measured, not the size of the LTC code.
   */
  /**
   * **Raised a third time 2026-08-25, by area lights, and this one is 9.4%.**
   *
   * The three measurements this session are the useful thing, because together they say what a
   * line of shared lit-pass code actually costs:
   *
   * | added | lines | gzipped |
   * |---|---|---|
   * | `envBrdfApprox` | ~30 | 6,215 |
   * | the spot cone and the IES lookup | ~50 | 10,517 |
   * | the area-light form factor and its specular | ~90 | 44,984 |
   *
   * It is **superlinear**, and the reason is worth knowing: the form factor is four normalisations,
   * four cross products and four inverse cosines, which the translator expands into a great many
   * temporaries — so the cost tracks generated *operands* rather than authored lines, and a term
   * with heavy arithmetic is far more expensive than a term with heavy branching.
   *
   * **It is still the cheaper of the two options, and that is the whole argument for not permuting
   * it.** A fifth flag doubles the corpus, and the corpus is what every consumer bundles whether or
   * not they enable anything — `ARCHITECTURE.md` §1 measured that at 196,910 bytes. So compiled in
   * unconditionally the area-light term costs 44,984 to everyone, and permuted it would cost
   * 196,910 to everyone. Four and a half times worse, for a feature that would then also need its
   * own variant plumbing.
   *
   * **What would make this wrong** is a consumer for whom 45 KB is the difference — a game holding
   * to the 10 MB payload budget with little room left. The answer then is not a permutation, which
   * is worse; it is a second lit-pass program without the term, chosen at `createRenderer`.
   */
  /*
   * **Raised 2026-08-25 to 531,546 by skinning's half of core**, +7,144 and 1.36% — *inside* the
   * tolerance, and raised deliberately for the reason the entry below already states: three
   * sub-threshold steps add to one that is not, and a floor left behind fails on whatever lands
   * next and names it as the culprit.
   *
   * The split is worth recording because the headline figure is not the whole of it. The generated
   * WGSL grew **1,118 bytes gzipped** for the second vertex variant — two 4.4 KB strings that
   * mostly dedupe inside deflate's 32 KB window, against the 246,925 one more *fragment* flag
   * costs, which is the number `ARCHITECTURE.md` §1's rule is written about. The other six
   * thousand are ordinary source: the GLSL skinning prelude, which ships as text and does not
   * minify; `skinPalette.ts`; and a palette-texture binder per backend.
   *
   * So the permutation is 16% of what skinning cost core, and the rule that would have forbidden
   * it was pricing the wrong stage.
   */
  /*
   * **Raised 2026-08-25 to 536,888 by Track A's half of core**, +5,342 on the skinning figure
   * below. The vertex stage's two permutation flags are 2,792 of it — 1,118 for skinning and
   * 1,674 for morph — and the rest is the two GLSL preludes, which ship as text and do not minify,
   * the palette and delta modules, and a binder per backend for each.
   *
   * Both flags together cost about 1% of what one more *fragment* flag would. That is the whole
   * argument of §1 above, measured twice from the other side of it.
   */
  /*
   * **Raised 2026-08-26 to 539,548 by the web splash badge**, +2,660 and 0.50% — inside the
   * tolerance, and raised anyway for the reason the two entries below already give: sub-threshold
   * steps accumulate, and a floor left behind fails on whatever lands next and names it.
   *
   * **The mark is almost all of it.** `ui/splash.ts` inlines the vertical lockup as SVG markup —
   * fifteen path elements of outlined curves, which gzip to about 2.1 KB and dedupe against
   * nothing, because no other string in core looks like a bezier. The decision functions, the
   * scoped stylesheet and the mount are a few hundred bytes between them.
   *
   * **Why core pays rather than a package.** The badge is on by default, and a default only
   * reaches a consumer that has already installed the thing carrying it. A game that declines it
   * still ships the mark, which is the honest cost of the decision and is why the option exists —
   * see `CreateRendererOptions.splash`. **What would make it wrong** is a consumer counting bytes
   * against a payload budget who also never boots into a game; that is exactly the three sites and
   * the editing tool in this repository, and every one of them passes `splash: false`.
   */
  /*
   * **Raised 2026-08-27 to 553,470 by the asymmetric IES lookup**, +13,922 and 2.6% — and every
   * core-derived entry point below moves with it, because all of them carry the flat shader.
   *
   * Almost all of it is the *generated WGSL*, which grew 42,846 raw bytes across the sixteen
   * fragment permutations: an azimuth from the light's reference axis, a `uLightIesAxis` uniform
   * array, and the fifth froxel texel unpacked in the clustered arm. The rest is the CPU packer.
   *
   * **The first version cost 18,315 and was replaced**, which is the number worth keeping. It took
   * two explicit fetches and a `mix` to blend the two horizontal planes either side of the sample,
   * because a fractional row would wrap into the *next profile*. Padding each profile with a wrap
   * row that repeats its first plane makes a fractional row correct, so the shader does one fetch
   * and the texture's own linear filter does the blend — 4,393 gzipped bytes cheaper, and one
   * fewer sample per light per fragment on every scene that uses a profile at all.
   *
   * **What would make this wrong** is a consumer who ships no photometric profile paying 2.6% for
   * one. They do, and the honest fix if anybody minds is the permutation flag `ARCHITECTURE.md`
   * §1 prices — which for the fragment corpus is 196,910 bytes, fourteen times this.
   */
  /*
   * **Raised again 2026-08-27 to 566,250 by spot-light cookies**, +12,780 and 2.3%, and again every
   * core-derived entry point moves with it because all of them carry the flat shader.
   *
   * The shape is the same as the row above it: a projection and a fetch written into the sixteen
   * fragment permutations, plus a `uLightCookie` uniform array and one more froxel slot. It cost
   * about what the asymmetric photometric lookup cost, which is the useful comparison — these two
   * are the price of a lit-pass feature compiled in rather than permuted, and `ARCHITECTURE.md` §1
   * prices the alternative at 196,910 for one more fragment flag.
   *
   * **Both share their frame**, which is why the second was cheaper than the first would have been
   * alone: the cookie's projection and the photometric azimuth read the same `uLightIesAxis` and
   * build the same tangent basis, behind one branch, because both are asking a fixture which way
   * is up.
   */
  /*
   * **Raised 2026-08-28 to 598,142 by area-light shadows, +24,549 and 4.3%** — every `core-*` floor
   * with it, since they are core plus one package and the step is core's.
   *
   * **7,343 of it was already there and the tolerance was hiding it.** The floor said 566,250 and
   * the commit before this one measured 573,593: +1.3%, inside the 3% band, so the gate stayed green
   * while the number in the file stopped being the measured one. That is the drift this file's own
   * header describes, arriving by accumulation rather than by anybody's edit — so the floors are set
   * to what was measured rather than to the old number plus this change.
   *
   * **The other 24,549 is the shadow, and almost none of it is the decision.** The split, in raw
   * bytes before gzip: `flat.wgsl.ts` +114,278, the GLSL it is generated from +12,863 across
   * `pointShadow.ts`, `main.ts` and `preamble.ts`, and `areaShadowSet.ts` about 14 KB of scheduling.
   * The generated WGSL is nine tenths of it because a shader ships twice — authored in GLSL and
   * transpiled — and `areaShadow` is compiled into the eight permutations that carry point shadows.
   * Gzip recovers most of that: eight near-identical copies of one function is exactly what it is
   * good at, which is why 114,278 raw becomes a fraction of that compressed.
   *
   * **Each fixture had drifted by its own amount, which is why the per-package *deltas* moved too.**
   * They are `size(core + package) - size(core)` and this change touches only core, so nothing here
   * should have moved them — the steps in the package READMEs, up to 3.6 KB on `script`, are that
   * fixture's own accumulated drift arriving at the same time as core's. Each README now quotes what
   * its fixture measures rather than what it measured whenever its floor was last written.
   *
   * **What it buys** is the row priced at `L`: a rectangle occludes, with a penumbra
   * the shape of the emitter — measured at a shadow edge 0.178 m wide along a three-metre strip
   * against 0.044 m across it. **What would bring it back down** is one shared tap loop instead of
   * two, which `docs/IMPROVEMENTS.md` prices and declines: the shared form changes the rounding order
   * of every tap on the *point* path, and eight published scenes currently gate at zero pixels.
   */
  /*
   * **Raised 2026-09-02 by order-independent transparency**, every core entry point by about
   * 19.8 KB — 3.3% on `core-only`, 598,142 to 617,909.
   *
   * **The larger half is the flat shader**, which gained one uniform and one branch at its output:
   * the weighted, premultiplied form the accumulation pass wants. That is generated into every one
   * of the sixteen fragment permutations and the five vertex ones, so eighteen kilobytes of WGSL
   * source before compression, and it does not dedupe far because each variant differs around it.
   *
   * **The smaller half is three modules**: `orderIndependent.ts` (the weight and the resolve
   * arithmetic), `translucentQueue.ts` (the recorded set, needed because the two buffers are two
   * blend states over the same geometry) and `oitPass.ts` with its resolve shader.
   *
   * **What it is not is the alternative.** Writing both buffers from one pass needs a second
   * fragment output, which is another `flatFrag` axis — `scripts/wgsl.ts` measures one at about
   * 247 KB gzipped, more than twelve times this, and paid by every consumer whether or not they
   * ever switch the effect on. This is what that decision cost instead, and it is why the
   * weighting is a uniform branch and the geometry is submitted twice.
   *
   * A consumer who never sets `orderIndependent` still carries these bytes; what they do not carry
   * is the permutation. That trade is the whole reason the number moved this way rather than that.
   */
  /*
   * **Raised 2026-09-02 by drawn decals**, every core entry point by about 4 KB — 0.66% on
   * `core-only`, 617,909 to 621,959.
   *
   * **Four modules and one shader, and none of it touches the flat shader.** `decalProjector.ts`
   * is the box and its two matrices and the scissor bound its eight corners give; `decalQueue.ts`
   * is the recorded set, needed because a mark is decided from the depth the frame has drawn and
   * therefore cannot be drawn where it is submitted; `decalPass.ts` and the WebGPU pass are the
   * two backends' halves; `decalProject.ts` is one fullscreen fragment shader.
   *
   * **Compare it with the row before**, which is the number worth carrying: order-independent
   * transparency cost 19.8 KB because it added a uniform and a branch to `flatFrag`, and that is
   * generated into all sixteen fragment permutations and five vertex ones. This adds a shader of
   * its own instead, so it is generated once. A capability in a new pass is about a fifth of the
   * price of the same capability as a branch inside the shader every draw already uses.
   *
   * A consumer who never places a mark still carries these bytes. Nothing else is affected: no
   * existing shader changed, so no permutation grew.
   */
  /*
   * **Raised 2026-09-02 by screen-space reflection**, every core entry point by about 7.5 KB —
   * 1.23% on `core-only`, 621,959 to 629,614.
   *
   * **Two shaders and a module, and again nothing touches the flat shader.** The trace is the
   * larger half: a ray march with a bracketed refinement, two reconstructions and three fades is a
   * hundred lines of arithmetic that gzip cannot dedupe against anything, because nothing else here
   * looks like it. The resolve is one fetch. `screenSpaceReflection.ts` carries the same march in
   * TypeScript — where it is tested — the box, the queue and the fades, and `ssrPass.ts` is the
   * WebGL2 half.
   *
   * **The three rows of this track, in order, are the argument for where a capability goes**:
   * order-independent transparency cost 19.8 KB because it added a uniform and a branch to
   * `flatFrag`, which is generated into sixteen fragment permutations and five vertex ones; drawn
   * decals cost 4 KB as a shader of their own; this costs 7.5 KB the same way, and it is a
   * considerably larger shader. A capability in a new pass is priced by its own size. A capability
   * inside the shader every draw already uses is priced by the permutation count.
   *
   * A consumer who never declares a reflective surface still carries these bytes. Nothing else is
   * affected: no existing shader changed, so no permutation grew.
   */
  /*
   * **Corrected 2026-09-03 to 645,523, and none of the 505 bytes is the gizmo's.**
   *
   * The gizmo row measured this file's own warning again. Refraction re-measured the floors nine
   * days ago and found them 15.4 KB behind; this is the same instrument drifting again by 0.078%,
   * which the 3% tolerance passes without a word. The difference this time is that the drift was
   * looked for rather than stumbled on.
   *
   * **The A/B, because a number that agrees with a hypothesis is not evidence for it.** `core-only`
   * bundled against this branch is 645,522 bytes; against `e07ae55`, with `intersect.ts` and
   * `index.ts` checked out from it, 645,523. One byte apart, in the direction that says the gizmo
   * costs a consumer of core nothing at all — which the bundle confirms directly: `GIZMO`,
   * `dragAxes` and `ringSegments` appear nowhere in it. `core-only` imports `createRenderer` and
   * a bundler shakes the rest of the barrel out, which is what makes an editor tool affordable to
   * ship in core beside `DebugLines`.
   */
  /*
   * **Raised 2026-09-03 to 667,293 by the environment probe grid**, +21,495 and 3.33% — and every
   * core-derived entry point below moves with it, because all of them carry the flat shader.
   *
   * **The generated WGSL is 16,502 of it**, which is 77% and is the shape this file already
   * records for a lit-pass feature: a shader ships twice, authored in GLSL and generated into
   * WGSL, and the generated half is where a chunk written once is paid for sixteen times.
   *
   * Two chunks moved into the fragment corpus. The probe grid's own is 5,418 bytes of GLSL in the
   * eight `ENVIRONMENT_PROBE` permutations, which is the feature. The octahedral chunk is 917 and
   * appears in eight *more* permutations than it did, because it turned out to have been inside
   * `#if POINT_SHADOWS` all along — `LOBES_GLSL` opens a conditional that `DIRECTIONALSHADOW_GLSL`
   * closes, and everything between them was inside it. The comment above it claimed otherwise and
   * nothing noticed, because its only caller was in the same arm.
   *
   * **What it bought, against what it cost.** The row it closes wanted a second sampler and there
   * is one texture unit left of WebGL2's guaranteed sixteen; folding both the reflection and the
   * diffuse ambient into one array binding costs no unit at all and leaves that one free. It also
   * deleted `irradianceSh.ts` and `probeReadback.ts` outright, so the CPU side is smaller than it
   * was — the 21,495 is the shader growing past that saving, not on top of it.
   *
   * **What would make it wrong** is a consumer who never bakes a probe paying 3.3% for one. They
   * do, and the honest alternative is the permutation flag `ARCHITECTURE.md` §1 prices at 196,910
   * for the fragment corpus, nine times this.
   */
  /**
   * **Every core entry re-measured 2026-09-17, when the forward flush learned a second scheduler.**
   *
   * `quality.identifierGraph` schedules a flush through `frame/flushGraph.ts`, and the renderer
   * reaches it whether or not the flag is on, so `scheduleGraph`, `lifetime.ts` and the mask
   * recorder now ship with core: **`core-only` +1,456 bytes gzipped**, 689,174 on `main` to
   * 690,630, and every `core-and-*` entry +1,402 to +1,520 the same way.
   *
   * **The floors were already 3,131 behind `main`**, inside the tolerance. Measured the same way,
   * the commit that set 686,043 reads 688,156 — so about 2,100 of it was never there — then the
   * ascendancy waves added 987 before the texture plan and the texture plan 31. Recorded exactly
   * here, on the same reasoning as the 2026-09-09 sweep above: a floor left inside the tolerance
   * fails on whatever lands next and names it as the culprit.
   *
   * **And again the same day, by six to eight bytes an entry**, when the second pipeline's instance
   * cull became a stage of its frame: the stage list core keeps gained one name. The cull itself is
   * in the opt-in pass and costs a consumer who does not construct one nothing. Recorded exactly,
   * for the reason above.
   *
   * **Raised 2026-09-21 by the point-shadow filter's pair resolve — and only 9,056 of the 23,382
   * is that change.** Measured the same way on the tree before it, `core-only` reads **729,276**
   * against a floor of 715,117: 14,159 bytes, 1.98%, had accumulated unrecorded and were sitting
   * inside the tolerance waiting for whatever landed next to be blamed for them. That is the third
   * time this file has caught itself doing exactly what its own header warns about, so it is
   * written down rather than folded in. The remaining 167 arrived with the glyph-cell rounding
   * that landed between the two measurements.
   *
   * **What the 9,056 is.** Almost all of it is generated WGSL rather than anything a reader typed:
   * the resolve is fifteen statements of GLSL and naga expands them into each of the sixteen
   * lighting permutations, which is +29,270 raw and +5,122 gzipped in `flat.wgsl.ts` alone. The
   * rest is the GLSL those permutations are assembled from — comments included, because a shader
   * source is a string and its comments ship. The tap table itself is *smaller*: it was twelve
   * `vec3` and is twelve `vec2`.
   *
   * **What would make it wrong** is the same thing that would make the fix wrong: if the sixteen
   * permutations were ever collapsed, this would collapse with them.
   *
   * **Raised 2026-09-28 by 6,088, and every `core-and-*` entry by 6,054 to 6,201 the same way**,
   * for 4.4.2. Most of it is the temporal resolve's anti-flicker, written once in GLSL and once as
   * the WGSL generated from it, with the GLSL's comments shipping because a shader source is a
   * string; the rest is the reconstruction's disocclusion search in its TypeScript reference and
   * its hand-written WGSL twin. Measured against floors that were exact at 4.4.1, so none of it is
   * older drift.
   */
  /*
   * **Raised 2026-09-29 by glass shadows: +91,585 on `core-only`, 11.2%, and every `core-and-*`
   * entry by 91,5xx to 91,7xx the same way.** Measured against `main` at Glass A (9f4f7617), which
   * sat inside these floors. **Almost all of it is generated WGSL**: the lit shader's twenty-one
   * permutations each carry the sun's glass lookup and the lamps', and naga expands a GLSL function
   * several times over — `flat.wgsl.ts` alone went from 389,914 to 443,779 gzipped, and gzip cannot
   * share text between permutations a hundred kilobytes apart. Folding the lamp and rectangle
   * lookups into one function and the sun's two layers into one saved 8,338 of it. The rest is the
   * two backends' glass passes, the point tint, the GPU-driven pipeline's glass, and the shaders
   * those need. **What would make it wrong** is a consumer for whom the payload matters more than
   * coloured shadows; the honest answer there is a lit shader that fetches its glass permutation
   * only once glass casts, which is a loader change and not a floor.
   */
  /*
   * **Raised again the same day by +2,214, and every `core-and-*` entry by 2,170 to 2,256, by the
   * glass switch**: each of the sixteen lit permutations now declares the `GLASS_SHADOWS` override
   * and three one-line entry points that branch on it, so `'off'` compiles the lookups away rather
   * than leaving them to cost the lit pass its registers. The same measurement found `drft-only`
   * 51 bytes, `capture-only` 54 and `nav-only` 2 above floors that were stale since glass's
   * container fields, and `tools-only` one byte under; all four are the measured number now.
   */
  /*
   * **Raised 2026-09-30 by +26,204, with every `core-*` entry by about as much: phases 1 to 6 of the
   * city programme**, each within 3% on its own and 2.9% together. Measured parts: the world light
   * volume's lookup is 10,118 of it — 8,894 by reverting the generated WGSL, since the dense branch
   * is compiled into all sixteen lit permutations, and 1,224 more for sharing the light-to-surface
   * tail between the two lookups as one function rather than two copies of one rule. The rest is
   * solids and CSG, texture arrays, instance culling with its compute twin, the dither and
   * `HlodSet`, all reached through the barrel.
   */
  /*
   * **Lowered 2026-09-30 by 184,832, with every `core-*` entry by as much: the generated WGSL stores
   * each shared item once.** The sixteen permutations of the lit shader were stored whole, a hundred
   * kilobytes each, and gzip's thirty-two kilobyte window found nothing one shared with the next —
   * so every line of it was paid sixteen times. naga numbered its temporaries by their place in the
   * whole module, which made even an identical function sixteen different texts; renumbered per item
   * and stored once, the flat module went from 2,464 KB to 1,660 KB raw. See `wgsl/share.mjs`.
   *
   * **And by 54,163 more the same day**, when each function's parameters and locals were renumbered
   * too: naga suffixes those to keep them unique across the module, so an identical function still
   * differed by `p_4` against `p_5`. The module went to 1,419 KB, and every shared function is stored
   * once — 239 KB off `core-only` in all, a quarter of it.
   *
   * **Then raised by +15,053 for the surface effects** (rooms behind windows, lit windows, wear,
   * animation, rain), measured: written first as code inside `main`, which is stored per permutation,
   * they cost 72 KB; as functions reading private globals, each stored once, 15 KB.
   */
  /*
   * **Raised 2026-10-01 by +4,725, with every `core-*` entry by about as much: 4.6.0's engine
   * fixes**, each within 3% on its own, measured commit by commit against the tree before it. The
   * fog fade for added light is 1,105, since the lit shader's tail is in every permutation;
   * DriftTR's anti-flicker record, held depth swing and double-precision reprojection 1,859, all in
   * the hand-written resolve; occlusion read where the jitter put it 397; the bloom reading the
   * resolved picture 84. The other 1,250 is the city programme's later fixes: additive and
   * reconstructed translucent draws, the inset after the present, the pixel font's strokes, small
   * culling batches drawn whole, and an interface after the present left unjittered.
   */
  /* Raised 2026-10-01 by +48, 4.6.1: every pass skips a mesh with no triangles. */
  /*
   * **Raised 2026-10-04 by +11,831, with every `core-*` entry by about as much, and only 708 of it
   * is the change that measured it.** That is 4.8.3's scene coverage: the share's blend constants on
   * every blended pipeline and the composite's one multiply, measured against the 4.8.3 commit before
   * it. The other 11,123 had accumulated from 4.7.0 to that commit inside the 3% tolerance with no
   * note here, which is the failure this file's header describes; it is measured, not attributed.
   */
  /*
   * **Raised 2026-10-05 by +68,613, 9.4%, with every `core-*` entry by about as much: 4.8.4**, measured
   * commit by commit on `core-only` from core and physics as each commit left them (4.8.3 measures
   * 727,522). The dithered cutout 6,204, almost all of it the lit stage's tail paid in every
   * permutation; eight skin influences 2,309; BC uploads 3,653; a dynamic mesh's own position and
   * normal buffers 219; what a bound garment needs to draw — the cloth's vertex stage and its motion —
   * 9,050; the tangent turned into the world 470. **The shading models are the rest, 46,580**: the
   * mechanism and the anisotropic model 26,746, nearly all of it the hooks in the lit stage's `main`,
   * which each of the sixteen permutations carries past gzip's window — asked once and handed through
   * globals rather than out-parameters, which saved 2.7 KB of it; hair 2,766 and skin 2,568, both
   * functions stored once; and screen-space skin with the eye 14,500, the scatter passes on both
   * backends, the blur and the diffuse half's exit. **What would make it wrong** is a lit stage whose
   * models live in a module of their own, which would take the hooks out of the standard sixteen; the
   * permutation axes the models would then need are what stopped it here.
   */
  /*
   * **Raised 2026-10-06 by +51,802 over two releases, 6.5%, with every `core-*` entry by about as
   * much.** 4.8.6 is +22,142 of it, measured on its own release commit at 818,336 and parked rather
   * than committed, since docs between releases leave this file as the tag; what it carries is in
   * that release's notes. 4.8.7 is the other +29,660, and nearly all of it is the generated WGSL: each
   * of the sixteen lit permutations grew 20.8 KB, 6.5 KB of it in `main`, which every permutation
   * stores whole — a light's own falloff exponent, a rectangle's barn doors in both arms, and the
   * physical highlight's calls, its code itself behind a lit switch. **What it costs a device was
   * measured, which is the question the bytes stand in for**: on RADV at a phone's viewport, the lit
   * pixel shader keeps its 96 registers, fixed arm, and its 120 (WebGPU) and 108 (WebGL2) clustered,
   * at 2.8% to 6.4% more instructions — where 4.8.2's regression was the registers.
   */
  /*
   * **Raised 2026-10-07 by +31,369, 3.7%, for 4.9.0, with every `core-*` entry by
   * about as much**, measured per in-progress commit from a worktree of each: the capture fixes,
   * the filmic curve, fog from a distance, the fringe and a pass reading the frame 7,630; HDR output
   * 1,241; blur by each object's motion 846; the surface overlay 9,116; the probe's ceilings counted
   * 124; and reflections through the frame's materials 12,375. The overlay and the reflections are
   * mostly the generated WGSL — 5.8 and 5.5 KB of the lit file — where every helper is stored once
   * and what each of the sixteen permutations' \`main\` carries is a few calls, the rest their
   * TypeScript and the trace's material mode. Both sit behind lit switches, so a frame that sets no
   * overlay and asks for no reflections compiles neither in on a device.
   */
  /*
   * **Raised 2026-10-10 by +5,641, 0.6%, for 4.12.0, with every `core-*` entry by about as much.**
   * Nearly all of it is the layers' picks and looks — `layerLooks.ts` and its calls in the layered
   * helpers, in the GLSL and again in the generated WGSL, which stores each helper once — and the
   * specular every highlight now reads through one global. The switch keeps it off a device until a
   * material names a look. The agent kit costs a game nothing: `look.mjs` is a script a project runs,
   * and `@driftengine/create` is a command, neither imported by a game. `editor-only` moved by −2,
   * esbuild's output for an unchanged graph.
   */
  /*
   * **Raised 2026-10-11 by +11,081, 1.2%, for 4.13.0, with every `core-*` entry by about as much.**
   * 382 of it the mesh occlusion's two strengths and a summed blend's specular kept once, in the
   * layered helpers' GLSL and their generated WGSL, measured from a worktree of that commit. The
   * other 10,699 is every pass grading itself: the output transform is included in sixteen more
   * shaders, which costs the GLSL nothing, being one string interpolated, and costs their generated
   * WGSL about 3.3 KB raw each, because `share.mjs` stores an item once per generated file and not
   * across files. Sharing across files is what would take most of it back. The grade's decisions in
   * TypeScript (`passGrade.ts`, `gradeColor.ts`) are a few hundred bytes. `srgbColor`,
   * `srgbToLinear` and `computeLightMatrixForBounds` are shaken out of a game that calls none.
   */
  /*
   * **Raised 2026-10-11 by +3,387, 0.36%, for 4.13.2, with every `core-*` entry by about as much**,
   * attributed by measuring `core-only` at each of the release's commits rather than apportioned:
   * a mesh's colours rewritten in place +373, a cloth draw's bind groups kept on a shelf +105, the
   * skinned cloth's pull 0 (a game that makes no skinned cloth shakes the solver out), and a mesh
   * posed on the device from points in its joints' spaces +2,909, most of it the compute shader and
   * the transform-feedback program, which a renderer cannot shake out because its methods name them.
   */
  /*
   * **Raised 2026-10-12 by +5,344, 0.57%, for 4.13.3, with every `core-*` entry by about as much**,
   * all of it a material's tiled detail: its GLSL chunk, once in the source WebGL2 compiles from, and
   * the WGSL generated from it in each of the lit stage's sixteen variants, with the packing and the
   * refusals in TypeScript a few hundred bytes of it. A renderer cannot shake it out of a game that
   * lays no detail, since its material path names it.
   */
  /*
   * **Raised 2026-10-12 by +1,122, 0.12%, for 4.13.4, with every `core-*` entry by about as much**,
   * all of it hair lit from every side through its lobes: the GLSL chunk once in the source WebGL2
   * compiles from, and the WGSL generated from it in each of the lit stage's sixteen variants. The
   * cloth's pull weights cost a game that makes no skinned cloth nothing, since it shakes the solver
   * out; `core-and-cloth` carries them, +180 over the rest.
   */
  /*
   * **Raised 2026-10-12 by +20,966, 2.2%, for 4.13.5, with every `core-*` entry by about as much**,
   * attributed by measuring `core-only` at each of the release's commits rather than apportioned:
   * hair's specular and direction texel by texel +571; the haze's second layer, its floor, cutoff
   * and the sun's glow +10,944, most of it the generated WGSL of every pass that fogs, and the
   * reference in `fog.ts` the GPU-driven pipeline reads; the medium's layers, colour and lamps
   * +5,321; a brushed highlight's lift +444; local exposure's shape +978; and every surface's
   * reflection mixed to its place's light +2,918. A renderer cannot shake any of it out, since the
   * passes that fog and the lit stage name it.
   */
  /*
   * **Raised 2026-10-18 by +15,811, 1.6%, for 4.14.0, with every `core-*` entry by about as much**,
   * attributed by measuring `core-only` at each of the release's commits: a point skin rewritten in
   * part +501; the medium's sky fill in a colour of its own +83; a glow moved and masked by its
   * material, a lit switch, +2,225; the iridescent overlay +4,096; decals laid into the base colour
   * +5,757; and WebGL2's motion pass for its temporal resolve +3,149. The switches cost their
   * generated WGSL in the lit stage whether a scene turns them on or not, which is where most of it
   * lies. `nav-only` and `tools-only` moved by a byte each with the core modules they share.
   */
  /*
   * **Lowered 2026-12-13 by 290,239, 29%, for 4.15.0, with every `core-*` entry by about as much**: the
   * generated WGSL is stored folded, with short names, and its sixteen lit permutations share their lines
   * (`scripts/wgsl/compact.mjs`). What this entry counts is both backends together, which is no page's
   * download any more: each is fetched by the page that draws with it (`render/backend/preload.ts`), and
   * the published build has no shader comments either, which this measures the source of and so does not
   * show. The same release raised it by what it added, strokes and gathered draws the most of it.
   *
   * **Raised again before that release went out, by +21,518, 3.1%**, measured at each commit after the
   * folding: the models joined on loading +1,571 and the casters gathered +1,796; the AgX and neutral
   * curves +4,056, in every pass that grades itself; a surface's finish +7,487, a lit switch in sixteen
   * permutations; and the sky of real air +5,645, a program of its own beside the authored sky's. The
   * clouds, the letters and the decoders of packed models are each reached by importing them, and cost
   * this entry nothing. `drft-only` is +488 for the same release: a node's properties and the finish.
   */
  /*
   * **Raised 2026-12-20 by +37,664, 5.2%, for 4.22.0, with every `core-*` entry by about as much, and 20,106 of it is not
   * this release's surfaces**: that much had gathered under the tolerance since 4.15.0, measured on the branch these joined.
   * The other 17,558 are relief, a mirror any material shows and a custom surface's further pictures. Two of those are lit
   * switches, so over half is the WGSL generated from them, stored whether a scene turns them on or not, and a renderer
   * cannot shake it out, since its material path names them. A page downloads one backend: built as it is published, without
   * the shaders' comments, what this adds to it is 6.6 KB where that is WebGL2 and 13.7 KB where it is WebGPU. A device
   * runs none of it in a scene that has none: the lit stage compiles to the same instructions as before.
   *
   * **Raised 2026-12-21 for 4.25.0 to 808,466, and every `core-*` entry by the same 25,566, so what each package is quoted to
   * cost over core stays as it was measured.** Measured like for like, from each
   * release's own files, 4.24.0 was already 805,142, 2.84% over the floor above, and this release adds 2,920 to it, 0.36%: a
   * mirror's live size, a cap on the frame rate, the lamp count view, the lit features a profile names, the queue that gives
   * a device four compiles at a time and the names of what a lit program is built without. 1,155 of it is the lit WGSL, the
   * lamp limit and the lamp count in every permutation.
   *
   * **Raised 2026-12-28 for 4.30.0 to 866,428, and every `core-*` entry by the same 57,962, so what each package is quoted to
   * cost over core stays as it was measured, but for `core-and-assets`, whose own code changed.** 4.29.4 was 825,183, 2.1% over
   * the floor above, and this release adds 41,245 to it, 5.0%: rain, snow and hail placed by the card, 10 KB of it their WGSL,
   * which no scene shakes out since either renderer names them; what weather leaves on a surface, in every lit permutation; the
   * sun's shadow on water, grass and smoke; the lamps in a block of their own; and a page's own loading plate. A page downloads
   * one backend, so WebGL2's gets none of the WGSL.
   */
  'core-only': 947_771,
  /**
   * **The gizmo, 2026-09-03: 4,642 bytes over core, which is 4.53 KB gzipped.**
   *
   * Cheap for what it is, and the reason is where it sits rather than restraint. It is arithmetic —
   * three ray intersections, thirteen handles, five drag solvers and the line geometry for all of
   * them — and it touches no shader, so it adds no permutation to the sixteen `flatFrag` already
   * has at 283.4 KB. Compare the row above it: order-independent transparency cost 19.8 KB for a
   * uniform and a branch inside that shader.
   *
   * Nothing else moved: `core-only` is unchanged to the byte, so a game that never imports a gizmo
   * pays nothing for one existing.
   */
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /* Raised 2026-10-01 with `core-only`: 4.6.0's engine fixes. */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  'core-and-gizmo': 952_243,
  /**
   * **A skinned cloth, 2026-10-05: 14,393 bytes over core, paid only by a game that imports it.**
   *
   * `createSkinnedCloth` carries both solvers — the device's compute, its WGSL and the packing, and
   * `@driftengine/physics`' CPU solver beneath WebGL2 — and the shared schedule. It was renderer
   * methods for one afternoon, and every core bundle grew by the same amount; as a barrel function
   * behind `computeHost.ts`' door, `core-only` moved by 82 bytes. What a bound mesh needs to *draw*
   * is in core either way: that is skinning's own cost and is in `core-only`.
   */
  /* Raised 2026-10-05 with `core-only`, 4.8.4; the cloth's own share is 14,638 over core. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0, and the garment set. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  /*
   * **Raised 2026-12-25 to what it is, +29,344 on a floor of October's**, of which 4,745 are 4.29.1's: a body that goes on over the substeps of a step and
   * cloth that does not turn inside out are two kernels of the device's solver and their CPU twins, 3,626, and the rest is the lit shader's asking of a
   * triangle which side of cloth is seen, as in every `core-*` entry. What came before it had stayed inside the tolerance release by release.
   */
  'core-and-cloth': 979_089,
  /*
   * Both carry the same drift as `core-only` — they are that bundle plus a package — and both sat
   * at 2.9% of their old floors, which is inside the tolerance and one commit from outside it. A
   * floor left there fails on whatever lands next and names it as the culprit, so they move in the
   * same commit for the same reasons, measured the same way.
   */
  /**
   * **Moved 2026-08-24, from 455,874, when the mix became a bus tree.** `AudioGraph` is built on
   * `MixConsole` now and forwards to it, so importing the graph pulls the tree in: **+1,441 bytes
   * gzipped, 0.32%**. That is the whole of the console, the bus, the three inserts and the two
   * return stages.
   */
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /* Raised 2026-10-01 with `core-only`: 4.6.0's engine fixes. */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  /*
   * Raised 2026-12-20 by what it cost, 1,307 bytes measured before and after: a hold on every sound that is played, how
   * loud a recording is at each moment of it, and the song's clock and loop. The drift of core is not in it.
   */
  'core-and-audio': 958_967,
  /*
   * **`@driftengine/splats`, measured 2026-08-25 on the commit that published it.** Core alone is
   * 524,402 and this is 536,676, so the whole package — two readers, the packing, the counting
   * sort and its worker, the shader for both backends, the pass, the budget, the cull and the
   * streaming capture — is **about 12 KB gzipped**.
   *
   * Small for what it is, and the reason is the design rather than luck: the pass owns no vertex
   * buffer and no vertex array, so there is no geometry code; the sort ships as one function
   * stringified into a worker rather than as a second implementation; and the shader is authored
   * once in GLSL and generated to WGSL, so the two backends are one source. The growth assertion
   * below covers it, which is the assertion that matters — if importing splats did not grow the
   * bundle, core would be dragging them in and both numbers would measure the same thing.
   */
  /*
   * **The animation package is 5,779 bytes gzipped over core**, for a skeleton and its palette, a
   * clip sampler, blending and additive layers, blend trees, a state machine, two-bone IK,
   * retargeting and the node driver. Small for what it is, and the reason is the design: everything
   * in it is arithmetic over typed arrays with no GPU code at all, and the half that *is* GPU —
   * two attributes, a data texture and a vertex permutation — lives in core because `RendererApi`
   * is a surface a package cannot extend.
   */
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /* Raised 2026-10-01 with `core-only`: 4.6.0's engine fixes. */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  /*
   * **Raised 2026-12-20 by 5,702 bytes for a body that is alive**: feet that stay where they stand, the weight of a head and limbs, and
   * a head that looks, with the fixture now naming them. Measured as this fixture before and after on one tree and added to the
   * floor that was here, and not read off the bundle: `core-only` has itself drifted by 2.6% since its floor was last taken, and
   * a floor here with that in it would have this package's README charge the renderer's growth to an animation.
   */
  'core-and-animation': 969_065,
  /*
   * A character's whole body, over what an animated one costs (2026-12-22): limits, reaching within them, joints that follow, a body made
   * solid and its hands laid on it, a skin that is cut, and the object that runs all of it. 22,078 more than `core-and-animation`, measured as two
   * fixtures on one tree and added to that floor and to what it had moved by itself, and in a fixture of its own because a
   * game that plays clips carries none of it.
   */
  'core-and-body': 1_004_040,
  /*
   * A person in a world (2026-12-29): `PersonBody` with a skeleton and a clip, and so everything that is done to somebody between the two and the picture. Beside `core-and-body`
   * and not over it: neither has all of the other.
   */
  'core-and-person': 1_017_006,
  /*
   * **The four floors below moved with core rather than on their own account, 2026-08-25.** Each
   * is that bundle plus a package, so core's +5,342 for Track A is in every one of them — and each
   * had drifted to about 2.3%, inside the tolerance and one commit from outside it. Left alone
   * they would have failed on whatever landed next and named it as the culprit, which is the
   * accumulation this file warns about two entries up.
   */
  /*
   * What a consumer pays to make this engine scriptable: core plus the bindings, and **not** the
   * compiler, which a production bundle never reaches. The gap against `core-only` is the whole
   * cost of the feature — 9,760 bytes gzipped, which is registry entries, implementation maps and
   * the host glue. There is no new engine code in it; a binding is a description and a lookup.
   */
  /*
   * **Raised 2026-09-02 by the `drift/terrain` binding**, 655,763 to 656,308 — 545 bytes for eight
   * capabilities, an opaque type and the implementations behind them.
   *
   * A script surface is nearly free here and it is worth saying why, because the instinct is that
   * binding a package into a language costs what the package costs. It does not: the capabilities
   * are descriptions, the implementations are one-line forwards, and `@driftengine/terrain` itself
   * is already in this bundle only because the fixture imports the barrel that re-exports it.
   */
  /*
   * **Raised 2026-09-03 to 660,823 by `drift/ui` and `drift/2d`**, +4,506 and 0.69% — inside the 3%
   * tolerance, and moved anyway because the growth is deliberate and this file is where deliberate
   * growth is recorded.
   *
   * **Most of it is not the bindings.** `engineRegistry()` imports every binding and each binding
   * imports the package it describes, so this fixture is core plus *every package a script can
   * reach*: binding `@driftengine/ui2d` put the whole 2D layer into it. That is the honest shape of
   * a script host and not a defect — a consumer that links scripts links what scripts can call —
   * but it is why 26.1 KB became 30.5 for thirty capabilities that are themselves object
   * literals.
   */
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /* Raised 2026-10-01 with `core-only`: 4.6.0's engine fixes. */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade, and drift/render's occlusionFade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  /* Raised 2026-12-20 by 463 bytes: a script holds a sound and asks where the song is. */
  /* Raised 2026-12-20 by 1,295, measured before and after as `core-and-animation` is: what keeps a body alive, bound. And by
     1,916: `drift/animation` binds a reel, and the reel comes with it. */
  'core-and-script': 1_008_089,
  /*
   * **`@driftengine/texture`, measured on the commit that published it.** Standalone, like
   * `drft-only` and `entities-only`: the package imports no renderer, so this is the whole of what
   * a consumer pays for declared channel semantics, variance-preserving normal mips, content
   * addressing, the shared network evaluator, the decode graph and its reference interpreter, the
   * material array and the progressive ordering.
   *
   * **The decode graph is data rather than shader permutations, and that choice is what this
   * number is small because of.** ARCHITECTURE.md prices the alternative: one extra permutation
   * flag cost 196,910 gzipped bytes across the WGSL corpus, on every consumer, enabled or not.
   * Per material rather than per feature, that arithmetic does not survive contact with a project.
   *
   * **1,966 of this is code and 79 is the licence banner.** A `/*!` comment is preserved by
   * minifiers on purpose, so every package here carries the same 79 bytes and the gate measures
   * them. Worth knowing before somebody reads a 4% jump as a regression: adding the banner *was*
   * the jump, on the commit that added it.
   *
   * **Raised 2026-09-17 to 2,186 by texel-centre addressing** — 141 bytes for two address modes,
   * the constant table that names all four, and the validator's refusal of a fifth. The GPU-driven
   * pipeline samples surface textures the way every GPU sampler does, and the reference had to
   * learn that convention before the device could be compared against it.
   *
   * **And again the same day to 2,305 by mip levels** — 119 bytes for trilinear sampling across a
   * latent's chain, so the device's `textureSampleLevel` has a reference at every level, not only
   * level 0.
   */
  /*
   * **Added 2026-09-20 so the root README's cost column can be filled for every package that has
   * a browser payload at all.** Two packages had shipped with no fixture and therefore no measured
   * size, which is the one thing `AGENTS.md` says a new package owes and the one nothing checked.
   */
  'ai-only': 1778,
  'media-only': 11_557,
  'texture-only': 2304,
  /*
   * **Raised 2026-09-16 to 7,101 by hole support in `buildContours`**, and the step splits three
   * ways.
   *
   * - **12 bytes of it predate this branch.** Clean `main` measures 6,348 against a floor of 6,336,
   *   which is 0.2% and nowhere near the 3% gate — the drift this file's header describes, small
   *   this time and recorded anyway.
   * - **The rest is the bridge**: a signed-area test to find the outer loop, a closest-pair search
   *   with a crossing check, the splice itself, and an anchored Douglas–Peucker so simplification
   *   cannot pull a bridge apart. About 700 gzipped bytes of arithmetic that gzip has nothing to
   *   dedupe it against, which is `SPLT`'s Morton sort arriving in a different package.
   * - **What it buys is a mesh that stops claiming ground it does not have.** The old behaviour
   *   took a region's longest boundary loop and dropped the rest, so a room with a pillar came out
   *   as a rectangle *over* the pillar — measured at area 40 where the region is 32, on a
   *   ten-by-four map. An agent walked through the column, and through whatever else the watershed
   *   had carved out of the middle.
   *
   * **What would make it wrong** is a consumer that builds navigation meshes and never has a hole
   * in one paying for this. They do, and the fix if anybody minds is the same one `SPLT` names: a
   * separate export path, not worth doing before somebody asks.
   *
   * **Raised to 8,401 on 2026-09-20, by the portal graph: +1,298 bytes.** The search is over
   * portals now rather than polygon centres, which is what makes a path the shortest way round
   * instead of about a tenth longer — and most of the cost is not the graph, it is *finding* the
   * portals: two polygon edges are a way through where they overlap, not where they share two
   * vertices, so the builder buckets every edge by the exact line it lies on and intersects the
   * pairs inside each bucket. A kilobyte and a quarter for a tenth off every path an agent walks,
   * and the same answer as above about who pays: a separate export path when somebody minds.
   */
  /*
   * Re-measured 2026-10-01, 8 bytes under: drift through its imports, not this package.
   *
   * **Raised to 8,778 on 2026-10-02, by walls: +385 bytes.** The voxeliser sampled surfaces at
   * cell centres, which never meets a vertical face, so a building standing on the ground was a
   * roof over open floor and a route went through it. Steep faces are now clipped to each cell
   * they cross and stand in the column as solids, and erosion judges a neighbour at the span's own
   * height. Every navigation mesh built from real geometry needs both, so there is no export path
   * to put them behind.
   *
   * **Raised to 9,058 the same day, by shared borders: +280 bytes.** Each region's outline was
   * simplified on its own, so a border two regions share came out as two lines that overlap
   * nowhere, and a room the watershed split into regions had no route across it. Points where a
   * border changes what it faces are now held in every outline through them and each stretch is
   * simplified in one canonical direction.
   */
  /* Lowered 2026-10-11 by one byte, esbuild's output for an unchanged graph. */
  /* Moved 2026-10-12 by one byte, esbuild's output for an unchanged graph. */
  /* Lowered 2026-10-12 by a byte, for 4.13.5. */
  /*
   * **Raised to 9,223 on 2026-12-25, by routes that miss no way out: +100 bytes.** The start of a
   * route has a slot for every portal of its polygon, and the portals a route only calls at are
   * taken out of it. Every query needs both, so there is no export path to put them behind.
   */
  'nav-only': 10837,
  /*
   * DriftAnimator: poses, the elbow search, recorded people and the checks (2026-12-20). Nothing else imports it, so a game that
   * plays what it made carries none of this.
   *
   * Raised from 19,482 by 3.8 KB the same day, for a body kept out of itself: how far a knee folds, one leg going round the other,
   * forearms and hands out of the trunk, the sole of a stamp, and the same limits looked for by `checkMovement`.
   *
   * Raised from 23,431 by 0.9 KB on 2026-12-21, for joints that go only where joints go: a knee bent the wrong way, a sole rolled to a
   * side and a hand bent aside are said, a sole is rolled back, and a leg that goes right round is followed there and back.
   */
  /* Raised from 24,301 by 1.8 KB on 2026-12-22: every joint kept to its limits as a movement is made, with its hands and feet where they were. */
  'animator-only': 26605,
  /* The whole of the baker, in Node or in a page: laid out, traced on threads, cleaned and graded. Measured on the commit that gave it a README. */
  /* Raised from 35,656 by 4.6 KB on 2027-01-01, for 4.35.4: what stands in the light while it is baked, a mesh with the sun's bounce alone, light at a mesh's points, walls on an edge two
     surfaces share, what flickers named beforehand, and groups of lamps switched by themselves. No game has any of it. */
  'light-only': 40_226,
  /*
   * **The whole argument of Wave 5B Task 7, as a number.** The inspector, the console, the
   * profiler and the network panel, plus the command stack that makes their edits undoable — the
   * panels a game can carry into a shipping build. It has a floor because it is a package: a game
   * that never imports it pays nothing, which is not a claim about tree-shaking but a fact about
   * a module nobody imports, and every other floor here staying put is the evidence.
   *
   * **3,394 bytes, of which 79 is the licence banner.** Four panels, a selection, an undo stack and
   * the panel contract, measured 2026-09-15 on the commit that published the package.
   *
   * **5,105 from 4.1.0, and 1,710 of the rise is `createToolsOverlay`.** The panels shipped with
   * nothing to mount them, so the thing that puts them on screen on a key — the column geometry,
   * the event routing and the painter walk — is now in the package rather than written again by
   * every consumer that wants an in-game inspector.
   *
   * **The fixture did not name it, and for one commit this number was a lie.** `tools-only.ts`
   * imported the four panels and the undo stack, so the overlay was tree-shaken out of the
   * measurement and the gate stayed green at 3,395 over a package that had grown by half. A size
   * fixture measures what it imports, which is the same trap as a scope nobody re-reads: adding
   * public surface means adding it to the fixture, or the floor guards the old package forever.
   *
   * **5,391 from 4.1.1**, of which 286 is the two adapters: an entity world as something the
   * inspector can read, and a lockstep session as something the network panel can. Both are the
   * same forwarding every consumer with a world or a session was about to write, and both are
   * typed structurally, so the package still depends on nothing new. Named in the fixture in the
   * same commit, which is the whole point of the paragraph above it.
   */
  /*
   * Re-measured 2026-10-01, 3 bytes over: drift through its imports, not this package.
   *
   * **5,780 from 4.8.2, 387 over**, and all of it is the overlay and its panels growing what they
   * lacked: a title row and a background under every panel, and colours with alpha for them; the
   * console's scroll reaching the node that is drawn; an `f32` shown as the decimal it stores; and
   * a lockstep session read through `rewindDepth` as well as a hand-built loop.
   */
  /* Moved 2026-10-12 by one byte, esbuild's output for an unchanged graph. */
  /* Lowered 2026-10-12 by a byte, for 4.13.5. */
  'tools-only': 5_784,
  /*
   * **`@driftengine/capture` as it first ships: one model's definition.** Depth Anything 3's
   * backbone, head and camera decoder as functions of their weights, the rotary and positional
   * tables they compute from shapes, and the seeded miniature its tests share with the upstream's
   * code. It pulls in `@driftengine/texture`'s graph builder, validation and operator shape rules,
   * and `mulberry32`. **5,451 bytes**, measured 2026-09-19 on the commit that created the package —
   * 873 of them core's reproducible `sin`, `cos` and `exp`, which the tables and the decoding use
   * because `packages/capture` is inside the determinism gate: a capture reproduces, and `Math.sin`
   * is not the same bits on every engine. **6,520 with Depth Anything V2 Small beside it**, the
   * lighter fallback: 1,069 bytes for a second backbone and neck, written from Transformers' layout.
   * **11,072 with MobileSAM**, measured 2026-09-19 by taking exports out of the fixture: 1,778
   * bytes for TinyViT, its window attention and the folded batch norm; 1,972 for the two-way
   * decoder, the prompt's Fourier tokens on the host and the masks brought to the image; and 802 for
   * the miniature that names every tensor of the three. **23,789 with SAM 2.1**, measured the same
   * day the same way: 11,774 for Hiera, SAM 2's decoder, the memory encoder and attention, their
   * position tables and the tracker that runs a video through them, and 943 for its miniature.
   * **26,821 with OWLv2**, measured the same day the same way: 2,047 for its two graphs, the box
   * prior and the host's join into logits and boxes, 591 for CLIP's tokenizer, and 415 for its
   * miniature. **29,141 with the frames a capture runs on**, measured 2026-09-20 the same way:
   * 354 for the seam and the choosing of frames by motion, 1,816 for the four preparations and the
   * two resizes under them, and 323 for the depth estimate over a clip. **30,870 with the
   * decompositions**, measured the same day: 1,729 for Jacobi's singular values and eigenvectors,
   * Cholesky, Levenberg–Marquardt and the Schur complement over points, which is what a bundle
   * adjuster is built from. **35,240 with two views**, measured 2026-09-20 the same way: 963 for
   * the analytic scenes a fixture is rendered from, 1,043 for corners, their turned descriptions
   * and the matching, and 2,408 for the pose between two views and the points behind it.
   * **38,796 with the camera path**, measured the same day: 3,556 for the tracks, the two starts,
   * the frames placed by what they see and the bundle adjustment over the Schur complement.
   * **44,132 with the Gaussians**, measured 2026-09-20 the same way: 5,336 for the reference
   * rasteriser and its analytic gradients, the degree-1 band evaluated as the splat shader
   * evaluates it, the structural similarity a fit is judged by, and the fit itself — Adam over six
   * families, the densification and the pruning. It is the largest single step this package has
   * taken and it is the one that produces what a player sees.
   * **48,189 with the surface**, measured 2026-09-20 the same way: 4,057 for a cloud's depth, the
   * truncated signed distance many views of it fuse into, the marching of that volume into a mesh
   * facing outwards, and the quadric-error decimation that brings the mesh to a budget — which is
   * what a game stands on, where the cloud only draws.
   * **55,331 with the handover to physics and navigation**, measured 2026-09-20 the same way:
   * 7,142, and **almost none of it is this package's own code** — cleaning a mesh for collision is
   * a hundred lines. What it is, is `@driftengine/physics`' convex decomposition arriving as a
   * peer, which a game fitting a prop pays for and one fitting only a room does not. It is the
   * first entry in this list where the number is mostly somebody else's.
   * **57,113 with the delighting**, measured 2026-09-20 the same way: 1,782 for the multi-view
   * gather, the Retinex separation over the mesh's own edges, the confidence, and the lit fixture
   * the whole thing is measured against. Small for what it does, because what it does is a few
   * hundred lines of classical method — the size of the *problem* is in the header, not in the code.
   * **58,690 with the regions**, measured 2026-09-20 the same way: 1,577 for the segmentation the
   * geometry answers with when no model is loaded, the prompt lattice, the lifting of masks onto
   * the mesh by vote, the join between a detector's boxes and a segmenter's masks, and the
   * proposals. A *proposal* is cheap on purpose — what it costs a consumer is a list of component
   * names, not a scene.
   * **66,373 with the assembly**, measured 2026-09-20 the same way: **7,683 bytes, and almost none
   * of it is this module** — `captureFile` is forty lines over `writeDrft`, and what arrives with
   * it is `@driftengine/drft`'s whole writer, which a consumer that only *reads* captures never
   * pays for. It is the second entry in this list where the number is mostly somebody else's, and
   * the same answer applies: one entry point, and a separate export path is the fix when somebody
   * minds.
   *
   * **68,567, 2026-09-25**: +2,194, all of it `@driftengine/drft`'s — the `MSHQ` encoder and the
   * `LITE` writer arriving with `writeDrft`. Nothing in this package moved.
   */
  /* Raised 2026-09-30 with `core-only`: the city programme's phases 1 to 6. */
  /*
   * Raised 2026-10-01 by +1,763, nothing in this package: 1,553 of it `@driftengine/drft`'s
   * container 1.23 readers, reached through `MeshData`, before the floor that should have taken
   * them, and 192 since.
   */
  /* Raised 2026-10-06 by +345 with 4.8.6's dependencies, measured then and parked with the rest. */
  /*
   * Raised 2026-10-11 by +143 for 4.13.0: a fit hands its colour over encoded, through the encode
   * and its slope for the l=1 band, both in the reproducible arithmetic the fit already carries.
   */
  'capture-only': 79876,
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /* Raised 2026-10-01 with `core-only`: 4.6.0's engine fixes. */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  'core-and-splats': 964_783,
  /*
   * **`@driftengine/hair`, measured on the day it was made (2026-12-23)**: what it is over core alone is the package, half of it the seven
   * compute shaders and the two that draw. A game fetches it only when somebody's hair is drawn hair by hair.
   */
  'core-and-hair': 973_314,
  /*
   * **Measured 2026-09-02, on the commit that published `@driftengine/terrain`.** Core alone is
   * 629,614 and this is the first number beside it, so the difference is the whole package: a
   * heightfield, its two queries, the patch builder with its seam matching, and the material
   * blend: **1,425 bytes, 1.4 KB.**
   *
   * The materials were the last 144 bytes of that, which is what a weight map costs when it is
   * *read* rather than sampled: the blend happens where the patch is built, so there is no
   * texture, no binding and no branch in a shader. Track D priced the alternative at 19.8 KB.
   *
   * **It is about a kilobyte, and that is the shape of the package rather than a small feature.**
   * Nothing here touches a shader or a backend — what comes back is `MeshData`, drawn by the pass
   * that already exists — so there is no pipeline, no bind group and no generated WGSL in it. The
   * three rows of Track D priced a capability by where it went; this one is the floor of that
   * scale, which is what a package of arithmetic costs.
   */
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /* Raised 2026-10-01 with `core-only`: 4.6.0's engine fixes. */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  'core-and-terrain': 949_168,
  /**
   * **The 2D layer: 8.7 KB gzipped over core**, and it sits where Track D's price table says it
   * should.
   *
   * That table measured a capability by *where it went*: a uniform and a branch in `flatFrag` cost
   * 19.8 KB across sixteen fragment permutations, a shader of its own cost 4 KB for drawn decals
   * and 7.5 KB for screen-space reflection, and a package of pure arithmetic cost 1.4 KB for
   * terrain. This is a shader of its own on both backends plus the batch that feeds it, and it
   * lands between the two shader rows.
   *
   * **Raised 2026-09-03 from 636,832 by the retained interface tree**, +1,730 for a two-pass
   * layout engine, a hit test, a focus order and a pointer router. None of it touches the GPU: it
   * is arithmetic over an object graph, which is why it is a fifth of what the sprite pass costs.
   *
   * **8.7 rather than the 8.5 a fresh pair of measurements gives**, and the gap is core's rather
   * than this package's: `core-only`'s floor is 288 bytes behind what core measures today, because
   * 3.39.0 grew it by 0.05% and stayed inside the 3% tolerance. Every "over core" figure this file
   * feeds `packages.test.mjs` reads that much high for the same reason. Correcting it is a sweep
   * across seven package READMEs and belongs in its own commit; `docs/IMPROVEMENTS.md` carries it.
   *
   * **What a consumer of core pays for it is nothing**, which is the whole reason it is a package.
   * The sprite program is authored here and generated into WGSL here; core does not import it, and
   * the alternative — a `drawSprite` verb beside `fillPanel` — would have put a sampler and a
   * branch into the one shader every draw already uses.
   */
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /* Raised 2026-10-01 with `core-only`: 4.6.0's engine fixes. */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /*
   * Raised 2026-10-11 by +496 for 4.13.1: `SpritePass.updateTexture`, a rectangle copied into a
   * slot's texture on each backend, with the record of what each slot was made from.
   */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  'core-and-ui2d': 959_175,
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /*
   * Raised 2026-10-01 by +7,689: `core-only`'s 4,725, and 2,740 that predates it — the loader's
   * regions and kit pieces arriving with container 1.23 while this floor stayed where it was.
   */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`, and by 1,070 of its own for 4.13.0: the loader's `draw`,
     `casters`, `prepare` and `shadowFit`, through `PartDraws` and the bounds fit. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  /* Raised 2026-12-20 by 3,066: the loader reads a packed container. The packer itself is not here. */
  'core-and-assets': 993_275,
  /**
   * **What placing a sound in the world costs, published rather than hidden.**
   *
   * This fixture exists because the spatial layer is deliberately *not* reachable from
   * `MixConsole`: a `spatial()` method would be a static reference no bundler can shake, and every
   * consumer of the mix would carry an HRTF panner it never uses. Standalone factories keep the
   * promise this file makes, and the two numbers beside each other are the evidence: the listener,
   * the panner source and occlusion are **+1,479 bytes gzipped** over `core-and-audio`, and a
   * consumer that never imports them pays none of it.
   */
  /* Lowered 2026-09-30 twice with `core-only`: the generated WGSL stores each shared item once. */
  /* Raised 2026-10-01 with `core-only`: 4.6.0's engine fixes. */
  /* Raised 2026-10-01 with `core-only`, 4.6.1. */
  /* Raised 2026-10-04 with `core-only`: what had accumulated since 4.6.1, and 4.8.3's scene coverage. */
  /* Raised 2026-10-05 with `core-only`: 4.8.4's cutout, influences, BC, cloth and shading models. */
  /* Raised 2026-10-06 with `core-only`: 4.8.6's parked rise and 4.8.7's lit-stage code. */
  /* Raised 2026-10-07 with `core-only`: 4.9.0, its overlay and reflections. */
  /* Raised 2026-10-10 with `core-only`: 4.11.0's lit-stage materials and vertex packing. */
  /* Raised 2026-10-10 with `core-only`: 4.11.1's layers, a colour through and the occlusion fade. */
  /* Raised 2026-10-10 with `core-only`: 4.13.0's occlusion strengths and summed specular. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.0. */
  /* Raised 2026-10-11 with `core-only`, for 4.13.2. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.3. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.4. */
  /* Raised 2026-10-12 with `core-only`, for 4.13.5. */
  /* Raised 2026-12-20 with `core-and-audio`, by its own 1,466 bytes: a placed sound is held the same way. */
  'core-audio-spatial': 961_226,
  /**
   * **The entity model with no engine at all: 632 bytes gzipped.**
   *
   * The number is what its independence is worth, and it is here rather than in prose because
   * `boundaries.test.mjs` asserts the import graph while this asserts the consequence. A consumer
   * who wants entities and no renderer pays 632 bytes.
   *
   * It is also how you can tell that tree-shaking reached only `driftscript`'s schema mechanism and
   * did not drag the whole language runtime along with it: that runtime is 3,284 bytes gzipped on
   * its own, and `migrate` alone is 406. A figure that jumped to four thousand would mean the
   * barrel had acquired a side effect the bundler could not drop.
   */
  /**
   * **The collision kernel with no engine at all.**
   *
   * The number is what the package's independence is worth, and it is the baseline every later
   * plan in Track B measures against: the solver, the joints and the queries all land here, and
   * each one's cost is this figure's growth rather than an estimate.
   *
   * **`core-only` is the other half of the claim and it must not move.** Ten source files left
   * core and every symbol in them is still re-exported, so a fall would mean the barrel had
   * stopped exporting something and a rise would mean the extraction dragged something in. What
   * has to stay true as Track B continues is that the *dynamics* never becomes reachable from
   * `createRenderer`, which is a growth in `core-only` and nothing else.
   */
  /*
   * **Raised 2026-08-26 to 5,832 by face planes and ordered face loops**, +549 and 10.4%.
   *
   * Almost all of it is `buildFaces` and `orderAroundNormal`: a dedupe by direction *and* offset,
   * a point-on-plane pass, an in-plane basis and a comparison sort. `boxShape`'s six planes and
   * twenty-four indices are two literal tables and cost almost nothing, which is the same shape as
   * every other entry in this file — declarations are nearly free, arithmetic is not.
   *
   * **What it buys** is the two things a solver cannot be built without: the reference face's
   * ordered loop that Sutherland-Hodgman clips against, and the tetrahedral decomposition an exact
   * inertia tensor is. One build-time addition, two consumers.
   */
  /*
   * **Raised 2026-08-26 to 17,872 by the whole of the dynamics**, +12,040 and 206% — and the step
   * is that large because the fixture changed as well as the package. It reached only the swept
   * kinematic path before; it now builds a `PhysicsWorld`, adds two bodies and steps it, so it
   * pulls in the tree, the pair sort, all three manifold cases, the constraint arrays, the solve,
   * the islands and the executor.
   *
   * **That is the number to compare later plans against**, and it is the point of measuring here
   * rather than estimating: joints, queries, the character controller, ragdolls, vehicles and cloth
   * each land in this package, and each one's cost is this figure's growth.
   *
   * **12 KB for a rigid body solver is small, and the reason is the same one the animation package
   * gives**: everything in it is arithmetic over typed arrays with no GPU code and no shader text,
   * and shader text is what makes core half a megabyte.
   */
  /*
   * **Raised again 2026-08-26 to 22,113 by six joint types**, +4,241 and 23.7%.
   *
   * They reach the fixture through `PhysicsWorld`, which holds a joint set whether or not a
   * consumer makes one, so this is what joints cost everybody who steps a world. About seven
   * hundred bytes per type, which is what "each type's rows unrolled rather than one configurable
   * 6-DOF joint" comes to — the alternative would be smaller here and dearer in the tick, which is
   * the trade the file states at its own definition.
   */
  /*
   * **Raised again 2026-08-26 to 23,717 by ray, shape and overlap queries**, +1,604 and 7.3% — and
   * they reach the fixture through `PhysicsWorld`, which exposes them as methods. Small for what
   * they are, because the slab test is arithmetic and the sweep reuses the manifold code the
   * solver already pulled in: only the ray-against-a-round-shape march is genuinely new.
   */
  /*
   * **Raised again 2026-08-26 to 27,019 by the character controller and ragdolls**, +3,302 and
   * 13.9% — and the fixture grew with the package deliberately, so this figure is now *the whole
   * of it* rather than the part a minimal world reaches.
   *
   * **They tree-shake for a consumer who does not use them**, which is why the fixture had to be
   * extended for them to appear here at all: `PhysicsWorld` never mentions either, so a game that
   * only steps bodies pays none of this. The figure is what the package costs, not what every
   * consumer of it costs, and the README says standalone for that reason.
   *
   * 3.3 KB for a sweep-slide-project controller with step-up, slope classification, coyote time and
   * a jump buffer, plus a ragdoll builder, is small because both are arithmetic over the queries and
   * the solver that were already here.
   */
  /*
   * **Raised again 2026-08-26 to 30,356 by the vehicle and the cloth**, +3,337 and 12.4%, with the
   * fixture extended to reach both. That completes Track B's row, and the package's whole arc is
   * worth reading in one place: 5,832 for shapes and the swept kinematic sweep, 17,872 with the
   * rigid-body solver, 22,113 with six joint types, 23,717 with queries, 27,019 with the character
   * controller and ragdolls, and 30,356 with vehicles and cloth.
   *
   * **Thirty kilobytes for the whole of it**, and the reason is the one the animation package's row
   * already gives: none of it is shader text, which is what makes core half a megabyte. Every piece
   * of this is arithmetic over typed arrays.
   */
  /*
   * **Raised 2026-08-27 to 31,747 by the seventh joint type**, +1,391 and 4.6%. Almost all of it is
   * `solveSixDof`: two loops of three rows each, with the free, limited and locked arms written out
   * rather than branched into a shared row, and a rotation matrix built from A's quaternion. Three
   * arrays on `JointSet` and their growth are the small half.
   *
   * **The one type costs 6% of a package holding seven**, which is what an unrolled solver looks
   * like when the thing it unrolls is a configuration rather than a shape: six of the seven share
   * `solvePoint`, `lockAboutTwoAxes` and `motorAndLimit` and gzip deduplicates the rest, where this
   * one shares only the arithmetic helpers. **What would make it wrong** is a consumer importing
   * `@driftengine/physics` for a character controller and paying for a joint type it never names —
   * and the answer then is the same as everywhere else here, a second entry point rather than a
   * smaller solver.
   */
  /*
   * **Raised 2026-08-27 to 37,239 by the cylinder primitive**, +5,492 and 17.3% — the largest step
   * this entry point has taken, and the honest way to read it is that a cylinder is a *second shape
   * representation* rather than a fourth constructor.
   *
   * Where it goes: `cylinderContact.ts` is about two thirds of it, and none of that code shares an
   * instruction with `manifold.ts`. A polytope pair is a separating-axis test over axes the shapes
   * already carry; a cylinder has a curved side that carries none, so the axis list is built
   * against the *other* shape — its faces, its edges crossed with the cylinder's axis, and two
   * directions per vertex — and the touching feature is then a cap disc, a side line or a rim
   * point, each clipped differently. `cylinder.ts`, `mass.ts`'s closed form, the ray quadratic and
   * the disc-aware bounds are the remaining third between them.
   *
   * **It buys the number `prismRoll.test.ts` had been recording as a wall.** The workaround was an
   * n-gon prism, a 64-point hull caps it at thirty-two sides, and a thirty-two-sided wheel of
   * radius 1 rolling at 6 m/s bobbed 16 mm that no side count could reduce. The cylinder bobs under
   * two. **What would make this wrong** is a consumer importing the package for a character
   * controller and paying five kilobytes for a shape they never build — and the answer is the same
   * second entry point every row here reaches for, not a smaller cylinder.
   */
  /*
   * **Raised 2026-08-27 to 40,438 by the static concave mesh collider and the two cloth rows**,
   * +3,199 and 8.6%. The mesh is most of it and the split is worth recording, because the shape of
   * the cost is the reuse the design was built around: `meshContact.ts` writes one triangle into a
   * scratch `ConvexShape` and hands it to `collideShapes`, so the separating-axis test, the
   * clipping, the round paths and the cylinder's own module are all exact against a mesh **without
   * a byte of new narrow phase**. What is here instead is the build — planes, an edge
   * classification and a `DynamicTree` fill — the candidate query, the interior-edge filter, and a
   * Möller-Trumbore ray.
   *
   * Two-way cloth coupling is nine lines and self-collision is the CSR adjacency build, the cell
   * hash and the pair sweep; both are off by default at runtime and neither is tree-shakeable,
   * since `ClothBody.step` names them.
   *
   * **What would make it wrong** is the same thing every row here names: a consumer importing the
   * package for a character controller and paying three kilobytes for a mesh collider they never
   * build. The answer is a second entry point, not a smaller narrow phase.
   *
   * **Raised 2026-08-29 to 42,057 by a `ColliderSet` that can change after it is built**, +1,619
   * and 4.0%. `add`, `remove`, `absorb`, `bytes` and the free list behind them, plus the growth
   * helper and the slot bookkeeping. **None of it is tree-shakeable** and that is not an oversight:
   * they are methods on a class every consumer of this package constructs, so a game that builds
   * its world once still carries them.
   *
   * **What it buys the consumer who pays it** is on record. A world that streams was rebuilding a
   * set at every region crossing, at about 2.1 µs a box — 41 ms at fifteen thousand colliders,
   * two and a half frames, every few seconds while somebody is driving. The alternative was one
   * set per region, which measured a 7.5x multiplier on every collision query in the game.
   * Measured by `npm run check:streaming`, a crossing on one mutable set costs 0.090 ms and its
   * queries are 1.25 to 1.31 times a freshly built set's.
   *
   * **What would make this one wrong** is a consumer who never streams, and the answer is the same
   * as the row above: a second entry point, not a smaller class.
   */
  /*
   * **Corrected 2026-09-02 and not by the change that commit made.** `physics-only` read 42,057
   * against a real 42,398 and `entities-only` 632 against 633, on a tree whose only edits are
   * under `packages/core`, `demo` and `scripts` — so neither package was touched and the drift
   * predates them. It sat inside the 3% band, which is where a stale number hides: nothing fails,
   * and the next commit to move one of these is told it is 3.4% off and blamed for all of it.
   * `drft-only` above was corrected in the same pass and for the same reason.
   */
  /*
   * **Raised 2026-09-03 by the heightfield collider**, 42,398 to 43,347 — 949 bytes for a shape
   * that carries no geometry, plus the branches in the contact and ray paths that take a triangle's
   * corners from a field instead of an index buffer.
   *
   * **What it buys is on the other side of the ledger and is much larger.** A 129-square field as a
   * mesh collider is more than five times the bytes of its heights in positions and indices alone,
   * before the tree over them; as a heightfield it is the heights. The 949 bytes are paid once by
   * every consumer of the package and the megabytes are saved by every consumer with terrain in it.
   *
   * It is not a second narrow phase, which is what keeps the number this small: `meshContact.ts`
   * still owns every contact rule and a field only changes where triangles come from.
   */
  /*
   * **Raised 2026-09-05 to 45,858, and only 726 of that is the worker pool's branch.**
   *
   * `main` at `d46768f6` measures **45,132** against this floor's 43,932: 2.7% of drift that
   * accumulated since the 2026-09-03 re-measurement and never tripped the 3% gate. That is the
   * failure this file's own header describes, hit again, and it is the second time `physics-only`
   * has been the entry it happened to.
   *
   * The branch's own 726 was attributed by A/B against `main` rather than subtracted from the
   * floor: the dial block `islandSolve.ts` reads instead of closing over `this`, the `parallelism`
   * record, `dispose`, `clampWorkers`, and the sentence a consumer gets for asking for workers
   * without passing a pool.
   *
   * **The pool itself is not in this figure and must never be.** It cost 2,629 bytes gzipped while
   * `PhysicsWorld` imported `createIslandPool` directly; the factory is named at the call site now,
   * and `size-gate.test.mjs` bundling this fixture is what keeps it out. A future edit that puts an
   * `instanceof WorkerPoolExecutor` back in `world.ts` will show up here as about 2.6 KB.
   */
  /*
   * **10,768 bytes, and most of it is the camera rather than the session.** The fixture imports
   * `@driftengine/core` for the `Camera` it supplies views to, because the smallest thing that can
   * *use* XR is the number a consumer deciding whether to add the import wants, and a package
   * measured with its own dependency removed would flatter itself.
   *
   * What a game that never enters a session pays is nothing at all: `@driftengine/xr` is a package
   * and `physics-only` and `core-only` are unmoved by it existing.
   */
  /* Re-measured 2026-10-01, 2 bytes under: drift through its imports, not this package. */
  /* Lowered 2026-10-12 by a byte, for 4.13.5. */
  'xr-only': 10_888,
  /* Raised 2026-10-01 by +240: a kerb a character steps off, and scenery colliding by region. */
  /*
   * **Re-measured 2026-10-04 at 48,153, and 1,052 of the 1,639 predate the change that tripped it.**
   * Measured per tree with the fixture's import aliased to that tree's source, since the workspace
   * link resolves every worktree to the main one: 47,566 at 4.8.2, drift inside the tolerance since
   * the last re-measure; 47,782 with each ragdoll joint placed along its own bone's body (+216);
   * 48,153 with a bone too short for a body made transparent to jointing and collision, the
   * resolution table and the exact rest anchors (+371).
   */
  /*
   * Raised 2026-12-22 by 4,975: a socket whose room is its own each way and whose twist is a grid, a ragdoll built from the limits of a
   * skeleton, one that is carried by an animation and let go, and joints of it that break or come off.
   */
  /*
   * Raised 2026-12-23 by 2,064: a ragdoll as thick and as wide as whoever it is of, with bones for the joints that end in none, and the
   * solver's arithmetic written out where it was handed to a function a number at a time, which is what it left for the collector.
   */
  'physics-only': 57_519,
  /**
   * **821 bytes, 2026-09-03, up from 633 when the rewind snapshot landed.**
   *
   * 188 bytes for `World.saveInto`/`loadFrom`, the allocator's and the store's halves of them, and
   * the two slot constructors. It is the price of a world that can be *put back*, paid by every
   * consumer of the package, and it buys the property Track J's whole apparatus rests on: an
   * entity handle means the same entity after a restore.
   *
   * The alternative was a snapshot living in `@driftengine/network`, which cannot work: the state
   * is behind `private` fields, and a class that hands out its internals so a neighbour can copy
   * them has published them to everyone.
   *
   * **Re-measured at 900 bytes on 2026-09-13: +79 for the licence banner.** Every barrel now opens
   * with a bang-form comment naming Apache-2.0, and that form survives minification by design —
   * it is what carries attribution into a consumer's shipped bundle rather than losing it at their
   * bundler. On a package this small the notice is 8.8% of the whole, which is the honest price of
   * the guarantee and not a regression to chase: the identical bytes are invisible against core.
   */
  'entities-only': 900,
  /**
   * **The networking package, 2026-09-03: 1,742 bytes gzipped, 5,181 raw, standing alone.**
   *
   * **The raw figure is the one that matters here.** Five kilobytes against core's 2.79 MB says
   * what the manifest claims: no renderer is in the module graph, so an authoritative host can run
   * this. `boundaries.test.mjs` already makes that argument about physics, and this is the second
   * package it applies to.
   *
   * A rewind ring, an input log and a snapshotter seam are arithmetic over typed arrays, which is
   * why the number is closer to `@driftengine/terrain`'s 1.4 KB than to the editor's 10.3 KB.
   *
   * **Re-measured at 2,331 bytes once the whole track landed**, from 1,742 when it held only the
   * rewind core. The 589 bytes are the wire format, three transports, both session drivers, the
   * fixed-point type and the conformance fixture — which is what it costs to make a package that
   * rewinds into one that networks. Still under a third of the editor's, because none of it draws.
   *
   * **Re-measured at 2,412 bytes on 2026-09-13: +81 for the licence banner**, the same line every
   * barrel now opens with. 3.5% here against 8.8% on `entities-only` for identical bytes, which is
   * the reason this gate is a percentage over measured floors rather than a byte ceiling: the cost
   * of a fixed-size notice is a property of how small the package is, not of the notice.
   */
  'network-only': 2426,
  /**
   * **Everything somebody needs to play with others, 2026-12-20: 11,786 bytes**: a room that outlives its line, the two ways
   * between players, the search for a match, the boards and a lockstep session to play in. `network-only` did not move by a
   * byte for it, which is why this has a floor of its own: a game that brings its own server pays for none of it.
   *
   * **12,221 after 4.23.1**: a message too long for the room is refused where it is said, with a sentence saying what to
   * send instead, where the server used to drop it without a word.
   *
   * **12,500 with 4.26.0**: `attend`, which counts somebody whose page is open before they look for a match, and the third
   * number of `Crowd`.
   */
  'network-rooms': 12500,
  /**
   * **The scene editor, 2026-09-03: 10,523 bytes, which is 10.28 KB gzipped, standing alone.**
   *
   * A standalone fixture and not a `core-and-*` one, which is the measurement worth recording: the
   * package imports `Gizmo` as a value and everything else from core as a type, so a bundle of it is
   * 31.8 KB raw against core's 2.79 MB — the renderer is not in it. `createRenderer`,
   * `WebGL2RenderingContext` and every shader string are absent from the output, checked rather than
   * assumed. An editor panel costs a game that opens one about ten kilobytes and costs a game that
   * does not exactly nothing.
   *
   * Most of it is arithmetic and reflection: a tree flatten, a schema walk, a snapshot round trip
   * and a `UiNode` builder. Nothing here touches a shader, so it adds no permutation to the sixteen
   * `flatFrag` already carries at 283.4 KB.
   */
  /* Re-measured 2026-10-01, 1 byte over: drift through its imports, not this package. */
  'editor-only': 10685,
  /*
   * **Measured 2026-08-26 on the commit that created the package**, Track P's CH-0: fifteen
   * elements and their atomic weights, the species registry, the species-by-element matrix,
   * mass-fraction compositions, the conservation reduction, and the sixty-eight-species standard
   * table.
   *
   * **Most of it is the table**, which is the thing to watch. Sixty-eight object literals of
   * formulas and four numbers each is a repetitive corpus and gzip is good at those — 9,202 raw to
   * 2,807 — but it is still the largest single item here, and it is the one a consumer might
   * reasonably want to shake out. The fixture reaches it deliberately for that reason: the day it
   * needs its own entry point, this number is where that shows.
   *
   * The baseline for the rest of Track P. Parcels, the reaction network, the atmosphere field and
   * the transport all land in this package, so each later phase's cost is this figure's growth
   * rather than an estimate.
   */
  /*
   * **Raised 2026-08-26 to 4,836 by CH-1**, +2,029 and 72% — the largest proportional step this
   * entry point will ever take, because it is the second thing in an empty package.
   *
   * What it buys is the state variable: an enthalpy curve per substance whose flat regions are the
   * phase changes, the two binary searches that invert it, a substance registry that builds a curve
   * once and shares it across every parcel made from it, `boilingPoint` against pressure, and the
   * parcel store itself. None of it is a table — the standard species set is still the largest
   * single item here — so this is 2 KB of actual arithmetic and bookkeeping.
   */
  /*
   * **Raised again 2026-08-26 to 6,166 by CH-2's depth stack**, +1,330 and 27.5%: the shell
   * geometry for three shapes, the one-dimensional conduction with its harmonic mean and sub-step
   * estimate, and the shell accessors on the store. The parcel enthalpy column also became strided
   * by `MAX_SHELLS`, which costs runtime memory and not a byte of payload.
   */
  /*
   * **Raised again 2026-08-26 to 9,180 by CH-3's reaction network**, +3,014 and 48.9%: the reaction
   * types and registry with its element-balance check and Hess's-law derivation, the rate
   * tabulation, the substep-and-clamp solver, and the per-shell composition storage on the store.
   *
   * The rate *tables* are not in this figure and never will be — a table is built at registration
   * from an `A` and an `Ea`, so it costs runtime memory (8 KB per reaction at 1,024 knots) and not
   * a byte of payload. That is the whole reason tabulating was affordable.
   */
  /*
   * **Raised again 2026-08-26 to 12,542 by CH-4's atmosphere**, +3,362 and 36.6%: the sparse chunk
   * store and its addressing, the ambient far field, the derived reads a game acts on, the
   * conservative flux transport with buoyancy and connectivity, and the shared reaction localiser.
   *
   * The gas-phase combustion adds almost nothing, because it is **not a second solver** — a cell is
   * handed to the same `reactShell` a shell is. That reuse is worth more than the bytes: two
   * implementations would be two things to keep in step, and the second would be found wrong on
   * the day a reaction behaved differently in the air than in the wood beside it.
   */
  /*
   * **Raised again 2026-08-26 to 14,325 by CH-5's transport**, +1,783 and 14.2%: radiation with its
   * view factors and source ranges, the convective coefficient, the contact set, and the world that
   * runs §13's tick and moves gas between a parcel and the air.
   *
   * The smallest step since CH-0, and the reason is that most of it is arithmetic over things that
   * already existed. Contact conduction is the harmonic mean the shells already use; the gas
   * exchange is a relaxation toward a concentration the field already reports.
   */
  /*
   * **Lowered 2026-08-26 to 14,094 by CH-6's opening reversal**, −231 — the first time this entry
   * point has gone *down*, and worth the note for why.
   *
   * It added reaction gates, a phase-change helper and an enthalpy term in the solver's sub-step
   * estimate. It deleted the whole of `enthalpy.ts`: a 256-knot curve per substance, its builder
   * walking segments and plateaus, and two binary searches to invert it. Replacing a table with the
   * closed form `ΔT = (−A + √(A² + 2Bh)) / B` is smaller as well as more correct, which is not the
   * usual direction for a fix.
   */
  /*
   * **Raised 2026-08-26 to 15,264 by CH-6's criteria**, +1,170 and 8.3%: the five ignition
   * criteria, the four extinction ones, the smoulder test, `ignitionProgress`, and the event buffer
   * with its twenty-one kinds.
   *
   * Small for what it buys, and the reason is that most of it is comparisons. Ignition is five
   * numbers against five thresholds; what made it hard was deciding *which* five and at what
   * resolution to read them, and neither of those costs bytes.
   */
  /*
   * **Raised again 2026-08-26 to 15,508 by the diffusion kinetics kind**, +244: an Arrhenius rate
   * capped by a transport ceiling, combined as a series resistance the way a shell boundary already
   * combines two conductivities. What it buys is out of proportion to what it costs — char that
   * glows for an hour rather than vanishing in a minute, and an ember that brightens when you blow
   * on it.
   */
  /*
   * **Raised again 2026-08-26 to 15,627 by CH-7's `installLibrary`**, +119 — the seam a substance
   * family is installed through, and the only part of CH-7 that lands in the root entry point at
   * all. Everything else it built is behind `library/*`, which is the whole design of the phase.
   */
  /*
   * **Raised again 2026-08-26 to 16,555 by CH-8's readings**, +928 and 5.9%. Not the binding — that
   * lands in `@driftengine/script` and costs this entry point nothing — but the quantities the
   * binding needed and this package did not have: a moisture content on a dry basis, a heat release
   * rate tracked across the reaction step, a phase over a mixture, a char depth, a structural
   * integrity, `wet`/`dry`/`mix`, and on the field a relative humidity with its own tabulated
   * saturation curve.
   *
   * Every one is a real quantity rather than a passthrough, which is why they are here: `host.ts`
   * says a binding is a lookup, and a lookup that computed a dry-basis moisture would be the engine
   * growing a function in the wrong package.
   */
  /*
   * **Raised again 2026-08-26 to 16,809 by CH-9's readings**, +254 — the appearance model on a
   * substance, `volumeShareOf` and `appearanceOf` on a parcel, and `aerosolAt`, `riseAt` and a soot
   * species on the field. `present/` itself is a separate entry point below and costs this one
   * nothing, which is the whole reason it is one.
   */
  /*
   * **Raised again 2026-08-27 to 18,099 by CH-10**, +1,005 and 5.9%: the four level-of-detail tiers
   * with their conserving fold, sleeping with its wake triggers and its round-robin scan, the
   * cadence accrual, and `fingerprintChemistry`.
   *
   * The fold is most of it and it is arithmetic rather than declarations — a proportional
   * redistribution over shells in fractional coordinates, plus a per-shell-count conduction geometry
   * precomputed at registration so `Math.cbrt` stays off the tick. What it buys is that a thousand
   * cold stones cost a bounded scan and that two runs of a world are *asserted* to agree rather than
   * believed to.
   */
  /*
   * **Raised again 2026-08-27 to 18,186 by condensed tar**, +87 and half a percent — and almost none
   * of it is the capability. Twenty-five bytes are the reaction gate learning to taper at its upper
   * end as well as its lower, and the rest is `aerosolAt` summing the liquid-phase species a field
   * carries instead of reading one slot. The species, the dew point and the two reactions are all in
   * `library/organic`, which is where a consumer who does not burn wood declines to pay for them.
   */
  /*
   * **Raised again 2026-08-27 to 18,416, +230**, by the field walking its chunks in **key order**
   * rather than in creation order: a parallel key array, a sorted index list with a binary-search
   * insert, and a sweep in rounds so a chunk created mid-sweep is still swept once and at its
   * canonical position.
   *
   * A quarter of a kilobyte for a determinism fix, and it is the whole reason `fingerprintChemistry`
   * exists: two logs in different chunks, spawned the other way round, left 1,202 cells differing in
   * their last bit after sixty ticks, because every `+=` into the shared deltas landed in a
   * different sequence. None of it reaches the library fixtures, which do not touch the field —
   * every one of the seven measured identical across this change, which is those fixtures saying
   * what they are for.
   */
  'chemistry-only': 18547,

  /*
   * **`present/`, added 2026-08-26 by CH-9, at 19,163 — 2,354 over the model alone.**
   *
   * What it buys is the whole of `§17`: Planck's law tabulated into a glow, the plume correlation
   * into a flame height, the soot-to-aerosol ratio into a smoke colour, char into an albedo, surface
   * water into a roughness, mass into a scale, three audio scalars, and `installChemistry` with its
   * exact matching and its report of what it could not match.
   *
   * **Its own entry point because it is the first thing a consumer without a renderer declines.**
   * A headless server simulating fire wants none of it, and the number here is what that consumer
   * saves. Nothing in it names a core type, so the split costs nothing to maintain.
   */
  'chemistry-present': 20940,

  /*
   * **CH-7's eight fixtures, and they exist to make one sentence a number.**
   *
   * `§2` applies the payload rule to *data*: "a consumer who defines three substances of their own
   * imports none of the libraries and pays for none of them". That is a claim, and a claim about
   * payload that nobody measures becomes wrong the same way a document does.
   *
   * So `chemistry-library-none` **is** that consumer — three hand-written substances and one
   * reaction — and each family fixture does identical work with a family installed instead. The
   * difference is what a family costs, measured rather than estimated:
   *
   * | Family | Cost over `none` | What is in it |
   * |---|---|---|
   * | metal | 637 | 4 reactions, 5 substances, no new species |
   * | mineral | 707 | 2 reactions, 6 substances |
   * | polymer | 736 | 6 reactions, 6 substances |
   * | biological | 853 | 4 cardinal reactions, 4 substances |
   * | fuel | 898 | 12 reactions, 5 substances, **6 new species** |
   * | food | 1,022 | 7 reactions, 7 substances, 1 new species |
   * | organic | 1,153 | 9 reactions, 6 substances, 2 new species |
   *
   * **Re-measured 2026-08-27 after condensed tar**, and it is the clearest reading this table has
   * given. Six of the seven rose by 20 to 25 bytes — the gate taper and the aerosol sum, which every
   * fixture reaches through the solver — and **organic rose by 114**, to 1,279, because the species,
   * the dew point and the condensation pair are its and only its. A consumer burning polystyrene
   * pays twenty bytes for a mechanism they do not use; a consumer burning oak pays for wood smoke.
   * That is the split working, measured on the first capability added since the table was built.
   *
   * | Family | Cost over `none` |
   * |---|---|
   * | metal | 625 |
   * | mineral | 703 |
   * | polymer | 734 |
   * | biological | 845 |
   * | fuel | 926 |
   * | food | 1,062 |
   * | organic | 1,279 |
   *
   * **Re-measured 2026-08-27 after CH-10.** Every row rose by about 1,000 bytes — tiers, sleeping and
   * the fingerprint, which these fixtures reach through the parcel store — and the *differences* held
   * again: organic is 1,165 against 1,156. Two re-measurements now where the baseline moved and the
   * family costs did not, which is what a table of differences is for.
   *
   * **Re-measured 2026-08-26 after CH-9**, and the differences moved for the first time: organic is
   * now 1,156 against 958, because a family now carries an appearance for every substance in it —
   * three colours and a soot yield apiece. That is a real cost of a real capability and it lands
   * where it should, on the families rather than on the model.
   *
   * **Re-measured 2026-08-26 after CH-8.** Every row rose by about 790 bytes — the readings the
   * `drift/chemistry` binding needed, which these fixtures reach through the parcel store — and the
   * *differences* barely moved: organic went from 953 to 958. That is the number this table is
   * about, and it holding steady while the baseline moved is the table working.
   *
   * **Six hundred bytes to a kilobyte and a bit per family**, and the seven together would be about
   * six. That is the number the split was worth: a consumer who wants a campfire imports `organic`
   * and pays 1,153 bytes rather than 6 KB for thirty-three substances they will never spawn.
   *
   * These fixtures deliberately do **not** reach the atmosphere field, the world or radiation, which
   * is why they sit below `chemistry-only` rather than above it. They measure a substance family and
   * the model surface it needs, not the whole engine — and comparing them to each other is what they
   * are for.
   */
  'chemistry-library-none': 11760,
  'chemistry-library-organic': 13040,
  'chemistry-library-food': 12829,
  'chemistry-library-fuel': 12686,
  'chemistry-library-polymer': 12493,
  'chemistry-library-mineral': 12464,
  'chemistry-library-metal': 12379,
  'chemistry-library-biological': 12605,
  /*
   * **`@driftengine/game` as it first ships.** `game-only` is a game read, checked, edited and run with
   * nothing drawn: 57% of its minified text is physics, which it runs on, and 41% is its own tables
   * and rules. `core-and-game-player` is a whole page that plays one, and is mostly the renderer:
   * 348 KB over `core-only`, of which the script compiler and the model readers are fetched only by a
   * game that needs them, and are counted here because this gate builds one file.
   *
   * **Raised before the first release of it, from 83,651 and 1,080,802: people, fights and races.**
   * The data half grew by 30.9 KB gzipped: a person's skeleton and some fifty motions, which a run
   * with nothing drawn needs for how long each lasts, a fight decided from moves, and roads that are
   * measured, levelled under and raced along. The page grew by 63.9 KB, those and what draws them:
   * bodies, clothes, cars, streets and seventeen surfaces made from numbers. What it gives up is that
   * a game with none of them carries them; the player is one program for every folder, so it cannot
   * know before the folder is read. Workers of its own files would be the way to take them out.
   *
   * **And once more, by 5.1 KB, for every option the renderer has being a game's to set** (2026-12-14): sixty settings with
   * the words an editor shows for them, which are data and compress like prose, and what turns them into options. The page
   * grew by 21.5 KB with what draws them: lamps' shadows, panels, photographs of the surroundings, a picture as the sky.
   *
   * **Raised from 119,741, for games played by several**, at 2026-12-14: a seat for each player, one computer that runs a game
   * for the others, a game in step that goes back over what it guessed wrong, and the rooms they meet in. 8.3 KB, in a bundle
   * that a page fetches once; and for a field that says what is heard and seen of each thing that happens.
   *
   * **The page once more, from 1,166,763** (2026-12-14): the finer map of the sun's shadows near the camera, in both shader
   * languages, seven pieces of music written as numbers, seventeen looks of a whole scene, and the screen that asks for a stage.
   *
   * **Raised from 128,080 by 4.7 KB, for a game's own shaders** (2026-12-15): reading a shader's file and its settings, writing
   * it into the program each backend draws with, three samples that teach it, and what puts a picture over the screen or a
   * sky. The translator to WGSL is 789 KB of WebAssembly that is not in it: it is fetched by a page that has a shader to
   * make, and a delivered game carries its shaders made.
   *
   * **Raised from 132,755 by 10.8 KB and the page from 1,202,848 by 48.1 KB** (2026-12-15): the words, faces and touch of a
   * game's menus; animations made by hand, sampled and mixed, a hand or a foot reached for, an animator's states and a
   * skeleton fitted to a model; joints and a body that falls limp, which take the engine's joints and ragdolls into a run;
   * and in the page what draws them: lightning and its thunder, cloth, birds, marks, light on a lake's floor, a model's
   * shapes and a person's skin as skin, with pictures read as TGA, DDS and EXR.
   *
   * **Raised again the same day, from 143,588 by 13.6 KB and the page from 1,250,974 by 61.2 KB**: the rest of the engine
   * reached from a game. In a run, the navigation mesh a mind finds its way over, built from the scene's solid ground,
   * which is most of it; a mind's plan as a behaviour tree; joints, a body that falls limp, and what burns, whose chemistry
   * is not in it because a game fetches it only when it has something to burn. In the page, what draws them: a captured
   * place's splats and their sorter, a world's regions at the detail their distance earns, cloth, birds, marks, lightning
   * and the light on a lake's floor.
   *
   * **Raised again from 157,234 by 5.2 KB** (2026-12-15), the run alone: boats, their hulls and the hull test, a sea that
   * carries what floats and grounds it where a trough uncovers the bottom, what drifts and what it must not drift into, and
   * the water a rowed boat stands on. The page moved by less than its allowance, so its floor stays.
   *
   * **Raised again from 162,445 to 168,401, and the page from 1,312,175 to 1,376,189** (2026-12-20): a game's own screens.
   * In a run it is 5.0 KB of it: the tables of parts and of the theme, their checks, what a press does, and the edits of an
   * editor. On the page it is 38.9 KB over what it was the day before, in one file, as this gate builds it. Split as a
   * bundler splits it, 30.6 KB of that is a file of its own that only a game with a screen fetches, or one whose HUD the
   * engine draws, and what every game waits for first went from 945,992 to 954,180. The rest of both raises is what the
   * people and the first picture of the same release added under the old floors.
   */
  /*
   * Raised from 170,099 by 9,050 on 2026-12-22, 1,185 of it there at 4.26.0 already. The rest: the limits of a person's joints and of a model's, a body that falls within them, and what an animation says
   * rests, with the physics and the animation under them.
   */
  'game-only': 191_394,
  /*
   * Raised 2026-12-20 by 11.1 KB, measured before and after: every page that plays a game keeps its people alive. Half of it is
   * what `core-and-animation` grew by, and the rest is what a game says of a body and the place of one that was put somewhere.
   *
   * Raised again the same day from 1,387,328, by 34.0 KB: 19.5 are the renderer's relief, mirrors and pictures, with what
   * picks which of a scene's flat things are worth a mirror, and the rest had gathered under the floor with the people.
   */
  /*
   * Raised from 1,452,435 by 67,507 on 2026-12-22. 38,445 of it was there at 4.26.0, under the old floor from the releases between. The 29,062 of this
   * one are a person's body kept to its joints and out of itself, which is 22 KB of it as `core-and-body` counts it, and a ragdoll within them.
   */
  /*
   * Raised from 1,519,942 by 75,950 on 2026-12-23. 42,288 of it was there at 4.27.1, under the old floor. The 33,662 of this release are coats and skirts
   * that hang: the garment's solver on the device and on the CPU, what is found round it, and the sheet that is laid through it. This gate builds one
   * file. Split as Vite splits it 18.7 KB of that is a file of its own, which only a game with a coat that hangs fetches, and what every game waits
   * for first went from 619,881 to 632,314.
   */
  'core-and-game-player': 1_848_054,
};

/** The data of the real people of `@driftengine/game`, gzipped as it is served. See `size-gate.test.mjs`. */
export const PEOPLE = 2913799;

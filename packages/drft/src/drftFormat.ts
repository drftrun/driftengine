/**
 * The `.drft` container: constants, layout and the compatibility rules.
 *
 * Shared by the reader and the writer so the two cannot disagree about a byte. Everything
 * here is a fact about the format rather than about either side of it — if a number lives
 * in this file, changing it changes the format.
 *
 * See docs/FORMAT.md for the specification this implements and the reasoning behind it.
 */

/** `DRFT`, little-endian, as a u32. The first four bytes of every file. */
export const DRFT_MAGIC = 0x54465244;

/**
 * The generation of the layout. Bumped only when a byte changes meaning.
 *
 * A file whose major exceeds the reader's is refused — that is the one direction
 * compatibility is allowed to fail, and it fails loudly rather than by misreading.
 */
export const DRFT_VERSION_MAJOR = 1;

/**
 * Additive revisions within a generation: new optional chunks, new attribute bits, new
 * enum values with a defined fallback. Never a changed meaning.
 */
export const DRFT_VERSION_MINOR = 33;

/** Bytes before the chunk table. */
export const HEADER_BYTES = 32;
/** Bytes per chunk table entry. */
export const CHUNK_ENTRY_BYTES = 16;

/**
 * Everything is 4-byte aligned so a reader can build a `Float32Array` view straight over
 * the fetched buffer. A typed array cannot start at an arbitrary offset, so alignment is
 * not tidiness here — it is the entire reason this format exists rather than glTF.
 */
export const ALIGNMENT = 4;

/** Round up to the next aligned boundary. */
export function align(value: number): number {
  return (value + (ALIGNMENT - 1)) & ~(ALIGNMENT - 1);
}

/** A four-character code as a u32, so chunk identity is one integer compare. */
export function fourCC(code: string): number {
  if (code.length !== 4) throw new Error(`drft: a FourCC is four characters, got "${code}"`);
  return (
    (code.charCodeAt(0) & 0xff) |
    ((code.charCodeAt(1) & 0xff) << 8) |
    ((code.charCodeAt(2) & 0xff) << 16) |
    ((code.charCodeAt(3) & 0xff) << 24)
  );
}

/** Back to text, for error messages that name what was not understood. */
export function fourCCName(code: number): string {
  return String.fromCharCode(
    code & 0xff,
    (code >> 8) & 0xff,
    (code >> 16) & 0xff,
    (code >> 24) & 0xff,
  );
}

export const CHUNK_HEAD = fourCC('HEAD');
export const CHUNK_MESH = fourCC('MESH');
/**
 * The asset's own hierarchy: parent index, TRS, mesh index and name. Optional.
 *
 * **Specified in v1 and implemented in 1.6**, which is worth stating rather than quietly fixing.
 * This constant and its `KNOWN_CHUNKS` entry have existed since the format did, and docs/FORMAT.md
 * §4.3 described the payload — while no writer emitted one and no reader consumed one, for the
 * whole of v1. Rigid TRS animation is the first thing that needs a hierarchy, so the chunk is
 * finally built, and to the layout §4.3 already promised rather than to a new one.
 */
export const CHUNK_NODE = fourCC('NODE');
export const CHUNK_MATL = fourCC('MATL');
export const CHUNK_TEXS = fourCC('TEXS');
/**
 * Baked colliders: a set of convex hulls, as the points whose hulls they are.
 *
 * **Claimed in v1 and defined in 1.12.** The code and the `KNOWN_CHUNKS` entry existed from the
 * start while no writer emitted one and no reader consumed one — the same history `CHUNK_NODE` and
 * `CHUNK_ANIM` had. `drftColliders.ts` carries the payload and the reason it is points rather than
 * shapes.
 */
export const CHUNK_COLL = fourCC('COLL');
/**
 * A discrete level of detail, as a **complete nested `.drft`**. Added at 1.9.
 *
 * **Not `LODM`, and the difference is what the chunk exists for.** `LODM` is one merged,
 * material-less outline standing in for a whole asset while it loads. A discrete level is a whole
 * model in its own right — its own meshes, its own materials, its own hierarchy — which is what a
 * source that ships four hand-authored levels actually has, and folding one into `LODM` would
 * merge its parts into a single mesh and discard every material it carries.
 *
 * **A nested file rather than appended arrays, and that is what keeps it additive.** `MATL` is
 * parallel to `MESH` by ordinal and `NODE.mesh` indexes `MESH`, so appending another level's
 * meshes to the same arrays would leave an older reader drawing every level at once, on top of
 * itself. Nesting means an older reader skips one unknown chunk under §4.4 rule 2 and opens the
 * file as the full-detail model it also is, which is the degradation that rule promises.
 *
 * Read as bytes rather than parsed, so a consumer pays only for a level it decides to use.
 */
export const CHUNK_LODF = fourCC('LODF');
export const CHUNK_LITE = fourCC('LITE');
/**
 * A coarse whole-asset level of detail, added in 1.2. Its payload is a `MESH` payload.
 *
 * **A chunk of its own rather than a level field inside `MESH`**, which is what §4.6 of
 * docs/FORMAT.md proposed and is the one part of that design that could not stand. Three
 * things break if a coarse level arrives as a `MESH`, and every one of them is silent:
 *
 * - `MESH` is a *required* chunk kind, so rule 2's protection does not apply. A 1.1 reader
 *   would draw the coarse level as a real part, on top of the model it stands for.
 * - `MATL` pairs with `MESH` **by ordinal** and both sides refuse a count mismatch, so a
 *   file with one extra `MESH` either fails to open or shifts every material by one.
 * - The manifest counts `MESH` chunks, so "142 of 187 parts" would gain a part that is not
 *   one.
 *
 * Optional and skipped in silence, which is rule 2 doing exactly its job: a 1.1 reader opens
 * a 1.2 file as the model without its outline, and the outline is not something a reader that
 * has never heard of it should draw. The table's `index` is the **level ordinal, coarsest
 * first**, which is the same "ordinal within a FourCC" every other chunk kind uses.
 */
export const CHUNK_LODM = fourCC('LODM');

/**
 * One block of a Gaussian splat capture, added in 1.5. Optional, and there are usually several.
 *
 * **Several chunks rather than one, and that is the whole point of putting splats in this
 * container at all.** A chunk is reported when its last byte lands, so a single chunk holding a
 * million splats arrives all at once and streaming buys nothing. Split into blocks whose contents
 * are interleaved across the *whole* capture — see `coarseFirst.ts` — the first block that lands
 * is a complete sparse capture rather than a finished corner of one, and the load opens on a
 * recognisable place that densifies. The table's `index` is the block ordinal.
 *
 * Optional, so rule 2 of docs/FORMAT.md §4.4 applies exactly as it does to `LODM`: a 1.4 reader
 * skips every block in silence and opens the file as whatever else it holds. That is the right
 * degradation — a reader that has never heard of a splat cannot draw one, and a capture is not a
 * mesh it could approximate.
 *
 * **The payload is opaque to this format.** Its per-splat record is `wordsPerSplat` `u32`s whose
 * meaning belongs to whoever packed them, which is `@driftengine/splats`. That keeps the container
 * free of the shader's texel layout and lets a later minor version widen the record — for
 * spherical harmonics, say — without this file learning anything new.
 */
export const CHUNK_SPLT = fourCC('SPLT');

/**
 * A skin: joints, their parents and their inverse bind matrices. Optional, added in 1.6.
 *
 * Written **parents-first**, and the reader refuses any other order. A palette is resolved in
 * index order and reads each joint's parent as it goes, so a nearly-sorted rig is wrong in one
 * limb — which reads as a bad animation rather than as a bad file. The importer is the layer that
 * sorts, because it is also the one that can remap every index naming a joint.
 */
export const CHUNK_SKIN = fourCC('SKIN');

/**
 * One animation clip. Optional, one chunk per clip, added in 1.6.
 *
 * **This FourCC was claimed and undefined for the whole of v1** — docs/FORMAT.md §4.3 listed it as
 * "Reserved. Not in v1", and §4.4's own example of a free additive change was "a v1.4 file carrying
 * `ANIM` opens in a v1.0 reader as a v1.0 file would". That example stops being hypothetical here,
 * and it holds: the chunk is optional, so rule 2 skips it in silence.
 *
 * The table's `index` is the clip ordinal, which is the same "ordinal within a FourCC" every other
 * repeated chunk kind uses.
 */
export const CHUNK_ANIM = fourCC('ANIM');

/**
 * One mesh's morph target deltas. Optional, one chunk per mesh that has any, added in 1.7.
 *
 * **A chunk of its own rather than more attribute bits in `MESH`**, and the reason is the one
 * `CHUNK_LODM` gives about not being a `MESH`: an attribute covers every vertex once, and morph
 * deltas cover every vertex once *per target*. There is no attribute bit that can express a length
 * that scales with a count stored elsewhere, and a reader that guessed would read the wrong number
 * of floats and hand back geometry rather than fail.
 *
 * The table's `index` is the **mesh ordinal** it belongs to, which is how a reader pairs them — the
 * same "ordinal within a FourCC" `MATL` uses, except that `MATL` pairs by position and this pairs
 * by an index a mesh may not have. A mesh with no targets simply has no chunk.
 */
export const CHUNK_MORP = fourCC('MORP');

/**
 * What a mesh's morph targets are called. Optional, one chunk a mesh that names them, added in 1.26.
 *
 * Apart from `MORP` rather than at the end of it, because a reader of 1.7 reads every float after `MORP`'s header as a
 * delta and would take names for geometry; this one it skips by its length. Pairs by the mesh ordinal in its payload, as
 * `MORP` does. See `buildMorphNames` for the layout.
 */
export const CHUNK_MNAM = fourCC('MNAM');

/**
 * How far one mesh's morph targets turn its normals, and which of them go round something. Optional both, one a mesh that has any, ahead of
 * its mesh as `MORP` is. See `drftMorph.ts`. Added in 1.30.
 */
export const CHUNK_MNRM = fourCC('MNRM');
export const CHUNK_MARC = fourCC('MARC');

/**
 * Which substance each material is made of. Optional, one chunk per file, added in 1.8.
 *
 * **`§16` of the chemistry design, and it exists so there is no code between an artist and a fire**:
 * the baker reads `extras.substance` off a glTF material and writes it here, and a consumer hands
 * the ids to `installChemistry().match`. Labelling the oak in Blender is the whole of what a
 * consumer does to make a log burn like oak.
 *
 * **One chunk for the file, pairing by an ordinal in the payload.** `CHUNK_MORP`'s note records why:
 * the table's `index` is the ordinal within a FourCC, so a file where only the fourth material is
 * labelled would carry a chunk at index 0 and a reader pairing by it would set the wrong material on
 * fire. See `drftSubs.ts` for the layout.
 */
export const CHUNK_SUBS = fourCC('SUBS');

/**
 * `MSHL`: a mesh's clusters and the level-of-detail graph over them.
 *
 * Additive, and additive is what keeps the freeze in `FORMAT.md` intact: a reader that does not
 * know this code skips it by its length and loses only the GPU-driven path, which is the one thing
 * it could not have drawn anyway.
 */
export const CHUNK_MSHL = fourCC('MSHL');

/**
 * `DTEX`: a material as a decode program over a latent, rather than as pictures.
 *
 * Additive on the same terms as `MSHL`: a reader that does not know this code skips it by its
 * length and loses only the material, which it had no way to decode. See `dtex.ts` for the layout
 * and for why the chunk validates containment rather than meaning.
 */
export const CHUNK_DTEX = fourCC('DTEX');

/**
 * `SDFV`: an object's signed distance field, for tracing indirect light through it.
 *
 * Additive on the same terms as `MSHL` and `DTEX`: a reader that does not know this code skips it
 * by its length and loses only indirect light, which it had no way to trace anyway. See `sdfv.ts`
 * for the layout, and for why it carries no version of its own.
 */
export const CHUNK_SDFV = fourCC('SDFV');

/**
 * `NNET`: the weights of the small networks the engine evaluates, found by role.
 *
 * Additive on the same terms as `SDFV`: a reader that does not know this code skips it by its
 * length and loses only the networks, which it had nothing to evaluate them with. See `nnet.ts`.
 */
export const CHUNK_NNET = fourCC('NNET');

/**
 * `NGRF`: a network as a graph of operators and its tensors, found by role — the form a transformer
 * takes, which `NNET`'s perceptron table cannot. Additive on the same terms. See `ngrf.ts`.
 */
export const CHUNK_NGRF = fourCC('NGRF');

/**
 * `NAVM`: a polygon mesh a character can walk, with the placement it was built at.
 *
 * Additive on the same terms as `DTEX`: a reader that does not know this code skips it by its
 * length and loses only the navigation, which it had nothing to walk with. See `navm.ts` for the
 * layout, and for why the placement travels inside the chunk rather than beside it.
 */
export const CHUNK_NAVM = fourCC('NAVM');

/**
 * `ENTS`: the things in a scene, as the entity model wrote them.
 *
 * Additive on the same terms. See `ents.ts` for the layout, and for why a chunk in a binary
 * container holds text.
 */
export const CHUNK_ENTS = fourCC('ENTS');

/**
 * Meshes drawn many times, one matrix a copy. **Required**: see `drftInstances.ts` for why a reader
 * that skipped it would be worse than one that refused. Added in 1.18.
 */
export const CHUNK_INST = fourCC('INST');

/**
 * A mesh in the bytes its data needs: constants, 16-bit ranges and octahedral directions, decoded on
 * read into the `MeshData` a `MESH` gives. **Required**, and counted as a mesh in every ordinal.
 * See `drftQuantised.ts`. Added in 1.18.
 */
export const CHUNK_MSHQ = fourCC('MSHQ');

/**
 * One region of a streamed world: its levels of detail as mesh ordinals, its prop groups, its
 * occluders and its collision. **Required**, one chunk per region, written just ahead of the meshes
 * it introduces; see `drftRegions.ts`. Added in 1.21.
 */
export const CHUNK_REGN = fourCC('REGN');

/**
 * A world's fixed lights summed offline into one dense volume. Optional: a reader that skips it
 * loses the glow of every light past the ones it shades exactly. See `drftLightVolume.ts`. Added in
 * 1.22.
 */
export const CHUNK_LVOL = fourCC('LVOL');

/**
 * What an author wrote on the nodes: names and values `NODE` has no field for. Optional, and written
 * ahead of `NODE`, so a streaming reader hands a node over with what is written on it. See
 * `buildNodeProps`. Added in 1.25.
 */
export const CHUNK_PROP = fourCC('PROP');

/**
 * The meshes that are pieces of a kit, drawn only as copies inside assembled meshes. **Required**,
 * and written ahead of the geometry; see `drftAssembly.ts`. Added in 1.23.
 */
export const CHUNK_KITS = fourCC('KITS');

/**
 * A mesh carried as painted copies of kit pieces, expanded on read into the `MeshData` a `MESH`
 * gives. **Required**, and counted as a mesh in every ordinal. See `drftAssembly.ts`. Added in 1.23.
 */
export const CHUNK_MSHC = fourCC('MSHC');

/**
 * An `MSHQ`, a `MORP` and an `ANIM` carried packed, each unpacked on read into the chunk it stands for.
 * `MSHP` is **required** and counted as a mesh in every ordinal, as `MSHQ` is; the other two are optional, as
 * theirs are. See `drftPacked.ts`. Added in 1.27.
 */
export const CHUNK_MSHP = fourCC('MSHP');
export const CHUNK_MRPP = fourCC('MRPP');
/** An `MNRM` carried packed. Optional as that is: a reader before 1.32 leaves it and works the turns out. */
export const CHUNK_MNRP = fourCC('MNRP');
export const CHUNK_ANMP = fourCC('ANMP');

/**
 * One page of baked light. **Required**: without it a level is nearly black, which is wrong and not merely less. Written just
 * ahead of the first mesh that wears it. See `drftLightPage.ts`. Added in 1.31.
 */
export const CHUNK_LMAP = fourCC('LMAP');
/** Which mesh wears which page, and where on it. **Required**, one a file, ahead of the geometry. See `drftLightBinds.ts`. Added in 1.31. */
export const CHUNK_LMBD = fourCC('LMBD');
/** The light at places in the air. Optional. See `drftLightSamples.ts`. Added in 1.31. */
export const CHUNK_LPRB = fourCC('LPRB');
/**
 * A mesh that casts a shadow and is not drawn: a flag word, then an `MSHQ` payload. Optional, and a chunk of its own rather than
 * a flag on `MESH`, since a reader that ignored the flag would draw it. Bit 0 of the word is a thin part, a rod or a cord, that
 * is worth its triangles only where shadows are fine. `SHDP` is the same packed. Added in 1.31.
 */
export const CHUNK_SHDW = fourCC('SHDW');
export const CHUNK_SHDP = fourCC('SHDP');
/** Skin and hair, by material. Optional. See `drftShade.ts`. Added in 1.31. */
export const CHUNK_SHDE = fourCC('SHDE');
/** A game's own numbers or words, by name; `DATP` is one packed. Optional. See `drftData.ts`. Added in 1.31. */
export const CHUNK_DATA = fourCC('DATA');
export const CHUNK_DATP = fourCC('DATP');
/**
 * What opens a sealed file: **required**, and the first chunk of one, so a reader that cannot open it refuses it by name. See
 * `seal.ts`. Added in 1.31.
 */
export const CHUNK_SEAL = fourCC('SEAL');

/**
 * How far one skin's joints go and which go along with others. Optional, one per skin that has any, ahead of its `SKIN`. See
 * `drftLimits.ts`. Added in 1.28.
 */
export const CHUNK_LIMT = fourCC('LIMT');

/**
 * One skin's body as something solid, ahead of its `SKIN`, and what rests on a body in one clip, ahead of its `ANIM`. Both optional. See
 * `drftTouch.ts`. Added in 1.29.
 */
export const CHUNK_SOLD = fourCC('SOLD');
export const CHUNK_RSTS = fourCC('RSTS');

/** Whether a chunk is a mesh in the ordinal sequence: plain, quantised, packed or assembled. */
export function isMeshChunk(code: number): boolean {
  return code === CHUNK_MESH || code === CHUNK_MSHQ || code === CHUNK_MSHP || code === CHUNK_MSHC;
}

/** Bytes before the records in a `SPLT` payload. See `DrftSplatBlock` for the fields. */
export const SPLAT_BLOCK_PREFIX = 40;

/**
 * Chunks this reader understands.
 *
 * The set matters because of rule 3 in docs/FORMAT.md §4.4: a *required* chunk that is not in
 * here is a refusal. An optional one is skipped in silence, which is what makes adding a
 * chunk in a minor version free.
 */
export const KNOWN_CHUNKS: ReadonlySet<number> = new Set([
  CHUNK_HEAD,
  CHUNK_MESH,
  CHUNK_NODE,
  CHUNK_MATL,
  CHUNK_TEXS,
  CHUNK_COLL,
  CHUNK_LITE,
  CHUNK_LODM,
  CHUNK_LODF,
  CHUNK_SPLT,
  CHUNK_SKIN,
  CHUNK_LIMT,
  CHUNK_SOLD,
  CHUNK_RSTS,
  CHUNK_ANIM,
  CHUNK_MORP,
  CHUNK_MNAM,
  CHUNK_MNRM,
  CHUNK_MARC,
  CHUNK_SUBS,
  CHUNK_MSHL,
  CHUNK_DTEX,
  CHUNK_SDFV,
  CHUNK_NNET,
  CHUNK_NGRF,
  CHUNK_NAVM,
  CHUNK_ENTS,
  CHUNK_INST,
  CHUNK_MSHQ,
  CHUNK_REGN,
  CHUNK_LVOL,
  CHUNK_PROP,
  CHUNK_KITS,
  CHUNK_MSHC,
  CHUNK_MSHP,
  CHUNK_MRPP,
  CHUNK_MNRP,
  CHUNK_ANMP,
  CHUNK_LMAP,
  CHUNK_LMBD,
  CHUNK_LPRB,
  CHUNK_SHDW,
  CHUNK_SHDP,
  CHUNK_SHDE,
  CHUNK_DATA,
  CHUNK_DATP,
  CHUNK_SEAL,
]);

/** Chunk flags. */
export const CHUNK_REQUIRED = 1 << 0;
/** The bytes of this one are sealed: see `seal.ts`. A file that has any begins with a `SEAL`, which an older reader refuses. */
export const CHUNK_SEALED = 1 << 1;

/** File flags. Bit 0 is set on every file this engine writes. */
export const FLAG_LITTLE_ENDIAN = 1 << 0;

/**
 * Which optional attributes a `MESH` chunk carries.
 *
 * Positions, normals, colours and emissive are mandatory — every `MeshData` has them —
 * so they take no bit. The four optional arrays do, in the order they appear in the
 * payload, and the order is frozen: a new attribute takes the next free bit and appends
 * to the payload, which is why an older reader can stop at the bits it knows.
 */
export const ATTR_SPECULAR = 1 << 0;
export const ATTR_UVS = 1 << 1;
export const ATTR_EMISSIVE_COLOR = 1 << 2;
export const ATTR_ROUGHNESS = 1 << 3;
/**
 * Added in 1.1, and the worked example of why the order is frozen rather than tidy.
 *
 * It takes the next free bit and appends to the end of the payload, so a 1.0 reader meets
 * exactly the arrays it knows in exactly the places it expects them and stops before this
 * one. The asset then draws without grain, which is what a reader that has never heard of
 * grain should produce. Inserting it beside `roughness`, where it belongs conceptually,
 * would have shifted every array after it and repainted the model with no error raised.
 */
export const ATTR_GRAIN = 1 << 4;
/**
 * Added in 1.3, and it is the same story as `grain` one bit along.
 *
 * `MeshData.relief` and `MeshBuilder.setRelief` shipped in engine 0.23.0 and the container was
 * never taught the bit, so a mesh carrying microscopic relief went through `writeDrft` and came
 * back without it. Everything else survived, which is what made it invisible: a round trip gave
 * the right shape with its surface texture gone, and that reads as a lighting problem rather
 * than as a format dropping an array. Found from outside by a test that writes every optional
 * attribute and reports *all* the losses rather than the first.
 *
 * Next free bit and appended last, for the reason spelled out above: a 1.2 reader meets the
 * arrays it knows where it expects them, stops before this one, and draws the asset smooth,
 * which is what a reader that has never heard of relief should produce.
 */
export const ATTR_RELIEF = 1 << 5;
/**
 * Added in 1.4, and the first optional attribute wider than three floats a vertex.
 *
 * A tangent frame: `xyz` running with u, and the bitangent's handedness in `w`. Four floats
 * rather than three because a UV layout can mirror, and a bitangent computed without the sign
 * lights one side of a model inside out. See `generateTangents` for the derivation.
 *
 * Next free bit, appended last, exactly as `grain` and `relief` each explain at length: a 1.3
 * reader meets the six arrays it knows in the six places it expects them, stops before this one,
 * and draws the asset with no tangent frame — which is what a reader that has never heard of
 * tangents should produce, and which is precisely what today's shaders do with one.
 */
export const ATTR_TANGENT = 1 << 6;
/**
 * Added in 1.11, and it is `relief` again with more at stake.
 *
 * **Which joints move a vertex, four of them, as indices into a skinning palette.** `MeshData`
 * declared `joints` and `weights` from the day skinning shipped and `validateMeshData` checked
 * both — four floats a vertex, and neither present without the other — and this format wrote
 * neither, because `buildMesh` listed the six optional arrays it knew and there was no bit to
 * list. The `SKIN` chunk beside it was correct the whole time, so a file carried a skeleton, its
 * bind pose and its clips, pointing at vertices that recorded no influence on any of them.
 *
 * **The failure was silent, which is what makes it the worse kind.** A baker handed the writer a
 * correctly-validated skinned mesh, got no error, and produced a file nothing could skin — and
 * `Mesh.isSkinned` reads `data.joints`, so what came back drew in bind pose for ever. Confine
 * wrote its own binary for one human body rather than use this, about seventy lines across a
 * baker and a loader, and that is the cost this closes.
 *
 * Two bits rather than one, because they are two arrays in the payload and the frozen order is a
 * property of arrays. They are still both-or-neither: `validateMeshData` refuses one without the
 * other on the way out and again on the way in, so the pair cannot half-arrive.
 *
 * Next free bits, appended last, for the reason `grain`, `relief` and `tangents` each spell out:
 * a 1.10 reader meets the seven arrays it knows in the seven places it expects them, stops before
 * these, and draws the asset in bind pose — which is what a reader that has never heard of
 * skinning should produce.
 */
export const ATTR_JOINTS = 1 << 7;
/** How much each of `ATTR_JOINTS`' four influences moves the vertex. See it for the whole story. */
export const ATTR_WEIGHTS = 1 << 8;

/**
 * Added in 1.20: which image of a texture array each vertex's face wears. See `MeshData.layers`.
 *
 * Next free bit, appended last, for the reason `grain` gives at length: a 1.19 reader meets the
 * arrays it knows where it expects them, stops before this one, and draws every face at layer 0 —
 * the first image of the array, which is what a reader that has never heard of layers should
 * produce.
 */
export const ATTR_LAYERS = 1 << 9;

/**
 * Added in 1.23: `MeshData.channel`, four floats a vertex — sway, sky, opacity, and a spare lane.
 *
 * **The writer dropped it without a word until then**, which is the silent kind of missing: a tree
 * baked with its sway came back still, and nothing said the lane had not been written. Next free
 * bit, appended last, so a 1.22 reader meets every array it knows where it expects them, stops
 * before this one, and draws the mesh planted, sunlit and opaque — the absent lane's own meaning.
 */
export const ATTR_CHANNEL = 1 << 10;

/**
 * Added in 1.24: a vertex's fifth to eighth influences, which joints and how much. See
 * `MeshData.joints2`.
 *
 * Two bits for two arrays, both-or-neither like the first pair, and neither without the first pair.
 * Appended after the channel, as every attribute since 1.20 has been, and that has a consequence
 * worth stating rather than implying: indices follow the last array, so **a 1.23 reader does not
 * skip these** — it reads their floats where it expects indices, finds indices far past the vertex
 * count, and refuses the mesh by name. A loud refusal rather than a mesh drawn with four of its
 * eight influences, which is the same answer `layers` and the channel give an older reader.
 */
export const ATTR_JOINTS2 = 1 << 11;
/** How much each of `ATTR_JOINTS2`' four influences moves the vertex. */
export const ATTR_WEIGHTS2 = 1 << 12;

/**
 * Added in 1.31: where on its page of baked light a vertex is, two floats a vertex. See `MeshData.lightmapUvs`.
 *
 * Until then a mesh that had them was written without them and nothing said so, and the level came back unlit. Appended
 * last like every attribute since 1.20, with the same consequence: a 1.30 reader takes them for indices and refuses the mesh.
 */
export const ATTR_LIGHTMAP_UVS = 1 << 13;

/** Everything this version defines, so a reader can spot bits from a later writer. */
export const ATTR_KNOWN =
  ATTR_SPECULAR |
  ATTR_UVS |
  ATTR_EMISSIVE_COLOR |
  ATTR_ROUGHNESS |
  ATTR_GRAIN |
  ATTR_RELIEF |
  ATTR_TANGENT |
  ATTR_JOINTS |
  ATTR_WEIGHTS |
  ATTR_LAYERS |
  ATTR_CHANNEL |
  ATTR_JOINTS2 |
  ATTR_WEIGHTS2 |
  ATTR_LIGHTMAP_UVS;

/**
 * How a `TEXS` payload is encoded.
 *
 * The compressed three are decoded by `createImageBitmap`, which every target browser has,
 * so carrying them costs no dependency and no decoder of ours. `RAW` is uncompressed RGBA8
 * for generated data and tests. `KTX2` is reserved rather than defined: it is the right
 * long-term answer and it needs a transcoder of some 200 KB, so it becomes an additive
 * minor version once a game needs it rather than a cost every asset pays now.
 */
export const CODEC_PNG = 1;
export const CODEC_JPEG = 2;
export const CODEC_WEBP = 3;
export const CODEC_RAW = 4;

/**
 * Added in 1.24: block-compressed images, kept as the blocks they were authored in.
 *
 * **Uploaded as they are where the device can sample them**, so a texture authored as BC7 costs a
 * byte a texel on the GPU rather than four, and the mip chain the author built rather than one the
 * engine generates. Where the device cannot — most phones, which sample ASTC and ETC2 instead — the
 * loader decodes them to RGBA, which is the cost every texture paid before this. The payload — block
 * format, colour space and the stored mip chain — is `drftBc.ts`'s.
 */
export const CODEC_BC = 5;

/**
 * The block formats a `CODEC_BC` payload may hold: what one 4x4 block of texels encodes.
 *
 * BC1 is colour with punch-through alpha in eight bytes; BC2 and BC3 colour with explicit and
 * interpolated alpha in sixteen; BC4 one channel and BC5 two (a normal map) in eight and sixteen;
 * BC7 colour and alpha in sixteen, with eight modes chosen per block. BC6H, signed BC4/BC5 and the
 * other families are not among them: an HDR or signed texture is a different contract, refused by
 * name rather than mis-decoded.
 */
export type BcFormat = 'bc1' | 'bc2' | 'bc3' | 'bc4' | 'bc5' | 'bc7';

/** Bytes per 4x4 block of each format. */
export const BC_BLOCK_BYTES: Readonly<Record<BcFormat, number>> = Object.freeze({
  bc1: 8,
  bc2: 16,
  bc3: 16,
  bc4: 8,
  bc5: 16,
  bc7: 16,
});

/** What a codec is called, for a message naming what was not understood. */
export function codecName(codec: number): string {
  return codec === CODEC_PNG
    ? 'PNG'
    : codec === CODEC_JPEG
      ? 'JPEG'
      : codec === CODEC_WEBP
        ? 'WEBP'
        : codec === CODEC_RAW
          ? 'RAW'
          : codec === CODEC_BC
            ? 'BC'
            : `codec ${codec}`;
}

/**
 * A capture, as the writer is handed it.
 *
 * **`positions` is read and never stored**, which is the one surprising field here. The writer
 * needs them to decide the coarse-first block layout, and the reader gets them back out of the
 * records — so writing them a second time would be twelve bytes a splat of duplicate in the one
 * place this format is trying hardest to be small.
 */
export interface DrftSplats {
  readonly count: number;
  /** Three per splat, in the capture's own space. Read for layout only. */
  readonly positions: Float32Array;
  /** `wordsPerSplat` `u32`s per splat, in `count` order. Opaque here. */
  readonly records: Uint32Array;
  readonly wordsPerSplat: number;
  readonly boundsMin: Float32Array;
  readonly boundsMax: Float32Array;
  /** Coefficients the source carried and the packer did not read. Carried as a number. */
  readonly sphericalHarmonics?: number;
  /**
   * How many blocks to split the capture into, or absent for a size this writer chooses.
   *
   * More blocks means a capture that opens sooner and a longer chunk table; each entry is
   * sixteen bytes, so even thirty-two blocks is half a kilobyte against megabytes of records.
   */
  readonly blocks?: number;
}

/**
 * One block of a capture, as the reader hands it back.
 *
 * Every block repeats the whole capture's count and bounds, which is twenty-eight bytes each and
 * makes a block self-describing: a consumer that has only the first one can size its buffers and
 * cull against the final extent, rather than waiting for a manifest it may already have passed.
 */
export interface DrftSplatBlock {
  /** Splats in this block. */
  readonly count: number;
  /** Splats in the whole capture, so a reader allocates once from the first block it meets. */
  readonly totalCount: number;
  readonly wordsPerSplat: number;
  readonly sphericalHarmonics: number;
  /** The whole capture's extent, not this block's. */
  readonly boundsMin: Float32Array;
  readonly boundsMax: Float32Array;
  /** A view over the file's own bytes: `wordsPerSplat * count` words, no copy. */
  readonly records: Uint32Array;
}

/**
 * One surface, stored once per mesh rather than once per vertex.
 *
 * Parallel to the `MESH` chunks by ordinal: material *n* describes mesh *n*. A parallel
 * array rather than a field inside `MESH` because a material is small and a mesh is
 * megabytes, and the loader wants every material before it uploads anything, so it can
 * create each texture once and share it between the meshes that name it.
 */
export interface DrftMaterial {
  /**
   * What the source called this surface. Diagnostic, and more than diagnostic.
   *
   * A bought asset frequently carries **no material data worth the name** and yet names its
   * materials perfectly well: the one this format was built against stores every surface as
   * the same default grey with no transparency, while calling them `body`, `glass`,
   * `chrome`, `tire_mat5` and `calipers`. The name is then the only thing in the file that
   * says what a surface *is*, so it is carried rather than discarded, and a scene can dress
   * an import without editing the import.
   */
  readonly name: string;
  /**
   * What the source called this surface's colour. **Nothing draws it**: a mesh's `colors` hold it already, multiplied in by
   * every reader, and a file written by hand has to do the same or its surface is white. It is here for whoever exports or
   * repaints, who has to tell the surface's colour from the shades on it.
   */
  readonly color: readonly [number, number, number];
  readonly specular: number;
  readonly roughness: number;
  readonly emissive: number;
  readonly emissiveColor: readonly [number, number, number];
  /** 1 is opaque. Below 1 the surface blends, and the loader draws it after the solid ones. */
  readonly opacity: number;
  /** Index into the asset's textures for the colour map, or -1 for an untextured surface. */
  readonly albedo: number;
  /**
   * Index into the asset's textures for the surface-space normal map, or -1 for none.
   *
   * **Written by any baker that can derive it, and bound by nothing yet.** Normal maps ship in the
   * renderer; carrying one through the container is the plan after ORM's. The field is defined
   * here rather than appended later so that all four indices cost the format one minor version
   * instead of three — see `MATERIAL_INDICES`.
   */
  readonly normalMap: number;
  /** Occlusion in R, roughness in G, metallic in B, or -1 for none. glTF's packing. */
  readonly ormMap: number;
  /** Index into the asset's textures for the emissive map, or -1. Written, not yet bound. */
  readonly emissiveMap: number;
  /**
   * glTF's `roughnessFactor` where an `ormMap` supplies the roughness, and 1 where it does not.
   *
   * **A factor that multiplies a texture is not a value**, which is the mistake this pair exists
   * to stop repeating. `roughness` and `specular` above are the scalars a material states when it
   * has no map; these are what the same numbers mean when it has one.
   */
  readonly roughnessScale: number;
  /** glTF's `metallicFactor` where an `ormMap` supplies the metallic, and 1 where it does not. */
  readonly metallicScale: number;
  /**
   * glTF's `occlusionTexture.strength`, or **0** where nothing establishes that the ORM map's R
   * channel holds occlusion at all.
   *
   * glTF assigns G and B of a `metallicRoughnessTexture` and says nothing about R, so occlusion is
   * only there when `occlusionTexture` names the same image — which is what the ORM convention is.
   * Anywhere else this is 0, because reading R would be reading whatever the exporter left.
   */
  readonly occlusionStrength: number;
  /**
   * How much of the environment this surface mirrors, 0 to 1.
   *
   * Distinct from `specular`, which is the strength of a highlight from a *light*. A surface
   * can take a sharp highlight and reflect nothing, which is most plastic, or reflect its
   * surroundings strongly, which is what makes paint and chrome read as what they are.
   */
  readonly reflectivity: number;
  /**
   * Alpha below which a fragment is discarded, 0 for a surface that discards nothing.
   *
   * **A test, not an opacity, and the difference is the whole reason this field exists.** A cutout
   * says which *texels* of a surface are there at all — the gaps in a grille, the space between
   * leaves, the holes in a fence — and leaves everything it keeps at full strength. An opacity
   * says how much of the light passes through the surface that is there. A format with only the
   * second has to spend it on the first, and `SurfaceMaterial.cutout` had no way through the
   * container until this: an alpha-tested surface arrived as a solid rectangle or as nothing.
   *
   * glTF states it exactly — `alphaMode: 'MASK'` with `alphaCutoff`, which defaults to 0.5 — and
   * it is what a vehicle format's alpha-test reference is, on the materials that say they are
   * tested.
   */
  readonly cutout: number;
  /**
   * Whether the surface blends: its texture's alpha is coverage, times `opacity`. 1.18.
   *
   * **A flag, because `opacity` could not say it.** glTF's `BLEND` makes alpha the factor times the
   * texture, and a factor of 1 left `opacity` at 1: every loader drew the material opaque and a
   * leaf's shape, which is all in its texture's alpha, was never read. Absent means false, which is
   * what every file before 1.18 meant.
   */
  readonly blend?: boolean;
  /**
   * Whether both faces of the surface are seen: bit 1 of the flags word, 1.18.
   *
   * glTF's `doubleSided`, and what a curtain, a flag and a leaf card are. A one-sided surface is
   * culled from behind, so a curtain seen from the other side of its arch is a hole, and half a
   * tree's cards are not drawn. Absent means false, which is how every surface before it was drawn.
   */
  readonly doubleSided?: boolean;
  /**
   * Glass, 1.19: the share of light that passes, 0 opaque to 1 clear. Absent or 0 is not glass,
   * which is what every surface before it was. See the engine's `glass.ts`.
   */
  readonly transmission?: number;
  /** How milky the glass is, 0 see-through to 1 fully diffusing. 1.19. */
  readonly frost?: number;
  /** The colour light takes through the glass; white is clear. 1.19. */
  readonly tint?: readonly [number, number, number];
  /** What lies over the surface: a clear coat, a sheen, or both. 1.25. Absent or null is neither. */
  readonly finish?: DrftFinish | null;
  /** Skin or hair, which light goes into. 1.31. Absent or null is a surface like any other. */
  readonly shade?: DrftShade | null;
}

/** How a surface that light goes into is shaded: the engine's `skinModel` and `hairModel`, as numbers. */
export type DrftShade =
  | {
      readonly kind: 'skin';
      /** The colour light keeps as it travels under it, how far it does, in metres, and how much of a lamp behind shows through a thin part, of 1. */
      readonly scatterColor: readonly [number, number, number];
      readonly radius: number;
      readonly transmission: number;
    }
  | {
      readonly kind: 'hair';
      /** How far the scales of a strand tilt, in radians, and how much of the light goes on from strand to strand, and through from behind. */
      readonly shift: number;
      readonly scatter: number;
      readonly backlit: number;
      /** The picture of which way each strand goes, or -1. */
      readonly map: number;
    };

/**
 * A clear coat over a surface, a sheen on it, or both, in the terms of glTF's `KHR_materials_clearcoat`
 * and `KHR_materials_sheen`. Added in 1.25. See the engine's `finishModel`.
 */
export interface DrftFinish {
  /** 0 to 1: how much of the surface the coat covers, 0 none. Scaled by its map's red. */
  readonly coat: number;
  /** 0 to 1. Scaled by its map's green. */
  readonly coatRoughness: number;
  /** Whether the coat follows the material's normal map, rather than lying smooth over it. */
  readonly coatFollows: boolean;
  /** The image scaling the two, read as data, or -1 for none; and which of its channels do. */
  readonly coatMap: number;
  readonly coatMapReads: 'both' | 'coat' | 'roughness';
  /** Linear, black for no sheen. Scaled by its map's colour. */
  readonly sheen: readonly [number, number, number];
  /** 0 to 1. Scaled by its map's alpha. */
  readonly sheenRoughness: number;
  /** The image scaling the two, its colour as painted, or -1 for none. */
  readonly sheenMap: number;
}

/** Floats in a `MATL` entry, then the signed texture indices that follow them. */
export const MATERIAL_FLOATS = 20;
/**
 * Albedo, normal, ORM and emissive.
 *
 * **Four at once rather than one per feature, and the arithmetic is the argument.** Each appended
 * field is a writer change, a reader change, a `FORMAT.md` table edit and a forged-old-file test,
 * so taking them one at a time would spend three minor versions arriving where this arrives in
 * one. A glTF material names all four of its maps as plainly as it names the first, so none of
 * them is speculative — only unbound, and the plans that bind them need no second stride bump.
 */
export const MATERIAL_INDICES = 4;
/**
 * A `u32` of flags after them, since 1.18: bit 0 is `blend`, bit 1 is `doubleSided`. Glass's five
 * floats — transmission, frost, tint — follow the flags word, since 1.19, which is why the float
 * count is twenty while the entry is still laid out floats, indices, flags, floats.
 */
export const MATERIAL_FLAGS = 1;
export const MATERIAL_ENTRY_BYTES = MATERIAL_FLOATS * 4 + MATERIAL_INDICES * 4 + MATERIAL_FLAGS * 4;
/**
 * A finish after all of that, since 1.25: six floats and two signed texture indices, in every entry of a
 * chunk where any material has one and in none of a chunk where none has, so a file without is byte for
 * byte what 1.24 wrote. What a number cannot say is in the flags word: bit 2, the coat follows the
 * surface's normal; bits 3 and 4, its map's red and its green are read.
 */
export const MATERIAL_FINISH_BYTES = 32;
export const FINISH_FOLLOWS = 4;
export const FINISH_READS_COAT = 8;
export const FINISH_READS_ROUGHNESS = 16;

/** What `HEAD` says about the asset as a whole. */
export interface DrftHead {
  /** The asset's own name, for diagnostics. Never load-bearing. */
  readonly name: string;
  /** What wrote it — tool and version — so a bad bake can be traced to its baker. */
  readonly generator: string;
  /** Metres per unit in the source. 1 for an asset already authored in metres. */
  readonly unitScale: number;
  /** Axis-aligned bounds of everything, in this file's units: min x/y/z then max x/y/z. */
  readonly bounds: readonly number[];
}

/** A chunk as the table describes it, before its payload is touched. */
export interface DrftChunk {
  readonly code: number;
  readonly offset: number;
  readonly byteLength: number;
  readonly flags: number;
  readonly index: number;
}

/**
 * Thrown for any malformed or unreadable file, with the offset that failed.
 *
 * One error type rather than several, because every caller does the same thing with it:
 * a `.drft` that cannot be read is an asset that cannot be shown, and the useful part is
 * the message. Loading fails loudly at init; nothing partial is ever returned.
 */
export class DrftError extends Error {
  constructor(message: string) {
    super(`drft: ${message}`);
    this.name = 'DrftError';
  }
}

/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * Reading a model, and getting it onto the GPU.
 *
 * Separate from `@driftengine/drft` because these need a renderer: the loader uploads, and
 * the readers exist to produce something the loader can upload. A procedurally generated
 * world imports none of this and pays for none of it.
 */

/*
 * And the whole load as one object: streamed, uploaded within a per-frame budget, faded in, and
 * merged down to one draw per material at the end. What it reports is *phases as data* — a
 * consumer writes the words, because what to call a stage is a decision about an audience.
 */
export { DrftLoader } from './drftLoader.ts';
/*
 * A part's whole material in the renderer's shape, so a consumer drawing parts cannot copy half of
 * it: a copy that left out the occlusion strength drew a bought model black.
 */
export { writePartMaterial } from './partMaterial.ts';
/*
 * Parts drawn, cast and prepared by every rule a container needs, which `DrftLoader.draw` is: here
 * for a caller drawing parts of its own choosing, several loaders' or a list it filtered.
 */
export { PartDraws } from './partDraws.ts';
/*
 * **A `DTEX` chunk's tile table as the grid residency asks about.** The other constructor of a
 * `MaterialTileGrid` — `latentTileGrid` cuts one from a latent a baker holds, and this reads one a
 * consumer downloaded. The hashes are the file's, over the bytes a fetch returns, which is what
 * makes a tile that arrived for one material already resident for another.
 */
export { dtexTileBytes, tileGridFromDtex } from './dtexTiles.ts';
export type { DrftFit, DrftLoaderOptions } from './drftLoader.ts';
export type { LightSwitches, SecondLight } from './lightPages.ts';
/*
 * The loader's own draw-call grouping, exported because a consumer counting draws needs it and was
 * keeping a copy that could not be kept in step. See `drawKey.ts`.
 */
export { drawKeyOf, resolveDrawGrouping } from './drawKey.ts';
export type { DrawGrouping, DrawSurfaceOverride } from './drawKey.ts';
export type { DrftLoadPhase, DrftLoadProgress, DrftPart } from './loadProgress.ts';
export type { LoadedRegion, LoadedRegionLevel } from './regionStore.ts';
export type { DrftFieldPlacement } from './fieldPlacement.ts';
/* Addressing a texture by name, so a consumer never holds an ordinal. */
export { TextureSet, textureColorSpaces } from './drftTextures.ts';
export { assetCandidates, basenameOf } from './assetPath.ts';
/* An image identified from its own header, because a declared mime type is optional in glTF
   and wrong often enough that reading the bytes is the only reliable answer. */
export { describeImage } from './imageInfo.ts';
export type { ImageInfo } from './imageInfo.ts';
export type { AssetReference } from './assetPath.ts';
export { readGlb, gltfToMeshes } from './gltf.ts';
/*
 * What packs a glTF's geometry, and what packs a KTX2 or a `.blend`, undone. The readers here use them
 * themselves; these are for a file of one that comes from somewhere else.
 */
export { decodeDraco } from './draco/index.ts';
export type { DracoAttribute, DracoMesh } from './draco/index.ts';
export { decodeMeshopt } from '@driftengine/drft';
export type { MeshoptFilter, MeshoptMode, MeshoptView } from '@driftengine/drft';
export { decompressZstd } from './zstd.ts';
export type { GltfDocument } from './gltf.ts';
export { parseObj, parseMtl } from './obj.ts';
export { parseStl } from './stl.ts';
/*
 * Radiance RGBE, for an environment a scene did not photograph.
 *
 * Opt-in on exactly the terms SDF text is: a consumer that never loads an environment never
 * imports this, ships none of it, and the engine still carries no image of its own. That is what
 * keeps the zero-texture-files rule met on its own terms rather than waived.
 */
export { readRadianceHdr } from './radianceHdr.ts';
/**
 * Pictures no browser decodes: `readTga`, `readExr` (none, RLE, ZIPS and ZIP), and `decodeOtherPicture` for those and DDS and
 * KTX2 at once, as eight-bit RGBA from the top row. `rawTexture` carries such pixels in a model.
 */
export { looksLikeTga, readTga } from './tga.ts';
export type { RgbaImage } from './tga.ts';
export { halfToFloat, looksLikeExr, readExr } from './exr.ts';
export type { FloatImage } from './exr.ts';
export { colourOf, decodeOtherPicture, otherPictureKind } from './otherPictures.ts';
/**
 * The material bake, exported for the GPU-driven pipeline's rig: it encodes a material to the
 * decode programs that pipeline samples on the device.
 */
export { encodeMaterial, latentImageOf } from './bake/latent.ts';
/* An encoded material as the chunk a file carries it in: the one place that knows both packages. */
export { dtexFromEncoded } from './bake/dtexChunk.ts';
export type { DtexTiles } from './bake/dtexChunk.ts';
export type { ChannelInput, EncodeMaterialOptions, EncodedMaterial } from './bake/latent.ts';
/* IESNA LM-63, on the same opt-in terms: a consumer that loads no profile ships no parser. */
export { readIesProfile } from './iesPhotometry.ts';
export type { IesProfile } from './iesPhotometry.ts';
export type { RadianceImage } from './radianceHdr.ts';
export type { StlAppearance } from './stl.ts';
/*
 * The zip-container formats and the recognise-only tier, exported for the same reason as
 * the readers above: every one of them is pure, takes its decompressor as a parameter and
 * touches no filesystem, so a consumer that wants to open a dropped file in a worker can.
 * See docs/FORMAT.md §3.3 for what that costs and why it is not the default.
 */
export { parseUsda, usdzToMeshes } from './usd.ts';
export type { UsdResult } from './usd.ts';
export { parseThreeMfModel, threeMfToMeshes } from './threemf.ts';
export type { ThreeMfResult } from './threemf.ts';
export { readZip, findEntry } from './zip.ts';
export type { ZipEntry } from './zip.ts';
export { recognise, describeRecognised } from './recognise.ts';
export type { Recognised } from './recognise.ts';
export { fbxToMeshes } from './fbx.ts';
export type { Inflate } from './fbx.ts';
/*
 * One dispatcher from a file to meshes, so a browser and the baker cannot disagree about which
 * reader a `.glb` needs. Every capability it may want is a parameter: the filesystem, the two
 * decompressors and the resolution of a name a file states are all the caller's to supply.
 */
export { readModel, readerFor, extensionOf, MODEL_FORMATS } from './readModel.ts';
/*
 * Blender's own format, read directly. `readModel` takes a `.blend` like any other model; the rest
 * is for a bake that keeps a scene's structure — its instancing, its materials' channels — rather
 * than flattening it into world-space meshes.
 */
export { BlendNeedsBlender, openBlend, readBlend } from './blend.ts';
export { BlendData, BlendStruct } from './blendData.ts';
export {
  blendToGltf,
  blackbody,
  imageMime,
  imagePath,
  materialSlots,
  packedImage,
} from './blendGltf.ts';
export type { BlendGltf } from './blendGltf.ts';
export {
  placeObjects,
  localMatrix,
  activeScene,
  OB_ARMATURE,
  OB_EMPTY,
  OB_LAMP,
  OB_MESH,
} from './blendScene.ts';
export type { BlendPlaced } from './blendScene.ts';
export { readBlendMesh } from './blendMesh.ts';
export type { BlendMeshData, BlendColorLayer } from './blendMesh.ts';
export { cornerNormals, faceNormals } from './blendNormals.ts';
export { meshPrimitives, triangulateFace } from './blendGeometry.ts';
export type { BlendPrimitive, SlotNeeds } from './blendGeometry.ts';
export { readBlendSurface, customProperties } from './blendMaterial.ts';
export type { BlendSurface, ChannelSource } from './blendMaterial.ts';
export { judgeModifiers } from './blendModifiers.ts';
export { Animation, actionCurves, readCurve } from './blendAnimation.ts';
export type { Curve } from './blendAnimation.ts';
export type { ModifierVerdict } from './blendModifiers.ts';
export { blendCompression, isBlend } from './blendFile.ts';
export type { BlendBlock, BlendHeader, DnaField, DnaStruct } from './blendFile.ts';
export { unpackBlend, zstdFrames } from './blendPacked.ts';
export type { BlendDecompress } from './blendPacked.ts';
export type { ModelSource, ModelImport } from './readModel.ts';
/*
 * The browser's decompressor, and the two-pass trick that makes an async one usable by a
 * synchronous parser. `DecompressionStream` is all a page has and it only works as a stream, so
 * every compressed span is recorded on one walk, expanded concurrently, and looked up on the
 * next. See `fbxInflate.ts` for why neither making the reader async nor shipping a DEFLATE
 * implementation was the answer.
 */
export {
  browserInflate,
  browserInflateRaw,
  prepareFbxInflate,
  prepareZipInflate,
} from './fbxInflate.ts';
export type { AsyncInflate } from './fbxInflate.ts';
/*
 * Turning what a reader produced into what the GPU wants: one vertex per distinct corner, and
 * no array holding one repeated number. An importer emits a vertex per triangle corner, which
 * on a real asset is roughly six times more than the model has.
 */
export { weldMesh, dropDefaultAttributes, takeVertices } from './weld.ts';
export { woundAgainst } from './winding.ts';
export type { WoundAgainst } from './winding.ts';
export { facingSheets } from './bake/facingSheets.ts';
export type { FacingSheets, FacingSheetsOptions } from './bake/facingSheets.ts';
export { simplifyMesh } from './bake/simplify.ts';
export type { SimplifyOptions } from './bake/simplify.ts';
/*
 * Copies an export merged into one mesh, found again as a prototype and a placement each. The
 * baker writes them as `INST`; see `repeats.ts` for how strict a copy has to be to count.
 */
export { componentCount, findRepeats } from './repeats.ts';
export type { Repeats } from './repeats.ts';
/*
 * The frame is derived after the weld and not inside a reader, for the reason `tangentOrder.ts`
 * measures: a soup carrying a frame per corner has nothing left to merge.
 */
export { deriveTangentsFor } from './tangentOrder.ts';
/* A decoded image shrunk to a texture cap, which is what the baker's `--max-texture` runs. */
export { cappedSize, downscaleRgba } from './downscale.ts';
/*
 * One coarse mesh standing in for a whole asset, so a load can open on an outline rather than on
 * nothing. Baked, because a coarse model has to exist as geometry before it can be drawn, and
 * built for the whole subject at once: a decimated body reads as a car, 187 coarse parts do not.
 */
export { buildCoarseLevel, isOutlineWorthWriting, DEFAULT_COARSE_CELLS } from './coarseLevel.ts';
export type { CoarseLevelOptions } from './coarseLevel.ts';
/*
 * Which way is up, applied as one format-agnostic turn on the shared intermediate. Told rather
 * than guessed: every rule for measuring it from the geometry is wrong on something ordinary,
 * and guessing is what put a car upside down and reported it as verified.
 */
export {
  orientMeshes,
  orientTransforms,
  orientLights,
  parseUpAxis,
  describeUpAxis,
} from './orient.ts';
export type { UpAxis } from './orient.ts';

/* Skins and clips out of a glTF document. See the module for why it is not part of `gltf.ts`. */
export { readGltfSkins } from './gltfSkin.ts';
export { mixedPieces, refuseMixed } from './rigidParts.ts';
/** What a joint's own `drift_limit`, `drift_follows` and `drift_rigid` say, for a file that says it beside the model. */
export { jointRules } from './jointExtras.ts';
export type { GltfAnimated, GltfSkin } from './gltfSkin.ts';

/*
 * **The way back out: a `.drft` as a glTF 2.0 binary**, so an asset baked for the engine opens in a
 * modelling tool, is improved, and bakes again. What glTF has no field for rides in `extras.drift`
 * records that `readModel` reads back as `ModelImport.carried`; `docs/FORMAT.md` §3 lists what
 * survives exactly, what rounds, and what is not carried.
 */
export { drftToGlb } from './gltfExport.ts';
export type { GlbExport, GlbExportOptions, PngEncoder } from './gltfExport.ts';
export type { DrftCarried } from './gltfCarriedScene.ts';
/*
 * **A model file made small**, for a game that loads a `.glb` by its name: the same document with its
 * streams rounded, put in order and packed, which `readModel` reads as it reads any other. Nothing a game
 * runs calls it, so nothing a game ships has it; `driftengine-pack` is the command.
 */
export { packModel } from './pack/packModel.ts';
export type { PackOptions, PackPicture, PackReport } from './pack/packModel.ts';
export type { PackedPart } from './pack/packMesh.ts';
export { encodeMeshopt } from '@driftengine/drft';
/*
 * **The bake as a function**, between the read and the write: what `driftengine bake` runs, and
 * what a test or a host with no filesystem runs to bake the way the command does rather than a copy
 * of it. The command keeps only what needs a disk or a flag parser.
 */
export { bakeModel, packing } from './bake/model.ts';
export type { BakeModelHooks, BakeModelOptions } from './bake/model.ts';
/* One of its steps on its own, for a host baking a separate level of detail the way the model is. */
export { withTangentsIfMapped } from './bake/steps.ts';
export {
  describeDropped,
  embedCarried,
  identifyTexture,
  rawTexture,
  placeholderTexture,
  reachableTextures,
} from './bake/textures.ts';

/*
 * The tier 2 vehicle-container reader is deliberately **not** re-exported here.
 *
 * The barrel is the documented public surface, and `readModel` is how every format in this
 * directory is meant to be reached: it dispatches by content, applies the orientation and
 * handedness the file declared, and returns one shape whichever reader answered. Exporting a
 * single format's entry point would document a second way in that no consumer needs, and this
 * one has a further reason to stay behind the dispatcher. `scripts/kn5-check.mjs` imports the
 * module directly, which is what an in-repo probe is for.
 */
/*
 * The mirror an up-axis rotation deliberately cannot express, kept beside the rotations so the
 * next left-handed format gets the same conversion instead of writing its own.
 */
export { convertHandedness } from './orient.ts';
export type { Handedness } from './orient.ts';
/*
 * The hierarchy's half of the up-axis turn. Kept beside `orientMeshes` because calling one
 * without the other leaves a file whose graph and geometry disagree about where every part is.
 */
export { orientNodes } from './orient.ts';
/*
 * And the hierarchy's half of a mirror, which is the same pairing one step further out: a format
 * that declares itself left-handed gets `convertHandedness` over its meshes and this over its
 * graph, or the two desynchronise while each stays individually well formed.
 */
export { mirrorNodes } from './orient.ts';
/*
 * **World-space meshes into parts a consumer can turn, and `docs/HANDBOOK.md` §10.1 has told
 * people to import it from here since it was written.** It was not exported, so the one consumer
 * that followed the handbook reached the module by sub-path — the exception this repository
 * reserves for the chemistry library — and `scripts/docs.test.mjs` now checks every import the
 * documentation prints against the barrel it names.
 */
export { localiseNodes } from './localise.ts';
export type { Localised } from './localise.ts';
/*
 * The collision hull a vehicle folder ships beside its model, found by convention so a consumer
 * does not have to know the convention.
 */
export { colliderBeside, levelsBeside } from './readModel.ts';
/*
 * DDS for the baker: `ddsBlocks` keeps a block-compressed surface's blocks and stored chain for a
 * `CODEC_BC` texture, and `ddsToRgba` decodes level 0 for what cannot be kept. `decodeBc` is the
 * block decoder both share with the loader, which runs it on a device that cannot sample BC.
 */
export { ddsToRgba, isDds } from './dds.ts';
export type { DdsImage } from './dds.ts';
export { ddsBlocks } from './ddsBlocks.ts';
export { decodeBc } from './bcDecode.ts';
export { decodeBcImage } from './bcImage.ts';
export { flipBc5Green } from './bcFlip.ts';
/*
 * Blocks a device samples. `readKtx2` takes a texture compressed offline — ASTC, ETC2 or BC — as the
 * blocks it carries, for `createSurfaceTexture`, and a Basis one as the blocks of the device `target` names; `encodeEtc2Chain` makes ETC2 or EAC blocks and
 * their chain from pixels a caller holds, which is what the loader's worker does with a BC texture
 * on a device that samples ETC2 and not BC. A 2048² image is 262,144 blocks: call it in a worker.
 */
export { readKtx2 } from './ktx2.ts';
export type { Ktx2Texture } from './ktx2.ts';
export type { BasisTarget } from './basis/index.ts';
export { encodeEtc2 } from './etc2Encode.ts';
export type { Etc2Format } from './etc2Encode.ts';
export { encodeEtc2Chain } from './etc2Chain.ts';
/*
 * **The offline half of the GPU-driven pipeline, which nothing outside this package could reach.**
 *
 * `bake/cluster.ts` and `bake/clusterLod.ts` produce exactly what `@driftengine/core`'s
 * `buildGpuDrivenScene` consumes, and until this line neither was exported — so a consumer could
 * hold the pipeline and had no way to make its input. Every other gate was green about it: the
 * modules are tested, the package is sized, the licence is in place. Nothing asks whether a thing
 * with no route out of the package is reachable, and the first scene that tried to use one found
 * it by failing the demo boundary test.
 *
 * Baker work rather than frame work, and the split is the same one `ddsToRgba` above makes: a
 * million triangles cluster in 648 ms, which is a build step and not a mount.
 */
export { buildClusters } from './bake/cluster.ts';
export type { ClusterOptions, ClusterSet } from './bake/cluster.ts';
export { buildClusterDag } from './bake/clusterLod.ts';
export type { ClusterDag, ClusterLevel } from './bake/clusterLod.ts';
/*
 * The offline half of global illumination, exported for the same reason and against the same
 * mistake: `bake/sdf.ts` produces what `globalField.ts` composes and what the `SDFV` chunk
 * carries, and a field a consumer cannot bake is a pipeline with no input.
 */
export { bakeObjectSdf } from './bake/sdf.ts';
export { bakeSceneField } from './bake/sceneField.ts';
/*
 * **The third time, and the one that got furthest before anybody noticed.** `bake/hlod.ts` builds
 * the proxies and impostors `docs/CAPABILITIES.md` lists as shipping, it is tested, it is sized and
 * it carries the licence — and until this line its only importer in the whole repository was its
 * own test. A consumer following "the barrel is the contract" could read the row, believe the
 * capability, and find no way to call it.
 *
 * The paragraph above says a demo boundary test caught the cluster case. Nothing caught this one,
 * because no scene tried to bake an impostor — which is what the two paragraphs above are worth
 * together: **a module reached only by its own test is not shipped, and no gate here asks.** Found
 * by censusing what three consumers could adopt and what they could not.
 */
export {
  IMPOSTOR_GUTTER,
  IMPOSTOR_TILE,
  PROXY_BASE_CELLS,
  PROXY_MIN_CELLS,
  buildImpostor,
  buildProxy,
  frameOf,
  octahedralCoord,
  octahedralDirection,
  proxyResolution,
  rasteriseView,
  sampleImpostor,
} from './bake/hlod.ts';
export type { Impostor, ProxyCell, ViewFrame } from './bake/hlod.ts';
export type { ObjectSdf } from './bake/sdf.ts';
export { drftAsModel, isDrft } from './drftAsModel.ts';
export { DrftAside } from './drftAside.ts';
export type { DrftThread } from './drftAside.ts';
/* What of a level is solid and what each triangle of it is, from what is drawn, kept in its file with the tree that searches it. */
export { LevelSolids, isSolidsData, levelSolids, packSolids, solidsIn } from './levelSolids.ts';
export { placesOf } from './levelPlaces.ts';
export type { LevelPlace } from './levelPlaces.ts';
export type { SolidPart, SolidRole, SolidsOptions } from './levelSolids.ts';
/* Surfaces made from numbers, by a name, a seed and the years they have stood, and what they are worked out from. */
export { surfacePattern } from './surface/patterns.ts';
export type { Pattern, PatternOptions } from './surface/patterns.ts';
export { PATTERNS } from './surface/patternNames.ts';
export type { PatternName } from './surface/patternNames.ts';
export {
  blurred,
  cells,
  hollowsOf,
  layered,
  noise,
  normalsOf,
  scratches,
  streaks,
  surfaceMap,
} from './surface/maps.ts';
export type { SurfaceMap } from './surface/maps.ts';
export type { BvhMotion } from './bvh.ts';
export { isBvh, readBvh } from './bvh.ts';
export { clothIn, packCloth } from './wornCloth.ts';
export type { WornCloth } from './wornCloth.ts';
export { encodeBc7 } from './bc7Encode.ts';
export { loadSurfacePicture, SurfacePictures, surfacePicturesOf } from './surfacePictures.ts';
export type {
  PictureRenderer,
  SurfacePicture,
  SurfacePictureOptions,
  SurfacePicturesOptions,
} from './surfacePictures.ts';
export { packPicture } from './pictureAnswer.ts';
export type { PackAs } from './pictureAnswer.ts';
export { writeKtx2 } from './ktx2Write.ts';
export { Thing, jointProps, jointsOf } from './thing.ts';
export type { ThingJoint } from './thing.ts';
export { MARK_KINDS, markPictures } from './surface/marks.ts';
export type { MarkKind, MarkPictures } from './surface/marks.ts';
export { loadPuff } from './puffs.ts';
export type { Puff } from './puffs.ts';
export { sidesOf } from './bake/sidesOf.ts';
export type { SidedPart, Sides, SidesOptions } from './bake/sidesOf.ts';

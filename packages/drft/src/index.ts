/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * The `.drft` container, and nothing else.
 *
 * This package declares no runtime dependency, which is the assertion it exists to make: a
 * file written by this engine can be read by something that never draws. `MeshData` lives
 * here for the same reason — it is what the container carries.
 */

export type { MeshData } from './meshData.ts';
export { validateMeshData } from './meshData.ts';

/*
 * What packs a mesh's streams, both ways, as `EXT_meshopt_compression` carries them in a glTF and a packed
 * chunk does here. Writing them is work for a build: a game that only reads ships none of it.
 */
export { decodeMeshopt } from './meshopt.ts';
export type { MeshoptFilter, MeshoptMode, MeshoptView } from './meshopt.ts';
export { encodeMeshopt } from './meshoptEncode.ts';
export { packFiner, packChunk, packSmallest } from './drftPacked.ts';
export { fineEnough } from './drftQuantised.ts';
export type { Precision } from './drftQuantised.ts';
export { LIGHT_HOLDS, evenDirection } from './drftLightPage.ts';
export { buildLightBinds, movedSince, placesOn, readLightBinds } from './drftLightBinds.ts';
export { LIGHT_FINE, buildLightPage, readLightPage } from './drftLightPage.ts';
export type { LightPrecision } from './drftLightPage.ts';
export { buildLightSamples, readLightSamples } from './drftLightSamples.ts';
export { buildData, readData } from './drftData.ts';
export { buildShadowMesh } from './drftWrite.ts';
export { readShadowMesh } from './drftRead.ts';
export type { DrftLightBind, LightRegion } from './drftLightBinds.ts';
export { LIGHT_SAMPLE } from './drftLightSamples.ts';
export type { DrftLightSamples } from './drftLightSamples.ts';
export { dataNamed } from './drftData.ts';
export { cornerLightName, cornerLightOf, isCornerLight } from './drftCornerLight.ts';
export { floatOf, halfOf } from './half.ts';
export type { DataNumbers, DrftData } from './drftData.ts';
export type { DrftShadowMesh } from './drftWrite.ts';
export { SealedError } from './sealed.ts';
export type { SealedState } from './sealed.ts';
export {
  Unsealer,
  isSealed,
  openDrft,
  opened,
  openFile,
  resealed,
  sealDrft,
  sealFile,
} from './seal.ts';
export type { SealWith } from './seal.ts';
export { gameKey, keysFromDate, keysFromServer, keysInBuild, newGameKey } from './sealKeys.ts';
export type { KeySource } from './sealKeys.ts';
export type { DrftLightPage, LightKind } from './drftLightPage.ts';
export type { ChunkPacker } from './drftPacked.ts';

/* What a rig and its clips are. Here because `SKIN` and `ANIM` are chunks — see the module. */
export type {
  AnimationClip,
  BallLimit,
  DrftSkin,
  HingeLimit,
  Joint,
  JointDirection,
  BodySolid,
  ClipRest,
  JointFollow,
  JointLimit,
  JointTrack,
  TrackPath,
  TwistGrid,
} from './animationData.ts';
/* The hierarchy `NODE` carries, and the three chunk codecs that read and write a rig. */
export type { DrftMorph, DrftNode } from './drftSkin.ts';
export type { DrftMorphNames } from './drftSkin.ts';
export {
  buildMorphArcs,
  buildMorphTurns,
  readMorphArcs,
  readMorphTurns,
  withMorphParts,
} from './drftMorph.ts';
export type { DrftMorphArcs, DrftMorphTurns } from './drftMorph.ts';
export type { DrftSubs, DrftSubstanceEntry } from './drftSubs.ts';
export { buildSubs, readSubs } from './drftSubs.ts';
export type { DrftSdfv, DrftSdfvEntry } from './sdfv.ts';
export {
  buildSdfv,
  readSdfv,
  SDFV_ENTRY_BYTES,
  SDFV_MAX_SAMPLES,
  SDFV_WHOLE_FILE,
} from './sdfv.ts';
export {
  NNET_ENTRY_BYTES,
  NNET_MAX_HIDDEN,
  NNET_MAX_WIDTH,
  buildNnet,
  nnetWeightCount,
  readNnet,
} from './nnet.ts';
export type { DrftNetwork, DrftNnet } from './nnet.ts';
export { buildNgrf, readNgrf } from './ngrf.ts';
export type {
  DrftAttribute,
  DrftGraph,
  DrftGraphNode,
  DrftGraphTensor,
  DrftGraphValue,
} from './ngrf.ts';
export {
  buildClip,
  buildMorph,
  buildMorphNames,
  buildNodes,
  buildSkin,
  readClip,
  readMorph,
  readMorphNames,
  readNodes,
  readSkin,
} from './drftSkin.ts';

/*
 * The `.drft` asset container. See docs/FORMAT.md for the format and its compatibility rules.
 *
 * The reader is runtime code; the writer is not — it lives here because the baker imports
 * the engine as a library, and shipping both from one module is what keeps the two halves
 * of the format unable to disagree about a byte.
 */
export {
  MAX_COLLIDER_HULLS,
  MAX_COLLIDER_POINTS,
  buildColliders,
  readColliders,
} from './drftColliders.ts';
/* Meshes drawn many times, one matrix a copy, as the baker finds merged copies again. */
export { buildInstances, readInstances } from './drftInstances.ts';
export { buildLights, readLights } from './drftLights.ts';
export type { DrftLight, DrftLightKind } from './drftLights.ts';
export type { DrftInstanceGroup } from './drftInstances.ts';
export {
  REGION_MAX_LEVELS,
  RegionLedger,
  buildRegion,
  planRegions,
  readRegion,
} from './drftRegions.ts';
/* A mesh carried as painted copies of kit pieces, expanded where it is needed. The attribute bits
   are a MESH's, which is what an assembly declares its optional arrays with. */
export {
  ATTR_CHANNEL,
  ATTR_EMISSIVE_COLOR,
  ATTR_GRAIN,
  ATTR_LAYERS,
  ATTR_RELIEF,
  ATTR_ROUGHNESS,
  ATTR_SPECULAR,
  ATTR_TANGENT,
  ATTR_UVS,
} from './drftFormat.ts';
export {
  ASSEMBLY_ATTRIBUTES,
  COPY_MATRIX_FLOATS,
  COPY_UV_FLOATS,
  SURFACE,
  SURFACE_FLOATS,
  buildAssembly,
  buildKit,
  checkAssembly,
  checkCopies,
  isAssembly,
  readAssembly,
  readKit,
} from './drftAssembly.ts';
export type { DrftAssembly } from './drftAssembly.ts';
export { assemblyBounds, expandAssembly } from './assemble.ts';
export type { PieceLookup } from './assemble.ts';
export type { DrftRegion, DrftRegionCollision, DrftRegionLevel } from './drftRegions.ts';
export { buildLightVolume, readLightVolume } from './drftLightVolume.ts';
export type { DrftLightVolume } from './drftLightVolume.ts';
/*
 * **`DTEX`: a material as a decode program over a latent, rather than as pictures.** The chunk
 * carries no semantics — this package is the container and does not know what a channel means —
 * so a channel crosses as `(semanticIndex << 4) | component` and `@driftengine/texture` owns the
 * numbering.
 */
export { buildDtex, readDtex, DTEX_ADDRESS_MODES, DTEX_MAX_TILES, DTEX_REGISTERS } from './dtex.ts';
export type { DtexEntry, DtexMaterial } from './dtex.ts';
/*
 * **`NAVM`: a way across the scene, with the placement it was built at.** The numbers in a polygon
 * mesh are cell indices, so the origin and the cell size travel inside the chunk — a mesh that
 * arrives without them is in the wrong units at the wrong place, and looks loaded.
 *
 * **`ENTS`: the things in the scene, as the entity model wrote them.** Text, in a binary container,
 * because the values are a consumer's own component fields and this package does not know their
 * types — see `ents.ts` for why encoding them would be worse than carrying them.
 */
export { buildNavm, readNavm } from './navm.ts';
export type { NavPolyMesh } from './navm.ts';
export { buildEnts, readEnts } from './ents.ts';
export type { EntsScene } from './ents.ts';
export { readDrft } from './drftRead.ts';
export type { DrftAsset, DrftTexture } from './drftRead.ts';
/* Reading one while it is still arriving, for a scene that would rather show a model build. */
export { pickDrft } from './drftPick.ts';
export type { DrftAsked, DrftPicked, DrftWanted } from './drftPick.ts';
export { DEFAULT_STREAM_SLICE_MS, DrftStream, streamDrft } from './drftStream.ts';
export type { DrftManifest, DrftStreamHandlers, DrftStreamPacing } from './drftStream.ts';
export { writeDrft } from './drftWrite.ts';
export { sourceOf } from './sourceOf.ts';
export type { DrftSource, DrftTextureSource } from './drftWrite.ts';
export { DrftError, DRFT_VERSION_MAJOR, DRFT_VERSION_MINOR } from './drftFormat.ts';
/* A consumer decoding an embedded texture has to know which codec it is holding. */
export {
  CODEC_PNG,
  CODEC_JPEG,
  CODEC_WEBP,
  CODEC_RAW,
  CODEC_BC,
  BC_BLOCK_BYTES,
  codecName,
} from './drftFormat.ts';
export type { BcFormat } from './drftFormat.ts';
export { bcChainLength, bcLevelBytes, readBcPayload, writeBcPayload } from './drftBc.ts';
export type { BcImage } from './drftBc.ts';
export type {
  DrftFinish,
  DrftShade,
  DrftHead,
  DrftMaterial,
  DrftSplatBlock,
  DrftSplats,
} from './drftFormat.ts';
/* The order a capture is written in, so a baker outside this package can lay one out the same
   way — it is the whole reason a capture streams into a recognisable place. */
export { coarseFirstOrder } from './coarseFirst.ts';

export { MAX_CLUSTERS, buildMeshlets, readMeshlets } from './drftMeshlets.ts';
export type { MeshletLevel } from './drftMeshlets.ts';

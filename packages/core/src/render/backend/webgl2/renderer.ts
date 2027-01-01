import { imagesGo } from '../../imageWays.ts';
import type { ImageAnswer } from '../../imageWays.ts';
import { checkImages } from './imageCheck.ts';
import { setDepthCompare } from '../../depthCompare.ts';
import { setViewport, viewportOf } from '../../glViewport.ts';
import { FrameBudget } from '../budget.ts';
import {
  PLAIN_STROKE,
  createResolvedStroke,
  resolveSight,
  resolveStroke,
} from '../../lineStroke.ts';
import type { LineStroke } from '../../lineStroke.ts';
import { CssBox } from '../../cssBox.ts';
import { MaterialChanges, ownsMaterial } from '../materialChanges.ts';
import { FOG_OFF, FOG_RECEDE, fogModeOf } from '../drawFog.ts';
import {
  blendCovering,
  blendKeeping,
  drawsOnCanvas,
  holdsScene,
  drawsOverPage,
  blendOwnShade,
  endBlend,
} from '../../sceneCoverage.ts';
import { mat4 } from 'gl-matrix';
import {
  GL_DEPTH_REMAP,
  MAX_DEPTH_LAYER,
  depthClearFor,
  depthOffsetForLayer,
  GL_SHADOW_REMAP,
  REVERSED_DEPTH,
  depthRuns,
  SHADOW_DEPTH_CLEAR,
  glShadowDepthFunc,
} from '../../depthConvention.ts';
import type { FrameView } from '../../frameView.ts';
import { maskOf } from '../../frame/resources.ts';

/** The two copies a registered pass may declare it reads. See `drawPass`. */
const COLOR_SNAPSHOT = maskOf('colorSnapshot');
const DEPTH_SNAPSHOT = maskOf('depthSnapshot');
import {
  MOVER_MOTION,
  MOVER_TWICE,
  advanceMover,
  claimRendererId,
  isMover,
  type Mover,
} from '../../recon/mover.ts';
import { frameOfChange, keepsPrevious } from '../../recon/changeFrames.ts';
import { GlMotionPass } from './motionTarget.ts';
import { resolveGlass } from '../../glass.ts';
import type { GlassOptions, ResolvedGlass } from '../../glass.ts';
import type { ClipControlExtension } from '../../depthConvention.ts';
import type { ReadonlyMat4 } from 'gl-matrix';
import type { Camera } from '../../camera.ts';
import type { Environment } from '../../environment.ts';
import { PickableSet } from '../../pickable.ts';
import type { PickHit, PickableSource } from '../../pickable.ts';
import {
  TEMPORAL_HISTORY_BLEND,
  TemporalHistory,
  jitterOffset,
  jitterProjection,
} from '../../temporalAa.ts';
import { DecalPass } from '../../decalPass.ts';
import { SsrPass } from '../../ssrPass.ts';
import { ReflectionSurfaceTargets } from '../../reflectionSurfaceTargets.ts';
import {
  frameReflectionsRefused,
  resolveFrameReflections,
  type ResolvedFrameReflections,
} from '../../frameReflections.ts';
import { noEnvironmentMixing, resolveEnvironmentMixing } from '../../environmentMixing.ts';
import { GlobalMediumPass } from '../../globalMediumPass.ts';
import {
  DEFAULT_GLOBAL_MEDIUM,
  createResolvedMediumLamps,
  mediumActive,
  resolveGlobalMedium,
  resolveGlobalMediumSettings,
  resolveMediumLamps,
} from '../../globalMedium.ts';
import type { GlobalMediumSettings, ResolvedGlobalMedium } from '../../globalMedium.ts';
import { REFLECTION_EDGE_FADE, ReflectionQueue } from '../../screenSpaceReflection.ts';
import type { ReflectiveSurface } from '../../screenSpaceReflection.ts';
import { DecalQueue } from '../../decalQueue.ts';
import type { DecalProjector } from '../../decalProjector.ts';
import { OitPass } from '../../oitPass.ts';
import { OIT_MULTISAMPLE_REFUSAL } from '../../orderIndependent.ts';
import { INDIRECT_LIGHT_WEBGL2_REFUSAL } from '../../gi/probeTrace.ts';
import type { FieldSource } from '../../gi/globalField.ts';
import { TranslucentQueue, createTranslucentPose } from '../../translucentQueue.ts';
import { createFrustum, frustumFromViewProjection } from '../../../math/frustum.ts';
import type { Frustum } from '../../../math/frustum.ts';
import { createBounds } from '../../../math/bounds.ts';
import type { Bounds } from '../../../math/bounds.ts';
import { batchBoxVisible, cullsInstances } from '../../instanceCull.ts';
import { OcclusionBuffer } from '../../occlusion.ts';
import { boundsVisible } from '../../visibility.ts';
import { createPassRegistry, drainRegistry, passAt, registerIn, unregisterIn } from '../../pass.ts';
import type { ComputeDefinition, ComputeHandle } from '../../compute.ts';
import {
  TABLE_HEIGHT,
  TABLE_WIDTH,
  createLightClusters,
  refreshLightClusters,
  clusterDepthRange,
  clusteredMode,
  frameLamps,
  createClusterLightSet,
  type LightClusters,
  clusteredLightTotal,
  fillClusterLightSet,
  lightChannelsOf,
  lampLimitOf,
} from '../../clusteredLights.ts';
import type {
  PassContext,
  PassDefinition,
  PassDevice,
  PassHandle,
  PassRegistry,
} from '../../pass.ts';
import type { Vec3 } from '../../../math/color.ts';
import { STAR_FLOATS, resolveStars } from '../../stars.ts';
import type { SkyStars } from '../../stars.ts';
import type { LocalExposureOptions } from '../../shaders/localExposure.ts';
import { clamp } from '../../../math/scalar.ts';
import { attachContextLoss, forgetContext } from '../../contextLoss.ts';
import { PictureCheck } from '../../pictureCheck.ts';
import type { LostPicture } from '../../pictureCheck.ts';
import { clampForPart, spillsShow, webgl2RendererName } from '../../gpuCapability.ts';
import { WEBGL2_KEPT, qualityStep, sayKept } from '../../liveQuality.ts';
import type { QualityField } from '../../liveQuality.ts';
import { GpuTimer } from '../../gpuTimer.ts';
import { compileProgram, finishProgram, startProgram, uniformLocations } from '../../shader.ts';
import type { StartedProgram } from '../../shader.ts';
import {
  RUN_COMPILES,
  RUN_COMPILE_FRAMES,
  RUN_HELD,
  RUN_WORTH,
  packRunInstance,
} from '../../drawRun.ts';
import { INSTANCE_FLOATS, warnUngiven } from '../../instances.ts';
import {
  countUniformVectors,
  FULL_LIGHT_BUDGET,
  type LightBudget,
  nextLightBudget,
  planLightBudget,
} from '../../uniformVectorBudget.ts';
import {
  OVERLAY_FLOATS,
  overlayLays,
  packSurfaceOverlay,
  type SurfaceOverlay,
} from '../../surfaceOverlay.ts';
import { PROJECTION_FLOATS, packSurfaceProjection, projects } from '../../surfaceProjection.ts';
import { resolveTransmission } from '../../transmission.ts';
import { resolveOcclusionFade } from '../../occlusionFade.ts';
import { orthographicDepthSpan, sunSlack } from '../../lightMatrix.ts';
import {
  LAYER_FLOATS,
  layerMaskMap,
  layeredProjection,
  layersFitBeside,
  packSurfaceLayers,
} from '../../surfaceLayers.ts';
import type { SurfaceLayers } from '../../surfaceLayers.ts';
import {
  DETAIL_FLOATS,
  detailOf,
  detailRefusal,
  detailRefusalWarning,
  packSurfaceDetail,
  type DetailRefusal,
  type SurfaceDetail,
} from '../../surfaceDetail.ts';
import { LOOK_FLOATS, asksLayerLooks, packLayerLooks } from '../../surfaceLayerLooks.ts';
import { EMISSIVE_FLOW_FLOATS, packEmissiveFlow } from '../../emissiveFlow.ts';
import {
  RELIEF_FLOATS,
  packSurfaceRelief,
  reliefRefusalWarning,
  reliefSlot,
} from '../../surfaceRelief.ts';
import type { ReliefRefusal, ReliefSlot, SurfaceRelief } from '../../surfaceRelief.ts';
import {
  MIRROR_FLOATS,
  mirrorAcross,
  mirrorClip,
  mirrorResolution,
  orientMirror,
  packSurfaceMirror,
} from '../../surfaceMirror.ts';
import type { MirrorHandle, MirrorOptions, MirrorPlane } from '../../surfaceMirror.ts';
import { boundMapsOf, isPicture, namesMap, noBoundMaps } from '../../surfacePictures.ts';
import { GlMirror } from './mirror.ts';
import { sourceSize } from '../../textureSource.ts';
import { atTileSize } from '../../tileImage.ts';
import {
  BASE_DECAL_FLOATS,
  BASE_DECAL_TILE,
  packBaseDecals,
  type BaseDecal,
} from '../../baseDecals.ts';
import {
  IRIDESCENT_FLOATS,
  iridescentRefusal,
  packIridescentOverlay,
  type IridescentOverlay,
} from '../../iridescentOverlay.ts';
import type { SurfaceProjection } from '../../surfaceProjection.ts';
import { FILM_FRAG, FILM_VERT } from '../../shaders/film.ts';
import { SceneTarget } from '../../sceneTarget.ts';
import type { ColourGradeLut } from '../../colourGrade.ts';
import { FILM_LOOK_WITHOUT_COMPOSITE } from '../../shaders/filmLook.ts';
import { AirSkyDraw } from '../../airSkyDraw.ts';
import type { SkyAir } from '../../../environment/skylight.ts';
import {
  AMBIENT_SH_FLOATS,
  packAmbientSH,
  AMBIENT_SIDES_FLOATS,
  sidesOfAmbient,
} from '../../ambientHarmonics.ts';
import {
  bloomProfileWarning,
  bloomThresholdOf,
  defaultBloomResponse,
  resolveBloomResponse,
  type BloomResponse,
} from '../../bloomChain.ts';
import {
  createEmptyTexture2D,
  createEmptyTexture2DArray,
  createEmptyTexture3D,
  createEmptyTextureCube,
} from '../../emptyTexture.ts';
import { FIELD_REFRESH_BRICKS, LightField } from '../../driftLight/lightField.ts';
import type { LightFieldOptions, LightFieldSource } from '../../driftLight/lightField.ts';
import type { DriftLightVolumes } from '../../driftLight/presence.ts';
import type { DenseLightVolume } from '../../driftLight/denseField.ts';
import { WorldLightField } from '../../driftLight/worldLightField.ts';
import type { WorldLightFieldOptions } from '../../driftLight/worldLightField.ts';
import { createDriftLightUniforms, resolveDriftLight } from '../../driftLight/uniforms.ts';

/**
 * How far the rush's outermost tap reaches at full strength, in UV.
 *
 * In UV rather than pixels so the smear is the same fraction of the screen at any
 * resolution — a blur measured in pixels is twice as strong on a phone at DPR 2, which is
 * exactly backwards from where the budget is.
 */
/* Shared with the other backend; see `vertexDefaults.ts`. */
/**
 * How far a camera-blur smear may reach, in UV.
 *
 * A ceiling rather than a scale: a fast turn can reproject a pixel most of the way across
 * the screen, and sampling that far turns a frame into streaks rather than into motion.
 * Beyond this the velocity is shortened and the direction kept.
 */

import type { ReadyOptions, RendererApi } from '../api.ts';
import { passesReady, type PassesReady } from '../passReady.ts';
import { countsReady } from '../readyProgress.ts';
import { flatFrag, flatVert } from '../../shaders/flat/index.ts';
import { skinEight } from '../../shaders/skinning.ts';
import { HalfVolumes } from '../../lightVolumeHalf.ts';
import {
  MODEL_MAP_TEXTURE_UNIT,
  MORPH_DELTA_TEXTURE_UNIT,
  SKIN_PALETTE_TEXTURE_UNIT,
  createResolvedPointLights,
  resolvePointLights,
  LAMP_COUNTS,
} from '../../lightBudget.ts';
import { lampSlackBits } from '../../lampSlack.ts';
import {
  MODEL_PARAM_FLOATS,
  eyeAxisInWorld,
  packModel,
  skinProfileDistance,
} from '../../surfaceModel.ts';
import { modelKeyOf, surfaceCodeGlsl } from '../../surfaceCode.ts';
import type { ModelKey, SurfaceCode } from '../../surfaceCode.ts';
import { lightmapRegionsBound, modelBound, skinHalfBound } from '../../shaders/flat/models.ts';
import {
  lightmapTexels,
  warnRegionsWithoutPage,
  warnUnpagedLightmap,
  withLightmapUvs,
} from '../../lightmap.ts';
import type { LightmapOptions, LightmapPage } from '../../lightmap.ts';
import type { SkinHalf } from '../../shaders/flat/switches.ts';
import { GlSkinScatter } from './skinScatter.ts';
import {
  CLOTH_BINDING_TEXTURE_UNIT,
  CLOTH_PARTICLES_TEXTURE_UNIT,
  CLOTH_REST_TEXTURE_UNIT,
} from '../../lightBudget.ts';
import { SkinPaletteTexture } from './skinPaletteTexture.ts';
import { clothBound } from '../../shaders/clothBinding.ts';
import { validateClothBinding } from '../../clothBindingData.ts';
import type { ClothBindingData } from '../../clothBindingData.ts';
import { GlClothBinding, GlClothParticles } from './clothTextures.ts';
import { ACTIVE_MORPH_FLOATS, activeMorphs } from '../../skinPalette.ts';
import type { SkinBlend } from '../../skinPalette.ts';
import { boundsAsDrawn } from '../../skinBounds.ts';
import { SkippedDraws } from '../../skippedDraws.ts';
import {
  CompiledSince,
  hearContext,
  listenCompiled,
  type CompiledShader,
} from '../../compiledSince.ts';

/** The targets one draw leans toward, refilled per morphed draw. See `activeMorphs`. */
const LEANING = new Float32Array(ACTIVE_MORPH_FLOATS);

/** Shader-side encoding of `RenderQuality.outputTransform`. */
/* The codes the shader reads, stated once in `vertexDefaults.ts` for both backends. */
import { LIGHT_VOLUME_VERT, lightVolumeFrag } from '../../shaders/lightVolume.ts';
import { PANEL_FRAG, PANEL_VERT } from '../../shaders/panel.ts';
import { ReflectionProbe, cubeFaceProjection, probeFaceRange } from '../../reflectionProbe.ts';
import type { ProbeBakeOptions } from '../../reflectionProbe.ts';
import { EnvProbeArray } from '../../envProbeArray.ts';
import { ProbeGrid, SINGLE_PROBE, UNIT_STEP, WORLD_ORIGIN, sameGrid } from '../../probeGrid.ts';
import type { ProbeGridOptions } from '../../probeGrid.ts';
import { ProbeSweeps } from '../../probeSweeps.ts';
import { octahedralEdgeFor } from '../../prefilterEnvMap.ts';
import { EnvironmentPrefilterPass } from '../../prefilterPass.ts';
import { packIesAtlas } from '../../iesProfile.ts';
import { decalBandTop, fixtureAtlasLayout, fixtureAtlasTexels } from '../../fixtureAtlas.ts';
import { resolveSurfaceScene, WEATHER_FLOATS, resolveWeather } from '../../surfaceScene.ts';
import type { AreaLightSource } from '../../areaLights.ts';
import { MAX_AREA_LIGHTS } from '../../areaLights.ts';
import {
  areaShadowLayerCount,
  castingRange,
  createResolvedAreaShadows,
  firstAreaShadowLayer,
  AreaShadowSet,
} from '../../areaShadowSet.ts';
import type { PhotometricProfile } from '../../iesProfile.ts';
import { equirectToCubeFaces } from '../../equirectToCube.ts';

import { SKY_FRAG, skyVertFor } from '../../shaders/sky.ts';
import {
  DEPTH_CUTOUT_FRAG,
  DEPTH_CUTOUT_VERT,
  DEPTH_FRAG,
  DEPTH_INSTANCED_ANIMATED_CUTOUT_VERT,
  DEPTH_INSTANCED_ANIMATED_VERT,
  DEPTH_INSTANCED_CUTOUT_VERT,
  DEPTH_INSTANCED_VERT,
  DEPTH_SKINNED_VERT,
  DEPTH_VERT,
} from '../../shaders/depth.ts';
import { OCTAHEDRAL_EDGE, PointShadowArray, strideLayers } from '../../pointShadowArray.ts';
import { SunShadowArray, type SunShadowLayer } from '../../shadowMap.ts';
import { SunLayersFilled } from '../../sunLayersFilled.ts';
import { SunPasses } from '../../sunPasses.ts';
import type { OcclusionAir } from '../../ambientOcclusionPass.ts';
import { checkContext, countContext } from '../../heldMemory.ts';
import type { HeldBytes, HeldMemory } from '../../heldMemory.ts';
import { POINT_SHADOW_SAMPLER, PointShadowSystem } from '../../pointShadowSystem.ts';
import type { ShadowLight } from '../../pointShadowSystem.ts';
import { castsDepth, glassOf } from '../../shadowCasters.ts';
import { GlassCasterList, type GlassReplaySink } from '../../glassCasters.ts';
import { SunGlassTint } from '../../sunGlassTint.ts';
import { GlassTintPrograms, type GlassTintProgram } from './glassTintPrograms.ts';
import type { SceneCasterMaterial, ShadowCasterSink, ShadowCasters } from '../../shadowCasters.ts';
import { captureStaticDraws, replayStaticDraws } from '../../staticDraws.ts';
import type { StaticDrawsHandle, StaticDrawsList } from '../../staticDraws.ts';
import { FACE_COUNT, PointShadowMap, type PointGlassDraw } from '../../pointShadowMap.ts';
import { createResolvedPointShadows, DEFAULT_SOURCE_RADIUS } from '../../pointShadowImage.ts';
import {
  createBakeScratch,
  facesFor,
  runPointShadowBakes,
  selectCastingLights,
} from '../../pointShadowBudget.ts';
import {
  DIRECTIONAL_SHADOW_UNITS,
  SUN_GLASS_TINT_TEXTURE_UNIT,
  POINT_GLASS_TINT_TEXTURE_UNIT,
  LIVE_POINT_SHADOW_MAPS,
  MAX_POINT_LIGHTS,
  NORMAL_TEXTURE_UNIT,
  ORM_TEXTURE_UNIT,
  POINT_SHADOW_POOL,
  POINT_SHADOW_UNITS,
  CLUSTER_TABLE_TEXTURE_UNIT,
  EMISSIVE_TEXTURE_UNIT,
  ENVIRONMENT_TEXTURE_UNIT,
  SURFACE_TEXTURE_UNIT,
  bindPointLights,
  REFRACT_SCENE_TEXTURE_UNIT,
  DRIFT_LIGHT_ATLAS_TEXTURE_UNIT,
  DRIFT_LIGHT_INDEX_TEXTURE_UNIT,
  COOKIE_TILE,
  FIXTURE_ATLAS_TEXTURE_UNIT,
  SURFACE_EFFECTS_TEXTURE_UNIT,
  PARTICLE_DEPTH_UNIT,
  PARTICLE_SPRITE_UNIT,
} from '../../lightBudget.ts';
import { resolveRenderQuality } from '../../renderQuality.ts';
import type { RenderQuality, RenderQualityOptions } from '../../renderQuality.ts';
import { drawingBufferSize } from '../../drawingBuffer.ts';
import type { BufferSize } from '../../drawingBuffer.ts';
import { Mesh, createMeshIncremental } from '../../mesh.ts';
import type { IncrementalMesh } from '../../mesh.ts';
import type { MeshData } from '../../mesh.ts';
import type { MeshOptions, PrepareOptions } from '../api.ts';
import { SurfaceTexture } from '../../surfaceTexture.ts';
import { sceneCaptureTexels } from '../../sceneCapture.ts';
import { GlSceneCaptureTarget } from './sceneCaptureTarget.ts';
import { glCompressedFormats } from '../../glCompressed.ts';
import type {
  CompressedTextureFormat,
  CompressedTextureSource,
  SurfaceSource,
} from '../../compressedSource.ts';
import type { SurfaceMaterial, SurfaceTextureOptions } from '../../surfaceTexture.ts';
import { PlumeRenderer } from '../../plumeRenderer.ts';
import {
  bindSunShade,
  createSunShade,
  resolveSunShade,
  type SunShade,
  type SunShadeScene,
} from '../../sunShade.ts';
import { createWaterShade, resolveWaterShade, type WaterShading } from '../../waterShade.ts';
import { createEnvironment } from '../../environment.ts';
import { createScatterDeform, resolveScatterDeform } from '../../scatterDeform.ts';
import { NO_WIND_PLACES } from '../../windPlaces.ts';
import type { WindPlaces } from '../../windPlaces.ts';
import type { ScatterDeform } from '../../scatterDeform.ts';
import {
  CLEAR_AIR,
  depthToClipFor,
  createResolvedLightVolume,
  resolveLightVolume,
  volumeMediumGain,
} from '../../lightVolumeDraw.ts';
import type { PlumeOptions, PlumePlacement } from '../../plumeRenderer.ts';
import { WaterRenderer } from '../../waterRenderer.ts';
import { WaveOverEye, type OverEye } from '../../waveOverEye.ts';
import type { WaterBehind, WaterBody } from '../../waterRenderer.ts';
import { CausticsRenderer } from '../../causticsRenderer.ts';
import type { CausticSheet } from '../../causticsRenderer.ts';
import { ATMOSPHERE_UNIFORMS, bindAtmosphere } from '../../atmosphere.ts';
import type { Atmosphere } from '../../atmosphere.ts';
import { PlanarReflection } from '../../planarReflection.ts';
import { InstancedMesh } from '../../instancedMesh.ts';
import { emissiveGainOf, resolveEmission } from '../../emissiveGain.ts';
import { ParticleBatch } from '../../particleBatch.ts';
import { fadesAsCard } from '../../particleMaterial.ts';
import type { ParticleBatchOptions } from '../../particleBatch.ts';
import type { DeviceParticles, ParticleInstances } from '../../particlePool.ts';
import { BoltBatch } from '../../boltBatch.ts';
import type { BoltSegments } from '../../boltPool.ts';
import { LineBatch } from '../../lineBatch.ts';
import type { LineSegments } from '../../linePoints.ts';
import type { InstanceData } from '../../instancedMesh.ts';
import { SCATTER_DEPTH_VERT, SCATTER_FRAG, SCATTER_VERT } from '../../shaders/scatter.ts';
import { FlockRenderer } from '../../flockRenderer.ts';
import { TextRenderer } from '../../textRenderer.ts';
import { SdfTextRenderer } from '../../sdfTextRenderer.ts';
import type { SdfFont } from '../../sdfFont.ts';
import type { SdfTextStyle } from '../../sdfTextLayout.ts';
import {
  MOTION_BLUR_MAX_UV,
  OBJECT_BLUR_UNKEPT,
  RUSH_REACH_UV,
  clampMotionShare,
} from '../../vertexDefaults.ts';
import { OUTPUT_TRANSFORM_CODE } from '../../vertexDefaults.ts';
import { gradeColorInto } from '../../gradeColor.ts';
import { interfaceGrade, passGradeCode, passGradeExposure } from '../../passGrade.ts';
import type { DisplayRange } from '../../displayRange.ts';
import {
  DEFAULT_FILMIC_CURVE,
  FILMIC_CLAMPED,
  FILMIC_CONSTANTS,
  FILMIC_WITHOUT_COMPOSITE,
  resolveFilmicCurve,
  type FilmicCurve,
} from '../../filmicCurve.ts';
import type { RenderBackend } from '../api.ts';
import { deviceSnappedCellSize } from '../../textLayout.ts';
import type { TextStyle } from '../../textLayout.ts';
import { WindStreakRenderer } from '../../windStreakRenderer.ts';
import type { WindStreakOptions } from '../../windStreakRenderer.ts';
import type { WindField } from '../../windField.ts';
import type { FlockParams } from '../../flockRenderer.ts';
import { InstancedBatch } from './instanced.ts';
import { GlBoneAnimation } from './boneAnimations.ts';
import { packBoneAnimation } from '../../boneAnimation.ts';
import type { BoneAnimationClip, BoneAnimationHandle } from '../../boneAnimation.ts';
import {
  BONE_PLACES_TEXTURE_UNIT,
  BONE_TURNS_TEXTURE_UNIT,
  INSTANCE_CLOCKS_TEXTURE_UNIT,
} from '../../lightBudget.ts';
import type { InstancedOptions, MeshInstances } from '../../instances.ts';
import { cutoutOf } from '../../cutoutCaster.ts';
import { CasterGather } from '../../casterGather.ts';
import type { CasterKind } from '../../casterGather.ts';
import { cutoutCode, resolveCutout } from '../../cutoutDither.ts';
import type { CutoutResolve } from '../../cutoutDither.ts';
import type { CutoutCaster } from '../../cutoutCaster.ts';
import type { SurfaceTextureHandle } from '../api.ts';
import { materialHasMaps, noteMapsWithoutUvs } from '../../mapsWithoutUvs.ts';
import { VIEW_MODEL_DEPTH_SHARE, fartherCamera, viewModelDepthRange } from '../../viewModel.ts';
import { createFallingNumbers, createShelter, type Precipitation } from '../../falling.ts';
import { FallingRenderer, type FallingProgram } from '../../fallingRenderer.ts';
import {
  LIT_FEATURE_SWITCH,
  compiledOutUniforms,
  leanDraw,
  PART,
  noLitSwitches,
  type FrameLamps,
  type SurfacePart,
  type LitSwitch,
} from '../../shaders/flat/switches.ts';
import {
  NO_COORDINATES,
  NO_RELIEF,
  SHARED_COLOR,
  SHARED_GLOW,
  withoutVaryingsGlsl,
} from '../../shaders/flat/absentVaryings.ts';
import { leanBound } from '../../shaders/flat/lean.ts';
import { isLong } from '../../shaders/flat/registers.ts';
import { LEAN_COMPILE_FRAMES, leanProgramKey, LeanPrograms, type LeanAsk } from './leanPrograms.ts';
import {
  LightBlock,
  lightsInBlock,
  putAreaLights,
  putAreaShadows,
  putPointLights,
  putPointShadows,
  putWeather,
} from '../../lightBlock.ts';
import { IDLE_AFTER_FRAMES, litTarget, type LitTarget } from './litTarget.ts';
import {
  poseBounds,
  validatePointSkin,
  validatePointSkinRange,
  validatePose,
  type PointSkinData,
} from '../../pointSkin.ts';
import { GlPointSkin, createPointSkinPose, type PointSkinPose } from './pointSkinFeedback.ts';

/**
 * How many frames `firstFrameSettled` will ask before it stops asking.
 *
 * Two seconds at 120 Hz. A first frame has never taken anything like that, and a
 * driver whose fence never signals is a driver that must not be able to hold a
 * consumer's loading screen up for the rest of the session.
 */
const FIRST_FRAME_MAX_WAITS = 240;

/** Reused each frame: which shader light slot each bound cubemap serves. */

export type { ShadowCasterSink, ShadowCasters } from '../../shadowCasters.ts';

export type { Environment };

/**
 * How many frames running a map must be stale before its bake is treated as one that
 * will not stick.
 *
 * Three, so a light that is nudged once and then stops keeps its place in line, and a
 * light that has not held an image across three consecutive frames stops competing with
 * lights whose bakes last. A single good frame clears it, so settling is immediate.
 */

/** Sixteen numbers that change nothing, for a matrix uniform nobody is sampling. */
const IDENTITY_MAT4: ReadonlyMat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** A rectangle of the canvas, in CSS pixels from its top-left corner — i.e. a `DOMRect`. */
export interface InsetRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface SkyColors {
  top: Vec3;
  horizon: Vec3;
  deep: Vec3;
  sunDir: Vec3;
  sunColor: Vec3;
  /** Apparent angular radius in radians; independent from emitted light. */
  sunAngularRadius: number;
  moonDir: Vec3;
  moonColor: Vec3;
  /** Apparent angular radius in radians; independent from emitted light. */
  moonAngularRadius: number;
  /** 0..1 across the lunar cycle. */
  moonPhase: number;
  nightFactor: number;
  /** Accumulated cloud drift, metres of texture travel on each axis. */
  cloudOffsetX: number;
  cloudOffsetZ: number;
  /**
   * How much of that thin layer of cloud is drawn, 0 to 1. 1 unless stated; 0 for a clear sky, or for one whose
   * clouds something else draws.
   */
  clouds?: number;
  /** Its stars: how many, how bright, how much they twinkle and by which clock, and how far the sky has turned. As an eye sees them, standing still, where left out. */
  stars?: SkyStars;
  /**
   * Draw the sky from real air rather than from the colours above: a table from `buildAirTable` and the lights
   * outside it. `top`, `horizon`, `deep` and `sunColor` are then not read by this draw, though what else asks a
   * sky for its colours still does, so fill them from `resolveSkylight`. Absent or null, the authored sky.
   */
  air?: SkyAir | null;
}

/**
 * The whole WebGL2 surface of the engine. No raw `gl` calls may exist outside
 * this directory (AGENTS.md): a shadow pass, a flat-shaded mesh pass, a sky
 * pass, and any number of plume batches.
 */
/**
 * How far a press reaches into the foliage, metres, and how much of a plant it takes.
 *
 * A little wider than a body, so a character leaves a path rather than a line of holes;
 * 80% of the height, because grass that flattens completely reads as grass that has
 * been deleted. Passing through foliage has to move it, so that it reads as being
 * pressed down toward the ground rather than as vanishing.
 */
/**
 * How far an overlay mesh is pulled toward the camera — see `drawMesh`.
 *
 * Both terms are in the units `glPolygonOffset` takes: the slope factor multiplies
 * the polygon's own depth gradient, and the constant is in smallest-resolvable-depth
 * units. Negative pulls toward the viewer.
 *
 * Deliberately small. It has to beat rounding at a coincident surface, which is one
 * or two units, and it must not be large enough to pull a kerb out through a wall it
 * genuinely stands behind — two units is a fraction of a millimetre at the distances
 * a kerb is read at, and grows with distance exactly as the ambiguity does.
 */
/**
 * Depth offset applied per layer — see `drawMesh`.
 *
 * **The slope term does not scale with the layer, and that is the whole point of
 * splitting these two.** It multiplies the polygon's own depth gradient, which at a
 * grazing angle is enormous: one pixel of a deck seen almost edge-on spans a large
 * depth range, so a slope factor that is safe head-on can drag a flush marking metres
 * toward the camera and out in front of geometry that genuinely stands over it. Scaled
 * by the layer as well, it did exactly that: on a terrace, elements *underneath* the
 * main platform showed through it at certain camera angles, as if trying to emerge
 * from beneath something standing over them.
 *
 * So the slope term is **zero**, and the constant term carries the whole ordering.
 *
 * Zero rather than one, in the end, because the slope factor is the only part of this
 * that depends on where the camera is — it multiplies the polygon's own depth gradient —
 * and "certain camera angles" was the one constant in every report. A constant offset
 * biases a layer by the same amount from every direction, so it can order two surfaces
 * without ever being able to drag one out through the other as the view swings round.
 *
 * Kept as a named constant at zero rather than deleted: the next person to see a flush
 * marking lose to its floor at a grazing angle will reach for a slope factor, and this is
 * where the reason not to is written down.
 */

/**
 * Re-exported from the depth convention, which is where the ceiling and the offset it scales now
 * live together — one decision, read by this backend around a draw and by the other one inside a
 * pipeline. Kept exported from here because the barrel has always named it from this module.
 */
export { MAX_DEPTH_LAYER } from '../../depthConvention.ts';

/** The identity tint, handed back after any draw that asked for one. See `drawMesh`. */
/** The far corner of no highlight box: what an environment that names none reads. */
const NO_HIGHLIGHT: readonly number[] = [0, 0, 0];

const WHITE_TINT = new Float32Array([1, 1, 1]);
/** The clear over a page, which is the background itself. */
const NO_LIGHT: Readonly<Vec3> = [0, 0, 0];
/** The lit stage's clip plane when there is no mirror: zero, which clips nothing. */
const NO_CLIP_PLANE = new Float32Array(4);

/**
 * What a film should do beyond shimmering, which until now was nothing.
 *
 * **A wet street at night is defined by everything above it appearing twice**, and `sheen`
 * cannot supply that: it is an interference pattern, so raising it makes a road oilier rather
 * than wetter. This is the other half, kept a separate number for exactly that reason.
 *
 * Requires a planar reflection to have been rendered this frame for the plane the film lies on,
 * which needs `RenderQuality.planarReflections` where the scene has no water to allocate one.
 * Absent or zero means the pass behaves as it always did, so nothing that predates it moves.
 *
 * **New, and honestly reported: the plumbing is proven and the look is not.** Measured on
 * `demo/nightStreet.ts` held at frame 900, turning it from 0 to 1 changes 46,129 pixels and the
 * largest change to any channel is **12 of 255**, so it is present and it does not yet read as a
 * mirror. The reason is believed to be the film's own coverage alpha, which scales the mirrored
 * term along with everything else, and a camera angle that keeps the grazing weight small. That
 * is a weighting to tune rather than a mechanism to find, and the rig is where to tune it:
 * `?scene=7&model=car&hold=900&wet=1` against `&wet=0`. Do not assume it looks right because it
 * compiles.
 */
export interface FilmOptions {
  /**
   * How much of the mirrored scene shows through, 0 to 1.
   *
   * Weighted by the viewing angle on top of this, because that is what a reflection does: a wet
   * surface underfoot shows almost nothing and the same surface down the street shows everything.
   */
  readonly reflectionStrength?: number;
  /**
   * The plane the film lies on, defaulting to 0.
   *
   * Only used to check it against the plane the reflection was rendered for, so a film on a
   * different plane gets no mirror rather than somebody else's. A patch lifted a centimetre clear
   * of the road still names the road's own height: the lift is to stop it fighting for the depth
   * buffer, not a different plane to mirror across.
   */
  readonly reflectionPlaneY?: number;
  /**
   * How rough the film's own surface is, 0 to 1. Zero is a mirror, which is what this pass was.
   *
   * A film had one finish before this and it was the wrong one for the commonest use: a wet road
   * is water lying *in* aggregate, so the stone under it scatters the reflection into a smear.
   * Without this, a patch of film over a textured surface met it at a hard rim with mirror on one
   * side and stone on the other — and softening the patch's coverage does not touch it, because
   * the alpha was never what the eye was reading there.
   *
   * Displaces the reflection rather than blurring it. A rough surface scatters what it reflects
   * rather than softening it, so a lamp becomes a streak and not a soft disc; it is also the only
   * affordable choice, since the mirror has no mip chain and an honest blur costs taps.
   */
  readonly roughness?: number;
  /**
   * How coarse that roughness is, in bumps per metre. Defaults to 60.
   *
   * The same quantity `setSurfaceRelief` takes, and **matching the two is the point**: given the
   * same field at the same scale, the water is broken up by the aggregate the dry surface beside
   * it is already showing, and the wet and the dry stop reading as two materials. Ignored when
   * `roughness` is zero.
   */
  readonly roughnessCyclesPerMetre?: number;
}

/**
 * The two things a volume of light can have beyond its shape. See `drawLightVolume`.
 *
 * Both default to nothing, and that is not only compatibility: a torch beam is a smooth cone
 * and should stay one. These are what turn a beam into a shaft of daylight, which is a
 * different phenomenon that happens to be drawn by the same pass.
 */
export interface LightVolumeDrawOptions {
  /**
   * How much structure the air in the beam has, 0 to 1. Zero computes nothing.
   *
   * A shaft of sun through a window is not smooth: what is lit is the dust in it, and the dust
   * is uneven. Useful values are low, around 0.2 to 0.5; past that the beam reads as smoke.
   */
  readonly dust?: number;
  /** Metres per cell of the dust field. Around a metre for motes, several for weather. */
  readonly dustScaleM?: number;
  /**
   * Where the dust field has drifted to, in metres. Defaults to standing still.
   *
   * A position rather than a rate, so this pass never reads a clock and a caller asking for
   * the same instant twice gets the same frame. Air moves with the scene's wind, so the drift
   * to hand it is the one `WindField` has already accumulated — the same value the smoke and
   * the grass are answering to, which is what stops a shaft of dust drifting one way while the
   * smoke beside it goes another.
   */
  readonly driftM?: Vec3;
  /**
   * How much the sun's own shadow map cuts the volume, 0 to 1. Zero samples nothing.
   *
   * **The directional light, which is to say the sun.** A shaft through a window carries the
   * bars of that window because the light did; without this the floor under a mullioned window
   * is barred and the shaft above it is smooth, and one frame disagreeing with itself about
   * where the light went is most of what reads as fake. A beam from a lamp is not sunlight and
   * wants this left at 0, which is why it is a per-draw amount and not a renderer setting.
   *
   * Needs `env`, and needs the renderer built with `directionalShadows`. Without either it is
   * ignored rather than throwing, because this is a frame-loop call.
   *
   * The occlusion is evaluated at every step of the march, so this is a shadow carried through
   * the air rather than stamped on a surface. What it still does not do is let one volume
   * shadow another behind it: each is integrated on its own.
   */
  readonly sunShadow?: number;
  /**
   * Where the sun's shadow map is, which `sunShadow` needs; and the water the eye is in, in which a beam is lost with distance as
   * everything is. `medium` stands in for it there. Told of neither, a beam is drawn as in the air.
   */
  readonly env?: Environment;
  /**
   * The air this volume stands in, and the density at which it reads at full strength.
   *
   * **A beam is only as visible as the medium it is lighting**, and until 2026-08-28 nothing
   * here knew what the weather was: the same headlight cone was drawn in clear air and in thick
   * fog, because `strength` is a number a caller authored once. Given this, the cone fades out
   * as the air clears and blooms as it thickens, which is what turns fog from a filter over the
   * frame into something that changes how the road is read.
   *
   * `fullAtDensity` is in the units of `Atmosphere.fogDensity` and is the density at which the
   * beam is drawn exactly as authored; below it the beam is proportionally dimmer, above it
   * nothing further happens. Absent means the beam ignores the weather, which is every volume
   * drawn before this existed and every torch beam indoors.
   *
   * Density is read at the *volume's* own height rather than the camera's, so a car in a valley
   * of fog seen from the ridge above carries its own weather.
   */
  readonly medium?: {
    readonly atmosphere: Atmosphere;
    readonly fullAtDensity: number;
  };
  /**
   * Where the drawn volume starts along its own +Z, matching the `nearM` its hull was built
   * with. Defaults to the apex.
   *
   * The march is clipped to the same slab the hull covers, so a shaft that is a slice taken
   * far down a very wide cone has to say where its slice begins or the walk starts at an apex
   * above the roof and integrates air that was never drawn.
   */
  readonly nearM?: number;
}

/**
 * The two things a translucent draw can turn off. See `Renderer.drawTranslucentMesh`.
 *
 * Both default to `true`, which is the world exactly as it drew before this existed: lit,
 * fogged, shaded like everything else. An options object rather than a positional boolean —
 * `drawTranslucentMesh(mesh, model, opacity, false)` reads as a flag on the call rather than
 * as a description of what got drawn, which `AGENTS.md` rules out for the same reason a bare
 * boolean is refused everywhere else in this file.
 */
export interface TranslucentMeshOptions {
  /**
   * Add this surface's light to what is behind it instead of covering it: a glow, a beam, a pool
   * of light under a lamp. Its colour times its opacity is added and nothing is darkened, so black
   * is invisible and overlapping glows brighten — which is why such surfaces are authored nearly
   * black where they fade. **Order does not matter** to a sum, so an additive draw is never held
   * for the order-independent pass; it is drawn where it is asked for. Write depth off with it
   * (`depthWrite: false`) or a glow hides the glows behind it.
   */
  /**
   * Drawn into the picture a reconstruction resolves, rather than after it. For a surface that
   * moves with what it lies on — a glow on a wall, a pane in a window — whose one motion is that
   * surface's, so the resolve can carry it with the surface.
   *
   * **Late is the default, and it is right for anything else.** A translucent surface writes no
   * depth the motion pass could test and may move apart from what shows through it — a caption
   * over a moving car — so a history can only smear it; after the upscale it is sharp and has none.
   * **What late gives up** is the edge: drawn unjittered against a depth the jittered render
   * covered, it meets a silhouette the render drew differently every frame, and a glow along an
   * edge is let through on one frame and not the next. Reconstructed, it is resolved with the edge.
   *
   * Only a reconstructing frame draws anything late, so this changes nothing on WebGL2 or with
   * `reconstruction` off. An order-independent blended set replays where it replays.
   */
  readonly reconstructed?: boolean;
  readonly additive?: boolean;
  /**
   * `false` draws the mesh exactly its own vertex colour times its own texture, with no
   * ambient, sun, point lights, specular, reflectivity, grain or emissive touching it —
   * three.js calls this `meshBasicMaterial`. For a glow shell, a flat backdrop plate or
   * anything else whose art direction says "this colour, unconditionally."
   */
  readonly lit?: boolean;
  /**
   * `false` keeps this draw out of the atmospheric haze and the underwater tint, both —
   * see the shader's own comment on `uFogEnabled` for why the two travel together and what
   * a draw that opts out of both gives up.
   *
   * Independent of `lit`: an unlit marker at the edge of view range can still want to fade
   * into the haze, so the two are separate switches rather than one covering both.
   */
  readonly fog?: boolean;
  /**
   * `false` skips the *tone curve* for this draw, keeping the colour-space conversion — which
   * is exactly what three.js's `toneMapped: false` does and what it is for.
   *
   * **A meter is not a surface.** ACES is a photographic response: it compresses highlights and
   * desaturates as it goes, which is right for a world made of light and wrong for a swatch
   * whose colour *is* the reading. A spectrum bar authored at `#00d84a` renders through the
   * curve as `(106, 213, 102)` — a pale sage where the author wrote a pure green — and the
   * error cannot be dialled out of the source colour either: the AP1 matrix mixes channels, so
   * that stop's red is pinned at 113 of 255 even with the input's red at zero. There is no
   * value a caller can author that comes out right, which is why this is a switch rather than a
   * tuning problem.
   *
   * **Honoured where this pass grades itself, which is a renderer with no composite.** With one,
   * the frame is graded as a whole after every pass has written into it, and no per-draw flag
   * can reach back through that; the draw is graded like everything else. That is a real limit
   * of grading once at the end rather than per material, stated rather than hidden: three.js
   * can honour it always because it tone maps inside every material's own fragment stage.
   */
  readonly toneMapped?: boolean;
  /**
   * How far this surface bends what is behind it, in screen UV at the frame's own resolution.
   *
   * **0 is off and is the default, which is what every call that predates this means**, so no
   * existing draw and no published scene moves by a bit.
   *
   * Translucent only, and that is a statement about what the branch reads rather than a
   * restriction: it samples the colour drawn *before* this surface, and an opaque draw has
   * already occluded it.
   *
   * **What it costs is one copy of the frame's colour**, taken at the first refracting draw of a
   * frame and reused by every later one. So glass does not refract other glass — which is right,
   * a pane behind a pane should show the room — and opaque geometry drawn *after* the first pane
   * is missing from what that pane shows. Draw the world, then the glass.
   */
  readonly refraction?: number;
  /**
   * What survives one metre of this medium, per channel. White is clear glass and is the default.
   *
   * **Beer-Lambert, stated in the units a caller thinks in.** The transmitted colour is
   * `pow(tint, pathLength)`, which is `exp(-absorption * d)` with `absorption = -log(tint)`. What
   * it costs is that a caller holding absorption coefficients from a reference converts them
   * once; what it buys is that clear glass is `(1, 1, 1)` with no special case, and that there is
   * no `log(0)` at the API to trap on.
   *
   * **Named apart from `tint` below, which is a different quantity on the same object.** That one
   * multiplies the surface's own colour; this one absorbs what passes *through* it. A draw wanting
   * a coloured pane that does not bend already has the first, and one name for both would be a
   * noun lying about what it does.
   *
   * Does nothing without `refraction`, deliberately.
   */
  readonly refractTint?: Vec3;
  /**
   * Metres of medium at `dot(N, V) = 1`, multiplied by the per-vertex channel's `.w` lane.
   *
   * The lane is optional and absent means 1.0, so a mesh carrying no channel refracts at exactly
   * this thickness. **An instanced draw cannot carry the lane at all** — location 13 is the
   * instance matrix, and `InstancedMesh` refuses a channelled mesh at construction — so an
   * instanced refracting draw is uniform in thickness rather than wrong.
   *
   * The path a ray takes is this divided by `dot(N, V)`, so a pane seen edge-on absorbs more than
   * the same pane seen face-on. That is what makes a glass edge go green while its middle stays
   * clear, and it is the whole difference between this and a flat tint.
   */
  readonly thicknessM?: number;
  /**
   * Glass: the pane shows what is behind it, by how much it lets through and how little it reflects
   * at the view angle, blurred by how frosted it is, tinted, and glowing with the lights behind it.
   * It keeps its own lighting and highlight, which `refraction` alone replaces. Absent, or letting
   * nothing through, is not glass. See `glass.ts`; `refraction` still bends what a pane shows.
   */
  readonly glass?: GlassOptions;
  /**
   * Over how many metres this draw fades where it comes near what is behind it: dust and sand along the ground, mist over water, smoke through a door. 0, a hard edge, unless said.
   *
   * **It reads the frame's depth as it stands at this draw**, so what is to show through comes first, and it needs `screenEffects`. Not together with `refraction` or `glass`, which have
   * the same place in the shader: those win, and the edge is hard. In a mirror and a probe it is hard as well.
   *
   * For a sheet that thins out toward its rim give its corners an opacity of their own: the third number of the four in `MeshData.channel`, where 1 is all of it.
   */
  readonly softDepth?: number;
  /**
   * Whether this draw writes depth. `true`, which is what it has always done, unless a caller
   * says otherwise.
   *
   * **Writing depth is right for a piece and wrong for a set of them.** A sign hung in the air
   * has to occupy the depth buffer or the sky, drawn last over everything the world left
   * untouched, paints straight over it — that is why this pass writes depth at all, and the
   * reason is in `drawTranslucentMesh`'s own docstring. But depth written by a blended surface
   * *rejects* the blended surfaces behind it, so a model whose interior is blended draws the
   * first of each overlapping pair and discards the rest, and which one is first is the order
   * the caller happened to submit in.
   *
   * So `false` is the tool for the second case: a set of blended surfaces that belong to one
   * object and have to blend through each other. Measured on an imported vehicle, a quarter of
   * whose materials declare a blend: 96 interior surfaces drawn against the shell they sit
   * inside.
   *
   * **What it costs, and it is the whole reason this is not the default.** Nothing in the depth
   * buffer means nothing to sort by, so the caller owns the order — draw back to front, or accept
   * that two surfaces overlapping in view blend in submission order. And a surface that writes no
   * depth cannot occlude the sky. A caller wanting both wants the pieces sorted and this left
   * alone.
   *
   * **And depth a blended surface writes is where the frame's depth-reading passes stop.** The
   * global medium marches to it on both backends, and on WebGPU ambient occlusion, the temporal
   * resolve and motion blur take it for the surface too. Right for a pane that is most of a pixel's
   * colour; wrong for a faint sheet. A bought courtyard's dirt decals stand a centimetre off their
   * stone and overhang every corner they wrap, and the haze stopped at each overhang, a clear band
   * down a pier's whole height. A decal lying on an opaque surface needs no depth to hold the sky
   * off, since the surface under it already does, so `false` costs it only an order among decals.
   */
  readonly depthWrite?: boolean;
  /**
   * Orders geometry that occupies the same surface as other geometry, exactly as `drawMesh`'s
   * parameter of the same name and with the same ceiling.
   *
   * A decal lying on the surface it decorates is coplanar with it, and coplanar surfaces do not
   * merely tie: their interpolated depths are equal in exact arithmetic, so which one survives is
   * decided per pixel by which way the rounding fell. `drawMesh` has had the answer since the
   * defect turned up in six places in one session, and this call did not — so the same marking
   * declared over the same slab was ordered when it was opaque and a coin toss when it blended.
   *
   * A higher layer wins wherever two surfaces coincide. 0, the default, is the base world and
   * takes no offset at all.
   */
  readonly depthLayer?: number;
  /**
   * A per-draw colour multiplier, exactly as `drawMesh`'s fourth argument.
   *
   * **Here rather than as a fifth positional parameter**, because it belongs to the same set of
   * per-draw decisions the rest of this interface holds and a fifth argument after an options bag
   * reads as an afterthought.
   *
   * It exists because the opaque and blended paths were not interchangeable for a caller that
   * tints: a consumer fading a coloured model in — every surface translucent for the length of the
   * fade — lost its colour for exactly as long as the fade ran and then snapped to it. Reported
   * from a game whose cars arrive that way.
   */
  readonly tint?: Vec3 | null;
}

/** Handed to the shader when a batch has no press field. See `drawScatter`. */

/**
 * What a contributed pass pre-multiplies its projection by on this backend: nothing.
 *
 * Stated rather than left as an absence, because the field has to be answered honestly by both
 * backends — the 2026-08-13 rule about a missing property being `undefined` and `undefined` in
 * arithmetic being a picture rather than an error.
 */
/** How many bumps a metre a surface's relief has where nobody says. See `setSurfaceRelief`. */
const RELIEF_CYCLES = 60;
const IDENTITY_CLIP = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** Standing still, for a caller that asked for dust and not for wind. */
const NO_DRIFT: Vec3 = [0, 0, 0];

/** Whether two matrices hold the same sixteen numbers. */
function sameMatrix(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  for (let k = 0; k < 16; k++) if (a[k] !== b[k]) return false;
  return true;
}

/** What a model's program is kept under. */
const modelProgramKey = (variant: string, kind: ModelKey, half: SkinHalf = 'whole'): string =>
  `${variant}|${kind}|${half}`;
/** How often `ready` asks the driver whether a program is done, and how many times before waiting. */
const READY_POLL_MS = 4;
const READY_MAX_POLLS = 500;

/** The halves a skin draws under the screen-space blur, each a program of its own. */
const SPLIT_SKIN_HALVES = ['scene', 'diffuse', 'albedo'] as const;

/** A lit program with its uniform table, as every flat program is kept. */
interface FlatProgram {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation>;
}

/** The vertex variant a draw takes, and its program where it is not the plain one. */
interface DrawVariant {
  /** What a model's program is keyed by: `plain`, `skinned8`, `cloth4m` and the rest. */
  name: string;
  skinned: boolean;
  morphed: boolean;
  cloth: { binding: GlClothBinding; particles: GlClothParticles } | null;
  clothed: FlatProgram | undefined;
  program: WebGLProgram | null;
  uniforms: Record<string, WebGLUniformLocation>;
}

/** One gathered caster's placement, for the draw that follows it. */
const CASTER_MODEL = new Float32Array(16);

export class WebGL2Renderer implements RendererApi {
  /**
   * Private on purpose. The GL context never leaves this directory, so a
   * second backend (WebGPU) stays a contained
   * addition rather than a rewrite of every caller. Resources are created
   * through the factories below.
   *
   * **`registerPass` is the one exception, and it is a deliberate one.** A package that draws
   * cannot be given a lowest common denominator of two APIs without inventing a second renderer,
   * so `PassContext` hands over this context by name and the WebGPU encoder by another. The
   * reason above is unharmed: what kept the second backend a contained addition was that no
   * *caller* holds a GL type, and a contributor that asks for one branches on the backend it
   * asked for.
   */
  private readonly gl: WebGL2RenderingContext;

  private readonly canvas: HTMLCanvasElement;
  /** Whether the page shows where nothing is drawn. See `RenderQualityOptions.transparentCanvas`. */
  private readonly overPage: boolean;
  /** Its size on the page, kept so an overlay asking each frame lays nothing out. */
  private readonly cssBox: CssBox;
  private readonly contextLostListeners: (() => void)[] = [];
  private readonly contextRestoredListeners: (() => void)[] = [];

  /** Removes the canvas listeners `attachContextLoss` installed. See `dispose`. */
  private readonly detachContextLoss: () => void;
  private disposed = false;

  /**
   * Whether the drawing context is currently gone.
   *
   * Every GL entry point below returns early while this is true, and that is a
   * reliability fix rather than an optimisation. A lost context does not stop the
   * caller's frame loop — `requestAnimationFrame` keeps firing, the game keeps calling
   * `beginFrame`, and every object this renderer holds now belongs to a context that no
   * longer exists. The browser answers each call with INVALID_OPERATION, so a single
   * loss becomes an unbounded flood of "object does not belong to this context" at sixty
   * frames a second, which buries the one message that mattered and makes the console
   * useless for finding the cause.
   *
   * It was reported as a wall of console errors after the picture stopped, with the
   * trace running through the frame loop — the renderer drawing long after there was
   * anything to draw to.
   *
   * Public so a consumer can skip its own per-frame work too; the guard here only makes
   * the engine's half harmless.
   *
   * **Asks the context, not only the event.** `webglcontextlost` is dispatched
   * asynchronously, so there is a window — however many calls the caller makes before
   * the task queue drains — in which the context is already dead and the flag is still
   * false. Every guard built on the flag alone fails open in that window, which is how a
   * `resize` reached `PlanarReflection.ensureSize` and threw FRAMEBUFFER_UNSUPPORTED
   * (0x8CDD) against a context that no longer existed.
   *
   * `isContextLost()` is the authority and is cheap. The flag is kept because it is what
   * `onContextLost` listeners fire from, and because it stays: a context that comes back is an
   * empty one, on which nothing this renderer holds exists.
   */
  get contextLost(): boolean {
    return this.contextLostFlag || this.gl.isContextLost();
  }

  private contextLostFlag = false;

  /**
   * The material texture `setSurfaceTexture` last bound, or `null` when albedo is off.
   *
   * A boolean alone used to be enough, because nothing between two `drawMesh` calls
   * ever touched `SURFACE_TEXTURE_UNIT`'s actual GL binding. `drawSdfText` does: the atlas
   * borrows that same unit for the length of one draw (see `SDF_TEXT_TEXTURE_UNIT`), so
   * after it returns the unit no longer necessarily holds what this flat-program state
   * still says it holds. This is what lets `drawSdfText` put the *right* texture back
   * rather than just a flag saying one should be there.
   */
  private currentSurfaceTexture: SurfaceTexture | null = null;

  /**
   * GPU time for the frame's three parts, when the driver will report it.
   *
   * Public because the consumer is a diagnostic, not the renderer: the game brackets
   * its own frame with `beginFrame`/`endFrame` and reads samples with `poll`.
   */
  /** Replaced when `gpuTiming` changes: read it each frame rather than keep it. */
  gpuTimer: GpuTimer;
  /** Whether the lit pass draws its lamp counts: `showLampCounts`. */
  private lampCounts = false;
  /**
   * The drawing-buffer density ceiling: the profile's `maxDevicePixelRatio`, moved by `setQuality` and re-read by every
   * `resize()`. A governor moves the share of it drawn, `scale`, and never this.
   */
  private maxDpr: number;
  /** The share of that density drawn: see `applyResolutionScale`. */
  private scale = 1;
  /** Area cap in pixels, 0 for uncapped. Mutable: see `setMaxDrawingBufferPixels`. */
  private maxDrawingBufferPixels: number;
  /** Reused by `resize`, which runs every frame and may not allocate. */
  private readonly budgeted: BufferSize = { width: 0, height: 0 };
  /** Per-frame bake planning scratch, sized once. See `pointShadowBudget.ts`. */
  /*
   * Pool-length, not shader-length: baking now covers the warm lights too, so these
   * index everything holding a slot. `bind` still reads only the shaded eight.
   */
  /**
   * How many frames running each slot has been stale, which light that was, and whether
   * that run is long enough to call the map chronically stale.
   *
   * A light that moves, or animates its radius, is owed a bake again the frame after it
   * gets one. Counting the run is what separates it from a static light that drifted once
   * and would then hold its image indefinitely, so the budget can serve the bake that
   * will *stick* first. The owner is tracked because pool slots change hands: a new light
   * in an old slot starts at zero rather than inheriting the last tenant's record.
   */
  /** The shaded lights that also cast, which is not the same list. See `updatePointShadows`. */
  private readonly castingWorldIndices = new Int32Array(POINT_SHADOW_POOL).fill(-1);
  /** Per-slot scratch for the bake round; see `runPointShadowBakes`. */
  private readonly bakeScratch = createBakeScratch(POINT_SHADOW_POOL);
  /**
   * **What this draws with now**, which `setQuality` moves at a frame boundary: read it where it is used rather than keep a
   * copy, and a change reaches that use.
   */
  get quality(): Readonly<RenderQuality> {
    return this.profile;
  }
  private profile: Readonly<RenderQuality>;
  /** What was asked for, before this part's clamp and this device's units: where the next `setQuality` starts from. */
  private askedQuality: Readonly<RenderQuality>;
  /** Whether a change waits for the next frame to begin, and who waits for it to be drawn. */
  private qualityPending = false;
  private readonly qualityWaiters: (() => void)[] = [];
  /** The fields this renderer has said it keeps, so each is said once. */
  private readonly qualityKeptSaid = new Set<QualityField>();
  /** The texture units this device offers the lit pass. See `fitUnits`. */
  private textureUnits = 16;
  /**
   * What `UNMASKED_RENDERER_WEBGL` calls this part, or `''` when the browser withholds it.
   *
   * Public because a bug report is worth more with it than without: every performance
   * report this project has acted on was read GPU-string first.
   */
  readonly rendererName: string;
  /**
   * Which backend is drawing, from the renderer rather than from the address bar.
   *
   * **`createRenderer` returns this too and says to report it and never infer it** — the
   * inference being a query string, which says what was *asked for* and is wrong in exactly
   * the case that matters, a silent fallback. A consumer holding only a renderer could not
   * ask before this existed, so it inferred or it said nothing.
   *
   * Not the same question as `rendererName`, which is the GPU's own string and identifies the
   * part rather than the API.
   */
  readonly backend: RenderBackend = 'webgl2';
  /**
   * Whether this part was recognised as one that cannot hold the profile it asked for, and
   * had its pixel terms clamped at construction. Carried into bug snapshots, so a report
   * says whether the clamp fired rather than leaving it to be inferred.
   */
  /**
   * How many times this renderer has emptied what a consumer drew into the sun's shadow map: a change of its size or its
   * layers. A consumer that draws its static layer once compares this with the count it drew at, and draws it again.
   */
  get shadowEpoch(): number {
    return this.shadowEpochCount;
  }
  private shadowEpochCount = 0;
  /** What the consumer last prepared, so lamp shadows switched on while the game runs are prepared for it. */
  private preparedLights: readonly ShadowLight[] | null = null;
  private preparedAreaLights: readonly AreaLightSource[] = [];
  /**
   * How many times this renderer has changed what its probes' layers should hold while some of them hold what was drawn
   * before: `environmentPrefilter` or its samples, or the probes' size. The layer last filled it fills again by itself,
   * from the capture that still holds its source, so one environment picture needs nothing; layers baked earlier from the
   * scene only their baker can draw, so a consumer that bakes compares this with the count it baked at, and bakes again.
   */
  get probeEpoch(): number {
    return this.probeEpochCount;
  }
  private probeEpochCount = 0;
  /** The probe array's layer whose source the capture still holds: the one filled last, or -1. */
  private probeSourceLayer = -1;

  get capabilityClamped(): boolean {
    return this.clampedForPart;
  }
  private clampedForPart = false;

  /**
   * How many frames this renderer has actually presented, monotonic for its whole lifetime.
   *
   * **Incremented where `endFrame` reaches its end, not where it is called.** WebGL2 has no
   * swap chain to acquire the way WebGPU's `getCurrentTexture` gives one — the canvas *is*
   * the default framebuffer, and `beginFrame` clears it directly, so there is no separate
   * "taken" instant to hang this on. `endFrame`'s only early return is a lost context, so its
   * far end, right beside `framePresented`, is this backend's honest equivalent: the one
   * point every call is guaranteed to reach if and only if the frame it opened is what the
   * browser is about to show. A consumer compositing an offline export reads this after
   * `endFrame` and compares it with what it read last, which is how it tells a frame that
   * drew something from one that repeated the canvas it already had — see `ExportTarget`.
   */
  get presentedFrames(): number {
    return this.presentedFrameCount;
  }

  private presentedFrameCount = 0;

  private flatProgram: WebGLProgram;
  private flatUniforms: Record<string, WebGLUniformLocation>;
  /**
   * The lit fragment source every flat program is built from, and the budget it was built at.
   *
   * **One string for all four variants, built once.** The four flags `flatFrag` permutes on are
   * fixed by the time the first program is compiled — three are resolved quality and the fourth is
   * a `readonly` field — so the skinned, morphed and instanced programs differ only in their
   * *vertex* stage. Building it three more times cost 0.84 ms each, measured, and made it possible
   * for a lazily compiled variant to end up at a different light budget from the one the renderer
   * uploads for, which is a picture nobody could explain.
   */
  private flatFragSource: string;
  /**
   * How many lights this renderer's shader has room for, after the device had its say.
   *
   * `FULL_LIGHT_BUDGET` on anything with room, which is every desktop part and most phones. See
   * `uniformVectorBudget.ts`, and `shadedLights` for what a consumer should do about it.
   */
  private lightBudget: LightBudget;
  /**
   * The skinned twin of `flatProgram`, compiled the first time a rigged mesh is built.
   *
   * **Lazy, and at `createMesh` rather than at construction or in the frame loop.** At
   * construction it would cost a compile to every game for a feature most never use; in the frame
   * loop it could throw, and the rule is that initialisation fails loudly so a running frame never
   * has to. `createMesh` is construction, it is off the frame, and it is where joints first exist.
   */
  private flatSkinnedProgram: WebGLProgram | null = null;
  private flatSkinnedUniforms: Record<string, WebGLUniformLocation> | null = null;
  /**
   * The vertex stage's other two variants, compiled on the first mesh that needs each.
   *
   * Four programs where the shader has four variants, and each is compiled only if a mesh actually
   * asks for it — a game with characters and no morph targets pays for two, and one with neither
   * pays for one. `bindMeshPass` feeds every program that exists, so the frame state cannot go
   * missing from one of them.
   */
  private flatMorphedProgram: WebGLProgram | null = null;
  private flatMorphedUniforms: Record<string, WebGLUniformLocation> | null = null;
  private flatBothProgram: WebGLProgram | null = null;
  private flatBothUniforms: Record<string, WebGLUniformLocation> | null = null;
  /**
   * The two skinned variants built with `SKIN_EIGHT` on, for a rig whose vertices name eight
   * joints: compiled the first time such a mesh is created, and only then. See `skinning.ts`.
   */
  private flatSkinned8Program: WebGLProgram | null = null;
  private flatSkinned8Uniforms: Record<string, WebGLUniformLocation> | null = null;
  private flatBoth8Program: WebGLProgram | null = null;
  private flatBoth8Uniforms: Record<string, WebGLUniformLocation> | null = null;
  /** And its shadow caster, so the shadow parts from nothing the body does. */
  private depthSkinned8Program: WebGLProgram | null = null;
  private depthSkinned8Uniforms: Record<string, WebGLUniformLocation | null> | null = null;
  /** The morph weights the following draws use, or null for none. */
  private morphWeights: Float32Array | null = null;
  /**
   * Every flat program with the frame state it needs, preallocated so the loop allocates nothing. The plain one first.
   *
   * One entry until a rigged mesh is built, two after, and a dozen in a game of people: a pair for skin, eyes, hair and cloth
   * each, and those a batch takes. **Only the plain one is told a material as it is set.** The rest are told what they missed
   * when something is drawn with them (`useLit`), since a uniform belongs to its program and each material written into all
   * of them was most of what a phone's processor did in a frame.
   */
  private readonly flatTargets: LitTarget[] = [];
  /** The same by program, which is what a draw holds. */
  private readonly litTargets = new Map<WebGLProgram, LitTarget>();
  /** Count the materials set and the dials turned: what a program compares before a draw. Never 0, which one just told a pass holds. */
  private materialRevision = 1;
  private dialRevision = 1;
  /**
   * The last camera and environment `bindMeshPass` was given.
   *
   * Held so a program compiled *after* this frame's pass was bound can be fed at once rather than
   * drawing one frame with every uniform at zero. Two references rather than copies, so this
   * costs no allocation.
   */
  private lastPassCamera: Camera | null = null;
  private lastPassEnv: Environment | null = null;
  /** Light in the air, which is not a material. See `shaders/lightVolume.ts`. */
  private lightVolumeProgram: WebGLProgram;
  private lightVolumeUniforms: Record<string, WebGLUniformLocation>;
  /** Two triangles in screen space, for `fillPanel`. Built once. */
  private readonly panelProgram: WebGLProgram;
  private readonly panelUniforms: Record<string, WebGLUniformLocation>;
  private readonly panelVao: WebGLVertexArrayObject;
  /** The unit quad behind `panelVao`, held so `dispose` can release it. */
  private readonly panelBuffer: WebGLBuffer | null;
  private readonly filmProgram: WebGLProgram;
  /**
   * The off-screen colour target, when screen effects are on. Null is not a failure —
   * it is the low-end path, and the scene goes straight to the canvas exactly as it did
   * before this existed.
   */
  private sceneTarget: SceneTarget | null;
  /**
   * Skin's screen-space scattering, made where the profile asks for it and has a composite to add
   * into, and null otherwise — which is every profile by default. See `GlSkinScatter`.
   */
  private skinScatter: GlSkinScatter | null;
  /** Whether this frame has spread its skin: once, at its first blended draw or at its end. */
  private skinScattered = false;
  private readonly skinInverseProjection = mat4.create();
  /** So the refusal below is once per renderer rather than once per frame. See `setColourGrade`. */
  private warnedGradeWithoutComposite = false;
  /** Scratch for a volume's `uDepthToLocal`. Built per draw and never allocated in the loop. */
  private readonly volumeDepthToLocal = new Float32Array(16);
  private readonly volumeDepthScratch = new Float32Array(16);
  /**
   * What a declared-but-unused sampler slot reads, instead of nothing.
   *
   * A profile with shadows off still compiles the samplers that would sample them, and a
   * unit bound to `null` is an *incomplete* texture whose descriptor a driver may fetch
   * before it evaluates the runtime branch that would have skipped the read. See
   * `emptyTexture.ts`: on RDNA4 that fetch page-faults and resets the GPU.
   */
  /**
   * The joint palette the next skinned `drawMesh` reads, or empty until one is set.
   *
   * Held rather than passed, like every other per-draw state on this renderer: `setSkinPalette`
   * chooses and the following draws use it, which is the shape `setMaterial` already has.
   */
  private readonly skinPalette: SkinPaletteTexture;
  /** Whether a palette is currently chosen. Distinct from whether one was ever uploaded. */
  private skinPaletteSet = false;
  /** Where a skinned mesh is in the pose being drawn, while it is asked whether it is seen. */
  private readonly poseBox = createBounds();
  /**
   * Cloth-bound skinned lit programs, keyed `eight|morphed`, compiled when a binding is made for a
   * mesh of that kind; and their casters, keyed by `eight`. See `ensureClothPrograms`.
   */
  private readonly clothFlat = new Map<
    string,
    { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation> }
  >();
  private readonly clothDepth = new Map<
    string,
    { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation | null> }
  >();
  /** The cloth the next skinned draws are placed by, or null. See `setCloth`. */
  private cloth: { binding: GlClothBinding; particles: GlClothParticles } | null = null;
  /**
   * Each shading model's lit programs, keyed `variant|model` by the vertex variant they pair with,
   * compiled the first time a draw asks for one. See `modelProgram`.
   */
  private readonly modelFlat = new Map<
    string,
    { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation> }
  >();
  /**
   * Model programs still compiling, where draws skip a compile (`pipelineCompile: 'skip'`) and the
   * context offers `KHR_parallel_shader_compile`; `parallelCompile` is its completion query then,
   * and null where draws wait for a program here instead. See `modelProgram`.
   */
  private readonly modelPending = new Map<string, StartedProgram>();
  /** What `drawVariantOf` answers, rewritten each draw rather than made. */
  private readonly drawVariant: DrawVariant = {
    name: 'plain',
    skinned: false,
    morphed: false,
    cloth: null,
    clothed: undefined,
    program: null,
    uniforms: {},
  };
  private parallelCompile: { readonly COMPLETION_STATUS_KHR: number } | null;
  /** That query whatever the profile says, for a program nothing is waiting on. See `runsGather`. */
  private readonly completion: { readonly COMPLETION_STATUS_KHR: number } | null;
  /** Whether a long lit program was the last to pose a mesh, on a card where what it spills shows in the next: see `spillsShow`. */
  private spilled = false;
  private readonly spillsShow: boolean;
  /** The last palette chosen, which an eye's axis is turned by. See `setSkinPalette`. */
  private paletteData: Float32Array | null = null;

  private readonly emptyTexture2D: WebGLTexture;
  /** One glass resolution reused by every draw, so a pane allocates nothing. See `glass.ts`. */
  private readonly glassScratch: ResolvedGlass = { transmission: 0, frost: 0, tint: [1, 1, 1] };
  /** DriftLight's stand-ins while no field is whole: no brick anywhere, and no light. */
  private readonly emptyDriftIndex: WebGLTexture;
  private readonly emptyDriftAtlas: WebGLTexture;
  /** The scene's DriftLight field, and its two volumes once it is whole. See `createLightField`. */
  private lightField: DriftLightVolumes | null = null;
  /** The camera has cut and the lamps' shadows have not been drawn since. See `cameraCut`. */
  private lampsCut = false;
  private driftIndex: WebGLTexture | null = null;
  private driftAtlas: WebGLTexture | null = null;
  private readonly driftUniforms = createDriftLightUniforms();
  private readonly emptyTexture2DArray: WebGLTexture;
  private readonly emptyTextureCube: WebGLTexture;
  /** How hard the rush blurs this frame, and how far its outermost tap reaches. */
  private rushStrength = 0;
  /** How much of the motion-blur ceiling this frame takes. See `setCameraMotionBlur`. */
  /**
   * Order-independent transparency: the frame's translucent draws, and the pass that resolves them.
   *
   * **Recorded rather than drawn**, because the accumulation and the revealage are two blend states
   * over the same geometry and this renderer otherwise draws immediately. See `TranslucentQueue`
   * for why every field is copied.
   */
  private readonly translucentQueue = new TranslucentQueue();
  /** Filled at each draw the queue records, so recording allocates nothing. */
  private readonly recordedPose = createTranslucentPose();
  private oit: OitPass | null = null;
  /**
   * The frame's drawn decals, and the pass that marks the scene with them.
   *
   * Recorded rather than drawn where the call is made, because a projected mark is decided
   * from the depth the frame has drawn and therefore cannot run until the opaque world is
   * finished. See `DecalQueue`.
   */
  private readonly decalQueue = new DecalQueue();
  /** Built on the first frame that submits a mark, and never for a scene with none. */
  private decals: DecalPass | null = null;
  /** Said once where a mark cannot be drawn at all, rather than dropped in silence. */
  private decalsRefused = false;
  /**
   * The frame's reflective surfaces, and the pass that marches them.
   *
   * Recorded rather than traced where the call is made, because the march reads the *finished*
   * picture: what a ray finds is a pixel of the scene the frame has already drawn.
   */
  private readonly reflectionQueue = new ReflectionQueue();
  /** Built on the first frame that submits a surface, and never for a scene with none. */
  private ssr: SsrPass | null = null;
  /** The frame's materials' reflections, resolved; null where off. See `frameReflections.ts`. */
  private frameReflections: ResolvedFrameReflections | null;
  /** Their two maps on the scene's framebuffer, null where they cannot be drawn. */
  private reflectionTargets: ReflectionSurfaceTargets | null = null;
  /** Said once where a reflection cannot be traced at all. */
  private reflectionsRefused = false;
  /** Where the frame's camera stands, which is what gives a reconstructed normal its sign. */
  private readonly frameEye = new Float32Array(3);
  /** Whether this frame is recording translucent draws instead of blending them as they arrive. */
  private oitActive = false;
  /** True while the queue is being replayed, so a replayed draw does not record itself again. */
  private oitReplaying = false;
  /** `uSurfaceScene`, resolved once a pass. See `surfaceScene.ts`. */
  private readonly surfaceScene = new Float32Array(4);
  /** The three lanes of `uWriteMode`, kept here because a `vec3` is written whole. */
  private oitWeight = 0;
  /**
   * How the surfaces drawn next meet the medium: what `setSurfaceFog` set, and `FOG_RECEDE` from
   * each `bindMeshPass`. A translucent draw's own fog is measured against this and puts it back.
   */
  private surfaceFog = FOG_RECEDE;
  /** `uRelief` and `uTextureRelief` as the pass has them. See `setSurfaceRelief`. */
  private readonly reliefDial = new Float32Array([0, RELIEF_CYCLES]);
  private textureRelief = 0;
  private ditherFade = 0;
  private ditherOpacity = 0;
  /** Said once, not per frame, where the context cannot give the float target the sum needs. */
  private oitRefused = false;
  /** Said once for the whole renderer. See `refuseOitMultisampled`. */
  private oitMultisampleRefused = false;
  /**
   * The options object the replay hands back to `drawTranslucentMesh`, reused.
   *
   * Mutable where `TranslucentMeshOptions` is readonly, and built once: a fresh literal per draw
   * would allocate once per translucent surface per pass per frame, which is what `AGENTS.md`
   * forbids in the frame loop.
   */
  private readonly oitReplayOptions: {
    lit: boolean;
    fog: boolean;
    toneMapped: boolean;
    depthWrite: boolean;
    depthLayer: number;
    tint: Vec3 | null;
    refraction: number;
    refractTint: Vec3 | undefined;
    thicknessM: number;
    softDepth: number;
    glass: GlassOptions | undefined;
  } = {
    lit: true,
    fog: true,
    toneMapped: true,
    depthWrite: true,
    depthLayer: 0,
    tint: null,
    refraction: 0,
    refractTint: undefined,
    thicknessM: 0,
    softDepth: 0,
    glass: undefined,
  };

  private motionBlurScale = 1;
  /** How much of the bloom ceiling this frame takes. See `setBloom`. */
  private bloomScale = 1;
  /** The draw's own ambient, as `packAmbientSH` writes it; zeros are the frame's. */
  private readonly ambientSH = new Float32Array(AMBIENT_SH_FLOATS);
  private readonly ambientSides = new Float32Array(AMBIENT_SIDES_FLOATS);
  /** Scratch for a sprite's depth conversion, so a particle draw allocates nothing. */
  private readonly cardInverseProjection = mat4.create();
  /**
   * Whether this frame has copied its depth for a card: the first takes it as the world stands then, and the rest read that
   * one. A game with fire, smoke and dust in it took three. **What it gives up** is what is drawn opaque between two of
   * them, which the second does not meet, as on WebGPU.
   */
  private cardDepthTaken = false;
  /** Said once: a sprite or a puff of smoke asked for a soft edge where no depth copy could be had. */
  private warnedCardDepth = false;
  /** Said once: more rectangles than the fixed arm shades, and no froxel table for the rest. */
  private warnedAreaOverflow = false;
  /**
   * `uEnvironmentDials` as it stands: which chain the probe holds, the reflectivity, the gain. One
   * vector on the device, so written whole, and kept here so a setter moving one keeps the others.
   */
  private readonly environmentDials = new Float32Array(4);
  /** `uEnvironmentMixing` as it stands: see `setEnvironmentMixing`. None until a draw asks. */
  private readonly environmentMixing = noEnvironmentMixing(new Float32Array(4));
  /** `uEmission` as it stands: see `resolveEmission`, which fills it. */
  private readonly emission = new Float32Array([1, 0, 1]);
  /** The pass's emissive gain, the environment's until `setEmissiveGain`; and the open material's own. */
  private passEmissiveGain = 1;
  private materialEmissiveGain = 1;
  /** The ramp and each level's tint, as `resolveBloomResponse` writes them; the subtraction and white. */
  private readonly bloomResponse = defaultBloomResponse();
  /** In scene units, once `setBloom` has moved it; null reads the profile's. */
  private bloomThresholdSet: number | null = null;
  /**
   * This frame's exposure into the tone curve. See `setOutputExposure`.
   *
   * Starts at the construction-time grade, so a world that never calls the setter is exposed
   * exactly as it asked to be and nothing about it changes.
   */
  private exposure: number;
  /** The `filmic` curve's eight constants, held until `setFilmicCurve` is called again. */
  private readonly filmConstants = new Float32Array(FILMIC_CONSTANTS);
  /**
   * This frame's veil colour, and how much of it to composite. See `setFrameVeil`.
   *
   * A mutable tuple rather than a fresh array per call, so a transition calling this every
   * frame costs no allocation to hold it. `veilAlpha` is reset to zero at the end of every
   * `endFrame` — unlike `rushStrength` and the two scales above, which are held until a caller
   * changes them — because a forgotten veil is a stuck white or black frame, and that failure
   * is worse than one that has to ask again. See `setFrameVeil` for the ordering ruling.
   */
  private readonly veilColor: Vec3 = [0, 0, 0];
  private veilAlpha = 0;
  /**
   * The view-projection the *previous* frame was drawn with, and the reprojection built
   * from it. Held here because camera motion blur is the only thing that wants it and it
   * costs one matrix either way.
   *
   * Scratch, allocated once: `endFrame` runs every frame and may not allocate.
   */
  private readonly previousViewProj = mat4.create();
  private readonly reprojection = mat4.create();
  /**
   * Temporal antialiasing: the history's state, this frame's sub-pixel offset, and the jittered
   * matrix geometry is actually drawn with.
   *
   * **`frameViewProj` stays unjittered and that is the whole design.** The reprojection above is
   * built from it, and the history holds a resolved picture standing for the *unjittered* scene —
   * so reprojecting through a jittered matrix would look every sample up half a pixel from where
   * it is and cancel the accumulation it is trying to build. Only `viewProjFor` jitters, and only
   * for the frame's own camera.
   */
  private readonly temporalHistory = new TemporalHistory();
  private readonly jitteredViewProj = mat4.create();
  private temporalJitterX = 0;
  private temporalJitterY = 0;
  /** Whether this frame's geometry uploads are jittered. False for a mirror, a probe and when off. */
  private temporalJittering = false;
  /** Whether the resolve may sample what the last frame left. False on frame one, a resize, a cut. */
  private temporalHistoryUsable = false;
  private hasPreviousView = false;
  /** The camera the frame was actually drawn with, captured by `bindMeshPass`. */
  private frameViewProj: ReadonlyMat4 | null = null;
  /**
   * That camera's projection, and its inverse, for ambient occlusion.
   *
   * The projection alone rather than the whole view-projection, because occlusion is measured
   * in *view* space: distances there are metres from the eye, so a radius means the same
   * thing wherever the camera is standing, and the numbers stay small enough that a depth
   * reconstruction keeps its precision. A world-space reconstruction of the same points would
   * be the camera's position plus a small offset, which is where a float loses the offset.
   *
   * Scratch, filled in `endFrame`, which may not allocate.
   */
  private frameProjection: ReadonlyMat4 | null = null;
  /** The temporal resolve's depth-to-metres row, from the inverse of `frameProjection`. */
  private readonly taaInvProjection = mat4.create();
  private readonly taaDepthToViewZ = Float32Array.of(0, 0, 0, 1);
  private readonly aoInvProjection = mat4.create();
  private readonly aoProjScale = new Float32Array(2);
  /** Where this frame's jitter put the occlusion, in the composite's uv. See `uAoOffset`. */
  private readonly aoOffset = new Float32Array(2);
  /** Where occlusion fades out with distance, `uFade`: none until a caller sets one. */
  private readonly aoFade = new Float32Array([-1, 0]);
  private readonly aoAir: OcclusionAir = {
    env: null,
    eyeY: 0,
    water: false,
    up: new Float32Array(3),
  };
  /**
   * Whether this frame has already been resolved to the canvas.
   *
   * Anything drawn *after* `endFrame` — a UI inset, a portrait box — belongs on the
   * presented image, not in a target that has already been sampled. So once the frame is
   * presented, "back to the whole frame" means the canvas again.
   */
  private framePresented = false;
  /**
   * A fence placed behind the first presented frame, and whether it has cleared.
   *
   * `endFrame` returning is not the frame being finished — it is the frame being
   * *asked for*. The driver pays for every pipeline the first time it is used, and
   * on a built game that bill is 150 ms of a saturated GPU process arriving after
   * the renderer's own callbacks are back down to a millisecond each (traced
   * 2026-08-07). A consumer covering the load with a plate has no way to see that
   * from the main thread, so it uncovers the screen exactly in time for the player
   * to watch it happen.
   *
   * The fence is the only thing that knows. `waited` bounds it: a driver that never
   * signals must not be able to hold a plate up for ever, and two seconds of frames
   * is far longer than any first frame and far shorter than a player waiting.
   */
  private firstFrameFence: WebGLSync | null = null;
  private firstFrameCleared = false;
  private firstFrameWaits = 0;
  private readonly filmUniforms: Record<string, WebGLUniformLocation>;
  private readonly skyProgram: WebGLProgram;
  private readonly skyUniforms: Record<string, WebGLUniformLocation>;
  private readonly skyVao: WebGLVertexArrayObject;
  /** The sky of real air, made when a scene first draws one. */
  private airSky: AirSkyDraw | null = null;
  private readonly starFloats = new Float32Array(STAR_FLOATS);
  private readonly scatterProgram: WebGLProgram;
  private readonly scatterUniforms: Record<string, WebGLUniformLocation>;
  private readonly depthProgram: WebGLProgram;
  /**
   * The depth program that reads a joint palette.
   *
   * A second program rather than a uniform gate on the first, which is the decision
   * `skinning.ts` measured for the flat shader and which is cheaper here: this vertex stage is a
   * fifth the size, so the second copy dedupes almost entirely.
   */
  private readonly depthSkinnedProgram: WebGLProgram;
  private readonly depthSkinnedUniforms: Record<string, WebGLUniformLocation | null>;
  private readonly depthUniforms: Record<string, WebGLUniformLocation>;
  private readonly depthInstancedProgram: WebGLProgram;
  private readonly depthInstancedUniforms: Record<string, WebGLUniformLocation>;
  /**
   * The cutout casters' depth programs, rigid and instanced: a leaf or a chain link casts the shape
   * in its texture's alpha, not its whole card. See `DEPTH_CUTOUT_FRAG`. Chosen per draw by
   * `cutoutOf`, so an opaque caster never touches them.
   */
  private readonly depthCutoutProgram: WebGLProgram;
  private readonly depthCutoutUniforms: Record<string, WebGLUniformLocation>;
  private readonly depthInstancedCutoutProgram: WebGLProgram;
  private readonly depthInstancedCutoutUniforms: Record<string, WebGLUniformLocation>;
  /** A crowd's casters: the instanced depth programs that play a bone animation. */
  private readonly depthAnimatedProgram: WebGLProgram;
  private readonly depthAnimatedUniforms: Record<string, WebGLUniformLocation>;
  private readonly depthAnimatedCutoutProgram: WebGLProgram;
  private readonly depthAnimatedCutoutUniforms: Record<string, WebGLUniformLocation>;
  private readonly scatterDepthProgram: WebGLProgram;
  private readonly scatterDepthUniforms: Record<string, WebGLUniformLocation>;
  /** The sun's static, moving and peeled maps, as layers of one array. See `shadowMap.ts`. */
  private sunShadows: SunShadowArray | null;
  private pointShadows: PointShadowSystem<PointShadowMap> | null;
  /**
   * The layers a world's casting rectangles hold, above the point pool in the same array.
   *
   * Null exactly when `pointShadows` is, because an area shadow is read out of that array and
   * WebGL2 has no seventeenth texture unit to put a second one in. See `areaShadowSet.ts`.
   */
  private areaShadows: AreaShadowSet<PointShadowMap> | null;
  /** What the lit pass is told about each rectangle. Refilled per frame, never allocated. */
  private readonly resolvedAreaShadows = createResolvedAreaShadows(MAX_AREA_LIGHTS);
  /** Per-slot scratch for the area bake round; caller-owned, because that runs every frame. */
  private readonly areaBakeScratch = createBakeScratch(MAX_AREA_LIGHTS);
  /** Said once per renderer, naming the field a rectangle left out. */
  private warnedAreaShadowRange = false;
  /** Said once per renderer, naming the quality flag an area shadow rides. */
  private warnedAreaShadowsOff = false;
  private warnedAreaShadowLayers = false;
  /**
   * How many point lights the array was last sized for.
   *
   * Kept because `firstAreaShadowLayer` needs it and the pool does not publish it: the area layers
   * begin where the pool's end, and re-deriving that from anything else is the one number that must
   * not be guessed — a rectangle told the wrong first layer samples a lamp's map.
   */
  private preparedPointLightCount = 0;
  /**
   * Every point light's octahedral map, in one array texture, or null until a world says how
   * many lights it has.
   *
   * Not built in the constructor, because `texStorage3D` is immutable and the size depends on the
   * world. See `prepareStaticPointShadows`.
   */
  private pointShadowArray: PointShadowArray | null = null;
  /** The fixture atlas — cookies over profiles — allocated on first use. See `fixtureAtlas.ts`. */
  private fixtureTexture: WebGLTexture | null = null;
  /** The profiles as packed, kept so a new set of cookies can rebuild the atlas around them. */
  private iesAtlas = packIesAtlas([]);
  /** The cookie images, kept so a new set of profiles can rebuild the atlas around them. */
  private cookieImages: readonly TexImageSource[] = [];
  /** The images the frame's base decals lay, in the atlas's band of them. See `setBaseDecalImages`. */
  private decalImages: readonly TexImageSource[] = [];
  /** The decals as last laid, packed again whenever the atlas moves their band. */
  private baseDecalList: readonly BaseDecal[] = [];
  /** `uBaseDecals`, held until the next `setBaseDecals`, across passes. */
  private readonly baseDecalFloats = new Float32Array(BASE_DECAL_FLOATS);
  /** Whether the lit stage has room for base decals, asked once. */
  private decalRoom: boolean | null = null;
  private warnedDecalRoom = false;
  /** The refusals of a decal or its image already said, each once. */
  private readonly warnedBaseDecals = new Set<string>();
  /** Rows of profile in the atlas. One until a consumer loads a profile, which is the row of ones. */
  private iesRows = 1;
  /** Cookie tiles in the atlas. 0 is none, and the whole off path. */
  private cookieTiles = 0;
  /** Horizontal planes each profile occupies. 1 unless something asymmetric was loaded. */
  private iesPlanes = 1;
  private planarReflection: PlanarReflection | null;
  /**
   * The cube six faces are drawn into, and the only one there is however many probes a grid holds.
   *
   * **Scratch, and reused by every probe.** A face is consumed the moment the convolution reads
   * it, so a grid of thirty-two probes needs one capture rather than thirty-two — the same economy
   * `pointShadowArray.ts` makes with its own single scratch, arrived at the same way.
   */
  private probeCapture: ReflectionProbe | null;
  /** Every probe of the grid, as one array texture. Allocated when a grid is declared. */
  private probeArray: EnvProbeArray | null = null;
  /** Which layers a bake writes and the shading reads. See `probeSweeps.ts`. */
  private probeSweeps: ProbeSweeps | null = null;
  /** `uProbeGridSets`, rewritten in place. */
  private readonly probeSets = new Float32Array(3);
  /**
   * Where those probes stand. A single baked probe is a grid of one at that probe's own origin.
   *
   * Null until a caller bakes or declares one, because a grid's layer count is what the array is
   * sized from and `texStorage3D` is immutable.
   */
  private probes: ProbeGrid | null = null;
  /** Whether the grid supplies the scene's ambient. `ProbeBakeOptions.irradiance`, at grid scope. */
  private probeAmbient = true;
  /** Where the probe being baked stands. Reused, so a bake allocates nothing. */
  private readonly probeOrigin: Vec3 = [0, 0, 0];
  /**
   * The convolution that fills the probe's prefiltered cube. Null exactly when the probe is.
   *
   * Built beside the probe rather than on first bake, because a program compile in the frame a
   * caller happens to bake in is a stall in the middle of play — the argument `planarReflection.ts`
   * makes about its own target, and the same cost.
   */
  private environmentPrefilter: EnvironmentPrefilterPass | null;
  /** Said once per renderer; see `updatePointShadows`. */
  private warnedNoPointShadowArray = false;
  /** Said once, for the retired ambient dial. */
  private warnedEnvironmentAmbient = false;
  /** The overlay the draws wear, `uOverlay`: see `setSurfaceOverlay`. */
  private readonly overlayFloats = new Float32Array(OVERLAY_FLOATS);
  /** Its atlas, and the 2D copy of it bound where the refraction copy goes. */
  private overlayMaps: SurfaceTexture | null = null;
  private overlayTexture: WebGLTexture | null = null;
  /** Whether this device's lit stage has room for the overlay's vectors: asked once. */
  private overlayRoom: boolean | null = null;
  /**
   * The matrix the sun's dynamic shadow pass was last drawn with, uncorrected, and whether one has
   * been: what the moving layer is read through. See `movingLightFor`.
   */
  private readonly movingLightViewProj = new Float32Array(16);
  private movingLightKnown = false;
  /** Whether the lit stage has room for the moving layer's matrix, and whether its refusal was said. */
  private movingRoom: boolean | null = null;
  private warnedMovingRoom = false;
  /** The same answer for a material's projection, and whether its refusal was said. */
  private projectionRoom: boolean | null = null;
  private warnedProjectionRoom = false;
  /** `uWorldUv`, the current material's projection packed. See `surfaceProjection.ts`. */
  private readonly projection = new Float32Array(PROJECTION_FLOATS);
  /**
   * `uGlassTint` as the current material leaves it: its light from behind and that light's colour,
   * which a pane overwrites for its own draw and `unbindSeeThrough` puts back. See `transmission.ts`.
   */
  private readonly transmission = new Float32Array([-1, -1, -1, 0]);
  /** `uLayers`, the current material's layers packed. See `surfaceLayers.ts`. */
  private readonly layerFloats = new Float32Array(LAYER_FLOATS);
  /** `uLayerLooks`, the current material's layer picks and looks packed. See `surfaceLayerLooks.ts`. */
  private readonly lookFloats = new Float32Array(LOOK_FLOATS);
  /** Whether the lit stage has room for layers' two vectors, and which refusals were said. */
  private layersRoom: boolean | null = null;
  private warnedLayersRoom = false;
  /** Whether it has room for the layers' looks beside them, and whether the refusal was said. */
  private looksRoom: boolean | null = null;
  private warnedLooksRoom = false;
  /** `uDetail`, the material's tiled detail packed by `packSurfaceDetail`. */
  private readonly detailFloats = new Float32Array(DETAIL_FLOATS);
  /** `uEmissiveFlow`, a material's glow moved and masked, packed by `packEmissiveFlow`. */
  private readonly flowFloats = new Float32Array(EMISSIVE_FLOW_FLOATS);
  /** Whether the lit stage has room for that, asked once. See `emissiveFlowFits`. */
  private flowRoom: boolean | null = null;
  private warnedFlowRoom = false;
  /** What the material binds in the four slots its pictures may take. See `surfacePictures.ts`. */
  private readonly boundMaps = noBoundMaps<SurfaceTexture>();
  /** `uReliefMap`, a material's relief packed, and whether the lit stage has room for it. */
  private readonly reliefFloats = new Float32Array(RELIEF_FLOATS);
  private reliefRoom: boolean | null = null;
  private readonly warnedRelief = new Set<ReliefRefusal | 'room'>();
  /** `uMirror`, the mirror the open material shows, and its picture; none is the pass's start. */
  private readonly mirrorFloats = new Float32Array(MIRROR_FLOATS);
  private mirrorTexture: WebGLTexture | null = null;
  private mirrorRoom: boolean | null = null;
  private readonly warnedMirror = new Set<string>();
  private readonly mirrors = new Set<GlMirror>();
  /** The mirror being drawn, whose plane clips the pass and whose viewer the medium is that of. */
  private mirrorDrawn: GlMirror | null = null;
  /** `uIridescence`, a material's iridescent overlay packed by `packIridescentOverlay`. */
  private readonly iridescentFloats = new Float32Array(IRIDESCENT_FLOATS);
  /** Whether the lit stage has room for it, asked once. See `iridescentOf`. */
  private iridescentRoom: boolean | null = null;
  private warnedIridescentRoom = false;
  /** The refusals of an overlay already said, each once. */
  private readonly warnedIridescent = new Set<string>();
  /** Whether the lit stage has room for detail on this part, asked once. See `detailOfMaterial`. */
  private detailRoom: boolean | null = null;
  private warnedDetailRoom = false;
  /** The refusals already said, each once. */
  private readonly warnedDetail = new Set<DetailRefusal>();
  private warnedLayersModelMap = false;
  private warnedLayersTriplanar = false;
  private warnedOverlayRoom = false;
  private warnedOverlayBlocks = false;
  /** Whether a probe is being baked, so the passes that would recurse into one can tell. */
  private probePassActive = false;
  /** `clearOf`'s scratch: a clear colour as the open target takes it. */
  private readonly gradedClear: Vec3 = [0, 0, 0];
  /**
   * Whether a scene capture is being drawn (`captureScene`): an off-screen pass like a bake, so the
   * frame's own view, its refraction copy and skin's spread are left alone, but lit as the frame is.
   */
  private capturePassActive = false;
  /** Each capture's framebuffer, beside the texture a material binds. See `createSceneCapture`. */
  private readonly captureTargets = new WeakMap<SurfaceTexture, GlSceneCaptureTarget>();
  /** Said once, where a driver refuses to draw into a capture. */
  private warnedCapture = false;
  /** Whether the bake under way lights its faces by the grid. `ProbeBakeOptions.bounce`. */
  private probeBounce = false;
  /** The clip-control extension, or null where this context does not offer it. */
  private clipControl: ClipControlExtension | null = null;
  /**
   * Whether this context really is drawing reversed. See `RendererApi.reversedDepth`.
   *
   * Separate from `REVERSED_DEPTH`, which is what the engine wants: this is what it got. Every
   * depth decision below reads this one, so a context without `EXT_clip_control` behaves exactly
   * as it did before rather than half-reversed — and it is public because a consumer choosing a
   * near plane needs the granted answer and not the wished-for one.
   */
  reversedDepth = false;
  /**
   * What is wrong with how this device reads surface pictures, and what is done about it, or `''` where it reads them as they
   * are: one line to show beside `rendererName` in a report. **Asked by `createRenderer`**, before the renderer is made, so one
   * made by hand has asked nothing and says `''`; and of the pictures of surfaces alone, not of sprites or an interface's.
   * **It may change while the game runs**: a picture that is on the card and no longer what was put there is said here as well. See `checkPictures`.
   * Always `''` on WebGPU, where no device has been found at fault. See `imageWays.ts`.
   */
  imageFault = '';
  private imageFaultAtFirst = '';
  private lostPictures = 0;
  /**
   * What to clear depth to, for the convention this context was actually granted.
   *
   * **`DEPTH_CLEAR` is compile-time and this must not be.** That constant is `REVERSED_DEPTH ? 0 :
   * 1`, and `REVERSED_DEPTH` is what the engine wants rather than what a context gave — so on a
   * context without `EXT_clip_control` the buffer was cleared to 0 while `depthFunc` was correctly
   * set to `LEQUAL`, and **nothing in the scene could ever pass**: every fragment is at depth >= 0,
   * and only depth <= 0 passes. The frame that reaches the screen is the colour clear.
   *
   * **Reported from Firefox on Linux, which exposes no `EXT_clip_control`**, as every consumer
   * drawing one flat colour with its interface still on top, at a healthy 60 fps. The compare
   * beside it was already runtime; this was the half that was not, and the asymmetry is what made
   * it total rather than subtle.
   */
  private get depthClear(): number {
    return depthClearFor(this.reversedDepth);
  }
  /** `GL_DEPTH_REMAP * camera.viewProjection`, rebuilt once a frame. */
  private readonly sceneViewProj = new Float32Array(16);
  /**
   * The same matrix with clip y negated, for the six faces of a probe.
   *
   * Its own buffer rather than `sceneViewProj`, because `cubeFaceProjection` reads what
   * `sceneMatrix` just wrote and the two would be the same array.
   */
  private readonly cubeFaceViewProj = new Float32Array(16);
  /**
   * One buffer per shadow matrix that outlives a call, and that is not fussiness.
   *
   * A single scratch was enough while only the directional pass used it; two passes share the
   * correction now — the directional pass holds its result for the length of the pass and a point
   * shadow face holds it for the face — and one buffer means whichever ran last silently rewrites
   * the other. That is the same aliasing that sent a whole scene through the wrong projection when
   * the frame projection was cached.
   */
  private readonly shadowViewProj = new Float32Array(16);
  private readonly faceViewProjStore = new Float32Array(16);
  /** The shim `frameViewFor` hands out. One object, never two live at once. */
  private readonly correctedView: {
    position: FrameView['position'];
    view: FrameView['view'];
    viewProjection: FrameView['viewProjection'];
  } = {
    position: new Float32Array(3) as unknown as FrameView['position'],
    view: new Float32Array(16) as unknown as FrameView['view'],
    viewProjection: new Float32Array(16) as unknown as FrameView['viewProjection'],
  };

  /**
   * The scene's view-projection in the space this context's depth buffer expects.
   *
   * **The camera's own matrix stays OpenGL-convention and that is deliberate.** `frustum.ts`
   * extracts its planes on that assumption and says so, and the WebGPU backend corrects at the
   * last moment for the same reason — so the correction lives here, in the one place that uploads
   * it, and culling is untouched by any of this. Where the context is not reversed this hands back
   * the camera's matrix unchanged and multiplies nothing.
   */
  private viewProjFor(camera: { readonly viewProjection: ReadonlyMat4 }): ReadonlyMat4 {
    /* A capture's rows are flipped as a probe face's are, so it reads as an image does. */
    const scene =
      this.probePassActive || this.capturePassActive
        ? (cubeFaceProjection(
            this.cubeFaceViewProj,
            this.sceneMatrix(camera.viewProjection) as unknown as ArrayLike<number>,
          ) as unknown as ReadonlyMat4)
        : this.sceneMatrix(camera.viewProjection);
    /*
     * **The jitter goes on here and nowhere else.** This is the one funnel every geometry upload
     * passes through, so one line covers the mesh passes, the sky, the water and the effects
     * without each of them learning what temporal antialiasing is. Shadow maps take
     * `shadowViewProj` and never reach this, which is correct: jittering a shadow map moves the
     * shadow rather than the sample, and would put a fringe on every contact edge.
     */
    if (!this.temporalJittering) return scene;
    return jitterProjection(
      this.jitteredViewProj,
      scene,
      this.temporalJitterX,
      this.temporalJitterY,
      Math.max(1, this.gl.drawingBufferWidth),
      Math.max(1, this.gl.drawingBufferHeight),
    );
  }

  /**
   * The same remap for a caller holding a matrix instead of a camera.
   *
   * **Only geometry wants this.** A matrix whose depth row never reaches a depth test must stay
   * raw: `uReflectionViewProj` is read as `.xy / .w` and nothing else, and the motion blur builds
   * its reprojection from `frameViewProj` and inverts it against a clip z the shader recovered in
   * OpenGL's sense — remapping either would be correcting something that was never wrong.
   */
  /**
   * The camera as the frame's drawing paths should see it: corrected once, here.
   *
   * **This is the seam this backend did not have.** WebGPU applies `CLIP_CORRECTION` in one place
   * at the last moment; every path here read `camera.viewProjection` for itself, in this file and
   * in five renderers beside it, so reversing depth meant finding and remapping each one. The
   * frame now owns one corrected view and hands it over, which is why `FrameView` exists.
   *
   * Rebuilt per call rather than cached per frame: `sceneMatrix` writes into one buffer, so a
   * caller holding this across a second call would see it move. Every consumer uses it and drops
   * it within the same draw.
   */
  private frameViewFor(camera: FrameView): FrameView {
    if (!this.reversedDepth) return camera;
    this.correctedView.position = camera.position;
    this.correctedView.view = camera.view;
    this.correctedView.viewProjection = this.sceneMatrix(camera.viewProjection);
    return this.correctedView as FrameView;
  }

  /** The shadow passes' range correction, which changes the range and not the sense. */
  private shadowMatrix(viewProj: ReadonlyMat4, into = this.shadowViewProj): ReadonlyMat4 {
    mat4.multiply(into as unknown as mat4, GL_SHADOW_REMAP as unknown as ReadonlyMat4, viewProj);
    return into as unknown as ReadonlyMat4;
  }

  private sceneMatrix(viewProj: ReadonlyMat4): ReadonlyMat4 {
    if (!this.reversedDepth) return viewProj;
    mat4.multiply(
      this.sceneViewProj as unknown as mat4,
      GL_DEPTH_REMAP as unknown as ReadonlyMat4,
      viewProj,
    );
    return this.sceneViewProj as unknown as ReadonlyMat4;
  }
  private shadowPassActive = false;
  /**
   * The motion WebGL2's temporal resolve follows: the frame's movers, recorded as they are drawn and
   * drawn into a target of their own at `endFrame`. See `motionTarget.ts`.
   */
  private readonly motionPass = new GlMotionPass();
  /** Which renderer a `Mover` was last drawn by, and the frame serial it reads. See `mover.ts`. */
  private readonly moverRenderer = claimRendererId();
  private moverFrame = 0;
  /** Between `beginFrame` and `endFrame`, which decides which frame a rewrite belongs to. */
  private inFrame = false;
  /** A `resize` asked for inside a frame, for the next one to begin with. */
  private resizeDue = false;
  private readonly motionJittered = new Float32Array(16);
  private warnedMoverTwice = false;
  private warnedMotionUnkept = false;
  /** Non-zero while the drawing buffer is pinned; see `lockDrawingBuffer`. */
  private lockedWidth = 0;
  private lockedHeight = 0;
  private activeSunLayer: SunShadowLayer | null = null;
  private reflectionPassActive = false;
  private reflectionReadyThisFrame = false;
  private reflectionAtmosphereY = 0;

  /** Callback state for allocation-free point-shadow depth passes. */
  private pointShadowCasters: ShadowCasters | null = null;

  /**
   * What the depth programs are currently configured to project by, and whether the
   * pass is peeling.
   *
   * Two programs record depth now — rigid meshes and instanced scatter — and only
   * one can be bound at a time. Rebinding one means re-uploading its matrix, so the
   * pass records what that matrix is instead of each draw guessing.
   */
  private activeDepthViewProj: ReadonlyMat4 = IDENTITY_MAT4;
  private activeDepthPeel = false;
  /** Which of the sun's layers this frame may read: see `SunLayersFilled`. */
  private readonly sunFilled = new SunLayersFilled();
  private readonly sunPasses = new SunPasses();
  private readonly memory: HeldMemory;
  /**
   * Whether the depth pass this scatter draw interrupts wants back-face culling.
   *
   * Foliage is two-sided, so a scatter batch must be rasterised with culling off or
   * a blade facing away from the light casts nothing. The *directional* pass culls;
   * `PointShadowMap.bake` deliberately culls nothing for all six faces. Blindly
   * re-enabling after the draw would therefore start culling halfway through a
   * cubemap — so the pass states what it wants and this restores that.
   */
  private depthPassCullsFaces = true;
  /**
   * Whether the bound material is seen from both faces, so its draws cull nothing. Toggled around
   * each such draw and handed back, where the other backend bakes it into a pipeline.
   */
  private materialDoubleSided = false;
  /** Whether the bound material has a map, for the warning a mesh with no coordinates earns. */
  private materialHasMaps = false;
  /** The material last set, so a lit program rebuilt for glass can be given it. */
  private currentMaterial: SurfaceMaterial | null = null;
  /**
   * The frame a dithered cutout's pattern is offset by, advanced at `beginFrame` and wrapped at 64
   * so the noise's argument stays small. See `cutoutDither.ts`.
   */
  private cutoutFrame = 0;
  /** Scratch for `uCutout`, so a material write allocates nothing. */
  private readonly cutoutVector = new Float32Array(4);
  /** The material's model numbers, `uModelParams`, packed by `packModel`. */
  private readonly modelParams = new Float32Array(MODEL_PARAM_FLOATS);
  private readonly eyeParams = new Float32Array(MODEL_PARAM_FLOATS);
  /** The material's four switches, `uMaterialFlags`: albedo, ORM map, emissive map, two-sided. */
  private readonly materialFlags = new Int32Array(4);
  /**
   * The default framebuffer's sample count, read once, for a frame drawn with no scene target: a
   * dithered cutout there takes alpha-to-coverage when the canvas itself is multisampled.
   */
  private readonly canvasSamples: number;
  /**
   * The lit stage's switches: what the lit programs were compiled with (`litOn`), and what the
   * profile and the content have asked for since (`litWanted`).
   *
   * **Each is off until it is used** — glass until a pane is offered, a fixture until one is loaded,
   * the effects until a material carries a table, DriftLight until a volume is set — and then on for
   * good, rebuilt at the next `beginFrame`. Clustering is the profile's. The code costs the lit pass
   * registers on every surface whether it finds anything or not, and a world without the feature
   * draws the same picture without it. `PipelineCache.litSwitches` makes the same decision on the
   * other backend. The frame a feature is first used in draws without it; the rebuild is a
   * synchronous compile, and the next frame waits for it.
   */
  private readonly litOn = noLitSwitches();
  private readonly litWanted = noLitSwitches();
  private litAsked = false;

  /** The lean programs. See `leanPrograms.ts`. */
  private readonly leans: LeanPrograms;
  /** What `leanProgram` reads of the open material and the pass: see where each is set. */
  private materialParts = 0;
  private overlaid = false;
  private grainAmount = 1;
  private frameLamps: FrameLamps = 'all';
  /** The kinds of lamp `ready` was told will come: what is drawn under others is given its lean programs for those as well. */
  private readonly lampsNamed = new Set<FrameLamps>();
  /** The lamps the frames so far have had. */
  private readonly lampsMet = new Set<FrameLamps>();
  /** The lean programs a preparation has named, while one is under way: `leanProgram` then notes what it is asked for and draws nothing. */
  private leansPrepared: string[] | null = null;
  private highlightGain = 0;

  /** The lamps and the rectangles of the pass that is open, for every lit program: `lightBlock.ts`. */
  private lights: LightBlock;
  private readonly passLights = createResolvedPointLights();

  /** The pass's lamps and what stands before each, worked out and sent once, before any program is told the pass. */
  private openLights(env: Environment): void {
    const { lights } = this;
    putPointLights(
      lights,
      resolvePointLights(env, this.quality.pointLightFalloff, this.passLights),
    );
    putAreaLights(lights, env.areaLights);
    if (this.pointShadows !== null) {
      /* Chosen in `pointShadowSystem.ts` and bound here; see `resolve` for the split. */
      this.pointShadows.resolve(this.resolvedPointShadows);
      /* As the array stores them: 2L once glass has interleaved it. See `strideLayers`. */
      const stride = this.pointShadowArray?.stride ?? 1;
      strideLayers(this.resolvedPointShadows.layers, stride);
      strideLayers(this.resolvedPointShadows.liveLayers, stride);
      putPointShadows(lights, this.resolvedPointShadows);
      /* Resolved in `updateAreaShadows` rather than here, and written unconditionally: with no casting rectangle every
         layer is -1, which is what the lit pass reads as "no image". */
      putAreaShadows(lights, this.resolvedAreaShadows);
    }
    /* What the weather leaves on the ground, compiled into the lit stage the first time a scene has any. */
    if (putWeather(lights, env, this.shelter)) this.askLit('WEATHER');
    lights.upload();
  }

  /**
   * A lit program that exists from here on, pointed at the lamps. What the pass and the material are it is told at its first
   * draw. Every one passes here, made for the first time or again, which is why the lamps are said here and nowhere else.
   */
  private addLit(program: WebGLProgram, uniforms: Record<string, WebGLUniformLocation>): LitTarget {
    this.lights.attach(program);
    const target = litTarget(program, uniforms);
    this.flatTargets.push(target);
    this.litTargets.set(program, target);
    return target;
  }

  /**
   * A lit program made current for a draw, told what it has missed: the pass where it sat that out, and the material and the
   * dials where a setter ran since it last drew. The fields hold what was set, whatever its caller has made of the object
   * since, because every setter lets a held run go before it changes one.
   */
  private useLit(program: WebGLProgram): void {
    this.gl.useProgram(program);
    const target = this.litTargets.get(program);
    if (target !== undefined) this.catchUp(target);
  }

  private catchUp(target: LitTarget): void {
    target.drawnAt = this.presentedFrameCount;
    if (target.passDue && this.lastPassCamera !== null && this.lastPassEnv !== null) {
      target.passDue = false;
      target.material = target.dials = 0;
      this.writeMeshPassState(target.uniforms, this.lastPassCamera, this.lastPassEnv);
      /* Which put the stand-ins on every unit a material's maps are on. */
      this.bindMaterialMaps();
    }
    if (target.material !== this.materialRevision) {
      target.material = this.materialRevision;
      this.writeMaterialState(target.uniforms);
    }
    if (target.dials !== this.dialRevision) {
      target.dials = this.dialRevision;
      this.writeDials(target.uniforms);
    }
  }

  /** The pass into a program that has drawn lately, or a note that it is owed. The program is current after it. */
  private openPassFor(target: LitTarget, camera: Camera, env: Environment): void {
    target.material = target.dials = 0;
    target.passDue = this.presentedFrameCount - target.drawnAt > IDLE_AFTER_FRAMES;
    if (target.passDue) return;
    this.gl.useProgram(target.program);
    this.writeMeshPassState(target.uniforms, camera, env);
  }

  /** Every dial a setter turns outside the material. */
  private writeDials(u: Record<string, WebGLUniformLocation>): void {
    const { gl } = this;
    gl.uniform4fv(u['uEnvironmentDials'] ?? null, this.environmentDials);
    gl.uniform4fv(u['uEnvironmentMixing'] ?? null, this.environmentMixing);
    gl.uniform3fv(u['uEmission'] ?? null, this.emission);
    gl.uniform4fv(u['uBaseDecals'] ?? null, this.baseDecalFloats);
    gl.uniform1f(u['uGrain'] ?? null, this.grainAmount);
    gl.uniform1i(u['uFogEnabled'] ?? null, this.surfaceFog);
    gl.uniform2fv(u['uRelief'] ?? null, this.reliefDial);
    gl.uniform1f(u['uTextureRelief'] ?? null, this.textureRelief);
    gl.uniform4fv(u['uAmbientSH[0]'] ?? null, this.ambientSH);
    this.writeMode(u, 0);
  }

  /** Ask for a switch the open material is why, which its lean program is then compiled with. */
  private askForMaterial(feature: SurfacePart & LitSwitch): void {
    this.materialParts |= PART[feature];
    this.askLit(feature);
  }

  /**
   * The lean program for the draw at hand, told all it has missed, or null where the draw takes the whole one: its program has not
   * landed, or the profile wants none (`RenderQuality.leanShaders`). For the variant of the vertex stage the draw takes, by
   * `litVertexOf`'s names. `more` is what of `SURFACE_PARTS` a blended draw has beside its material, which its caller knows, and null for an opaque one.
   *
   * Told as every other lit program is, by `catchUp`, from what this class keeps of each dial.
   */
  private leanProgram(
    variant: string,
    mesh: Mesh,
    tinted: boolean,
    more: number | null = null,
  ): LitTarget | null {
    if (!this.quality.leanShaders) return null;
    const isBatch = variant === 'instanced' || variant === 'animated';
    /* Maps on a mesh with no coordinates read the one point they are offset to, which is then handed over. */
    const kept = this.materialHasMaps || this.overlaid ? ~NO_COORDINATES : ~0;
    const lacks = mesh.lacks(isBatch && tinted) & kept;
    const lacksTinted = mesh.lacks(isBatch) & kept;
    /* A mirror's draws are cut by its plane. */
    const isCut =
      this.reflectionPassActive ||
      this.mirrorDrawn !== null ||
      this.ditherFade !== 0 ||
      this.ditherOpacity !== 0;
    const isExtra =
      this.textureRelief !== 0 ||
      ((this.reliefDial[0] as number) !== 0 && (lacks & NO_RELIEF) === 0) ||
      this.highlightGain !== 0;
    const lean = leanDraw(
      this.materialParts |
        (more ?? 0) |
        (this.overlaid ? PART.SURFACE_OVERLAY : 0) |
        (isCut ? PART.SURFACE_CUTS : 0) |
        (isExtra ? PART.SURFACE_EXTRAS : 0),
      this.frameLamps,
    );
    const kind = modelKeyOf(this.currentMaterial?.model);
    const shape = kind === null ? variant : `${variant}|${kind}`;
    const key = leanProgramKey(shape, lacks, lean);
    const asks = (): LeanAsk => ({
      shape,
      lean,
      lacks,
      lacksTinted,
      isLong: (of) => isLong(of, kind, (name) => this.litOn[name]),
      sources: (of, without) =>
        withoutVaryingsGlsl(
          {
            vertex: modelVertexOf(variant, kind),
            fragment: leanBound(
              kind === null ? this.flatFragSource : this.modelFragment(kind, 'whole'),
              of,
            ),
          },
          without,
        ),
    });
    if (this.leansPrepared !== null) {
      this.leans.prepare(key, asks);
      this.leansPrepared.push(key);
      return null;
    }
    const held = this.leans.take(key, more !== null, asks);
    if (held === null) return null;
    const { gl } = this;
    gl.useProgram(held.program);
    const u = held.uniforms;
    /* The mesh's own colour and glow, where its vertices share them: another mesh's may be in there. */
    if ((lacks & SHARED_COLOR) !== 0) gl.uniform3fv(u['uSharedColor'] ?? null, mesh.shared, 0, 3);
    if ((lacks & SHARED_GLOW) !== 0) gl.uniform1f(u['vEmissive'] ?? null, mesh.shared[3] as number);
    this.catchUp(held);
    return held;
  }

  /** Ask for a switch, which the next `beginFrame` compiles in. Never glass with it turned off. */
  /** A switch the lit programs are rebuilt without, at the next frame. The only way one goes off: see `rebuildLit`. */
  private dropLit(feature: LitSwitch): void {
    if (!this.litWanted[feature]) return;
    this.litWanted[feature] = false;
    this.litAsked = true;
  }

  /**
   * Whether the frame can carry its materials' reflections, decided again: scene light to swap the probe's share in, and one
   * sample, which the trace's depth copy and both maps are. Said where it cannot, in the words the other backend uses, and the
   * maps and the lit switch that writes them made or let go to match. At the start, and when either side of it changes.
   */
  private refitFrameReflections(): void {
    const refusal =
      this.frameReflections === null
        ? null
        : this.sceneTarget === null || !this.sceneTarget.keepsRange
          ? 'the frame keeps no scene light to swap the probe in (`screenEffects` and `hdrScene`)'
          : this.sceneTarget.sampleCount > 1
            ? 'a multisampled frame has no single depth or colour to march through'
            : null;
    if (refusal !== null) console.warn(`WebGL2: ${frameReflectionsRefused(refusal)}`);
    if (this.frameReflections !== null && refusal === null) {
      this.reflectionTargets ??= new ReflectionSurfaceTargets(this.gl);
      /* The lit programs write the maps from the first frame they are rebuilt in. See `litOn`. */
      this.askLit('REFLECTION_MAPS');
      return;
    }
    this.reflectionTargets?.dispose();
    this.reflectionTargets = null;
    this.dropLit('REFLECTION_MAPS');
  }

  /**
   * A lit program's uniforms, told which of them its parts compiled out: under strict mode a lookup of one of those is not a
   * miss (`compiledOutUniforms`), and any other name it lacks still is. Init-time, as every program is made.
   */
  /**
   * A lean program's uniforms: the lit stage cut for a plain surface, so a name the whole program has and the cut lacks is
   * what the cut removed, and not reported. A name neither has still is. See `leanPrograms.ts`.
   */
  private leanLocations(
    program: WebGLProgram,
    label: string,
  ): Record<string, WebGLUniformLocation> {
    const without = compiledOutUniforms((part) =>
      part === 'NIGHT_EMISSIVE' ? this.quality.nightEmissive : this.litOn[part as LitSwitch],
    );
    for (const name of Object.keys(this.flatUniforms)) without.add(name.replace(/\[0\]$/, ''));
    this.lights.attach(program);
    return uniformLocations(this.gl, program, label, without);
  }

  private litLocations(program: WebGLProgram, label: string): Record<string, WebGLUniformLocation> {
    const without = compiledOutUniforms((part) =>
      part === 'NIGHT_EMISSIVE' ? this.quality.nightEmissive : this.litOn[part as LitSwitch],
    );
    return uniformLocations(this.gl, program, label, without);
  }

  private askLit(feature: LitSwitch): void {
    if (this.litWanted[feature]) return;
    if (feature === 'GLASS_SHADOWS' && this.quality.glassShadows === 'off') return;
    this.litWanted[feature] = true;
    this.litAsked = true;
  }

  /**
   * The one sink handed to every caster enumeration.
   *
   * Built once at construction, arrow properties closing over `this`: a sink created
   * per pass would allocate six objects per light per frame.
   */
  /** What the sun's light keeps through glass, made the first time glass casts: `sunGlassTint.ts`. */
  private sunGlassTint: SunGlassTint | null = null;
  /** Light volumes marched at half size, made the first time one is asked for. See `lightVolumeHalf.ts`. */
  private halfVolumes: HalfVolumes | null = null;
  /** The five programs a pane casts its colour through, compiled the first time glass casts. */
  private glassTintPrograms: GlassTintPrograms | null = null;
  /** True while the glass list is replayed into the glass depth layer through `casterSink`. */
  private drawingGlassDepth = false;
  /** How many times a shadow array grew its glass layers: once per family, and never again. */
  private sunGlassRebuilds = 0;
  /** The light a tint pass is drawn for, and one pane's colour and clarity: uploaded per entry. */
  private readonly glassLight = new Float32Array(4);
  private readonly glassPane = new Float32Array(4);
  /** The glass the open shadow pass was offered, kept for its own passes: `glassCasters.ts`. */
  private readonly glassCasters = new GlassCasterList();
  /** One resolution every glass caster is read through, so recording one allocates nothing. */
  private readonly glassCasterScratch: ResolvedGlass = {
    transmission: 0,
    frost: 0,
    tint: [1, 1, 1],
  };
  /** The rigid casters of the enumeration under way. See `casterGather.ts`. */
  private readonly casters = new CasterGather<Mesh, SurfaceTexture>();

  /** Everything `casters` contains into the open depth pass, like with like. */
  private castAll(casters: ShadowCasters): void {
    this.casters.begin();
    casters(this.casterSink);
    const { instances, count } = this.casters.pack(RUN_WORTH);
    if (count > 0) {
      const { gl } = this;
      this.runBuffer ??= gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.runBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, instances, gl.STREAM_DRAW, 0, count * INSTANCE_FLOATS);
    }
    this.casters.drain(this.castKind);
  }

  private readonly castKind = (kind: CasterKind<Mesh, SurfaceTexture>): void => {
    const { mesh, twoSided, cutout } = kind;
    if (mesh === null) return;
    if (kind.count < RUN_WORTH) {
      let at = kind.first;
      for (let i = 0; i < kind.count; i++) {
        at = this.casters.modelOf(at, CASTER_MODEL);
        this.castMesh(mesh, CASTER_MODEL, twoSided, cutout);
      }
      return;
    }
    const { gl } = this;
    if (this.runBuffer === null) return;
    const u = cutout === null ? this.depthInstancedUniforms : this.depthInstancedCutoutUniforms;
    gl.useProgram(cutout === null ? this.depthInstancedProgram : this.depthInstancedCutoutProgram);
    if (cutout === null) this.bindInstancedDepth(u);
    else this.bindCutoutDepth(u, cutout);
    if (twoSided) gl.disable(gl.CULL_FACE);
    this.shadowDrawBudget.ask();
    mesh.drawRun(gl, this.runBuffer, kind.count, kind.at);
    if (twoSided && this.depthPassCullsFaces) gl.enable(gl.CULL_FACE);
    gl.useProgram(this.depthProgram);
    if (cutout !== null) this.restoreSurfaceTextureUnit();
  };

  /** One rigid caster, drawn now. */
  private castMesh(
    mesh: Mesh,
    model: ReadonlyMat4,
    twoSided: boolean,
    cutout: CutoutCaster<SurfaceTexture> | null,
  ): void {
    this.shadowDrawBudget.ask();
    const { gl } = this;
    const u = cutout === null ? this.depthUniforms : this.depthCutoutUniforms;
    if (cutout !== null) {
      gl.useProgram(this.depthCutoutProgram);
      this.bindCutoutDepth(u, cutout);
    }
    gl.uniformMatrix4fv(u['uModel'] ?? null, false, model);
    /* A two-sided caster casts from whichever face the light sees: nothing culled. */
    if (twoSided) gl.disable(gl.CULL_FACE);
    mesh.draw(gl);
    if (twoSided && this.depthPassCullsFaces) gl.enable(gl.CULL_FACE);
    if (cutout === null) return;
    /* Hand the pass back as it was found: the next caster may be rigid and opaque. */
    gl.useProgram(this.depthProgram);
    this.restoreSurfaceTextureUnit();
  }

  /** The pass's matrix and peel, which is all an instanced caster's own program needs. */
  private bindInstancedDepth(u: Record<string, WebGLUniformLocation>): void {
    const { gl } = this;
    gl.uniformMatrix4fv(u['uLightViewProj'] ?? null, false, this.activeDepthViewProj);
    gl.uniform1i(u['uPeelShadowLayer'] ?? null, this.activeDepthPeel ? 1 : 0);
    if (this.activeDepthPeel) gl.uniform1i(u['uPreviousShadowMap'] ?? null, 0);
  }

  private readonly casterSink: ShadowCasterSink = {
    mesh: (mesh, model, material) => {
      if (!this.drawingGlassDepth && !castsDepth(material)) {
        /* Glass: kept aside for its own two passes rather than dropped. See `glassCasters.ts`. */
        if (this.quality.glassShadows !== 'off' && glassOf(material, this.glassCasterScratch)) {
          this.glassCasters.recordMesh(mesh, model, material, this.glassCasterScratch);
          this.askLit('GLASS_SHADOWS');
        }
        return;
      }
      /*
       * The sink takes the opaque handle both backends share, and this renderer only ever
       * handed out its own `Mesh`. Narrowing is safe here for that reason and nowhere else:
       * a handle from the other backend would have to have crossed renderers to arrive.
       */
      const geometry = mesh as Mesh;
      if (geometry.indexCount === 0) return;
      const twoSided = material?.doubleSided === true;
      const cutout = cutoutOf(material) as CutoutCaster<SurfaceTexture> | null;
      /* Held with those like it until the enumeration is done. See `casterGather.ts`. */
      const held =
        this.casters.open &&
        !geometry.hasChannel &&
        this.casters.add(geometry, model as Float32Array, twoSided, cutout);
      if (!held) this.castMesh(geometry, model, twoSided, cutout);
    },
    /**
     * A batch into the depth map, placed by the same matrices the visible draw uses.
     *
     * No `uModel`: the instanced depth program has none, its placement being the four attribute
     * columns the batch's own buffer supplies.
     */
    instanced: (batch, data, material) => {
      if (!this.drawingGlassDepth && !castsDepth(material)) {
        if (this.quality.glassShadows !== 'off' && glassOf(material, this.glassCasterScratch)) {
          this.glassCasters.recordInstanced(batch, data, material, this.glassCasterScratch);
          this.askLit('GLASS_SHADOWS');
        }
        return;
      }
      const { gl } = this;
      const gpuBatch = batch as InstancedBatch;
      const count = Math.min(data.count, gpuBatch.capacity);
      if (count === 0) return;
      const clip = gpuBatch.animation;
      if (clip !== null && clip.disposed) return;
      this.shadowDrawBudget.ask();
      const twoSided = material?.doubleSided === true;
      if (twoSided) gl.disable(gl.CULL_FACE);
      const cutout = cutoutOf(material);
      if (cutout !== null) {
        /* A crowd casts where its clip has moved it, through the animated variant. */
        const uniforms =
          clip === null ? this.depthInstancedCutoutUniforms : this.depthAnimatedCutoutUniforms;
        gl.useProgram(
          clip === null ? this.depthInstancedCutoutProgram : this.depthAnimatedCutoutProgram,
        );
        this.bindCutoutDepth(uniforms, cutout);
        if (clip !== null) this.bindAnimation(uniforms, gpuBatch);
        gpuBatch.draw(gl, count, this.presentedFrameCount);
        if (twoSided && this.depthPassCullsFaces) gl.enable(gl.CULL_FACE);
        gl.useProgram(this.depthProgram);
        this.restoreSurfaceTextureUnit();
        return;
      }
      const u = clip === null ? this.depthInstancedUniforms : this.depthAnimatedUniforms;
      gl.useProgram(clip === null ? this.depthInstancedProgram : this.depthAnimatedProgram);
      this.bindInstancedDepth(u);
      if (clip !== null) this.bindAnimation(u, gpuBatch);
      gpuBatch.draw(gl, count, this.presentedFrameCount);
      if (twoSided && this.depthPassCullsFaces) gl.enable(gl.CULL_FACE);
      gl.useProgram(this.depthProgram);
    },
    skinnedMesh: (mesh, model, palette, material, cloth) => {
      if (!this.drawingGlassDepth && !castsDepth(material)) {
        if (this.quality.glassShadows !== 'off' && glassOf(material, this.glassCasterScratch)) {
          this.glassCasters.recordSkinned(mesh, model, palette, material, this.glassCasterScratch);
          this.askLit('GLASS_SHADOWS');
        }
        return;
      }
      this.shadowDrawBudget.ask();
      const { gl } = this;
      /* A rig of eight casts through the caster built with SKIN_EIGHT on, as it draws. */
      const eightCaster =
        (mesh as Mesh).isSkinnedEight &&
        this.depthSkinned8Program !== null &&
        this.depthSkinned8Uniforms !== null;
      /* A garment casts through the cloth-bound caster of its rig's kind, as it draws. */
      const clothCaster =
        cloth === undefined
          ? undefined
          : this.clothDepth.get((mesh as Mesh).isSkinnedEight ? '8' : '4');
      const u =
        clothCaster?.uniforms ??
        (eightCaster
          ? (this.depthSkinned8Uniforms as Record<string, WebGLUniformLocation | null>)
          : this.depthSkinnedUniforms);
      gl.useProgram(
        clothCaster?.program ??
          (eightCaster ? this.depthSkinned8Program : this.depthSkinnedProgram),
      );
      gl.uniformMatrix4fv(u['uLightViewProj'] ?? null, false, this.activeDepthViewProj);
      gl.uniform1i(u['uPeelShadowLayer'] ?? null, this.activeDepthPeel ? 1 : 0);
      /* The peel layer reads the first pass's depths; `beginShadowPass` bound that texture to
         unit 0 for the rigid program and this one samples the same unit. */
      if (this.activeDepthPeel) gl.uniform1i(u['uPreviousShadowMap'] ?? null, 0);
      gl.uniformMatrix4fv(u['uModel'] ?? null, false, model);
      this.skinPalette.update(gl, palette);
      this.skinPalette.bind(gl, SKIN_PALETTE_TEXTURE_UNIT);
      gl.uniform1i(u['uJointPalette'] ?? null, SKIN_PALETTE_TEXTURE_UNIT);
      if (clothCaster !== undefined && cloth !== undefined) {
        this.bindCloth(u, {
          binding: cloth.binding as unknown as GlClothBinding,
          particles: cloth.particles as unknown as GlClothParticles,
        });
      }
      /* Narrowing is safe for the reason `mesh` above gives: this renderer only ever handed
         out its own `Mesh`. */
      (mesh as Mesh).draw(gl);
      /* Hand the pass back exactly as it was found, the same contract `scatter` keeps: the
         enumeration may submit a rigid mesh next, and that one relies on the depth program
         still being bound. */
      gl.useProgram(this.depthProgram);
    },
    scatter: (scatter, data, windX, windZ, windGust, timeSeconds, trample = null) => {
      if (data.count === 0) return;
      this.scatterDepthBudget.ask();
      const { gl } = this;
      const u = this.scatterDepthUniforms;
      gl.useProgram(this.scatterDepthProgram);
      gl.uniformMatrix4fv(u['uLightViewProj'] ?? null, false, this.activeDepthViewProj);
      gl.uniform1i(u['uPeelShadowLayer'] ?? null, this.activeDepthPeel ? 1 : 0);
      // The peel layer reads the first pass's depths; `beginShadowPass` has already
      // bound that texture to unit 0 for the rigid program.
      if (this.activeDepthPeel) gl.uniform1i(u['uPreviousShadowMap'] ?? null, 0);
      this.bindScatterDeform(u, windX, windZ, windGust, timeSeconds, trample);

      gl.disable(gl.CULL_FACE);
      /* The surface hands out an opaque handle; this backend's are always its own. */
      (scatter as InstancedMesh).draw(gl, data.count);
      if (this.depthPassCullsFaces) gl.enable(gl.CULL_FACE);
      // Hand the pass back exactly as it was found: the enumeration may submit a
      // rigid mesh next, and that one relies on the depth program still being bound.
      gl.useProgram(this.depthProgram);
    },
  };

  /**
   * What a cutout depth draw needs beyond the plain one: the pass's matrix and peel, the material's
   * cutoff and UV scale, and its albedo on the surface unit, which the caller gives back after.
   */
  private bindCutoutDepth(
    u: Record<string, WebGLUniformLocation>,
    cutout: CutoutCaster<SurfaceTextureHandle>,
  ): void {
    const { gl } = this;
    gl.uniformMatrix4fv(u['uLightViewProj'] ?? null, false, this.activeDepthViewProj);
    gl.uniform1i(u['uPeelShadowLayer'] ?? null, this.activeDepthPeel ? 1 : 0);
    if (this.activeDepthPeel) gl.uniform1i(u['uPreviousShadowMap'] ?? null, 0);
    gl.uniform2f(u['uUvScale'] ?? null, cutout.u, cutout.v);
    gl.uniform2f(u['uUvOffset'] ?? null, cutout.uOffset, cutout.vOffset);
    gl.uniform2f(u['uAlphaCutout'] ?? null, cutout.cutoff, cutout.dithered);
    /* Narrowed for the reason the sink's own `mesh` gives: this renderer only hands out its own. */
    (cutout.albedo as SurfaceTexture).bind(gl, SURFACE_TEXTURE_UNIT);
  }

  private readonly drawPointShadowFace = (viewProj: ReadonlyMat4): void => {
    const casters = this.pointShadowCasters;
    if (casters === null) return;
    const { gl } = this;
    /*
     * **Range-corrected but not reversed, exactly as `beginShadowPass` does for the directional
     * cascades.** `EXT_clip_control` is context state: with it on, a face matrix still emitting
     * OpenGL's `[-1, 1]` loses everything below zero, so half of every point-shadow face is
     * clipped away. The map then shadows the wrong things and the scene reads as *shaded* rather
     * than broken, which is why it survived six attempts — it is the point-light shadow term, and
     * bisecting the lit expression is what finally named it.
     */
    const faceViewProj = this.reversedDepth
      ? this.shadowMatrix(viewProj, this.faceViewProjStore)
      : viewProj;
    this.activeDepthViewProj = faceViewProj;
    this.activeDepthPeel = false;
    gl.useProgram(this.depthProgram);
    gl.uniform1i(this.depthUniforms['uPeelShadowLayer'] ?? null, 0);
    gl.uniformMatrix4fv(this.depthUniforms['uLightViewProj'] ?? null, false, faceViewProj);
    /* A face is an enumeration of its own: its glass is its own. */
    this.glassCasters.clear();
    this.castAll(casters);
    /*
     * The first face to offer glass interleaves the array, before its opaque depth is resolved:
     * `PointShadowArray.growForGlass`. Nothing baked before this saw glass, so nothing re-bakes.
     */
    if (this.glassCasters.count > 0 && this.quality.glassShadows !== 'off') {
      const tintEdge =
        this.quality.glassShadows === 'half' ? OCTAHEDRAL_EDGE >> 1 : OCTAHEDRAL_EDGE;
      this.pointShadowArray?.growForGlass(gl, tintEdge);
    }
  };

  /**
   * A lamp's glass, after each face's opaque depth: `PointShadowMap.bake` asks and binds, this
   * draws, through the same sinks the sun's glass takes and in the face's own matrix.
   */
  private readonly pointGlassDraw: PointGlassDraw = {
    offered: () => this.glassCasters.count > 0,
    draw: (pass, x, y, z) => {
      const { gl } = this;
      if (pass === 'depth') {
        /* Nothing on the unit the depth programs declare a previous map on: see `flushSunGlass`. */
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
        this.activeDepthPeel = false;
        gl.useProgram(this.depthProgram);
        gl.uniform1i(this.depthUniforms['uPeelShadowLayer'] ?? null, 0);
        gl.uniformMatrix4fv(
          this.depthUniforms['uLightViewProj'] ?? null,
          false,
          this.activeDepthViewProj ?? IDENTITY_MAT4,
        );
        this.drawingGlassDepth = true;
        this.glassCasters.replay(this.glassDepthSink);
        this.drawingGlassDepth = false;
        return;
      }
      this.glassTintPrograms ??= new GlassTintPrograms(gl);
      /* A place, w 1: the tint takes each pane's angle to the lamp from its own position. */
      this.glassLight[0] = x;
      this.glassLight[1] = y;
      this.glassLight[2] = z;
      this.glassLight[3] = 1;
      this.glassCasters.replay(this.glassTintSink);
    },
  };

  /** The glass hook a bake is handed: none at all when glass shadows are off. */
  private get pointGlass(): PointGlassDraw | null {
    return this.quality.glassShadows === 'off' ? null : this.pointGlassDraw;
  }

  /**
   * Viewport in CSS pixels rather than device pixels.
   *
   * What screen-space overlays lay out against: sizing text in the drawing
   * buffer makes it a third the size on a high-DPI phone, which is exactly the
   * screen where it is hardest to read.
   */
  get cssWidth(): number {
    return this.cssBox.width;
  }

  get cssHeight(): number {
    return this.cssBox.height;
  }

  /**
   * Told when the drawing context is lost. See `attachContextLoss`.
   *
   * A lost context is a black screen the game does not otherwise notice: nothing
   * throws, the loop keeps running, and every draw call quietly does nothing.
   */
  onContextLost(listener: () => void): void {
    this.contextLostListeners.push(listener);
  }

  onOutOfMemory(listener: () => void): void {
    this.memory.onOutOfMemory(listener);
  }

  heldBytes(): HeldBytes {
    return this.memory.read();
  }

  /**
   * Told when a new renderer can be made on this canvas, once this one was lost: `onContextLost` says when that was.
   *
   * **This one draws nothing again.** A context that comes back is an empty one, and a WebGPU device never does; there it is told once the card can be had again. So a listener lets this
   * renderer go and makes another with `createRenderer` on the same canvas, and hands it everything a second time. `keepRenderer` is that, for a game that builds its picture in one function.
   */
  onContextRestored(listener: () => void): void {
    this.contextRestoredListeners.push(listener);
  }

  /* -- Visibility ----------------------------------------------------------------------- */

  /** Rebuilt once per `bindMeshPass`, never per draw. */
  private readonly frustum: Frustum = createFrustum();

  /**
   * Whether a mesh placed by this matrix is anywhere in the frame.
   *
   * Valid between `bindMeshPass` and `endFrame`, because that is when a camera has been given.
   * **A consumer is better placed to use this than `cullDraws` is**: it can skip the model
   * matrix, the animation update and the material switch as well, none of which the renderer can
   * avoid once `drawMesh` has been called.
   */
  visible(bounds: Bounds, model: ReadonlyMat4): boolean {
    return boundsVisible(this.frustum, bounds, model);
  }

  /* -- Occlusion culling ----------------------------------------------------------------- */

  /**
   * The occlusion buffer, or null where the profile did not ask for one.
   *
   * **Built at the first `bindMeshPass` rather than at construction**, because a field initialiser
   * runs before the constructor body and `quality` is not resolved yet there. Resized when the
   * drawing buffer's aspect changes and cleared at every pass — which is also where the
   * view-projection it projects through comes from.
   */
  private occlusion: OcclusionBuffer | null = null;

  /**
   * Declare a box that things behind it may safely be hidden by.
   *
   * **Between `bindMeshPass` and the first `drawMesh`**, because the pass is what supplies the
   * camera and the first test is what freezes the pyramid. A no-op when the profile asked for no
   * occlusion buffer, so a consumer may call it unconditionally.
   *
   * The box is in the model matrix's own space, and it is the box you may be *hidden by* rather
   * than the one you occupy — an occluder larger than the solid it stands for culls things that are
   * visible, which is a hole in the world. `OcclusionBuffer` carries the rest of the reasoning.
   */
  addOccluder(min: ArrayLike<number>, max: ArrayLike<number>, model: ReadonlyMat4): void {
    this.releaseRun();
    this.occlusion?.addOccluder(min as Float32Array, max as Float32Array, model);
  }

  /**
   * Declare a baked distance field that indirect light may be traced against.
   *
   * **Recorded by nothing on this backend, and that is the refusal rather than an oversight.**
   * Composing the world's field and marching probes through it is compute, and WebGL2 has no
   * compute stage — `INDIRECT_LIGHT_WEBGL2_REFUSAL` says so once a frame-loop when
   * `quality.indirectLight` is on. The method exists here because `RendererApi` is this class's
   * shape, and a consumer that declares its fields unconditionally must not have to ask which
   * backend it got: this is a no-op for the same reason `addOccluder` is one when the profile
   * asked for no occlusion buffer.
   *
   * The field is in the model matrix's own space and the matrix must carry uniform scale only.
   * `composeGlobalField` gives the reason: a distance is not preserved by a non-uniform scale.
   */
  addDistanceField(
    _field: FieldSource,
    _model: ReadonlyMat4,
    _albedo?: ArrayLike<number>,
    _emissive?: ArrayLike<number>,
  ): void {
    this.releaseRun();
    /* Deliberately nothing. See the comment above. */
  }

  /** Forget the fields declared this frame. A no-op here, as `addDistanceField` is. */
  clearDistanceFields(): void {
    this.releaseRun();
    /* Deliberately nothing. See `addDistanceField`. */
  }

  /** Never measured here, because nothing is composed. See `addDistanceField`. */
  get distanceFieldMs(): number | null {
    return null;
  }

  /** Never traced here either, so there is no refresh to time. See `addDistanceField`. */
  get indirectBakeMs(): number | null {
    return null;
  }

  /** Nothing to read, for the same reason. A consumer may call it unconditionally. */
  readDistanceFieldTimings(): void {
    this.releaseRun();
    /* Deliberately nothing. See `addDistanceField`. */
  }

  /**
   * Whether a mesh is entirely behind the occluders declared this frame.
   *
   * **False whenever anything is uncertain**, including when no occluders were declared and when
   * the profile asked for no buffer — so a consumer may call it unconditionally and a scene that
   * declares nothing behaves exactly as it did before. Read it beside `visible`, which answers the
   * other half of the same question.
   */
  occluded(bounds: Bounds, model: ReadonlyMat4): boolean {
    return this.occlusion?.occluded(bounds, model) ?? false;
  }

  /**
   * Whether a world-space box is wholly behind the declared occluders — the tighter question for
   * something that is a box, such as a region. False with no occlusion buffer. See `occluded`.
   */
  occludedBox(min: ArrayLike<number>, max: ArrayLike<number>): boolean {
    return this.occlusion?.occludedBox(min, max) ?? false;
  }

  /* -- Registered passes ---------------------------------------------------------------- */

  private readonly passes: PassRegistry = createPassRegistry();
  /** Built once so invoking somebody else's pass allocates nothing. See `PassDefinition.draw`. */
  /**
   * Built once and mutated, because `drawPass` is a per-frame path and the house rule about
   * allocation binds it. The grade is written each call, since it depends on the frame.
   */
  private passContext: {
    backend: 'webgl2';
    gl: WebGL2RenderingContext;
    outputTransform: number;
    outputExposure: number;
    sceneColor: WebGLTexture | null;
    sceneDepth: WebGLTexture | null;
    kept: number | undefined;
  } | null = null;
  /** What `PassDefinition.keepDraw` is told. */
  private passRound = 0;
  private passDevice: PassDevice | null = null;

  /**
   * Let something outside this file draw into the frame.
   *
   * **The one thing that makes a rendering package possible.** The verb surface here is fixed and
   * a package cannot add to it, so `splats`, `ui2d` and `xr` had nowhere at all to put a draw
   * call. `init` runs now rather than at the first frame, because building a pipeline in the
   * frame loop is the allocation the house rules are about.
   */
  /** Each registered pass's declared reads, as a mask, resolved once at registration. */
  private readonly passReads = new Map<PassHandle, number>();

  registerPass(definition: PassDefinition): PassHandle {
    this.releaseRun();
    const handle = registerIn(this.passes, definition);
    /*
     * Both the same here: this backend runs the GLSL natively, so no generator has flipped
     * anything. **What they carry is the depth remap whenever this context draws reversed**, and
     * they were the identity until a splat capture was drawn among meshes on this backend: the
     * renderer's own draws go through `GL_DEPTH_REMAP` (`sceneMatrix`), a pass's projection did
     * not, so a pass wrote conventional depth into a reversed buffer and a splat behind a post was
     * drawn over it. Identity where clip control is missing and depth stays conventional.
     */
    const correction = this.reversedDepth ? GL_DEPTH_REMAP : IDENTITY_CLIP;
    this.passDevice ??= {
      backend: 'webgl2',
      gl: this.gl,
      clipCorrection: correction,
      depthCorrection: correction,
    };
    if (definition.prepare !== undefined) this.preparingPasses++;
    /* Resolved once: `maskOf` builds an array, and the frame path may not. */
    this.passReads.set(handle, maskOf(...(definition.reads ?? [])));
    definition.init?.(this.passDevice);
    return handle;
  }

  /**
   * How many registered passes declare `prepare`, so a frame with none walks nothing.
   *
   * The registry is a slot table and enumerating it every frame to discover that nobody wants a
   * step is exactly the per-frame work the house rules are about. A counter is one integer and
   * two increments over the life of a pass.
   */
  private preparingPasses = 0;
  /** Mutated in place, because `beginFrame` is a per-frame path. See `PassDefinition.prepare`. */
  private prepareContext: { backend: 'webgl2'; gl: WebGL2RenderingContext } | null = null;

  /**
   * Give every pass that owns a target its chance to fill it, before the frame's own is bound.
   *
   * **The default framebuffer is bound here and must still be bound when this returns** — the
   * contract `PrepareContext` writes out. Nothing verifies it, which is the honest state of this
   * backend: there is no verb-level graph to schedule against, so ordering is the caller's
   * politeness rather than a property of an encoder. What would make that wrong is two
   * target-owning passes and one of them misbehaving, and the answer then is a debug build that
   * reads the binding back after each `prepare` and names the pass that lost it.
   */
  private runPreparePasses(): void {
    if (this.preparingPasses === 0) return;
    this.prepareContext ??= { backend: 'webgl2', gl: this.gl };
    for (const definition of this.passes.definitions) {
      definition?.prepare?.(this.prepareContext);
    }
    this.takeBack();
  }

  /**
   * The state the world is drawn with, as it is for the life of the renderer, after somebody else has had the context.
   *
   * **Here rather than in each pass, because a pass that forgets is silent.** The clouds switched culling off to fill their
   * target and left it so, and from then on every mesh of the frame was drawn inside and out: the right picture, at up to
   * twice the cost, and a different one from WebGPU's wherever something was wound backwards. `SceneTarget.resolve` had done
   * the same before them. What it gives up is three calls a frame that a careful pass had made already.
   */
  private takeBack(): void {
    const { gl } = this;
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
  }

  /**
   * Run one, here, now.
   *
   * **Immediate, because this backend draws immediately**: the framebuffer the frame is going
   * into is already bound and a callback *is* a pass. The WebGPU side records it instead and
   * runs it at the flush, and the difference is invisible to the caller — which is the point of
   * both. The caller's position in its own draw order is the only thing that decides where this
   * geometry lands, exactly as it is for every built-in verb.
   */
  drawPass(handle: PassHandle): void {
    this.releaseRun();
    if (this.contextLost) return;
    const definition = passAt(this.passes, handle);
    if (definition === undefined) return;
    this.passContext ??= {
      backend: 'webgl2',
      gl: this.gl,
      outputTransform: 0,
      outputExposure: 1,
      sceneColor: null,
      sceneDepth: null,
      kept: undefined,
    };
    const context = this.passContext;
    /* Nothing asked before is waiting here, so each draw begins a round. See `PassDefinition.keepDraw`. */
    context.kept = definition.keepDraw?.((this.passRound += 1));
    context.outputTransform = this.passGrade();
    context.outputExposure = this.passGradeExposure();
    /*
     * The copies a pass declared it reads, taken here with everything drawn before it: colour
     * afresh at each reading pass, as WebGPU's `takePassColour` does, so a full-screen effect drawn
     * last reads the whole frame; depth afresh too, since a blit is the whole cost of either here.
     * Not in a mirror, a probe's face or a capture, whose pictures are not the frame's.
     */
    const reads = this.passReads.get(handle) ?? 0;
    const own = !this.reflectionPassActive && !this.probePassActive && !this.capturePassActive;
    context.sceneColor =
      own && (reads & COLOR_SNAPSHOT) !== 0
        ? (this.sceneTarget?.snapshotColor(true) ?? null)
        : null;
    context.sceneDepth =
      own && (reads & DEPTH_SNAPSHOT) !== 0
        ? (this.sceneTarget?.snapshotDepth(true) ?? null)
        : null;
    definition.draw(context as PassContext);
    /* A pass may draw with the renderer too, and what follows it binds another. */
    this.releaseRun();
    this.takeBack();
    /* A pass puts back whether blending was on, and cannot know the function it was on with. */
    if (this.overPage) endBlend(this.gl);
  }

  /** Let go of a pass. A handle kept past this draws nothing; see `PassHandle`. */
  unregisterPass(handle: PassHandle): void {
    this.releaseRun();
    const definition = unregisterIn(this.passes, handle);
    if (definition?.prepare !== undefined) this.preparingPasses--;
    this.passReads.delete(handle);
    if (definition !== undefined && this.passDevice !== null) definition.dispose?.(this.passDevice);
  }

  /**
   * Whether this backend can run a compute definition at all. It cannot.
   *
   * **A value-typed member answered honestly**, which the 2026-08-13 rule requires of every
   * backend: a missing method names itself and a missing property is `undefined`, which in
   * arithmetic is a picture rather than an error. `FrameTimer.available` is the same shape, and
   * its comment names the alternative as the worst number available to invent.
   *
   * What it gives up: a consumer must branch, and a package that wants a GPU sort has to carry a
   * second implementation. What would make it wrong: nothing short of WebGL2 gaining compute
   * shaders, which it will not — the specification has none and is closed.
   */
  /*
   * Annotated `boolean` rather than left to infer `false`. `RendererApi` is derived from this
   * class, so an inferred literal type would make the *shared surface* demand `false` and the
   * other backend's honest `true` would not satisfy it. A member both backends answer must be
   * typed as the question, not as this backend's answer to it.
   */
  readonly computeSupported: boolean = false;

  /** Labels already refused, so a refusal is once a definition rather than once a frame. */
  private readonly refusedComputes = new Set<string>();

  /* -- The froxel table ----------------------------------------------------------------- */

  /**
   * The table the lit pass fetches, and the scratch the binner fills.
   *
   * **Allocated whether or not clustering is on**, because the sampler is declared
   * unconditionally and a declared sampler needs a complete texture bound to it — an incomplete
   * one is undefined behaviour a driver may read before it evaluates the branch that would have
   * skipped it, which is the argument `emptyTexture.ts` already makes. With clustering off this is
   * one texel rather than 292 KB.
   */
  private clusterTexture: WebGLTexture | null = null;
  private clusters: LightClusters | null = null;
  /** Refilled per frame; holds references and allocates nothing. See `resolvePointLights`. */
  private readonly clusterLights = createClusterLightSet();
  /** near, far, tan(fovY/2), aspect — written per frame, uploaded as one vec4. */
  private readonly clusterFrustum = new Float32Array(4);
  /** Where the slices begin and end for the pass at hand, and the mode and pass the table was filled for. */
  private readonly clusterRange = new Float32Array(2);
  private clusterMode: 1 | 2 = 1;
  private clustersDue = true;
  private clusterCamera: Camera | null = null;
  private clusterEnv: Environment | null = null;

  /**
   * Bind the froxel table and the four numbers that address it.
   *
   * **Always, even with clustering off.** `uClustered` is what decides whether the shader reads
   * any of it, and the binding has to be valid either way; see `clusterTexture`.
   */
  /**
   * Upload the photometric profiles a consumer loaded, and bind the atlas.
   *
   * **Called once per set rather than per frame**, because a profile is an asset: a fixture's
   * distribution does not change while the game runs, and re-uploading it every frame would be a
   * texture upload per frame for data that is constant.
   *
   * Passing an empty list is how a consumer clears them, and it leaves the single row of ones the
   * atlas falls back to — which is the multiplicative identity rather than darkness, so a scene
   * that drops its profiles goes back to plain lights rather than going black.
   */
  /**
   * Upload the cookies a consumer loaded, and bind the atlas.
   *
   * **One row of square tiles**, `COOKIE_TILE` a side, each image scaled into its tile
   * first (`tileImage.ts`). Called once per set rather than per frame, because a cookie is an asset: a fixture's
   * mask does not change while the game runs.
   *
   * Passing an empty list clears them and leaves the single white texel the atlas falls back to,
   * which is the multiplicative identity — a scene that drops its cookies goes back to plain
   * lights rather than going black.
   *
   * **The engine ships no cookie and never will**, which is the same line the glyph keys draw:
   * what a fixture throws is a consumer's art. `zero texture files` in `AGENTS.md` is a rule about
   * what the *engine* carries, and a consumer's own image has always been allowed — it is what
   * `createSurfaceTexture` and the material maps take.
   */
  setSpotCookies(images: readonly TexImageSource[]): void {
    this.releaseRun();
    this.cookieImages = images.map((image) => atTileSize(image, COOKIE_TILE));
    this.buildFixtureAtlas();
    /* The decals' band starts below the cookies, so their rows move with them. */
    if (this.baseDecalList.length > 0) this.setBaseDecals(this.baseDecalList);
  }

  setIesProfiles(profiles: readonly PhotometricProfile[]): void {
    this.releaseRun();
    this.iesAtlas = packIesAtlas(profiles);
    this.buildFixtureAtlas();
  }

  /**
   * The images the frame's base decals lay, each a `BASE_DECAL_TILE` square, into the fixture
   * atlas's band of them. **Once a frame is what this is for**: the same count again uploads the
   * squares and nothing else, while a different count builds the atlas again. An image of another
   * size is refused, said once, and its square left clear. See `baseDecals.ts`.
   */
  setBaseDecalImages(images: readonly TexImageSource[]): void {
    this.releaseRun();
    if (this.contextLost) return;
    if (images.length === this.decalImages.length && this.fixtureTexture !== null) {
      this.decalImages = images;
      const { gl } = this;
      gl.activeTexture(gl.TEXTURE0 + FIXTURE_ATLAS_TEXTURE_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, this.fixtureTexture);
      this.uploadDecalImages();
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
      return;
    }
    this.decalImages = images.slice();
    this.buildFixtureAtlas();
    this.setBaseDecals(this.baseDecalList);
  }

  /** The decal images into their squares of the atlas bound on the fixture unit. */
  private uploadDecalImages(): void {
    const { gl } = this;
    for (let tile = 0; tile < this.decalImages.length; tile++) {
      const image = this.decalImages[tile];
      if (image === undefined || !this.decalImageFits(image)) continue;
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        tile * BASE_DECAL_TILE,
        decalBandTop(this.cookieImages.length),
        gl.RGBA,
        gl.HALF_FLOAT,
        image,
      );
    }
  }

  /** Whether an image is a decal's square, said once where it is not. */
  private decalImageFits(image: TexImageSource): boolean {
    const { width, height } = sourceSize(image);
    if (width === BASE_DECAL_TILE && height === BASE_DECAL_TILE) return true;
    const refusal =
      `a base decal image of ${width} by ${height}; it is a square of ${BASE_DECAL_TILE} ` +
      'texels, and is left clear';
    if (!this.warnedBaseDecals.has(refusal)) {
      this.warnedBaseDecals.add(refusal);
      console.warn(`Renderer: ${refusal}.`);
    }
    return false;
  }

  /**
   * The decals laid into the base colours of the draws after it, until the next call, across
   * passes: each a box, an image of `setBaseDecalImages` and how much of it. **Refused, said once,
   * where the lit stage has no room** for their thirty-four vectors, and the draws are then marked
   * by none. See `baseDecals.ts`.
   */
  setBaseDecals(decals: readonly BaseDecal[]): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.baseDecalList = decals;
    if (decals.length > 0 && !this.baseDecalsFit()) {
      this.baseDecalFloats.fill(0);
    } else {
      const refusal = packBaseDecals(
        decals,
        this.decalImages.length,
        decalBandTop(this.cookieImages.length),
        this.baseDecalFloats,
      );
      if (refusal !== null && !this.warnedBaseDecals.has(refusal)) {
        this.warnedBaseDecals.add(refusal);
        console.warn(`Renderer: ${refusal}.`);
      }
      if ((this.baseDecalFloats[0] as number) > 0) this.askLit('BASE_DECALS');
    }
    this.materials.dirty();
    this.writeFlatVector('uBaseDecals', this.baseDecalFloats);
  }

  private baseDecalsFit(): boolean {
    this.decalRoom ??= this.switchFits('BASE_DECALS');
    if (!this.decalRoom && !this.warnedDecalRoom) {
      this.warnedDecalRoom = true;
      console.warn(
        'Renderer: base decals are refused on this device. They take thirty-four fragment uniform ' +
          'vectors the lit shader does not have, so nothing is marked. A lower `maxLights` makes ' +
          'the room, or WebGPU has it.',
      );
    }
    return this.decalRoom;
  }

  /**
   * The fixture atlas from the profiles and cookies in hand: the profiles' rows at the bottom, the
   * cookies' tiles on top, one `RGBA16F` texture. See `fixtureAtlas.ts` for the layout.
   *
   * **Half float, matching what the other backend must use**: a 32-bit float texture is not
   * filterable in core WebGPU, and both tables are curves and images that want linear filtering.
   * Linear and clamped: a profile is sampled between two angles, and a cookie's own inset is what
   * keeps a tile from its neighbour — clamping alone cannot, the seam being interior to the row.
   */
  private buildFixtureAtlas(): void {
    const { gl } = this;
    const layout = fixtureAtlasLayout(
      this.iesAtlas.height,
      this.cookieImages.length,
      this.decalImages.length,
    );
    if (this.fixtureTexture === null) this.fixtureTexture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + FIXTURE_ATLAS_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.fixtureTexture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA16F,
      layout.width,
      layout.height,
      0,
      gl.RGBA,
      gl.FLOAT,
      fixtureAtlasTexels(layout, this.iesAtlas),
    );
    for (let tile = 0; tile < this.cookieImages.length; tile++) {
      const image = this.cookieImages[tile];
      if (image === undefined) continue;
      gl.texSubImage2D(gl.TEXTURE_2D, 0, tile * COOKIE_TILE, 0, gl.RGBA, gl.HALF_FLOAT, image);
    }
    this.uploadDecalImages();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.iesRows = this.iesAtlas.height;
    this.iesPlanes = this.iesAtlas.planes;
    this.cookieTiles = this.cookieImages.length;
    /* The first profile or cookie is when the lit programs start reading them. See `litOn`. */
    if (this.iesRows > 1 || this.cookieTiles > 0) this.askLit('LIGHT_FIXTURES');
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Bind the fixture atlas and say what is in it. Always, for the reason `bindClusters` gives. */
  private bindIesAtlas(u: Record<string, WebGLUniformLocation>): void {
    const { gl } = this;
    /* Built on demand rather than at construction, for the reason the grade's placeholder is. */
    if (this.fixtureTexture === null) this.buildFixtureAtlas();
    gl.activeTexture(gl.TEXTURE0 + FIXTURE_ATLAS_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.fixtureTexture);
    gl.uniform1i(u['uFixtureAtlas'] ?? null, FIXTURE_ATLAS_TEXTURE_UNIT);
    gl.uniform3f(u['uFixtureShape'] ?? null, this.iesRows, this.iesPlanes, this.cookieTiles);
    gl.activeTexture(gl.TEXTURE0);
  }

  private bindClusters(
    u: Record<string, WebGLUniformLocation>,
    camera: Camera,
    env: Environment,
  ): void {
    const { gl } = this;
    const on = this.quality.clusteredLights;

    if (this.clusterTexture === null) {
      this.clusterTexture = gl.createTexture();
      /* Every row of a new texture is zero, which is what a fresh table compares itself with. */
      this.clusters = null;
      gl.activeTexture(gl.TEXTURE0 + CLUSTER_TABLE_TEXTURE_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, this.clusterTexture);
      /*
       * `NEAREST` and clamped, because this is data rather than a picture: every read is a
       * `texelFetch`, which ignores filtering, and a filtered integer texture is invalid anyway.
       */
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, on ? TABLE_WIDTH : 1, on ? TABLE_HEIGHT : 1);
    }

    gl.activeTexture(gl.TEXTURE0 + CLUSTER_TABLE_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.clusterTexture);
    gl.uniform1i(u['uClusterTable'] ?? null, CLUSTER_TABLE_TEXTURE_UNIT);

    /*
     * The frustum, read off the projection rather than taken as a parameter — **and with the view,
     * written whether or not the lights are clustered**: a surface overlay's rim finds its place on
     * the screen through the same two (`overlayScreen`).
     *
     * A perspective matrix carries `1 / tan(fovY/2)` at [5] and that over the aspect at [0], and
     * the near and far planes in [14] and [10]. Deriving them here means the binner and the shader
     * cannot disagree with the matrix the world was actually drawn with — which a caller-supplied
     * field of view could, silently, on any frame where the two got out of step.
     */
    const p = camera.projection;
    const tanHalfFovY = 1 / (p[5] ?? 1);
    const aspect = (p[5] ?? 1) / (p[0] ?? 1);
    const near = (p[14] ?? 0) / ((p[10] ?? -1) - 1);
    const far = (p[14] ?? 0) / ((p[10] ?? -1) + 1);
    this.clusterFrustum[0] = near;
    this.clusterFrustum[1] = far;
    this.clusterFrustum[2] = tanHalfFovY;
    this.clusterFrustum[3] = aspect;
    gl.uniformMatrix4fv(u['uView'] ?? null, false, camera.view);
    /* The table is one for every program a pass writes, so it is filled for the first of them. */
    if (on && (this.clustersDue || this.clusterCamera !== camera || this.clusterEnv !== env)) {
      this.fillClusters(camera, env);
    }
    if (on) this.clusterFrustum.set(this.clusterRange);
    gl.uniform4fv(u['uClusterFrustum'] ?? null, this.clusterFrustum);
    gl.uniform1i(u['uClustered'] ?? null, on ? this.clusterMode : 0);
  }

  /** The froxels' lists for a pass, and what is new in them sent. The table's texture is bound. */
  private fillClusters(camera: Camera, env: Environment): void {
    this.clustersDue = false;
    this.clusterCamera = camera;
    this.clusterEnv = env;
    const near = this.clusterFrustum[0] as number;
    const far = this.clusterFrustum[1] as number;
    const tanHalfFovY = this.clusterFrustum[2] as number;
    const aspect = this.clusterFrustum[3] as number;
    const view = camera.view as Float32Array;

    this.clusters ??= createLightClusters();
    /* The rectangles past the fixed arm's go into the table. See `ClusterLightSet.areas`. */
    const lights = fillClusterLightSet(env, this.clusterLights, this.shadedAreaLights);
    /* A slot is read only under `POINT_SHADOWS`; see `lightHasFixture`. */
    const shadowSlots = this.quality.pointShadows ? this.lightBudget.maxLights : 0;
    clusterDepthRange(lights, view, near, far, this.clusterRange);
    refreshLightClusters(
      this.clusters,
      lights,
      view,
      this.clusterRange[0] as number,
      this.clusterRange[1] as number,
      tanHalfFovY,
      aspect,
      /*
       * The budget this renderer's shader was built at, not the engine's own. A froxel record
       * carries the light's shadow slot, and on a part whose uniform grid could not hold the full
       * budget the shadow arrays are shorter than the light list: a light past the end has no slot
       * to name, and saying so here is what stops the shader having to discover it. The shader
       * guards the read as well, for a build that reaches it another way.
       */
      shadowSlots,
      near,
    );
    this.clusterMode = clusteredMode(lights, clusteredLightTotal(lights), shadowSlots);
    this.uploadClusterRows(this.clusters, this.clusters.recordRows);
    this.uploadClusterRows(this.clusters, this.clusters.clusterRows);
  }

  /** Send a range of the froxel table's rows, where there is one. The table's texture is bound. */
  private uploadClusterRows(clusters: LightClusters, rows: Int32Array): void {
    const first = rows[0] as number;
    const last = rows[1] as number;
    if (last < first) return;
    const { gl } = this;
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      first,
      TABLE_WIDTH,
      last - first + 1,
      gl.RGBA_INTEGER,
      gl.UNSIGNED_INT,
      clusters.table,
      first * TABLE_WIDTH * 4,
    );
  }

  /**
   * Refuse, in words, and hand back the handle that names nothing.
   *
   * **This is the defined-state half of the 2026-08-13 rule**, whose other half forbids a silent
   * no-op. There is nothing to degrade *to* here — a pass this backend cannot run can at least be
   * an empty method that leaves a visible hole in the picture, and a compute stage has no picture
   * to leave a hole in. So the degraded state is the refusal itself, spoken at the one moment a
   * consumer can still act on it: registration, which is init time, where the house rule puts
   * failures and never the frame loop, where it forbids them.
   *
   * **Zero rather than a live handle**, because `definitionAt` already reads zero as naming
   * nothing — handles start at 1 for exactly this reason — so the `dispatchCompute` that follows
   * is a no-op which has already announced itself rather than one that never speaks.
   *
   * `console.error` rather than a throw, for the reason `createGpuSurface` gives about the same
   * choice: a consumer registering during boot should get a diagnostic it can act on, not an
   * exception that takes the page down over a capability it can live without.
   */
  registerCompute(definition: ComputeDefinition): ComputeHandle {
    this.releaseRun();
    if (!this.refusedComputes.has(definition.label)) {
      this.refusedComputes.add(definition.label);
      console.error(
        `[driftengine] registerCompute(${JSON.stringify(definition.label)}) on the WebGL2 ` +
          'backend: WebGL2 has no compute shaders, so this will never be dispatched. Read ' +
          'renderer.computeSupported before registering, and supply the work another way.',
      );
    }
    return 0;
  }

  /** Nothing was registered, so there is nothing to dispatch. See `registerCompute`. */
  dispatchCompute(_handle: ComputeHandle): void {
    this.releaseRun();
  }

  /** Nothing was registered, so there is nothing to release. See `registerCompute`. */
  unregisterCompute(_handle: ComputeHandle): void {
    this.releaseRun();
  }

  /** Side length of the depth map, so callers can size the light frustum. */
  get shadowMapSize(): number {
    return this.quality.directionalShadowMapSize;
  }

  private readonly pickables = new PickableSet();
  private readonly pickOrigin = new Float32Array(3);
  private readonly pickDirection = new Float32Array(3);

  /**
   * What `createRenderer` makes: this device is asked first what it makes of a surface picture, and where that is not what the
   * picture is, every one goes another way. See `imageWays.ts`.
   */
  static async create(
    canvas: HTMLCanvasElement,
    quality: RenderQualityOptions = {},
    check: () => Promise<ImageAnswer> = checkImages,
  ): Promise<WebGL2Renderer> {
    const { way, fault } = await check();
    const renderer = new WebGL2Renderer(canvas, quality);
    imagesGo(renderer.gl, way);
    renderer.imageFault = renderer.imageFaultAtFirst = fault;
    if (fault !== '') console.warn(`WebGL2: ${fault}.`);
    return renderer;
  }

  /**
   * Construct the WebGL2 renderer directly.
   *
   * @deprecated Use `createRenderer(canvas, quality)`. This constructor can only ever give
   * you WebGL2, so a consumer that calls it opts out of WebGPU permanently and silently.
   * `createRenderer` returns the best backend the browser will give, falls back to this one
   * on its own, and tells you which it built.
   *
   * **It keeps working and it is not going away.** Three applications construct one today
   * and none of them is being made to move on a schedule that is not theirs; the deprecation
   * is how a *new* consumer is pointed at the right door, not a removal notice. The engine's
   * own factory calls it, which is the point: this is the implementation of the WebGL2
   * branch rather than a path being retired.
   */
  constructor(canvas: HTMLCanvasElement, qualityOptions: RenderQualityOptions = {}) {
    this.askedQuality = resolveRenderQuality(qualityOptions);
    this.profile = this.askedQuality;
    /* The grade this world asked for, until a frame says otherwise. See `setOutputExposure`. */
    this.exposure = this.quality.outputExposure;
    resolveFilmicCurve(DEFAULT_FILMIC_CURVE, this.filmConstants);
    if (
      this.quality.outputTransform === 'filmic' &&
      !(this.quality.screenEffects && this.quality.hdrScene)
    ) {
      console.warn(FILMIC_WITHOUT_COMPOSITE);
    }
    /*
     * Multisampling, but only when anything can use it.
     *
     * With `screenEffects` on, the scene is drawn into a single-sampled off-screen
     * target and the *only* thing that reaches the default framebuffer is one
     * fullscreen triangle carrying the finished image. A triangle covering the
     * viewport has no interior edges, so multisampling it is provably a no-op:
     * forcing `antialias: false` moved `gl.SAMPLES` from 4 to 0 with screenshots
     * that compare identical.
     *
     * It was not free, though. `antialias: true` makes the browser allocate a
     * multisampled backbuffer and resolve it every frame — at 4x and 4K that is
     * hundreds of megabytes of allocation and a full-screen resolve, spent on
     * nothing. Worth 2.5% even on a card with bandwidth to spare, and far more on
     * an integrated part where that memory comes out of the same budget the
     * shadow pool is already competing for.
     *
     * When `screenEffects` is off the scene draws straight to the canvas, its
     * geometry edges land here, and multisampling is exactly what it should be.
     */
    /*
     * `alpha: false` because the canvas has never had anything to say about what is
     * behind it, and saying so is worth a full-screen composite every frame.
     *
     * The default is `true`, and it is a promise the renderer then never uses: `beginFrame`
     * clears with an alpha of 1 and source-alpha blending leaves the destination at 1, so
     * every pixel handed to the browser is already opaque. Believing otherwise, the
     * compositor has to blend the whole drawing buffer over the page for every frame, and
     * it cannot treat the layer as opaque — which is the fast path fullscreen exists to
     * hand out, and the one place the cost of getting this wrong is most visible.
     *
     * Nothing here wants the other behaviour. `uOpacity` blends meshes against the *scene*,
     * not against the document; the page behind is `#000` in the one place any of the
     * canvas's box is uncovered, which is the letterboxing around a locked export buffer.
     *
     * Unless a profile asks for the page behind it (`transparentCanvas`), which is what that
     * composite is for.
     */
    this.overPage = drawsOverPage(this.quality, 'Renderer');
    const gl = canvas.getContext('webgl2', {
      alpha: this.overPage,
      antialias: !this.quality.screenEffects,
      powerPreference: 'high-performance',
    });
    if (gl === null) {
      throw new Error('WebGL2 is not available. This engine requires a WebGL2-capable browser.');
    }

    this.gl = gl;
    hearContext(gl);
    this.memory = countContext(gl);
    this.pictures = new PictureCheck(gl);
    this.pictures.onLost(({ kind, width, height, isPutBack, why }) => {
      this.lostPictures += 1;
      const says =
        `the graphics card had other numbers in ${this.lostPictures === 1 ? 'a stored picture' : `${this.lostPictures} stored pictures`} than were put there, the last a ${kind} of ${width} by ${height}, ` +
        (isPutBack
          ? 'which was put there again'
          : why === undefined
            ? 'and what it was made of is gone: say how to get it once more (`again`)'
            : `and it did not come again: ${why}`);
      this.imageFault = this.imageFaultAtFirst === '' ? says : `${this.imageFaultAtFirst}; ${says}`;
      console.warn(`WebGL2: ${says}.`);
    });
    listenCompiled(gl, this.compiled);
    holdsScene(gl, this.overPage);
    this.canvas = canvas;
    this.cssBox = new CssBox(canvas);
    /*
     * Before any pass can bind a sampler, so there is never a frame where "unused" means
     * "unbound". Two 1x1 uploads for the life of the renderer.
     */
    this.emptyTexture2D = createEmptyTexture2D(gl);
    this.emptyDriftIndex = createEmptyTexture3D(gl, true);
    this.emptyDriftAtlas = createEmptyTexture3D(gl, false);
    this.emptyTexture2DArray = createEmptyTexture2DArray(gl);
    this.emptyTextureCube = createEmptyTextureCube(gl);
    this.gpuTimer = new GpuTimer(gl, undefined, this.quality.gpuTiming);
    this.detachContextLoss = attachContextLoss(
      canvas,
      () => {
        this.contextLostFlag = true;
        forgetContext(gl);
        for (const listener of this.contextLostListeners) listener();
      },
      () => {
        /* Not this one's: it came back empty. See `contextLoss.ts`. Asked first, since whoever is told lets this renderer go. */
        const isHeard = this.contextRestoredListeners.length > 0;
        for (const listener of [...this.contextRestoredListeners]) listener();
        if (!isHeard)
          console.error(
            '[driftengine] the browser took the drawing context away and gave it back empty, so this renderer draws nothing any more: ' +
              'build a new one on the same canvas with `createRenderer`, in a listener of `onContextRestored`, or have `keepRenderer` do both.',
          );
      },
    );
    /*
     * What the part says it is. Read here because this is the first moment the context
     * exists and the last moment before anything is sized against it.
     *
     * The game used to read this itself with its own `canvas.getContext('webgl2')`, which
     * was a trap as well as a duplicate: a second `getContext` on the same canvas returns
     * the *existing* context and silently ignores the attributes, so whoever called it
     * first decided `alpha`, `antialias` and `powerPreference` for everybody.
     */
    this.rendererName = webgl2RendererName(gl);
    this.spillsShow = spillsShow(this.rendererName);
    this.skinPalette = new SkinPaletteTexture(this.spillsShow);

    /*
     * A known-weak part opens softer than it was asked to.
     *
     * The shape already exists here and `main.ts` already reports it: settings *ask* for a
     * profile, the renderer *resolves* one, and a `TRACE.quality` mark carries both so a
     * bug report shows the difference. This is one more reason they can differ, and
     * `NFD6QQ` is why it needs to exist — an Adreno 619 opened at dpr 2.625 with a
     * full-size reflection because the default quality is a constant for every device.
     *
     * **Only the pixel terms move.** The shadow and water switches are what a preset
     * *means*, and silently drawing a different scene than the settings screen describes
     * is worse than drawing the right one at fewer pixels. Both terms here are also ones
     * the player can already reach themselves, so nothing is happening that the settings
     * screen could not do.
     *
     * It is a floor and not a verdict: `ResolutionGovernor` moves the density afterwards
     * from measurement, in both directions, so a wrong guess costs one soft second rather
     * than a soft session.
     *
     * **`capabilityClamp: false` turns the whole thing off**, and a caller passes it to mean
     * "this person chose these numbers themselves". A player who deliberately asks a weak
     * part for the good profile is entitled to it and to the frame rate that comes with it;
     * a setting that silently does not apply is worse than a slow game.
     */
    const forPart = clampForPart(this.profile, this.rendererName);
    this.clampedForPart = forPart.clamped;
    this.profile = forPart.quality;

    this.maxDpr = this.quality.maxDevicePixelRatio;
    this.maxDrawingBufferPixels = this.quality.maxDrawingBufferPixels;

    /*
     * The texture units the shading pass needs, against the units this device has.
     *
     * **The lit pass binds five and WebGL2 guarantees sixteen.** Three directional maps at
     * 0-2, the point-shadow array at 3, and `SURFACE_TEXTURE_UNIT` at 4. It used to bind all
     * sixteen — the point shadows were twelve separate cubemaps — and the highest index it
     * wrote was a constant that was never once compared against what the driver offers.
     *
     * Every Apple GPU reports exactly 16. So does a great deal of mobile hardware. An
     * engine sitting precisely on a hard limit is fragile whether or not a given driver
     * happens to tolerate it, and the failure it produces is the worst kind: the samplers
     * bind, the program links, the draw is issued, and the *shading* comes out wrong. A
     * scene lit only by point lights renders as its emissive geometry on a black field,
     * which is not recognisable as a resource problem by anybody looking at it.
     *
     * So it is checked, and the thing given up is the one that costs the least: shadows
     * from point lights. **A light that cannot have a shadow is still a light** — it goes
     * on lighting the scene, and the room stays lit. Giving up the light instead, or
     * throwing, would both be worse than a slightly flatter picture.
     *
     * The budget was once allowed to fill the limit **exactly**, and that was not an
     * oversight. `MAX_TEXTURE_IMAGE_UNITS` is a count, so a device reporting 16 has units 0
     * through 15 and a surface at 15 was the last legal one — an exact fit, not an overflow.
     * Keeping a spare unit back instead cost every Apple GPU its point shadows, since 16 is
     * exactly what they all report, and the warning it printed then sent a real investigation
     * chasing a resource limit that was never exceeded. A guard that cries wolf on conformant
     * hardware is worse than no guard: it is a false lead with the engine's own authority
     * behind it. That is why this still compares rather than assumes, even with eleven units
     * spare — the arithmetic below is the thing that has to stay true, not the margin.
     */
    this.textureUnits = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) as number;
    const maxTextureUnits = this.textureUnits;
    this.profile = this.fitUnits(this.profile);

    /*
     * The reflection probe, if one was asked for and there is a unit left to bind it to.
     *
     * The seventeenth unit, and WebGL2 guarantees sixteen — see `ENVIRONMENT_TEXTURE_UNIT`.
     * Where there is no room, the probe is what goes rather than the point shadows: a surface
     * that cannot mirror the room still reflects the approximation it always did, while a scene
     * that lost its shadows to make room for one material's reflection would be a worse picture
     * everywhere. Declined out loud, because a quality option that silently does not apply is
     * the failure `capabilityClamp` exists to avoid.
     *
     * Built before the flat program is compiled, because whether it exists decides whether that
     * program declares the probe array at all.
     */
    /* Both: the size says how good and `environmentReflections` says whether at all, and a
       consumer turning the feature off keeps the sky-and-ground gradient below. */
    const probeWanted = this.quality.environmentReflections && this.quality.reflectionProbeSize > 0;
    if (probeWanted && maxTextureUnits <= ENVIRONMENT_TEXTURE_UNIT) {
      console.warn(
        `Renderer: a reflection probe needs texture unit ${ENVIRONMENT_TEXTURE_UNIT} and this ` +
          `GPU offers ${maxTextureUnits}. Reflective surfaces keep the sky-and-ground ` +
          `approximation; nothing else changes.`,
      );
    }
    this.probeCapture =
      probeWanted && maxTextureUnits > ENVIRONMENT_TEXTURE_UNIT
        ? new ReflectionProbe(gl, this.quality.reflectionProbeSize, this.quality.hdrScene)
        : null;
    this.environmentPrefilter =
      this.probeCapture === null ? null : new EnvironmentPrefilterPass(gl);

    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const maxCubeSize = gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE) as number;
    if (this.quality.directionalShadows && this.quality.directionalShadowMapSize > maxTextureSize) {
      throw new Error(
        `Directional shadow size ${this.quality.directionalShadowMapSize} exceeds GPU limit ${maxTextureSize}`,
      );
    }
    if (this.quality.pointShadows && this.quality.pointShadowFaceSize > maxCubeSize) {
      throw new Error(
        `Point shadow face size ${this.quality.pointShadowFaceSize} exceeds GPU limit ${maxCubeSize}`,
      );
    }

    gl.enable(gl.DEPTH_TEST);

    /*
     * **Reversed depth needs clip z in [0, 1], and OpenGL's is [-1, 1].**
     *
     * `EXT_clip_control` is what moves it, and it is asked for rather than assumed: without it
     * the flip can still be folded into the projection, but the float exponent then lands its
     * resolution in the middle of the range instead of at the near plane, which is most of the
     * point. So a context that does not offer the extension keeps the conventional sense, and
     * says so once — a silent fallback here would be a consumer wondering why their decals still
     * fight on one machine and not another.
     *
     * Measured on an RX 9070 XT through ANGLE/Vulkan: offered. `scripts/depth-survey.mjs` is what
     * asks, and it also reports what WebGPU can do.
     */
    /*
     * Where draws skip a compile, the query that says a program is done without waiting for it;
     * where the context has none, a program is waited for as it always was. See `modelProgram`.
     */
    this.completion = gl.getExtension('KHR_parallel_shader_compile') as {
      readonly COMPLETION_STATUS_KHR: number;
    } | null;
    this.parallelCompile = this.quality.pipelineCompile === 'skip' ? this.completion : null;
    this.leans = new LeanPrograms(
      gl,
      this.completion,
      LEAN_COMPILE_FRAMES,
      (program, label) => this.leanLocations(program, label),
      this.lampsNamed,
      this.lampsMet,
    );
    this.clipControl = gl.getExtension('EXT_clip_control') as ClipControlExtension | null;
    if (REVERSED_DEPTH && this.clipControl !== null) {
      this.clipControl.clipControlEXT(
        this.clipControl.LOWER_LEFT_EXT,
        this.clipControl.ZERO_TO_ONE_EXT,
      );
      this.reversedDepth = true;
    } else if (REVERSED_DEPTH) {
      console.warn(
        '[drift] EXT_clip_control is not available, so depth stays conventional on this context. ' +
          'Decals will need the offsets a hyperbolic depth buffer asks for.',
      );
    }

    /* Before a program is compiled that reads it: see `depthRuns`. */
    depthRuns(gl, this.reversedDepth);
    setDepthCompare(gl, this.reversedDepth ? gl.GEQUAL : gl.LEQUAL);
    gl.clearDepth(this.reversedDepth ? 0 : 1);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    /*
     * Built for the profile this renderer resolved, not for every profile at once — so a
     * world with shadows off compiles none of the shadow path. See `shaders/flat.ts`.
     */
    /* The one switch the profile decides; the rest wait for their content. See `litOn`. */
    this.litOn.CLUSTERED_LIGHTS = this.quality.clusteredLights;
    this.litWanted.CLUSTERED_LIGHTS = this.quality.clusteredLights;
    /*
     * Said beforehand, so the lit programs are compiled with it and not again for it. See `RenderQuality.movingSun`.
     * Whether it fits is asked beside the lights there are without it, as it is when it is first used: planned for with
     * it, a small device would give up lights to have it. So those are counted first. Until 2026-12-20 they were not
     * there yet, and a game that said this beforehand had no WebGL2 at all.
     */
    this.lightBudget = this.planLights(gl).budget;
    this.litWanted.MOVING_SUN =
      this.quality.movingSun && this.quality.directionalShadows && this.switchFits('MOVING_SUN');
    this.litOn.MOVING_SUN = this.litWanted.MOVING_SUN;
    /* What the scene's materials will ask for, said beforehand, each where there is room as at its first use. */
    for (const feature of this.quality.litFeatures) {
      const named = LIT_FEATURE_SWITCH[feature];
      if (!this.switchFits(named)) continue;
      this.litWanted[named] = true;
      this.litOn[named] = true;
    }
    const fitted = this.fitFlatProgram(gl);
    this.flatProgram = fitted.program;
    this.flatFragSource = fitted.source;
    this.lightBudget = fitted.budget;
    this.lights = new LightBlock(gl, this.flatFragSource);
    this.flatUniforms = this.litLocations(this.flatProgram, 'flat');
    this.addLit(this.flatProgram, this.flatUniforms);

    this.lightVolumeProgram = compileProgram(
      gl,
      LIGHT_VOLUME_VERT,
      lightVolumeFrag({ directionalShadows: this.quality.directionalShadows }),
      'lightVolume',
    );
    this.lightVolumeUniforms = uniformLocations(gl, this.lightVolumeProgram, 'lightVolume');

    this.panelProgram = compileProgram(gl, PANEL_VERT, PANEL_FRAG, 'panel');
    this.panelUniforms = uniformLocations(gl, this.panelProgram, 'panel');
    const panelVao = gl.createVertexArray();
    if (panelVao === null) throw new Error('Failed to create panel VAO');
    this.panelVao = panelVao;
    gl.bindVertexArray(panelVao);
    const panelBuffer = gl.createBuffer();
    this.panelBuffer = panelBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, panelBuffer);
    // A unit quad. The rectangle it becomes is a uniform, so this is uploaded once
    // for the life of the renderer however many panels are drawn.
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.filmProgram = compileProgram(gl, FILM_VERT, FILM_FRAG, 'film');
    this.sceneTarget = this.quality.screenEffects
      ? new SceneTarget(
          gl,
          this.quality.sceneSamples,
          this.quality.hdrScene,
          this.quality.discardResolvedAttachments,
          this.overPage,
          this.quality.skinScattering === 'screen-space',
        )
      : null;
    /*
     * The frame's materials' reflections, where the frame can carry them: scene light to swap the
     * probe's share in, and one sample, which the trace's depth copy and both maps are. Said once
     * where it cannot, in the words the other backend uses. See `frameReflections.ts`.
     */
    this.frameReflections = resolveFrameReflections(this.quality.screenSpaceReflections);
    this.refitFrameReflections();
    /* Screen-space skin needs the composite to add into; without one it is pre-integrated, said once. */
    if (this.quality.skinScattering === 'screen-space' && this.sceneTarget === null) {
      console.warn(
        "WebGL2: skinScattering 'screen-space' needs screenEffects to add into; skin is pre-integrated",
      );
    }
    this.skinScatter =
      this.quality.skinScattering === 'screen-space' && this.sceneTarget !== null
        ? new GlSkinScatter(gl)
        : null;
    /*
     * Said once at init, because the number a caller asked for and the number the part gave
     * them are not always the same, and a silently clamped sample count is a quality setting
     * that does not apply — the same failure mode `capabilityClamp` exists to avoid.
     */
    this.canvasSamples = Math.max(1, (gl.getParameter(gl.SAMPLES) as number | null) ?? 1);
    /* Without a scene target the canvas is the frame, multisampled itself where `antialias` was given. */
    const got = this.sceneTarget?.sampleCount ?? this.canvasSamples;
    if (this.quality.sceneSamples > 1 && got < this.quality.sceneSamples) {
      console.warn(
        `Renderer: ${this.quality.sceneSamples}x scene multisampling was requested and this ` +
          `context gives ${got}x.`,
      );
    }
    /*
     * Bloom asked for where it cannot mean what it says, said once at init.
     *
     * Not a clamp and not a refusal: the effect still runs and still spreads whatever passes
     * its threshold. What it cannot do is separate a light from a white wall, because on a
     * target that does not keep the range they arrive as the same colour. That is the class of
     * fault this engine has already shipped twice under other names — a shadow strength of
     * zero behind an enabled shadow pass, an exposure with no curve to be exposed into — where
     * everything is switched on, nothing is wrong, and nothing happens.
     */
    if (this.quality.bloom > 0) {
      const profile = bloomProfileWarning(this.quality);
      if (profile !== null) {
        console.warn(`Renderer: ${profile}`);
      } else if (this.sceneTarget?.keepsRange === false) {
        console.warn(
          'Renderer: hdrScene was asked for and this context has no EXT_color_buffer_float, so ' +
            'the scene target is eight-bit and the bloom threshold means whiteness rather than ' +
            'brightness.',
        );
      }
    }
    this.filmUniforms = uniformLocations(gl, this.filmProgram, 'film');
    /* The variant matching what this context was granted, not what the engine wants. See
       `skyVertFor`: a sky written at the reversed far plane on a conventional context sits in the
       middle of the depth range and paints over everything behind it. */
    this.skyProgram = compileProgram(gl, skyVertFor(this.reversedDepth), SKY_FRAG, 'sky');
    /* The sky is the far end of the haze and is not fogged by it: the atmosphere's names it does not read. */
    this.skyUniforms = uniformLocations(gl, this.skyProgram, 'sky', undefined, ATMOSPHERE_UNIFORMS);
    this.scatterProgram = compileProgram(gl, SCATTER_VERT, SCATTER_FRAG, 'scatter');
    this.scatterUniforms = uniformLocations(gl, this.scatterProgram, 'scatter');
    this.depthProgram = compileProgram(gl, DEPTH_VERT, DEPTH_FRAG, 'depth');
    this.depthUniforms = uniformLocations(gl, this.depthProgram, 'depth');
    this.depthSkinnedProgram = compileProgram(gl, DEPTH_SKINNED_VERT, DEPTH_FRAG, 'depth-skinned');
    /* The third depth program: placement from attributes, so an instanced batch casts one shadow
       per instance rather than one for the batch. See `DEPTH_INSTANCED_VERT`. */
    this.depthInstancedProgram = compileProgram(
      gl,
      DEPTH_INSTANCED_VERT,
      DEPTH_FRAG,
      'depth-instanced',
    );
    this.depthInstancedUniforms = uniformLocations(
      gl,
      this.depthInstancedProgram,
      'depth-instanced',
    );
    this.depthSkinnedUniforms = uniformLocations(gl, this.depthSkinnedProgram, 'depth-skinned');
    /*
     * Compiled unconditionally, alongside every other program, even on a profile with
     * shadows off. An unused shader is a compile error waiting for its first caller —
     * this repo has shipped a black screen that way, because a program nobody compiled
     * typechecks, builds and tests green.
     */
    this.scatterDepthProgram = compileProgram(gl, SCATTER_DEPTH_VERT, DEPTH_FRAG, 'scatterDepth');
    this.scatterDepthUniforms = uniformLocations(gl, this.scatterDepthProgram, 'scatterDepth');
    this.depthCutoutProgram = compileProgram(
      gl,
      DEPTH_CUTOUT_VERT,
      DEPTH_CUTOUT_FRAG,
      'depth-cutout',
    );
    this.depthCutoutUniforms = uniformLocations(gl, this.depthCutoutProgram, 'depth-cutout');
    this.depthInstancedCutoutProgram = compileProgram(
      gl,
      DEPTH_INSTANCED_CUTOUT_VERT,
      DEPTH_CUTOUT_FRAG,
      'depth-instanced-cutout',
    );
    this.depthInstancedCutoutUniforms = uniformLocations(
      gl,
      this.depthInstancedCutoutProgram,
      'depth-instanced-cutout',
    );
    this.depthAnimatedProgram = compileProgram(
      gl,
      DEPTH_INSTANCED_ANIMATED_VERT,
      DEPTH_FRAG,
      'depth-instanced-animated',
    );
    this.depthAnimatedUniforms = uniformLocations(
      gl,
      this.depthAnimatedProgram,
      'depth-instanced-animated',
    );
    this.depthAnimatedCutoutProgram = compileProgram(
      gl,
      DEPTH_INSTANCED_ANIMATED_CUTOUT_VERT,
      DEPTH_CUTOUT_FRAG,
      'depth-instanced-animated-cutout',
    );
    this.depthAnimatedCutoutUniforms = uniformLocations(
      gl,
      this.depthAnimatedCutoutProgram,
      'depth-instanced-animated-cutout',
    );
    /* The cutout map is always read from the surface unit, which the draw borrows and gives back. */
    for (const [program, uniforms] of [
      [this.depthCutoutProgram, this.depthCutoutUniforms],
      [this.depthInstancedCutoutProgram, this.depthInstancedCutoutUniforms],
      [this.depthAnimatedCutoutProgram, this.depthAnimatedCutoutUniforms],
    ] as const) {
      gl.useProgram(program);
      gl.uniform1i(uniforms['uCutoutMap'] ?? null, SURFACE_TEXTURE_UNIT);
    }
    gl.useProgram(null);
    /*
     * The static world, its movers and — where more than one static depth layer is asked for —
     * the peel, as layers of one array. Movers get a layer of their own so a moving and a static
     * caster that overlap keep both distance fades: their transmissions multiply rather than one
     * depth replacing the other. The peel keeps the second static occluder the same way.
     */
    this.sunShadows = this.quality.directionalShadows
      ? new SunShadowArray(
          gl,
          this.quality.directionalShadowMapSize,
          this.quality.directionalShadowDepthLayers > 1,
        )
      : null;
    // Static maps are allocated once the world reports its light count. No
    // cubemap resources exist at all when the quality profile disables them.
    /*
     * A factory rather than a context, because the pool is shared with the other backend and
     * a pool that named a device would be two pools. See `PointShadowSource`.
     */
    this.pointShadows = this.quality.pointShadows
      ? new PointShadowSystem<PointShadowMap>(
          /*
           * `() => this.pointShadowArray` rather than the array itself: the live maps are built
           * inside this constructor, before any world has said how many lights it has, and the
           * array is sized from that count and rebuilt if a later world says more. A map reads
           * it once per resolved face, which is nowhere near a per-fragment path.
           */
          (layer) =>
            new PointShadowMap(
              () => this.pointShadowArray,
              layer,
              this.quality.pointShadowFaceSize,
            ),
          (map) => map.dispose(gl),
        )
      : null;
    /*
     * A rectangle's layers, above the pool in the same array — so this is null exactly when the
     * pool is. Same factory, because an area light's map *is* a point light's map on another
     * layer; see `AreaShadowMap` for why neither backend needs a second class.
     */
    this.areaShadows = this.quality.pointShadows
      ? new AreaShadowSet<PointShadowMap>(
          (layer) =>
            new PointShadowMap(
              () => this.pointShadowArray,
              layer,
              this.quality.pointShadowFaceSize,
            ),
          (map) => map.dispose(gl),
        )
      : null;
    /* Water's own reflection, or a surface that asked for one without being water. See
       `RenderQuality.planarReflections`. */
    this.planarReflection =
      (this.quality.water && this.quality.waterReflections) || this.quality.planarReflections
        ? new PlanarReflection(
            gl,
            this.quality.waterReflectionScale,
            maxTextureSize,
            this.quality.discardResolvedAttachments,
          )
        : null;

    const skyVao = gl.createVertexArray();
    if (skyVao === null) throw new Error('createVertexArray failed');
    this.skyVao = skyVao;
  }

  // --- Resource factories --------------------------------------------------

  /**
   * Release the drawing context and everything this renderer created on it.
   *
   * Needed by any consumer whose renderer does not live as long as its page. A game that
   * *is* the page builds its renderer once and never tears it down, and for a long time
   * nothing here noticed the other shape existed: a game embedded in a website is mounted
   * when the player enters it and unmounted when they leave.
   *
   * Without this, each mount leaks a WebGL context. Browsers cap how many a process may
   * hold — Chrome at around sixteen — and past the cap `getContext` starts returning
   * null, so the failure is not a slow leak but a game that abruptly refuses to start
   * with "WebGL2 is not available" on a machine that plainly has it. Entering and
   * leaving a level a dozen times is enough.
   *
   * **The context is not dropped by default, and that is the hard-won part.** The obvious
   * implementation ends with `WEBGL_lose_context.loseContext()`, since the context is the
   * capped resource and deleting objects does not hand it back. But the context belongs
   * to the *canvas*, and the canvas belongs to the consumer — and a canvas whose context
   * has been lost this way is dead until something calls `restoreContext` on it.
   *
   * A React consumer keeps the same `<canvas>` element across an effect re-run, so a
   * default `loseContext` poisons the element the next renderer is about to be built on:
   * it reports success, then every call fails with "object does not belong to this
   * context" and the screen is black. Measured exactly that way while porting an
   * embedded scene, where a hot reload made it look like the renderer had broken itself.
   *
   * So the default frees what this class allocated and leaves the canvas usable. A
   * consumer that is *discarding* the canvas — the normal unmount — can pass
   * `releaseContext` to hand the context back immediately rather than waiting for the
   * element to be collected, which is worth doing because browsers cap contexts per
   * process (Chrome at about sixteen) and past the cap `getContext` returns null.
   *
   * Idempotent, because a teardown path that can run twice — a React effect cleanup
   * racing an unmount — must not throw on the second call.
   */
  /**
   * Resolve once every pipeline this renderer holds is ready to draw with.
   *
   * **Immediate on this backend, and that is the point of it being here.** WebGL2 links a
   * program synchronously inside `compileProgram`, so nothing is ever outstanding by the time
   * a caller holds a renderer. WebGPU is the opposite: `createRenderPipeline` returns before
   * the driver has compiled anything and leaves the shader to the first draw that needs it,
   * which puts the cost inside a frame with the queue stalled behind it. A consumer awaiting
   * this before its first frame gets the right behaviour on both without asking which backend
   * it has, which is the contract `RendererApi` exists to keep.
   */
  /**
   * Resolve once every program a draw has started compiling has finished, adopting each: what a
   * loading screen awaits after drawing what its scene will use, where draws skip a compile. See
   * `RenderQuality.pipelineCompile`; nothing is started anywhere else here, so otherwise it is now.
   *
   * **It waits without holding the thread**, as the other backend's does: it asks the driver
   * whether each is done, which does not wait, and yields between asks. A driver that never says
   * done is asked the way that waits after `READY_MAX_POLLS`, so this cannot hang a loading screen.
   *
   * **With `leanShaders`, what was drawn so far has its lean programs as well**: see the other backend's.
   */
  async ready({
    leanShaders = false,
    lamps = [],
    everyMs = 0,
    onProgress,
    signal,
  }: ReadyOptions = {}): Promise<void> {
    this.releaseRun();
    for (const kind of lamps) this.lampsNamed.add(kind);
    const leans = this.quality.leanShaders ? leanShaders : false;
    let passes: PassesReady | null = null;
    const onLanded = countsReady(
      () =>
        this.modelPending.size +
        (leans === false ? 0 : this.leans.left(leans)) +
        (passes?.left() ?? 0),
      onProgress,
    );
    passes = passesReady(this.passes.definitions, onLanded);
    onLanded();
    await this.modelsAdopted(() => signal?.aborted !== true, onLanded);
    if (!this.contextLost) await passes.settled;
    if (leans !== false && !this.contextLost)
      await this.leans.make(leans, onLanded, signal, everyMs);
    this.compiled.begin();
  }

  compiledSinceReady(): readonly CompiledShader[] {
    return this.compiled.list();
  }

  /** Adopt every model's program that is still compiling and wanted, as the driver says it is done, and resolve once there is none. */
  private async modelsAdopted(
    isWanted: (key: string) => boolean,
    onLanded: () => void = () => {},
  ): Promise<void> {
    for (let polls = 0; !this.contextLost; polls++) {
      let [isLeft, isAdopted] = [false, false];
      for (const [key, started] of this.modelPending) {
        if (!isWanted(key)) continue;
        const done =
          polls >= READY_MAX_POLLS ||
          this.parallelCompile === null ||
          this.gl.getProgramParameter(
            started.program,
            this.parallelCompile.COMPLETION_STATUS_KHR,
          ) === true;
        if (!done) {
          isLeft = true;
          continue;
        }
        this.modelPending.delete(key);
        this.adoptModel(key, finishProgram(this.gl, started), started.label);
        isAdopted = true;
        onLanded();
      }
      if (isAdopted) this.useFlatProgram();
      if (!isLeft) return;
      // platform: browser default — a yield between two asks of the driver, in a browser module
      await new Promise<void>((resolve) => setTimeout(resolve, READY_POLL_MS));
    }
  }

  dispose(options: { releaseContext?: boolean } = {}): void {
    this.releaseRun();
    if (this.disposed) return;
    this.disposed = true;

    const { gl } = this;
    if (!this.contextLost) this.skinScatter?.dispose();
    if (!this.contextLost) this.motionPass.dispose(gl);
    this.detachContextLoss();
    if (!this.contextLost) this.pictures.dispose();
    this.contextLostListeners.length = 0;
    this.contextRestoredListeners.length = 0;

    /*
     * Registered passes let go of what they built, before this renderer lets go of its own.
     *
     * **Nothing released them until now.** `unregisterPass` always has, and nothing called it on
     * teardown, so a consumer that creates and destroys renderers — a page switching worlds, an
     * editor reopening a viewport, a test suite — kept a program and its buffers per registration
     * per renderer for as long as the process lived.
     *
     * **Told only while there is a context**, for the reason the block below is gated the same
     * way: a lost context already took every object a definition built, and asking the
     * replacement to delete the dead one's is the INVALID_OPERATION that block counts. The
     * registry is emptied either way, because that part is bookkeeping and costs nothing — and a
     * handle kept past teardown then draws nothing rather than answering to a released slot.
     *
     * What it costs: a contributor holding something that is *not* a GL object is not told on the
     * lost-context path. What would make it wrong: `PassDefinition.dispose` coming to mean more
     * than releasing what `init` built, which is what its own comment says it means.
     */
    const passDevice = this.contextLost ? null : this.passDevice;
    drainRegistry(this.passes, (definition) => {
      if (passDevice !== null) definition.dispose?.(passDevice);
    });
    /* The drain releases every slot without going through `unregisterPass`, so the counter it
       keeps has to be cleared here rather than decremented there. */
    this.preparingPasses = 0;

    /*
     * Only if there is still a context to delete them from. A lost context already took
     * every program with it, and asking the replacement to delete the dead one's objects
     * is an INVALID_OPERATION each — one measured teardown logged 48 of them.
     */
    if (!this.contextLost) {
      for (const extra of [
        this.flatSkinnedProgram,
        this.flatMorphedProgram,
        this.flatBothProgram,
        this.flatSkinned8Program,
        this.flatBoth8Program,
        this.depthSkinned8Program,
        this.flatInstancedProgram,
      ]) {
        if (extra !== null) gl.deleteProgram(extra);
      }
      for (const entry of [...this.clothFlat.values(), ...this.clothDepth.values()]) {
        gl.deleteProgram(entry.program);
      }
      for (const program of [
        this.flatProgram,
        this.panelProgram,
        this.filmProgram,
        this.skyProgram,
        this.scatterProgram,
        this.depthProgram,
        this.depthSkinnedProgram,
        this.depthInstancedProgram,
        this.scatterDepthProgram,
        this.lightVolumeProgram,
        this.depthCutoutProgram,
        this.depthInstancedCutoutProgram,
        this.depthAnimatedProgram,
        this.depthAnimatedCutoutProgram,
      ]) {
        gl.deleteProgram(program);
      }
      this.skinPalette.dispose(gl);
      gl.deleteTexture(this.emptyTexture2D);
      gl.deleteTexture(this.emptyDriftIndex);
      gl.deleteTexture(this.emptyDriftAtlas);
      this.forgetLightFieldVolumes();
      gl.deleteTexture(this.emptyTexture2DArray);
      this.lights.dispose();
      gl.deleteTexture(this.emptyTextureCube);
      /* A cubemap and its whole mip chain, which is the largest single thing this
         renderer allocates outside the shadow maps. */
      this.probeCapture?.dispose(gl);
      this.probeArray?.dispose(gl);
      this.environmentPrefilter?.dispose(gl);
      /*
       * **Everything else the constructor made, which this method never released.** The screen
       * chain and its bloom and occlusion, three sun maps, the mirror, the point-shadow array, two
       * vertex arrays, a quad and three textures made on first use. A page swapping renderers kept
       * every one of them, per renderer, for as long as it lived; `renderer.test.ts` counts them.
       */
      this.sceneTarget?.dispose();
      this.sunShadows?.dispose(gl);
      this.sunGlassTint?.dispose(gl);
      this.halfVolumes?.dispose();
      this.halfVolumes = null;
      this.glassTintPrograms?.dispose(gl);
      this.planarReflection?.dispose(gl);
      for (const mirror of this.mirrors) mirror.dispose(gl);
      this.mirrors.clear();
      this.pointShadows?.dispose();
      gl.deleteVertexArray(this.panelVao);
      gl.deleteVertexArray(this.skyVao);
      this.airSky?.dispose();
      if (this.panelBuffer !== null) gl.deleteBuffer(this.panelBuffer);
      if (this.fixtureTexture !== null) gl.deleteTexture(this.fixtureTexture);
      if (this.clusterTexture !== null) gl.deleteTexture(this.clusterTexture);
    }

    if (options.releaseContext === true) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }

  createMesh(data: MeshData, options: MeshOptions = {}): Mesh {
    this.releaseRun();
    /*
     * **Every variant this mesh can be drawn with, not only the widest one.** A mesh with a rig
     * *and* targets can be drawn four ways, because the caller decides per draw whether to set a
     * palette, weights, both or neither — so compiling only the both-variant leaves a
     * palette-without-weights draw finding no program and falling all the way back to the plain
     * one. Measured on hardware: WebGL2 drew neither the bend nor the bulge while WebGPU drew
     * both, which is the two-backend comparison doing exactly what it is for.
     */
    const drawn = withLightmapUvs(data);
    this.warmVariants(drawn);
    const mesh = new Mesh(
      this.gl,
      drawn,
      options.dynamic === true,
      false,
      options.dynamicColors === true,
    );
    this.skipped.made(mesh, options.label);
    return mesh;
  }

  /** Meshes already on the device as one, copied there. See `RendererApi.joinMeshes`. */
  joinMeshes(members: readonly Mesh[], data: readonly MeshData[]): Mesh | null {
    this.releaseRun();
    if (!Mesh.joinable(members)) return null;
    const joined = new Mesh(this.gl, { members, data });
    this.skipped.madeOf(joined, members[0]);
    return joined;
  }

  /**
   * Geometry in, handle out — but the geometry lands over as many frames as the caller gives it.
   *
   * See `RendererApi.createMeshIncremental` for what this is for and what a caller may do with a
   * mesh that has not finished arriving. The iterator here adds the one thing `mesh.ts` cannot
   * know about: **a lost context ends the upload**, because an upload that spans frames can
   * straddle one and every buffer it was filling is gone. Done with `complete` still false is
   * the signal that it was abandoned.
   */
  createMeshIncremental(data: MeshData, options: MeshOptions = {}): IncrementalMesh {
    this.releaseRun();
    const drawn = withLightmapUvs(data);
    this.warmVariants(drawn);
    const { mesh, upload } = createMeshIncremental(
      this.gl,
      drawn,
      options.dynamic === true,
      options.dynamicColors === true,
    );
    this.skipped.made(mesh, options.label);
    return {
      mesh,
      upload: {
        next: (): IteratorResult<void, void> => {
          if (this.contextLost) return { done: true, value: undefined };
          return upload.next();
        },
      },
    };
  }

  /**
   * Compile every flat variant this mesh can be drawn with.
   *
   * Shared by the two `createMesh` entry points: which variants a mesh needs is decided by the
   * data, not by whether the geometry lands in one call or over six frames.
   */
  private warmVariants(data: MeshData): void {
    const skinnable = data.joints !== undefined;
    /* A rig of eight takes the variants built with SKIN_EIGHT on, and a caster of its own. */
    const eight = skinnable && data.joints2 !== undefined;
    const morphable = data.morphTargets !== undefined;
    for (const skinned of skinnable ? [false, true] : [false]) {
      for (const morphed of morphable ? [false, true] : [false]) {
        if (skinned || morphed) this.ensureVariant(skinned, morphed, skinned && eight);
      }
    }
    if (eight && this.depthSkinned8Program === null && !this.contextLost) {
      this.depthSkinned8Program = compileProgram(
        this.gl,
        skinEight(DEPTH_SKINNED_VERT),
        DEPTH_FRAG,
        'depth-skinned8',
      );
      this.depthSkinned8Uniforms = uniformLocations(
        this.gl,
        this.depthSkinned8Program,
        'depth-skinned8',
      );
    }
  }

  /**
   * Rewrite a mesh's positions, and its normals where the caller has them.
   *
   * The VAO is left alone: an attribute pointer describes where a buffer's data *is*, and the
   * buffer is the same buffer. Rebinding here would cost a state change for nothing.
   */
  updateMesh(mesh: Mesh, positions: Float32Array, normals?: Float32Array, bounds?: Bounds): void {
    this.releaseRun();
    if (!this.contextLost) this.keepPositionsBefore(mesh);
    mesh.update(this.gl, positions, normals, bounds);
  }

  /** The program and feedback object every point skin poses with, made at the first one. */
  private pointSkinPose: PointSkinPose | null = null;

  /**
   * A dynamic mesh posed on the device from weighted points in its joints' spaces, by transform
   * feedback. Refused in words on a mesh that is not dynamic, whose buffers are not hinted for a
   * rewrite every frame.
   */
  createPointSkin(mesh: Mesh, data: PointSkinData): GlPointSkin {
    this.releaseRun();
    if (mesh.streams === null) {
      throw new Error(
        'a point skin poses a mesh created with { dynamic: true }, whose positions and normals ' +
          'are rewritten every frame. Say so at `createMesh`.',
      );
    }
    validatePointSkin(data, mesh.vertexCount);
    this.pointSkinPose ??= createPointSkinPose(this.gl);
    return new GlPointSkin(this.gl, mesh, data);
  }

  /**
   * Pose a skin now: `matrices` holds each joint's transform into the mesh's model space, sixteen
   * floats, column-major. A command in the stream, so the draws after it read this pose.
   */
  posePointSkin(skin: GlPointSkin, matrices: Float32Array): void {
    this.releaseRun();
    validatePose(matrices, skin.reach);
    if (this.contextLost || this.pointSkinPose === null) return;
    poseBounds(matrices, skin.reach, skin.mesh.bounds);
    this.keepPositionsBefore(skin.mesh);
    skin.pose(this.gl, this.pointSkinPose, matrices);
  }

  /**
   * Rewrite part of a skin in place. A command in the stream like a pose, so the pose after it reads
   * the rewrite. See `GlPointSkin.rewrite`.
   */
  updatePointSkin(skin: GlPointSkin, first: number, data: PointSkinData): void {
    this.releaseRun();
    validatePointSkinRange(data, first, skin.mesh.vertexCount);
    if (this.contextLost) return;
    skin.rewrite(this.gl, first, data);
  }

  disposePointSkin(skin: GlPointSkin): void {
    this.releaseRun();
    skin.dispose(this.gl);
  }

  /**
   * Rewrite a mesh's colours, on a mesh made `dynamicColors`. The VAO is left alone for the reason
   * `updateMesh` gives: the buffer is the same buffer.
   */
  updateMeshColors(mesh: Mesh, colors: Float32Array): void {
    this.releaseRun();
    mesh.updateColors(this.gl, colors);
  }

  /**
   * Compile the skinned flat program, once, on the first rigged mesh.
   *
   * The four quality flags are construction-time and give this renderer one flat program.
   * Skinning is not: one scene holds rigged characters and static walls, and both draw through
   * the lit pass — so it is a second program rather than a fifth flag, selected per draw.
   *
   * **It is fed immediately if a pass is already bound.** A program compiled after this frame's
   * `bindMeshPass` would otherwise carry every uniform at zero, and zero is a real value for most
   * of them — the failure this file records for `uGrain` and `uAmbientGround`. `createMesh` is
   * construction rather than a frame path, so the extra write costs nothing anyone measures.
   *
   * What it costs is a second compile and a program switch between skinned and unskinned batches,
   * which a caller controls by drawing its characters together. What would make it wrong is a
   * fifth quality flag arriving that skinning should have been: it should not, because a quality
   * flag is chosen once for a renderer and this is chosen per mesh.
   */
  private ensureSkinnedProgram(): void {
    this.ensureVariant(true, false);
  }

  /**
   * Compile one flat variant, once, and feed it this frame's state.
   *
   * Lazy and at `createMesh` for the reason the skinned one was: at construction it costs every
   * game a compile for a feature most never use, and in the frame loop it could throw where the
   * rule is that initialisation fails loudly so a running frame never has to.
   *
   * **Fed immediately if a pass is already bound.** A program compiled after this frame's
   * `bindMeshPass` would otherwise carry every uniform at zero, and zero is a real value for most
   * of them — the failure this file records for `uGrain` and `uAmbientGround`.
   */
  private ensureVariant(skinned: boolean, morphed: boolean, eight = false): void {
    if (this.contextLost) return;
    if (skinned && eight) {
      if (morphed ? this.flatBoth8Program !== null : this.flatSkinned8Program !== null) return;
    } else {
      if (skinned && morphed && this.flatBothProgram !== null) return;
      if (skinned && !morphed && this.flatSkinnedProgram !== null) return;
      if (!skinned && morphed && this.flatMorphedProgram !== null) return;
      if (!skinned && !morphed) return;
    }

    const { gl } = this;
    const label = `flat.${morphed ? 'morphed' : ''}${skinned ? (eight ? 'skinned8' : 'skinned') : ''}`;
    /* `flatFragSource`, not a fresh `flatFrag`: every variant shades through one fragment stage
       at one light budget, and the uploads are written for that budget. */
    const vertex = flatVert({ skinned, morphed, instanced: false });
    const program = compileProgram(
      gl,
      skinned && eight ? skinEight(vertex) : vertex,
      this.flatFragSource,
      label,
    );
    const uniforms = this.litLocations(program, label);
    if (skinned && eight && morphed) {
      this.flatBoth8Program = program;
      this.flatBoth8Uniforms = uniforms;
    } else if (skinned && eight) {
      this.flatSkinned8Program = program;
      this.flatSkinned8Uniforms = uniforms;
    } else if (skinned && morphed) {
      this.flatBothProgram = program;
      this.flatBothUniforms = uniforms;
    } else if (skinned) {
      this.flatSkinnedProgram = program;
      this.flatSkinnedUniforms = uniforms;
    } else {
      this.flatMorphedProgram = program;
      this.flatMorphedUniforms = uniforms;
    }
    this.addLit(program, uniforms);
  }

  /**
   * Upload an image the caller already has, for use as surface colour.
   *
   * Takes a `TexImageSource` rather than a URL, and that is the whole boundary: the
   * engine ships no image assets and fetches nothing, so where the pixels came from —
   * a canvas drawn procedurally at runtime, a decoded bitmap, a video frame — stays
   * the consumer's decision. What it gains is a GPU object with sane sampler state.
   */
  createSurfaceTexture(source: SurfaceSource, options: SurfaceTextureOptions = {}): SurfaceTexture {
    this.releaseRun();
    return this.watched(new SurfaceTexture(this.gl, source, options, this.compressedFormats));
  }

  /** Whether what was put on the card stays what it was. See `pictureCheck.ts`. */
  private readonly pictures: PictureCheck;
  private watched(texture: SurfaceTexture): SurfaceTexture {
    this.pictures.watch(texture);
    return texture;
  }

  /**
   * Ask the card whether every picture and every page of light on it is still what was put there, and get those that are not. **It goes on by itself as well**, one picture every half a
   * second and all of them when the page was away or one was lost: this is for a game that wants to know now, and for a report. `first` are asked before the rest: what it is about to draw. A picture is drawn meanwhile, or no answer comes.
   *
   * WebGL2's alone, where a phone was seen to lose single stones of a floor. On WebGPU nothing is asked and the answer is none.
   */
  checkPictures(first: readonly object[] = []): Promise<readonly LostPicture[]> {
    return this.contextLost ? Promise.resolve([]) : this.pictures.all(first);
  }

  /**
   * Have the card hold nothing in a picture or a page of light, as a phone's does that took it back, and say nothing of it: for a test of what your game does then. Look at it, call
   * `checkPictures`, and look again. **Let the garbage collector run in between** (`--expose-gc`, or a heap snapshot), or what it was made of is still in memory and it is put back from
   * there, which on a phone it is not. Answers whether there is anything to lose: never on WebGPU.
   */
  losePicture(texture: object): boolean {
    this.releaseRun();
    if (this.contextLost || !(texture instanceof SurfaceTexture)) return false;
    texture.lose(this.gl);
    return true;
  }

  /**
   * Told of each picture that was not what it had been. Where `isPutBack` it is right again, from what it was made of or from what `again` brought; where not, that is gone, and whoever made it makes it anew:
   * `updateSurfaceTexture`, or another in its place.
   */
  onPictureLost(listener: (lost: LostPicture) => void): void {
    this.pictures.onLost(listener);
  }

  private compressedCache: readonly CompressedTextureFormat[] | null = null;

  /**
   * The BC formats this device takes as blocks, each named with its colour space (`'bc7-srgb'`).
   *
   * **Ask before choosing**, because a phone usually answers none: a BC texture handed to
   * `createSurfaceTexture` where its format is not here is refused by name rather than decoded,
   * since core ships no decoder. `@driftengine/assets`' loader asks this for every BC texture in a
   * container and decodes at load where the answer is no. Read from the four extensions WebGL2
   * spreads BC across; see `glCompressed.ts`.
   */
  get compressedFormats(): readonly CompressedTextureFormat[] {
    this.compressedCache ??= glCompressedFormats(this.gl);
    return this.compressedCache;
  }

  /**
   * Upload several images of one size as the layers of one array, for a merged mesh that names a
   * layer per vertex (`MeshData.layers`). One material binding then covers every image, which is
   * what makes a block wearing forty facades one draw. Every layer must be the same size, and the
   * refusal names the first that is not.
   */
  createSurfaceTextureArray(
    sources: readonly SurfaceSource[],
    options: SurfaceTextureOptions = {},
  ): SurfaceTexture {
    this.releaseRun();
    return this.watched(new SurfaceTexture(this.gl, sources, options, this.compressedFormats));
  }

  /** A baked lightmap page, as a `lightmapModel` material's `modelMap`. See `RendererApi`. */
  createLightmap(page: LightmapPage, { again }: LightmapOptions = {}): SurfaceTexture {
    this.releaseRun();
    return this.watched(
      new SurfaceTexture(
        this.gl,
        lightmapTexels(page),
        { wrap: 'clamp', mipmap: false },
        [],
        again === undefined ? null : async () => lightmapTexels(await again()),
      ),
    );
  }

  /**
   * A texture the scene can be drawn into, for a material to show. See `RendererApi` and
   * `sceneCapture.ts`. Half floats where the frame keeps range, as a probe does.
   */
  createSceneCapture(width: number, height: number): SurfaceTexture {
    this.releaseRun();
    const float = this.quality.hdrScene && this.gl.getExtension('EXT_color_buffer_float') !== null;
    const texture = new SurfaceTexture(this.gl, sceneCaptureTexels(width, height, float), {
      wrap: 'clamp',
      mipmap: false,
    });
    this.captureTargets.set(
      texture,
      new GlSceneCaptureTarget(
        this.gl,
        () => texture.attachColor(this.gl),
        width,
        height,
        this.sceneTarget?.sampleCount ?? 1,
        float ? this.gl.RGBA16F : this.gl.RGBA8,
      ),
    );
    return texture;
  }

  /**
   * Draw the scene into a capture from `camera`: `draw` is handed the camera, its matrices updated
   * for the capture's shape, and submits the scene as it would to the screen. See `RendererApi`.
   *
   * **Radiance, as a probe bake stores it**: the output transform and exposure are held off for the
   * pass, so the frame grades a screen showing it once. No temporal jitter, which a capture has no
   * resolve to undo. Returns whether it drew: false for a texture that is not a capture, or one the
   * driver will not draw into.
   */
  captureScene(
    capture: SurfaceTexture,
    camera: Camera,
    clearColor: Vec3,
    draw: (camera: Camera) => void,
  ): boolean {
    this.releaseRun();
    if (this.contextLost) return false;
    let target = this.captureTargets.get(capture);
    if (target === undefined) return false;
    /* Made before the frame's range or samples changed: made again at what the frame keeps now. */
    const { gl } = this;
    const float = this.quality.hdrScene && gl.getExtension('EXT_color_buffer_float') !== null;
    const samples = this.sceneTarget?.sampleCount ?? 1;
    const format = float ? gl.RGBA16F : gl.RGBA8;
    if (capture.refitCapture(gl, float) || target.samples !== samples || target.format !== format) {
      target.dispose(gl);
      target = new GlSceneCaptureTarget(
        gl,
        () => capture.attachColor(gl),
        target.width,
        target.height,
        samples,
        format,
      );
      this.captureTargets.set(capture, target);
    }
    if (!this.capturable(target)) return false;
    camera.updateMatrices(target.width / target.height);
    this.drawInto(target, camera, clearColor, draw);
    return true;
  }

  /** Whether the driver draws into this target, said once where it will not. */
  private capturable(target: GlSceneCaptureTarget): boolean {
    if (!target.usable && !this.warnedCapture) {
      this.warnedCapture = true;
      console.warn(
        'Renderer: this driver will not draw into a scene capture, so it keeps its clear. ' +
          'Nothing else is affected.',
      );
    }
    return target.usable;
  }

  /** A mirror materials can show. See `RendererApi.createMirror` and `surfaceMirror.ts`. */
  createMirror(options: MirrorOptions = {}): GlMirror {
    this.releaseRun();
    const { gl } = this;
    const float = this.quality.hdrScene && gl.getExtension('EXT_color_buffer_float') !== null;
    const asked = mirrorResolution(options.resolution);
    const mirror = new GlMirror(
      /* A weak part has half of one at most, as it has of the water's. */
      this.capabilityClamped ? Math.min(asked, 0.5) : asked,
      float,
      this.sceneTarget?.sampleCount ?? 1,
      gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    );
    this.mirrors.add(mirror);
    return mirror;
  }

  /**
   * Draw a mirror at another share of the frame from its next draw, as `createMirror`'s `resolution` says, or at 0 not at
   * all: it draws no world and shows no picture, and what shows it shows its environment's reflection meanwhile. A level
   * of detail can so drop a mirror, or make it coarser, while the game runs and keep its handle.
   */
  setMirrorResolution(handle: MirrorHandle, resolution: number): void {
    this.releaseRun();
    const mirror = handle as GlMirror;
    if (mirror.disposed) return;
    mirror.skipped = resolution === 0;
    if (mirror.skipped) {
      mirror.drawn = false;
      return;
    }
    const asked = mirrorResolution(resolution);
    mirror.resolution = this.capabilityClamped ? Math.min(asked, 0.5) : asked;
  }

  /**
   * Draw how many lamps light each pixel in place of the picture, from the next frame, or the picture again: none dark,
   * one blue, through green, to sixteen and more red. A view for whoever makes a game faster, of what the lamp loop does
   * where: each lamp counted is a turn of it for that pixel, which on a phone's GPU is the dearest thing in a lamp-lit
   * scene. What `lampLimit`, `lightChannels` and clustering leave out is not counted.
   */
  showLampCounts(on: boolean): void {
    this.releaseRun();
    this.lampCounts = on;
  }

  /** Draw what a mirror shows. See `RendererApi.drawMirror`. */
  drawMirror(
    handle: MirrorHandle,
    camera: Camera,
    plane: MirrorPlane,
    clearColor: Vec3,
    draw: (camera: Camera) => void,
  ): boolean {
    this.releaseRun();
    const mirror = handle as GlMirror;
    if (this.contextLost || mirror.disposed || mirror.skipped || !this.quality.surfaceMirrors)
      return false;
    if (this.capturePassActive || this.probePassActive || this.reflectionPassActive) return false;
    if (!orientMirror(plane, camera.position, mirror.plane)) return false;
    const target = mirror.fit(this.gl, this.sceneWidth, this.sceneHeight);
    if (!this.capturable(target)) return false;
    mirrorAcross(camera, mirror.plane, mirror.camera);
    mirrorClip(mirror.plane, mirror.clip);
    this.mirrorDrawn = mirror;
    this.reflectionAtmosphereY = camera.position[1] ?? 0;
    this.gpuTimer.begin('reflection');
    try {
      this.drawInto(target, mirror.camera, clearColor, draw);
    } finally {
      this.mirrorDrawn = null;
      mirror.finish(this.gl);
      this.gpuTimer.end();
    }
    return true;
  }

  disposeMirror(handle: MirrorHandle): void {
    this.releaseRun();
    const mirror = handle as GlMirror;
    this.mirrors.delete(mirror);
    if (this.contextLost) return;
    if (this.mirrorTexture !== null && this.mirrorTexture === mirror.texture) {
      this.mirrorTexture = null;
      this.mirrorFloats.fill(0);
      this.writeOverMaterial('uMirror', this.mirrorFloats);
      this.bindRefractSlot();
    }
    mirror.dispose(this.gl);
  }

  /** The half of the world a mirror's pass may draw, water's or a material's, or null in every other. */
  private passClip(): Float32Array | null {
    if (this.reflectionPassActive) return this.planarReflection?.clipPlane ?? null;
    return this.mirrorDrawn?.clip ?? null;
  }

  /** The waves over the eye, which decide whether it is under water: see `waveOverEye.ts`. */
  private readonly waveOver = new WaveOverEye();
  /** What every pass is told of the water the eye may be in: how much higher than said it stands, or that the profile has none. */
  private get waterHere(): OverEye | false {
    return this.quality.underwaterAtmosphere && this.waveOver;
  }

  /** The height the medium is resolved at: the viewer's, whom a mirror's camera stands across from. */
  private mediumHeight(camera: { readonly position: ArrayLike<number> }): number {
    return this.reflectionPassActive || this.mirrorDrawn !== null
      ? this.reflectionAtmosphereY
      : (camera.position[1] ?? 0);
  }

  /** The pass a capture and a mirror share: `draw` into `target`, as light, and everything put back. */
  private drawInto(
    target: GlSceneCaptureTarget,
    camera: Camera,
    clearColor: Vec3,
    draw: (camera: Camera) => void,
  ): void {
    const { gl } = this;
    const jittering = this.temporalJittering;
    this.temporalJittering = false;
    this.capturePassActive = true;
    this.useFlatProgram();
    gl.uniform1i(this.flatUniforms['uOutputTransform'] ?? null, 0);
    gl.uniform1f(this.flatUniforms['uOutputExposure'] ?? null, 1);
    this.materials.dirty();
    target.begin(gl, clearColor, this.depthClear);
    /*
     * **Rows flipped, as a probe face's are.** A GL framebuffer's first row is its bottom and an
     * image's is its top, so a capture drawn upright would be shown upside down by every material
     * reading it as the image it is; `viewProjFor` negates clip y for the pass, and negating one axis
     * reverses every triangle's winding, which the front face follows. WebGPU's rows already run
     * the image's way.
     */
    gl.frontFace(gl.CW);
    try {
      draw(camera);
      this.releaseRun();
      /* All of it is there, whatever the occlusion was to make of it: `wholePass.ts` of the other backend. */
      gl.colorMask(false, false, false, true);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.colorMask(true, true, true, true);
    } finally {
      target.end(gl);
      gl.frontFace(gl.CCW);
      this.capturePassActive = false;
      this.useFlatProgram();
      gl.uniform1i(this.flatUniforms['uOutputTransform'] ?? null, this.passGrade());
      gl.uniform1f(this.flatUniforms['uOutputExposure'] ?? null, this.passGradeExposure());
      this.materials.dirty();
      this.temporalJittering = jittering;
      this.restoreViewport();
    }
  }

  /**
   * Replace a surface texture's pixels, keeping the GPU object and its sampler state.
   *
   * Goes through the renderer because the GL context does not leave this directory, and
   * `SurfaceTexture.update` needs one — without this a consumer could create a texture
   * and dispose it but never change it, which is exactly the case an image that decodes
   * *after* the world is built runs into. Re-uploading beats constructing a second
   * texture: the binding a draw loop already holds stays valid, so the swap is a swap
   * rather than a rebuild.
   *
   * Not a hot path — it re-uploads the whole image and regenerates the mip chain.
   */
  updateSurfaceTexture(
    texture: SurfaceTexture,
    source: TexImageSource | CompressedTextureSource,
  ): void {
    this.releaseRun();
    if (this.contextLost) return;
    texture.update(this.gl, source, this.compressedFormats);
    /* New pixels are a new copy for the overlay's slot: see `SurfaceTexture.flatLayer`. */
    if (texture === this.overlayMaps) this.bindOverlayMaps(texture);
  }

  releaseSurfaceCode(code: SurfaceCode): void {
    this.releaseRun();
    const of = (key: string): boolean => key.split('|')[1] === code.key;
    for (const [key, started] of this.modelPending)
      if (of(key)) {
        if (!this.contextLost) this.gl.deleteProgram(started.program);
        this.modelPending.delete(key);
      }
    for (const [key, made] of this.modelFlat) {
      if (!of(key)) continue;
      if (!this.contextLost) this.gl.deleteProgram(made.program);
      this.modelFlat.delete(key);
      this.litTargets.delete(made.program);
      const at = this.flatTargets.indexOf(made as LitTarget);
      if (at >= 0) this.flatTargets.splice(at, 1);
    }
  }

  disposeSurfaceTexture(texture: SurfaceTexture): void {
    this.releaseRun();
    if (this.contextLost) return;
    if (texture === this.overlayMaps) this.bindOverlayMaps(null);
    texture.dispose(this.gl);
    this.captureTargets.get(texture)?.dispose(this.gl);
    this.captureTargets.delete(texture);
  }

  /**
   * Choose the surface texture the following `drawMesh` calls sample, or `null` for none.
   *
   * State rather than an argument to `drawMesh`, for two reasons. A texture belongs to a
   * *material*, and a material covers many draws — a biome's walls are one image and
   * twenty meshes — so setting it per draw would re-bind the same texture twenty times
   * to say the same thing. And `drawMesh` already carries a model, a layer and a tint;
   * a fifth and sixth positional argument is where a signature stops being readable.
   *
   * `bindMeshPass` resets this to none, so a pass cannot inherit a material from the
   * one before it and every caller starts from the same known state.
   *
   * `uScale`/`vScale` are repeats across the mesh's own UV range: geometry authored in
   * metres is textured at whatever density the material wants without rebuilding it.
   */
  /**
   * Compile, off the frame, every program a draw of `mesh` in `material` takes that making the mesh
   * did not, so the first frame that draws it waits on none: the program of the material's shading
   * model for each vertex variant the mesh can be drawn with (its rig, with a palette; its targets,
   * with weights and without), a skin's halves under the screen-space blur, and the lit switches
   * the material turns on. `ready()` resolves once they have.
   *
   * **For `pipelineCompile: 'skip'` above all**, where a draw whose program is new is left out until
   * it lands: a figure brought on screen whole rather than without its face and hair for the frames
   * those take. Where draws wait, the programs compile here, at the call, rather than in a frame.
   * Two-sided and cut-out surfaces are draw state on this backend and need nothing; on WebGPU they
   * are pipelines of their own, prepared the same way.
   *
   * **Call it between frames**: it sets `material` to read it and leaves no material set after, as
   * `setMaterial(null)` does. `options` is the other backend's; blended draws share a program here.
   */
  prepareMesh(
    mesh: Mesh,
    material: SurfaceMaterial | null,
    options: PrepareOptions = {},
  ): Promise<void> {
    this.releaseRun();
    if (this.contextLost) return Promise.resolve();
    const wanted = new Set<string>();
    this.setMaterial(material);
    const kind = modelKeyOf(material?.model);
    const eight = mesh.isSkinnedEight;
    const plain = mesh.isSkinned ? (eight ? 'skinned8' : 'skinned') : 'plain';
    const morphed = mesh.isSkinned ? (eight ? 'both8' : 'both') : 'morphed';
    const variants = mesh.morph !== null ? [plain, morphed] : [plain];
    /* A skin under the screen-space blur is drawn in halves, which have none. */
    const splits = kind === 'skin' && this.skinScatter !== null && this.sceneTarget !== null;
    const leans = splits ? Promise.resolve() : this.prepareLeans(mesh, variants, false, options);
    if (kind !== null) {
      for (const variant of variants) {
        wanted.add(modelProgramKey(variant, kind));
        this.modelProgram(variant, kind);
        /* A skin under the screen-space blur draws three halves, each a program of its own. */
        if (splits) {
          for (const half of SPLIT_SKIN_HALVES) {
            wanted.add(modelProgramKey(variant, kind, half));
            this.modelProgram(variant, kind, half);
          }
        }
      }
    }
    this.setMaterial(null);
    const models = this.modelsAdopted((key) => wanted.has(key));
    return Promise.all([models, leans]).then(() => undefined);
  }

  /** The lean programs a draw of `mesh` in the open material takes, for `prepareMesh` and `prepareInstanced`. */
  private prepareLeans(
    mesh: Mesh,
    variants: readonly string[],
    tinted: boolean,
    { fades = false }: PrepareOptions,
  ): Promise<void> {
    const keys: string[] = (this.leansPrepared = []);
    try {
      for (const variant of variants) this.leanProgram(variant, mesh, tinted);
      if (fades) {
        this.setDitherFade(0.5);
        for (const variant of variants) this.leanProgram(variant, mesh, tinted);
        this.setDitherFade(0);
      }
    } finally {
      this.leansPrepared = null;
    }
    return this.leans.makePrepared(keys);
  }

  /** `prepareMesh` for an instanced batch: its own programs, and its model's for its variant. */
  prepareInstanced(
    batch: InstancedBatch,
    material: SurfaceMaterial | null,
    options: PrepareOptions = {},
  ): Promise<void> {
    this.releaseRun();
    if (this.contextLost) return Promise.resolve();
    this.setMaterial(material);
    const animated = batch.animation !== null;
    this.ensureInstancedProgram();
    if (animated) this.ensureAnimatedProgram();
    const kind = modelKeyOf(material?.model);
    if (kind !== null) this.modelProgram(animated ? 'animated' : 'instanced', kind);
    const leans = this.prepareLeans(
      batch.mesh,
      [animated ? 'animated' : 'instanced'],
      !batch.untinted,
      options,
    );
    this.setMaterial(null);
    const wanted = kind === null ? '' : modelProgramKey(animated ? 'animated' : 'instanced', kind);
    const models = this.modelsAdopted((key) => key === wanted);
    return Promise.all([models, leans]).then(() => undefined);
  }

  /**
   * Choose the joint palette the following `drawMesh` calls skin by, or null for none.
   *
   * Null is what an unskinned draw needs and is the default, so a game that never animates never
   * allocates a palette texture and never leaves one bound.
   *
   * The palette is sixteen floats a joint, column-major, exactly as `Skeleton.palette` produces —
   * this renderer never learns where it came from, which is the boundary that keeps the animation
   * runtime out of core.
   *
   * `blend` is how the joints are blended into each vertex: linearly, as every engine does by default, or as dual
   * quaternions, which keep a bend's volume and a twist's width. Per draw, so a game can ask it of a boot and not of a
   * cape. See `SkinBlend`.
   */
  setSkinPalette(palette: Float32Array | null, blend: SkinBlend = 'linear'): void {
    this.releaseRun();
    if (this.contextLost) return;
    if (palette === null) {
      this.skinPaletteSet = false;
      return;
    }
    this.skinPalette.update(this.gl, palette, blend === 'dualQuaternion');
    this.skinPaletteSet = true;
    this.paletteData = palette;
  }

  /**
   * The lit program for one vertex variant shading by a model: the standard program's vertex
   * stage, and the fragment stage with the model's switch on (`modelBound`). Compiled the first
   * time a draw asks — a scene that names no model compiles none — and fed the pass and the
   * material at once, as `ensureClothPrograms` feeds its own.
   */
  private modelProgram(
    variant: string,
    kind: ModelKey,
    /** Which half of a skin it draws under the screen-space blur. See `SkinHalf`. */
    half: SkinHalf = 'whole',
  ): { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation> } | null {
    const key = modelProgramKey(variant, kind, half);
    const held = this.modelFlat.get(key);
    if (held !== undefined) return held;
    const { gl } = this;
    const label = `flat.${variant}.${kind}.${half}`;
    const vertex = modelVertexOf(variant, kind);
    const fragment = this.modelFragment(kind, half);
    /*
     * **Where draws skip a compile, none until the driver says asking will not wait**: the program
     * is started at the first draw that wants it and that draw, and every one before it is ready,
     * is left out. See `RenderQuality.pipelineCompile`.
     */
    if (this.parallelCompile !== null) {
      const started = this.modelPending.get(key);
      if (started === undefined) {
        this.modelPending.set(key, startProgram(gl, vertex, fragment, label));
        return null;
      }
      if (
        gl.getProgramParameter(started.program, this.parallelCompile.COMPLETION_STATUS_KHR) !== true
      ) {
        return null;
      }
      this.modelPending.delete(key);
      return this.adoptModel(key, finishProgram(gl, started), label);
    }
    return this.adoptModel(key, compileProgram(gl, vertex, fragment, label), label);
  }

  /** The fragment stage of a model's program: its switch on, and the caller's code in it where it is one of those. */
  private modelFragment(kind: ModelKey, half: SkinHalf): string {
    const bound = modelBound(this.flatFragSource, kind);
    return skinHalfBound(surfaceCodeGlsl(bound, kind), half);
  }

  /** A model program compiled: kept, written to by every material setter, and fed the pass. */
  private adoptModel(
    key: string,
    program: WebGLProgram,
    label: string,
  ): { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation> } {
    const made = this.addLit(program, this.litLocations(program, label));
    this.modelFlat.set(key, made);
    return made;
  }

  /**
   * An eye's axis in the world for this draw, into its program's `uModelParams`: the material's
   * own numbers with the axis turned by the draw's model matrix and the eye's joint. See
   * `eyeAxisInWorld`.
   */
  private writeEyeAxis(u: Record<string, WebGLUniformLocation>, model: ArrayLike<number>): void {
    const eye = this.currentMaterial?.model;
    if (eye?.kind !== 'eye') return;
    /* Into a copy: the material's own are what another program is told, and its axis is nobody's eye. */
    this.eyeParams.set(this.modelParams);
    eyeAxisInWorld(eye, model, this.skinPaletteSet ? this.paletteData : null, this.eyeParams, 4);
    this.gl.uniform4fv(u['uModelParams'] ?? null, this.eyeParams);
  }

  /**
   * A mesh's cloth binding: which simulation triangle each of its vertices follows, where on it,
   * and by how much. See `ClothBindingData`.
   *
   * Refused by name for a mesh with no rig — a binding blends a vertex between its skinning and the
   * cloth — and for one that disagrees with the mesh. Compiles the programs that draw and cast it
   * here, at creation, so no frame ever waits on a compile.
   */
  createClothBinding(mesh: Mesh, data: ClothBindingData): GlClothBinding {
    this.releaseRun();
    const target = mesh;
    if (!target.isSkinned) {
      throw new Error(
        'createClothBinding: this mesh has no rig, and a binding blends each vertex between its ' +
          'skinning and the cloth',
      );
    }
    validateClothBinding(data, target.vertexCount);
    this.ensureClothPrograms(target.isSkinnedEight, target.morph !== null);
    return new GlClothBinding(this.gl, data);
  }

  /** One character's particles, `count` of them, to be updated every frame. */
  createClothParticles(count: number): GlClothParticles {
    this.releaseRun();
    return new GlClothParticles(this.gl, count);
  }

  /**
   * This frame's particles, three floats each, world space; last frame's are kept for motion. A
   * simulation's output, as it is.
   */
  updateClothParticles(
    particles: GlClothParticles,
    positions: Float32Array,
    folds?: Float32Array,
  ): void {
    this.releaseRun();
    if (this.contextLost) return;
    particles.update(this.gl, positions, folds);
  }

  /**
   * Place the following skinned draws by a cloth: `binding` the mesh's, `particles` the
   * character's. Null for none, which is every draw until this is called. Both or neither, and
   * the particles must be as many as the binding names.
   */
  setCloth(binding: GlClothBinding | null, particles: GlClothParticles | null = null): void {
    this.releaseRun();
    if (binding === null || particles === null) {
      this.cloth = null;
      return;
    }
    if (binding.particles !== particles.count) {
      throw new Error(
        `setCloth: the binding names ${binding.particles} particles and these are ${particles.count}`,
      );
    }
    this.cloth = { binding, particles };
  }

  disposeClothBinding(binding: GlClothBinding): void {
    this.releaseRun();
    if (this.contextLost) return;
    binding.dispose(this.gl);
  }

  disposeClothParticles(particles: GlClothParticles): void {
    this.releaseRun();
    if (this.contextLost) return;
    particles.dispose(this.gl);
  }

  /**
   * The cloth-bound lit program and caster for a rig of this kind, once. Fed at once if a pass is
   * bound, for the reason `ensureVariant` gives: a program compiled after `bindMeshPass` would
   * otherwise carry every uniform at zero.
   */
  private ensureClothPrograms(eight: boolean, morphed: boolean): void {
    if (this.contextLost) return;
    const { gl } = this;
    const key = `${eight ? 8 : 4}|${morphed ? 'm' : '-'}`;
    if (!this.clothFlat.has(key)) {
      const label = `flat.cloth${eight ? '8' : ''}${morphed ? '.morphed' : ''}`;
      const vertex = flatVert({ skinned: true, morphed, instanced: false });
      const program = compileProgram(
        gl,
        clothBound(eight ? skinEight(vertex) : vertex),
        this.flatFragSource,
        label,
      );
      const uniforms = this.litLocations(program, label);
      this.clothFlat.set(key, this.addLit(program, uniforms));
    }
    const depthKey = eight ? '8' : '4';
    if (!this.clothDepth.has(depthKey)) {
      const label = `depth-cloth${eight ? '8' : ''}`;
      const program = compileProgram(
        gl,
        clothBound(eight ? skinEight(DEPTH_SKINNED_VERT) : DEPTH_SKINNED_VERT),
        DEPTH_FRAG,
        label,
      );
      this.clothDepth.set(depthKey, { program, uniforms: uniformLocations(gl, program, label) });
    }
  }

  /** Bind the cloth's three textures to their units and name them to `u`. */
  private bindCloth(
    u: Record<string, WebGLUniformLocation | null>,
    cloth: { binding: GlClothBinding; particles: GlClothParticles },
  ): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + CLOTH_BINDING_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, cloth.binding.binding);
    gl.uniform1i(u['uClothBinding'] ?? null, CLOTH_BINDING_TEXTURE_UNIT);
    gl.activeTexture(gl.TEXTURE0 + CLOTH_PARTICLES_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, cloth.particles.current);
    gl.uniform1i(u['uClothParticles'] ?? null, CLOTH_PARTICLES_TEXTURE_UNIT);
    gl.activeTexture(gl.TEXTURE0 + CLOTH_REST_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, cloth.binding.rest);
    gl.uniform1i(u['uClothRest'] ?? null, CLOTH_REST_TEXTURE_UNIT);
  }

  /**
   * Choose the morph weights the following `drawMesh` calls deform by, or null for none.
   *
   * One weight per target the mesh carries. **The weights are per draw and the deltas are per
   * mesh**, which is the split that matters: two characters sharing one head mesh wear different
   * expressions without a second copy of the geometry. Where more than `MAX_ACTIVE_MORPHS` of them
   * lean, the ones leaning furthest are drawn.
   */
  setMorphWeights(weights: Float32Array | null): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.morphWeights = weights;
  }

  setMaterial(material: SurfaceMaterial | null): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.materials.dirty();
    this.currentSurfaceTexture = material?.albedo ?? null;
    this.materialDoubleSided = material?.doubleSided === true;
    this.materialHasMaps = materialHasMaps(material);
    this.currentMaterial = material;
    this.resolveMirror();
    const reflectivity = material?.reflectivity;
    const environmentGain = material?.environmentGain;
    this.materialReflectivity =
      reflectivity === undefined ? null : Math.min(1, Math.max(0, reflectivity));
    this.materialEnvironmentGain =
      environmentGain === undefined ? null : Math.max(0, environmentGain);
    this.materialSpared = 1 - Math.min(1, Math.max(0, material?.weathered ?? 1));
    this.writeEnvironmentDials();
    this.materialEmissiveGain = emissiveGainOf(material);
    this.writeEmission();
    /* What the blur spreads this skin by: the last material to name a profile says. */
    const model = material?.model;
    warnUnpagedLightmap(model, material?.modelMap);
    if (model?.kind === 'skin' && this.skinScatter !== null) {
      this.skinScatter.setProfile(
        model.profile,
        skinProfileDistance(model, 0),
        skinProfileDistance(model, 1),
        skinProfileDistance(model, 2),
      );
    }
    /*
     * Worked out once and its maps bound once, since a unit is the context's and not a program's; written into the plain
     * program now and into any other when something is drawn with it. See `useLit`.
     */
    this.resolveMaterial(material);
    this.tellPlainMaterial();
    this.bindMaterialMaps();
    this.writeMaterialState(this.flatUniforms);
  }

  /**
   * How a material's cutout edge is drawn this frame: the material's mode against what the frame can
   * resolve. A translucent draw tests hard whatever the material says, because a blended draw has
   * nothing to average a pattern with. See `cutoutDither.ts`.
   */
  private cutoutResolveNow(material: SurfaceMaterial | null, translucent: boolean): CutoutResolve {
    if (translucent || material === null) return 'hard';
    return resolveCutout(material.cutoutMode ?? 'hard', this.temporalJittering, this.samplesNow());
  }

  /** How many samples a pixel has where the world is drawn. */
  private samplesNow(): number {
    return this.sceneTarget?.sampleCount ?? this.canvasSamples;
  }

  /** The lit pass's `uCutout` for a material this frame, into scratch. See `uCutout`. */
  private cutoutUniform(material: SurfaceMaterial | null, translucent: boolean): Float32Array {
    const v = this.cutoutVector;
    v[0] = material?.cutout ?? 0;
    v[1] = cutoutCode(this.cutoutResolveNow(material, translucent), this.samplesNow());
    /* How many of the frame's lamps light it, 0 for all of them. See `uCutout`. */
    v[2] = lampLimitOf(material?.lampLimit);
    /* The material's lighting channels, which the lamps' are compared with. See `uCutout`. */
    v[3] = lightChannelsOf(material?.lightChannels);
    return v;
  }

  /**
   * What a material says, worked out once into the fields every lit program is written from, and asked for where the lit
   * stage has to be built with more for it.
   *
   * **A copy and not the object**, which belongs to whoever set it: a loader rewrites one for every part, and a program told
   * at its draw would read what the next part wears.
   */
  private resolveMaterial(material: SurfaceMaterial | null): void {
    this.materialParts = 0;
    const albedo = material?.albedo ?? null;
    /* The maps, or a surface made by code's pictures in their places: surfacePictures.ts. */
    const maps = boundMapsOf(material, this.boundMaps);
    const { materialFlags: flags, materialNumbers: numbers } = this;
    const { normal } = maps;
    numbers.normalStrength =
      normal === null || isPicture(maps, 1) ? 0 : (material?.normalStrength ?? 1);
    /*
     * Component-aligned with the map — r occlusion, g roughness, b metallic — so the order here is not alphabetical and not
     * the field order of `SurfaceMaterial`. It is the channel order, which is the one thing that cannot be got wrong
     * silently.
     */
    numbers.orm[0] = material?.occlusionStrength ?? 1;
    numbers.orm[1] = material?.roughnessScale ?? 1;
    numbers.orm[2] = material?.metallicScale ?? 1;
    for (let c = 0; c < 3; c++) numbers.emissive[c] = material?.emissiveScale?.[c] ?? 1;
    /* And its glow's scroll and mask, where the lit stage has room for them: emissiveFlow.ts. */
    if (packEmissiveFlow(material, this.flowFloats) && this.emissiveFlowFits()) {
      this.askForMaterial('EMISSIVE_FLOW');
    } else {
      this.flowFloats.fill(0, 0, 4);
    }
    /* And its iridescent overlay, where it can be drawn: iridescentOverlay.ts. */
    const iridescent = this.iridescentOf(material);
    packIridescentOverlay(iridescent, material ?? {}, this.iridescentFloats);
    if (iridescent !== null) this.askForMaterial('IRIDESCENT_OVERLAY');
    /* And whether the frame's decals mark it. See `SurfaceMaterial.receivesDecals`. */
    numbers.decals = material?.receivesDecals === false ? 1 : 0;
    /*
     * **The scale belongs to the material, not to the albedo.** It was uploaded on the albedo
     * path alone, which was right while albedo was the only map: a material with a normal and no
     * colour then kept whatever `bindMeshPass` last left, and tiled the normal map at a density
     * nobody asked for. Caught by `demo/dev/normal.html`, where the two backends disagreed about
     * how big a dome was — WebGPU writes it before its own early return and WebGL2 did not.
     */
    numbers.uv[0] = material?.uScale ?? 1;
    numbers.uv[1] = material?.vScale ?? 1;
    numbers.uv[2] = material?.uOffset ?? 0;
    numbers.uv[3] = material?.vOffset ?? 0;
    flags[0] = albedo === null ? 0 : 1;
    flags[1] = namesMap(material?.orm) ? 1 : 0;
    flags[2] = namesMap(material?.emissive) ? 1 : 0;
    flags[3] = material?.doubleSided === true ? 1 : 0;

    const modelMap = maps.model;
    /* A layered material's mask, where it is a map, goes where a model's would: surfaceLayers.ts. */
    const layers = this.layersOf(material);
    const taken = modelMap ?? layerMaskMap(layers);
    /* And its detail's array, where nothing else is read there: surfaceDetail.ts. */
    const detail = this.detailOfMaterial(material, taken);
    const beside = taken ?? detail?.maps ?? null;
    /* And its relief's heights, where nothing else is, or where that is the same: surfaceRelief.ts. */
    const relief = this.reliefOfMaterial(material, normal, beside, layers !== null);
    const looked = packSurfaceRelief(
      relief,
      this.reliefSlotNow,
      this.quality.reliefSteps,
      this.reliefFloats,
    );
    if (looked) this.askForMaterial('SURFACE_RELIEF');
    packSurfaceDetail(detail, (material?.orm ?? null) !== null, this.detailFloats);
    if (detail !== null) this.askForMaterial('SURFACE_DETAIL');
    packSurfaceLayers(layers, this.layerFloats);
    if (layers !== null) this.askForMaterial('LAYERED');
    packLayerLooks(layers, this.lookFloats);
    if (this.looksFit(layers)) this.askForMaterial('LAYER_LOOKS');
    packModel(
      material?.model ?? null,
      maps.pictures,
      this.modelParams,
      material?.physicalSpecular === true,
      this.animationTime,
    );
    /* The first physical highlight asked for is when the lit programs start carrying one. */
    if (material?.physicalSpecular === true) this.askLit('PHYSICAL_SPECULAR');
    /* The mirror it shows, as `resolveMirror` left it. */
    if (this.mirrorTexture !== null) this.askForMaterial('SURFACE_MIRROR');
    /* How much light from behind the surface lets through, and its colour: transmission.ts. */
    resolveTransmission(material, this.transmission);
    /* Maps placed by the world, where the material asks and the lit stage has room: worldUv.ts. */
    const projection = layeredProjection(material?.projection, layers);
    if (projection !== (material?.projection ?? null)) this.warnLayersTriplanar();
    packSurfaceProjection(this.projectionFits(projection) ? projection : null, this.projection);
    if ((this.projection[0] as number) > 0) this.askForMaterial('WORLD_UVS');
    /* The first effects table bound is when the lit programs start reading one. See `litOn`. */
    if (albedo?.hasEffects === true) this.askForMaterial('SURFACE_EFFECTS');
    /* No image to cut without one, and the channels all the same: a material needs no albedo to name them. */
    numbers.cutout.set(this.cutoutUniform(material, false));
    if (albedo === null) numbers.cutout.fill(0, 0, 2);
    if (numbers.cutout[0] !== 0) this.materialParts |= PART.SURFACE_CUTS;
    if (this.transmission[3] !== 0) this.materialParts |= PART.SURFACE_GLASS;

    const { materialMaps: held } = this;
    held.albedo = albedo;
    held.normal = normal;
    held.orm = maps.orm;
    held.emissive = maps.emissive;
    held.model = beside ?? (relief === null ? null : relief.heights);
  }

  /** What `resolveMaterial` makes of a material's numbers that have no field of their own. */
  private readonly materialNumbers = {
    normalStrength: 0,
    decals: 0,
    orm: new Float32Array([1, 1, 1]),
    emissive: new Float32Array([1, 1, 1]),
    /** The maps' scale and then their offset. */
    uv: new Float32Array([1, 1, 0, 0]),
    cutout: new Float32Array(4),
  };
  /** And of its maps, null where the stand-in is bound. */
  private readonly materialMaps: Record<
    'albedo' | 'normal' | 'orm' | 'emissive' | 'model',
    SurfaceTexture | null
  > = { albedo: null, normal: null, orm: null, emissive: null, model: null };

  /**
   * The open material's maps on their units, once for every program, since a unit is the context's.
   *
   * The stand-in and never `null`. An unbound sampler is *incomplete*, and a driver may fetch
   * its descriptor before evaluating the branch that would have skipped the read — which
   * page-faulted an RDNA4 card and wedged the device. See `emptyTexture.ts`.
   *
   * **Its emissive stand-in is black, so the gate is what keeps a glow on.** The shader multiplies by
   * this map, and `emptyTexture2D` is opaque black rather than the multiplicative identity, so an
   * unbound material keeps the arithmetic it had before only because its flag in `uMaterialFlags` is 0
   * and the read never happens. What would make that wrong is a read taken outside that branch:
   * every glow on a material without a map would go out.
   */
  private bindMaterialMaps(): void {
    const { gl, materialMaps: maps } = this;
    this.bindMap(maps.normal, NORMAL_TEXTURE_UNIT);
    this.bindMap(maps.orm, ORM_TEXTURE_UNIT);
    this.bindMap(maps.emissive, EMISSIVE_TEXTURE_UNIT);
    this.bindMap(maps.model, MODEL_MAP_TEXTURE_UNIT);
    /* The albedo's effects table, or the stand-in the shader reads as none. */
    if (maps.albedo === null) {
      gl.activeTexture(gl.TEXTURE0 + SURFACE_EFFECTS_TEXTURE_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, this.emptyTexture2D);
    } else {
      maps.albedo.bindEffects(gl, SURFACE_EFFECTS_TEXTURE_UNIT, this.emptyTexture2D);
    }
    this.bindMap(maps.albedo, SURFACE_TEXTURE_UNIT);
  }

  private bindMap(map: SurfaceTexture | null, unit: number): void {
    const { gl } = this;
    if (map !== null) {
      map.bind(gl, unit);
      return;
    }
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
  }

  /** Rows of four numbers, and no call at all where the program was built without the part that reads them, as most are. */
  private writeRows(at: WebGLUniformLocation | undefined, rows: Float32Array): void {
    if (at !== undefined) this.gl.uniform4fv(at, rows);
  }

  /**
   * The open material into one lit program, which has to be current: numbers alone, from the fields `resolveMaterial` filled.
   *
   * No sampler is pointed anywhere here: each is at its unit since the pass was written, and stays there.
   */
  private writeMaterialState(u: Record<string, WebGLUniformLocation>): void {
    const { gl, materialNumbers: numbers } = this;
    gl.uniform1f(u['uNormalStrength'] ?? null, numbers.normalStrength);
    gl.uniform3fv(u['uOrmScale'] ?? null, numbers.orm);
    gl.uniform3fv(u['uEmissiveScale'] ?? null, numbers.emissive);
    this.writeRows(u['uEmissiveFlow'], this.flowFloats);
    this.writeRows(u['uIridescence'], this.iridescentFloats);
    gl.uniform4f(u['uDecalReceiver'] ?? null, numbers.decals, 0, 0, 0);
    gl.uniform2f(u['uUvScale'] ?? null, numbers.uv[0] as number, numbers.uv[1] as number);
    gl.uniform2f(u['uUvOffset'] ?? null, numbers.uv[2] as number, numbers.uv[3] as number);
    this.writeRows(u['uReliefMap'], this.reliefFloats);
    this.writeRows(u['uDetail'], this.detailFloats);
    this.writeRows(u['uLayers'], this.layerFloats);
    this.writeRows(u['uLayerLooks'], this.lookFloats);
    this.writeRows(u['uModelParams'], this.modelParams);
    this.writeRows(u['uOverlay'], this.overlayFloats);
    this.writeRows(u['uMirror'], this.mirrorFloats);
    this.writeTransmission(u);
    this.writeRows(u['uWorldUv'], this.projection);
    this.writeRows(u['uCutout'], numbers.cutout);
    gl.uniform4iv(u['uMaterialFlags'] ?? null, this.materialFlags);
  }

  /**
   * @deprecated Use `setMaterial`.
   *
   * Kept because it has 56 call sites across four repositories, three of which deploy on push;
   * removing it is a major version taken deliberately rather than a side effect of adding a map.
   * `material.test.ts` asserts the two make the same calls, which is the only thing that makes a
   * wrapper safe to leave standing.
   */
  setSurfaceTexture(texture: SurfaceTexture | null, uScale = 1, vScale = 1, cutout = 0): void {
    this.releaseRun();
    this.setMaterial(texture === null ? null : { albedo: texture, uScale, vScale, cutout });
  }

  /**
   * Rebind `SURFACE_TEXTURE_UNIT` to whatever `setSurfaceTexture` last put there.
   *
   * Only `drawSdfText` calls this, after the atlas has finished borrowing the same unit.
   * No uniform is written here — the flat program's `uAlbedo` and its flag in `uMaterialFlags` were never
   * touched by the text draw and are still correct, since that draw runs its own separate
   * program. What moved is unit 15's actual `WebGLTexture` binding, which is GL state, not
   * program state, and this puts it back to what `currentSurfaceTexture` says it should be.
   */
  private restoreSurfaceTextureUnit(): void {
    const gl = this.gl;
    if (this.currentSurfaceTexture !== null) {
      this.currentSurfaceTexture.bind(gl, SURFACE_TEXTURE_UNIT);
      return;
    }
    gl.activeTexture(gl.TEXTURE0 + SURFACE_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
  }

  /**
   * The ambient the following draws take, as nine spherical-harmonic coefficients of incoming
   * radiance — red, green and blue of each, twenty-seven numbers — or `null` for the frame's own:
   * the sky's gradient, or the probes'. See `ambientHarmonics.ts` for the basis and the axes.
   *
   * **For a thing lit by where it stands**: a consumer sampling a stage's baked volume of indirect
   * light at a character every frame sets the result around that character's draws, and the
   * character takes the light of its spot rather than the frame's. It replaces the diffuse ambient
   * only — a glossy surface still reflects the probes — and it is pass state like the material,
   * which `bindMeshPass` clears, so a mirror or a probe bake drawn after does not inherit it.
   */
  setAmbientSH(coefficients: ArrayLike<number> | null): void {
    this.releaseRun();
    if (this.contextLost) return;
    packAmbientSH(coefficients, this.ambientSH);
    this.materials.dirty();
    this.writeFlatVector('uAmbientSH[0]', this.ambientSH);
  }

  /**
   * How much of the environment the following draws mirror, 0 to 1.
   *
   * Pass state beside the grain, and the counterpart to it: grain is a surface being uneven,
   * this is a surface being smooth enough to carry an image. Polished paint, glass, chrome
   * and still water want it; plaster and stone want none.
   *
   * Defaults to zero and bindMeshPass restores it, so a scene that never calls this looks
   * exactly as it did.
   */
  setSurfaceReflectivity(amount: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.passReflectivity = Math.min(1, Math.max(0, amount));
    this.writeEnvironmentDials();
  }

  /**
   * The reflectivity and environment gain the setters gave the pass, and the ones the material
   * set now states, or null where it states none (`SurfaceMaterial.reflectivity`). A draw wears the
   * material's where it has one and the pass's otherwise.
   */
  private passReflectivity = 0;
  private passEnvironmentGain = 1;
  private materialReflectivity: number | null = null;
  private materialEnvironmentGain: number | null = null;
  /** How little of the weather lies on it: 1 less `SurfaceMaterial.weathered`. */
  private materialSpared = 0;

  private writeEnvironmentDials(): void {
    this.materials.dirty();
    const { environmentDials: dials } = this;
    const reflectivity = this.materialReflectivity ?? this.passReflectivity;
    const gain = this.materialEnvironmentGain ?? this.passEnvironmentGain;
    /* Asked of every material, and few move them. Compared as they are kept, in 32 bits. */
    const spared = this.materialSpared;
    if (
      dials[1] === Math.fround(reflectivity) &&
      dials[2] === Math.fround(gain) &&
      dials[3] === Math.fround(spared)
    )
      return;
    dials[1] = reflectivity;
    dials[2] = gain;
    dials[3] = spared;
    this.writeFlatVector('uEnvironmentDials', dials);
  }

  /**
   * The overlay the following draws wear — a rim of light, a dissolve, wrinkles by region — or null
   * for none. Pass state, as the material is: `bindMeshPass` puts it back to none. See
   * `surfaceOverlay.ts` for what it lays and `shaders/flat/overlay.ts` for how.
   *
   * **Refused, said once, where the lit stage has no room for it.** Fifteen vectors more than the
   * program this device fits: counted from the source as `fitFlatProgram` counts, and on a device
   * whose limit is the 256 an Adreno 740 reports, the eight-light build at 254 has none. The draws
   * then wear nothing, which is the picture a game without the feature draws. Its atlas is bound as
   * a 2D copy of its first layer, in the refraction copy's unit (`SurfaceTexture.flatLayer`); a
   * compressed atlas has no copy and is read as none, also said once.
   */
  setSurfaceOverlay(overlay: SurfaceOverlay | null): void {
    this.releaseRun();
    if (this.contextLost) return;
    let wanted = overlay;
    if (overlayLays(wanted) && !this.overlayFits()) {
      if (!this.warnedOverlayRoom) {
        this.warnedOverlayRoom = true;
        console.warn(
          'Renderer: setSurfaceOverlay is refused on this device. The overlay takes fifteen ' +
            'fragment uniform vectors and the lit shader already uses all but ' +
            `${this.overlayRoomLeft()} of the ${this.fragmentVectorLimit()} this GPU offers; ` +
            'draws wear no overlay. A lower `maxLights` makes the room, or WebGPU has it.',
        );
      }
      wanted = null;
    }
    packSurfaceOverlay(wanted, this.overlayFloats);
    this.overlaid = overlayLays(wanted);
    if (this.overlaid) this.askLit('SURFACE_OVERLAY');
    this.materials.dirty();
    this.writeOverMaterial('uOverlay', this.overlayFloats);
    this.bindOverlayMaps((wanted?.maps ?? null) as SurfaceTexture | null);
    /* Its atlas is bound where a mirror is, so one takes the other's place: see `resolveMirror`. */
    this.resolveMirror();
    this.writeOverMaterial('uMirror', this.mirrorFloats);
  }

  /** The overlay's atlas into the refraction copy's unit, as a 2D copy, or the empty texture. */
  private bindOverlayMaps(maps: SurfaceTexture | null): void {
    const { gl } = this;
    this.overlayMaps = maps;
    this.overlayTexture = maps === null ? null : maps.flatLayer(gl);
    if (maps !== null && this.overlayTexture === null && !this.warnedOverlayBlocks) {
      this.warnedOverlayBlocks = true;
      console.warn(
        "Renderer: a surface overlay's maps are a compressed texture, which WebGL2 cannot copy " +
          'into the 2D image the lit stage reads them from. The overlay is drawn without its ' +
          'images; upload the atlas from an image instead.',
      );
    }
    this.bindRefractSlot();
  }

  /**
   * What the refraction copy's unit holds while no draw refracts: the overlay's atlas, the open
   * material's mirror, or the empty texture.
   */
  private bindRefractSlot(): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + REFRACT_SCENE_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.overlayTexture ?? this.mirrorTexture ?? this.emptyTexture2D);
  }

  /**
   * The mirror the open material shows, into `uMirror`'s numbers and the refraction's slot, or none.
   *
   * **None in any picture but the frame's own**: a mirror holds what the frame's camera sees past the
   * plane, which is wrong for a probe, a capture or another mirror, and its own picture cannot be
   * read while it is being drawn.
   */
  private resolveMirror(): void {
    const asked = this.currentMaterial?.mirror ?? null;
    const held = (asked?.of ?? null) as GlMirror | null;
    const shows =
      held !== null &&
      held.drawn &&
      this.quality.surfaceMirrors &&
      !this.probePassActive &&
      !this.reflectionPassActive &&
      !this.capturePassActive &&
      this.mirrorShows();
    const packed = packSurfaceMirror(
      shows ? asked : null,
      shows ? held.plane : null,
      this.sceneWidth,
      this.sceneHeight,
      false,
      this.mirrorFloats,
    );
    const texture = packed && held !== null ? held.texture : null;
    if (texture === this.mirrorTexture) return;
    this.mirrorTexture = texture;
    this.bindRefractSlot();
  }

  /** Whether the open draws can show a mirror at all: no atlas in its place, and room for its numbers. */
  private mirrorShows(): boolean {
    if (this.overlayTexture !== null) {
      this.warnMirror(
        'overlay',
        'a surface overlay with images is laid on it, and they are read from the same place',
      );
      return false;
    }
    this.mirrorRoom ??= this.switchFits('SURFACE_MIRROR');
    if (!this.mirrorRoom) {
      this.warnMirror(
        'room',
        'it takes two fragment uniform vectors and the lit shader already uses all ' +
          `${this.fragmentVectorLimit()} this GPU offers. A lower \`maxLights\` makes the room, or ` +
          'WebGPU has it',
      );
    }
    return this.mirrorRoom;
  }

  private warnMirror(kind: string, why: string): void {
    if (this.warnedMirror.has(kind)) return;
    this.warnedMirror.add(kind);
    console.warn(`Renderer: a material's mirror is not shown: ${why}.`);
  }

  /** The most fragment uniform vectors this GPU offers a stage. */
  private fragmentVectorLimit(): number {
    return this.gl.getParameter(this.gl.MAX_FRAGMENT_UNIFORM_VECTORS) as number;
  }

  /** What the lit shader at this renderer's budget leaves of the limit, with no overlay. */
  private overlayRoomLeft(): number {
    return (
      this.fragmentVectorLimit() -
      countUniformVectors(this.flatFragAt(this.lightBudget, { SURFACE_OVERLAY: false }))
    );
  }

  /** Whether the lit shader with the overlay compiled in fits this GPU: counted once. */
  private overlayFits(): boolean {
    this.overlayRoom ??= this.switchFits('SURFACE_OVERLAY');
    return this.overlayRoom;
  }

  /**
   * A material's iridescent overlay, or null where it is refused: malformed, or the lit stage has no
   * room for its thirty-six vectors. Each said once.
   */
  private iridescentOf(material: SurfaceMaterial | null): IridescentOverlay | null {
    const overlay = material?.iridescentOverlay ?? null;
    if (overlay === null) return null;
    const refusal = iridescentRefusal(overlay);
    if (refusal !== null) {
      if (!this.warnedIridescent.has(refusal)) {
        this.warnedIridescent.add(refusal);
        console.warn(`Renderer: an iridescent overlay is refused: ${refusal}. Drawn without it.`);
      }
      return null;
    }
    this.iridescentRoom ??= this.switchFits('IRIDESCENT_OVERLAY');
    if (this.iridescentRoom) return overlay;
    if (!this.warnedIridescentRoom) {
      this.warnedIridescentRoom = true;
      console.warn(
        "Renderer: a material's iridescent overlay is refused on this device. It takes thirty-six " +
          'fragment uniform vectors the lit shader does not have, so the material is drawn without ' +
          'it. A lower `maxLights` makes the room, or WebGPU has it.',
      );
    }
    return null;
  }

  /**
   * Whether a material's glow can be moved and masked: the lit stage has room for its two vectors.
   * **Refused, said once, where it has not**, and the glow is then drawn still and unmasked, as it
   * was before it existed.
   */
  private emissiveFlowFits(): boolean {
    this.flowRoom ??= this.switchFits('EMISSIVE_FLOW');
    if (!this.flowRoom && !this.warnedFlowRoom) {
      this.warnedFlowRoom = true;
      console.warn(
        "Renderer: a material's emissive scroll and mask are refused on this device. They take " +
          'two fragment uniform vectors and the lit shader already uses all ' +
          `${this.fragmentVectorLimit()} this GPU offers; the glow is drawn still and unmasked. ` +
          'A lower `maxLights` makes the room, or WebGPU has it.',
      );
    }
    return this.flowRoom;
  }

  /**
   * Whether a material's projection can be drawn: none asked, or the lit stage has the room for its
   * one vector. **Refused, said once, where it has not**, as the overlay is, and the material's
   * maps are then laid by the mesh's coordinates, as they were before it existed.
   */
  private projectionFits(projection: SurfaceProjection | null): boolean {
    if (!projects(projection)) return true;
    this.projectionRoom ??= this.switchFits('WORLD_UVS');
    if (!this.projectionRoom && !this.warnedProjectionRoom) {
      this.warnedProjectionRoom = true;
      console.warn(
        "Renderer: a material's projection is refused on this device. It takes one fragment " +
          'uniform vector and the lit shader already uses all ' +
          `${this.fragmentVectorLimit()} this GPU offers; its maps follow the mesh's coordinates. ` +
          'A lower `maxLights` makes the room, or WebGPU has it.',
      );
    }
    return this.projectionRoom;
  }

  /**
   * What the sun's moving layer is read through: the matrix its shadow pass was last drawn with,
   * where the lit stage carries one (`MOVING_SUN`); the environment's otherwise, which every caller
   * drawing both layers with one matrix hands it anyway.
   */
  private movingLightFor(env: Environment): ReadonlyMat4 {
    return this.movingLightKnown && this.litOn.MOVING_SUN
      ? this.movingLightViewProj
      : env.lightViewProj;
  }

  /**
   * Whether the sun's moving layer is read through the matrix its shadow pass is drawn with, so a
   * caller may draw that layer through one of its own: a small square around what moves, beside a
   * wide one for the still world.
   *
   * Always true on WebGPU. Here it takes five fragment uniform vectors, which a device with the fewest
   * has not got once its lights are budgeted; the layer is then read through the environment's
   * `lightViewProj`, and a pass drawn with another matrix puts every moving shadow in the wrong
   * place. **So ask before choosing the matrix, and draw with the environment's where this is false.**
   * Ask each frame rather than once: a feature a scene first uses later can take the room.
   */
  get movingSunMatrix(): boolean {
    return this.litWanted.MOVING_SUN || (this.movingRoom ??= this.switchFits('MOVING_SUN'));
  }

  /**
   * Turn the moving layer's own matrix on the first time a frame draws that layer with one the
   * environment's does not share. **Refused, said once, where the lit stage has no room for its five
   * vectors**: the layer is then read through the environment's matrix, so its shadows land where
   * that matrix puts them, and a caller there draws both layers with one.
   */
  private askMovingSun(env: Environment): void {
    if (this.litWanted.MOVING_SUN || !this.movingLightKnown) return;
    if (sameMatrix(this.movingLightViewProj, env.lightViewProj)) return;
    this.movingRoom ??= this.switchFits('MOVING_SUN');
    if (this.movingRoom) {
      this.askLit('MOVING_SUN');
      return;
    }
    if (this.warnedMovingRoom) return;
    this.warnedMovingRoom = true;
    console.warn(
      "Renderer: the sun's moving layer cannot be read through a matrix of its own on this " +
        'device; it takes five fragment uniform vectors the lit shader does not have. It is read ' +
        "through the environment's `lightViewProj`, so draw the dynamic shadow pass with that " +
        'matrix where `movingSunMatrix` is false, or lower `maxLights` to make the room. WebGPU ' +
        'has it.',
    );
  }

  /**
   * A material's layers where they can be drawn: none asked, a model's map in the mask's place, or
   * no room for their two vectors each leave one layer, the last two said once each.
   */
  private layersOf(material: SurfaceMaterial | null): SurfaceLayers<SurfaceTexture> | null {
    const layers = (material?.layers ?? null) as SurfaceLayers<SurfaceTexture> | null;
    if (layers === null || layers.repeats.length === 0) return null;
    if (!layersFitBeside(layers, material?.modelMap)) {
      if (!this.warnedLayersModelMap) {
        this.warnedLayersModelMap = true;
        console.warn(
          "Renderer: a material's layers are drawn as one: its mask is a map, read where a " +
            "model's map goes, and this material carries a `modelMap` too. A mask in the ORM " +
            "array (`mask: 'orm'`) or the vertex colour (`mask: 'vertex'`) leaves the slot free.",
        );
      }
      return null;
    }
    this.layersRoom ??= this.switchFits('LAYERED');
    if (this.layersRoom) return layers as SurfaceLayers<SurfaceTexture>;
    if (!this.warnedLayersRoom) {
      this.warnedLayersRoom = true;
      console.warn(
        "Renderer: a material's layers are refused on this device. They take four fragment uniform " +
          'vectors the lit shader does not have; the material is drawn as its base layer. A lower ' +
          '`maxLights` makes the room, or WebGPU has it.',
      );
    }
    return null;
  }

  /**
   * Whether a layered material's picks and looks are drawn: asked for, and room for their fifteen
   * vectors beside the layers' four. Refused, the layers are drawn reading layer `i` of their arrays
   * as they are, said once — which on a material sharing its arrays reads the wrong textures, so
   * the sentence names the way out.
   */
  /**
   * A material's detail, or null where it is refused: its slot holds another array, it is placed by
   * the world, or the lit stage has no room for its thirty-three vectors. Each said once.
   */
  private detailOfMaterial(
    material: SurfaceMaterial | null,
    taken: SurfaceTexture | null,
  ): SurfaceDetail<SurfaceTexture> | null {
    const detail = detailOf(material) as SurfaceDetail<SurfaceTexture> | null;
    if (detail === null) return null;
    const refusal = detailRefusal(detail, taken, (material?.projection ?? null) !== null);
    if (refusal !== null) {
      if (!this.warnedDetail.has(refusal)) {
        this.warnedDetail.add(refusal);
        console.warn(detailRefusalWarning(refusal));
      }
      return null;
    }
    this.detailRoom ??= this.switchFits('SURFACE_DETAIL');
    if (this.detailRoom) return detail;
    if (!this.warnedDetailRoom) {
      this.warnedDetailRoom = true;
      console.warn(
        "Renderer: a material's detail is refused on this device. It takes thirty-three fragment " +
          'uniform vectors the lit shader does not have, so the material is drawn without it. A ' +
          'lower `maxLights` makes the room, or WebGPU has it.',
      );
    }
    return null;
  }

  /** Where the open material's heights are read, as `reliefOfMaterial` last found. */
  private reliefSlotNow: ReliefSlot = 'model';

  /**
   * A material's relief, or null where it is refused: its slot holds another array, it is laid on three
   * planes, or the lit stage has no room for its two vectors. Each said once.
   */
  private reliefOfMaterial(
    material: SurfaceMaterial | null,
    normal: SurfaceTexture | null,
    beside: SurfaceTexture | null,
    layered: boolean,
  ): SurfaceRelief<SurfaceTexture> | null {
    const relief = material?.relief ?? null;
    if (relief === null) return null;
    /* Layers on three planes are laid on one, the ground's: see `layeredProjection`. */
    const three = material?.projection?.kind === 'triplanar' && !layered;
    const slot = reliefSlot(relief, normal, beside, three);
    if (typeof slot !== 'string') {
      if (!this.warnedRelief.has(slot.refused)) {
        this.warnedRelief.add(slot.refused);
        console.warn(reliefRefusalWarning(slot.refused));
      }
      return null;
    }
    this.reliefSlotNow = slot;
    this.reliefRoom ??= this.switchFits('SURFACE_RELIEF');
    if (this.reliefRoom) return relief;
    if (!this.warnedRelief.has('room')) {
      this.warnedRelief.add('room');
      console.warn(
        "Renderer: a material's relief is refused on this device. It takes two fragment uniform " +
          `vectors and the lit shader already uses all ${this.fragmentVectorLimit()} this GPU offers; ` +
          'the surface is drawn flat. A lower `maxLights` makes the room, or WebGPU has it.',
      );
    }
    return null;
  }

  private looksFit(layers: SurfaceLayers<SurfaceTexture> | null): boolean {
    if (!asksLayerLooks(layers)) return false;
    this.looksRoom ??= this.switchFits('LAYER_LOOKS', 'LAYERED');
    if (this.looksRoom) return true;
    if (!this.warnedLooksRoom) {
      this.warnedLooksRoom = true;
      console.warn(
        "Renderer: a layered material's picks and looks are refused on this device. They take " +
          'fifteen fragment uniform vectors the lit shader does not have, so its layers read layer ' +
          'i of its arrays, untinted, at one repeat each. A lower `maxLights` makes the room, or ' +
          'WebGPU has it.',
      );
    }
    return false;
  }

  /** Says once that a layered material's triplanar projection is laid on the horizontal plane. */
  private warnLayersTriplanar(): void {
    if (this.warnedLayersTriplanar) return;
    this.warnedLayersTriplanar = true;
    console.warn(
      "Renderer: a layered material's triplanar projection is laid on the horizontal plane: every " +
        "layer's maps on three planes would be three times the reads. See `SurfaceMaterial.layers`.",
    );
  }

  /**
   * Whether the lit shader with `feature` compiled in, and `beside` with it where a switch means
   * nothing alone, fits this GPU's fragment uniform vectors.
   */
  private switchFits(feature: LitSwitch, beside?: LitSwitch): boolean {
    /* Beside everything asked for already, or two that fit alone are linked together and do not. */
    const asIf: Partial<Record<LitSwitch, boolean>> = { ...this.litWanted, [feature]: true };
    if (beside !== undefined) asIf[beside] = true;
    return (
      countUniformVectors(this.flatFragAt(this.lightBudget, asIf)) <= this.fragmentVectorLimit()
    );
  }

  /**
   * How bright the environment the surfaces drawn next reflect is. 1 is the default and identity.
   *
   * See `uEnvironmentGain` in the preamble for the whole argument. In one line: a metal's Fresnel
   * base is its own albedo, so it takes no ambient and no direct diffuse and *is* its reflection,
   * and when the only environment is a cube of nearby geometry that leaves it as dark as the room
   * happens to be. This is the stand-in for the image-based lighting that would carry the sky and
   * the sources instead, and it goes away when there is one.
   *
   * Not clamped above: the case it exists for is a room that is too dim, and a value below 1 is as
   * legitimate as one above. Held non-negative, because a negative environment is not a darker one.
   */
  setEnvironmentGain(gain: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.passEnvironmentGain = Math.max(0, gain);
    this.writeEnvironmentDials();
  }

  /**
   * How much of the light where the surfaces drawn next stand their reflection is brought to, for
   * every surface, metal or not: what each reflects of the environment times
   * `lerp(1, weight, smoothstep(roughnessLow, roughnessHigh, roughness))`. 1 is the default and
   * identity; held until changed, and put back at `bindMeshPass`.
   *
   * **Why there is a weight at all**: a probe is captured at one place and seen from many, so a
   * figure standing where the indirect light is twice what the probe saw reflects the probe at the
   * probe's brightness and reads as dull against everything lit around it. `weight` is that
   * ratio, the place's indirect light over the probe's own average, and a caller that knows both
   * passes it; above 1 brightens, below dims. A mirror keeps the capture as it is, because its
   * image is the point, and a rough surface, whose reflection is an average anyway, takes its
   * place's light: the roughnesses say where between, 0.1 and 0.3 by default.
   *
   * Unlike `setEnvironmentGain`, which reaches metals only, and `setSurfaceReflectivity`, which
   * stops at 1. **What it gives up** is a reflection that stays the probe's image on a rough
   * surface: past the upper roughness it is the probe scaled to the light, not the place relit.
   */
  setEnvironmentMixing(weight: number, roughnessLow = 0.1, roughnessHigh = 0.3): void {
    this.releaseRun();
    if (this.contextLost) return;
    resolveEnvironmentMixing(weight, roughnessLow, roughnessHigh, this.environmentMixing);
    this.materials.dirty();
    this.writeFlatVector('uEnvironmentMixing', this.environmentMixing);
  }

  /**
   * Kept as a no-op that says so once, because it was a stand-in for a term that now exists.
   *
   * It mixed the ambient toward a box-filtered level of the probe, three below the coarsest,
   * lifted by a `max` so a partial probe could not darken a subject. Irradiance is nine projected
   * spherical-harmonic coefficients now, evaluated per fragment against the normal, and it is on
   * whenever a probe has been baked — with nothing to tune, because an approximation needed a dial
   * for the ways it was wrong and a cosine integral does not have them.
   *
   * **Deprecated rather than removed, and that is a compatibility decision rather than a
   * preference.** It is on the public surface and consumers call it; deleting it today would be a
   * breaking change across four repositories to save one method. It goes at the next major, where
   * a coordinated release is happening anyway.
   */
  setEnvironmentAmbient(_amount: number): void {
    this.releaseRun();
    if (this.warnedEnvironmentAmbient) return;
    this.warnedEnvironmentAmbient = true;
    console.warn(
      'Renderer: setEnvironmentAmbient no longer does anything. A baked probe now lights a ' +
        'surface through projected irradiance, and there is nothing left to tune.',
    );
  }

  /**
   * A pass-level scale over the grain the geometry itself declared, 0 to 1.
   *
   * Which surfaces are mineral is now `MeshData.grain`, stated per vertex through
   * `MeshBuilder.setGrain` — because it is a property of a material, and absent means none.
   * This stays as the override for the case that has no answer to state: an imported model
   * arrives with no grain information at all, and a caller drawing one decides for it.
   *
   * Pass state, like `setSurfaceTexture`, because a material covers many draws. The default
   * is 1 and `bindMeshPass` restores it, so it scales geometry that declared grain and
   * leaves geometry that did not exactly as it is.
   */
  setSurfaceGrain(amount: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.materials.dirty();
    this.grainAmount = Math.min(1, Math.max(0, amount));
    this.writeFlatFloat('uGrain', this.grainAmount);
  }

  /**
   * Whether the surfaces drawn next meet the medium: distance fog and the global medium's haze.
   * True is the default, and what `bindMeshPass` restores.
   *
   * **The opaque counterpart of `TranslucentMeshOptions.fog`**, which a translucent draw has had
   * all along; the shader's per-draw switch was there, and nothing reached it for an ordinary mesh.
   * What it is for is a medium that darkens one thing and not another — a floor receding into the
   * distance under figures that must keep their full value however far from the camera they stand.
   * Material state like `setSurfaceGrain`: instanced and skinned draws read it too, and a
   * translucent draw's own `fog` is measured against it and puts it back.
   *
   * **What it gives up** is the medium's honesty: a surface out of the fog is drawn as though the
   * air between it and the eye were empty, so it should be a surface the scene means to stand
   * apart, not one whose distance is the point.
   */
  setSurfaceFog(enabled: boolean): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.materials.dirty();
    this.surfaceFog = enabled ? FOG_RECEDE : FOG_OFF;
    this.writeFlatInt('uFogEnabled', this.surfaceFog);
  }

  /**
   * A dial of the draws that follow was turned: into the plain program now, and into any other when it next draws.
   *
   * **Every one of them, for `setMaterial`'s reason**: an instanced or skinned draw runs a program of its own and is entitled
   * to what its caller set before it. These setters wrote the plain program alone until 2026-09-30, so on this backend a batch
   * drew with the pass defaults, and all of them at once until 2026-12-28, which a game of a dozen programs paid a dozen times
   * over. **A dial written here is written in `writeDials` as well**, which `litTargets.test.ts` holds.
   */
  private tellPlain(): void {
    this.dialRevision += 1;
    const plain = this.flatTargets[0];
    if (plain !== undefined) plain.dials = this.dialRevision;
    this.useFlatProgram();
  }

  /** The same for what is written with the material: `writeMaterialState` has it. */
  private tellPlainMaterial(): void {
    this.materialRevision += 1;
    const plain = this.flatTargets[0];
    if (plain !== undefined) plain.material = this.materialRevision;
    this.useFlatProgram();
  }

  /** Rows that lie over the material, changed without it. */
  private writeOverMaterial(name: 'uOverlay' | 'uMirror', rows: Float32Array): void {
    this.tellPlainMaterial();
    this.writeRows(this.flatUniforms[name], rows);
  }

  /** One float of it. */
  private writeFlatFloat(name: string, value: number): void {
    this.tellPlain();
    this.gl.uniform1f(this.flatUniforms[name] ?? null, value);
  }

  /** A vector of it: two numbers, three, or fours of them. */
  private writeFlatVector(name: string, value: Float32Array): void {
    this.tellPlain();
    const at = this.flatUniforms[name] ?? null;
    if (value.length === 2) this.gl.uniform2fv(at, value);
    else if (value.length === 3) this.gl.uniform3fv(at, value);
    else this.gl.uniform4fv(at, value);
  }

  /** One int of it. */
  private writeFlatInt(name: string, value: number): void {
    this.tellPlain();
    this.gl.uniform1i(this.flatUniforms[name] ?? null, value);
  }

  /**
   * How much of the surfaces drawn next survives a screen-door dither, for crossfading two levels
   * of detail of one thing.
   *
   * 0 is off and is what `bindMeshPass` restores. A positive amount keeps that share of the
   * pattern's cells, a negative one keeps the complement, so the level fading in drawn at `t` and
   * the one fading out at `-t` cover every pixel exactly once — no hole, no pixel drawn twice.
   * Material state like `setSurfaceGrain`; instanced draws read it too, and shadow casters, which
   * are a pass of their own, do not. See `uDither` in `flat/preamble.ts` for what it costs.
   */
  setDitherFade(amount: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.materials.dirty();
    this.ditherFade = Math.min(1, Math.max(-1, amount));
    this.tellPlain();
    this.writeMode(this.flatUniforms);
  }

  /**
   * Whether the draws that follow spend their own opacity on a screen door rather than on blending:
   * an instance's `MeshInstances.alphas`, or a vertex's channel alpha, keeps that share of the
   * pixels `setDitherFade` would and draws the rest not at all. So an opaque or cut-out batch fades
   * one instance at a time, with no sorting and no blend, and an instance at 1 is drawn whole.
   *
   * Off is what `bindMeshPass` restores. It shares the fade's pattern, so a crossfade at `t` and
   * `-t` of an instance at opacity `a` covers that instance's share once, without holes. Material
   * state like `setDitherFade`; instanced draws read it, and shadow casters do not.
   *
   * What it gives up: a fade reads as grain while it lasts, which a temporal resolve smooths and a
   * plain frame does not; a blended draw that asks spends its opacity here and blends none of it;
   * and a lightmapped batch's opacities ride its page regions, so they fade in steps of a
   * sixty-fourth, which is the pattern's own resolution (`MeshInstances.lightmapRegions`).
   */
  setDitherOpacity(on: boolean): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.materials.dirty();
    this.ditherOpacity = on ? 1 : 0;
    this.tellPlain();
    this.writeMode(this.flatUniforms);
  }

  /**
   * `uWriteMode`: the order-independent weight, the fade and whether the opacity is dithered, which
   * share one uniform row.
   */
  private writeMode(u: Record<string, WebGLUniformLocation>, weight = this.oitWeight): void {
    this.gl.uniform3f(u['uWriteMode'] ?? null, weight, this.ditherFade, this.ditherOpacity);
  }

  /**
   * How strong the microscopic relief on the surfaces drawn next is, and how coarse.
   *
   * **The material half of `MeshData.relief`.** The geometry says which surfaces have texture;
   * this says what texture, because the same amount over a different scale is a different
   * material entirely. Asphalt is coarse and deep, roughly 60 bumps to the metre at full
   * strength; cast concrete is finer; orange peel on paint is finer again and shallow. The
   * geometry carrying all three is identical, which is exactly why the two halves are separate.
   *
   * `amount` scales whatever each vertex declared, so 0 switches it off for a pass without
   * rebuilding a mesh, the same way `setSurfaceGrain` does. `cyclesPerMetre` is how many bumps
   * fit in a metre of world.
   *
   * **The roughness of a surface grows with its relief**, automatically and not optionally: a
   * normal that wanders cannot hold a highlight narrower than the wander, and a narrow one on a
   * fast-varying normal is the sub-pixel sparkle 0.20.0 was spent removing. The amount is known
   * here rather than measured off the screen, which is what makes it safe; see the specular
   * speckle entry in docs/IMPROVEMENTS.md for the version that measured it instead and made
   * things three times worse.
   *
   * Defaults to off and `bindMeshPass` restores that, so a scene that never calls this is
   * unchanged.
   */
  setSurfaceRelief(amount: number, cyclesPerMetre = RELIEF_CYCLES): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.materials.dirty();
    const strength = Math.min(1, Math.max(0, amount));
    this.reliefDial[0] = strength;
    this.reliefDial[1] = Math.max(0.01, cyclesPerMetre);
    this.writeFlatVector('uRelief', this.reliefDial);
  }

  /**
   * How hard the bound surface texture's own luminance turns the shading normal, 0 for not at all.
   *
   * **Relief a photograph can give, where `setSurfaceRelief` invents it.** Noise is the right
   * answer for asphalt and cast concrete, whose structure has no particular arrangement. A rock,
   * a bark, a hammered plate has one: the bumps are where the picture says they are, and no noise
   * function can know where that is. This reads the height off the image `setSurfaceTexture`
   * already bound as colour, so a surface lights as the thing the photograph is of.
   *
   * **One image in both roles rather than a second sampler**, which is a decision with a cost
   * behind it: the fragment shader's widest permutation already declares more samplers than this
   * project's adapter offers and is legal only because several of them are marked as shared. It
   * is also the ordinary case rather than an unusual one, since a scene handing one image to
   * three.js's `map` and `bumpMap` together is exactly what this replaces.
   *
   * Scaled as three.js's `bumpScale` is, so a scene porting one carries the number over rather
   * than refitting it by eye, and a negative value inverts the relief there and here alike.
   * Deliberately not clamped to 0..1 the way `setSurfaceRelief` and `setSurfaceGrain` are: those
   * scale something the geometry declared, and this is an amplitude against a luminance gradient
   * with no natural ceiling.
   *
   * Nothing happens without a texture bound, because the shader gates on the same flag
   * `setSurfaceTexture(null)` clears. Defaults to off and `bindMeshPass` restores that, so a
   * scene that never calls this is unchanged.
   */
  setSurfaceTextureRelief(scale: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.materials.dirty();
    const relief = Number.isFinite(scale) ? scale : 0;
    this.textureRelief = relief;
    this.writeFlatFloat('uTextureRelief', relief);
  }

  /**
   * Release a mesh's GPU buffers.
   *
   * Needed by anything that rebuilds geometry at runtime — a character
   * customiser recolouring an avatar, a level editor, a streamed chunk. Without
   * it every rebuild leaks a VAO and its buffers, which is invisible until a
   * player has spent a minute on one screen.
   */
  /**
   * Scale the emissive of the following draws, or reset to what the environment says.
   *
   * Pass state, like `setSurfaceTexture`, and for the same reason: emissive strength
   * belongs to a *material* and a material covers many draws. `bindMeshPass` sets it from
   * `env.emissiveGain` and this overrides it between draws. A material's own
   * (`SurfaceMaterial.emissiveGain`) multiplies whichever of the two stands.
   *
   * It exists because emissive is per-vertex data, so anything that *pulses* — a threshold
   * breathing, a ceiling answering a kick drum — could not be expressed at all without
   * rebuilding geometry every frame. The light around such a thing could pulse and the
   * glowing surface itself could not, which reads as a lamp brightening while its own bulb
   * stays flat.
   */
  setEmissiveGain(gain: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.materials.dirty();
    this.passEmissiveGain = gain;
    this.writeEmission();
  }

  /** The pass's gain and the material's into the dial, and nowhere where neither moved it: asked of every material. */
  private writeEmission(): void {
    const { emission } = this;
    const own = this.materialEmissiveGain;
    const gain = this.passEmissiveGain * own;
    if (emission[0] === Math.fround(gain) && emission[2] === Math.fround(own)) return;
    resolveEmission(this.passEmissiveGain, emission[1] as number, own, emission);
    this.writeFlatVector('uEmission', emission);
  }

  /* -- Instanced meshes --------------------------------------------------------------- */

  /** The instanced program, compiled on first use. See `ensureInstancedProgram`. */
  private flatInstancedProgram: WebGLProgram | null = null;
  private flatInstancedUniforms: Record<string, WebGLUniformLocation> | null = null;

  /**
   * Compile the instanced variant, once, and feed it this frame's pass state.
   *
   * The same shape as `ensureVariant` and for the same reason: a program compiled after this
   * frame's `bindMeshPass` would otherwise carry every uniform at zero, and zero is a real value
   * for most of them — `uGrain` unwritten switches grain off across every surface rather than
   * weakening it.
   */
  private ensureInstancedProgram(): void {
    if (this.contextLost || this.flatInstancedProgram !== null) return;
    const { gl } = this;
    /* `flatFragSource`, not a fresh `flatFrag`: every variant shades through one fragment stage
       at one light budget, and the uploads are written for that budget. */
    const program = compileProgram(
      gl,
      flatVert({ skinned: false, morphed: false, instanced: true }),
      this.flatFragSource,
      'flat.instanced',
    );
    this.adoptInstancedProgram(program);
  }

  /** The instanced program compiled: kept, and fed the pass and the material the plain one holds. */
  private adoptInstancedProgram(program: WebGLProgram): void {
    const uniforms = this.litLocations(program, 'flat.instanced');
    this.flatInstancedProgram = program;
    this.flatInstancedUniforms = uniforms;
    this.addLit(program, uniforms);
  }

  /**
   * Attach per-instance placement to a mesh already on the device.
   *
   * One batch per mesh: the attributes bind to the mesh's own vertex array, of which a mesh has
   * one. `Mesh.attachInstances` is what refuses a second, and says why.
   */
  createInstanced(mesh: Mesh, capacity: number, options: InstancedOptions = {}): InstancedBatch {
    this.releaseRun();
    /* The same refusal as the other backend, for the same reason: the instanced attributes take
       the two locations a skinned mesh's joints and weights already occupy. */
    if (mesh.isSkinned) {
      throw new Error(
        'WebGL2: a skinned mesh cannot be instanced — an instanced draw binds the two attribute ' +
          'locations the joint indices and weights occupy, and this mesh supplies them.',
      );
    }
    const animation = (options.animation ?? null) as GlBoneAnimation | null;
    /* The bone a vertex follows is its second coordinates' u, which a mesh carries in its grain
       lane; a mesh with none has nothing to name a bone by. See `boneAnimation.ts`. */
    if (animation !== null && !mesh.hasGrain) {
      throw new Error(
        'WebGL2: a bone animation reads each vertex’s bone from the mesh’s second coordinates ' +
          '(`MeshData.lightmapUvs`), and this mesh has none.',
      );
    }
    this.ensureInstancedProgram();
    if (animation !== null) this.ensureAnimatedProgram();
    const batch = new InstancedBatch(this.gl, mesh, capacity, options.cull ?? false, animation);
    this.skipped.madeOf(batch, mesh);
    return batch;
  }

  /**
   * A bone animation an instanced batch can play (`InstancedOptions.animation`): per frame, a turn
   * and a place for each bone, which every vertex of the batch's mesh follows — the bone its second
   * coordinates' u names, times `boneScale` — at each instance's own moment of the clip. What a
   * crowd is made of: every instance moves at the frame's rate on its own clock, in the colour pass
   * and in every shadow, with nothing on the processor after this. See `boneAnimation.ts` for the
   * clip's layout and the arithmetic, which both backends run.
   *
   * What it gives up against skinning is the blend: a vertex follows one bone. Refused, with what
   * was wrong, for a clip whose numbers are not its size, or past 2,048 bones or frames.
   */
  createBoneAnimation(clip: BoneAnimationClip): BoneAnimationHandle {
    this.releaseRun();
    return new GlBoneAnimation(this.gl, packBoneAnimation(clip));
  }

  /** Release a clip. A batch still playing it draws nothing, and casts nothing, after. */
  disposeBoneAnimation(animation: BoneAnimationHandle): void {
    this.releaseRun();
    const clip = animation as GlBoneAnimation;
    if (this.contextLost || clip.disposed) return;
    clip.dispose(this.gl);
  }

  /**
   * The clock a bone animation plays by this frame, in seconds on the caller's clock: an instance's
   * moment is this times its rate plus its phase (`MeshInstances.clocks`). **Set it before the
   * shadows are drawn**, once a frame, as the wind is set: a shadow drawn under one clock and its
   * caster under another come apart at the frame's rate. 0 until set, which holds every crowd at
   * the moment its phases name. It is the time of every `customModel` that was given none of its own, too.
   */
  setAnimationTime(seconds: number): void {
    this.releaseRun();
    if (Number.isFinite(seconds)) this.animationTime = seconds;
  }

  /** The clock `setAnimationTime` set. */
  private animationTime = 0;

  /**
   * An animated batch's clip, clocks and numbers into whichever program is bound: the three vertex
   * textures on units of their own (`lightBudget.ts`), the clip's speed and bone scale, the clock.
   */
  private bindAnimation(u: Record<string, WebGLUniformLocation>, batch: InstancedBatch): void {
    const clip = batch.animation;
    const clocks = batch.clocks;
    if (clip === null || clocks === null) return;
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + BONE_PLACES_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, clip.places);
    gl.activeTexture(gl.TEXTURE0 + BONE_TURNS_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, clip.turns);
    gl.activeTexture(gl.TEXTURE0 + INSTANCE_CLOCKS_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, clocks.texture);
    gl.uniform1i(u['uBonePlaces'] ?? null, BONE_PLACES_TEXTURE_UNIT);
    gl.uniform1i(u['uBoneTurns'] ?? null, BONE_TURNS_TEXTURE_UNIT);
    gl.uniform1i(u['uInstanceClocks'] ?? null, INSTANCE_CLOCKS_TEXTURE_UNIT);
    gl.uniform2f(u['uBoneClip'] ?? null, clip.framesPerSecond, clip.boneScale);
    gl.uniform1f(u['uSceneTime'] ?? null, this.animationTime);
  }

  /** The animated instanced program, compiled on first use. See `ensureInstancedProgram`. */
  private flatAnimatedProgram: WebGLProgram | null = null;
  private flatAnimatedUniforms: Record<string, WebGLUniformLocation> | null = null;

  /** Compile the animated variant, once, and feed it this frame's pass state. */
  private ensureAnimatedProgram(): void {
    if (this.contextLost || this.flatAnimatedProgram !== null) return;
    const { gl } = this;
    const program = compileProgram(
      gl,
      flatVert({ skinned: false, morphed: false, instanced: true, animated: true }),
      this.flatFragSource,
      'flat.animated',
    );
    const uniforms = this.litLocations(program, 'flat.animated');
    this.flatAnimatedProgram = program;
    this.flatAnimatedUniforms = uniforms;
    this.addLit(program, uniforms);
  }

  /** Push placement and colour. Only the live prefix. */
  uploadInstanced(batch: InstancedBatch, data: MeshInstances): void {
    this.releaseRun();
    if (this.contextLost) return;
    batch.upload(this.gl, data, this.presentedFrameCount);
  }

  /** Draw every live instance, opaque. */
  drawInstanced(batch: InstancedBatch, data: MeshInstances): void {
    this.releaseRun();
    this.submitInstanced(batch, data, 1, false, {});
  }

  /** Draw every live instance, blended. See `drawTranslucentMesh` for what the options mean. */
  drawTranslucentInstanced(
    batch: InstancedBatch,
    data: MeshInstances,
    opacity: number,
    options: TranslucentMeshOptions = {},
  ): void {
    this.releaseRun();
    this.scatterSkin();
    this.submitInstanced(batch, data, opacity, true, options);
  }

  /** Release the placement. The mesh is the caller's and is not released. */
  disposeInstanced(batch: InstancedBatch): void {
    this.releaseRun();
    if (this.contextLost) return;
    batch.dispose(this.gl);
  }

  /**
   * One draw and one material, however many instances.
   *
   * **No `uModel` and no `uTint` written**, because the instanced program declares neither — its
   * placement and colour arrive as attributes. Writing them would be a `uniform*` call against
   * location `null`, which GL ignores, so this would look like it worked; it is left out because
   * saying it is the point of the variant.
   *
   * **No frustum cull**, unlike `drawMesh`. A batch's bounds are the union of its instances and
   * the mesh's own bounds describe one of them at the origin, so testing that box would cull a
   * street of cars whenever the copy at the origin left the view. Culling a batch is the
   * consumer's, which is also where the placements are.
   */
  private submitInstanced(
    batch: InstancedBatch,
    data: MeshInstances,
    opacity: number,
    blend: boolean,
    options: TranslucentMeshOptions,
  ): void {
    if (this.contextLost) return;
    warnRegionsWithoutPage(this.currentMaterial?.model, data.lightmapRegions);
    warnUngiven(batch, data);
    const mesh = batch.mesh;
    /* Nor a batch of a mesh with nothing in it: see `Mesh.indexCount`. */
    if (!mesh.complete || mesh.indexCount === 0) return;
    const count = Math.min(data.count, batch.capacity);
    if (count === 0) return;
    /* A culling batch's camera draw: the whole batch against the view and the occluders first,
       then instance by instance where it survives. Blended draws keep every instance and their
       order. See `InstancedOptions.cull`. */
    const culling = !blend && batch.cull;
    if (culling && !batchBoxVisible(batch.box, this.frustum, this.occlusion)) return;
    /* A batch playing a bone animation takes the animated variant; a disposed clip draws nothing. */
    const clip = batch.animation;
    if (clip !== null && clip.disposed) return;
    this.drawBudget.ask();
    this.settleSpill();
    this.ensureInstancedProgram();
    if (clip !== null) this.ensureAnimatedProgram();
    this.compiled.asking = batch;
    /* A material with a model takes that model's instanced program; see `modelProgram`. */
    const modelKind = modelKeyOf(this.currentMaterial?.model);
    const modelled =
      modelKind === null
        ? null
        : this.modelProgram(clip === null ? 'instanced' : 'animated', modelKind);
    /* Its model's program still compiling, where draws skip a compile: left out until it lands. */
    if (modelKind !== null && modelled === null) {
      this.compiled.asking = null;
      this.skipped.leftOut(batch);
      return;
    }
    const lean = this.leanProgram(
      clip === null ? 'instanced' : 'animated',
      mesh,
      !batch.untinted,
      blend ? this.partsOfBlended(options) : null,
    );
    this.compiled.asking = null;
    const program =
      lean?.program ??
      modelled?.program ??
      (clip === null ? this.flatInstancedProgram : this.flatAnimatedProgram);
    const u =
      lean?.uniforms ??
      modelled?.uniforms ??
      (clip === null ? this.flatInstancedUniforms : this.flatAnimatedUniforms);
    if (program === null || u === null) return;

    const { gl } = this;
    this.useLit(program);
    gl.uniform1i(u['uHasTangents'] ?? null, mesh.hasTangents ? 1 : 0);
    if (clip !== null) this.bindAnimation(u, batch);

    const lit = options.lit ?? true;
    /* Added light fades in the medium rather than receding into it. See `drawFog.ts`. */
    const fog = fogModeOf(options.fog ?? true, blend && options.additive === true);
    const toneMapped = options.toneMapped ?? true;
    /* A blended batch shows what is behind it — refraction or glass — as a single draw does, and
       counts a material of its own for it by the rule both backends share (`materialChanges.ts`). */
    const refracting = blend && this.bindSeeThrough(u, options);
    const own = ownsMaterial({ opacity, lit, fog, toneMapped, refracting }, this.surfaceFog);
    if (own) this.materials.dirty();
    this.takeMaterial();
    const depthWrite = options.depthWrite ?? true;
    const layer = Math.min(Math.max(Math.round(options.depthLayer ?? 0), 0), MAX_DEPTH_LAYER);

    if (opacity < 1) gl.uniform1f(u['uOpacity'] ?? null, opacity);
    /*
     * **Refraction, and the snapshot it reads is latched at the first draw that asks.**
     *
     * A frame that refracts nothing takes no copy at all, which is what keeps this off the bill of
     * every consumer who never wants glass. The rest of the frame reuses that one copy, so glass
     * does not refract other glass — correct, a pane behind a pane should show the room — and
     * opaque geometry drawn *after* the first pane is missing from what a pane shows. Draw the
     * world, then the glass; `SceneTarget.snapshotColor` carries the same trap `snapshotDepth`
     * documents.
     *
     * **A null snapshot leaves the strength at zero**, so the draw shades as an ordinary
     * translucent one rather than sampling a black texture and painting the pane the colour of a
     * hole. That is the defined state the two-backends rule asks for instead of a silent no-op.
     * The copy is bound above, before the material is counted, because whether it was taken is
     * part of what the count asks.
     */
    if (!lit) gl.uniform1i(u['uLightingEnabled'] ?? null, 0);
    if (fog !== this.surfaceFog) gl.uniform1i(u['uFogEnabled'] ?? null, fog);
    if (!toneMapped) gl.uniform1i(u['uOutputTransform'] ?? null, Math.min(this.passGrade(), 1));

    if (blend) {
      gl.enable(gl.BLEND);
      if (options.additive === true) blendKeeping(gl, gl.SRC_ALPHA, gl.ONE);
      else blendCovering(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      if (!depthWrite) gl.depthMask(false);
    }
    /* The sign follows the compare, which `depthOffsetForLayer` owns — see `drawMesh`, where the
       same call carries the reasoning and the reversed-depth caveat. */
    const offset = depthOffsetForLayer(layer, this.reversedDepth);
    if (layer > 0) {
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(offset.slope, offset.units);
    }

    /* Both sides of a double-sided material, as every mesh path does and WebGPU's pipeline does
       for both: without it a batch's far faces were culled here alone. */
    if (this.materialDoubleSided) gl.disable(gl.CULL_FACE);
    /* A dithered cutout: coverage when this batch is opaque in a multisampled frame, the hard test
       when it is blended. See `cutoutDither.ts`. */
    const cutoutResolve = this.cutoutResolveNow(this.currentMaterial, false);
    const coverage = !blend && cutoutResolve === 'coverage';
    const ditheredBlend = blend && cutoutResolve !== 'hard';
    if (coverage) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (ditheredBlend)
      gl.uniform4fv(u['uCutout'] ?? null, this.cutoutUniform(this.currentMaterial, true));
    const keeps = !blend && this.reflectionKeeps();
    if (keeps) this.reflectionTargets?.on();
    const ownShade = !blend && this.keepsItsShade();
    if (ownShade) blendOwnShade(gl);
    /* An animated batch reads its clocks by instance index, which the culled copy would reorder:
       it is culled whole and never instance by instance. */
    if (culling && clip === null && cullsInstances(count, mesh.indexCount)) {
      batch.drawCulled(gl, data, this.frustum);
    } else {
      batch.draw(gl, count, this.presentedFrameCount);
    }
    if (ownShade) endBlend(gl);
    if (keeps) this.reflectionTargets?.off();
    if (coverage) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (ditheredBlend)
      gl.uniform4fv(u['uCutout'] ?? null, this.cutoutUniform(this.currentMaterial, false));
    if (this.materialDoubleSided) gl.enable(gl.CULL_FACE);

    if (layer > 0) {
      gl.polygonOffset(0, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (blend) {
      if (!depthWrite) gl.depthMask(true);
      endBlend(gl);
    }
    /* Back to the defaults, for the reason the WebGPU twin gives: these are pass state, so a
       value left dirtied here is worn by every draw after this one. */
    if (opacity < 1) gl.uniform1f(u['uOpacity'] ?? null, 1);
    /* The binding is released with the uniform, which is the 2026-08-27 rule: a WebGL2 binding
       outlives its frame, so a snapshot left on unit 14 is held against the next frame's copy. */
    if (refracting) this.unbindSeeThrough(u);
    if (!lit) gl.uniform1i(u['uLightingEnabled'] ?? null, 1);
    if (fog !== this.surfaceFog) gl.uniform1i(u['uFogEnabled'] ?? null, this.surfaceFog);
    if (!toneMapped) gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    if (own) this.materials.dirty();
    this.useFlatProgram();
  }

  /**
   * Bind what a translucent draw shows through it: the frame's copy, refraction's bend and absorption,
   * and glass. Returns whether the copy is bound, and so whether `unbindSeeThrough` owes it back.
   *
   * **A glass draw takes the copy even when it does not bend**, since a pane shows what is behind it
   * either way, and asks for the copy's mip chain, which a frosted pane reads blurred. A null copy
   * leaves both off, so the pane shades as ordinary translucency rather than sampling black.
   *
   * **Refused inside a probe's face or a mirror**, as WebGPU's `takeRefractSnapshot` refuses: the
   * copy is of the frame drawn to the screen, so a pane there would show the wrong picture, and
   * taking it mid-bake is how a probe's next face came to be attached to the scene's framebuffer.
   */
  private bindSeeThrough(
    u: Record<string, WebGLUniformLocation>,
    options: TranslucentMeshOptions,
  ): boolean {
    const { gl } = this;
    const refraction = options.refraction ?? 0;
    const glassy = resolveGlass(options.glass, this.glassScratch);
    if (refraction <= 0 && !glassy) return this.bindSoftDepth(u, options.softDepth ?? 0);
    if (this.probePassActive || this.reflectionPassActive || this.capturePassActive) return false;
    const snapshot = this.sceneTarget?.snapshotColor(false, glassy) ?? null;
    if (snapshot === null) return false;
    gl.activeTexture(gl.TEXTURE0 + REFRACT_SCENE_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, snapshot);
    const glass = this.glassScratch;
    /* Strength, path thickness, transmission, frost: one vector, for the budget the shader states. */
    gl.uniform4f(
      u['uSeeThrough'] ?? null,
      Math.max(refraction, 0),
      options.thicknessM ?? 0,
      glass.transmission,
      glass.frost,
    );
    /* w: this framebuffer's first row is the bottom, so up the screen is up the rows. */
    const tint = options.refractTint ?? WHITE_TINT;
    gl.uniform4f(u['uRefractTint'] ?? null, tint[0] ?? 1, tint[1] ?? 1, tint[2] ?? 1, 1);
    /* The pane's colour; w is the material's light through from behind, which glass never reads. */
    gl.uniform4f(
      u['uGlassTint'] ?? null,
      glass.tint[0] ?? 1,
      glass.tint[1] ?? 1,
      glass.tint[2] ?? 1,
      this.transmission[3] as number,
    );
    return true;
  }

  /** The frame's depth where glass has its colour, for a draw that fades into what is behind it. `unbindSeeThrough` puts it back. */
  private bindSoftDepth(u: Record<string, WebGLUniformLocation>, over: number): boolean {
    if (!(over > 0) || this.frameProjection === null) return false;
    if (this.probePassActive || this.reflectionPassActive || this.capturePassActive) return false;
    const depth = this.sceneTarget?.snapshotDepth(!this.cardDepthTaken) ?? null;
    this.cardDepthTaken = depth !== null;
    if (depth === null) return false;
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + REFRACT_SCENE_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, depth);
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
    gl.uniform4f(u['uSeeThrough'] ?? null, -over, 1 / width, 0, 1 / height);
    mat4.invert(this.cardInverseProjection, this.frameProjection);
    const inverse = this.cardInverseProjection;
    gl.uniform4f(
      u['uRefractTint'] ?? null,
      inverse[10] ?? 0,
      inverse[14] ?? 0,
      inverse[11] ?? 0,
      inverse[15] ?? 1,
    );
    return true;
  }

  /** `uGlassTint` as the current material leaves it. See `transmission`. */
  private writeTransmission(u: Record<string, WebGLUniformLocation>): void {
    const t = this.transmission;
    this.gl.uniform4f(u['uGlassTint'] ?? null, t[0] ?? -1, t[1] ?? -1, t[2] ?? -1, t[3] ?? 0);
  }

  /** What of `SURFACE_PARTS` a blended draw has beside its material: what is seen through it, and its weight in a replay. */
  private partsOfBlended(options: TranslucentMeshOptions): number {
    const seenThrough =
      (options.refraction ?? 0) > 0 ||
      (options.softDepth ?? 0) > 0 ||
      resolveGlass(options.glass, this.glassScratch);
    return (
      (seenThrough ? PART.SURFACE_GLASS : 0) | (this.oitWeight !== 0 ? PART.SURFACE_EXTRAS : 0)
    );
  }

  /** Put back what `bindSeeThrough` bound: the binding outlives its frame (the 2026-08-27 rule). */
  private unbindSeeThrough(u: Record<string, WebGLUniformLocation>): void {
    const { gl } = this;
    gl.uniform4f(u['uSeeThrough'] ?? null, 0, 0, 0, 0);
    /* The material's light through, over the pane's tint: transmission.ts. */
    this.writeTransmission(u);
    gl.activeTexture(gl.TEXTURE0 + REFRACT_SCENE_TEXTURE_UNIT);
    /* The overlay's atlas or the material's mirror, where one is held: each shares the unit. */
    gl.bindTexture(gl.TEXTURE_2D, this.overlayTexture ?? this.mirrorTexture ?? this.emptyTexture2D);
  }

  disposeMesh(mesh: Mesh): void {
    this.releaseRun();
    /*
     * Nothing to release when the context is gone: it took every buffer and VAO with it,
     * and asking the *new* context to delete the old one's objects is an
     * INVALID_OPERATION per object. A consumer tearing a level down after a context loss
     * therefore produced one error per mesh, which is noise burying whatever caused the
     * loss — the same shape as the framebuffer checks, on the way out instead of in.
     */
    if (this.contextLost) return;
    mesh.dispose(this.gl);
  }

  /**
   * Release a resource this renderer created, for every kind that needs the context back.
   *
   * **Reported from outside, and it was a real leak.** `disposeMesh` and
   * `disposeSurfaceTexture` existed and nothing else did, so eight other kinds of resource
   * were handed out with no way to release them: each one's own `dispose` takes the
   * `WebGL2RenderingContext`, which this package deliberately never exposes. The engine's own
   * demos could call them because they hold their own `gl` from creating the canvas; nobody
   * outside could. It costs nothing when a consumer tears the whole renderer down, since
   * releasing the context takes the programs and buffers with it, and it costs a program per
   * rebuild for anyone who swaps weather or scenery without rebuilding the renderer. That is
   * the ordinary case for a scene that changes, and the consumer who reported it was leaking
   * one per scenario switch and living with it.
   *
   * Each guards on a lost context for the same reason `disposeMesh` does: the old context took
   * its objects with it, and asking the new one to delete them is an INVALID_OPERATION apiece,
   * which buries whatever caused the loss under a page of noise.
   */
  disposePlumes(plumes: PlumeRenderer): void {
    this.releaseRun();
    if (this.contextLost) return;
    plumes.dispose(this.gl);
  }

  /** Release a wind streak lattice. See `disposePlumes`. */
  disposeWindStreaks(streaks: WindStreakRenderer): void {
    this.releaseRun();
    if (this.contextLost) return;
    streaks.dispose(this.gl);
  }

  /** Release a flock. See `disposePlumes`. */
  disposeFlock(flock: FlockRenderer): void {
    this.releaseRun();
    if (this.contextLost) return;
    flock.dispose(this.gl);
  }

  /** Release an instanced batch made by `createScatter`. See `disposePlumes`. */
  disposeScatter(scatter: InstancedMesh): void {
    this.releaseRun();
    if (this.contextLost) return;
    scatter.dispose(this.gl);
  }

  /** Release a particle batch. See `disposePlumes`. */
  disposeParticles(particles: ParticleBatch): void {
    this.releaseRun();
    if (this.contextLost) return;
    particles.dispose(this.gl);
  }

  /** Release a bolt batch. See `disposePlumes`. */
  disposeBolts(bolts: BoltBatch): void {
    this.releaseRun();
    if (this.contextLost) return;
    bolts.dispose(this.gl);
  }

  /** Release a line batch. See `disposePlumes`. */
  disposeLines(lines: LineBatch): void {
    this.releaseRun();
    if (this.contextLost) return;
    lines.dispose(this.gl);
  }

  /** Release a water renderer. See `disposePlumes`. */
  disposeWater(water: WaterRenderer): void {
    this.releaseRun();
    if (this.contextLost) return;
    water.dispose(this.gl);
  }

  /** Release a caustics renderer. See `disposePlumes`. */
  disposeCaustics(caustics: CausticsRenderer): void {
    this.releaseRun();
    if (this.contextLost) return;
    caustics.dispose(this.gl);
  }

  createPlumes(plumes: readonly PlumePlacement[], options: PlumeOptions): PlumeRenderer {
    this.releaseRun();
    return new PlumeRenderer(this.gl, plumes, options, this.quality.plumeNoiseOctaves);
  }

  createWindStreaks(options: WindStreakOptions = {}): WindStreakRenderer {
    this.releaseRun();
    return new WindStreakRenderer(this.gl, options);
  }

  /** Draw after the opaque scene: streaks are blended and write no depth. */
  drawWindStreaks(
    streaks: WindStreakRenderer,
    camera: Camera,
    wind: WindField,
    timeSeconds: number,
    tint: Vec3,
    env: Environment,
  ): void {
    this.releaseRun();
    this.scatterSkin();
    // The engine decides, not the caller: every pass already knows where the
    // waterline is, and leaving it to each call site is how one of them ends up
    // raining dust into the sea.
    const surface = env.underwater?.surfaceY;
    const submerged =
      surface !== undefined && (camera.position[1] ?? 0) < surface + this.waveOver.height;
    if (
      streaks.draw(
        this.gl,
        this.frameViewFor(camera),
        wind,
        timeSeconds,
        tint,
        submerged,
        this.passGrade(),
        this.passGradeExposure(),
      )
    ) {
      this.windStreakBudget.ask();
    }
  }

  /**
   * A 3D text object: one string, drawn as instanced glyph cubes over the
   * scene. Create one per message slot and reuse it — `setText` is a no-op when
   * the string has not changed.
   */
  createText(): TextRenderer {
    this.releaseRun();
    return new TextRenderer(this.gl);
  }

  /** Lay a string out. A no-op when it is the string already laid out. */
  setText(text: TextRenderer, content: string): void {
    this.releaseRun();
    text.setText(content);
  }

  /** A solid rectangle of cells, for a keycap or a backing plate. See `TextLayout.setPlate`. */
  setPlate(text: TextRenderer, widthCells: number, heightCells: number, bottomCell: number): void {
    this.releaseRun();
    text.setPlate(widthCells, heightCells, bottomCell);
  }

  /**
   * Draw a laid-out string over the scene.
   *
   * The viewport is the caller's rather than this renderer's: an overlay is positioned in
   * whatever box the caller lays out in, and the game's own card is not always the canvas.
   */
  drawText(
    text: TextRenderer,
    viewportWidth: number,
    viewportHeight: number,
    originX: number,
    originY: number,
    style: TextStyle,
    timeSec: number,
  ): void {
    this.releaseRun();
    this.scatterSkin();
    if (
      text.draw(
        viewportWidth,
        viewportHeight,
        originX,
        originY,
        style,
        timeSec,
        interfaceGrade(this.passGrade()),
        1,
      )
    ) {
      this.textBudget.ask();
    }
  }

  /**
   * The cell size to draw a bitmap glyph at so every cell covers whole device pixels.
   *
   * **The caller snaps, and then measures and draws with the one number.** 4.1.4 applied this
   * inside `drawText` instead, where `textWidthPx` could not see it — it takes no viewport and so
   * cannot know the ratio — and every consumer went on laying out against the cell it asked for
   * while the engine drew a smaller one. A centred line, a right-aligned column and a line fitted
   * to a box broke together. Snapped here, the arithmetic and the picture cannot disagree.
   *
   * **It is on the renderer because only the renderer knows the second number.** `viewportWidth`
   * is the caller's, and it already passes it to `drawText`; the drawing buffer is not on the
   * shared surface and a game's text layout is a pure function over CSS pixels, so reaching it
   * meant threading a canvas through an interface layer to a value the renderer was holding.
   *
   * The decision itself stays in `textLayout.ts` and only this binding is per backend, which is
   * the 2026-08-13 rule: a cell already whole comes back untouched, and the snap is downward so a
   * line fitted to a box can only leave a gap rather than overflow it.
   */
  snapTextCellSize(cellSize: number, viewportWidth: number): number {
    return deviceSnappedCellSize(cellSize, viewportWidth, this.gl.drawingBufferWidth);
  }

  /** Width of the string this handle currently holds, in pixels at a given cell size. */
  textWidth(text: TextRenderer, cellSize: number): number {
    return text.widthPx(cellSize);
  }

  disposeText(text: TextRenderer): void {
    this.releaseRun();
    text.dispose();
  }

  /**
   * A text label from an SDF font. Opt-in: a consumer that never calls this pays nothing,
   * which is what keeps `pixelFont.ts`'s no-asset promise true for everybody else.
   */
  createSdfText(): SdfTextRenderer {
    this.releaseRun();
    return new SdfTextRenderer(this.gl);
  }

  /**
   * Lay a string out against a font, and retain the atlas `drawSdfText` will sample.
   *
   * The engine fetches nothing: `font` was parsed from a metrics document the caller already
   * had, and `atlas` is a `SurfaceTexture` the caller already uploaded. A no-op, and no
   * re-upload, when neither the text nor the style moved since the last call.
   */
  setSdfText(
    handle: SdfTextRenderer,
    font: SdfFont,
    atlas: SurfaceTexture,
    content: string,
    style: SdfTextStyle,
  ): void {
    this.releaseRun();
    handle.setText(font, atlas, content, style);
  }

  /**
   * Draw a laid-out SDF string into the scene, at `model`.
   *
   * Takes no camera: it draws against the view-projection `bindMeshPass` captured for the
   * frame, the same one `drawMesh` uses, so a caller positions text with a model matrix
   * alone — `billboardMatrixY` for a label that faces the camera, a surface's own matrix for
   * one painted flush against it. A no-op before the first `bindMeshPass` of a session, same
   * as every other pass that reads `frameViewProj`.
   *
   * **Puts `SURFACE_TEXTURE_UNIT` back the way it found it.** The atlas binds through
   * `SDF_TEXT_TEXTURE_UNIT`, which is that same unit — see the constant's own comment for
   * why that is safe — so once the glyphs are drawn this rebinds whatever `drawMesh`'s
   * material state currently says should be there. Without it, a `drawMesh` call *after*
   * this one would go on sampling unit 15 as its albedo and find the glyph atlas sitting on
   * it instead of its own texture. Skipped when nothing was actually drawn, since only a
   * real draw call touches the unit in the first place.
   */
  /**
   * The grade a pass applies to what it draws into the target open now, and the exposure it
   * applies it at. The decision is `passGrade.ts`'s, for both backends; this only gathers the
   * state it is taken from.
   *
   * **Only where that pass is genuinely the last one to touch the frame.** With a scene target
   * the resolve grades, so a pass that graded as well would be applying a curve to its own
   * output, and grading early throws away the range a float target exists to keep. With
   * `screenEffects` off there is no resolve at all and every pass writes straight to the canvas,
   * so each one has to grade itself or the frame comes out half converted: linear values in an
   * eight-bit buffer read as display values, which is a saturated, clipped version of the colour
   * the caller asked for rather than a slightly different one. A probe's face or a capture is
   * never graded, and past the present every pass grades itself, composite or not.
   *
   * One pair of accessors rather than the expression written out at each site, because that is
   * how the mesh pass and the particle pass came to disagree in the first place: the mesh pass
   * gated, and the particle pass uploaded the transform unconditionally to a stage that did not
   * yet declare it.
   */
  private passGrade(): number {
    const storing = this.probePassActive || this.capturePassActive;
    const transform = this.quality.outputTransform;
    return passGradeCode(storing, this.framePresented, this.resolveGrades(), transform);
  }

  private passGradeExposure(): number {
    const storing = this.probePassActive || this.capturePassActive;
    return passGradeExposure(storing, this.framePresented, this.resolveGrades(), this.exposure);
  }

  /** Whether the frame's resolve applies the transform, so the passes before it draw linear. */
  private resolveGrades(): boolean {
    return this.sceneTarget !== null && this.quality.hdrScene;
  }

  /**
   * A clear colour as the target open now takes it: graded as a pass would grade it, so a colour
   * handed to the renderer is linear wherever it lands — the clear too, which the resolve grades
   * with everything else under `hdrScene`. See `gradeColor.ts`. Into one scratch, read at once.
   */
  private clearOf(color: Readonly<Vec3>): Vec3 {
    return gradeColorInto(this.passGrade(), this.passGradeExposure(), color, this.gradedClear);
  }

  drawSdfText(handle: SdfTextRenderer, model: Float32Array, color: Vec3, opacity: number): void {
    this.releaseRun();
    this.scatterSkin();
    if (this.contextLost) return;
    const viewProj = this.frameViewProj;
    if (viewProj === null) return;
    /* Geometry, so the remapped matrix: `frameViewProj` itself stays raw for the motion blur. */
    if (
      handle.draw(
        this.sceneMatrix(viewProj),
        model,
        color,
        opacity,
        this.passGrade(),
        this.passGradeExposure(),
      )
    ) {
      this.sdfTextBudget.ask();
      this.restoreSurfaceTextureUnit();
    }
  }

  /** Release an SDF text label. Takes no context; see `disposeText`. */
  disposeSdfText(handle: SdfTextRenderer): void {
    this.releaseRun();
    handle.dispose();
  }

  createFlock(count: number): FlockRenderer {
    this.releaseRun();
    return new FlockRenderer(this.gl, count);
  }

  drawFlock(
    flock: FlockRenderer,
    camera: Camera,
    timeSeconds: number,
    params: FlockParams,
    tint: Vec3,
    windX = 0,
    windZ = 0,
  ): void {
    this.releaseRun();
    this.flockBudget.ask();
    flock.draw(
      this.gl,
      this.frameViewFor(camera),
      timeSeconds,
      params,
      tint,
      windX,
      windZ,
      this.passGrade(),
      this.passGradeExposure(),
    );
  }

  /**
   * Build a scatter batch and fill it. Takes the data rather than handing back
   * something the caller has to upload, because uploading needs the GL context
   * and that never leaves this directory (AGENTS.md).
   */
  createScatter(base: MeshData, data: InstanceData): InstancedMesh {
    this.releaseRun();
    const mesh = new InstancedMesh(this.gl, base, data.capacity);
    mesh.upload(this.gl, data);
    return mesh;
  }

  /**
   * Push changed instances to the GPU.
   *
   * Only for batches that *move*. Foliage is placed once at generation and never
   * touched again, so `createScatter` uploads it and `drawScatter` deliberately does
   * not — a per-frame upload of every blade of grass in the world would be pure waste.
   *
   * A live particle system is the other case, and it was silently broken: the drift
   * plume's grains were drawn from the positions they happened to hold at boot, because
   * nothing ever re-uploaded them. Only the *count* animated, so a drift threw a
   * growing pile of stationary grit instead of a spray. Explicit rather than automatic,
   * so the cost stays visible at the call site that needs it.
   */
  uploadScatter(scatter: InstancedMesh, data: InstanceData): void {
    this.releaseRun();
    scatter.upload(this.gl, data);
  }

  /**
   * Build a particle material: one program, one VAO, one draw call per pool.
   *
   * A material rather than a renderer, and the distinction is the reason this
   * exists at all. Particles used to be drawn through `drawScatter` — the foliage
   * material — which is opaque, lit like a leaf and has no opacity channel, so
   * every effect in the game that emitted particles rendered as small solid cubes
   * that turned black instead of fading. The fix is not a tuning pass on the
   * emitters; it is a material that knows what a particle is.
   */
  createParticles(capacity: number, options: ParticleBatchOptions): ParticleBatch {
    this.releaseRun();
    return new ParticleBatch(this.gl, capacity, options);
  }

  /**
   * Particles a caller's own compute wrote: WebGPU's alone, since this backend has no compute stage
   * to have written them (`computeSupported`). Said once, and nothing is drawn.
   */
  drawDeviceParticles(
    _batch: ParticleBatch,
    _particles: DeviceParticles,
    _camera: Camera,
    _env: Environment,
    _timeSeconds: number,
  ): void {
    this.releaseRun();
    if (this.warnedDeviceParticles) return;
    this.warnedDeviceParticles = true;
    console.warn(
      'Renderer: drawDeviceParticles draws particles a compute shader wrote, and WebGL2 has no ' +
        'compute stage, so nothing is drawn. Check `computeSupported`, and draw a pool with ' +
        '`drawParticles` where it is false.',
    );
  }

  /** Said once: see `drawDeviceParticles`. */
  private warnedDeviceParticles = false;

  /**
   * Draw a live particle pool.
   *
   * Uploads and draws together, unlike the scatter path where the two are
   * deliberately separate: a particle pool's data changes *every* frame without
   * exception, so leaving the upload to the caller only creates the opportunity to
   * forget it — which is exactly what happened to the skate sparks, drawn for a
   * whole milestone from a buffer nothing had ever written.
   */
  drawParticles(
    batch: ParticleBatch,
    data: ParticleInstances,
    camera: Camera,
    env: Environment,
    timeSeconds: number,
  ): void {
    this.releaseRun();
    this.scatterSkin();
    if (data.count === 0) return;
    const { gl } = this;
    const u = batch.uniforms;
    gl.useProgram(batch.program);
    batch.upload(gl, data, camera.position);
    batch.bindMaterial(gl);
    if (fadesAsCard(batch.material)) this.bindCardFades(batch, camera);
    this.bindSunFor(u, env);
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, this.viewProjFor(camera));
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    gl.uniform1f(u['uTime'] ?? null, timeSeconds);
    gl.uniform3fv(u['uDirectionalDir'] ?? null, env.directionalDir);
    gl.uniform3fv(u['uDirectionalColor'] ?? null, env.directionalColor);
    /* Gated, unlike the line this replaces. That one predates the particle fragment declaring
       the uniform at all, so it was a write to a location that did not exist; now that the
       stage grades itself it has to obey the same "only where this pass is last" rule the mesh
       pass does, or a scene with a composite grades its particles twice. */
    gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    gl.uniform1f(u['uOutputExposure'] ?? null, this.passGradeExposure());
    const sides = u['uSides[0]'];
    if (sides !== undefined) {
      sidesOfAmbient(this.ambientSH, env.ambient, this.ambientSides);
      gl.uniform4fv(sides, this.ambientSides);
    }
    gl.uniform1i(u['uNoiseOctaves'] ?? null, this.quality.plumeNoiseOctaves);
    /*
     * The same point lights the world is lit by. Smoke that ignored them was the
     * single biggest tell: a drift beside a brazier threw grey grit at night.
     */
    bindPointLights(gl, u, env, this.quality.pointLightFalloff);
    bindAtmosphere(gl, u, env, this.mediumHeight(camera), this.waterHere);
    if (this.materialDoubleSided) gl.disable(gl.CULL_FACE);
    batch.drawTo(gl, data.count);
    if (this.materialDoubleSided) gl.enable(gl.CULL_FACE);
  }

  /**
   * A card's two fades, a sprite's or a puff of smoke's, and the depth copy the soft one reads. The copy is the frame's opaque
   * depth, so it is taken only in the frame's own picture: in a mirror or a probe's face it would
   * be another view's, and the edge stays hard there. Without a scene target there is no copy at
   * all, and the renderer says so once rather than drawing a hard edge that was asked to be soft.
   */
  private bindCardFades(batch: ParticleBatch, camera: Camera): void {
    const { gl } = this;
    const u = batch.uniforms;
    const scene = this.sceneTarget;
    let depth: WebGLTexture | null = null;
    if (
      batch.softDepth > 0 &&
      !this.reflectionPassActive &&
      !this.probePassActive &&
      !this.capturePassActive
    ) {
      depth = scene?.snapshotDepth(!this.cardDepthTaken) ?? null;
      this.cardDepthTaken = depth !== null;
      if (depth === null && !this.warnedCardDepth) {
        this.warnedCardDepth = true;
        console.warn(
          `WebGL2: a '${batch.material}' asked for a soft edge, which reads a copy of the frame's depth, and ` +
            'this profile keeps none — screenEffects is off, or the driver refused the copy. The ' +
            'edge is hard.',
        );
      }
    }
    gl.activeTexture(gl.TEXTURE0 + PARTICLE_DEPTH_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, depth ?? this.emptyTexture2D);
    gl.uniform1i(u['uDepth'] ?? null, PARTICLE_DEPTH_UNIT);
    gl.uniform4f(u['uFade'] ?? null, batch.softDepth, batch.cameraFade, depth === null ? 0 : 1, 0);
    mat4.invert(this.cardInverseProjection, camera.projection);
    const inverse = this.cardInverseProjection;
    gl.uniform4f(
      u['uDepthToViewZ'] ?? null,
      inverse[10] ?? 0,
      inverse[14] ?? 0,
      inverse[11] ?? 0,
      inverse[15] ?? 1,
    );
    gl.uniform2f(
      u['uViewport'] ?? null,
      scene?.frameWidth ?? gl.drawingBufferWidth,
      scene?.frameHeight ?? gl.drawingBufferHeight,
    );
  }

  /** What keeps the weather off, as the last `'shelter'` pass drew it. */
  private readonly shelter = createShelter();
  private readonly fallingNumbers = createFallingNumbers();
  /** Made when something first falls. */
  private falling: FallingRenderer | null = null;

  /**
   * Draw what is falling, and where it lands. After the opaque world and the sky, among what blends. See `Precipitation`.
   */
  drawPrecipitation(what: Precipitation, camera: Camera, env: Environment): void {
    this.releaseRun();
    this.scatterSkin();
    if (this.contextLost) return;
    const { gl } = this;
    const height = this.sceneTarget?.frameHeight ?? gl.drawingBufferHeight;
    const numbers = what.resolve(camera, height, this.shelter, this.fallingNumbers);
    if (numbers.pieces === 0 && numbers.splashes === 0) return;
    const falling = (this.falling ??= new FallingRenderer(gl));
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    blendCovering(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.drawFallingWith(falling, falling.falls, numbers.falls, numbers.pieces, what, camera, env);
    this.drawFallingWith(
      falling,
      falling.lands,
      numbers.lands,
      numbers.splashes,
      what,
      camera,
      env,
    );
    endBlend(gl);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
  }

  private drawFallingWith(
    falling: FallingRenderer,
    of: FallingProgram,
    own: Readonly<Record<string, Float32Array>>,
    count: number,
    what: Precipitation,
    camera: Camera,
    env: Environment,
  ): void {
    if (count === 0) return;
    this.fallingBudget.ask();
    const { gl } = this;
    const u = of.uniforms;
    gl.useProgram(of.program);
    falling.bind(gl, of, own, this.fallingNumbers.both, what.cover, PARTICLE_SPRITE_UNIT);
    this.bindSunFor(u, env);
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, this.viewProjFor(camera));
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    gl.uniform3fv(u['uDirectionalDir'] ?? null, env.directionalDir);
    gl.uniform3fv(u['uDirectionalColor'] ?? null, env.directionalColor);
    gl.uniform3fv(u['uAmbient'] ?? null, env.ambient);
    gl.uniform3fv(u['uAmbientGround'] ?? null, env.ambientGround ?? env.ambient);
    gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    gl.uniform1f(u['uOutputExposure'] ?? null, this.passGradeExposure());
    bindPointLights(gl, u, env, this.quality.pointLightFalloff);
    bindAtmosphere(gl, u, env, this.mediumHeight(camera), this.waterHere);
    falling.draw(gl, count);
  }

  /** Build a batch for electrical arcs. `capacity` is in segments, not arcs. */
  createBolts(segmentCapacity: number, label = 'bolts'): BoltBatch {
    this.releaseRun();
    return new BoltBatch(this.gl, segmentCapacity, label);
  }

  /**
   * Draw a pool of arcs.
   *
   * `widthM` is the filament's own half-width and `minWidthPerMetre` the floor that
   * keeps a distant arc above a pixel — under one, a bright thin line does not fade,
   * it strobes as the rasteriser catches it on some frames and not others.
   */
  drawBolts(
    batch: BoltBatch,
    data: BoltSegments,
    camera: Camera,
    env: Environment,
    timeSeconds: number,
    core: Vec3,
    edge: Vec3,
    widthM: number,
    coreGain: number,
    minWidthPerMetre = 0.004,
  ): void {
    this.releaseRun();
    this.scatterSkin();
    if (data.count === 0) return;
    const { gl } = this;
    const u = batch.uniforms;
    const count = batch.upload(gl, data);
    if (count === 0) return;
    this.boltBudget.ask();
    gl.useProgram(batch.program);
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, this.viewProjFor(camera));
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    gl.uniform1f(u['uTime'] ?? null, timeSeconds);
    gl.uniform1f(u['uWidth'] ?? null, widthM);
    gl.uniform1f(u['uMinWidthPerMetre'] ?? null, minWidthPerMetre);
    gl.uniform3fv(u['uCoreColor'] ?? null, core);
    gl.uniform3fv(u['uEdgeColor'] ?? null, edge);
    gl.uniform1f(u['uCoreGain'] ?? null, coreGain);
    gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    gl.uniform1f(u['uOutputExposure'] ?? null, this.passGradeExposure());
    bindAtmosphere(gl, u, env, this.mediumHeight(camera), this.waterHere);
    batch.drawTo(gl, count);
  }

  /**
   * A polyline with a real width, for anything that is a stroke rather than a surface.
   *
   * Separate from `drawBolts` rather than a flag on it. The two share a vertex expansion
   * and nothing else: an arc is additive, unlit, unfogged and jittered along its own path,
   * a line is a flat fogged colour with a clean edge. A `jitter: 0` argument meaning
   * "actually draw a line" would be a noun lying about what it draws, which `AGENTS.md`
   * rules out for good reasons.
   *
   * There is no portable alternative. WebGL2 clamps `lineWidth` to one pixel on nearly
   * every driver and WebGPU has no line width at all, so a wide line is a triangle
   * everywhere or it is nowhere.
   *
   * **A handle holds one polyline's geometry for the frame it is drawn in.** Drawing it more
   * than once in a frame is fine — three widths of one shape is exactly that, and costs nothing
   * beyond the re-upload — because the data underneath does not change between those calls.
   * *Changing* what it holds and drawing it more than once in the same frame is not fine: on
   * WebGPU, `queue.writeBuffer` does not interleave with a pass's already-recorded draw
   * commands, so every draw against this handle in a frame reads whichever write landed last by
   * the time the frame submits, not the content that was current when each call was made.
   * WebGL2 draws immediately on each call and happens to give the answer a caller expects, so
   * the two backends disagree silently rather than loudly. A caller drawing several polylines
   * whose geometry differs within one frame needs one handle each, not one handle reused.
   */
  createLines(segmentCapacity: number, label = 'lines'): LineBatch {
    this.releaseRun();
    return new LineBatch(this.gl, segmentCapacity, label);
  }

  /** What a draw's stroke resolves to, refilled per draw. */
  private readonly lineStroke = createResolvedStroke();

  /**
   * Draw a polyline.
   *
   * `widthM` is the stroke's own half-width and `minWidthPerMetre` the floor that keeps a
   * distant line above a pixel — under one, a thin line does not fade, it strobes as the
   * rasteriser catches it on some frames and not others. `softness` widens the antialiased
   * edge inward, as a fraction of the half-width; zero is a clean edge.
   *
   * **Segments that follow one another are one stroke** (`lineStroke.ts`): its corners are joined, its
   * ends are as `stroke.cap` says, and where it overlaps itself each pixel is still covered once, so a
   * translucent line is one colour along its length.
   */
  drawLines(
    lines: LineBatch,
    data: LineSegments,
    model: ReadonlyMat4,
    camera: Camera,
    env: Environment,
    color: Vec3,
    widthM: number,
    opacity: number,
    softness = 0,
    minWidthPerMetre = 0,
    additive = false,
    stroke: LineStroke = PLAIN_STROKE,
  ): void {
    this.releaseRun();
    /* Rain handed over as lines: drawn as rain. See `LineSegments.falls`. */
    if (data.falls !== undefined) {
      this.drawPrecipitation(data.falls.take(color, widthM, opacity), camera, env);
      return;
    }
    this.scatterSkin();
    if (data.count === 0) return;
    const { gl } = this;
    const u = lines.uniforms;
    const count = lines.take(data);
    if (count === 0) return;
    this.lineBudget.ask();
    const listed = resolveStroke(
      lines.texels,
      stroke,
      model,
      camera.position,
      widthM,
      minWidthPerMetre,
      opacity < 1 || softness > 0 || additive,
      this.presentedFrameCount,
      this.lineStroke,
    );
    const rect = viewportOf(gl);
    resolveSight(
      camera.view,
      camera.projection,
      rect[0] as number,
      rect[1] as number,
      rect[2] as number,
      rect[3] as number,
      false,
      this.lineStroke,
    );
    gl.useProgram(lines.program);
    lines.bind(gl, listed);
    gl.uniform4fv(u['uStyle'] ?? null, this.lineStroke.style);
    gl.uniform4fv(u['uNormal'] ?? null, this.lineStroke.normal);
    gl.uniform3fv(u['uSight'] ?? null, this.lineStroke.sight);
    gl.uniform3fv(u['uSightX'] ?? null, this.lineStroke.sightX);
    gl.uniform3fv(u['uSightY'] ?? null, this.lineStroke.sightY);
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, this.viewProjFor(camera));
    gl.uniformMatrix4fv(u['uModel'] ?? null, false, model);
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    gl.uniform1f(u['uWidth'] ?? null, widthM);
    gl.uniform1f(u['uMinWidthPerMetre'] ?? null, minWidthPerMetre);
    gl.uniform3fv(u['uColor'] ?? null, color);
    gl.uniform1f(u['uOpacity'] ?? null, opacity);
    gl.uniform1f(u['uSoftness'] ?? null, softness);
    gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    gl.uniform1f(u['uOutputExposure'] ?? null, this.passGradeExposure());
    bindAtmosphere(gl, u, env, this.mediumHeight(camera), this.waterHere);
    lines.drawTo(gl, count, additive);
  }

  /**
   * Draw a scatter batch. Wind arrives as a value rather than being sampled
   * here: every system in the world must answer to the same gust, and a
   * renderer that sampled its own would be a second wind by definition.
   *
   * **It binds no point lights, and that is a rule about what may be instanced rather than a
   * performance note.** A field of grass shaded by ten lamps is a cost nobody wanted, so this
   * material answers to the sun and the ambient alone. The consequence is invisible from the
   * call site and a consumer has to know it: anything a lamp in the scene is meant to reach has
   * to be merged into a mesh instead. Choosing wrongly is not slow, it is unlit. Reported from
   * outside, where it had become a rule written on a consumer's own wrapper.
   */
  drawScatter(
    scatter: InstancedMesh,
    data: InstanceData,
    camera: Camera,
    env: Environment,
    windX: number,
    windZ: number,
    windGust: number,
    timeSeconds: number,
    /**
     * Recent presses, from a `TrampleField`, or null for foliage nothing walks
     * through. Four floats per slot: world position and how pressed.
     */
    trample: Float32Array | null = null,
  ): void {
    this.releaseRun();
    if (data.count === 0) return;
    const { gl } = this;
    const u = this.scatterUniforms;
    gl.useProgram(this.scatterProgram);
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, this.viewProjFor(camera));
    this.bindScatterDeform(u, windX, windZ, windGust, timeSeconds, trample);
    this.bindSunFor(u, env);

    gl.uniform3fv(u['uDirectionalDir'] ?? null, env.directionalDir);
    gl.uniform3fv(u['uDirectionalColor'] ?? null, env.directionalColor);
    gl.uniform3fv(u['uAmbient'] ?? null, env.ambient);
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    gl.uniform1f(u['uOutputExposure'] ?? null, this.passGradeExposure());
    bindAtmosphere(gl, u, env, this.mediumHeight(camera), this.waterHere);

    gl.uniform1f(u['uSnow'] ?? null, Math.min(1, Math.max(0, env.snow ?? 0)));
    // Foliage is thin and seen from both faces; culling it loses half of it.
    gl.disable(gl.CULL_FACE);
    scatter.draw(gl, data.count);
    gl.enable(gl.CULL_FACE);
  }

  /**
   * Upload the instance transform's inputs — the shared half of the scatter material.
   *
   * One function for both scatter programs, so the picture and its shadow are bent
   * and pressed by identical numbers. Splitting these into two call sites is how the
   * two poses drift apart by a tuning constant nobody remembers changing twice.
   */
  private bindScatterDeform(
    u: Record<string, WebGLUniformLocation>,
    windX: number,
    windZ: number,
    windGust: number,
    timeSeconds: number,
    trample: Float32Array | null,
  ): void {
    const { gl } = this;
    /* Chosen in `scatterDeform.ts` so both backends bend the same grass. */
    const d = resolveScatterDeform(windX, windZ, windGust, timeSeconds, trample, this.deform);
    this.uploadWind(u, d);
    gl.uniform4fv(u['uTrample'] ?? null, d.trample);
    gl.uniform1f(u['uTrampleRadius'] ?? null, d.trampleRadius);
    gl.uniform1f(u['uTrampleDepth'] ?? null, d.trampleDepth);
  }

  /** Refilled per call rather than allocated; see `createScatterDeform`. */
  private readonly deform = createScatterDeform();

  /**
   * The frame's wind, as the mesh and depth programs read it.
   *
   * **A second target from `deform` above, and one conversion between them.** The scatter batch
   * takes its wind as arguments to its own draw call, which predates this, so the two cannot share
   * a target without changing that signature. What they do share is `resolveScatterDeform`, which
   * is where every number that matters is decided — a normalised direction, metres of bend from a
   * speed, a gust amplitude and a scaled clock. `scatterDeform.ts` says why that has to be one
   * function: a copy of any of those conversions drifts, and a field of grass then leans
   * differently from the canopy above it.
   *
   * **What this does not defend against** is a consumer calling `setWind` with one gust and
   * `drawScatter` with another. That is the same hazard `drawFlock` already carries, and the
   * answer is the one AGENTS.md gives: sample the field once a frame and pass it down.
   */
  private readonly frameWind = createScatterDeform();

  /**
   * The five wind uniforms, uploaded through one function wherever they are read.
   *
   * Separate from the trample array beside it because the mesh programs want the wind and have no
   * concept of something having walked through them.
   */
  private uploadWind(u: Record<string, WebGLUniformLocation | null>, d: ScatterDeform): void {
    const { gl } = this;
    gl.uniform2fv(u['uWindDirection'] ?? null, d.direction);
    gl.uniform1f(u['uWindSpeed'] ?? null, d.bend);
    gl.uniform1f(u['uWindGust'] ?? null, d.gust);
    gl.uniform1f(u['uWindTime'] ?? null, d.time);
    gl.uniform2fv(u['uWindSpatialPhase'] ?? null, d.spatialPhase);
    gl.uniform4fv(u['uWindPlaces[0]'] ?? u['uWindPlaces'] ?? null, this.windPlaces);
  }

  /**
   * The frame's wind, sampled once by the caller and handed down.
   *
   * Every mesh carrying a per-vertex channel bends to this, in the colour pass and in the depth
   * pass, so a canopy and its own shadow move together. A caller that never calls it gets a still
   * world, which is exactly what every scene drew before the channel existed.
   */
  setWind(windX: number, windZ: number, windGust: number, timeSeconds: number): void {
    this.releaseRun();
    resolveScatterDeform(windX, windZ, windGust, timeSeconds, null, this.frameWind);
  }

  /** What the frame's wind is at a place: see `WindPlaces`. Read as it is when something is drawn, so `follow` once a frame is enough. */
  private windPlaces: Float32Array = NO_WIND_PLACES;

  /** From here on what sways stands in the lee of these and has their gusts go over it; null for the same wind everywhere. */
  setWindPlaces(places: WindPlaces | null): void {
    this.releaseRun();
    this.windPlaces = places?.packed ?? NO_WIND_PLACES;
  }

  /** The point-shadow set, chosen by the pool and bound below. Refilled, never allocated. */
  private readonly resolvedPointShadows = createResolvedPointShadows(MAX_POINT_LIGHTS);

  /**
   * The lamps' maps on their unit, for one program: one array texture, a layer a light. Which layer is whose, and how present
   * it is, is in the block (`openLights`).
   *
   * **It was twelve cubemaps on twelve units**, which is where eleven of WebGL2's sixteen guaranteed units came back from.
   */
  private bindPointShadows(
    uniforms: Record<string, WebGLUniformLocation>,
    firstUnit: number,
  ): void {
    const pool = this.pointShadows;
    if (pool === null) return;
    const { gl } = this;

    gl.activeTexture(gl.TEXTURE0 + firstUnit);
    /*
     * Never `null`: an unbound sampler reads undefined, see `emptyTexture.ts` — a descriptor for
     * a texture that does not exist page-faulted an RDNA4 card and wedged the device. The
     * stand-in is a one-texel array for the frames before a world has sized the real one.
     */
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pointShadowArray?.texture ?? this.emptyTexture2DArray);
    gl.uniform1i(uniforms[POINT_SHADOW_SAMPLER] ?? null, firstUnit);
    /* What the lamps keep through glass: the one-texel stand-in, read as none, until glass casts. */
    gl.activeTexture(gl.TEXTURE0 + POINT_GLASS_TINT_TEXTURE_UNIT);
    gl.bindTexture(
      gl.TEXTURE_2D_ARRAY,
      this.pointShadowArray?.tintTexture ?? this.emptyTexture2DArray,
    );
    gl.uniform1i(uniforms['uPointGlassTints'] ?? null, POINT_GLASS_TINT_TEXTURE_UNIT);
  }

  /** The same, for a light volume's local-space camera; see `createResolvedLightVolume`. */
  private readonly volume = createResolvedLightVolume();

  createWater(resolution?: number, nearExtent?: number, farHalfExtent?: number): WaterRenderer {
    this.releaseRun();
    const water = new WaterRenderer(
      this.gl,
      resolution ?? this.quality.waterResolution,
      nearExtent,
      farHalfExtent,
      this.quality.waterReflectionFilterTaps,
    );
    water.followsProfile = resolution === undefined;
    return water;
  }

  /**
   * Surfaces lit from below by the water under them.
   *
   * Null when there is nothing to light, so a world with no covered water pays no program compile, no buffer and no
   * draw; made whatever the profile says of water, which may change while the game runs, and drawn while it has water. The
   * matching draw accepts null for the same reason: a caller should not need a
   * branch to express "this world has none".
   */
  createCaustics(sheets: readonly CausticSheet[]): CausticsRenderer | null {
    this.releaseRun();
    if (sheets.length === 0) return null;
    return new CausticsRenderer(this.gl, sheets);
  }

  // --- Draws that own their context ----------------------------------------

  drawPlumes(
    plumes: PlumeRenderer,
    camera: Camera,
    timeSeconds: number,
    env: Environment,
    windX = 0,
    windZ = 0,
    originX = 0,
    originY = 0,
    originZ = 0,
  ): void {
    this.releaseRun();
    this.scatterSkin();
    plumes.noiseOctaves = this.quality.plumeNoiseOctaves;
    plumes.draw(
      this.gl,
      this.frameViewFor(camera),
      timeSeconds,
      env,
      this.waterHere,
      this.mediumHeight(camera),
      this.passClip(),
      windX,
      windZ,
      originX,
      originY,
      originZ,
      this.passGrade(),
      this.passGradeExposure(),
    );
  }

  drawWater(
    water: WaterRenderer,
    camera: Camera,
    timeSeconds: number,
    settings: WaterBody,
    env: Environment,
    windX = 0,
    windZ = 0,
  ): void {
    this.releaseRun();
    if (!this.quality.water) return;
    this.waterBudget.ask();
    water.reflectionFilterTaps = this.quality.waterReflectionFilterTaps;
    if (water.followsProfile && water.resolution !== this.quality.waterResolution) {
      water.regrid(this.gl, this.quality.waterResolution);
    }
    water.draw(
      this.gl,
      this.frameViewFor(camera),
      timeSeconds,
      settings,
      env.directionalDir,
      env.directionalColor,
      env.ambient,
      env,
      this.waterHere,
      this.reflectionReadyThisFrame ? this.planarReflection : null,
      env,
      this.quality.pointLightFalloff,
      windX,
      windZ,
      this.passGrade(),
      this.passGradeExposure(),
      this.waterBehindFor(camera),
      this.waterShadingFor(env),
    );
    if (!this.probePassActive && !this.capturePassActive)
      this.waveOver.meet(settings, env.underwater, camera.position, water.laid, timeSeconds);
  }

  /**
   * What stands before the sun, for what takes it and is no mesh: `shaders/sunShade.ts`. The lit stage's own map, matrices and
   * limits, so the shade on the grass is the shade on the ground it grows in.
   */
  private sunShadeFor(env: Environment): SunShade {
    const scene = this.sunShadeScene;
    scene.env = env;
    scene.moving = this.movingLightFor(env);
    scene.layers = this.sunFilled.read();
    scene.mapSize = this.sunShadows === null ? 0 : this.quality.directionalShadowMapSize;
    scene.maxDistance = this.quality.directionalShadowMaxDistance;
    scene.maxSlope = this.quality.directionalShadowMaxSlope;
    return resolveSunShade(scene, this.waterShading.sun);
  }

  /** The same, for a program that has unit 0 free for the map, where a lit program has it too. */
  private bindSunFor(u: Record<string, WebGLUniformLocation>, env: Environment): void {
    const map = this.sunShadows?.texture ?? this.emptyTexture2DArray;
    bindSunShade(this.gl, u, this.sunShadeFor(env), 0, map);
  }

  private readonly sunShadeScene: { -readonly [K in keyof SunShadeScene]: SunShadeScene[K] } = {
    env: createEnvironment(),
    moving: IDENTITY_CLIP,
    layers: 0,
    mapSize: 0,
    maxDistance: 0,
    maxSlope: 0,
  };

  /** And before the lamps, which water asks as well. */
  private waterShadingFor(env: Environment): WaterShading {
    const { waterShading } = this;
    this.sunShadeFor(env);
    if (waterShading.weather !== null) resolveWeather(env, this.shelter, waterShading.weather);
    waterShading.sunMap = this.sunShadows?.texture ?? this.emptyTexture2DArray;
    waterShading.lampMaps = this.pointShadowArray?.texture ?? this.emptyTexture2DArray;
    resolveWaterShade(
      MAX_POINT_LIGHTS,
      this.pointShadows === null ? null : this.resolvedPointShadows,
      waterShading.lamps,
    );
    return waterShading;
  }

  private readonly waterShading: WaterShading = {
    weather: new Float32Array(WEATHER_FLOATS),
    sun: createSunShade(),
    lamps: createWaterShade(),
    sunMap: null,
    lampMaps: null,
  };

  /**
   * The opaque world behind the frame's water, for the edge of it: the frame's own picture, and so nothing in a mirror, a
   * probe or a capture. One copy of the depth does for every body, as they are drawn after the world and beside each other.
   */
  private waterBehindFor(camera: Camera): WaterBehind | null {
    const scene = this.sceneTarget;
    if (scene === null) return null;
    if (this.reflectionPassActive || this.probePassActive || this.capturePassActive) return null;
    if (this.framePresented) return null;
    const { waterBehind } = this;
    waterBehind.quality = this.quality.waterEdges;
    waterBehind.viewProjection = camera.viewProjection;
    waterBehind.reversed = this.reversedDepth;
    waterBehind.width = Math.max(1, this.gl.drawingBufferWidth);
    waterBehind.height = Math.max(1, this.gl.drawingBufferHeight);
    return waterBehind;
  }

  private readonly waterBehind: WaterBehind & { taken: WebGLTexture | null } = {
    quality: 'full',
    viewProjection: IDENTITY_CLIP,
    reversed: true,
    width: 1,
    height: 1,
    taken: null,
    take: () => (this.waterBehind.taken ??= this.sceneTarget?.snapshotDepth(true) ?? null),
    takePicture: () => this.sceneTarget?.snapshotColor(true) ?? null,
  };

  /**
   * Draw after the opaque scene: this is light added to surfaces already shaded,
   * from the water under them.
   */
  drawCaustics(
    caustics: CausticsRenderer | null,
    camera: Camera,
    timeSeconds: number,
    env: Environment,
    windX = 0,
    windZ = 0,
    strength = 1,
  ): void {
    this.releaseRun();
    this.scatterSkin();
    if (caustics === null || !this.quality.water) return;
    const drew = caustics.draw(
      this.gl,
      this.frameViewFor(camera),
      timeSeconds,
      env.directionalDir,
      env.directionalColor,
      env.ambient,
      env,
      this.waterHere,
      windX,
      windZ,
      strength,
      this.passGrade(),
      this.passGradeExposure(),
      this.sunShadeFor(env),
      this.sunShadows?.texture ?? this.emptyTexture2DArray,
    );
    if (drew) this.causticsBudget.ask();
  }

  /**
   * Begin a scene render mirrored across a horizontal plane. Draw ordinary
   * mesh, sky and plume passes with the returned camera, then call
   * `endPlanarReflection`; the next water draw samples the completed target.
   */
  /**
   * **Two things sample the target: water, and a wet film.** It is allocated when `water` and
   * `waterReflections` are both on, or when `RenderQuality.planarReflections` asks for it in a
   * scene with no water, and `drawFilm` reads it through `FilmOptions.reflectionStrength` for a
   * film on the plane it was rendered for. This said the pass was water-only after both of those
   * had landed, which is how a stale limitation outlives its cause: it read as a decision.
   *
   * A surface on any other plane, or that is not a film, reflects a probe
   * (`bakeReflectionProbe`), which is a room rather than a mirror.
   */
  /* Like `bakeReflectionProbe`, this re-enters the **mesh pass only**: anything a scene draws
     after the world, particles, light volumes, the sky, is missing from the mirror unless it is
     moved into the pass this reflects. */
  beginPlanarReflection(source: Camera, planeY: number, clearColor: Vec3): Camera | null {
    this.releaseRun();
    const reflection = this.planarReflection;
    /*
     * `usable` as well as present, and the check has to come before anything is opened.
     *
     * A target that failed to allocate returns no camera, so a caller skips the pass and
     * never calls `endPlanarReflection` — which would leave the GPU timer's bracket open
     * for the rest of the frame and swallow the `rest` measurement with it. Deciding
     * here, before the bracket and the pass flag, is what keeps a disabled reflection a
     * missing reflection rather than a corrupted frame.
     */
    if (reflection === null || !reflection.usable) return null;
    this.reflectionReadyThisFrame = false;
    this.reflectionAtmosphereY = source.position[1] ?? 0;
    reflection.keepsRange = this.sceneTarget?.keepsRange ?? false;
    const camera = reflection.begin(
      this.gl,
      this.canvas.width,
      this.canvas.height,
      source,
      planeY,
      this.clearOf(clearColor),
    );
    this.gpuTimer.begin('reflection');
    this.reflectionPassActive = true;
    return camera;
  }

  endPlanarReflection(): void {
    this.releaseRun();
    if (this.contextLost) return;
    const reflection = this.planarReflection;
    if (!this.reflectionPassActive || reflection === null) return;
    reflection.end(this.gl);
    this.gpuTimer.end();
    this.reflectionPassActive = false;
    this.reflectionReadyThisFrame = true;
    this.restoreViewport();
  }

  get aspect(): number {
    return this.canvas.width / Math.max(this.canvas.height, 1);
  }

  /**
   * The size the world is drawn at, which on this backend is always the drawing buffer.
   *
   * **Here so that a contributed pass has one question to ask on both backends.** WebGPU can draw
   * the world smaller than the canvas and let its composite enlarge it — `quality.reconstruction`
   * — and a pass filling a target of its own has to follow that size or draw a picture the frame
   * pass clips. This backend has no compute stage and no reconstruction, so the answer never moves;
   * a pass that reads it is correct on both, and one that reads `canvas.width` is correct on one.
   */
  get sceneWidth(): number {
    return Math.max(1, this.canvas.width);
  }

  get sceneHeight(): number {
    return Math.max(1, this.canvas.height);
  }

  /**
   * Point rendering back at the frame's own target, whole.
   *
   * Every pass that borrows the viewport — the shadow maps, the reflection, the export
   * target, an inset — has to hand it back, and each of them was spelling the same three
   * arguments out. Five copies of "what does the full frame mean" is five chances to drift
   * from the drawing buffer's real size after a resize.
   *
   * It restores the **framebuffer** as well, and that is not tidiness. A borrowing pass
   * releases by binding `null`, which is the canvas — correct when the canvas was where the
   * frame was going, and wrong the moment a scene target exists: everything drawn after a
   * reflection would land on the canvas and then be overwritten by the resolve of a target
   * missing half its content. This is the one place that knows where a frame is going, so
   * it is the one place that can say so.
   */
  private restoreViewport(): void {
    if (this.sceneTarget !== null && !this.framePresented) {
      this.sceneTarget.bind();
      return;
    }
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    setViewport(this.gl, 0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Match the drawing buffer to CSS size × clamped DPR, under the pixel budget.
   * Cheap when unchanged.
   *
   * The budget is deliberately not applied to a locked buffer: a lock is a caller naming
   * an exact size for a reason no quality setting knows about — a clip is 1080x1920
   * whatever anybody's frame rate is — and silently handing back a different one would
   * write a file that is not the size it claims.
   *
   * **Asked for inside a frame, it is the next frame's.** What is drawn already is in targets of the old size, and the canvas
   * is emptied by being given one: the frame was lost whole on one backend and half empty on the other. A camera fitted to
   * the canvas right after such a call is fitted to the frame at hand, which is right.
   */
  resize(): void {
    this.releaseRun();
    if (this.contextLost) return;
    if (this.inFrame) {
      this.resizeDue = true;
      return;
    }
    this.cssBox.measure();
    drawingBufferSize(
      this.cssBox.width,
      this.cssBox.height,
      Math.min(globalThis.devicePixelRatio || 1, this.maxDpr) * this.scale,
      this.lockedWidth,
      this.lockedHeight,
      this.maxDrawingBufferPixels,
      this.budgeted,
    );
    const { width, height } = this.budgeted;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      setViewport(this.gl, 0, 0, width, height);
      /*
       * Size the reflection with the frame, not on the first frame that shows water.
       * It is a full drawing-buffer colour target plus a depth renderbuffer, and
       * allocating it lazily put that in the middle of play: 28% of a 62 ms frame the
       * first time a character came in sight of the sea. Here it is paid where the rest
       * of the frame's memory is paid, at a size that is already known.
       */
      if (this.planarReflection !== null) {
        this.planarReflection.keepsRange = this.sceneTarget?.keepsRange ?? false;
        this.planarReflection.samples = this.quality.sceneSamples;
        this.planarReflection.prepare(this.gl, width, height);
      }
    }
  }

  /** Whether the lit pass's units were found short, said once. */
  private unitsSaid = false;

  /**
   * A profile this device's texture units can draw: point shadows off where the lit pass would want more units than there are.
   * At construction and at every change of quality, since a change can turn shadows on.
   */
  private fitUnits(quality: Readonly<RenderQuality>): Readonly<RenderQuality> {
    /*
     * `POINT_SHADOW_UNITS`, not one per light. It was `MAX_POINT_LIGHTS + LIVE_POINT_SHADOW_MAPS`
     * while each map was its own `samplerCube`; leaving it that way while raising the light cap
     * would have counted eighteen units for one binding and switched point shadows off on every
     * device reporting the guaranteed sixteen — the exact false alarm this guard's own comment
     * warns about, from the other direction.
     */
    const unitsWanted =
      (quality.directionalShadows ? DIRECTIONAL_SHADOW_UNITS : 0) +
      (quality.pointShadows ? POINT_SHADOW_UNITS : 0) +
      1;
    if (!quality.pointShadows || unitsWanted <= this.textureUnits) return quality;
    if (!this.unitsSaid) {
      this.unitsSaid = true;
      console.warn(
        `Renderer: the shading pass wants ${unitsWanted} texture units and this GPU offers ` +
          `${this.textureUnits}. Point-light shadows are off; the lights themselves are not.`,
      );
    }
    return { ...quality, pointShadows: false };
  }

  /**
   * Change the quality while drawing: the fields given move, and the rest stay as they are.
   *
   * Applied where the next frame begins, so no frame is drawn half in one profile and half in the other, and what a field's
   * change touches is rebuilt there and nothing else. The promise resolves once that frame has begun with it, so the loop that
   * begins frames may not wait for it. **Before the first frame there is none to wait for**, and it is applied at once: a game
   * can await its player's settings behind its loading screen. A field this backend cannot change while it runs keeps its
   * value and is said once in the console, with why; see `liveQuality.ts`.
   */
  setQuality(options: RenderQualityOptions): Promise<void> {
    this.releaseRun();
    this.askedQuality = resolveRenderQuality({ ...this.askedQuality, ...options });
    this.qualityPending = true;
    this.applyBeforeFrames();
    return new Promise((resolve) => this.qualityWaiters.push(resolve));
  }

  /** Whether a frame was ever begun. Until one is, nobody is there to begin the one a change waits for. */
  private hasBegun = false;

  /** A change asked for before there are frames, once whoever asks has asked for all of it. */
  private applyBeforeFrames(): void {
    if (this.hasBegun) return;
    void Promise.resolve().then(() => {
      if (this.qualityPending && !this.hasBegun && !this.contextLost) this.applyAskedQuality();
    });
  }

  private applyAskedQuality(): void {
    this.qualityPending = false;
    const forPart = clampForPart(this.askedQuality, this.rendererName);
    const step = qualityStep(this.profile, this.fitUnits(forPart.quality), WEBGL2_KEPT);
    this.profile = step.profile;
    this.clampedForPart = forPart.clamped;
    sayKept(step, this.qualityKeptSaid);
    for (const field of step.changed) this.applyQualityField(field);
    for (const resolve of this.qualityWaiters.splice(0)) resolve();
  }

  /**
   * The sun's map made again at the size and the layers the quality says now. Born at the far plane, as at the start; the
   * static layer is the consumer's to draw, so `shadowEpoch` moves. The tint, sized from the map, is made again the next
   * time glass casts, and the array grows its glass layers again the same way.
   */
  /**
   * The probes' layers summed again as the quality now asks: the one the capture still holds a source for, here and now,
   * and every other by whoever baked it, told through `probeEpoch`. Several changes in one step sum it once each, which a
   * settings change can afford.
   */
  private refilterProbes(): void {
    const probe = this.probeCapture;
    const array = this.probeArray;
    const pass = this.environmentPrefilter;
    if (probe === null || array === null || pass === null || this.probeSourceLayer < 0) return;
    pass.run(
      this.gl,
      probe,
      array,
      this.probeSourceLayer,
      ENVIRONMENT_TEXTURE_UNIT,
      this.quality.environmentPrefilterSamples,
      this.quality.environmentPrefilter,
    );
    if ((this.probeSweeps?.layers ?? 1) > 1) this.probeEpochCount += 1;
  }

  /** The lit programs compiled again at the next frame, at a light budget planned again for what they now hold. */
  private replanLit(): void {
    this.litReplan = true;
    this.litAsked = true;
  }
  private litReplan = false;

  /** Whether each switch fits beside the lights, asked again: a new budget is a new answer. */
  private forgetRooms(): void {
    this.decalRoom = null;
    this.overlayRoom = null;
    this.movingRoom = null;
    this.projectionRoom = null;
    this.layersRoom = null;
    this.looksRoom = null;
    this.flowRoom = null;
    this.reliefRoom = null;
    this.mirrorRoom = null;
    this.iridescentRoom = null;
    this.detailRoom = null;
  }

  /** The sun's map made where its shadows came on, let go where they went off. The static layer is the consumer's. */
  private refitSun(): void {
    const gl = this.gl;
    const on = this.quality.directionalShadows;
    if (on === (this.sunShadows !== null)) return;
    this.sunShadows?.dispose(gl);
    this.sunGlassTint?.dispose(gl);
    this.sunGlassTint = null;
    this.sunFilled.remade();
    this.sunShadows = on
      ? new SunShadowArray(
          gl,
          this.quality.directionalShadowMapSize,
          this.quality.directionalShadowDepthLayers > 1,
        )
      : null;
    this.shadowEpochCount += 1;
  }

  /**
   * The frame's off-screen target made again as the profile now says, or let go where `screenEffects` went off: its
   * format (`hdrScene`), samples and stencil, and every pass made from the range it kept, made again at its next use.
   * The mirrors are retargeted and the probes made again where their range changed.
   *
   * **What a context cannot follow**: whether its own drawing buffer is multisampled is fixed by `getContext`, which a
   * renderer chooses from `screenEffects` at the start. So a context made with effects on draws without multisampling
   * once they go off, and one made with them off keeps a multisampled buffer the composite then covers. Said once.
   */
  private remakeSceneTarget(): void {
    const gl = this.gl;
    const quality = this.quality;
    this.sceneTarget?.dispose();
    this.sceneTarget = quality.screenEffects
      ? new SceneTarget(
          gl,
          quality.sceneSamples,
          quality.hdrScene,
          quality.discardResolvedAttachments,
          this.overPage,
          quality.skinScattering === 'screen-space',
        )
      : null;
    this.ssr?.dispose();
    this.ssr = null;
    this.medium?.dispose();
    this.medium = null;
    this.oit?.dispose();
    this.oit = null;
    this.halfVolumes?.dispose();
    this.halfVolumes = null;
    this.temporalHistory.invalidate();
    this.refitFrameReflections();
    this.applyQualityField('skinScattering');
    const float = quality.hdrScene && gl.getExtension('EXT_color_buffer_float') !== null;
    const samples = this.sceneTarget?.sampleCount ?? 1;
    for (const mirror of this.mirrors) mirror.retarget(float, samples);
    this.refitProbes();
    if (!quality.screenEffects && !this.warnedCanvasSamples && this.canvasSamples <= 1) {
      this.warnedCanvasSamples = true;
      console.warn(
        'WebGL2: screenEffects went off on a context made without its own multisampling, so the frame draws ' +
          'without it until the renderer is made again.',
      );
    }
  }
  private warnedCanvasSamples = false;

  /**
   * Glass shadows as the profile now says: the lit programs drop the glass lookup where it went off, and take it again at
   * the next glass where it is on. The tints are sized by `'half'` or `'full'`, so they are let go either way and grown
   * again at the next glass at the size asked: the sun's map without its glass layers, and the lamps' array without its.
   */
  private refitGlass(): void {
    const gl = this.gl;
    if (this.quality.glassShadows === 'off') this.dropLit('GLASS_SHADOWS');
    this.sunGlassTint?.dispose(gl);
    this.sunGlassTint = null;
    if (this.sunShadows?.hasGlass === true) this.remakeSun();
    const old = this.pointShadowArray;
    if (old !== null && old.hasGlass && this.pointShadows !== null) {
      old.dispose(gl);
      this.pointShadowArray = new PointShadowArray(
        gl,
        this.quality.pointShadowFaceSize,
        this.preparedPointLightCount,
        areaShadowLayerCount(this.preparedAreaLights),
      );
      this.pointShadows.forgetEveryImage();
      this.areaShadows?.forgetEveryImage();
    } else if (this.pointShadows !== null) {
      /* A lamp's still image is drawn once and kept: one drawn without glass would never take its tint. */
      this.renewPointShadows();
    }
  }

  /** The light volume's program, which reads the sun's map or does not. */
  private remakeLightVolumeProgram(): void {
    const gl = this.gl;
    const program = compileProgram(
      gl,
      LIGHT_VOLUME_VERT,
      lightVolumeFrag({ directionalShadows: this.quality.directionalShadows }),
      'lightVolume',
    );
    gl.deleteProgram(this.lightVolumeProgram);
    this.lightVolumeProgram = program;
    this.lightVolumeUniforms = uniformLocations(gl, program, 'lightVolume');
  }

  /**
   * The lamps' shadow systems made or let go as the profile now says. Made, they are prepared again for the lights the
   * consumer last prepared, so a world that set its lamps once has their shadows back without asking.
   */
  private refitPointShadowSystems(): void {
    const gl = this.gl;
    const on = this.quality.pointShadows;
    if (on && this.pointShadows === null) {
      this.pointShadows = new PointShadowSystem<PointShadowMap>(
        (layer) =>
          new PointShadowMap(() => this.pointShadowArray, layer, this.quality.pointShadowFaceSize),
        (map) => map.dispose(gl),
      );
      this.areaShadows = new AreaShadowSet<PointShadowMap>(
        (layer) =>
          new PointShadowMap(() => this.pointShadowArray, layer, this.quality.pointShadowFaceSize),
        (map) => map.dispose(gl),
      );
      const lights = this.preparedLights;
      if (lights !== null) this.prepareStaticPointShadows(lights, this.preparedAreaLights);
      return;
    }
    if (!on && this.pointShadows !== null) {
      this.pointShadows.dispose();
      this.areaShadows?.release();
      this.pointShadows = null;
      this.areaShadows = null;
      this.pointShadowArray?.dispose(gl);
      this.pointShadowArray = null;
    }
  }

  /**
   * The probes as the profile now says: made where they were off, let go where they are off now, and made again at
   * another size. Whatever they held is gone each time, so `probeEpoch` moves, and a grid declared before is declared again.
   */
  private refitProbes(): void {
    const gl = this.gl;
    const quality = this.quality;
    const asked = quality.environmentReflections && quality.reflectionProbeSize > 0;
    const units = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) as number;
    const wanted = asked && units > ENVIRONMENT_TEXTURE_UNIT;
    if (asked && !wanted) {
      console.warn(
        'Renderer: a reflection probe needs a seventeenth texture unit and this device offers ' +
          `${units}, so reflective surfaces keep the sky-and-ground approximation.`,
      );
    }
    const capture = this.probeCapture;
    const range = quality.hdrScene && gl.getExtension('EXT_color_buffer_float') !== null;
    if (
      wanted === (capture !== null) &&
      (!wanted || (capture?.size === quality.reflectionProbeSize && capture.keepsRange === range))
    ) {
      return;
    }
    const grid = this.probes;
    capture?.dispose(gl);
    this.environmentPrefilter?.dispose(gl);
    this.probeArray?.dispose(gl);
    this.probeCapture = null;
    this.environmentPrefilter = null;
    this.probeArray = null;
    this.probes = null;
    this.probeSweeps = null;
    this.probeSourceLayer = -1;
    this.probeEpochCount += 1;
    if (!wanted) return;
    this.probeCapture = new ReflectionProbe(gl, quality.reflectionProbeSize, quality.hdrScene);
    this.environmentPrefilter = new EnvironmentPrefilterPass(gl);
    if (grid !== null) this.setProbeGrid(grid);
  }

  private remakeSun(): void {
    const old = this.sunShadows;
    if (old === null) return;
    const gl = this.gl;
    old.dispose(gl);
    this.sunGlassTint?.dispose(gl);
    this.sunGlassTint = null;
    this.sunFilled.remade();
    this.shelter.layer = -1;
    this.sunShadows = new SunShadowArray(
      gl,
      this.quality.directionalShadowMapSize,
      this.quality.directionalShadowDepthLayers > 1,
    );
    this.shadowEpochCount += 1;
  }

  /**
   * The lamps' faces drawn at the size asked. Only the face a lamp is drawn into is that size, and the images kept have a size
   * of their own, so they stay and are drawn again within the faces a frame may draw, each sampled as it was until its new
   * one is whole: no lamp loses its shadow on the way. Where glass has grown the array a tint, whose scratch is the face's
   * size too, the array is made again with the layers it has, and its lamps throw no shadow until their images are back.
   */
  private remakePointShadowArray(): void {
    const old = this.pointShadowArray;
    if (old === null || this.pointShadows === null) return;
    if (old.resizeFaces(this.gl, this.quality.pointShadowFaceSize)) {
      this.renewPointShadows();
      return;
    }
    const lights = this.preparedPointLightCount;
    const extra = old.layers - Math.min(lights, POINT_SHADOW_POOL) - LIVE_POINT_SHADOW_MAPS;
    old.dispose(this.gl);
    this.pointShadowArray = new PointShadowArray(
      this.gl,
      this.quality.pointShadowFaceSize,
      lights,
      extra,
    );
    this.pointShadows.forgetEveryImage();
    this.areaShadows?.forgetEveryImage();
  }

  /**
   * Whether a mirror is wanted, decided again from the quality, and the reflection made, rescaled or let go to match, then
   * sized by the resize as at the start.
   */
  private refitReflection(): void {
    const quality = this.quality;
    const gl = this.gl;
    const wanted = (quality.water && quality.waterReflections) || quality.planarReflections;
    if (!wanted) {
      this.planarReflection?.dispose(gl);
      this.planarReflection = null;
      this.reflectionReadyThisFrame = false;
      return;
    }
    if (this.planarReflection === null) {
      this.planarReflection = new PlanarReflection(
        gl,
        quality.waterReflectionScale,
        gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
        quality.discardResolvedAttachments,
      );
    } else {
      this.planarReflection.scale = quality.waterReflectionScale;
    }
    this.resize();
  }

  /** What one field's change touches, rebuilt. A field read where it is used needs nothing here. */
  private applyQualityField(field: QualityField): void {
    const quality = this.profile;
    switch (field) {
      case 'outputExposure':
        this.exposure = quality.outputExposure;
        return;
      case 'maxDevicePixelRatio':
        this.maxDpr = quality.maxDevicePixelRatio;
        this.resize();
        return;
      case 'maxDrawingBufferPixels':
        this.setMaxDrawingBufferPixels(quality.maxDrawingBufferPixels);
        return;
      case 'pipelineCompile':
        this.parallelCompile = quality.pipelineCompile === 'skip' ? this.completion : null;
        return;
      case 'gpuTiming':
        this.gpuTimer.dispose();
        this.gpuTimer = new GpuTimer(this.gl, undefined, quality.gpuTiming);
        return;
      case 'discardResolvedAttachments':
        if (this.sceneTarget !== null)
          this.sceneTarget.discardResolved = quality.discardResolvedAttachments;
        if (this.planarReflection !== null) {
          this.planarReflection.discardResolved = quality.discardResolvedAttachments;
        }
        return;
      case 'directionalShadowMapSize':
      case 'directionalShadowDepthLayers':
        this.remakeSun();
        return;
      case 'pointShadowFaceSize':
        this.remakePointShadowArray();
        return;
      case 'environmentPrefilter':
      case 'environmentPrefilterSamples':
        this.refilterProbes();
        return;
      /* What the lit programs are compiled with: compiled again at the next frame, at a budget planned again. */
      case 'nightEmissive':
      case 'maxLights':
      case 'maxAreaLights':
        this.replanLit();
        return;
      case 'directionalShadows':
        this.refitSun();
        this.remakeLightVolumeProgram();
        if (quality.directionalShadows && quality.movingSun) this.askLit('MOVING_SUN');
        else this.dropLit('MOVING_SUN');
        this.replanLit();
        return;
      case 'pointShadows':
        this.refitPointShadowSystems();
        this.replanLit();
        return;
      case 'glassShadows':
        this.refitGlass();
        return;
      case 'hdrScene':
      case 'screenEffects':
        this.remakeSceneTarget();
        return;
      case 'skinScattering': {
        /* The blur needs the stencil it marks skin with, and the composite to add into. */
        const screen = quality.skinScattering === 'screen-space';
        this.sceneTarget?.setStencil(screen);
        const wanted = screen && this.sceneTarget !== null;
        if (screen && !wanted) {
          console.warn(
            "WebGL2: skinScattering 'screen-space' needs screenEffects to add into; skin is pre-integrated",
          );
        }
        if (wanted && this.skinScatter === null) this.skinScatter = new GlSkinScatter(this.gl);
        else if (!wanted && this.skinScatter !== null) {
          this.skinScatter.dispose();
          this.skinScatter = null;
        }
        return;
      }
      case 'clusteredLights':
        /* The table is made at the size the profile says at its next binding; the lit programs take the arm or drop it. */
        if (this.clusterTexture !== null) this.gl.deleteTexture(this.clusterTexture);
        this.clusterTexture = null;
        this.litWanted.CLUSTERED_LIGHTS = quality.clusteredLights;
        this.replanLit();
        return;
      case 'environmentReflections':
      case 'reflectionProbeSize':
        this.refitProbes();
        this.replanLit();
        return;
      case 'pointLightFalloff':
        /* Read per frame by every lamp; a field summed from lamps is summed again, a few bricks a frame. See
           `LightField.setFalloff`. A world's field baked offline keeps the falloff it was baked with. */
        if (this.lightField instanceof LightField)
          this.lightField.setFalloff(quality.pointLightFalloff);
        return;
      case 'movingSun':
        /* Compiled now rather than at its first use; off, it still comes on by itself where it is first needed. */
        if (quality.movingSun && quality.directionalShadows) this.askLit('MOVING_SUN');
        return;
      case 'litFeatures':
        /* The same, each where there is room: one left out stays, as after its first use. */
        for (const feature of quality.litFeatures) {
          const named = LIT_FEATURE_SWITCH[feature];
          if (this.switchFits(named)) this.askLit(named);
        }
        return;
      case 'sceneSamples': {
        this.sceneTarget?.setSamples(quality.sceneSamples);
        if (this.planarReflection !== null) this.planarReflection.samples = quality.sceneSamples;
        const samples = this.sceneTarget?.sampleCount ?? 1;
        const float = quality.hdrScene && this.gl.getExtension('EXT_color_buffer_float') !== null;
        for (const mirror of this.mirrors) mirror.retarget(float, samples);
        this.refitFrameReflections();
        return;
      }
      case 'screenSpaceReflections':
        this.frameReflections = resolveFrameReflections(quality.screenSpaceReflections);
        this.refitFrameReflections();
        return;
      case 'water':
      case 'waterReflections':
      case 'planarReflections':
      case 'waterReflectionScale':
        this.refitReflection();
        return;
      case 'temporalAa':
        /* Whatever it held is a picture from before the change. */
        this.temporalHistory.invalidate();
        return;
      case 'outputTransform':
        if (quality.outputTransform === 'filmic' && !(quality.screenEffects && quality.hdrScene)) {
          console.warn(FILMIC_WITHOUT_COMPOSITE);
        }
        return;
      default:
        return;
    }
  }

  /**
   * Move the drawing-buffer area cap, in pixels. Zero is uncapped.
   *
   * Live, unlike every other quality lever, and that is the feature rather than an
   * inconsistency. The rest size an allocation at construction — shadow maps, reflection
   * targets, the wave surface — so moving one means rebuilding every GPU resource the
   * world hangs off. This one only changes how many pixels the next frame covers, and
   * everything sized from the drawing buffer already re-fits itself when it changes. A
   * player hunting their own frame rate can therefore move this and see the answer, which
   * is the only way anybody finds out that pixels were what it cost them.
   */
  setMaxDrawingBufferPixels(pixels: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.maxDrawingBufferPixels = Number.isFinite(pixels) && pixels > 0 ? pixels : 0;
    this.resize();
  }

  /**
   * The share of the profile's density drawn, from the next frame: one is all of it, a half draws half the pixels each way.
   *
   * A share and not a pixel ratio, as on WebGPU: this was the ratio itself here and a share there, so a consumer that wrote
   * either unit was right on one backend. It is a governor's lever, moved in small steps from what `resolutionScale` reads
   * and never above one; the profile's `maxDevicePixelRatio`, which `setQuality` moves, is the ceiling it is a share of. Live
   * because `resize()` re-reads it and the scene target and the planar reflection are sized from the drawing buffer.
   *
   * Cheap to call every few hundred frames and pointless to call every frame: it forces a `resize()`, which reallocates the
   * scene target when the size actually changes.
   */
  applyResolutionScale(scale: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    if (!Number.isFinite(scale) || scale <= 0) return;
    const share = Math.max(0.1, Math.min(1, scale));
    if (share === this.scale) return;
    this.scale = share;
    this.resize();
  }

  /** The share of the profile's density drawn now, where a governor starts from: one until one moves it. */
  get resolutionScale(): number {
    return this.scale;
  }

  /**
   * Pin the drawing buffer to an exact pixel size, ignoring CSS and DPR.
   *
   * For recording a frame at a size that has nothing to do with the window: a
   * clip is 1080x1920 whatever shape the browser is, and `aspect` follows the
   * lock, so a camera given `renderer.aspect` composes for the *export* rather
   * than for the screen. That is the difference between rendering at an aspect
   * and cropping to one, and cropping throws away the half of the frame the shot
   * was built around.
   *
   * Not a quality option, deliberately. `RenderQualityOptions` describes how good
   * the picture is for the whole session and is resolved before any GPU resource
   * exists; this is a temporary, caller-driven override that must be released.
   * The CSS box is untouched — a page that wants the preview letterboxed is
   * styling, not rendering.
   */
  lockDrawingBuffer(width: number, height: number): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.lockedWidth = Math.max(2, Math.round(width));
    this.lockedHeight = Math.max(2, Math.round(height));
    this.resize();
  }

  /** Back to following the CSS box. The next `resize` restores it. */
  unlockDrawingBuffer(): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.lockedWidth = 0;
    this.lockedHeight = 0;
    this.resize();
  }

  /**
   * Render one directional shadow layer. Bracket `drawShadowCasters` calls
   * between this and `endShadowPass`. Static and dynamic layers are sampled
   * together; pass `shadowStrength: 0` whenever the dominant source is not
   * emitting, because a stale map must never be sampled.
   *
   * **Answers whether there is a pass to draw into.** False where the profile holds no map for the
   * layer, directional shadows off or a peel asked of one depth layer, while the context is lost, and
   * for a map that is drawn every frame while the sun gives no light (`sunPasses.ts`). The casters drawn after a false and its `endShadowPass` do nothing, so a caller may ignore
   * the answer; one that prepares its casters first can read it and not.
   */
  beginShadowPass(lightViewProj: ReadonlyMat4, layer: SunShadowLayer = 'static'): boolean {
    this.releaseRun();
    const sun = this.contextLost ? null : this.sunShadows;
    const asks =
      sun === null || (layer === 'static-peel' && !sun.hasPeel)
        ? 'left'
        : this.sunPasses.asks(layer);
    if (sun === null || asks === 'left') {
      this.shadowPassActive = false;
      this.activeSunLayer = null;
      return false;
    }
    const { gl } = this;
    this.gpuTimer.begin('shadows');
    if (layer === 'shelter') {
      sun.growForShelter(gl);
      this.shelter.matrix.set(lightViewProj as Float32Array);
      this.shelter.side = sun.size;
      /* A pane keeps rain off as a wall does, so it is drawn as one. */
      this.drawingGlassDepth = true;
    }
    this.shadowPassActive = true;
    this.activeSunLayer = layer;
    this.glassCasters.clear();
    /* The moving layer is read through the matrix it is drawn with: see `movingLightFor`. */
    if (layer === 'dynamic' || layer === 'near') {
      this.movingLightViewProj.set(lightViewProj as Float32Array);
      this.movingLightKnown = true;
    }
    this.sunFilled.opened(layer);
    /*
     * **Range-corrected but not reversed.** `EXT_clip_control` is context state, so a light matrix
     * that still emits OpenGL's `[-1, 1]` loses everything below zero the moment it is on. See
     * `GL_SHADOW_REMAP`.
     */
    this.activeDepthViewProj = this.reversedDepth
      ? this.shadowMatrix(lightViewProj)
      : lightViewProj;
    this.activeDepthPeel = layer === 'static-peel';
    // The directional pass keeps the frame's back-face culling; only a cubemap bake
    // turns it off wholesale. See `depthPassCullsFaces`.
    this.depthPassCullsFaces = true;
    /*
     * **Shadows keep the conventional sense and this is where that is enforced.** The directional
     * cascades are orthographic, where depth is already linear and a float buffer gains nothing,
     * and their maps are sampled by shaders written against `LEQUAL`. Reversing them would mean
     * flipping every comparison in the shadow path for no precision at all, so the light matrices
     * are handed over raw and the compare goes back for the length of the pass.
     */
    setDepthCompare(gl, glShadowDepthFunc(gl));
    gl.clearDepth(SHADOW_DEPTH_CLEAR);
    // The previous mesh pass left all directional maps bound for sampling.
    // A texture cannot be sampled while it is attached to the active depth
    // target, even when the shader branch would skip that sample.
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
    sun.begin(gl, layer);
    gl.useProgram(this.depthProgram);
    const peel = layer === 'static-peel';
    gl.uniform1i(this.depthUniforms['uPeelShadowLayer'] ?? null, peel ? 1 : 0);
    if (peel) {
      /* The static layer, read while the peel is drawn aside: see `SunShadowArray`. */
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, sun.texture);
      gl.uniform1i(this.depthUniforms['uPreviousShadowMap'] ?? null, 0);
    }
    /* The corrected one, matching `activeDepthViewProj` above: a pass must render its map with the
       same matrix every draw in it uses, or the two disagree by the range correction. */
    gl.uniformMatrix4fv(
      this.depthUniforms['uLightViewProj'] ?? null,
      false,
      this.activeDepthViewProj ?? lightViewProj,
    );
    /*
     * **The same wind the colour pass reads, uploaded to both rigid depth programs.**
     *
     * A caster that bends in the picture and stands still in the shadow map slides its shade off
     * the ground it belongs to, and the offset follows the gust, so it never settles into
     * something a still frame would show. `scatter.ts` records having fixed exactly this for its
     * own two programs.
     *
     * The skinned program is written here rather than in the sink because the sink runs per draw
     * and this does not change inside a pass.
     */
    this.uploadWind(this.depthUniforms, this.frameWind);
    gl.useProgram(this.depthSkinnedProgram);
    this.uploadWind(this.depthSkinnedUniforms, this.frameWind);
    if (this.depthSkinned8Program !== null && this.depthSkinned8Uniforms !== null) {
      gl.useProgram(this.depthSkinned8Program);
      this.uploadWind(this.depthSkinned8Uniforms, this.frameWind);
    }
    for (const caster of this.clothDepth.values()) {
      gl.useProgram(caster.program);
      this.uploadWind(caster.uniforms, this.frameWind);
    }
    gl.useProgram(this.depthCutoutProgram);
    this.uploadWind(this.depthCutoutUniforms, this.frameWind);
    gl.useProgram(this.depthProgram);
    if (asks === 'drawn') return true;
    /* Opened and closed with nobody in it: see `sunPasses.ts`. */
    this.endShadowPass();
    return false;
  }

  /**
   * Submit everything that casts into the layer `beginShadowPass` opened.
   *
   * The same `ShadowCasters` closure the point-light bakes are given, so a world has
   * exactly one answer to "what occludes light" and the sun and the lamps cannot
   * disagree about it. A no-op when the profile has directional shadows off.
   */
  /**
   * The same enumeration, replayed into the colour pass that is open.
   *
   * See `SceneCasters` in `shadowCasters.ts` for why this exists and why scatter is declined. The
   * sink is built once and held, because a caster enumeration runs per pass and a sink allocated
   * per call would allocate per pass.
   */
  private readonly sceneCasterSink: ShadowCasterSink = {
    mesh: (mesh, model, material) => {
      /* The opaque handle narrowed to this backend's own, for the reason `casterSink`
         gives about the mesh: nothing else ever handed one out. */
      this.bindSceneCasterMaterial(material);
      this.drawMesh(mesh as Mesh, model);
    },
    skinnedMesh: (mesh, model, palette, material, cloth) => {
      /* The opaque handle narrowed to this backend's own, for the reason `casterSink`
         gives about the mesh: nothing else ever handed one out. */
      this.bindSceneCasterMaterial(material);
      this.setSkinPalette(palette);
      if (cloth !== undefined) {
        this.setCloth(
          cloth.binding as unknown as GlClothBinding,
          cloth.particles as unknown as GlClothParticles,
        );
      }
      this.drawMesh(mesh as Mesh, model);
      /* Put back, or the next rigid draw in the replay skins by whatever this one left bound. */
      this.setSkinPalette(null);
      this.setCloth(null);
    },
    instanced: (batch, data, material) => {
      /* The opaque handle narrowed to this backend's own, for the reason `casterSink`
         gives about the mesh: nothing else ever handed one out. */
      this.bindSceneCasterMaterial(material);
      this.drawInstanced(batch as InstancedBatch, data);
    },
    /* Declined, and the absence is meant to be visible. `SceneCasters` says why. */
    scatter: () => {},
  };

  /**
   * The material the open replay has bound, or `undefined` before its first entry.
   *
   * The twin of the WebGPU field, which carries the whole argument: a sink's material is optional
   * and omitting it means *no material* rather than *unchanged*, so a run of entries sharing one
   * material had no shorter spelling and bound once per entry. What it costs here is not a ring
   * that runs out but `setMaterial`'s own body — a `useProgram` and a full `writeMaterialState`
   * for **every** flat program, texture binds included, per entry rather than per surface.
   *
   * Reference identity, and `undefined` rather than `null` for "nothing bound yet", both for the
   * reasons given there.
   */
  private sceneCasterMaterial: SurfaceMaterial<SurfaceTexture> | null | undefined;

  /** Bind one replay entry's material, unless it is the one already standing. */
  private bindSceneCasterMaterial(material: SceneCasterMaterial | undefined): void {
    const wanted = (material ?? null) as SurfaceMaterial<SurfaceTexture> | null;
    if (wanted === this.sceneCasterMaterial) return;
    this.sceneCasterMaterial = wanted;
    this.setMaterial(wanted);
  }

  /**
   * Draw everything a caster enumeration contains into the open colour pass, with its materials.
   *
   * The colour counterpart of `drawShadowCasters`, so one closure answers "what is in this frame"
   * for the shadow cascade, every cubemap face, and a second viewpoint such as a mirror or a probe
   * face. What it replaces is a consumer re-entering its whole draw path with a second camera.
   */
  drawSceneCasters(casters: ShadowCasters): void {
    this.releaseRun();
    if (this.contextLost) return;
    /* Nothing carried in from the pass around this: the replay's first entry binds whatever it
       asks for, because what `setMaterial` was last given is not this sink's to assume. */
    this.sceneCasterMaterial = undefined;
    casters(this.sceneCasterSink);
  }

  drawShadowCasters(casters: ShadowCasters): void {
    this.releaseRun();
    if (this.contextLost) return;
    if (!this.shadowPassActive) return;
    this.castAll(casters);
  }

  /**
   * Draws that do not change between frames, enumerated once and kept: what a stage, a set or any
   * world that stands still draws, recorded so a frame replays it rather than issuing it.
   *
   * **The same enumeration `drawSceneCasters` takes**, called once, here: rigid meshes and instanced
   * batches, each with its material. A skinned mesh or a scatter batch is refused by name, since
   * both change every frame. What it captures is what the enumeration said at the time — the
   * matrices and the instance counts are copied, so a caller's scratch is free to move on — while
   * the meshes, batches, textures and materials stay the caller's: a list must be disposed, or made
   * again, before anything it holds is, and made again when a material it holds is changed.
   *
   * **What it is for is the frame's processor time.** WebGPU records the list into a render bundle
   * per view and replays it with one call, where a draw issued a frame at a time costs its encoding
   * every frame and again for every view that draws it. This backend has no bundles and replays the
   * entries through the scene-caster path every frame, at the cost a frame drawing them itself pays;
   * the picture is the same.
   *
   * What a list gives up against drawing each frame is culling: every entry is drawn in every view,
   * because a bundle cannot leave one out. A world split into lists by region culls by list.
   */
  createStaticDraws(casters: ShadowCasters): StaticDrawsHandle {
    this.releaseRun();
    return captureStaticDraws(casters);
  }

  /**
   * Draw a list into the open mesh pass, under the camera, the lights and the fog `bindMeshPass`
   * set — the frame's, a mirror's, a capture's. Opaque draws, through each entry's material.
   *
   * **Its draws are rigid and wear no overlay**, so a skin palette, morph weights, cloth or a surface
   * overlay set before it is put back to none, as `bindMeshPass` puts an overlay back; and no
   * material is left set after it, which is what `setMaterial(null)` leaves. The state a pass set —
   * the grain, the relief, the fog, the grade — is the list's to draw with, as it is any draw's, and
   * a list drawn under a different one is recorded again for it on WebGPU.
   */
  drawStaticDraws(draws: StaticDrawsHandle): void {
    this.releaseRun();
    if (this.contextLost) return;
    const list = draws as StaticDrawsList;
    if (list.disposed) {
      this.warnStaticDisposed();
      return;
    }
    this.setSkinPalette(null);
    this.setMorphWeights(null);
    this.setCloth(null);
    this.setSurfaceOverlay(null);
    this.setMaterial(null);
    this.sceneCasterMaterial = undefined;
    replayStaticDraws(list, this.sceneCasterSink);
    this.setMaterial(null);
    this.sceneCasterMaterial = undefined;
  }

  /** Release a list. Its meshes, batches and materials are the caller's and are not released. */
  disposeStaticDraws(draws: StaticDrawsHandle): void {
    this.releaseRun();
    (draws as StaticDrawsList).disposed = true;
  }

  /** A disposed list drawn, said once: the frame loop does not throw. */
  private warnStaticDisposed(): void {
    if (this.warnedStaticDisposed) return;
    this.warnedStaticDisposed = true;
    console.warn('drawStaticDraws: this list was disposed, and draws nothing.');
  }
  private warnedStaticDisposed = false;

  /**
   * Draw the pass's glass twice: where the nearest pane is, and what the panes let through.
   *
   * After the opaque casters, in the pass's own light matrix. A layer that has held glass is
   * redrawn even when this pass offered none, so glass that has gone takes its colour with it. The
   * first glass grows the array (`SunShadowArray.growForGlass`) and makes the tint target.
   */
  private flushSunGlass(which: 'static' | 'dynamic'): void {
    const sun = this.sunShadows;
    const list = this.glassCasters;
    if (sun === null || this.quality.glassShadows === 'off') return;
    if (list.count === 0 && !sun.hasGlass) return;
    const { gl } = this;
    if (list.count > 0 && sun.growForGlass(gl)) this.sunGlassRebuilds++;

    /* Where the nearest pane is: the depth programs, through the sink every opaque caster took. */
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
    sun.beginGlass(gl, which);
    this.activeDepthPeel = false;
    gl.useProgram(this.depthProgram);
    gl.uniform1i(this.depthUniforms['uPeelShadowLayer'] ?? null, 0);
    gl.uniformMatrix4fv(
      this.depthUniforms['uLightViewProj'] ?? null,
      false,
      this.activeDepthViewProj ?? IDENTITY_MAT4,
    );
    this.drawingGlassDepth = true;
    list.replay(this.glassDepthSink);
    this.drawingGlassDepth = false;
    sun.end(gl);

    /* What the panes let through, every one on a ray, multiplied. */
    this.glassTintPrograms ??= new GlassTintPrograms(gl);
    const size = this.quality.glassShadows === 'half' ? Math.max(1, sun.size >> 1) : sun.size;
    const tint = (this.sunGlassTint ??= new SunGlassTint(gl, size));
    /*
     * The direction the light travels, off the light matrix's depth row: an orthographic
     * projection's depth grows along it. The sign is immaterial — the tint takes the cosine
     * absolutely — and w 0 says it is a direction rather than a place.
     */
    const m = this.activeDepthViewProj ?? IDENTITY_MAT4;
    const length = Math.hypot(m[2] as number, m[6] as number, m[10] as number) || 1;
    this.glassLight[0] = (m[2] as number) / length;
    this.glassLight[1] = (m[6] as number) / length;
    this.glassLight[2] = (m[10] as number) / length;
    this.glassLight[3] = 0;
    tint.begin(gl, which === 'static' ? 0 : 1);
    list.replay(this.glassTintSink);
    tint.end(gl);
    gl.useProgram(this.depthProgram);
  }

  /** The glass list into the glass depth layer: `casterSink` itself, with glass let through. */
  private readonly glassDepthSink: GlassReplaySink = {
    mesh: (mesh, model, material) => this.casterSink.mesh(mesh, model, material),
    instanced: (batch, data, material) => this.casterSink.instanced?.(batch, data, material),
    skinnedMesh: (mesh, model, palette, material) =>
      this.casterSink.skinnedMesh(mesh, model, palette, material),
  };

  /** One pane's tint uniforms, and its cutout where it has one. */
  private bindGlassTint(
    program: GlassTintProgram,
    glass: ResolvedGlass,
    cutout: CutoutCaster<SurfaceTextureHandle> | null,
  ): void {
    const { gl } = this;
    const u = program.uniforms;
    gl.useProgram(program.program);
    gl.uniformMatrix4fv(
      u['uLightViewProj'] ?? null,
      false,
      this.activeDepthViewProj ?? IDENTITY_MAT4,
    );
    this.uploadWind(u, this.frameWind);
    this.glassPane[0] = glass.transmission * glass.tint[0];
    this.glassPane[1] = glass.transmission * glass.tint[1];
    this.glassPane[2] = glass.transmission * glass.tint[2];
    this.glassPane[3] = 1 - glass.frost;
    gl.uniform4fv(u['uGlassPane'] ?? null, this.glassPane);
    gl.uniform4fv(u['uGlassLight'] ?? null, this.glassLight);
    if (cutout !== null) {
      gl.uniform2f(u['uUvScale'] ?? null, cutout.u, cutout.v);
      gl.uniform2f(u['uUvOffset'] ?? null, cutout.uOffset, cutout.vOffset);
      gl.uniform2f(u['uAlphaCutout'] ?? null, cutout.cutoff, cutout.dithered);
      (cutout.albedo as SurfaceTexture).bind(gl, SURFACE_TEXTURE_UNIT);
      gl.uniform1i(u['uCutoutMap'] ?? null, SURFACE_TEXTURE_UNIT);
    }
  }

  /**
   * The glass list into the tint layer, through the tint programs, **culling nothing**: a light
   * crosses a pane whichever way the pane faces, and a closed glass object has two surfaces on a
   * ray, so every one counts. What that asks of a model is that a pane be one surface — two-sided
   * glass says so with `doubleSided`, and a second copy of its triangles is a second pane.
   */
  private readonly glassTintSink: GlassReplaySink = {
    mesh: (mesh, model, material, glass) => {
      const programs = this.glassTintPrograms;
      if (programs === null) return;
      const { gl } = this;
      const cutout = cutoutOf(material);
      const program = cutout !== null ? programs.cutout : programs.rigid;
      this.bindGlassTint(program, glass, cutout);
      gl.uniformMatrix4fv(program.uniforms['uModel'] ?? null, false, model);
      gl.disable(gl.CULL_FACE);
      (mesh as Mesh).draw(gl);
      if (this.depthPassCullsFaces) gl.enable(gl.CULL_FACE);
      if (cutout !== null) this.restoreSurfaceTextureUnit();
    },
    instanced: (batch, data, material, glass) => {
      const programs = this.glassTintPrograms;
      if (programs === null) return;
      const { gl } = this;
      const gpuBatch = batch as InstancedBatch;
      const count = Math.min(data.count, gpuBatch.capacity);
      if (count === 0) return;
      const cutout = cutoutOf(material);
      this.bindGlassTint(
        cutout !== null ? programs.instancedCutout : programs.instanced,
        glass,
        cutout,
      );
      gl.disable(gl.CULL_FACE);
      gpuBatch.draw(gl, count, this.presentedFrameCount);
      if (this.depthPassCullsFaces) gl.enable(gl.CULL_FACE);
      if (cutout !== null) this.restoreSurfaceTextureUnit();
    },
    skinnedMesh: (mesh, model, palette, _material, glass) => {
      const programs = this.glassTintPrograms;
      if (programs === null) return;
      const { gl } = this;
      const program = programs.skinned;
      this.bindGlassTint(program, glass, null);
      gl.uniformMatrix4fv(program.uniforms['uModel'] ?? null, false, model);
      this.skinPalette.update(gl, palette);
      this.skinPalette.bind(gl, SKIN_PALETTE_TEXTURE_UNIT);
      gl.uniform1i(program.uniforms['uJointPalette'] ?? null, SKIN_PALETTE_TEXTURE_UNIT);
      gl.disable(gl.CULL_FACE);
      (mesh as Mesh).draw(gl);
      if (this.depthPassCullsFaces) gl.enable(gl.CULL_FACE);
    },
  };

  endShadowPass(): void {
    this.releaseRun();
    if (this.contextLost) return;
    const sun = this.sunShadows;
    const layer = this.activeSunLayer;
    if (!this.shadowPassActive || sun === null || layer === null) return;
    sun.end(this.gl);
    this.sunFilled.closed(layer);
    if (layer === 'shelter') this.drawingGlassDepth = false;
    /* The peel keeps no glass: its layer is the second opaque occluder and nothing else. */
    if (layer !== 'static-peel' && layer !== 'shelter')
      this.flushSunGlass(layer === 'dynamic' || layer === 'near' ? 'dynamic' : 'static');
    /* The first glass moves it: see `SunShadowArray.growForGlass`. */
    this.shelter.layer = sun.shelterLayer;
    /* Back to the frame's sense; see `beginShadowPass` for why it left it. */
    setDepthCompare(this.gl, this.reversedDepth ? this.gl.GEQUAL : this.gl.LEQUAL);
    this.gl.clearDepth(this.depthClear);
    this.gpuTimer.end();
    this.shadowPassActive = false;
    this.activeSunLayer = null;
    // Restore the drawing-buffer viewport the shadow pass overrode.
    this.restoreViewport();
  }

  /**
   * The lit program, built at the largest light budget this device will actually link.
   *
   * **Why the engine fits the shader to the part rather than leaving it to a consumer.** `flat`
   * at the full budget declares **440** rows of the fragment uniform grid — twenty arrays sized by
   * `MAX_LIGHTS` and fourteen by `MAX_AREA_LIGHTS`, and GLSL ES gives an array a whole row per
   * element whatever its base type. An Adreno 740 offers **256**. So the program does not link,
   * `compileProgram` throws out of this constructor, and a game that awaited `createRenderer` gets
   * no renderer, no reason and no frame — the page's background colour for as long as the player
   * is willing to look at it, with the splash covering the first second of it. Reported from
   * outside exactly that way.
   *
   * The only lever a consumer had was `pointShadows: false`, and it is not enough to be a fix: it
   * pays a whole feature on every part under 440, and the lit path *without* point shadows is
   * still 248, so it cannot reach a conforming device at all — WebGL2 guarantees 224. Sizing the
   * arrays reaches it with everything compiled in: 8 lights and 2 rectangles is 252 rows **with**
   * point shadows, and 4 and 1 is 158.
   *
   * **Counted first, then linked, and both are load-bearing.** The count is an upper bound over
   * the source (see `countUniformVectors`), which is what lets the first attempt be the right one
   * on a part that is short; the link is the driver's own answer, and a refusal steps down a rung
   * rather than propagating. Only a shader that will not link at *any* budget throws, and it
   * throws a sentence with the device's numbers in it rather than a bare driver string.
   */
  /** The lit fragment source this renderer's profile compiles, at a light budget. */
  private flatFragAt(
    budget: LightBudget,
    /* A switch counted as it would be, for asking whether it fits: see `switchFits`. */
    asIf: Partial<Record<LitSwitch, boolean>> = {},
  ): string {
    return lightsInBlock(
      flatFrag({
        pointShadows: this.quality.pointShadows,
        directionalShadows: this.quality.directionalShadows,
        environmentProbe: this.probeCapture !== null,
        nightEmissive: this.quality.nightEmissive,
        /* Each off until it is used: see `litOn`. */
        glassShadows: this.litOn.GLASS_SHADOWS,
        clusteredLights: this.litOn.CLUSTERED_LIGHTS,
        lightFixtures: this.litOn.LIGHT_FIXTURES,
        surfaceEffects: this.litOn.SURFACE_EFFECTS,
        driftLight: this.litOn.DRIFT_LIGHT,
        physicalSpecular: this.litOn.PHYSICAL_SPECULAR,
        surfaceOverlay: asIf.SURFACE_OVERLAY ?? this.litOn.SURFACE_OVERLAY,
        reflectionMaps: this.litOn.REFLECTION_MAPS,
        worldUvs: asIf.WORLD_UVS ?? this.litOn.WORLD_UVS,
        movingSun: asIf.MOVING_SUN ?? this.litOn.MOVING_SUN,
        layered: asIf.LAYERED ?? this.litOn.LAYERED,
        layerLooks: asIf.LAYER_LOOKS ?? this.litOn.LAYER_LOOKS,
        surfaceDetail: asIf.SURFACE_DETAIL ?? this.litOn.SURFACE_DETAIL,
        emissiveFlow: asIf.EMISSIVE_FLOW ?? this.litOn.EMISSIVE_FLOW,
        iridescentOverlay: asIf.IRIDESCENT_OVERLAY ?? this.litOn.IRIDESCENT_OVERLAY,
        baseDecals: asIf.BASE_DECALS ?? this.litOn.BASE_DECALS,
        surfaceRelief: asIf.SURFACE_RELIEF ?? this.litOn.SURFACE_RELIEF,
        surfaceMirror: asIf.SURFACE_MIRROR ?? this.litOn.SURFACE_MIRROR,
        weather: asIf.WEATHER ?? this.litOn.WEATHER,
        maxLights: budget.maxLights,
        maxAreaLights: budget.maxAreaLights,
      }),
    );
  }

  /**
   * Every lit program that exists, compiled again with the switches asked for since, at the budget
   * the renderer already uploads for, and given the pass and the material the old one held.
   *
   * At `beginFrame`, not where a feature was first used: a pane is offered inside a shadow pass
   * with the depth program bound, and a program swapped under it would draw the next caster with
   * the lit one.
   */
  private rebuildLit(): void {
    const { gl } = this;
    Object.assign(this.litOn, this.litWanted);
    if (this.litReplan) {
      this.litReplan = false;
      /* Counted again, and stepped down where the driver will not link it, as at the start: see `fitFlatProgram`. */
      const fitted = this.fitFlatProgram(gl);
      gl.deleteProgram(fitted.program);
      this.lightBudget = fitted.budget;
      this.forgetRooms();
    }
    /* What was just compiled in took uniforms of its own, so the room is asked again: an answer
       given before it would hand `movingSunMatrix` a true the program can no longer honour. */
    if (!this.litOn.MOVING_SUN) this.movingRoom = null;
    this.flatFragSource = this.flatFragAt(this.lightBudget);
    this.lights.dispose();
    this.lights = new LightBlock(gl, this.flatFragSource);
    /* Cut from the source before this switch: compiled again as draws ask. */
    this.leans.drop();
    const recompile = (
      old: WebGLProgram | null,
      skinned: boolean,
      morphed: boolean,
      instanced: boolean,
      label: string,
      eight = false,
      animated = false,
    ): { program: WebGLProgram; uniforms: Record<string, WebGLUniformLocation> } | null => {
      if (old === null) return null;
      const vertex = flatVert({ skinned, morphed, instanced, animated });
      const program = compileProgram(
        gl,
        eight ? skinEight(vertex) : vertex,
        this.flatFragSource,
        label,
      );
      gl.deleteProgram(old);
      return { program, uniforms: this.litLocations(program, label) };
    };
    const plain = recompile(this.flatProgram, false, false, false, 'flat');
    if (plain !== null) {
      this.flatProgram = plain.program;
      this.flatUniforms = plain.uniforms;
    }
    const skinned = recompile(this.flatSkinnedProgram, true, false, false, 'flat.skinned');
    this.flatSkinnedProgram = skinned?.program ?? null;
    this.flatSkinnedUniforms = skinned?.uniforms ?? null;
    const morphed = recompile(this.flatMorphedProgram, false, true, false, 'flat.morphed');
    this.flatMorphedProgram = morphed?.program ?? null;
    this.flatMorphedUniforms = morphed?.uniforms ?? null;
    const both = recompile(this.flatBothProgram, true, true, false, 'flat.morphedskinned');
    this.flatBothProgram = both?.program ?? null;
    this.flatBothUniforms = both?.uniforms ?? null;
    const skinned8 = recompile(this.flatSkinned8Program, true, false, false, 'flat.skinned8', true);
    this.flatSkinned8Program = skinned8?.program ?? null;
    this.flatSkinned8Uniforms = skinned8?.uniforms ?? null;
    const both8 = recompile(this.flatBoth8Program, true, true, false, 'flat.morphedskinned8', true);
    this.flatBoth8Program = both8?.program ?? null;
    this.flatBoth8Uniforms = both8?.uniforms ?? null;
    const instanced = recompile(this.flatInstancedProgram, false, false, true, 'flat.instanced');
    this.flatInstancedProgram = instanced?.program ?? null;
    this.flatInstancedUniforms = instanced?.uniforms ?? null;
    const animated = recompile(
      this.flatAnimatedProgram,
      false,
      false,
      true,
      'flat.animated',
      false,
      true,
    );
    this.flatAnimatedProgram = animated?.program ?? null;
    this.flatAnimatedUniforms = animated?.uniforms ?? null;

    for (const [key, entry] of this.clothFlat) {
      const eight = key.startsWith('8');
      const withMorph = key.endsWith('m');
      const label = `flat.cloth${eight ? '8' : ''}${withMorph ? '.morphed' : ''}`;
      const vertex = flatVert({ skinned: true, morphed: withMorph, instanced: false });
      const program = compileProgram(
        gl,
        clothBound(eight ? skinEight(vertex) : vertex),
        this.flatFragSource,
        label,
      );
      gl.deleteProgram(entry.program);
      this.clothFlat.set(key, { program, uniforms: this.litLocations(program, label) });
    }

    /* Started against the source before this switch: begun again at the next draw that asks. */
    if (this.runProgram !== null) gl.deleteProgram(this.runProgram.program);
    this.runProgram = null;
    for (const started of this.modelPending.values()) gl.deleteProgram(started.program);
    this.modelPending.clear();
    for (const [key, entry] of this.modelFlat) {
      const [variant, kind, half] = key.split('|') as [string, ModelKey, SkinHalf];
      const label = `flat.${variant}.${kind}.${half}`;
      const program = compileProgram(
        gl,
        modelVertexOf(variant, kind),
        this.modelFragment(kind, half),
        label,
      );
      gl.deleteProgram(entry.program);
      this.modelFlat.set(key, { program, uniforms: this.litLocations(program, label) });
    }

    this.flatTargets.length = 0;
    this.litTargets.clear();
    for (const target of [plain, skinned, morphed, both, skinned8, both8, instanced, animated]) {
      if (target !== null) this.addLit(target.program, target.uniforms);
    }
    for (const target of this.clothFlat.values()) this.addLit(target.program, target.uniforms);
    for (const target of this.modelFlat.values()) this.addLit(target.program, target.uniforms);
    /* The plain one is told at once, as it always is: a pass writes to it whoever draws. The rest at their next draw. */
    this.useLit(this.flatProgram);
    this.useFlatProgram();
  }

  /** How many lights the lit shader has room for here, with the switches that are on. Counted, and nothing compiled. */
  private planLights(gl: WebGL2RenderingContext) {
    const limit = gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) as number;
    const ceiling: LightBudget = {
      maxLights: Math.min(this.quality.maxLights, FULL_LIGHT_BUDGET.maxLights),
      maxAreaLights: Math.min(this.quality.maxAreaLights, FULL_LIGHT_BUDGET.maxAreaLights),
    };
    return {
      limit,
      ceiling,
      ...planLightBudget(limit, ceiling, (budget) => this.flatFragAt(budget)),
    };
  }

  private fitFlatProgram(gl: WebGL2RenderingContext): {
    program: WebGLProgram;
    source: string;
    budget: LightBudget;
  } {
    const vert = flatVert({ skinned: false, morphed: false, instanced: false });
    const { limit, ceiling, ...planned } = this.planLights(gl);
    if (!planned.fits) {
      /*
       * Out loud, for the same reason the texture-unit clamp above says its piece: a quality
       * setting that silently does not apply is worse than a slow game, and a consumer sizing
       * their own `PointLightBuffer` needs to know the shader stopped reading past slot N.
       */
      console.warn(
        `Renderer: the lit shader wants ${planned.ceilingVectors} fragment uniform ` +
          `vectors at ${ceiling.maxLights} lights and this GPU offers ${limit}. Building at ` +
          `${planned.budget.maxLights} lights and ${planned.budget.maxAreaLights} rectangles ` +
          `instead (${planned.vectors}). Every feature is still compiled in; see \`shadedLights\`.`,
      );
    }

    let budget = planned.budget;
    let source = planned.source;
    let refusal: unknown = null;
    for (;;) {
      try {
        return { program: compileProgram(gl, vert, source, 'flat'), source, budget };
      } catch (error) {
        refusal ??= error;
        const smaller = nextLightBudget(budget);
        if (smaller === null) {
          const detail = refusal instanceof Error ? refusal.message : String(refusal);
          throw new Error(
            `${detail} — and it did not link at any smaller light budget either, down to ` +
              `${budget.maxLights} lights and ${budget.maxAreaLights} rectangles. This GPU ` +
              `reports ${limit} fragment uniform vectors; the first attempt wanted ` +
              `${planned.vectors} at ${planned.budget.maxLights} lights.`,
            { cause: refusal },
          );
        }
        budget = smaller;
        source = this.flatFragAt(budget);
      }
    }
  }

  /**
   * How many point lights this renderer's shader shades at once.
   *
   * **Read it when sizing a `PointLightBuffer`.** `selectPointLights` fills a buffer to the
   * buffer's own capacity and evicts the weakest when it is full, so the winners are the nearest
   * ones but they are not in any order — which means a buffer wider than this leaves the shader
   * shading an arbitrary subset rather than the nearest N. Sizing the buffer from this number is
   * what makes a clamped budget a smaller scene instead of a flickering one. A wider upload is
   * otherwise harmless: GL ignores array elements past the end of a uniform, measured on ANGLE.
   */
  get shadedLights(): number {
    return this.lightBudget.maxLights;
  }

  /** How many rectangular emitters this renderer's shader shades at once. */
  get shadedAreaLights(): number {
    return this.lightBudget.maxAreaLights;
  }

  /** How many point-light shadows the shader samples at once. */
  get sampledShadowLights(): number {
    return this.pointShadows === null ? 0 : this.lightBudget.maxLights;
  }

  /**
   * What stands still has changed: a door that opened for good, a wall that came down, something put down in an editor.
   *
   * The shadows lamps and rectangles throw of the still world are kept from one frame to the next, and a light that stays
   * where it is has no reason of its own to render them again. They are rendered within `pointShadowFacesPerFrame`, nearest
   * lights first, and each is sampled as it was until its new one is whole.
   *
   * What it gives up is knowing which lights the change could reach: all of them are rendered again. Something that moves
   * often belongs to the moving casters of `updatePointShadows` instead, where nothing is kept.
   */
  renewPointShadows(): void {
    this.releaseRun();
    this.pointShadows?.outdateEveryImage();
    this.areaShadows?.outdateEveryImage();
  }

  /**
   * Size the point-shadow pool for a world's lights. Call at load.
   *
   * It used to bake a map for every light here and keep them all forever, which is
   * why it was called `bakeStaticPointShadows`. That allocated one cubemap per
   * lamp — about 327 MB for 50 of them — so that the eight the shader can bind
   * could be read. See `POINT_SHADOW_POOL`.
   *
   * Nothing is baked now. Maps are borrowed from the pool and baked by
   * `updatePointShadows` the first time a light is actually sampled, which is the
   * only moment the result can be seen. Load is correspondingly faster: it no
   * longer renders six passes over the static world for every lamp in the day,
   * most of which were never looked at.
   */
  prepareStaticPointShadows(
    lights: readonly ShadowLight[],
    /**
     * The rectangles this world will shade, so the ones that cast get layers of the same array.
     *
     * **A second parameter on this call rather than a call of its own, because there is one array
     * and `texStorage3D` sizes it once.** A separate `prepareAreaShadows` would either rebuild the
     * array — throwing away every baked lamp — or depend on being called first, and a consumer
     * getting that order wrong would see the rectangles cast and the lamps stop. Optional, so
     * every existing caller is unchanged and allocates exactly what it did before.
     *
     * The name says point and this takes area lights too. It stays, because what it prepares is
     * *the* shadow array and both kinds of light are layers in it — the alternative was a second
     * name for one thing.
     */
    areaLights: readonly AreaLightSource[] = [],
  ): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.preparedLights = lights;
    this.preparedAreaLights = areaLights;
    if (this.pointShadows === null) {
      this.warnAreaShadowsOff(areaLights);
      return;
    }
    /*
     * The array is built here and rebuilt only to grow, because `texStorage3D` is immutable and
     * because a world with three lamps has no use for the storage of twenty-two —
     * `PointShadowArray` carries the full argument. `prepareStaticMaps` forgets every slot
     * assignment anyway, so a rebuild costs the baked images at a moment they were being
     * discarded regardless.
     */
    const extra = areaShadowLayerCount(areaLights);
    const wanted = Math.min(lights.length, POINT_SHADOW_POOL) + LIVE_POINT_SHADOW_MAPS + extra;
    if (this.pointShadowArray === null || this.pointShadowArray.layers < wanted) {
      this.pointShadowArray?.dispose(this.gl);
      this.pointShadowArray = new PointShadowArray(
        this.gl,
        this.quality.pointShadowFaceSize,
        lights.length,
        extra,
      );
      this.pointShadows.forgetEveryImage();
      this.areaShadows?.forgetEveryImage();
    }
    this.pointShadows.prepareStaticMaps(lights.length);
    this.preparedPointLightCount = lights.length;
    /*
     * After the pool, because the area layers begin where it ends and `firstAreaShadowLayer`
     * answers that from the same expression the array sized itself with.
     */
    this.areaShadows?.prepare(areaLights, firstAreaShadowLayer(lights.length));
    this.warnAreaShadowRange(areaLights);
  }

  /**
   * Say once that a rectangle asked to cast and named no range, naming the field.
   *
   * **A warning rather than a throw, because this is reachable from a frame.** `AGENTS.md` says
   * fail fast at init and never throw in the frame loop, and a consumer may re-prepare when its
   * world changes. What it must not be is silent: the picture of a rectangle that declined to cast
   * and one whose range was forgotten is the same picture, and the second is a typo.
   */
  private warnAreaShadowRange(areaLights: readonly AreaLightSource[]): void {
    if (this.warnedAreaShadowRange) return;
    const count = Math.min(areaLights.length, MAX_AREA_LIGHTS);
    for (let slot = 0; slot < count; slot++) {
      const light = areaLights[slot];
      if (light?.castsShadow !== true || castingRange(light) > 0) continue;
      this.warnedAreaShadowRange = true;
      console.warn(
        `Renderer: area light ${slot} declares castsShadow but no usable shadowRange, so it will ` +
          'light through whatever stands in front of it. A rectangle has no radius to take a far ' +
          'plane from — set shadowRange to how far this fixture should occlude, in metres.',
      );
      return;
    }
  }

  /**
   * Say once that a rectangle wants layers the array was not sized for.
   *
   * **This is the area-light shape of the failure `updatePointShadows` warns about above**, and it
   * is just as quiet: `prepareStaticPointShadows` sizes the array — `texStorage3D` and
   * `createTexture` are both immutable — so a consumer that passes its rectangles here and not
   * there gets an array with no room above the pool. Every declaration is then honoured except the
   * storage, the set holds no maps, every layer publishes -1, and the frame is indistinguishable
   * from one whose rectangles declined to cast.
   */
  private warnAreaShadowLayers(): void {
    if (this.warnedAreaShadowLayers) return;
    this.warnedAreaShadowLayers = true;
    console.warn(
      `Renderer: an area light asks to cast into layers this shadow array does not have. The ` +
        'array is sized once, so pass the same rectangles to prepareStaticPointShadows(lights, ' +
        'areaLights) that you pass here — otherwise they light through whatever stands in front ' +
        'of them.',
    );
  }

  /** Say once that a rectangle asked to cast while the array it would read is switched off. */
  private warnAreaShadowsOff(areaLights: readonly AreaLightSource[]): void {
    if (this.warnedAreaShadowsOff) return;
    const count = Math.min(areaLights.length, MAX_AREA_LIGHTS);
    for (let slot = 0; slot < count; slot++) {
      if (areaLights[slot]?.castsShadow !== true) continue;
      this.warnedAreaShadowsOff = true;
      console.warn(
        'Renderer: an area light declares castsShadow while RenderQuality.pointShadows is off. ' +
          'A rectangle reads its occlusion from the same array texture a point light does — ' +
          'WebGL2 guarantees sixteen texture units and the lit pass binds sixteen, so there is no ' +
          'second array to give it. Turn pointShadows on, or the rectangle lights through stone.',
      );
      return;
    }
  }

  /**
   * Per frame: bind the shading pass's exact light set, refresh any sampled map
   * whose source moved, and rebuild the live-caster map nearest the supplied
   * focus. A second live map exists only during its ownership crossfade.
   * Fixed-light world maps remain untouched.
   */
  updatePointShadows(
    lights: readonly ShadowLight[],
    activeWorldIndices: Int32Array,
    activeCount: number,
    liveX: number,
    liveY: number,
    liveZ: number,
    frameDt: number,
    staticCasters: ShadowCasters,
    dynamicCasters: ShadowCasters,
    /*
     * The nearest lights beyond the shaded ones, kept baked before they are wanted.
     * Optional so a consumer that has not been updated still behaves as before.
     */
    warmWorldIndices?: Int32Array,
    warmCount = 0,
    /**
     * The rectangles this frame shades, in the order `selectAreaLights` was given them.
     *
     * **The same list and the same order, which is what makes a slot mean one thing.** The lit
     * pass reads `uAreaShadow*[a]` at the slot it is shading, and those arrays are filled from this
     * list's position — so handing a different order here than to `selectAreaLights` puts one
     * fixture's shadow under another. Optional, so an existing caller is unchanged.
     *
     * Their bakes ride this call rather than one of their own because the budget, the casters and,
     * on the other backend, the encoder are all already here. See `AreaShadowSet.update`.
     */
    areaLights: readonly AreaLightSource[] = [],
  ): void {
    this.releaseRun();
    const pointShadows = this.pointShadows;
    if (pointShadows === null) {
      this.warnAreaShadowsOff(areaLights);
      return;
    }
    /*
     * **A bake into an array that does not exist spends the budget and draws nothing, silently.**
     *
     * `prepareStaticPointShadows` builds the octahedral array — `texStorage3D` is immutable, so it
     * is sized from the world's light count — and it is a separate call a consumer makes once.
     * Until 2026-08-25 forgetting it was completely quiet: this method ran, `selectCastingLights`
     * found lights, the bake budget was spent every frame, and no shadow appeared anywhere. It
     * cost an investigation that produced four confident eliminations, every one of them measuring
     * the missing call rather than the thing it was pointed at.
     *
     * Said once per renderer rather than once per frame, and it names the call to make: the whole
     * failure is that the picture is indistinguishable from a world whose lamps do not cast.
     */
    if (this.pointShadowArray === null) {
      if (!this.warnedNoPointShadowArray) {
        this.warnedNoPointShadowArray = true;
        console.warn(
          'Renderer: updatePointShadows was called before prepareStaticPointShadows, so there ' +
            'is no shadow array to bake into and no point light will cast. Call ' +
            'prepareStaticPointShadows(lights) once, after the lights exist.',
        );
      }
      return;
    }

    /*
     * A light that says it does not cast does not get a cubemap, wherever it came from.
     *
     * `selectPointLights` already leaves such a light out of the *eligible* list, and
     * that was taken for the whole of the promise — but the shaded set is a separate
     * list, a caller passes it here as the set to bind, and a light in it was given a
     * slot and baked whatever it had declared. So `castsShadow: false` held for a lamp
     * out of range and silently failed for the one standing in front of you, which is
     * the only one whose bake anybody would notice.
     *
     * It surfaced as a shadow with nothing to throw it: a lamp that rides the camera
     * declines to cast for exactly that reason, and cast anyway — an invisible object
     * throwing a visible shadow. Pulsing markers in the world are the same story one
     * step quieter: they declared it too, and the courtyard full of them that `castsShadow`
     * was written for was still baking them every frame.
     */
    const casting = selectCastingLights(
      lights,
      activeWorldIndices,
      activeCount,
      this.castingWorldIndices,
    );
    pointShadows.sync(this.castingWorldIndices, casting, warmWorldIndices, warmCount);
    const isCut = this.lampsCut;
    this.lampsCut = false;
    if (isCut) pointShadows.cut();
    pointShadows.updateLiveSelection(
      lights,
      liveX,
      liveY,
      liveZ,
      frameDt,
      this.quality.pointLightFalloff === 'inverseSquare',
      this.quality.movingLampShadows,
    );
    /*
     * Before the bakes below, so an image that completes this frame is bound at no
     * presence at all and ramps from there. Advancing afterwards would give it a
     * frame's worth on the frame it lands, which is most of the pop on a slow frame.
     */
    pointShadows.advance(frameDt);

    /*
     * The whole round — staleness, the chronic demotion, the budget and the live pair — is
     * `runPointShadowBakes`, so the other backend spends its faces in the same order. Every
     * rule in it was bought with a measured frame; see that function.
     */
    runPointShadowBakes(
      pointShadows,
      lights,
      facesFor(isCut, this.quality.pointShadowFacesPerFrame, pointShadows.sampledCount, FACE_COUNT),
      facesFor(isCut, this.quality.liveShadowFacesPerFrame, pointShadows.liveMapCount, FACE_COUNT),
      this.quality.pointShadowRebakeDistance,
      FACE_COUNT,
      this.bakeScratch,
      staticCasters,
      dynamicCasters,
      (map, light, casters, maxFaces) =>
        this.bakeOne(map, light, casters as ShadowCasters, maxFaces),
    );
    if (isCut) pointShadows.advance(Infinity);
    this.updateAreaShadows(areaLights, frameDt, isCut, staticCasters, dynamicCasters);
    /* The chain frost reads, once for the round, for the lights whose glass it drew or cleared. */
    this.pointShadowArray.finishTints(this.gl);
    this.restoreViewport();
  }

  /**
   * The rectangles' own round: their static layers under the same face budget, then their movers.
   *
   * **A separate allocation of the same two numbers rather than what the pool left over**, and the
   * reason is which failure each choice produces. Sharing one budget means a courtyard full of lamps
   * can starve a rectangle indefinitely, and a shadow that never arrives is worse than a shadow
   * that arrives late — the pool's own ordering rule says so. Allocating separately doubles the
   * worst case, and that worst case is bounded: `MAX_AREA_LIGHTS` is four against a pool of twenty,
   * and a fixture's static layer is baked once because a fixture does not move.
   *
   * Which leaves the recurring cost as the live layers alone: `liveShadowFacesPerFrame` shared
   * round-robin across the casting rectangles, of a handful of moving meshes each.
   */
  private updateAreaShadows(
    areaLights: readonly AreaLightSource[],
    frameDt: number,
    isCut: boolean,
    staticCasters: ShadowCasters,
    dynamicCasters: ShadowCasters,
  ): void {
    const set = this.areaShadows;
    if (set === null) return;
    /*
     * **A declaration that no longer matches is re-prepared here rather than trusted.** A layer is
     * fixed for the life of a map and the shader is told its index, so a rectangle that starts or
     * stops casting moves every layer after it — carrying on would publish one fixture's layer
     * under another, which is its shadow appearing under the wrong light. The array itself is only
     * resized by `prepareStaticPointShadows`, so this cannot grow it: a world that adds a casting
     * rectangle without re-preparing gets no layer for it rather than a layer that does not exist.
     */
    if (!set.matchesDeclaration(areaLights)) {
      const first = firstAreaShadowLayer(this.preparedPointLightCount);
      const layers = this.pointShadowArray?.layers ?? 0;
      if (first + areaShadowLayerCount(areaLights) <= layers) set.prepare(areaLights, first);
      else {
        if (areaShadowLayerCount(areaLights) > 0) this.warnAreaShadowLayers();
        if (set.castingCount > 0) set.release();
      }
    }
    set.update(
      areaLights,
      frameDt,
      facesFor(isCut, this.quality.pointShadowFacesPerFrame, areaLights.length, FACE_COUNT),
      facesFor(isCut, this.quality.liveShadowFacesPerFrame, areaLights.length, FACE_COUNT),
      this.quality.pointShadowRebakeDistance,
      FACE_COUNT,
      this.areaBakeScratch,
      staticCasters,
      dynamicCasters,
      (map, light, range, near, casters, maxFaces) =>
        this.bakeAreaOne(map, light, range, near, casters as ShadowCasters, maxFaces),
    );
    /*
     * Resolved once a frame here rather than per pass bind, because it needs the light *list* and
     * the binder only has the buffer. The point pool resolves at bind time for the opposite
     * reason: it already holds everything it needs.
     */
    if (isCut) set.finishFades();
    set.resolve(areaLights, this.resolvedAreaShadows);
    /* As the array stores them: 2L once glass has interleaved it. See `strideLayers`. */
    const stride = this.pointShadowArray?.stride ?? 1;
    strideLayers(this.resolvedAreaShadows.layer, stride);
    strideLayers(this.resolvedAreaShadows.liveLayer, stride);
  }

  /**
   * Every point-shadow bake, under the one set of conventions all of them need.
   *
   * **It exists because the bracket was written on one of the two bake paths and not the other.**
   * A point-shadow face is rendered from a light matrix `depthConvention.ts` deliberately leaves
   * conventional, so the pass has to compare and clear conventionally too. `bakeAreaOne` did that;
   * `bakeOne` — the ordinary lamp, which is nearly every point shadow a scene has — ran under the
   * frame's own `GEQUAL` against a scratch cleared to 0, so every fragment won or lost the wrong
   * comparison. That does not look broken. It looks *shaded*, which is why it outlived nine
   * attempts at reversed depth and was only named by neutralising the term and watching the
   * backends agree.
   *
   * Both callers go through here now, and the state is set unconditionally: conventional depth is
   * already in this configuration, so there is no branch to forget.
   */
  private bakePointShadow(drawCasters: ShadowCasters, bake: () => number): number {
    const { gl } = this;
    this.pointShadowCasters = drawCasters;
    // `PointShadowMap.bake` disables culling for the faces it renders, so a
    // scatter batch inside it must not switch culling back on between them.
    this.depthPassCullsFaces = false;
    setDepthCompare(gl, glShadowDepthFunc(gl));
    gl.clearDepth(SHADOW_DEPTH_CLEAR);
    try {
      return bake();
    } finally {
      /* Back to the frame's sense, which `beginShadowPass` leaves the same way. */
      setDepthCompare(gl, this.reversedDepth ? gl.GEQUAL : gl.LEQUAL);
      gl.clearDepth(this.depthClear);
      this.pointShadowCasters = null;
      this.depthPassCullsFaces = true;
    }
  }

  /** Spend up to `maxFaces` on one rectangle's layer, from its centre. */
  private bakeAreaOne(
    map: PointShadowMap,
    light: AreaLightSource,
    range: number,
    near: number,
    drawCasters: ShadowCasters,
    maxFaces: number,
  ): number {
    const { gl } = this;
    /*
     * **`DEFAULT_SOURCE_RADIUS` rather than the rectangle's extent**, and it is the same argument
     * `AreaShadowSet.update` passes to `matchesSource` for the same reason: the emitter's size is
     * read by the *filter*, in the shader, and never by the bake. The two have to agree or the
     * map is stale on every frame it is checked — `pointShadowImage.ts` records that exact bug
     * from two readers disagreeing about this argument's default.
     */
    return this.bakePointShadow(drawCasters, () =>
      map.bake(
        gl,
        light.x,
        light.y,
        light.z,
        range,
        this.drawPointShadowFace,
        near,
        DEFAULT_SOURCE_RADIUS,
        maxFaces,
        this.pointGlass,
      ),
    );
  }

  /** Spend up to `maxFaces` on this map, returning how many it used. */
  private bakeOne(
    map: PointShadowMap,
    light: ShadowLight,
    drawCasters: ShadowCasters,
    maxFaces: number,
  ): number {
    const { gl } = this;
    return this.bakePointShadow(drawCasters, () =>
      map.bake(
        gl,
        light.x,
        light.y,
        light.z,
        light.radius,
        this.drawPointShadowFace,
        light.shadowNear,
        light.sourceRadius,
        maxFaces,
        this.pointGlass,
      ),
    );
  }

  /**
   * Draw into a rectangle of the canvas, on its own terms.
   *
   * For a *portrait*: a character preview standing in a box on a menu, lit and framed by
   * whatever the caller wants, with nothing of the world in it. The scissor is what makes
   * that true — the clear only touches the box, so the frame already drawn survives around
   * it, and only the meshes the caller issues appear inside.
   *
   * Kept as a pair of calls rather than a callback so the caller's draw sequence reads the
   * same inside a box as outside one: `beginInset`, bind a pass, draw meshes, `endInset`.
   * It returns the **aspect** of the rectangle it set up, for the camera that will fill it.
   *
   * The rectangle is in **CSS pixels with the DOM's top-left origin** — a `DOMRect`, in
   * other words, which is what a caller actually has. The first version took GL's own
   * convention and left the caller to scale by the device pixel ratio and flip the y axis;
   * that is arithmetic about *this* object's canvas, so it belongs here. A caller doing it
   * has two chances to be wrong about somebody else's state, and on a high-DPI screen the
   * mistake is a box in the wrong place at the wrong size.
   *
   * **`clearColor: null` keeps the picture and clears only depth**, which is the
   * difference between an object *in* the frame and an object in a box cut out of it.
   * A backdrop is right for a preview inside a panel, where the box is furniture and a
   * dark case is what makes a small object read. It is wrong the moment the same inset
   * is used over a live frame: the caller gets a filled rectangle pasted onto the
   * picture, whatever colour it picks, because any colour that is not the scene is a
   * rectangle. Depth alone still puts the meshes in front of everything already drawn
   * inside the box, which is what a caller compositing over its own frame wants.
   */
  beginInset(rect: InsetRect, clearColor: Vec3 | null): number {
    this.releaseRun();
    const { gl } = this;
    const cssWidth = Math.max(this.cssBox.width, 1);
    const cssHeight = Math.max(this.cssBox.height, 1);
    /*
     * Canvas-relative, not viewport-relative. A `DOMRect` is measured from the viewport and
     * the canvas is not obliged to fill it — the difference is silent and looks like a box
     * drawn in the wrong place, which is the hardest kind of mistake to attribute.
     */
    const origin = this.canvas.getBoundingClientRect();
    // The renderer owns the canvas, so it is the only thing that should be doing this
    // arithmetic: a caller converting CSS pixels into drawing-buffer pixels *and* flipping
    // the origin is a caller with two chances to be wrong about somebody else's state.
    const scaleX = this.canvas.width / cssWidth;
    const scaleY = this.canvas.height / cssHeight;
    const left = rect.left - origin.left;
    const top = rect.top - origin.top;
    const w = Math.max(1, Math.round(rect.width * scaleX));
    const h = Math.max(1, Math.round(rect.height * scaleY));
    const x = Math.round(left * scaleX);
    const y = Math.round((cssHeight - top - rect.height) * scaleY);

    setViewport(gl, x, y, w, h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x, y, w, h);
    if (clearColor === null) {
      // Depth only. The frame behind survives, so what is drawn next sits over the
      // scene rather than over a rectangle of flat colour.
      gl.clear(gl.DEPTH_BUFFER_BIT);
    } else {
      const clear = this.clearOf(clearColor);
      /* Over a page the alpha is how much of it shows, and an inset's background shows none. */
      gl.clearColor(clear[0], clear[1], clear[2], this.overPage ? 0 : 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
    /*
     * The aspect of the pixels the viewport *actually* got, returned rather than left for
     * the caller to work out again. Two calculations of one number is how a camera ends up
     * composing for a rectangle that does not exist, and the rounding above means the CSS
     * ratio and this one are not always identical.
     */
    return w / h;
  }

  /**
   * Hand a rectangle of the frame to a 2D canvas, at its own pixel size.
   *
   * For content that has to appear *in front of* the page rather than behind it. The
   * menu's panels carry `backdrop-filter: blur(6px)`, so anything drawn into the canvas
   * underneath a panel — including an inset in a hole cut through one — is shown blurred,
   * by design: the world behind a menu is meant to be out of focus. A character preview
   * shown through that hole inherits the blur along with everything else.
   *
   * A copy is what escapes it. The pixels become an ordinary image inside a DOM element,
   * so the blur has nothing to do with them. It is one `drawImage` of a few tens of
   * thousands of pixels, GPU-side, which is cheaper than any of the alternatives — a second
   * WebGL context, or a mask cut out of the blurring layer and kept in step with the
   * element it is hiding.
   *
   * **Must be called in the same task as the draw.** A WebGL drawing buffer is only
   * guaranteed readable until the page composites; afterwards this copies black. That is
   * the same rule the still export learned the hard way.
   */
  copyRegionTo(rect: InsetRect, target: HTMLCanvasElement): void {
    this.releaseRun();
    const origin = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / Math.max(this.cssBox.width, 1);
    const scaleY = this.canvas.height / Math.max(this.cssBox.height, 1);
    const sw = Math.max(1, Math.round(rect.width * scaleX));
    const sh = Math.max(1, Math.round(rect.height * scaleY));
    // Sized to the source, so the copy is pixel-for-pixel and never resampled. Written
    // only when it changes: assigning width or height clears the canvas.
    if (target.width !== sw || target.height !== sh) {
      target.width = sw;
      target.height = sh;
    }
    const ctx = target.getContext('2d');
    if (ctx === null) return;
    ctx.drawImage(
      this.canvas,
      Math.round((rect.left - origin.left) * scaleX),
      Math.round((rect.top - origin.top) * scaleY),
      sw,
      sh,
      0,
      0,
      sw,
      sh,
    );
  }

  /**
   * Fill a rectangle of the frame with one flat colour, blended.
   *
   * The plain surface an overlay is read against. Neither of the two things that
   * could nearly do this actually can: `beginInset` *clears*, so it is opaque by
   * definition, and `TextRenderer.setPlate` builds its rectangle from one lit cube
   * per cell — correct for a keycap and a grid of seams at panel size.
   *
   * `rect` is in CSS pixels from the top-left of the **canvas** — `cssWidth` and
   * `cssHeight`'s space, which is what an overlay laying itself out already has.
   * Deliberately *not* `beginInset`'s viewport-relative `DOMRect`: that one takes
   * what its callers hold, which is a measured DOM element, and this one takes what
   * its callers hold, which is a rectangle they computed against the frame. The two
   * spaces differ exactly when the canvas does not fill the window — a letterboxed
   * export — so a single convention would be silently wrong on one side or the
   * other in the case that matters most.
   *
   * Depth-test off and depth writes off: this is furniture drawn over a finished
   * frame, and it must neither be occluded by the scene nor occlude what is drawn
   * after it.
   */
  fillPanel(rect: InsetRect, color: Vec3, alpha: number): void {
    this.releaseRun();
    if (alpha <= 0 || rect.width <= 0 || rect.height <= 0) return;
    /* Counted against no ceiling: the other backend refuses past its own, and a consumer here
       should be able to see that coming. See `budget.ts`. */
    this.panelBudget.ask();
    const { gl } = this;

    gl.useProgram(this.panelProgram);
    gl.bindVertexArray(this.panelVao);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    /*
     * And culling, which is on for the life of the renderer because the world is
     * solid. A screen-space quad has no meaningful facing, and the y flip into clip
     * space reverses its winding — so with culling left on this draws nothing at
     * all, silently and with no GL error.
     */
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    blendCovering(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.uniform4f(this.panelUniforms['uRect'] ?? null, rect.left, rect.top, rect.width, rect.height);
    gl.uniform2f(
      this.panelUniforms['uViewport'] ?? null,
      Math.max(this.cssBox.width, 1),
      Math.max(this.cssBox.height, 1),
    );
    /* Identity: this backend's clip space is the one the shader was written against. */
    gl.uniformMatrix4fv(this.panelUniforms['uClipCorrection'] ?? null, false, IDENTITY_MAT4);
    gl.uniform3fv(this.panelUniforms['uColor'] ?? null, color);
    gl.uniform1f(this.panelUniforms['uAlpha'] ?? null, alpha);
    /* An interface: the screen encode, never the curve. See `interfaceGrade`. */
    gl.uniform1i(this.panelUniforms['uOutputTransform'] ?? null, interfaceGrade(this.passGrade()));
    gl.uniform1f(this.panelUniforms['uOutputExposure'] ?? null, 1);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
  }

  /** Give the whole canvas back. Safe to call without a matching `beginInset`. */
  endInset(): void {
    this.releaseRun();
    if (this.contextLost) return;
    const { gl } = this;
    gl.disable(gl.SCISSOR_TEST);
    this.restoreViewport();
  }

  /** The camera and the light the pass is bound with, and whether it is one that a far view model is seen through. */
  private boundCamera: Camera | null = null;
  private boundEnvironment: Environment | null = null;
  private seesFarther = false;
  private readonly farther = fartherCamera();

  /** Bind the pass again with depth that begins at `nearest`, or as it was at 0. */
  private seeFarther(nearest: number): void {
    const { boundCamera: camera, boundEnvironment: env } = this;
    if (camera === null || env === null || (nearest <= camera.near && !this.seesFarther)) return;
    this.seesFarther = nearest > camera.near;
    this.bindMeshPass(this.farther.of(camera, nearest), env);
  }

  /**
   * Draw what follows as a **view model**, in the nearest sliver of depth, until `endViewModel`.
   *
   * A first-person view model — arms and a held weapon — drawn with the frame's camera, or with one
   * of its own through `bindMeshPass`, lands in front of anything past the near plane without the
   * world's depth being cleared, so every pass that reads depth afterwards still sees the world.
   * `share` is how much of the range it takes, 1% by default. See `viewModel.ts` for what it gives
   * up, which includes temporal reconstruction: draw a view model with multisampling.
   *
   * Not inside an inset: an inset has its own depth, cleared for it, and needs no squeeze.
   *
   * `nearest` is for one that is far away, a marker over a map: how many metres off the nearest of it is, or a little less. Its
   * depth begins there, and it keeps its own order at any distance; what lies nearer is cut off.
   */
  beginViewModel(share = VIEW_MODEL_DEPTH_SHARE, nearest = 0): void {
    this.releaseRun();
    this.seeFarther(nearest);
    if (this.contextLost) return;
    viewModelDepthRange(this.reversedDepth, share, this.viewModelRange);
    this.gl.depthRange(this.viewModelRange[0], this.viewModelRange[1]);
    this.viewModelActive = true;
  }

  /** Give the whole depth range back. Safe to call without a matching `beginViewModel`. */
  endViewModel(): void {
    this.releaseRun();
    this.seeFarther(0);
    this.viewModelActive = false;
    if (this.contextLost) return;
    this.gl.depthRange(0, 1);
  }

  /** Whether a view model is being drawn, so `endFrame` can close one the caller left open. */
  private viewModelActive = false;
  private readonly viewModelRange: [number, number] = [0, 1];

  /**
   * How much speed blur the frame about to be drawn should resolve with, 0 to 1.
   *
   * Set before `beginFrame`, held until changed, and ignored entirely when screen effects
   * are off. A *renderer* parameter rather than a scene one: it describes how the finished
   * image is presented, not anything in the world, which is why nothing about the world has
   * to know it exists.
   */
  setSpeedRush(strength: number): void {
    this.releaseRun();
    this.rushStrength = Math.min(Math.max(strength, 0), 1);
  }

  /**
   * How much of the frame's camera motion blur to apply, 0 to 1. Scales `cameraMotionBlur`.
   *
   * **A ceiling and a dial, rather than one number.** `cameraMotionBlur` is
   * construction-time because it decides whether the pass exists at all; this decides how
   * much of it a given frame wants, and a frame is exactly the granularity that matters.
   * Blur that is always on is not a speed cue, it is a filter: a viewer stops reading it
   * within seconds, and it costs eight taps on every moving pixel while doing so. Reported
   * from play, twice, by two different people, one of whom turned the setting off inside a
   * minute.
   *
   * So a caller ramps it with whatever "fast" means in its world. 1 keeps what a scene
   * written before this got, so nothing changes for anyone who does not call it.
   *
   * Set before `beginFrame` and held until changed, like `setSpeedRush`, which it sits
   * beside for the same reason: both describe how the finished image is presented rather
   * than anything in the world.
   *
   * `maxShare` is the longest smear, as a share of the frame (0.03 unless given, at most half): a
   * fast turn softens the frame rather than erasing it. **Each drawn object's own motion is
   * followed only under a reconstruction on WebGPU**, which draws the motion target it reads; here,
   * and on WebGPU without one, the camera's motion alone smears the frame, and a draw that names
   * where it was last frame is told so once.
   */
  setCameraMotionBlur(scale: number, maxShare = MOTION_BLUR_MAX_UV): void {
    this.releaseRun();
    this.motionBlurScale = Math.min(Math.max(scale, 0), 1);
    this.motionBlurMax = clampMotionShare(maxShare);
  }

  /** The longest smear, as a share of the frame. See `setCameraMotionBlur`. */
  private motionBlurMax = MOTION_BLUR_MAX_UV;
  private warnedObjectBlur = false;

  /**
   * The camera has cut: this frame is a new shot, not the next moment of the last one.
   *
   * **Everything temporal reprojects through the previous frame's view**: the motion blur measures
   * its smear against it, and the temporal resolve reads its history through it. A cut is a jump
   * the renderer cannot tell from a fast camera, so without this a transport that seeks, a respawn
   * or an edit smears its first frame along the whole jump and blends in a picture of somewhere
   * else. The caller knows it cut; this is how it says so, before the frame's `beginFrame`.
   *
   * What it gives up is one frame of history: the frame after a cut has no blur and no temporal
   * blend, as the first frame of a session has none.
   *
   * **And what fades in for a camera that moves is there at once**: the shadows of the lamps it cuts to, which are otherwise drawn a few faces a frame and then faded
   * in, and the hand-over between two of them; and the radius of a light field. For the shadows it has to be said before `updatePointShadows`, and that frame costs what
   * their drawing does.
   *
   * **A reconstructing renderer depends on it**: its history is the last shot's, and without this
   * call a cut blends that shot into the first frames of the next. Nothing detects a cut on the
   * caller's behalf, deliberately — a fast pan and a cut look alike from here.
   */
  cameraCut(): void {
    this.releaseRun();
    this.lampsCut = true;
    this.lightField?.cut();
    this.hasPreviousView = false;
    this.temporalHistory.invalidate();
    /* The eye was adapted to the last shot. */
    this.sceneTarget?.cutExposure();
  }

  /**
   * **Eye adaptation**: how far the frame's exposure follows its own brightness, 0 to 1, and the
   * seconds since the last frame. 0 is off and the default, and at 0 nothing is metered or allocated.
   *
   * The finished scene is metered on the GPU each frame — the log-mean of its luminance — and a
   * held brightness moves toward it at a fixed rate, about 78% of the way in a second; the composite
   * then scales scene light toward middle grey by \`strength\` of the stops between them, at most six
   * either way. So a shaded courtyard floor opens up the way a camera or an eye would, and
   * \`setOutputExposure\` becomes a bias on top: a night kept darker than a day is a bias under one.
   * **The time is the caller's**, because the engine takes time from its caller; a held capture
   * passes 0 and holds. \`cameraCut\` snaps it, so a new shot is metered rather than eased into.
   *
   * What it gives up is regional metering: every pixel counts the same. Needs \`screenEffects\` and
   * \`hdrScene\`, and says so once rather than doing nothing. See \`shaders/exposure.ts\`.
   */
  setAutoExposure(strength: number, dtSec: number): void {
    this.releaseRun();
    if (this.sceneTarget === null || !this.quality.hdrScene) {
      this.warnLookWithoutComposite(strength);
      return;
    }
    this.sceneTarget.setAutoExposure(strength, dtSec);
  }

  /**
   * **Local exposure**: how far each region of the frame is brought toward the frame's own
   * brightness, 0 to 1. 0 is off and the default, and at 0 nothing more is measured or allocated.
   *
   * A tone curve maps one range, and a sunlit courtyard is two: its shaded arcades hold a fiftieth
   * of the light on its sunlit paving, so exposed for either the other is black or white. This moves
   * each region `strength` of the stops between it and the frame's held brightness, at most three,
   * read from a bilateral grid over the exposure meter's tiles, so shade beside sun is lifted as
   * shade rather than as the average of the two. The eye's held brightness is what regions move
   * toward, so it is measured whether or not `setAutoExposure` is on; with adaptation off the frame
   * as a whole keeps the exposure it was given. About 0.5 is a photograph's latitude, and 1 is a
   * frame with no light and shade left in it.
   *
   * What it gives up is contrast between regions, which is the point, and a halo a tile wide where
   * two regions of one brightness band differ. Needs `screenEffects` and `hdrScene`, and says so
   * once rather than doing nothing. See `shaders/localExposure.ts`.
   */
  setLocalExposure(setting: number | LocalExposureOptions): void {
    this.releaseRun();
    if (this.sceneTarget === null || !this.quality.hdrScene) {
      this.warnLookWithoutComposite(typeof setting === 'number' ? setting : 1);
      return;
    }
    this.sceneTarget.setLocalExposure(setting);
  }

  /**
   * Where ambient occlusion fades out with distance: whole up to `distance` metres from the eye and
   * gone `radius` metres past it, so the far depth buffer's steps — a sky dome kilometres off, a
   * mountain range — are not shaded in rings, and those pixels skip the occlusion's sampling.
   *
   * A distance that is not a finite number at or above zero is no fade, which is the default, and
   * `Infinity` reads as "never fades"; a radius below zero is a cut at `distance`. Set before
   * `endFrame` and held until changed, like `setDepthOfField`. Nothing at all when
   * `ambientOcclusion` is 0. See `occlusionFade.ts` for what it gives up.
   */
  setAmbientOcclusionFade(distance: number, radius: number): void {
    this.releaseRun();
    resolveOcclusionFade(distance, radius, this.aoFade);
  }

  /**
   * Where this frame's lens is focused, how deep the sharp zone is, and how much of the ceiling
   * to take.
   *
   * **The ceiling-and-dial split `setCameraMotionBlur` argues for, with a third number that is
   * neither.** `depthOfField` is construction-time and decides how far a defocused point may
   * spread, which is what the effect *costs*; `scale` decides how much of that this frame wants,
   * so 0 turns it off for a moment without paying for it. `distance` and `range` are not a
   * fraction of anything — they are where the camera is looking, in metres, and a caller changes
   * them when the subject moves.
   *
   * **Racking focus is the caller's, and that is the same boundary `setOutputExposure` draws.** A
   * game knows what its camera is looking at; the renderer could only find out by reading a depth
   * sample back a frame late. Easing `distance` toward a target is two lines wherever that state
   * already lives, and the clock belongs to the caller in this engine.
   *
   * `range` is clamped above zero because it is the divisor of the ramp: at zero, every pixel not
   * exactly on the plane would be at full blur, which is a different effect and not one anybody
   * asked for.
   *
   * Set before `beginFrame` and held until changed, like `setSpeedRush` and
   * `setCameraMotionBlur` beside it. Ignored entirely when `depthOfField` is 0.
   */
  setDepthOfField(distance: number, range: number, scale = 1): void {
    this.releaseRun();
    this.focusDistance = Number.isFinite(distance) ? Math.max(distance, 0) : 0;
    this.focusRange = Number.isFinite(range) ? Math.max(range, 1e-3) : 1e-3;
    this.dofScale = Math.min(Math.max(scale, 0), 1);
  }

  /** Where the lens is focused and how deep the sharp zone is, in metres. See `setDepthOfField`. */
  private focusDistance = 0;
  private focusRange = 1;
  /** How much of `depthOfField` this frame takes. See `setDepthOfField`. */
  private dofScale = 1;
  /** The inverse projection, and the four elements of it a depth-to-distance needs. */
  private readonly dofInvProjection = new Float32Array(16);
  private readonly dofDepthToView = new Float32Array(4);

  /**
   * How much of the frame's bloom to apply, 0 to 1. **Scales** `bloom`, like
   * `setCameraMotionBlur` scales `cameraMotionBlur`.
   *
   * A scale rather than a replacement, and the distinction is worth being explicit about
   * because the setter beside this one — `setOutputExposure` — is the other kind. A grade has
   * no natural full value to take a fraction of, so exposure replaces. A strength does: how
   * much a world blooms is that world's look, decided once, and what a frame gets to say is
   * how much of it this moment wants. So `bloom: 0.4` with `setBloom(0.5)` is 0.2, and a
   * caller that never calls this keeps exactly what it asked for at construction.
   *
   * That is also what keeps a quality profile meaningful: a part that cannot afford the effect
   * has it capped in one place rather than in every frame that sets a dial.
   *
   * Set before `beginFrame` and held until changed. Ignored entirely when `bloom` is 0, since
   * the chain is never built.
   *
   * **`threshold` moves `bloomThreshold` for this frame and every one after**, in the same scene
   * units. A threshold is compared before exposure is applied, so one fixed at construction means a
   * different brightness on screen at every exposure. That is harmless while exposure stands still
   * and wrong for a day whose exposure spans 2.5 to 14: a courtyard blooming at noon, or candles
   * never blooming at night. A caller whose exposure moves passes what it wants on screen over the
   * exposure. Omitted leaves it where it was, so a caller that never passes one keeps the profile's.
   *
   * **`response` is how a colour comes in past the threshold and what colour each octave of the
   * halo takes** — a ramp in place of the subtraction, and a tint a level — held until moved like
   * the threshold; `null` goes back to the subtraction and white. See `BloomResponse`: it is what
   * matches a stage built for another engine's bloom, whose tints are how a strength past 1 is
   * asked for.
   */
  setBloom(scale: number, threshold?: number, response?: BloomResponse | null): void {
    this.releaseRun();
    this.bloomScale = Math.min(Math.max(scale, 0), 1);
    if (threshold !== undefined) this.bloomThresholdSet = bloomThresholdOf(threshold);
    if (response !== undefined) resolveBloomResponse(response, this.bloomResponse);
  }

  /**
   * How thick the air is, this frame: a global participating medium filling the whole frustum.
   *
   * **The dial beside `globalMediumSteps`' ceiling**, on the split every other effect here uses.
   * The profile says what a march may cost, and this says what the weather is doing — so a game
   * can walk into a fog bank without the settings screen changing under it, and a device that
   * cannot afford a medium never draws one however thick the game says the air is.
   *
   * `density` is extinction per metre and **0 is a real off**: no target is allocated, no march
   * runs and no composite is drawn, so a frame at 0 is identical to a build with the feature
   * absent rather than merely close to it. Everything else is optional and holds until changed:
   * `albedo` is how much of what the air takes out comes back as light, `anisotropy` is the
   * Henyey-Greenstein g that makes haze glow toward a low sun, and `maxDistance` is where the
   * search for light to scatter stops — not where the fog stops, which is what extinction says.
   *
   * This is the air, not a beam. `drawLightVolume` is a shaft somebody placed inside a hull;
   * this is everything between the camera and whatever the frame already drew, and it is the one
   * of the two that can put the shape of a doorway on a floor.
   */
  setGlobalMedium(
    density: number | GlobalMediumSettings,
    albedo?: number | Vec3,
    anisotropy?: number,
    maxDistance?: number,
  ): void {
    this.releaseRun();
    this.mediumOptions = resolveGlobalMediumSettings(density, albedo, anisotropy, maxDistance);
  }

  /** This frame's medium. Off until a caller says otherwise. See `setGlobalMedium`. */
  private mediumOptions: ResolvedGlobalMedium = resolveGlobalMedium(DEFAULT_GLOBAL_MEDIUM);
  /** The lamps the medium is lit by, and the lit stage's lamps they come from, refilled a frame. */
  private readonly mediumLamps = createResolvedMediumLamps();
  private readonly mediumLights = createResolvedPointLights();
  /** Built on the first frame that asks for a medium, and never on one that does not. */
  private medium: GlobalMediumPass | null = null;

  /**
   * How far this frame's scene is scaled into the tone curve. Replaces `outputExposure`.
   *
   * **The same ceiling-and-dial split as `setCameraMotionBlur`, for the same reason.**
   * `outputExposure` is construction-time and is a *grade*: it says how this world's light
   * levels are meant to sit in the curve. What it cannot express is that one scene has both a
   * lit showroom and a dark interior in it, which is where a single exposure is wrong twice —
   * blown out in the room and unreadable inside. So a frame gets to say what it wants, and a
   * caller that never says anything keeps the grade it asked for at construction.
   *
   * **Adaptation is the caller's, and that is a deliberate boundary rather than a shortcut.**
   * A game knows it walked into a cave; the renderer can only find out by measuring pixels a
   * frame late. Easing toward a target is two lines wherever the state already lives, and the
   * clock belongs to the caller in this engine — see the determinism rules. What the engine
   * *could* add on top, and has not, is the measurement half: a mip of the scene target read as
   * an average luminance and smoothed in a 1x1 ping-pong, so a scene that cannot say what it is
   * looking at gets a number anyway. RENDERING.md §4 has that written down as what is left.
   *
   * Ignored unless `outputTransform` is `aces`, because there is no curve to be exposed into
   * otherwise. Clamped above zero: a zero exposure is a black frame, and a negative one is a
   * black frame with a sign error in it.
   */
  setOutputExposure(exposure: number): void {
    this.releaseRun();
    this.exposure = Number.isFinite(exposure)
      ? Math.max(exposure, 1e-3)
      : this.quality.outputExposure;
  }

  /**
   * The `filmic` curve this and every later frame is graded through, until it is set again: a
   * grading volume's five numbers, solved once here into the constants the resolve reads. Ignored
   * unless `outputTransform` is `filmic`. A number out of range is clamped into it and said once,
   * since a frame loop must not throw. See `filmicCurve.ts`.
   */
  setFilmicCurve(curve: FilmicCurve): void {
    this.releaseRun();
    if (resolveFilmicCurve(curve, this.filmConstants) && !this.warnedFilmClamped) {
      this.warnedFilmClamped = true;
      console.warn(FILMIC_CLAMPED);
    }
  }

  private warnedFilmClamped = false;

  /**
   * The range the frame goes out in: `'high'` where the profile asked for `highDynamicRange`, the
   * frame holds light past white and the display shows it — on WebGPU — and `'standard'` otherwise.
   * **Always standard here**: this backend draws into a canvas of eight bits a channel, which has
   * nothing above white to show. Typed as the question rather than this backend's answer, because
   * the shared surface is derived from this class.
   */
  readonly displayRange: DisplayRange = 'standard';

  /** Why it is that range, in words, for a game choosing its look and for a bug report. */
  get displayRangeReason(): string {
    return this.quality.highDynamicRange
      ? 'WebGL2 draws into an eight-bit canvas, which has no range above white'
      : 'highDynamicRange was not asked for';
  }

  /**
   * How bright paper white and the display's peak are, in one unit, held until changed: their
   * ratio is how far above white the highlights may run where `displayRange` is `'high'`, and
   * nothing changes where it is standard, which is always here.
   */
  setDisplayLuminance(paperWhite: number, peak: number): void {
    this.releaseRun();
    void paperWhite;
    void peak;
  }

  /**
   * Composite a flat colour over the finished frame — for a cut dipping to white or to black.
   *
   * `alpha` 0 leaves the picture untouched and is the default; 1 replaces it outright. Nothing
   * else on this renderer can reach either end: `setOutputExposure`'s own guard clamps above
   * zero, so black is unreachable by design, and white is not an exposure at all under `aces`,
   * which is built to roll off rather than clip — driving exposure up gives a bloomed, tinted,
   * still-legible frame, which is a different effect and a nice one. A veil is the operation
   * that gap was missing, not a knob left unturned on an existing one.
   *
   * **Composited after the tone map, before grain and vignette. That is a ruling, not a
   * measurement, and it is written out here because a caller reading this is exactly who needs
   * it.**
   *
   * After the tone map, because a transition has to hit exact black and exact white
   * deterministically: `setFrameVeil(0, 0, 0, 1)` must be pure black and
   * `setFrameVeil(1, 1, 1, 1)` pure white. Compositing before a curve built to roll off makes
   * "full white" an asymptote no caller could solve for — the same trap `setOutputExposure` is
   * already in, and this must not be that.
   *
   * Before grain and vignette, because that is the complaint this replaces: painted on top of
   * an already-finished frame, a dip to black flattens grain and a vignette instead of taking
   * them down with it, which reads as a sheet laid over the picture rather than the picture
   * going dark. Composited here, ahead of anything that still runs after the grade, a dip fades
   * the whole image together.
   *
   * This also answers the bloom question by construction rather than by choice: bloom is
   * resolved upstream of this pass, from the pre-tonemap scene — see `SceneTarget.resolve` —
   * so a veil composited here never feeds it. That is the right side of its own framing: a dip
   * is a cut rather than a light, and a veil that bloomed would mean dipping to white lit the
   * whole frame instead of covering it.
   *
   * **Cleared with the frame, unlike `setSpeedRush` and `setCameraMotionBlur` beside it: one
   * call per frame, and a frame that does not call it draws with no veil at all**, rather than
   * inheriting whatever the last cut left behind. A transition that forgets to turn itself off
   * is a worse failure than one that forgets to turn on, which is why this resets in `endFrame`
   * where those two are held until changed.
   *
   * Costs nothing at zero: the shader's `withVeil` is a single comparison that hands the pixel
   * back unmixed, and nothing extra is allocated on the CPU side to reach it.
   */
  setFrameVeil(r: number, g: number, b: number, alpha: number): void {
    this.releaseRun();
    this.veilColor[0] = Math.min(Math.max(r, 0), 1);
    this.veilColor[1] = Math.min(Math.max(g, 0), 1);
    this.veilColor[2] = Math.min(Math.max(b, 0), 1);
    this.veilAlpha = Math.min(Math.max(alpha, 0), 1);
  }

  /**
   * The colour grade this and every later frame applies, until it is set again.
   *
   * A lookup table over **display** values, applied after the tone curve and before the veil —
   * `colourGrade.ts` argues both placements and `uGradeLut`'s own comment in `rush.ts` states
   * them. Held rather than per-frame, so a consumer sets it once; the table is uploaded only
   * when the object it was given changes, which makes calling this from a frame loop free.
   *
   * **It needs `screenEffects`, and says so rather than doing nothing.** Without a composite
   * every forward pass is the last thing to touch the frame and grades itself, so there is no
   * single place a look could be applied — the same rule and the same words `hdrScene` already
   * carries. A silent no-op here would be a consumer wondering why their grade does not apply,
   * which is precisely the failure this engine's rules exist to prevent. Once per renderer,
   * because a consumer setting a grade every frame would otherwise flood a console.
   */
  setColourGrade(lut: ColourGradeLut | null, strength = 1): void {
    this.releaseRun();
    if (this.sceneTarget === null) {
      if (lut !== null && !this.warnedGradeWithoutComposite) {
        this.warnedGradeWithoutComposite = true;
        console.warn(
          '[driftengine] setColourGrade needs `screenEffects`: without a composite every pass ' +
            'is the last thing to touch the frame and grades itself, so there is nowhere to ' +
            'apply a look once. The grade was not applied.',
        );
      }
      return;
    }
    this.sceneTarget.setColourGrade(lut, strength);
  }

  /**
   * How strongly the lens darkens the frame's corners, held until changed: 0 is none, 0.5 is about
   * 1.2 stops at the corner. Applied to scene light before the tone curve, as a lens loses light;
   * see `filmLook.ts`. Needs `screenEffects`, and says so once rather than doing nothing.
   */
  setVignette(strength: number): void {
    this.releaseRun();
    if (this.sceneTarget === null) {
      this.warnLookWithoutComposite(strength);
      return;
    }
    this.sceneTarget.setVignette(strength);
  }

  /**
   * The lens's colour fringe, held until changed: `intensity` is a percentage, 0 is none, and red
   * and green are pulled toward the centre by their wavelength's distance from blue, growing from
   * `start` — a share of the half-frame, 0 the centre — to the whole of it at the edge. Applied to
   * scene light at the composite's first read. Needs `screenEffects`, and says so once rather than
   * doing nothing. See `shaders/fringe.ts`.
   */
  setChromaticAberration(intensity: number, start = 0): void {
    this.releaseRun();
    if (this.sceneTarget === null) {
      this.warnLookWithoutComposite(intensity);
      return;
    }
    this.sceneTarget.setChromaticAberration(intensity, start);
  }

  /**
   * Film grain, held until changed: an amplitude in display values (0 is none, 0.03 is a fine
   * grain) and this frame's seed. **The seed is the caller's**, because the engine takes time from
   * its caller: pass a new one each frame for grain that moves, and the same one for a still that
   * is identical run to run. Applied last, after the grade and the veil; see `filmLook.ts`.
   */
  setFilmGrain(strength: number, seed: number): void {
    this.releaseRun();
    if (this.sceneTarget === null) {
      this.warnLookWithoutComposite(strength);
      return;
    }
    this.sceneTarget.setFilmGrain(strength, seed);
  }

  private warnedLookWithoutComposite = false;
  private warnLookWithoutComposite(strength: number): void {
    if (strength > 0 && !this.warnedLookWithoutComposite) {
      this.warnedLookWithoutComposite = true;
      console.warn(FILM_LOOK_WITHOUT_COMPOSITE);
    }
  }

  /**
   * What this frame asked for. **Every ceiling here is `null`, and that is the finding.**
   *
   * This backend imposes no per-frame limit on anything: it sets uniforms per draw and has no
   * ring to run out of, so it draws whatever it is handed. WebGPU holds thirteen ceilings and
   * skips the work past any of them. The same scene therefore renders differently on the two
   * backends with nothing failing anywhere, and a developer working here — which is where most
   * development happens, because it is the fallback that runs everywhere — cannot see a WebGPU
   * ceiling approaching.
   *
   * Reporting the count with an honest `null` is what makes that visible: a consumer reads the
   * same line name on both, compares its own number against the ceiling the other backend
   * publishes, and finds out before a player does rather than after.
   */
  private readonly budget = new FrameBudget();
  private readonly drawBudget = this.budget.line('draws', null);
  /** Names a mesh that was missing because its program had not compiled. See `skippedDraws.ts`. */
  private readonly skipped = new SkippedDraws();
  /** What was compiled since `ready` answered. See `compiledSince.ts`. */
  private readonly compiled = new CompiledSince((mesh) => this.skipped.labelOf(mesh));
  /**
   * Every line the other backend declares, in its order and with none of its ceilings.
   *
   * **Counted after the same guards**, so one scene reports one number on both: the verbs each
   * ask once they are past the checks that make them draw nothing on either backend — a panel
   * with no alpha, a string with no glyphs, a beam with no strength, a calm wind — and a material
   * change is counted by the rule both share (`materialChanges.ts`). `webgpu/renderer.test.ts`
   * runs one scene through both and compares every line.
   */
  private readonly materialBudget = this.budget.line('materials', null);
  /** Whether the next mesh draw shares the open material or opens one, by the rule both count. */
  private readonly materials = new MaterialChanges();

  /** A mesh draw: counted as a material change when something has changed the material since. */
  private takeMaterial(): void {
    if (this.materials.open) return;
    this.materialBudget.ask();
    this.materials.slot = 0;
  }
  /**
   * Declared here and never asked, because this backend builds none.
   *
   * A bind group is a WebGPU object; the equivalent here is loose uniform and sampler calls, which
   * are not a thing that is created and cached and so not a thing that can leak. Reporting a
   * standing zero rather than omitting the line is the same argument the `draws` line above makes
   * in the other direction: a consumer comparing the two backends reads one name on both, and a
   * line that is absent on one is a line no cross-backend check can compare. The number it is
   * being compared against should also be zero once the other backend's cache is warm.
   */
  private readonly bindGroupBudget = this.budget.line('bind groups', null);
  private readonly shadowDrawBudget = this.budget.line('shadow draws', null);
  private readonly scatterDepthBudget = this.budget.line('scatter shadow draws', null);
  private readonly waterBudget = this.budget.line('water bodies', null);
  private readonly lightVolumeBudget = this.budget.line('light volumes', null);
  private readonly windStreakBudget = this.budget.line('wind streak fields', null);
  private readonly flockBudget = this.budget.line('flocks', null);
  private readonly boltBudget = this.budget.line('bolt batches', null);
  private readonly causticsBudget = this.budget.line('caustics', null);
  private readonly fallingBudget = this.budget.line('rain and splashes', null);
  private readonly textBudget = this.budget.line('text draws', null);
  private readonly sdfTextBudget = this.budget.line('sdf text draws', null);
  private readonly lineBudget = this.budget.line('line draws', null);
  /** The other backend's panel ceiling, reported here as a count with none. */
  private readonly panelBudget = this.budget.line('panels', null);

  /** What the frame just drawn asked for. See `budget.ts`, and the note on `budget` above. */
  get frameBudget(): FrameBudget {
    /* Draws held back are made before they are counted, or this frame is counted short. */
    this.releaseRun();
    return this.budget;
  }

  /**
   * Mark whatever the depth buffer holds inside a projector's box.
   *
   * **The drawn half of decals, and `projectDecal` is the other.** That one clips the receiving
   * surface's triangles once and hands back a mesh, which is cheaper every frame and exact — and
   * which cannot follow a surface that deforms or streams in afterwards. This decides the mark
   * from the frame's own depth instead, so the receiver may be a skinned mesh, a heightfield being
   * rewritten, an instanced crowd, or geometry that arrived after the mark was placed.
   *
   * **The mark multiplies.** A forward renderer has no G-buffer, so the pixel is already lit by
   * the time this runs: multiplying takes the receiver's lighting exactly, at the cost that a mark
   * can darken and tint and never brighten. `decalProjector.ts` argues that at length.
   *
   * Recorded here and drawn in `endFrame`, before the frame is composited, so the post chain sees
   * the mark. Silently nothing where the profile has no screen effects, since there is then no
   * depth to read: the same rule `hdrScene` and `orderIndependent` carry.
   */
  drawDecal(projector: DecalProjector): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.decalQueue.record(projector);
  }

  /**
   * Reflect what the frame drew, in the surfaces inside a box.
   *
   * **What a planar reflection cannot reach.** `beginPlanarReflection` re-renders the world from a
   * mirrored camera for one horizontal plane at one height, which is exactly right for a lake and
   * gives nothing for a floor that undulates, a bonnet or a tilted pane — and it costs a second
   * pass over the scene. This costs one scissored fullscreen pass per surface, follows the surface
   * per pixel whatever shape it is, and is exact where an object meets the floor.
   *
   * **It can only reflect what is on screen.** Anything behind the camera or hidden behind the
   * reflecting surface is not in the colour buffer and cannot be recovered from it; the fades in
   * `screenSpaceReflection.ts` are what keep that from being an obvious limit rather than a
   * pretence that it is not one.
   *
   * Recorded here and traced in `endFrame`, after the decals so a mark appears in the reflection
   * and before the translucent resolve so a pane of glass is drawn over it. Needs `screenEffects`,
   * and says so once where there is none.
   */
  drawReflection(surface: ReflectiveSurface): void {
    this.releaseRun();
    if (this.contextLost) return;
    this.reflectionQueue.record(surface);
  }

  /** Said once, not per frame, where this renderer cannot read the picture a march samples. */
  private refuseReflections(): void {
    if (this.reflectionsRefused) return;
    this.reflectionsRefused = true;
    console.warn(
      "driftengine: a screen-space reflection marches against the scene target's own colour and " +
        'depth, and this renderer has neither to read — so surfaces submitted to drawReflection ' +
        'are dropped. `screenEffects` is what turns the target on, and multisampling excludes it: ' +
        'a multisampled attachment is not a texture until it has been resolved.',
    );
  }

  /** Said once, not per frame, where a medium was asked for and there is no depth to march against. */
  private refuseMedium(): void {
    if (this.mediumRefused) return;
    this.mediumRefused = true;
    console.warn(
      "driftengine: a global medium marches against the scene target's own depth, and this " +
        'renderer has none to read — so setGlobalMedium draws nothing. `screenEffects` is what ' +
        'turns the target on, and multisampling excludes it: a multisampled attachment is not a ' +
        'texture until it has been resolved.',
    );
  }
  private mediumRefused = false;

  /** Said once, not per frame, where this renderer cannot read the depth a mark is decided from. */
  private refuseDecals(): void {
    if (this.decalsRefused) return;
    this.decalsRefused = true;
    console.warn(
      "driftengine: a drawn decal is read out of the scene target's depth, and this renderer " +
        'has none to read — so marks submitted to drawDecal are dropped. `screenEffects` is what ' +
        'turns the target on, and `projectDecal` needs no target at all.',
    );
  }

  /**
   * Said once, not per frame, where multisampling excludes the effect a profile asked for.
   *
   * **A refusal rather than a silent sort, and the reason is who is on the other side of it.** The
   * two are both switches on a graphics screen, so a player turning antialiasing on turns this off
   * — and a quality setting that is enabled and does nothing is the fault `capabilityClamp` and
   * the bloom warning in the constructor exist to prevent. The other backend refuses the same
   * profile from the same constant, which is what stops the two compositing different pictures
   * from one `RenderQuality` — see `OIT_MULTISAMPLE_REFUSAL` for why it is a constant and not two
   * literals kept in step by hand.
   */
  /** Said once rather than every frame, as the translucent set's own refusal is. */
  private indirectLightRefused = false;

  private refuseOitMultisampled(): void {
    if (this.oitMultisampleRefused) return;
    this.oitMultisampleRefused = true;
    console.warn(OIT_MULTISAMPLE_REFUSAL);
  }

  beginFrame(clearColor: Vec3): void {
    this.releaseRun();
    if (this.contextLost) return;
    // platform: browser default — when a stored picture is asked after next goes by the page's clock, and nothing in the picture does
    this.pictures.step(performance.now());
    /* A frame that threw on its way has no end, and is over all the same. */
    this.inFrame = false;
    /* Before anything of the frame is decided, so the whole frame is drawn with one profile. */
    if (this.qualityPending) this.applyAskedQuality();
    if (this.resizeDue) {
      this.resizeDue = false;
      this.resize();
    }
    this.hasBegun = true;
    this.sunPasses.began();
    this.waveOver.begin();
    this.gpuTimer.drawing();
    this.leans.countFrame();
    /* One frame of the jitter's sequence however many times the frame binds its camera. */
    this.temporalHistory.nextFrame();
    /* A frame states its movers afresh. See `motionTarget.ts`. */
    this.moverFrame += 1;
    this.inFrame = true;
    this.motionPass.reset();
    this.skinScattered = false;
    this.skinScatter?.reset();
    if (this.litAsked) {
      this.litAsked = false;
      this.rebuildLit();
    }
    this.budget.reset();
    this.materials.dirty();
    this.cutoutFrame = (this.cutoutFrame + 1) % 64;
    /*
     * Said once, for the reason `refuseOitMultisampled` gives: a quality setting that is enabled
     * and does nothing is the fault the capability clamp exists to prevent.
     */
    if (this.quality.indirectLight && !this.indirectLightRefused) {
      this.indirectLightRefused = true;
      console.warn(INDIRECT_LIGHT_WEBGL2_REFUSAL);
    }

    const { gl } = this;
    this.reflectionReadyThisFrame = false;
    this.waterBehind.taken = null;
    /*
     * Passes that own a target fill it here, with the default framebuffer bound and before the
     * scene target takes it. See `PassDefinition.prepare`: this is the one fixed point, and it is
     * before the line below rather than after it precisely so the contract can be stated as
     * "the default framebuffer is bound".
     */
    this.runPreparePasses();
    // The scene lands off-screen when there is somewhere to put it, so `endFrame` has a
    // finished image to sample. Sized from the drawing buffer, so an export lock and a
    // resize both land exactly.
    this.framePresented = false;

    /*
     * **Decided here and held for the frame**, so a draw cannot be recorded by one rule and
     * replayed under another. It needs the off-screen target, since the resolve composites over
     * the finished scene, and it needs a float colour buffer, since the accumulation is a sum
     * whose weight reaches three thousand — eight bits of that is white everywhere.
     *
     * **And it excludes multisampling, which is the same line the other backend carries.** Both
     * passes attach `depthAttachment()` and depth-test against it, and above one sample that
     * texture is not what the frame is being drawn into: `ensureSize` attaches `msaaDepth`, a
     * renderbuffer, and the texture is written only by the depth blit at the end of `resolve` —
     * which itself runs only when something else asked for depth, so with occlusion, motion blur
     * and depth of field all off it never runs at all. Without this the two passes reject a pane
     * against the previous frame's depth, or against a texture the frame has never written.
     * `colorAttachment()` guards the colour half of exactly this and says so in the same words.
     */
    this.translucentQueue.reset();
    this.decalQueue.reset();
    this.reflectionQueue.reset();
    this.oitActive = false;
    if (this.quality.orderIndependent && this.sceneTarget !== null) {
      if (this.sceneTarget.sampleCount > 1) {
        this.refuseOitMultisampled();
      } else {
        this.oit ??= new OitPass(gl);
        if (this.oit.available) {
          this.oitActive = true;
        } else if (!this.oitRefused) {
          this.oitRefused = true;
          console.warn(
            'driftengine: order-independent transparency needs a float colour buffer and this ' +
              'context has no EXT_color_buffer_float, so translucent draws stay sorted and blended.',
          );
        }
      }
    }

    this.sceneTarget?.begin(this.canvas.width, this.canvas.height);
    this.cardDepthTaken = false;
    /* The materials' maps on the scene's framebuffer, cleared and disabled: `reflectionKeeps`. */
    this.reflectionTargets?.begin(this.canvas.width, this.canvas.height);
    /* The page is the background where it shows, so nothing is painted over it. */
    const clear = this.clearOf(this.overPage ? NO_LIGHT : clearColor);
    gl.clearColor(clear[0], clear[1], clear[2], 1);
    /* The stencil too, where the frame's depth carries one: what skin was covered last frame. */
    const marks = this.skinScatter === null ? 0 : gl.STENCIL_BUFFER_BIT;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | marks);
    if (this.overPage) {
      drawsOnCanvas(gl, false);
      endBlend(gl);
    }
  }

  /**
   * Present the frame.
   *
   * Called at the very end of a render pass, and **always resolves to the canvas** — a
   * frame recorder reads the canvas to build a clip and a still is a canvas copy, so a
   * scene left in a framebuffer would export black while the screen looked right. A no-op
   * when screen effects are off, so a caller may call it unconditionally.
   */
  endFrame(): void {
    this.releaseRun();
    if (!this.contextLost) checkContext(this.gl, this.memory);
    this.skipped.endFrame();
    this.compiled.endFrame();
    if (this.contextLost) return;
    /* A view model left open would squeeze every pass after the world, the composite included. */
    if (this.viewModelActive) this.endViewModel();
    /* Skin not yet spread, because nothing blended came after it, is spread now. */
    this.scatterSkin();
    /* A draw after the frame, an overlay over the presented picture, is no mover of it. */
    this.inFrame = false;

    /*
     * Camera motion blur, built from the camera the frame was *rendered* with.
     *
     * Not from the simulation step, and the difference is the whole trap: a velocity taken
     * from the fixed 1/60 tick makes the blur pulse at 60 Hz against a display running at
     * any other rate, which reads as a stutter and gets blamed on frame pacing. What is
     * multiplied here is the matrix `bindMeshPass` was handed, interpolation included.
     *
     * The first frame has no previous camera, so it blurs nothing rather than reprojecting
     * through an identity and smearing the whole image toward a corner.
     */
    const view = this.frameViewProj;
    const blur = this.quality.cameraMotionBlur * this.motionBlurScale;
    let motion: { reprojection: Float32Array; strength: number; max: number } | undefined;
    let temporal:
      | {
          reprojection: Float32Array;
          blend: number;
          periodStart: boolean;
          depthToViewZ: Float32Array;
          motion: WebGLTexture | null;
        }
      | undefined;
    /*
     * **Both effects want the same one matrix**, so it is built once when either asks. The
     * reprojection was previously kept only while the blur was on, which is why this reads as it
     * does now: a consumer running temporal antialiasing without motion blur would otherwise
     * reproject through a `previousViewProj` that had never been written.
     */
    const wantsReprojection = blur > 0 || this.temporalJittering;
    /* The movers' own motion, drawn while last frame's view is still the one kept: motionTarget.ts. */
    const moved =
      this.temporalJittering && view !== null && this.hasPreviousView
        ? this.drawMotionPass(view)
        : null;
    if (wantsReprojection && view !== null) {
      if (this.hasPreviousView) {
        mat4.invert(this.reprojection, view);
        mat4.multiply(this.reprojection, this.previousViewProj, this.reprojection);
        if (blur > 0) {
          motion = {
            reprojection: this.reprojection as Float32Array,
            strength: blur,
            max: this.motionBlurMax,
          };
        }
      }
      mat4.copy(this.previousViewProj, view);
      this.hasPreviousView = true;
    }
    if (this.temporalJittering) {
      /*
       * A blend of zero is what the first frame, a resize and a cut all pass, and the shader takes
       * its early exit on it — so this is present every jittered frame rather than absent on some,
       * and the pass still runs and fills the history for the next one.
       */
      /* The anti-flicker's same-surface test reads depths in metres, as the occlusion does. */
      if (this.frameProjection !== null) {
        mat4.invert(this.taaInvProjection, this.frameProjection);
        this.taaDepthToViewZ[0] = this.taaInvProjection[10] ?? 0;
        this.taaDepthToViewZ[1] = this.taaInvProjection[14] ?? 0;
        this.taaDepthToViewZ[2] = this.taaInvProjection[11] ?? 0;
        this.taaDepthToViewZ[3] = this.taaInvProjection[15] ?? 1;
      }
      temporal = {
        reprojection: this.reprojection as Float32Array,
        blend: this.temporalHistoryUsable ? TEMPORAL_HISTORY_BLEND : 0,
        periodStart: this.temporalHistory.periodStart,
        depthToViewZ: this.taaDepthToViewZ,
        motion: moved,
      };
    }

    /*
     * Ambient occlusion, from the projection the frame was drawn with.
     *
     * Nothing is uploaded when the strength is zero, so a renderer that was not asked for
     * occlusion does not invert a matrix per frame to describe an effect that is off.
     *
     * The projection is null until the first `bindMeshPass`, which is the honest guard: a
     * frame with no mesh pass has no camera, and occlusion built on an identity projection
     * would sample the depth of a scene nobody drew.
     */
    const aoStrength = this.quality.ambientOcclusion;
    const projection = this.frameProjection;
    let ao:
      | {
          strength: number;
          radius: number;
          projScale: Float32Array;
          invProjection: Float32Array;
          fade: Float32Array;
          offset: Float32Array;
          halved: boolean;
          air: OcclusionAir;
        }
      | undefined;
    if (aoStrength > 0 && projection !== null) {
      mat4.invert(this.aoInvProjection, projection);
      /* Column major, so `[0][0]` is element 0 and `[1][1]` is element 5. Together they are
         the field of view and the aspect, which is all the shader needs to turn a radius in
         metres into a radius in UV. */
      this.aoProjScale[0] = projection[0] ?? 1;
      this.aoProjScale[1] = projection[5] ?? 1;
      /* The occlusion read where this frame's jitter put it (`uAoOffset`): a texel stands at its
         index plus a half less the jitter, in the drawing buffer the jitter was spread over. */
      this.aoOffset[0] = this.temporalJittering
        ? this.temporalJitterX / Math.max(1, this.gl.drawingBufferWidth)
        : 0;
      this.aoOffset[1] = this.temporalJittering
        ? this.temporalJitterY / Math.max(1, this.gl.drawingBufferHeight)
        : 0;
      ao = {
        strength: aoStrength,
        radius: this.quality.ambientOcclusionRadius,
        projScale: this.aoProjScale,
        invProjection: this.aoInvProjection as Float32Array,
        fade: this.aoFade,
        offset: this.aoOffset,
        halved: this.quality.ambientOcclusionHalfResolution,
        air: this.aoAir,
      };
    }

    /*
     * Bloom, whose ceiling decides whether the chain exists at all and whose dial decides how
     * much of it this frame takes. Nothing is passed when the product is zero, so a renderer
     * that was not asked for bloom never builds the targets, and one that was may still turn
     * the effect off for a frame without paying for it.
     */
    const bloomStrength = this.quality.bloom * this.bloomScale;
    const bloom =
      bloomStrength > 0
        ? {
            strength: bloomStrength,
            threshold: this.bloomThresholdSet ?? this.quality.bloomThreshold,
            response: this.bloomResponse,
          }
        : undefined;

    /* The grade travels to the resolve only where the mesh pass gave it up. See `bindMeshPass`. */
    const lateGrade = this.quality.hdrScene
      ? {
          transform: OUTPUT_TRANSFORM_CODE[this.quality.outputTransform] ?? 0,
          exposure: this.exposure,
          film: this.filmConstants,
        }
      : { transform: 0, exposure: 1, sceneGraded: this.passGrade() !== 0 };
    /*
     * Depth of field, on the same ceiling-and-dial split as bloom above: `depthOfField` decides
     * how far a defocused point may spread and this frame's `setDepthOfField` decides where the
     * lens is and how much of that ceiling it takes. Nothing is passed at zero, so a renderer
     * nobody asked for it never resolves a depth buffer to feed it.
     */
    const dofStrength = this.quality.depthOfField * this.dofScale;
    let dof:
      | {
          distance: number;
          range: number;
          strength: number;
          depthToView: Float32Array;
        }
      | undefined;
    if (dofStrength > 0 && projection !== null) {
      mat4.invert(this.dofInvProjection, projection);
      /* Column major: 10 and 14 are M[2][2] and M[2][3], 11 and 15 are M[3][2] and M[3][3] —
         the only four elements a depth-to-view-distance needs. See `uDepthToView`. */
      this.dofDepthToView[0] = this.dofInvProjection[10] ?? 0;
      this.dofDepthToView[1] = this.dofInvProjection[14] ?? 0;
      this.dofDepthToView[2] = this.dofInvProjection[11] ?? 0;
      this.dofDepthToView[3] = this.dofInvProjection[15] ?? 1;
      dof = {
        distance: this.focusDistance,
        range: this.focusRange,
        strength: dofStrength,
        depthToView: this.dofDepthToView,
      };
    }
    /*
     * **The marks, before the translucent set and before anything composites the frame.**
     *
     * After every opaque draw is in, because the mark is decided from the depth buffer and a pass
     * run earlier would mark a world that was not finished. Before the translucent resolve, so a
     * pane of glass is drawn *over* the mark rather than under it, and before the post chain, so
     * bloom and the grade see a marked scene exactly as they would have seen a painted texture.
     *
     * The depth copy is asked for afresh: something drawn mid-frame may already have taken one,
     * and that copy is of a world with the last few draws missing. See `snapshotDepth`.
     */
    if (this.decalQueue.length > 0 && this.frameViewProj !== null) {
      /*
       * Null on two counts, and both are worth saying out loud once: a profile with no screen
       * effects has no off-screen target at all, and a driver that refuses a depth-only
       * framebuffer has a target and no copy — which `SceneTarget` already warns about for light
       * volumes. Either way this backend would draw nothing while WebGPU drew the mark, which is
       * two backends drawing different pictures with nothing said about it.
       */
      const marks = this.sceneTarget?.snapshotDepth(true) ?? null;
      if (marks === null) {
        this.refuseDecals();
      } else if (this.sceneTarget !== null) {
        this.decals ??= new DecalPass(this.gl);
        this.sceneTarget.bind();
        this.decals.drawDecals(
          this.decalQueue,
          marks,
          this.frameViewProj,
          this.frameEye,
          this.canvas.width,
          this.canvas.height,
          this.passGrade(),
        );
      }
    }

    /*
     * **The reflections, after the marks and before the glass.**
     *
     * After the decals because a march samples the *finished* picture and a mark on a floor belongs
     * in the reflection of that floor. Before the translucent resolve because a pane of glass is
     * drawn over a reflective floor rather than under it, and before the post chain so bloom and
     * the grade see a reflection exactly as they would see any other part of the picture.
     */
    /*
     * **The frame's materials' reflections first**, on the same terms: every pixel the opaque lit
     * draws left a reflection for, marched and swapped for the probe's share. The maps leave the
     * scene's framebuffer before the resolve draws into it while sampling them.
     */
    const reflectionTargets = this.reflectionTargets;
    const probeMap = reflectionTargets?.probeTexture ?? null;
    const tintMap = reflectionTargets?.tintTexture ?? null;
    if (
      reflectionTargets !== null &&
      this.frameReflections !== null &&
      probeMap !== null &&
      tintMap !== null &&
      this.frameViewProj !== null &&
      this.sceneTarget !== null
    ) {
      const scene = this.sceneTarget.colorAttachment();
      const depth = this.sceneTarget.snapshotDepth(true);
      if (scene !== null && depth !== null) {
        this.ssr ??= new SsrPass(this.gl, this.sceneTarget.keepsRange);
        this.ssr.traceMaterials(
          scene,
          depth,
          probeMap,
          tintMap,
          this.frameViewProj,
          this.frameEye,
          this.canvas.width,
          this.canvas.height,
          REFLECTION_EDGE_FADE,
          this.frameReflections,
        );
        this.sceneTarget.bind();
        reflectionTargets.detach();
        this.ssr.resolveMaterials(
          probeMap,
          tintMap,
          this.canvas.width,
          this.canvas.height,
          this.frameReflections,
        );
      }
    }
    if (this.reflectionQueue.length > 0 && this.frameViewProj !== null) {
      const scene = this.sceneTarget?.colorAttachment() ?? null;
      const depth = this.sceneTarget?.snapshotDepth(true) ?? null;
      if (scene === null || depth === null || this.sceneTarget === null) {
        this.refuseReflections();
      } else {
        this.ssr ??= new SsrPass(this.gl, this.sceneTarget.keepsRange);
        this.ssr.traceReflections(
          this.reflectionQueue,
          scene,
          depth,
          this.frameViewProj,
          this.frameEye,
          this.canvas.width,
          this.canvas.height,
          REFLECTION_EDGE_FADE,
        );
        /* `traceReflections` finished on the default framebuffer, which is not where the frame is
           being drawn. The composite goes into the scene, so the scene is bound again first. */
        this.sceneTarget.bind();
        this.ssr.resolveReflections();
      }
    }

    /*
     * **The translucent set, resolved before anything composites the frame.**
     *
     * Two passes over the recorded queue and one fullscreen resolve, all against the scene's own
     * depth so a pane behind a wall is rejected at the wall. The resolve composites into the scene
     * target, which is what the post chain below then reads — so bloom, occlusion and the grade all
     * see the glass, exactly as they would have with sorted blending.
     */
    const oitDepth = this.sceneTarget?.depthAttachment() ?? null;
    if (
      this.oitActive &&
      this.oit !== null &&
      oitDepth !== null &&
      this.translucentQueue.length > 0
    ) {
      const options = this.oitReplayOptions;
      /*
       * **The copy a refracting pane reads is taken here, before the buffers are bound.** Taking
       * it puts the scene's framebuffer back as the one drawn into, so taken inside the replay —
       * at the first pane that refracts, which is where it was taken until 2026-09-19 — it sent
       * that pane into the scene instead of the accumulation, and every refracting pane came out
       * flat paint with the effect on. The opaque frame is finished here, which is what a pane
       * should show; the latch then serves every pane in the replay. Only when something refracts.
       */
      if (this.translucentQueue.refracts) {
        this.sceneTarget?.snapshotColor(false, this.translucentQueue.glassy);
      }
      /* Each draw wears the pose it was recorded in, and the caller's is put back after them all. */
      const palette = this.skinPaletteSet ? this.paletteData : null;
      const { morphWeights, cloth, currentMaterial, passReflectivity } = this;
      this.oit.accumulateOit(this.canvas.width, this.canvas.height, oitDepth, (weighted) => {
        this.oitReplaying = true;
        this.useFlatProgram();
        this.oitWeight = weighted ? 1 : 0;
        this.translucentQueue.replay((draw) => {
          options.lit = draw.lit;
          options.fog = draw.fog;
          options.toneMapped = draw.toneMapped;
          options.depthWrite = draw.depthWrite;
          options.depthLayer = draw.depthLayer;
          options.tint = draw.tint as unknown as Vec3 | null;
          /* Replayed too, or a pane refracts under sorted blending and stands clear under
             order-independent transparency — which reads as a bug in the transparency mode. */
          options.refraction = draw.refraction;
          options.refractTint = draw.refractTint as unknown as Vec3 | undefined;
          options.thicknessM = draw.thicknessM;
          options.softDepth = draw.softDepth;
          options.glass = draw.glass ?? undefined;
          this.setSkinPalette(draw.pose.palette);
          this.morphWeights = draw.pose.weights;
          this.cloth = draw.pose.cloth as typeof this.cloth;
          this.setMaterial(draw.pose.material as SurfaceMaterial | null);
          this.setSurfaceReflectivity(draw.pose.reflectivity);
          this.drawTranslucentMesh(draw.mesh as Mesh, draw.model, draw.opacity, options);
        });
        this.oitWeight = 0;
        this.oitReplaying = false;
      });
      this.setSkinPalette(palette);
      this.morphWeights = morphWeights;
      this.cloth = cloth;
      this.setMaterial(currentMaterial);
      this.setSurfaceReflectivity(passReflectivity);
      this.sceneTarget?.bind();
      this.oit.resolveOit();
    }

    /*
     * **The medium, after everything that draws and before anything that composites.**
     *
     * After the glass, the marks and the reflections because it is the air *in front of* the
     * finished picture: fog over a reflective floor dims the reflection, and a shaft of light
     * crossing a pane of glass is in front of it. Before the post chain, so bloom sees a lit fog
     * bank as brightness and the grade sees the frame the viewer will — which is the placement
     * every other in-scene effect here already argues for.
     *
     * Nothing runs at density 0. Not a cheap pass, not a composite that adds zero: no target is
     * allocated and no program is compiled, so a build that never asks for weather is the build
     * that existed before this feature. `medium-check.mjs` photographs that claim rather than
     * trusting it.
     */
    if (
      mediumActive(this.mediumOptions, this.quality.globalMediumSteps) &&
      projection !== null &&
      view !== null
    ) {
      const depthCopy = this.sceneTarget?.snapshotDepth(true) ?? null;
      if (depthCopy === null || this.sceneTarget === null) {
        this.refuseMedium();
      } else {
        this.medium ??= new GlobalMediumPass(this.gl, this.keepsLight());
        const env = this.lastPassEnv;
        /*
         * The sun's map, on the two conditions the shaft draw uses: the profile has to have built
         * one, and the frame has to have refreshed it. `shadowStrength` is the second — a scene
         * that did not run a shadow pass leaves it at zero, and marching against a stale map puts
         * last frame's shafts in this frame's air.
         */
        const sunShadow =
          this.quality.directionalShadows && env !== null ? clamp(env.shadowStrength, 0, 1) : 0;
        const marched = this.medium.marchMedium(
          depthCopy,
          this.canvas.width,
          this.canvas.height,
          this.quality.globalMediumHalfResolution,
          this.quality.globalMediumSteps,
          this.mediumOptions,
          view,
          projection,
          this.frameEye,
          {
            sunDir: env?.directionalDir ?? [0, 1, 0],
            sunColor: env?.directionalColor ?? [0, 0, 0],
            ambient: env?.ambient ?? [0, 0, 0],
            sunShadow,
            lightViewProj: env?.lightViewProj ?? IDENTITY_MAT4,
            movingLightViewProj: env === null ? IDENTITY_MAT4 : this.movingLightFor(env),
            /* The placeholder rather than null where a map is merely absent, for the reason
               `emptyTexture.ts` gives. It is black, which as a depth is an occluder at the light,
               so it is safe only because `sunShadow` is 0 whenever these maps do not exist. */
            sunShadows: this.sunShadows?.texture ?? this.emptyTexture2DArray,
            sunLayers: this.sunFilled.read(),
            /* The lit stage's lamps and the shadows it resolved for them, this frame's. */
            lamps: resolveMediumLamps(
              this.mediumOptions,
              resolvePointLights(env, this.quality.pointLightFalloff, this.mediumLights),
              this.pointShadows === null ? null : this.resolvedPointShadows,
              env?.lightMediumScatter,
              this.mediumLamps,
            ),
            pointShadows: this.pointShadowArray?.texture ?? this.emptyTexture2DArray,
          },
        );
        if (marched) {
          /* The march finished on the default framebuffer, which is not where the frame is being
             drawn. See `resolveReflections`, which is the same two-step for the same reason. */
          this.sceneTarget.bind();
          this.medium.compositeMedium(
            depthCopy,
            this.canvas.width,
            this.canvas.height,
            this.passGrade(),
            this.passGradeExposure(),
          );
        }
      }
    }

    this.sceneTarget?.resolve(
      this.rushStrength,
      RUSH_REACH_UV,
      lateGrade,
      motion,
      ao,
      bloom,
      dof,
      this.veilColor,
      this.veilAlpha,
      temporal,
    );
    /* The history now holds this frame, so the next one may sample it. */
    if (temporal !== undefined) this.temporalHistory.accumulated();
    /*
     * Cleared rather than held. See `setFrameVeil`: a veil is one cut's instruction, and a
     * frame that never calls the setter again must not inherit the last one's colour.
     */
    this.veilAlpha = 0;
    this.framePresented = true;
    if (this.overPage) drawsOnCanvas(this.gl, true);
    this.gpuTimer.drawn();
    /* See `presentedFrames`: this is the line its whole design points at. */
    this.presentedFrameCount++;
    if (!this.firstFrameCleared && this.firstFrameFence === null) {
      /*
       * Behind everything the first frame asked for, including every pass whose
       * programs and attachments the driver is about to compile and validate.
       * Flushed rather than left in the queue, because a fence nobody has sent
       * cannot signal.
       */
      this.firstFrameFence = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      this.gl.flush();
      if (this.firstFrameFence === null) this.firstFrameCleared = true;
    }
  }

  /**
   * Whether the driver has finished the first frame, not merely been asked for it.
   *
   * For whatever is covering the load: a plate lifted on the frame being submitted
   * uncovers the screen while the GPU process is still paying that frame's
   * first-use bill, and the player watches the last of the load rather than being
   * spared it. Poll it once a frame; it never goes back to false.
   *
   * Non-blocking by construction — a zero timeout asks the driver what it has
   * finished and takes the answer, rather than waiting for the one it wants.
   */
  get firstFrameSettled(): boolean {
    if (this.firstFrameCleared) return true;
    const fence = this.firstFrameFence;
    if (fence === null) return false;
    const { gl } = this;
    const status = gl.clientWaitSync(fence, 0, 0);
    this.firstFrameWaits++;
    if (
      status === gl.ALREADY_SIGNALED ||
      status === gl.CONDITION_SATISFIED ||
      status === gl.WAIT_FAILED ||
      this.firstFrameWaits > FIRST_FRAME_MAX_WAITS
    ) {
      gl.deleteSync(fence);
      this.firstFrameFence = null;
      this.firstFrameCleared = true;
    }
    return this.firstFrameCleared;
  }

  /**
   * Make the flat program current, before anything writes one of its uniforms.
   *
   * **A uniform location belongs to a program, and writing it while a different program
   * is bound is an `INVALID_OPERATION` that uploads nothing.** Every method here that
   * writes `flatUniforms` calls this first, and that is a rule about this class rather
   * than a suggestion: the flat pass is bound once by `bindMeshPass` and then *interrupted*
   * by every other pass there is — water, particles, plumes, flock, bolts, streaks, film,
   * sky — each of which binds a program of its own. Any flat-pass call made after one of
   * those was writing to a program that had not been current since.
   *
   * Measured, on the demos, before this existed: `drawTranslucentMesh` in the chamber
   * scene wrote `uModel` and `uOpacity` to the flat program while the particle program was
   * bound, and `drawMesh` in the sea scene wrote `uModel` while the flock program was. Both
   * raised `INVALID_OPERATION` every frame, and both then drew the mesh through whichever
   * shader *was* bound, since a draw call takes the program it finds.
   *
   * That error mattered beyond the geometry it spoiled. A pending GL error is not attached
   * to the call that raised it — the next `getError` anywhere reads it and concludes
   * whatever it was checking has failed. The depth-blit guard in `sceneTarget.ts` did
   * exactly that: it read this error as a driver refusing a depth resolve and switched
   * camera motion blur off for the session.
   *
   * The other repair — having each interrupting pass hand the flat program back — was
   * rejected. It puts the obligation on every pass that will ever be added rather than on
   * the six places that write these uniforms, and a pass that forgets reintroduces exactly
   * this, silently.
   *
   * Not filtered for redundancy. A cache of "what is bound" would have to be invalidated
   * by every call that delegates to a pass module, which is the same forgettable
   * obligation in a new shape, and the wrong answer is a silent no-op rather than a
   * redundant bind. The engine's draw budget is under 100 calls a frame; measured on the
   * chamber and sea scenes, GPU time did not move.
   */
  private useFlatProgram(): void {
    this.gl.useProgram(this.flatProgram);
  }

  /** Bind the flat pass once per frame; then issue any number of drawMesh calls. */
  bindMeshPass(camera: Camera, env: Environment): void {
    this.releaseRun();
    if (!this.seesFarther) {
      this.boundCamera = camera;
      this.boundEnvironment = env;
    }
    this.clustersDue = true;
    /* The pass's own material is reopened, so the next draw opens one. See `materialChanges.ts`. */
    this.materials.dirty();
    /* Rectangles past the fixed arm's are the froxel table's, and without it nobody shades them. */
    if (
      !this.warnedAreaOverflow &&
      !this.quality.clusteredLights &&
      (env.areaLights?.count ?? 0) > this.shadedAreaLights
    ) {
      this.warnedAreaOverflow = true;
      console.warn(
        `WebGL2: ${env.areaLights?.count ?? 0} rectangular lights and ${this.shadedAreaLights} ` +
          'shaded without clusteredLights: the rest are not drawn. Turn clusteredLights on, and the ' +
          'froxel table shades every one past the fixed ones, unshadowed.',
      );
    }
    /*
     * Captured here rather than taken as an argument to `endFrame`, because this is the
     * camera the world was drawn with and a caller should not have to hand it over twice.
     * A reflection pass binds its own camera and is skipped: blurring toward a mirror's
     * previous view is not what a viewer moved through.
     */
    /*
     * **Not after the present**: a mesh pass bound then is the interface's, over a picture already
     * resolved. Deciding the frame again drew the interface jittered with nothing to resolve it,
     * and opened a second temporal frame, so the sequence stepped twice a frame, the world saw every
     * other position, and the anti-flicker's period never started.
     */
    if (this.framePresented) this.temporalJittering = false;
    if (
      !this.reflectionPassActive &&
      !this.probePassActive &&
      !this.capturePassActive &&
      !this.framePresented
    ) {
      this.frameViewProj = camera.viewProjection;
      /* Copied rather than referenced: a caller moves its camera in place, and the decal pass
         reads this at the end of the frame. */
      this.frameEye.set(camera.position);
      /*
       * **The frame's sub-pixel offset is decided here**, where the scene's own camera arrives and
       * before anything is drawn with it. A mirror and a probe are skipped by the same guard that
       * skips them for motion blur, and for the same reason: they are not the picture the history
       * holds, and jittering them would sample a reflection against a history of the viewer's
       * frame.
       */
      this.temporalJittering = this.quality.temporalAa && this.quality.screenEffects;
      if (this.temporalJittering) {
        this.temporalHistoryUsable = this.temporalHistory.openFrame(
          Math.max(1, this.gl.drawingBufferWidth),
          Math.max(1, this.gl.drawingBufferHeight),
        );
        const [jx, jy] = jitterOffset(this.temporalHistory.frameIndex);
        this.temporalJitterX = jx;
        this.temporalJitterY = jy;
      } else {
        this.temporalHistoryUsable = false;
      }
      /*
       * **The camera's own projection, not the drawn one, and that was checked.** Ambient
       * occlusion inverts this to turn a stored depth back into a view position, and it looked
       * like it should follow the depth remap — it does not: `ambientOcclusion.ts` recovers
       * OpenGL's clip z through `glslSceneDepthToNdc` first, so the inverse it wants is of the
       * matrix that clip z belongs to. Remapping it was measured and made one scene worse and no
       * scene better, which is what settled it.
       */
      this.frameProjection = camera.projection;
      const { aoAir } = this;
      aoAir.env = env;
      aoAir.eyeY = this.mediumHeight(camera);
      aoAir.water = this.waterHere;
      /* The world's up is the second column of what takes the world to the eye. */
      for (let c = 0; c < 3; c += 1) aoAir.up[c] = camera.view[4 + c] as number;
    }
    /*
     * The frustum, once a frame rather than once a draw.
     *
     * Rebuilt for the mirror and the probe too: a draw between `beginPlanarReflection` and its
     * end is seen from the mirrored camera, so culling it against the viewer's frustum would
     * remove exactly the geometry a reflection exists to show.
     */
    frustumFromViewProjection(camera.viewProjection, this.frustum);
    /*
     * The occlusion buffer starts here, for the same reason the frustum does: this is where the
     * camera arrives. Sized to the drawing buffer's aspect so a rectangle test is a rectangle on
     * screen rather than one stretched by it.
     */
    const across = this.quality.occlusionCulling;
    if (across > 0) {
      this.occlusion ??= new OcclusionBuffer({ width: across, height: across });
      /*
       * **The aspect comes from the projection, not from the canvas**, and both halves of that
       * matter. A DOM read in `bindMeshPass` is the thing the house rules forbid outright; and the
       * buffer has to match the matrix it projects through rather than the element it is displayed
       * in, which are the same number until a caller draws through a camera it built for something
       * else. `[0][0]` is `focal / aspect` and `[1][1]` is `focal`, so their ratio is the reciprocal
       * of the aspect and needs neither.
       */
      const p00 = camera.projection[0] ?? 1;
      const p11 = camera.projection[5] ?? 1;
      this.occlusion.resize({
        width: across,
        height: Math.max(1, Math.round((across * Math.abs(p00)) / Math.max(1e-6, Math.abs(p11)))),
      });
      this.occlusion.begin(camera.viewProjection);
    }
    if (this.contextLost) return;

    this.lastPassCamera = camera;
    this.lastPassEnv = env;

    /*
     * Once per flat program, and there are two the moment a skinned mesh exists.
     *
     * **A uniform location belongs to a program**, so a second program starts with none of this
     * frame's lighting, shadows, atmosphere or froxel table — and an unwritten GL uniform is zero,
     * which is a real value for most of them. That is not a dim picture, it is the class of
     * failure this file already records twice: `uGrain` unwritten switched grain off everywhere,
     * and `uAmbientGround` unwritten made every downward face pure black.
     *
     * The **whole** body runs again rather than a per-program half of it, and the dozen repeated
     * `bindTexture` calls are the price. Splitting it would be two statements of one decision and
     * they would drift — the 2026-08-17 rule — and the drift would be invisible, because a shader
     * reading a stale uniform draws a picture rather than raising anything. What it costs is a
     * dozen idempotent texture binds a frame, only in a game that skins. What would make it wrong
     * is a non-idempotent step entering this body; there is none today, and one added would show
     * as a skinned game behaving differently from an unskinned one.
     */
    /*
     * **A pass starts with no material**, so it cannot inherit one from the pass before it. Here
     * rather than in `writeMeshPassState`, which also feeds a program compiled mid-pass — a model's,
     * a cloth's, the instanced one — and there forgot the material the caller had set, so the next
     * draws drew without it until somebody called `setMaterial` again.
     */
    this.materialDoubleSided = false;
    this.materialHasMaps = false;
    this.currentMaterial = null;
    this.currentSurfaceTexture = null;
    this.mirrorTexture = null;
    this.resolveMaterial(null);
    /* Nor an overlay: the atlas's unit is given the empty texture with the refraction copy's. */
    this.overlayFloats.fill(0);
    /* Nor a projection: maps follow the mesh's coordinates until a material asks otherwise. */
    this.projection.fill(0);
    /* Nor light through from behind. See `SurfaceMaterial.diffuseTransmission`. */
    resolveTransmission(null, this.transmission);
    /* Nor layers: one layer until a material asks for more. Nor detail. */
    this.layerFloats.fill(0);
    this.lookFloats.fill(0);
    this.detailFloats.fill(0);
    /* Nor a glow that moves or is masked. */
    this.flowFloats.fill(0);
    /* Nor an iridescent overlay. */
    this.iridescentFloats.fill(0);
    /* Nor relief, nor a mirror. */
    this.reliefFloats.fill(0);
    this.mirrorFloats.fill(0);
    this.overlayMaps = null;
    this.overlayTexture = null;
    /* Nor an ambient of its own: the frame's, until a draw asks. See `setAmbientSH`. */
    this.ambientSH.fill(0);
    /* No reflection and an environment at its own brightness. */
    this.passReflectivity = 0;
    this.passEnvironmentGain = 1;
    this.materialReflectivity = null;
    this.materialEnvironmentGain = null;
    this.environmentDials[1] = 0;
    this.environmentDials[2] = 1;
    this.environmentDials[3] = 0;
    this.materialSpared = 0;
    /* And no mixing, for the same reason. See `setEnvironmentMixing`. */
    noEnvironmentMixing(this.environmentMixing);
    /* What the world asks of everything that glows, and nothing of a material's own. */
    this.passEmissiveGain = env.emissiveGain;
    this.materialEmissiveGain = 1;
    resolveEmission(env.emissiveGain, env.nightFactor, 1, this.emission);
    /* The moving layer's own matrix, the first time a frame draws that layer with one. */
    this.askMovingSun(env);
    /* No dither and no weighting: every draw whole, until a crossfade or an opacity asks. */
    this.oitWeight = 0;
    this.ditherFade = 0;
    this.ditherOpacity = 0;
    this.reliefDial[0] = 0;
    this.reliefDial[1] = RELIEF_CYCLES;
    this.textureRelief = 0;
    this.grainAmount = 1;
    this.surfaceFog = FOG_RECEDE;
    this.materialRevision += 1;
    this.dialRevision += 1;
    this.openLights(env);
    /* The plain one whoever draws, as it is what every other pass expects to find; each other one where it draws at all. */
    const plain = this.flatTargets[0];
    if (plain !== undefined) plain.drawnAt = this.presentedFrameCount;
    for (const target of this.flatTargets) this.openPassFor(target, camera, env);
    for (const lean of this.leans.all()) this.openPassFor(lean, camera, env);
    this.materialParts = 0;
    this.overlaid = false;
    /* With no lamp, or none that is more than a point, surfaces are drawn without the code for one. */
    this.frameLamps = frameLamps(env, this.quality.pointShadows ? this.lightBudget.maxLights : 0);
    this.lampsMet.add(this.frameLamps);
    this.highlightGain = env.highlightGain ?? 0;
    /* Leave the plain program current, which is what every other pass expects to find. */
    this.useFlatProgram();
  }

  /**
   * Sum a scene's many fixed lights into a DriftLight field, which stands in for each of them
   * wherever the frame's choice of exact lights does not reach. See `driftLight/lightField.ts`.
   *
   * Replaces any field made before. The scene then paces `field.bake(bricks)` and calls
   * `field.follow(buffer.complete, ...)` each frame with the selection that chose its exact lights;
   * the volume is summed into the frame once every brick has landed.
   */
  createLightField(
    lights: readonly LightFieldSource[],
    options: Omit<LightFieldOptions, 'falloff'> = {},
  ): LightField {
    this.releaseRun();
    this.forgetLightFieldVolumes();
    const field = new LightField(lights, { ...options, falloff: this.quality.pointLightFalloff });
    this.lightField = field;
    return field;
  }

  /**
   * Hand a world's DriftLight volume to the renderer: every fixed light of a city, summed offline by
   * `bakeDenseField`, standing in past the frame's exact choice. Replaces any field made before, of
   * either kind; the scene calls `field.follow(buffer.complete, ...)` each frame as it would for
   * `createLightField`, and marks the lights the volume summed `inLightField` so none is counted
   * twice. See `driftLight/worldLightField.ts`.
   */
  createWorldLightField(
    volume: DenseLightVolume,
    options: WorldLightFieldOptions = {},
  ): WorldLightField {
    this.releaseRun();
    this.forgetLightFieldVolumes();
    const field = new WorldLightField(volume, options);
    this.lightField = field;
    return field;
  }

  /** Let go of the field and its volumes; the scene's lights are all exact again. */
  disposeLightField(): void {
    this.releaseRun();
    this.forgetLightFieldVolumes();
    this.lightField = null;
  }

  private forgetLightFieldVolumes(): void {
    if (this.driftIndex !== null) this.gl.deleteTexture(this.driftIndex);
    if (this.driftAtlas !== null) this.gl.deleteTexture(this.driftAtlas);
    this.driftIndex = null;
    this.driftAtlas = null;
  }

  /**
   * Upload the field's two volumes, once, when its last brick has baked: nothing samples them
   * before that, so uploading as bricks land would be work for no picture.
   */
  private uploadLightField(): void {
    const field = this.lightField;
    if (field instanceof LightField && field.refreshing && this.driftAtlas !== null) {
      if (field.refresh(FIELD_REFRESH_BRICKS)) {
        const [aw, ah, ad] = field.atlasSize;
        this.gl.bindTexture(this.gl.TEXTURE_3D, this.driftAtlas);
        this.gl.texSubImage3D(
          this.gl.TEXTURE_3D,
          0,
          0,
          0,
          0,
          aw,
          ah,
          ad,
          this.gl.RGBA,
          this.gl.HALF_FLOAT,
          field.atlas,
        );
        this.gl.bindTexture(this.gl.TEXTURE_3D, null);
      }
      return;
    }
    if (field === null || this.driftAtlas !== null || !field.ready || field.empty) {
      return;
    }
    const { gl } = this;
    const [ix, iy, iz] = field.indexDims;
    const index = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, index);
    gl.texImage3D(
      gl.TEXTURE_3D,
      0,
      gl.R32UI,
      ix,
      iy,
      iz,
      0,
      gl.RED_INTEGER,
      gl.UNSIGNED_INT,
      field.index,
    );
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const [aw, ah, ad] = field.atlasSize;
    const atlas = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, atlas);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, aw, ah, ad, 0, gl.RGBA, gl.HALF_FLOAT, field.atlas);
    /* Filtered, because a brick's samples share their faces: the lookup is seamless inside one. */
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) {
      gl.texParameteri(gl.TEXTURE_3D, wrap, gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_3D, null);
    this.driftIndex = index;
    this.driftAtlas = atlas;
    /* The first volume is when the lit programs start reading one. See `litOn`. */
    this.askLit('DRIFT_LIGHT');
  }

  /** The field's uniforms and volumes for this pass, or the stand-ins that switch it off. */
  private bindDriftLight(u: Record<string, WebGLUniformLocation>, eye: ArrayLike<number>): void {
    const { gl } = this;
    this.uploadLightField();
    const d = this.driftUniforms;
    resolveDriftLight(
      this.driftAtlas === null ? null : this.lightField,
      this.probePassActive,
      eye,
      d,
    );
    gl.uniform4fv(u['uDriftLight'] ?? null, d.light);
    gl.uniform4fv(u['uDriftLightOrigin'] ?? null, d.origin);
    gl.activeTexture(gl.TEXTURE0 + DRIFT_LIGHT_INDEX_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_3D, this.driftIndex ?? this.emptyDriftIndex);
    gl.uniform1i(u['uDriftLightIndex'] ?? null, DRIFT_LIGHT_INDEX_TEXTURE_UNIT);
    gl.activeTexture(gl.TEXTURE0 + DRIFT_LIGHT_ATLAS_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_3D, this.driftAtlas ?? this.emptyDriftAtlas);
    gl.uniform1i(u['uDriftLightAtlas'] ?? null, DRIFT_LIGHT_ATLAS_TEXTURE_UNIT);
  }

  /**
   * Everything one flat program needs to know about this frame.
   *
   * Split out of `bindMeshPass` so it can be run against each program rather than only the one
   * that happened to be bound. Takes its uniform table as a parameter for exactly that reason: a
   * method reaching for `this.flatUniforms` would silently write the plain program's locations
   * whichever program is current, which is an `INVALID_OPERATION` that uploads nothing.
   */
  private writeMeshPassState(
    u: Record<string, WebGLUniformLocation>,
    camera: Camera,
    env: Environment,
  ): void {
    const { gl } = this;
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, this.viewProjFor(camera));
    /* The frame's wind, for any geometry carrying a per-vertex sway lane. A program that does not
       declare these gets `null` locations and uploads nothing, which is what makes this safe to
       run against every mesh program rather than only the ones that bend. */
    this.uploadWind(u, this.frameWind);
    /*
     * **Refraction off, and the sampler pointed at a real texture anyway.**
     *
     * An unbound sampler defaults to unit 0, which this pass holds a shadow map in — two sampler
     * types on one unit is undefined at best and an INVALID_OPERATION at worst, for a fetch the
     * branch was never going to take. So the empty texture is bound every frame and read nowhere
     * unless a draw sets the strength above zero.
     */
    gl.activeTexture(gl.TEXTURE0 + REFRACT_SCENE_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.overlayTexture ?? this.mirrorTexture ?? this.emptyTexture2D);
    gl.uniform1i(u['uRefractScene'] ?? null, REFRACT_SCENE_TEXTURE_UNIT);
    /* The draws' overlay, none at a pass's start, and its atlas above: see `setSurfaceOverlay`. */
    gl.uniform4fv(u['uOverlay'] ?? null, this.overlayFloats);
    gl.uniform4fv(u['uWorldUv'] ?? null, this.projection);
    gl.uniform4fv(u['uLayers'] ?? null, this.layerFloats);
    gl.uniform4fv(u['uLayerLooks'] ?? null, this.lookFloats);
    gl.uniform4fv(u['uDetail'] ?? null, this.detailFloats);
    gl.uniform4fv(u['uEmissiveFlow'] ?? null, this.flowFloats);
    gl.uniform4fv(u['uIridescence'] ?? null, this.iridescentFloats);
    gl.uniform4fv(u['uReliefMap'] ?? null, this.reliefFloats);
    gl.uniform4fv(u['uMirror'] ?? null, this.mirrorFloats);
    /* The frame's decals as last laid, held across passes, and every surface receiving them. */
    gl.uniform4fv(u['uBaseDecals'] ?? null, this.baseDecalFloats);
    gl.uniform4f(u['uDecalReceiver'] ?? null, 0, 0, 0, 0);
    /* Neither refracting nor glass, which is every draw that does not say otherwise. See
       `bindSeeThrough` for the four numbers in the one vector. */
    gl.uniform4f(u['uSeeThrough'] ?? null, 0, 0, 0, 0);
    gl.uniform4f(u['uRefractTint'] ?? null, 1, 1, 1, 1);
    /* No light through from behind: no material at a pass's start. See `writeTransmission`. */
    const through = this.transmission;
    gl.uniform4f(
      u['uGlassTint'] ?? null,
      through[0] ?? -1,
      through[1] ?? -1,
      through[2] ?? -1,
      through[3] ?? 0,
    );
    gl.uniform3fv(u['uDirectionalDir'] ?? null, env.directionalDir);
    this.sunPasses.litWith(env);
    gl.uniform3fv(u['uDirectionalColor'] ?? null, env.directionalColor);
    gl.uniform3fv(u['uAmbient'] ?? null, env.ambient);
    /*
     * The ground half of the hemisphere, which this pass never uploaded.
     *
     * `flat.ts` is the only shader that declares `uAmbientGround`, and the only place it
     * was written was the plume pass — where the shader does not declare it, so that write
     * went nowhere. An unwritten GL uniform is **zero**, so every downward-facing surface
     * in every world drawn by this engine took an ambient of pure black, and the
     * `mix(uAmbientGround, uAmbient, n.y * 0.5 + 0.5)` that is supposed to be a hemisphere
     * was a fade from the sky colour to nothing.
     *
     * The same failure as `uTint`, which rendered a whole world black for the same reason:
     * a uniform nobody writes is not "the default", it is zero. Both stayed invisible to
     * the first consumer for the same kind of reason — it tints avatar parts, so `uTint`
     * was set by accident, and it is an outdoor game whose surfaces face the sky, so the
     * ground half never had anything to light. An indoor world is all ceiling, and the
     * ceiling came out
     * nearly black: measured at 0.017 against the 0.094 of the renderer being reproduced.
     */
    gl.uniform3fv(u['uAmbientGround'] ?? null, env.ambientGround ?? env.ambient);
    /*
     * And the output transform, which this pass also never uploaded.
     *
     * The same fault, found by the same test in the same minute: the only write was in the
     * plume pass, so the *world* has been drawn with `uOutputTransform` at its unwritten
     * value of 0 — `none` — ever since the option was added. A consumer asking for `aces`
     * got tone mapping on its smoke and linear values on everything else, which is exactly
     * the "dark and muddy midtones" the option exists to remove. It presents as the option
     * not working rather than as the option not arriving.
     */
    /*
     * The grade, and **only where this pass is the last one.**
     *
     * With a scene target the resolve applies it, so the mesh pass must not: grading twice is a
     * curve applied to its own output, and grading early throws away the range a float target
     * exists to keep. With `screenEffects` off there is no resolve at all and the mesh pass
     * writes straight to the canvas, so it stays where it always was.
     *
     * Every other pass grades through the same gate, `passGrade`, so a frame without a composite
     * is graded pass by pass to the curve a composite would have applied once.
     */
    gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    gl.uniform1f(u['uOutputExposure'] ?? null, this.passGradeExposure());
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    /*
     * Solid, every frame, before anything asks otherwise. A GL uniform starts at
     * zero, so an opacity nobody set is a world drawn with an alpha of nothing —
     * invisible the moment the canvas is composited over the page, and perfectly
     * fine until it is.
     */
    gl.uniform1f(u['uOpacity'] ?? null, 1);
    /*
     * Lit and fogged by default, for the same reason `uOpacity` is reset rather than left to
     * GL's own zero: every draw before `drawTranslucentMesh`'s options existed shaded and
     * fogged, and an unwritten `uLightingEnabled` would silently draw the entire world flat.
     * `drawTranslucentMesh` overrides these per call and puts them back afterwards, the same
     * shape `uOpacity` and `uTint` already use.
     */
    gl.uniform1i(u['uLightingEnabled'] ?? null, 1);
    gl.uniform1i(u['uFogEnabled'] ?? null, FOG_RECEDE);
    /* Grain on by default, so every scene written before it was a choice looks unchanged. */
    gl.uniform1f(u['uGrain'] ?? null, 1);
    /* The weighting and the dither as they stand, which `bindMeshPass` has just cleared: a program
       built in the middle of a pass takes what the caller set. See `setDitherFade`. */
    this.writeMode(u);
    /* The draw's own ambient as it stands, which `bindMeshPass` has just cleared: a program built
       in the middle of a pass takes what the caller set. See `setAmbientSH`. */
    gl.uniform4fv(u['uAmbientSH[0]'] ?? null, this.ambientSH);
    /*
     * Which chain the probe holds, no environment reflection, and an environment at its own
     * brightness — the reflectivity's identity is 0 and the gain's is 1 — as `bindMeshPass` set
     * them, or as a draw since has: a program built in the middle of a pass takes what stands.
     * See `setSurfaceReflectivity` and `setEnvironmentGain`.
     */
    gl.uniform4fv(u['uEnvironmentDials'] ?? null, this.environmentDials);
    gl.uniform4fv(u['uEnvironmentMixing'] ?? null, this.environmentMixing);
    /* And no relief unless a caller asks, for the same reason. */
    gl.uniform2f(u['uRelief'] ?? null, 0, RELIEF_CYCLES);
    /* And no relief read off a surface texture either, for the same reason. */
    gl.uniform1f(u['uTextureRelief'] ?? null, 0);
    /* The mirror's plane in a reflection pass, and zero — which clips nothing — in every other. */
    gl.uniform4fv(u['uClipPlane'] ?? null, this.passClip() ?? NO_CLIP_PLANE);
    resolveSurfaceScene(env, this.surfaceScene);
    gl.uniform4fv(u['uSurfaceScene'] ?? null, this.surfaceScene);
    bindAtmosphere(gl, u, env, this.mediumHeight(camera), this.waterHere);
    /* The emissive gain and the night factor, as the pass set them. See `uEmission`. */
    gl.uniform3fv(u['uEmission'] ?? null, this.emission);
    /* Absent means zero, so a world written before this term existed adds nothing. */
    gl.uniform1f(u['uNightEmissive'] ?? null, env.nightEmissive ?? 0);
    /*
     * **The light matrix as the scene built it, uncorrected, whichever way scene depth runs.**
     *
     * `shadowFactor` projects with this and then does `p = p * 0.5 + 0.5` on all three axes — the
     * OpenGL convention, written into the shader — while `GL_SHADOW_REMAP` performs that same
     * range change in the matrix. Handing the corrected one here applies it twice and lands every
     * receiver depth in `[0.5, 1]` against a map holding `[0, 1]`, which biases every comparison
     * and drags the far fade across the whole cascade. `webgpu/renderer.ts` states the rule for
     * its own copy of this lookup; the two backends have to project the same way.
     */
    gl.uniformMatrix4fv(u['uLightViewProj'] ?? null, false, env.lightViewProj);
    gl.uniform1f(u['uShadowStrength'] ?? null, this.sunShadows === null ? 0 : env.shadowStrength);
    gl.uniform1f(u['uShadowMapSize'] ?? null, this.quality.directionalShadowMapSize);
    gl.uniform1f(u['uShadowDepthSpan'] ?? null, env.shadowDepthSpan);
    /* The moving layer's own matrix and span, where the program reads one: see `movingLightFor`. */
    const moving = this.movingLightFor(env);
    gl.uniformMatrix4fv(u['uMovingLightViewProj'] ?? null, false, moving);
    gl.uniform1f(u['uMovingShadowDepthSpan'] ?? null, orthographicDepthSpan(moving));
    gl.uniform4f(
      u['uShadowLimits'] ?? null,
      this.quality.directionalShadowMaxDistance,
      this.quality.directionalShadowMaxSlope,
      sunSlack(env.lightViewProj, this.quality.directionalShadowMapSize),
      sunSlack(moving, this.quality.directionalShadowMapSize),
    );
    gl.uniform1i(u['uSunLayers'] ?? null, this.sunFilled.read());
    gl.uniform1i(u['uShadowFilterTaps'] ?? null, this.quality.shadowFilterTaps);
    /* The near corner, and in its w the frame the cutout dither moves with. See `uHighlightMin`.
       An environment written by hand may leave the box out, as the far corner says below. */
    const min = env.highlightMin as ArrayLike<number> | undefined;
    gl.uniform4f(
      u['uHighlightMin'] ?? null,
      min?.[0] ?? 0,
      min?.[1] ?? 0,
      min?.[2] ?? 0,
      this.cutoutFrame,
    );
    /* The far corner, and the gain in its w. See `uHighlightMax`. */
    /* An environment written by hand may leave the box out; then there is none, as before. */
    const max = env.highlightMax ?? NO_HIGHLIGHT;
    gl.uniform4f(
      u['uHighlightMax'] ?? null,
      max[0] ?? 0,
      max[1] ?? 0,
      max[2] ?? 0,
      env.highlightGain ?? 0,
    );

    /* How many and how they fall off; the lamps themselves are in the block. See `openLights`. */
    const { passLights } = this;
    gl.uniform1i(u['uLightCount'] ?? null, passLights.count);
    gl.uniform1i(
      u['uLightFalloff'] ?? null,
      passLights.falloff |
        (this.lampCounts ? LAMP_COUNTS : 0) |
        lampSlackBits(this.quality.pointShadowFaceSize),
    );
    this.bindClusters(u, camera, env);
    this.bindIesAtlas(u);
    gl.uniform1i(u['uAreaLightCount'] ?? null, env.areaLights?.count ?? 0);

    /*
     * Only when the shader has somewhere to put them. With directional shadows off these
     * three samplers are not compiled, so binding to their units is describing a feature
     * that does not exist in the program about to run.
     *
     * The placeholder rather than `null` where a map is merely absent: an unbound sampler
     * is an *incomplete* texture, and a driver may fetch its descriptor before evaluating
     * the runtime branch that would have skipped the read. See `emptyTexture.ts`.
     */
    if (this.quality.directionalShadows) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.sunShadows?.texture ?? this.emptyTexture2DArray);
      gl.uniform1i(u['uSunShadows'] ?? null, 0);
      /* What the sun keeps through glass, or the one-texel stand-in the lookup reads as none. */
      gl.activeTexture(gl.TEXTURE0 + SUN_GLASS_TINT_TEXTURE_UNIT);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.sunGlassTint?.texture ?? this.emptyTexture2DArray);
      gl.uniform1i(u['uSunGlassTints'] ?? null, SUN_GLASS_TINT_TEXTURE_UNIT);
    }

    if (this.pointShadows === null) {
      /*
       * Nothing to point anywhere: with point shadows off the shader is compiled without
       * a single cubemap sampler, so there are no units to fill and no index array to
       * mark inactive. This used to bind twelve textures and write twelve uniforms every
       * frame to describe a feature that was switched off.
       */
    } else {
      this.bindPointShadows(u, DIRECTIONAL_SHADOW_UNITS);
    }

    /*
     * The pass opens untextured, so a caller that never asks for a surface texture gets
     * exactly the shading it always did.
     *
     * The sampler is pointed at its unit once here rather than per draw: it is constant
     * for the life of the program, and re-writing a uniform that cannot have changed is
     * the sort of per-draw cost this renderer avoids everywhere else.
     */
    /*
     * And the surface unit, which starts every pass with no texture on it: its flag in `uMaterialFlags`
     * is 0 until a caller asks for one, and a world that never asks would otherwise leave
     * this sampler incomplete for the whole session.
     */
    /*
     * The room, for whatever `setSurfaceReflectivity` is turned up on.
     *
     * Only when a probe exists: without one the program declares no probe array here at all, and
     * none of these names are in it.
     *
     * **Off, and bound to the placeholder, while a probe is being baked.** WebGL2's
     * rendering-feedback-loop check is per texture object rather than per image, so sampling the
     * array while any layer of it is attached is undefined — on a layer the pass does not write. The strength going to
     * zero would not be enough on its own — a driver may fetch a sampler's descriptor before it
     * evaluates the arithmetic that discards the result, which is the same reason
     * `emptyTexture.ts` exists.
     *
     * **Except a bounce bake, which reads it on purpose.** Its faces are drawn into the capture
     * cube, and the array is attached only by the convolution after them, so no pass both samples
     * and attaches it.
     */
    if (this.probeCapture !== null) {
      const array = this.probeArray;
      const grid = this.probes;
      const usable =
        array !== null &&
        grid !== null &&
        array.usable &&
        this.probeSweeps?.ready === true &&
        (!this.probePassActive || this.probeBounce);
      gl.activeTexture(gl.TEXTURE0 + ENVIRONMENT_TEXTURE_UNIT);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, usable ? array.texture : this.emptyTexture2DArray);
      gl.uniform1i(u['uEnvironment'] ?? null, ENVIRONMENT_TEXTURE_UNIT);
      gl.uniform1f(u['uEnvironmentEnabled'] ?? null, usable ? 1 : 0);
      /*
       * Which chain was baked into the layers, because the level and the weight both depend on it.
       *
       * **Read at bake time now rather than at bind time.** There were two cubes and this chose
       * between them; there is one array, so `RenderQuality.environmentPrefilter` decides what the
       * convolution writes and a profile that changes it has to bake again.
       */
      this.environmentDials[0] = this.quality.environmentPrefilter ? 1 : 0;
      gl.uniform4fv(u['uEnvironmentDials'] ?? null, this.environmentDials);
      gl.uniform1f(u['uEnvironmentMaxLod'] ?? null, array?.ggxMaxLevel ?? 0);
      /*
       * The map's edge, which used to be `exp2(maxLod)` and is not any more: the chain stops one
       * level below the cosine convolution, so the top level is 4 while the map is 256 across. The
       * shader's footprint arithmetic wants the edge and its level clamp wants the top, and those
       * are two numbers now.
       */
      gl.uniform1f(u['uEnvironmentEdge'] ?? null, array?.edge ?? 1);
      /* Never on this backend: what fills a visibility map is a compute dispatch. See `probeGrid.ts`. */
      gl.uniform1f(u['uProbeVisibilityEnabled'] ?? null, 0);
      gl.uniform1f(u['uEnvironmentIrradianceLevel'] ?? null, array?.irradianceLevel ?? 0);
      /*
       * Where the probes stand: four uniforms whatever the probe count, because this shader is
       * already 1.7x over WebGL2's guaranteed fragment uniform budget before a probe is placed.
       */
      const origin = grid?.origin ?? WORLD_ORIGIN;
      const invSpacing = grid?.invSpacing ?? UNIT_STEP;
      const counts = grid?.counts ?? UNIT_STEP;
      gl.uniform3f(u['uProbeGridOrigin'] ?? null, origin[0], origin[1], origin[2]);
      gl.uniform3f(u['uProbeGridInvSpacing'] ?? null, invSpacing[0], invSpacing[1], invSpacing[2]);
      gl.uniform3f(u['uProbeGridCounts'] ?? null, counts[0], counts[1], counts[2]);
      /*
       * Whether the grid supplies the scene's ambient, which is `ProbeBakeOptions.irradiance` at
       * grid scope. Separate from `usable` for the reason the projection's own gate was: a
       * consumer can want the reflection and not the substitution, and wanting that was filed four
       * times over two days as four different bugs before it could be asked for.
       */
      gl.uniform1f(u['uProbeGridAmbient'] ?? null, usable && this.probeAmbient ? 1 : 0);
      /* Which sets the shading reads, and how far between them. See `probeSweeps.ts`. */
      const sets = this.probeSweeps?.uniforms(this.probeSets) ?? this.probeSets.fill(0);
      gl.uniform3f(u['uProbeGridSets'] ?? null, sets[0] ?? 0, sets[1] ?? 0, sets[2] ?? 0);
    }

    this.bindDriftLight(u, camera.position);

    gl.activeTexture(gl.TEXTURE0 + SURFACE_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
    gl.uniform1i(u['uAlbedo'] ?? null, SURFACE_TEXTURE_UNIT);
    /* Every material switch off — the albedo, both maps, two-sided — in their one row. */
    gl.uniform4i(u['uMaterialFlags'] ?? null, 0, 0, 0, 0);
    /* No albedo, so no effects table: the stand-in, which the shader reads as none. */
    gl.activeTexture(gl.TEXTURE0 + SURFACE_EFFECTS_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.emptyTexture2D);
    gl.uniform1i(u['uSurfaceEffects'] ?? null, SURFACE_EFFECTS_TEXTURE_UNIT);
    gl.uniform2f(u['uUvScale'] ?? null, 1, 1);
    gl.uniform2f(u['uUvOffset'] ?? null, 0, 0);
    gl.uniform4f(u['uCutout'] ?? null, 0, 0, 0, 0);

    /*
     * **And the normal map, which this did not reset and had to.**
     *
     * `setMaterial`'s own comment says a pass cannot inherit a material from the one before it,
     * and that was true of the albedo alone. `uNormalStrength` is an ordinary GL uniform and
     * survives a pass boundary, so a pass that ended normal-mapped handed its map to the next one
     * until something called `setMaterial` — every mesh in it lit through an image it never asked
     * for, at whatever strength the previous pass chose.
     *
     * Invisible in every capture this repository takes, because no published scene binds a normal
     * map. And **the two backends disagreed about it**: WebGPU sets `materialSlot` to -1 when a
     * pass opens, so the next draw copies the pass's base block, in which this term is zero.
     *
     * The sampler goes back to the stand-in rather than being left on the caller's texture,
     * matching the albedo above and for the same reason `emptyTexture.ts` gives: a driver may
     * fetch a sampler's descriptor before it evaluates the branch that would have skipped the read.
     */
    gl.activeTexture(gl.TEXTURE0 + NORMAL_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
    gl.uniform1i(u['uNormalMap'] ?? null, NORMAL_TEXTURE_UNIT);
    gl.uniform1f(u['uNormalStrength'] ?? null, 0);

    /* And the ORM map, for the reason directly above and the one above that. */
    gl.activeTexture(gl.TEXTURE0 + ORM_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
    gl.uniform1i(u['uOrmMap'] ?? null, ORM_TEXTURE_UNIT);
    gl.uniform3f(u['uOrmScale'] ?? null, 1, 1, 1);

    /* And the emissive map. The scale goes back to one, which is the identity it multiplies by. */
    gl.activeTexture(gl.TEXTURE0 + EMISSIVE_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
    gl.uniform1i(u['uEmissiveMap'] ?? null, EMISSIVE_TEXTURE_UNIT);
    gl.uniform3f(u['uEmissiveScale'] ?? null, 1, 1, 1);

    /* And the shading model: its map back to the stand-in and its numbers to the standard's. */
    gl.activeTexture(gl.TEXTURE0 + MODEL_MAP_TEXTURE_UNIT);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.emptyTexture2DArray);
    gl.uniform1i(u['uModelMap'] ?? null, MODEL_MAP_TEXTURE_UNIT);
    gl.uniform4fv(u['uModelParams'] ?? null, NO_MODEL_PARAMS);

    /*
     * White, because a uniform nobody has written is **zero**, and this one multiplies
     * vertex colour.
     *
     * `drawMesh` writes `uTint` only when a caller passes one, and hands it back to white
     * afterwards. That is correct bookkeeping for a tint that arrives, and it leaves a
     * hole for one that never does: until the first tinted draw in the life of the
     * program, `uTint` is `vec3(0)` and `vColor = aColor * uTint` is black. Every surface
     * in the world renders black, with no GL error and nothing in the console.
     *
     * The first consumer never saw it because it draws avatar parts with a tint, so its
     * first frames set the uniform as a side effect and the reset leaves white behind. A
     * consumer that tints nothing — a world lit entirely by its own vertex colours and a
     * surface texture — gets a black screen and no clue why. Found exactly that way.
     *
     * Here rather than in the constructor because this is where the pass declares the
     * state it starts from; one uniform write per pass is not a cost worth reasoning about,
     * and it also covers a program left mid-tint by an aborted frame.
     */
    gl.uniform3fv(u['uTint'] ?? null, WHITE_TINT);
  }

  /**
   * Draw world geometry.
   *
   * `depthLayer` orders geometry that **occupies the same surface** as other geometry
   * — a deck crossing another deck, a kerb fused into the slab it trims, a marking
   * inlaid in a floor. A higher layer wins the depth test wherever two surfaces
   * coincide. 0, the default, is the base world and takes no offset at all.
   *
   * The engine cannot guess which of two fused surfaces should win, so it does not
   * try: the consumer declares the order once, and the engine's promise is that the
   * answer is then the *same from every angle*. That is the whole defect — not that
   * the wrong surface wins, but that which one wins is not decided anywhere.
   *
   * Without it, two coplanar surfaces are a coin toss taken per pixel. Their
   * interpolated depths are equal in exact arithmetic, so the comparison is decided
   * by which way the rounding fell in each triangle's interpolators, and that
   * pattern changes with the view: a kerb reads as a full band from one angle and a
   * hairline from another, and the seam between two fused slabs crawls with a hatch.
   *
   * It turned up in six places in a single session, and the right call was to refuse
   * the workaround: this belongs at engine level, and level design should not be bent
   * around an engine bug. The workaround is real — consumers had been lifting markings
   * a centimetre or two off the surfaces they belong to, one hand-tuned constant at a
   * time, to dodge this.
   *
   * Two measurements narrowed it to exactly this and are worth keeping, because both
   * eliminate a plausible cure:
   *
   * - **Not depth precision.** With the near plane at 2.0 the buffer resolves seven
   *   microns at the distances involved and the artefact was unchanged. So the
   *   surfaces are not nearly-coincident, they are *coincident* — and no depth
   *   format separates equal depths. That is what took a reversed-Z conversion off
   *   the table.
   * - **Not the shadow pass.** With `?shadows=0`, unchanged.
   *
   * `POLYGON_OFFSET_FILL` is the feature built for this. The slope term matters as
   * much as the constant one: a band seen at a grazing angle covers many depth units
   * across one pixel, and a fixed nudge that suffices head-on vanishes there.
   */
  drawMesh(
    mesh: Mesh,
    model: ReadonlyMat4,
    depthLayer = 0,
    /**
     * Optional per-draw colour multiplier, or null for the mesh's own colours.
     *
     * For anything that has to take on a colour decided at runtime — a part matching the
     * surface underneath it, a highlight, a team tint — where the alternative is
     * rebuilding vertex data every frame. Reset to white after the call, so a caller that
     * passes one cannot leak it into the next draw.
     */
    tint: Vec3 | null = null,
    /**
     * Where the mesh was last frame, a `Mover` or a matrix, which the temporal resolve follows under
     * `temporalAa`: a rigid, skinned or rewritten mesh is drawn again into the motion target at the
     * end of the frame, so its pixels reproject by its own motion and not the camera's alone. See
     * `motionTarget.ts`; a mover is advanced only where the resolve reads it.
     */
    previousModel: ReadonlyMat4 | Mover | null = null,
  ): void {
    /* The flag and not the context itself, which is a call into the browser for every object drawn:
       nothing here touches the context until `drawHeldRun`, which does ask. */
    if (this.contextLostFlag) return;
    /* A mover's own motion is not blurred here: see `setCameraMotionBlur`. Said once. */
    if (
      previousModel !== null &&
      !this.warnedObjectBlur &&
      this.quality.cameraMotionBlur * this.motionBlurScale > 0
    ) {
      this.warnedObjectBlur = true;
      console.warn(OBJECT_BLUR_UNKEPT);
    }
    /* Geometry that has not all arrived is not drawn, nor a mesh with none. See `Mesh.complete`
       and `Mesh.indexCount`. */
    if (!mesh.complete || mesh.indexCount === 0) return;
    noteMapsWithoutUvs(mesh, mesh.hasUvs, this.materialHasMaps);

    /*
     * Skipped where the flag asks and the bounds say so.
     *
     * **Only the draw is saved, and that is the smaller half.** A caller has already paid for
     * the model matrix, whatever animation produced it and any material state it set, and none
     * of that can be recovered from here — `visible` exists so a consumer can skip all of it.
     * What this saves is the GPU's share, which for a heavy mesh is most of the cost and for a
     * trivial one is very little.
     */
    const bounds = this.quality.cullDraws
      ? boundsAsDrawn(
          mesh,
          this.skinPaletteSet ? this.paletteData : null,
          this.cloth !== null,
          this.poseBox,
        )
      : mesh.bounds;
    if (this.quality.cullDraws && !this.visible(bounds, model)) return;
    /*
     * And the other half of the same question, where the profile asked for one. Gated on
     * `cullDraws` alongside the frustum test, because both are the renderer doing a consumer's
     * culling for it and a consumer that culls its own wants neither. `occluded` answers false
     * whenever anything is uncertain, so a scene that declared no occluders draws exactly as it
     * did before.
     */
    if (this.quality.cullDraws && this.occluded(bounds, model)) return;
    this.takeMaterial();
    if (this.followsMotion()) this.recordDrawMotion(mesh, model, previousModel);
    if (this.holdRun(mesh, model, depthLayer, tint)) return;
    this.drawBudget.ask();
    /*
     * Skin under the screen-space blur draws its halves: the frame's, then at once its diffuse's
     * light and its colour, each into the blur's own target.
     */
    const splits = this.skinSplits();
    /* A split skin draws its three halves or none, where a half may still be compiling. */
    if (splits && this.parallelCompile !== null && !this.skinHalvesReady(mesh)) return;
    /* An opaque lit draw into the frame writes its material's reflection too: see `reflectionKeeps`. */
    const keeps = this.reflectionKeeps();
    if (splits) this.skinScatter?.mark();
    if (keeps) this.reflectionTargets?.on();
    this.drawMeshHalf(mesh, model, depthLayer, tint, splits ? 'scene' : 'whole');
    if (keeps) this.reflectionTargets?.off();
    if (splits && this.skinScatter !== null) {
      this.skinScatter.begin();
      this.drawMeshHalf(mesh, model, depthLayer, tint, 'diffuse');
      this.skinScatter.beginAlbedo();
      this.drawMeshHalf(mesh, model, depthLayer, tint, 'albedo');
      this.skinScatter.cover();
      this.sceneTarget?.bind();
    }
  }

  /**
   * The run of like draws asked for and not yet made, and the state they were asked for under. See
   * `drawRun.ts`.
   *
   * **This backend issues a draw where it is asked for one, so a run has to be held back**, and
   * everything that could see the difference has to let it go first. That is a rule rather than a list
   * of places: every public method begins with `releaseRun`, but for the few that only answer a
   * question, and `drawRuns.test.ts` reads the class to hold it to that.
   */
  private readonly run = {
    mesh: null as Mesh | null,
    count: 0,
    layer: 0,
    twoSided: false,
    coverage: false,
    keeps: false,
    /** Whether any of its draws has a tint, so that an instanced one has to read them. */
    tinted: false,
    packed: new Float32Array(RUN_HELD * INSTANCE_FLOATS),
  };
  private runBuffer: WebGLBuffer | null = null;
  /** The instanced program a run is waiting for, compiling off the main thread. */
  private runProgram: StartedProgram | null = null;
  private runProgramFrame = 0;

  /** Hold a draw as one more of a run, or start one with it. False where it cannot be held. */
  private holdRun(mesh: Mesh, model: ReadonlyMat4, depthLayer: number, tint: Vec3 | null): boolean {
    const { run } = this;
    /* Its own program, or a half of its own beside it: what a run's one loop does not draw. */
    const plain =
      !mesh.isSkinned && mesh.morph === null && (this.currentMaterial?.model ?? null) === null;
    if (run.count > 0 && (run.mesh !== mesh || run.layer !== depthLayer || !plain)) {
      this.releaseRun();
    } else if (run.count === RUN_HELD) {
      this.releaseRun();
    }
    if (!plain) return false;
    if (!packRunInstance(run.packed, run.count * INSTANCE_FLOATS, model, tint)) {
      this.releaseRun();
      return false;
    }
    if (run.count === 0) {
      run.mesh = mesh;
      run.layer = depthLayer;
      run.twoSided = this.materialDoubleSided;
      run.coverage = this.cutoutResolveNow(this.currentMaterial, false) === 'coverage';
      run.keeps = this.reflectionKeeps();
      run.tinted = false;
    }
    run.tinted ||= tint !== null;
    run.count += 1;
    return true;
  }

  /** Make the draws held back, if there are any. */
  /**
   * Draw what is held before anything else happens. `keepVolumes` is the light volume's own call: the meshes held are
   * drawn, and half-size volumes held stay held, so consecutive ones are added to the frame in one composite.
   */
  private releaseRun(keepVolumes = false): void {
    if (this.run.count > 0) this.drawHeldRun();
    if (!keepVolumes && this.halfVolumes?.held === true) this.compositeVolumes();
  }

  /**
   * A held run, as instances where it is long enough and their program is ready, and otherwise one
   * at a time under state written once.
   *
   * The state around it is `drawMeshHalf`'s, which says why each is what it is.
   */
  private drawHeldRun(): void {
    const { gl, run } = this;
    const { mesh, count } = run;
    run.count = 0;
    run.mesh = null;
    if (mesh === null || this.contextLost) return;
    const gathered = count >= RUN_WORTH && !mesh.hasChannel && this.runsGather(count);
    const lean = this.leanProgram(gathered ? 'instanced' : 'plain', mesh, run.tinted);
    const u = lean?.uniforms ?? (gathered ? this.flatInstancedUniforms : this.flatUniforms);
    if (u === null) return;
    if (lean === null) {
      this.useLit(gathered ? (this.flatInstancedProgram as WebGLProgram) : this.flatProgram);
    }
    this.settleSpill();
    gl.uniform1i(u['uHasTangents'] ?? null, mesh.hasTangents ? 1 : 0);
    if (run.keeps) this.reflectionTargets?.on();
    setDepthCompare(gl, this.reversedDepth ? gl.GREATER : gl.LESS);
    if (run.coverage) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (run.twoSided) gl.disable(gl.CULL_FACE);
    const layer = Math.min(Math.max(Math.round(run.layer), 0), MAX_DEPTH_LAYER);
    if (layer > 0) {
      const offset = depthOffsetForLayer(layer, this.reversedDepth);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(offset.slope, offset.units);
    }
    if (gathered) {
      this.drawBudget.ask();
      this.runBuffer ??= gl.createBuffer();
      if (this.runBuffer !== null) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.runBuffer);
        /* The whole store given again and not a part of it rewritten: the last run's draw may still be
           reading the old one, and a driver asked to write under it waits for it. */
        gl.bufferData(gl.ARRAY_BUFFER, run.packed, gl.STREAM_DRAW, 0, count * INSTANCE_FLOATS);
        mesh.drawRun(gl, this.runBuffer, count);
      }
    } else {
      const draws = mesh.drawEach(
        gl,
        run.packed,
        count,
        u['uModel'] ?? null,
        u['uTint'] ?? null,
        this.frustum,
      );
      for (let i = 0; i < draws; i++) this.drawBudget.ask();
    }
    if (layer > 0) {
      gl.polygonOffset(0, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (run.twoSided) gl.enable(gl.CULL_FACE);
    if (run.coverage) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    setDepthCompare(gl, this.reversedDepth ? gl.GEQUAL : gl.LEQUAL);
    if (run.keeps) this.reflectionTargets?.off();
    if (gathered || lean !== null) this.useFlatProgram();
  }

  /**
   * Whether the instanced program is there to draw a run with, starting it for the first run long
   * enough to want one.
   *
   * **Never waited for**: a lit program takes a driver a good part of a second, and until it is ready a
   * run is drawn one at a time, which is already most of the saving. A context says when it is with
   * `KHR_parallel_shader_compile`; one without that query cannot be asked, and asking for the link
   * status instead is the wait itself, so it is given `RUN_COMPILE_FRAMES` to finish on its own.
   */
  private runsGather(count: number): boolean {
    if (this.flatInstancedProgram !== null) return true;
    const { gl, completion } = this;
    if (this.runProgram === null) {
      if (count < RUN_COMPILES) return false;
      this.runProgram = startProgram(
        gl,
        flatVert({ skinned: false, morphed: false, instanced: true }),
        this.flatFragSource,
        'flat.instanced',
      );
      this.runProgramFrame = this.presentedFrameCount;
      return false;
    }
    const ready =
      completion === null
        ? this.presentedFrameCount - this.runProgramFrame > RUN_COMPILE_FRAMES
        : gl.getProgramParameter(this.runProgram.program, completion.COMPLETION_STATUS_KHR) ===
          true;
    if (!ready) return false;
    const program = finishProgram(gl, this.runProgram);
    this.runProgram = null;
    this.adoptInstancedProgram(program);
    return true;
  }

  /**
   * The frame's movers drawn into the motion target against its depth, rasterised through the
   * jittered matrix every geometry upload took (`viewProjFor`) and moved between the unjittered
   * ones; null where nothing moved or the frame is multisampled, which keeps the camera's motion
   * and says so once.
   */
  private drawMotionPass(view: ReadonlyMat4): WebGLTexture | null {
    const target = this.sceneTarget;
    if (target === null || this.motionPass.recorded === 0) return null;
    if (target.sampleCount > 1) {
      if (!this.warnedMotionUnkept) {
        this.warnedMotionUnkept = true;
        console.warn(
          "Renderer: WebGL2's temporal resolve follows the camera's motion alone in a multisampled " +
            "frame; a mover's own motion is drawn against single-sampled depth.",
        );
      }
      return null;
    }
    const depth = target.depthAttachment();
    if (depth === null) return null;
    jitterProjection(
      this.motionJittered,
      this.sceneMatrix(view),
      this.temporalJitterX,
      this.temporalJitterY,
      Math.max(1, this.gl.drawingBufferWidth),
      Math.max(1, this.gl.drawingBufferHeight),
    );
    return this.motionPass.draw(
      this.gl,
      depth,
      target.frameWidth,
      target.frameHeight,
      this.reversedDepth,
      this.motionJittered,
      view as Float32Array,
      this.previousViewProj as Float32Array,
    );
  }

  /**
   * Whether a draw now is one the temporal resolve follows: the profile resolves temporally, this is
   * the frame's own picture between `beginFrame` and `endFrame`, and not a mirror's, a probe's, a
   * capture's, a shadow's or the view model's. See `motionTarget.ts`.
   */
  private followsMotion(): boolean {
    return (
      this.inFrame &&
      this.quality.temporalAa &&
      this.sceneTarget !== null &&
      !this.reflectionPassActive &&
      !this.probePassActive &&
      !this.capturePassActive &&
      !this.shadowPassActive &&
      !this.viewModelActive
    );
  }

  /**
   * A draw's motion for the resolve, decided as WebGPU's `recordDrawMotion` decides it: a mesh
   * rewritten this frame by its last positions, with or without a mover; a skinned mover by its last
   * pose; a rigid one by its last model. A cloth draw keeps the camera's motion, said once.
   */
  private recordDrawMotion(
    mesh: Mesh,
    model: ReadonlyMat4,
    previous: ReadonlyMat4 | Mover | null,
  ): void {
    const rewritten = mesh.keptPrevious && mesh.changedFrame === this.moverFrame;
    if (this.cloth !== null && this.skinPaletteSet && mesh.isSkinned) {
      if (previous !== null && !this.warnedMotionUnkept) {
        this.warnedMotionUnkept = true;
        console.warn(
          "Renderer: a cloth draw's own motion is not followed by WebGL2's temporal resolve; it " +
            "takes the camera's. WebGPU's reconstruction follows it.",
        );
      }
      return;
    }
    if (previous === null) {
      if (rewritten) this.motionPass.recordDynamic(mesh, model, model);
      return;
    }
    if (!isMover(previous)) {
      if (rewritten) this.motionPass.recordDynamic(mesh, model, previous);
      else this.motionPass.recordRigid(mesh, model, previous);
      return;
    }
    const skinned = !rewritten && this.skinPaletteSet && mesh.isSkinned;
    const verdict = advanceMover(
      previous,
      this.moverRenderer,
      this.moverFrame,
      model,
      skinned ? this.paletteData : null,
    );
    if (verdict === MOVER_TWICE) {
      if (!this.warnedMoverTwice) {
        this.warnedMoverTwice = true;
        console.warn(
          'Renderer: a Mover was drawn twice in one frame. A mover is one object; the second draw ' +
            'records no motion. Give each moving object a mover of its own.',
        );
      }
      return;
    }
    if (rewritten) {
      this.motionPass.recordDynamic(
        mesh,
        model,
        verdict === MOVER_MOTION ? previous.previousModel : model,
      );
      return;
    }
    if (verdict !== MOVER_MOTION) return;
    if (skinned) {
      this.motionPass.recordSkinned(
        mesh,
        model,
        previous.previousModel,
        /* Each exactly its rig's length, as `advanceMover` keeps them, so neither is sliced. */
        previous.palette,
        previous.previousPalette,
      );
    } else {
      this.motionPass.recordRigid(mesh, model, previous.previousModel);
    }
  }

  /**
   * Keep a dynamic mesh's positions before its frame's first rewrite, where the temporal resolve
   * follows motion: a rewrite before `beginFrame` belongs to the next frame (`frameOfChange`).
   */
  private keepPositionsBefore(mesh: Mesh): void {
    if (!(this.quality.temporalAa && this.sceneTarget !== null)) return;
    const frame = frameOfChange(this.moverFrame, this.inFrame);
    if (keepsPrevious(mesh.changedFrame, frame)) mesh.keepPrevious(this.gl);
    mesh.changedFrame = frame;
  }

  /**
   * Whether a skin draw now draws its two halves: the profile asked, the frame has not spread its
   * skin yet, this is the frame's own picture — not a mirror's or a probe's, nor an overlay after
   * the frame — and the blur's target can be had.
   */
  /**
   * Whether a draw now is the frame's own, opaque and lit, and so writes the two maps beside its
   * colour: not a mirror's, a probe's or a capture's, whose framebuffers have no maps, and not after
   * the frame. See `reflectionSurfaceTargets.ts`.
   */
  private reflectionKeeps(): boolean {
    return (
      this.reflectionTargets !== null &&
      !this.reflectionPassActive &&
      !this.probePassActive &&
      !this.capturePassActive &&
      !this.framePresented
    );
  }

  /**
   * Whether an opaque draw now is of cards of hair, none of which the frame's occlusion is to darken: `SCENE_OPAQUE_OWN_SHADE`.
   *
   * Not where the two reflection maps are drawn beside the colour: this API has one blend for all three, and theirs hold a roughness where a colour
   * has its alpha. There, with `screenReflections` on this backend, hair is darkened as it was.
   */
  private keepsItsShade(): boolean {
    return (
      this.currentMaterial?.model?.kind === 'hair' &&
      !this.framePresented &&
      !this.reflectionKeeps()
    );
  }

  private skinSplits(): boolean {
    const skin = this.skinScatter;
    const scene = this.sceneTarget;
    return (
      skin !== null &&
      scene !== null &&
      this.currentMaterial?.model?.kind === 'skin' &&
      !this.skinScattered &&
      !this.reflectionPassActive &&
      !this.probePassActive &&
      !this.capturePassActive &&
      !this.framePresented &&
      skin.ready(scene)
    );
  }

  /**
   * Spread the frame's skin and add it back: once, at the first blended draw or at the frame's end.
   * Called first in every draw WebGPU records as blended — translucent meshes and batches, text,
   * particles, plumes, wind streaks, bolts, lines, caustics, film — so the two backends add skin at
   * the same point. The frame's depth is copied for the blur to read, and where it cannot be the
   * diffuse goes back unspread rather than not at all.
   */
  private scatterSkin(): void {
    const skin = this.skinScatter;
    const scene = this.sceneTarget;
    const projection = this.frameProjection;
    if (skin === null || scene === null || this.skinScattered) return;
    /*
     * **Not the frame's picture, so not the frame's moment**: a blended draw in a mirror, a probe
     * bake or a scene capture lands over none of the frame's skin. Latching there switched the
     * spread off for the frame, so a capture with a glowing sign in it left every face drawn after
     * it flat. `scripts/capture-check.mjs`.
     */
    if (this.reflectionPassActive || this.probePassActive || this.capturePassActive) return;
    /* Latched whether or not skin was drawn: a skin drawn after this point is the whole surface. */
    this.skinScattered = true;
    skin.unmark();
    if (!skin.pending) return;
    if (projection === null) return;
    const depth = scene.snapshotDepth(true);
    mat4.invert(this.skinInverseProjection, projection);
    skin.spread(
      scene,
      depth,
      this.emptyTexture2D,
      projection,
      this.skinInverseProjection,
      this.passGrade(),
      this.passGradeExposure(),
    );
    this.useFlatProgram();
  }

  /**
   * Whether every half a split skin draws has its program, starting any that has not: a skin drawn
   * without its kept halves would lose its diffuse light for the frames they take to compile.
   */
  private skinHalvesReady(mesh: Mesh): boolean {
    const variant = this.drawVariantOf(mesh).name;
    let ready = true;
    for (const half of SPLIT_SKIN_HALVES) {
      if (this.modelProgram(variant, 'skin', half) === null) ready = false;
    }
    return ready;
  }

  /**
   * The vertex variant a draw of `mesh` takes now, and its program and uniforms where it is not the
   * plain one: what a model's program is keyed by, and what `drawMeshHalf` draws with.
   */
  private drawVariantOf(mesh: Mesh): DrawVariant {
    const out = this.drawVariant;
    /*
     * A rigged mesh takes the skinned program, an unrigged one the plain program.
     *
     * Per draw rather than per renderer, because one scene holds both. The palette binds to a
     * **vertex** texture unit, which is a separate sixteen from the fragment stage's — see
     * `skinPalette.ts`.
     *
     * A rigged mesh whose caller set no palette falls back to the plain program rather than
     * skinning by an unbound sampler: an incomplete sampler is what page-faulted an RDNA4 card in
     * this renderer's history, and a bind pose is a defined state a viewer can see and report.
     */
    const wantSkin = mesh.isSkinned && this.skinPaletteSet;
    const wantMorph = mesh.morph !== null && this.morphWeights !== null;
    /*
     * Both flags first, then the table for that pair — and each flag is dropped only if the pair it
     * belongs to was never compiled. Deriving one from the other, as the first version did, made a
     * missing skinned-only program silently switch morph off as well.
     */
    /* A rig of eight takes the pair built with SKIN_EIGHT on; `warmVariants` compiled them. */
    const eight = wantSkin && mesh.isSkinnedEight;
    /*
     * **A cloth set and a skinned draw take the cloth-bound program of this rig's kind**, compiled
     * when the binding was made. Its morph half is the mesh's whether weights are set or not: the
     * program declares the deltas whenever the mesh has them, so they are bound, at zero weight
     * when none were asked for — an unbound sampler would default to a shadow map's unit.
     */
    const cloth = wantSkin ? this.cloth : null;
    const clothKey = `${eight ? 8 : 4}|${mesh.morph !== null ? 'm' : '-'}`;
    const clothed = cloth === null ? undefined : this.clothFlat.get(clothKey);
    const bothUniforms = eight ? this.flatBoth8Uniforms : this.flatBothUniforms;
    const skinnedUniforms = eight ? this.flatSkinned8Uniforms : this.flatSkinnedUniforms;
    const both = wantSkin && wantMorph && bothUniforms !== null;
    const skinned = both || (wantSkin && skinnedUniforms !== null);
    const morphed = both || (wantMorph && !wantSkin && this.flatMorphedUniforms !== null);
    const variant =
      skinned && morphed
        ? bothUniforms
        : skinned
          ? skinnedUniforms
          : morphed
            ? this.flatMorphedUniforms
            : null;
    out.skinned = skinned;
    out.morphed = morphed;
    out.cloth = cloth;
    out.clothed = clothed;
    out.uniforms = clothed?.uniforms ?? variant ?? this.flatUniforms;
    out.program =
      clothed !== undefined
        ? clothed.program
        : skinned && morphed
          ? eight
            ? this.flatBoth8Program
            : this.flatBothProgram
          : skinned
            ? eight
              ? this.flatSkinned8Program
              : this.flatSkinnedProgram
            : morphed
              ? this.flatMorphedProgram
              : null;
    out.name =
      clothed !== undefined
        ? `cloth${eight ? 8 : 4}${mesh.morph !== null ? 'm' : '-'}`
        : skinned && morphed
          ? eight
            ? 'both8'
            : 'both'
          : skinned
            ? eight
              ? 'skinned8'
              : 'skinned'
            : morphed
              ? 'morphed'
              : 'plain';
    return out;
  }

  /**
   * The program a draw of `mesh` takes now, in use and with what poses the mesh bound: its palette,
   * the targets that lean, its cloth, an eye's axis. Null where it is still compiling and draws skip a
   * compile. Opaque draws and blended ones alike, since which pose a mesh stands in is no business of
   * how its colour lands: the blended ones took the plain program until 4.22, and a skinned coat of
   * glass stood in its bind pose on this backend alone.
   *
   * `tint` is the draw's, or null for none, where a lean program may draw it, and is left out where none may: half a skin.
   * `more` is `leanProgram`'s.
   */
  private usePosed(
    mesh: Mesh,
    model: ReadonlyMat4,
    half: SkinHalf,
    tint?: ArrayLike<number> | null,
    more: number | null = null,
  ): DrawVariant | null {
    const { gl } = this;
    const drawn = this.drawVariantOf(mesh);
    const { skinned, morphed, cloth, clothed } = drawn;
    /* A material with a model takes that model's program for the same vertex variant. */
    const modelKind = modelKeyOf(this.currentMaterial?.model);
    const lean =
      tint === undefined ? null : this.leanProgram(drawn.name, mesh, tint !== null, more);
    if (lean !== null) {
      drawn.program = lean.program;
      drawn.uniforms = lean.uniforms;
    } else if (modelKind !== null) {
      const modelled = this.modelProgram(drawn.name, modelKind, half);
      /* Still compiling, where draws skip a compile: left out until it lands. */
      if (modelled === null) {
        this.skipped.leftOut(mesh);
        return null;
      }
      drawn.program = modelled.program;
      drawn.uniforms = modelled.uniforms;
    }
    if (drawn.program === null) {
      this.useLit(this.flatProgram);
      return drawn;
    }
    const u = drawn.uniforms;
    if (lean === null) this.useLit(drawn.program);
    if (skinned || clothed !== undefined) {
      this.skinPalette.bind(gl, SKIN_PALETTE_TEXTURE_UNIT);
      gl.uniform1i(u['uJointPalette'] ?? null, SKIN_PALETTE_TEXTURE_UNIT);
    }
    this.settleSpill();
    this.spilled = this.spillsShow && (lean === null || lean.isLong);
    if ((morphed || clothed !== undefined) && mesh.morph !== null) {
      mesh.morph.bind(gl, MORPH_DELTA_TEXTURE_UNIT);
      gl.uniform1i(u['uMorphDeltas'] ?? null, MORPH_DELTA_TEXTURE_UNIT);
      gl.uniform1i(u['uMorphTargetCount'] ?? null, mesh.morph.targetCount);
      gl.uniform1i(u['uMorphTextureWidth'] ?? null, mesh.morph.width);
      gl.uniform1f(u['uMorphTurnStep'] ?? null, mesh.morph.turnStep);
      /* None set leans nowhere, which a cloth-bound draw of a morphing mesh asks for. */
      activeMorphs(this.morphWeights, mesh.morph.targetCount, LEANING, mesh.morph.arcs);
      gl.uniform4fv(u['uMorphActive'] ?? null, LEANING);
    }
    if (clothed !== undefined && cloth !== null) this.bindCloth(u, cloth);
    if (modelKind === 'eye') this.writeEyeAxis(u, model);
    return drawn;
  }

  /** Before a lit draw: have the driver finish what a long program spilled, where that would show in this one. See `spillsShow`. */
  private settleSpill(): void {
    if (!this.spilled) return;
    this.spilled = false;
    this.skinPalette.bind(this.gl, SKIN_PALETTE_TEXTURE_UNIT);
    this.skinPalette.again(this.gl);
  }

  /** One draw of a mesh, as `drawMesh` describes, of the half of a skin `half` names. */
  private drawMeshHalf(
    mesh: Mesh,
    model: ReadonlyMat4,
    depthLayer: number,
    tint: Vec3 | null,
    half: SkinHalf,
  ): void {
    const { gl } = this;
    this.compiled.asking = mesh;
    const drawn = this.usePosed(mesh, model, half, half === 'whole' ? tint : undefined);
    this.compiled.asking = null;
    if (drawn === null) return;
    const { uniforms: u, program } = drawn;
    gl.uniformMatrix4fv(u['uModel'] ?? null, false, model);
    /*
     * Whether this mesh's tangent frame is real, which the attribute cannot say for itself: the
     * absent-attribute constant is a *usable* frame rather than a sentinel. See `mesh.ts`.
     */
    gl.uniform1i(u['uHasTangents'] ?? null, mesh.hasTangents ? 1 : 0);
    if (tint !== null) gl.uniform3fv(u['uTint'] ?? null, tint);
    const layer = Math.min(Math.max(Math.round(depthLayer), 0), MAX_DEPTH_LAYER);
    /*
     * `LESS`, not the `LEQUAL` this context is set up with, and it is the other half of
     * the coincident-surface fix — the half `depthLayer` cannot reach.
     *
     * Under `LEQUAL` a fragment whose depth *equals* what is stored passes and overwrites
     * it. So two coplanar surfaces do not merely tie, they re-write each other, and a
     * single unit of rounding either way decides which one survives at each pixel. That is
     * the residual that kept turning up after the layers went in — tiny borders of the
     * elements *under* a platform showing on it at certain camera angles — and it is the case no
     * polygon offset can touch, because the two faces are inside one draw call and there
     * is nothing to bias them apart with.
     *
     * `LESS` rejects the tie instead. The first surface written wins, at every pixel,
     * whatever the rounding did — so a stone's underside cannot come through the terrace
     * it stands on, and the answer does not change when the camera moves.
     *
     * Scoped to this call and handed straight back, rather than changed at setup, because
     * other passes genuinely need the equal case: the sky is a full-screen triangle at
     * depth 1.0 against a buffer cleared to 1.0, and under `LESS` it would not draw at
     * all. Film, caustics and text lie flush on surfaces for the same reason.
     */
    /* A skin's diffuse and colour halves are the same surface again: each finds the depth its
       frame half wrote. */
    const again = half === 'diffuse' || half === 'albedo';
    setDepthCompare(gl, again ? gl.EQUAL : this.reversedDepth ? gl.GREATER : gl.LESS);
    if (again) gl.depthMask(false);
    /* A dithered cutout in a multisampled frame with no temporal resolve: its share becomes the
       pixel's samples. Scoped to this draw, as the depth compare above is. See `cutoutDither.ts`. */
    const coverage = !again && this.cutoutResolveNow(this.currentMaterial, false) === 'coverage';
    if (coverage) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    const ownShade = this.keepsItsShade();
    if (ownShade) blendOwnShade(gl);
    if (layer === 0) {
      if (this.materialDoubleSided) gl.disable(gl.CULL_FACE);
      mesh.drawSeen(gl, this.frustum, model);
      if (this.materialDoubleSided) gl.enable(gl.CULL_FACE);
      if (ownShade) endBlend(gl);
      if (coverage) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      if (again) gl.depthMask(true);
      setDepthCompare(gl, this.reversedDepth ? gl.GEQUAL : gl.LEQUAL);
      if (tint !== null) gl.uniform3fv(u['uTint'] ?? null, WHITE_TINT);
      if (program !== null) this.useFlatProgram();
      return;
    }
    gl.enable(gl.POLYGON_OFFSET_FILL);
    /*
     * **The sign follows the compare**, which `depthOffsetForLayer` owns: `POLYGON_OFFSET_FILL`
     * adds to depth, so under `LESS` nearer is smaller and an overlay is pulled forward with a
     * negative offset, while under `GREATER` that same nudge would push it *behind* the surface it
     * belongs to. The symptom of getting it wrong is a marking vanishing into the road, which
     * reads as a draw call that never happened.
     *
     * A context that did not grant `EXT_clip_control` runs conventional depth whatever the
     * convention asks for, so the sign is taken from what this renderer actually got.
     */
    const offset = depthOffsetForLayer(layer, this.reversedDepth);
    gl.polygonOffset(offset.slope, offset.units);
    if (this.materialDoubleSided) gl.disable(gl.CULL_FACE);
    mesh.drawSeen(gl, this.frustum, model);
    if (this.materialDoubleSided) gl.enable(gl.CULL_FACE);
    if (ownShade) endBlend(gl);
    if (coverage) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (again) gl.depthMask(true);
    gl.polygonOffset(0, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (program !== null) this.useFlatProgram();
    setDepthCompare(gl, this.reversedDepth ? gl.GEQUAL : gl.LEQUAL);
    if (tint !== null) gl.uniform3fv(u['uTint'] ?? null, WHITE_TINT);
  }

  /**
   * Draw a mesh you can see through, in the same material as everything else by default.
   *
   * For geometry that is *present* without being solid — a sign hung in the air, a
   * hologram, a marker over a course. Lit, fogged and shaded exactly as the world
   * is, because it belongs to the world; the only difference is that the world
   * carries on behind it.
   *
   * **`options` turns either of those off, and it is the same draw doing it rather than a
   * second one.** Geometry, blend state and depth behaviour are unchanged either way; only
   * whether the fragment stage runs lighting and fog differs. See `TranslucentMeshOptions`
   * for what each half means and why they are independent. A glow shell or a flat backdrop
   * plate that needs to read exactly its own colour — three.js's `meshBasicMaterial` — is
   * `{ lit: false, fog: false }`; everything that called this before keeps drawing lit and
   * fogged, since both default to `true`.
   *
   * **It writes depth**, unlike every other blended pass here, and that is not an
   * oversight. The sky is drawn last, as a full-screen triangle that fills every
   * pixel the world left untouched — so anything translucent that declined to
   * write depth is simply painted over wherever it stood against open air.
   * The first version showed it plainly: a gate came out half visible, clipped away
   * except for the part that overlapped the deck behind it. A sign hung in the
   * air is exactly the case that stands against the sky.
   *
   * The cost is the usual one: two translucent surfaces in this pass sort by depth instead of
   * blending through each other, and which of an overlapping pair survives is the order they
   * were submitted in. **`{ depthWrite: false }` is the tool for a caller with overlapping
   * glass**, and it was missing for as long as this paragraph named it without providing it —
   * a consumer importing vehicles found it on a model whose interior is 96 blended surfaces
   * inside a shell. `{ depthLayer }` is the other half, for a blended surface *coplanar* with
   * what it decorates, which no ordering can separate. What it buys is that the piece
   * exists in the depth buffer like everything else in the world.
   *
   * Back faces stay culled, so a closed shape blends once rather than twice, and
   * a marker seen from below reads the same weight as one seen from above.
   *
   * Call inside the flat pass, after the opaque draws. Everything it changes is
   * handed straight back.
   */
  drawTranslucentMesh(
    mesh: Mesh,
    model: ReadonlyMat4,
    opacity: number,
    options: TranslucentMeshOptions = {},
  ): void {
    this.releaseRun();
    this.scatterSkin();
    if (this.contextLost) return;
    /* Geometry that has not all arrived is not drawn, nor a mesh with none. See `Mesh.complete`
       and `Mesh.indexCount`. */
    if (!mesh.complete || mesh.indexCount === 0) return;
    noteMapsWithoutUvs(mesh, mesh.hasUvs, this.materialHasMaps);

    if (opacity <= 0) return;

    /*
     * **Recorded rather than drawn**, when the effect is on and this is not already the replay.
     * The two buffers are two blend states over the same geometry, so the set has to survive until
     * the end of the pass. Everything is copied — see `TranslucentQueue`.
     */
    if (this.oitActive && !this.oitReplaying && options.additive !== true) {
      const { recordedPose: pose } = this;
      pose.palette = mesh.isSkinned && this.skinPaletteSet ? this.paletteData : null;
      pose.weights = mesh.morph === null ? null : this.morphWeights;
      pose.cloth = this.cloth;
      pose.material = this.currentMaterial;
      pose.reflectivity = this.passReflectivity;
      this.translucentQueue.record(mesh, model, opacity, options, pose);
      return;
    }
    /* Counted where it is submitted, as the other backend counts it: once per replay pass under
       order-independent transparency, and not once more when it was recorded. */
    this.drawBudget.ask();

    const { gl } = this;
    this.compiled.asking = mesh;
    const drawn = this.usePosed(
      mesh,
      model,
      'whole',
      options.tint ?? null,
      this.partsOfBlended(options),
    );
    this.compiled.asking = null;
    /* Still compiling, where draws skip a compile: left out until it lands. */
    if (drawn === null) return;
    const { uniforms: u, program } = drawn;
    /* Said at every draw of a replay, since a program is told its dials as it is taken, a weight of nothing among them. */
    if (this.oitReplaying) this.writeMode(u);
    gl.uniformMatrix4fv(u['uModel'] ?? null, false, model);
    gl.uniform1i(u['uHasTangents'] ?? null, mesh.hasTangents ? 1 : 0);
    gl.uniform1f(u['uOpacity'] ?? null, Math.min(opacity, 1));
    /* A dithered cutout tests hard on a blended draw, and is put back below with the rest. */
    const ditheredHere = this.cutoutResolveNow(this.currentMaterial, false) !== 'hard';
    if (ditheredHere)
      gl.uniform4fv(u['uCutout'] ?? null, this.cutoutUniform(this.currentMaterial, true));
    /*
     * Both default to what `bindMeshPass` already put there — lit and fogged — so the
     * common call with no fourth argument writes the same two values it always implicitly
     * drew with, and only a caller that asks pays for the branch that skips them.
     */
    const lit = options.lit ?? true;
    /* Added light fades in the medium rather than receding into it. See `drawFog.ts`. */
    const fog = fogModeOf(options.fog ?? true, options.additive === true);
    const toneMapped = options.toneMapped ?? true;
    if (!lit) gl.uniform1i(u['uLightingEnabled'] ?? null, 0);
    if (fog !== this.surfaceFog) gl.uniform1i(u['uFogEnabled'] ?? null, fog);
    /* `1` is sRGB alone: the conversion without the curve, which is what dropping the tone map
       means rather than dropping the whole transform. `Math.min` rather than a literal, so a
       renderer asked for `none` stays at none and one asked for `srgb` is already there. */
    if (!toneMapped) gl.uniform1i(u['uOutputTransform'] ?? null, Math.min(this.passGrade(), 1));
    /* Scoped and handed back like every other state here, so a tinted draw cannot leak its
       colour onto the next one. See `TranslucentMeshOptions.tint`. */
    const tint = options.tint ?? null;
    if (tint !== null) gl.uniform3fv(u['uTint'] ?? null, tint);
    /*
     * **Refraction, and the snapshot it reads is latched at the first draw that asks.**
     *
     * A frame that refracts nothing takes no copy at all, which is what keeps this off the bill of
     * every consumer who never wants glass. The rest of the frame reuses that one copy, so glass
     * does not refract other glass -- correct, a pane behind a pane should show the room -- and
     * opaque geometry drawn *after* the first pane is missing from what a pane shows. Draw the
     * world, then the glass; `SceneTarget.snapshotColor` carries the same trap `snapshotDepth`
     * documents.
     *
     * **A null snapshot leaves the strength at zero**, so the draw shades as an ordinary
     * translucent one rather than sampling a black texture and painting the pane the colour of a
     * hole. That is the defined state the two-backends rule asks for instead of a silent no-op.
     */
    const refracting = this.bindSeeThrough(u, options);
    /*
     * **The blend and the depth mask belong to whoever owns the pass.** In the ordinary case that
     * is this draw; during an order-independent replay it is `OitPass`, which has set an additive
     * or a multiplicative blend for the whole set and turned depth writes off for all of it. A
     * replayed draw that reset either would break the pass around it.
     */
    /* Taken for itself when any option differs from the pass, and put back below: the rule both
       backends count material changes by. See `materialChanges.ts`. */
    const own = ownsMaterial({ opacity, lit, fog, toneMapped, refracting }, this.surfaceFog);
    if (own) this.materials.dirty();
    this.takeMaterial();
    const ownsState = !this.oitReplaying;
    if (ownsState) {
      gl.enable(gl.BLEND);
      /* Added, where asked: colour times alpha onto what is there, and the target's alpha kept. */
      if (options.additive === true) blendKeeping(gl, gl.SRC_ALPHA, gl.ONE);
      else blendCovering(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
    /*
     * The two depth options, both scoped to this draw and handed straight back — the same
     * discipline every other state here keeps, and the reason a caller may set either on one
     * draw without reasoning about the next.
     *
     * On the other backend both of these are baked into a pipeline, because WebGPU has no way to
     * toggle them around a draw. `depthOffsetForLayer` is what keeps the two answers the same.
     */
    const depthWrite = options.depthWrite ?? true;
    if (!depthWrite && ownsState) gl.depthMask(false);
    const offset = depthOffsetForLayer(options.depthLayer ?? 0, this.reversedDepth);
    if (offset.units !== 0) {
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(offset.slope, offset.units);
    }
    if (this.materialDoubleSided) gl.disable(gl.CULL_FACE);
    mesh.drawSeen(gl, this.frustum, model);
    if (this.materialDoubleSided) gl.enable(gl.CULL_FACE);
    if (offset.units !== 0) {
      gl.polygonOffset(0, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (!depthWrite && ownsState) gl.depthMask(true);
    if (ownsState) endBlend(gl);
    gl.uniform1f(u['uOpacity'] ?? null, 1);
    if (ditheredHere)
      gl.uniform4fv(u['uCutout'] ?? null, this.cutoutUniform(this.currentMaterial, false));
    if (tint !== null) gl.uniform3fv(u['uTint'] ?? null, WHITE_TINT);
    if (refracting) this.unbindSeeThrough(u);
    /* Put back for whatever is drawn next, exactly as `uOpacity` and `uTint` are — a pass
       cannot inherit a material from the draw before it. */
    if (!lit) gl.uniform1i(u['uLightingEnabled'] ?? null, 1);
    if (fog !== this.surfaceFog) gl.uniform1i(u['uFogEnabled'] ?? null, this.surfaceFog);
    if (!toneMapped) gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    if (own) this.materials.dirty();
    if (this.oitReplaying) this.writeMode(u, 0);
    if (program !== null) this.useFlatProgram();
  }

  /**
   * Capture the room into a cubemap, once, so reflective surfaces can mirror it.
   *
   * `drawFace` is handed a camera already aimed and submits the scene exactly as it would to
   * the screen: a `bindMeshPass`, the world's draws, the sky. It is called six times, and the
   * whole thing is one bake rather than anything per frame — six submissions at the moment a
   * caller says the room is finished, then a cubemap fetch per reflective pixel for ever after.
   *
   * **Called once the world exists and not before.** A probe baked in a constructor captures a
   * room that has not been built yet, which is a reflection of nothing that looks exactly like
   * a reflection of something.
   *
   * A no-op without `reflectionProbeSize`, and a no-op on a device with no spare texture unit,
   * so a caller may issue it unconditionally. Returns whether the room was captured, for a
   * caller that wants to say so.
   *
   * What it must not contain: the passes that bind framebuffers of their own. A shadow bake or
   * a planar reflection inside `drawFace` would unbind the probe's target halfway through a
   * face. Shadow maps baked *before* the probe are fine and are the normal arrangement, since
   * what the probe wants is the lit room.
   */
  /* **Re-enters the mesh pass only.** The callback runs six times and each is a chance to submit
     geometry, so whatever a consumer draws in a *later* pass is absent from the result: particles,
     light volumes and the sky are all drawn after the world and none of them appear here. That is
     right for what this is and it decides where a scene puts its geometry, which is why it is
     stated. A consumer whose sky is in a later pass gets a probe of a black hole; move it into the
     mesh pass. Reported from outside, where "submits the scene exactly as it would to the screen"
     was read as the whole frame. */
  bakeReflectionProbe(
    origin: Vec3,
    clearColor: Vec3,
    drawFace: (camera: Camera) => void,
    options?: ProbeBakeOptions,
  ): boolean {
    this.releaseRun();
    if (!this.setProbeGrid({ origin, spacing: UNIT_STEP, counts: SINGLE_PROBE })) return false;
    return this.bakeProbe(0, clearColor, drawFace, options);
  }

  /**
   * Declare where a grid's probes stand, and allocate the layers for them.
   *
   * **`texStorage3D` is immutable, so the layer count is fixed here and not grown later.** A grid
   * that already matches is left alone, which is what makes `bakeReflectionProbe` cheap to call
   * every time a scene rebakes its one probe.
   *
   * Answers false when no probe was allowed at all — no `reflectionProbeSize`, or a device with no
   * spare texture unit — so a caller may issue it unconditionally.
   */
  setProbeGrid(options: ProbeGridOptions): boolean {
    this.releaseRun();
    if (this.contextLost || this.probeCapture === null) return false;
    const grid = new ProbeGrid(options);
    const current = this.probes;
    if (current !== null && this.probeArray !== null && sameGrid(current, grid)) return true;

    this.probeArray?.dispose(this.gl);
    this.probes = grid;
    this.probeSweeps = new ProbeSweeps(grid.layers, grid.crossfade);
    this.probeArray = new EnvProbeArray(
      this.gl,
      octahedralEdgeFor(this.quality.reflectionProbeSize),
      grid.layers * this.probeSweeps.sets,
      this.quality.hdrScene,
    );
    return this.probeArray.usable;
  }

  /**
   * Bake one probe of the declared grid: six faces into the scratch cube, then one convolution.
   *
   * **One probe per call, and that is the budget question a grid actually raises.** A bake is six
   * passes plus a convolution per level, which `prefilterEnvMap.ts` says is affordable only because
   * it happens once per scene; a grid multiplies it by the probe count. A consumer spreading
   * thirty-two probes over thirty-two frames is doing what the point-shadow pool already does.
   *
   * The grid is not sampled until every layer has been filled, so a scene paced this way keeps the
   * gradient it had until the last probe lands rather than showing half a grid.
   */
  bakeProbe(
    layer: number,
    clearColor: Vec3,
    drawFace: (camera: Camera) => void,
    options?: ProbeBakeOptions,
  ): boolean {
    this.releaseRun();
    if (this.contextLost) return false;
    const probe = this.probeCapture;
    const array = this.probeArray;
    const grid = this.probes;
    const sweeps = this.probeSweeps;
    if (probe === null || array === null || grid === null || sweeps === null) return false;
    if (layer < 0 || layer >= grid.layers) return false;

    this.probeAmbient = options?.irradiance ?? true;
    grid.positionOf(layer, this.probeOrigin);

    this.probeBounce = options?.bounce ?? false;
    this.probePassActive = true;
    /*
     * **A probe stores radiance, not display pixels.**
     *
     * `passGrade()` is the ACES curve and the sRGB encode whenever the frame has no HDR target,
     * so every face was baked through the whole output transform and the shader then sampled the
     * result as though it were light. Two things came of that and both read as "the reflection is
     * dull": the curve pulls everything bright toward 1 *before* it reaches the cube, so no
     * highlight survives to be reflected at all, and the sRGB encode lifts the mid-tones, so what
     * does survive is washed out. The frame then applies the same transform a second time to a
     * value that already carries it.
     *
     * Held at 0 for the bake and put back after. `uOutputExposure` goes with it: an exposure is
     * part of the same viewing transform and has no business inside a stored radiance either.
     */
    this.useFlatProgram();
    this.gl.uniform1i(this.flatUniforms['uOutputTransform'] ?? null, 0);
    this.gl.uniform1f(this.flatUniforms['uOutputExposure'] ?? null, 1);
    this.materials.dirty();
    /*
     * **Clockwise for the duration, because a face is rendered mirrored.** `cubeFaceProjection`
     * negates clip y so the face is stored the way a cubemap reads it, and negating one axis
     * reverses every triangle's winding: without this the room is culled inside out and the cube
     * holds its own back faces.
     *
     * **A perturbation survives this line and it is kept anyway**, which is worth the sentence.
     * Deleting it moves `ibl-check.mjs`'s figures — 12.5 to 13.1 of 255 on the movement check and
     * 182.0 to 184.9 on the mirror rung — so it is not dead; but no check *fails*, because every
     * room this repository bakes into a probe is made of closed boxes whose two sides carry the
     * same colour, and looking at the far one's outside instead of the near one's inside draws
     * almost the same picture. What it actually decides is a scene with **one-sided** geometry: a
     * room built from single quads facing inward disappears from its own probe without it, and
     * there is no such scene here to fail on.
     */
    this.gl.frontFace(this.gl.CW);
    let baked = false;
    try {
      const [first, end] = probeFaceRange(options);
      /* Each face's draws made into that face, before the next one is bound. */
      const drawn = (camera: Camera): void => {
        drawFace(camera);
        this.releaseRun();
      };
      baked = probe.bake(this.gl, this.probeOrigin, clearColor, drawn, first, end);
      /* A bake that has not reached its sixth face has nothing whole to convolve yet. */
      if (end < 6) return baked;
      /*
       * The convolution, immediately after the faces and inside the same guard, because it reads
       * the chain `bake` has just generated. A bake that failed leaves the layer untouched rather
       * than convolving whatever the driver left in the capture.
       */
      if (baked && this.environmentPrefilter !== null) {
        this.probeSourceLayer = sweeps.writeLayer(layer);
        this.environmentPrefilter.run(
          this.gl,
          probe,
          array,
          this.probeSourceLayer,
          ENVIRONMENT_TEXTURE_UNIT,
          this.quality.environmentPrefilterSamples,
          this.quality.environmentPrefilter,
        );
        sweeps.baked(layer);
      }
    } finally {
      this.gl.frontFace(this.gl.CCW);
      /*
       * Cleared even if a caller's own draw threw, because leaving this set would keep every
       * later frame reading the placeholder and quietly reflecting nothing. Before the grade is
       * put back, which asks it.
       */
      this.probePassActive = false;
      this.probeBounce = false;
      this.useFlatProgram();
      this.gl.uniform1i(this.flatUniforms['uOutputTransform'] ?? null, this.passGrade());
      this.gl.uniform1f(this.flatUniforms['uOutputExposure'] ?? null, this.passGradeExposure());
      this.materials.dirty();
      /* Back to the canvas, or to the frame's own target if one is bound. See `SceneTarget`. */
      if (this.sceneTarget !== null && !this.framePresented) this.sceneTarget.bind();
      else {
        this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
        setViewport(this.gl, 0, 0, this.canvas.width, this.canvas.height);
      }
    }
    return baked;
  }

  /**
   * Bake every probe of the declared grid, in one call.
   *
   * The whole grid at once, for a scene that can afford a stall at load. `bakeProbe` is the same
   * work paced by the caller, and a grid of any size is worth pacing.
   */
  bakeProbeGrid(
    clearColor: Vec3,
    drawFace: (camera: Camera) => void,
    options?: ProbeBakeOptions,
  ): boolean {
    this.releaseRun();
    const grid = this.probes;
    if (grid === null) return false;
    let all = true;
    for (let layer = 0; layer < grid.layers; layer++) {
      if (!this.bakeProbe(layer, clearColor, drawFace, options)) all = false;
    }
    return all;
  }

  /**
   * Light the scene from an environment it did not photograph.
   *
   * **Downstream of the capture this is exactly a bake**, which is the whole design: the faces are
   * uploaded into the same cube a bake fills and the same convolution runs over them. A loaded sky
   * is therefore not a second lighting path that can be wrong on its own.
   *
   * A loaded environment is a grid of one, at the origin, because it is the same everywhere.
   */
  setEnvironmentImage(
    image: {
      readonly width: number;
      readonly height: number;
      readonly data: Float32Array;
    },
    options?: ProbeBakeOptions,
  ): boolean {
    this.releaseRun();
    const probe = this.probeCapture;
    if (probe === null) {
      /* In words rather than quietly, because the difference between "no probe was allowed" and
         "the environment did nothing" is invisible in the picture and both look like a bug here. */
      console.warn(
        'Renderer: setEnvironmentImage was called on a profile with no reflection probe, so the ' +
          'environment was ignored. Set `reflectionProbeSize` to allocate one.',
      );
      return false;
    }
    if (!this.setProbeGrid({ origin: WORLD_ORIGIN, spacing: UNIT_STEP, counts: SINGLE_PROBE })) {
      return false;
    }
    const array = this.probeArray;
    if (array === null) return false;
    if (!probe.upload(this.gl, equirectToCubeFaces(image, probe.size, true))) return false;
    this.probeAmbient = options?.irradiance ?? true;
    this.probeSourceLayer = 0;
    this.environmentPrefilter?.run(
      this.gl,
      probe,
      array,
      0,
      ENVIRONMENT_TEXTURE_UNIT,
      this.quality.environmentPrefilterSamples,
      this.quality.environmentPrefilter,
    );
    this.probeSweeps?.baked(0);
    return true;
  }

  /**
   * One layer of the declared probe grid from an image, the way `setEnvironmentImage` fills a
   * single probe: the same equirectangular image of linear RGB floats, projected onto the capture
   * cube and prefiltered into that layer, the others left as they are. Returns false — and says
   * why — where there is no probe, no grid, or no such layer.
   *
   * **What it is for**: a scene baked somewhere else. Another engine's reflection captures are
   * images taken where each one stands; a consumer fits them to a lattice — for each point, the
   * capture whose reach holds it — and hands each point its image here, where `bakeProbe` would
   * have drawn this engine's own world into it.
   *
   * `options.irradiance` decides, at grid scope as a bake's does, whether the grid also lights the
   * scene's diffuse ambient. A grid that crossfades writes the set being swept, as a bake does.
   */
  setProbeLayerImage(
    layer: number,
    image: {
      readonly width: number;
      readonly height: number;
      readonly data: Float32Array;
    },
    options?: ProbeBakeOptions,
  ): boolean {
    this.releaseRun();
    if (this.contextLost) return false;
    const probe = this.probeCapture;
    const array = this.probeArray;
    const grid = this.probes;
    const sweeps = this.probeSweeps;
    if (probe === null || array === null || grid === null || sweeps === null) {
      console.warn(
        'Renderer: setProbeLayerImage needs a reflection probe (`reflectionProbeSize`) and a grid ' +
          'declared with setProbeGrid; the image was ignored.',
      );
      return false;
    }
    if (!Number.isInteger(layer) || layer < 0 || layer >= grid.layers) {
      console.warn(
        `Renderer: setProbeLayerImage was given layer ${layer}, and the grid has ${grid.layers}.`,
      );
      return false;
    }
    if (!probe.upload(this.gl, equirectToCubeFaces(image, probe.size, true))) return false;
    this.probeAmbient = options?.irradiance ?? true;
    this.probeSourceLayer = sweeps.writeLayer(layer);
    this.environmentPrefilter?.run(
      this.gl,
      probe,
      array,
      this.probeSourceLayer,
      ENVIRONMENT_TEXTURE_UNIT,
      this.quality.environmentPrefilterSamples,
      this.quality.environmentPrefilter,
    );
    sweeps.baked(layer);
    return true;
  }

  /**
   * Draw a volume of light: a beam from a lamp, a shaft through a window, the cone under a
   * street light.
   *
   * **Not a material, and that is the whole point of it being a separate call.** Everything
   * `drawMesh` does to a surface is wrong for light: it lights it, fogs it toward the medium's
   * colour, and scales its emissive by how dark the world is. Light is what the fog is *made
   * of*; a beam is more visible in mist, not less. This pass adds, and does nothing else.
   *
   * Two attempts to express a beam as geometry in the flat pass failed, in opposite
   * directions, and both are worth knowing before reaching for a material again. Alpha blended
   * it *subtracted*: blending moves the background toward the surface's own colour, so an unlit
   * wedge darker than the dusk behind it swept a solid dark shape across the frame, which was
   * reported five times as a bird. Made additive but still fogged, ninety metres of it
   * multiplied down to nothing at twenty times the emissive.
   *
   * **What the caller supplies is a closed hull, and the pass walks the view ray inside it.**
   * The geometry decides which pixels run and nothing else: every one of them integrates the
   * air along its own line of sight, so the path length that makes a volume read as a volume
   * comes out of the walk rather than being modelled.
   *
   * It used to rasterise a few flat panes through the axis and weight each fragment by how far
   * from face-on its pane was turned, which stands in for that path length and works from the
   * side. It cannot work down the barrel: every pane contains the axis, so a view lying near
   * that axis lies nearly within all of them at once, each collapses to a narrow bright wedge,
   * and their union reads as a six-armed asterisk instead of a disc. Reported twice from
   * outside — as a beam whose shape never changed however it was tuned, and as raw lines in the
   * opening of a room — and no correction to the weight could have fixed either, because the
   * fault was that a handful of flat sheets is not a volume.
   *
   * Culling is off, because a volume seen from inside is still lit. Depth *testing* stays on,
   * so a beam passes behind whatever stands in front of it; depth *writing* is off, because a
   * volume of light occludes nothing.
   *
   * **The volume opens from its own origin along its local +Z**, and `length` and `spread` say
   * how far and how wide: `spread` is half-width over distance, so the tangent of the
   * half-angle. The shader fades the light to nothing at that length and at that aperture,
   * which is what lets a beam dissolve into the air rather than stop at a bright square, and
   * it is why the hull can be a coarse frustum rather than anything shaped like light.
   * Building the gradient into the geometry instead is a staircase, because `MeshBuilder`
   * states one emissive per quad.
   *
   * **All three numbers describe geometry this call cannot see, and each one fails silently
   * when it disagrees with the mesh.** `buildLightVolume` in `src/geometry/` builds the hull
   * from the same `length` and `spread` passed here, which is the way to have none of this
   * apply; the following is what a caller building its own has to get right, and every one of
   * them has been paid for from outside this repository.
   *
   * - **`length` is measured in the geometry's own units, not in world metres**, because the
   *   shader compares it against the untransformed vertex position. A beam authored as a unit
   *   wedge and placed with an orthonormal basis is *one unit long* whatever `length` says, so
   *   a length of 7.4 puts the whole mesh inside the first 13% of its own falloff and the beam
   *   is invisible. Either the model matrix carries the scale, or the hull is built at world
   *   size. There is no error and no warning: the draw succeeds and nothing appears.
   * - **`spread` has to be at or under the geometry's own flare**, since the across-axis fade
   *   reaches zero at this aperture and clamps there. Wider than the hull and the fade is still
   *   climbing where the hull ends, which cuts the volume instead of dissolving it. Narrower is
   *   safe and merely reads as a beam thinner than its own silhouette.
   * - **`strength` is clamped to 1.** Raising it is the natural response to a beam that looks
   *   faint, and above 1 it does nothing at all — so a faint beam is one of the two faults
   *   above, or a colour and emissive that are too low in the mesh itself.
   *
   * `strength` fades the whole thing, for a lamp coming up at dusk or dimming at dawn. At 0 it
   * draws nothing at all rather than adding black, so a caller may keep the call in the frame.
   */
  drawLightVolume(
    mesh: Mesh,
    model: ReadonlyMat4,
    camera: Camera,
    strength: number,
    length: number,
    spread: number,
    options: LightVolumeDrawOptions = {},
  ): void {
    this.releaseRun(true);
    if (this.contextLost) return;
    /* Geometry that has not all arrived is not drawn, nor a mesh with none. See `Mesh.complete`
       and `Mesh.indexCount`. */
    if (!mesh.complete || mesh.indexCount === 0) return;
    const shown =
      options.medium === undefined
        ? strength
        : strength *
          volumeMediumGain(options.medium.atmosphere, model, options.medium.fullAtDensity);
    /* At zero it draws nothing rather than adding black — which now also covers a clear night,
       where the beam has no medium to be seen in and skipping it is the whole saving. */
    if (shown <= 0) return;
    this.lightVolumeBudget.ask();
    const { gl } = this;
    const u = this.lightVolumeUniforms;
    /* The frame's depth as drawn so far, taken before anything else is bound. */
    const snapshot = this.sceneTarget?.snapshotDepth() ?? null;
    /* Marched at half size where asked, into a run the next other draw adds to the frame. See `lightVolumeHalf.ts`. */
    const half =
      this.quality.lightVolumeHalfResolution && this.sceneTarget !== null && this.inFrameItself()
        ? (this.halfVolumes ??= new HalfVolumes(gl, this.keepsLight()))
        : null;
    const size =
      half?.begin(
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
        camera.projection,
        mesh.bounds,
        model,
        camera.viewProjection,
      ) ?? null;
    gl.useProgram(this.lightVolumeProgram);
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, this.viewProjFor(camera));
    gl.uniformMatrix4fv(u['uModel'] ?? null, false, model);
    gl.uniform1f(u['uStrength'] ?? null, Math.min(shown, 1));
    /* Graded once by the composite where marched at half size, as the global medium is. */
    gl.uniform1i(u['uOutputTransform'] ?? null, size === null ? this.passGrade() : 0);
    gl.uniform1f(u['uOutputExposure'] ?? null, size === null ? this.passGradeExposure() : 1);
    gl.uniform1f(u['uLength'] ?? null, length);
    gl.uniform1f(u['uSpread'] ?? null, spread);
    gl.uniform1f(u['uDust'] ?? null, clamp(options.dust ?? 0, 0, 1));
    gl.uniform1f(u['uDustScale'] ?? null, options.dustScaleM ?? 1);
    gl.uniform3fv(u['uDustOffset'] ?? null, options.driftM ?? NO_DRIFT);
    gl.uniformMatrix4fv(u['uModelWorld'] ?? null, false, model);
    gl.uniform1f(u['uNear'] ?? null, options.nearM ?? 0);
    gl.uniform1i(u['uSamples'] ?? null, this.quality.lightVolumeSamples);
    bindAtmosphere(
      gl,
      u,
      options.env ?? options.medium?.atmosphere ?? CLEAR_AIR,
      this.mediumHeight(camera),
      this.waterHere,
    );

    /*
     * The camera in the volume's own space, and which half of the hull to keep.
     *
     * Both are chosen by `resolveLightVolume` rather than here, because both are rules rather
     * than bindings and a second copy of either is a beam that behaves differently depending
     * on which backend drew it. See that module, and `AGENTS.md` 2026-08-13.
     */
    const { cameraLocal, inside } = resolveLightVolume(
      model,
      camera.position,
      length,
      spread,
      this.volume,
      camera.near,
    );

    /*
     * The sun's map, bound only where the program has somewhere to put it.
     *
     * Two conditions rather than one: the permutation decides whether the samplers exist at
     * all, and a caller that did not ask for the term still has to zero it, or a beam drawn
     * after a shaft would inherit the shaft's uniform. The placeholder rather than `null`
     * where a map is merely absent, for the reason `emptyTexture.ts` gives.
     */
    if (this.quality.directionalShadows) {
      const env = options.env;
      const sunShadow = env === undefined ? 0 : clamp(options.sunShadow ?? 0, 0, 1);
      gl.uniform1f(u['uSunShadow'] ?? null, sunShadow);
      if (sunShadow > 0 && env !== undefined) {
        /* Uncorrected, for the reason the lit program's copy of this line carries: the shaft's
           lookup does its own `* 0.5 + 0.5` and correcting the matrix as well doubles it. */
        gl.uniformMatrix4fv(u['uLightViewProj'] ?? null, false, env.lightViewProj);
        gl.uniformMatrix4fv(u['uMovingLightViewProj'] ?? null, false, this.movingLightFor(env));
        gl.uniform1i(u['uSunLayers'] ?? null, this.sunFilled.read());

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.sunShadows?.texture ?? this.emptyTexture2DArray);
        gl.uniform1i(u['uSunShadows'] ?? null, 0);
      }
    }

    gl.uniform3fv(u['uCameraLocal'] ?? null, cameraLocal);

    /*
     * The clamp that makes a beam end where the light lands, and the snapshot it reads.
     *
     * **A copy of the depth and never the attachment**, which is `SceneTarget.snapshotDepth`'s
     * whole reason for existing: sampling a texture that is attached to the bound framebuffer is
     * undefined in WebGL2, and undefined here means a plausible picture on this driver and a
     * different one on the next.
     *
     * Off where there is no scene target to copy from — a profile with no screen effects draws
     * straight to the canvas, whose depth is a renderbuffer that cannot be sampled at all. The
     * WebGPU path reaches the same answer for the same profile, which is the parity that matters:
     * the two agree about *when* a beam is clamped, not merely about how.
     *
     * `uDepthToLocal` is built from the **raw** view-projection on both backends, and that is not
     * an oversight on the other one. What differs there is the framebuffer's direction, and it
     * is carried by a matrix of its own: see `DEPTH_01_TO_CLIP_Y_DOWN` beside the one used here.
     */
    gl.uniform1i(u['uSceneDepthEnabled'] ?? null, snapshot === null ? 0 : 1);
    if (snapshot !== null) {
      gl.uniform2f(
        u['uInvViewport'] ?? null,
        1 / Math.max(1, size?.width ?? gl.drawingBufferWidth),
        1 / Math.max(1, size?.height ?? gl.drawingBufferHeight),
      );
      mat4.multiply(this.volumeDepthScratch, camera.viewProjection, model);
      mat4.invert(this.volumeDepthToLocal, this.volumeDepthScratch);
      mat4.multiply(this.volumeDepthToLocal, this.volumeDepthToLocal, depthToClipFor(gl));
      gl.uniformMatrix4fv(u['uDepthToLocal'] ?? null, false, this.volumeDepthToLocal);
      /* Unit 3: the three shadow layers above hold 0, 1 and 2 whenever they are bound. */
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, snapshot);
      gl.uniform1i(u['uSceneDepth'] ?? null, 3);
    }

    gl.enable(gl.BLEND);
    blendKeeping(gl, gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    gl.cullFace(inside ? gl.FRONT : gl.BACK);
    /* From inside, what is drawn of it is its far side, and that is behind whoever stands in the light: the march ends at them
       by the copy of the depth, so held to the depth itself as well there would be no light before them at all. */
    const clampOnly = inside && snapshot !== null;
    if (clampOnly) gl.disable(gl.DEPTH_TEST);
    mesh.draw(gl);
    if (clampOnly) gl.enable(gl.DEPTH_TEST);
    gl.cullFace(gl.BACK);
    gl.depthMask(true);
    endBlend(gl);
    if (size !== null) half?.end();
  }

  /**
   * Whether what is drawn now lands in the frame itself: not a mirror, a probe's face, a shadow map, an inset or past
   * the present. A half-size volume is marched only there, because its run is added to whatever is bound next.
   */
  private inFrameItself(): boolean {
    return (
      !this.reflectionPassActive &&
      !this.probePassActive &&
      !this.capturePassActive &&
      !this.shadowPassActive &&
      !this.framePresented &&
      /* An inset scissors the frame and keeps no flag. */
      !this.gl.isEnabled(this.gl.SCISSOR_TEST)
    );
  }

  /**
   * Whether light that is graded later can be kept as light: what a beam or the air adds is dim at its edges, and in the 255
   * steps of a target that keeps no range the grade makes bands of it. The card's to say, and not the frame's own target.
   */
  private keepsLight(): boolean {
    return this.gl.getExtension('EXT_color_buffer_float') !== null;
  }

  /** The held run of half-size volumes, added to the frame by the frame's depth. See `lightVolumeHalf.ts`. */
  private compositeVolumes(): void {
    const half = this.halfVolumes;
    if (half === null) return;
    const depth = this.sceneTarget?.snapshotDepth() ?? null;
    if (depth === null) {
      half.held = false;
      return;
    }
    const { gl } = this;
    half.composite(
      depth,
      gl.drawingBufferWidth,
      gl.drawingBufferHeight,
      this.passGrade(),
      this.passGradeExposure(),
    );
  }

  /**
   * Draw a thin wet film — an oil slick, a puddle, a wet patch — over the world.
   *
   * Its own pass because it is its own material: view-dependent iridescence and a
   * dissolving edge, neither of which the flat shader can express. It runs *after*
   * the world with depth writes off and blending on, so a slick lies on the
   * surface it was built against instead of fighting it for the depth buffer.
   *
   * The caller never sees a GL call: it hands over a mesh, the camera, the clock
   * and how strong the sheen should be.
   *
   * **`sheen` is iridescence, not wetness, and the two are not the same dial.** Raising it to
   * make a road look wetter makes it look oilier: the surface bands green to magenta like fuel
   * on water, because that is what the term models. A consumer found the usable range for wet
   * tarmac at night by bisection twice, at 0.7 and again at 0.24, and landed on **0.15 to
   * 0.18**. Start there rather than repeating the search.
   *
   * The mirror is a separate dial: `FilmOptions.reflectionStrength` shows the planar reflection
   * a frame rendered for the film's plane, weighted by the viewing angle. See
   * `beginPlanarReflection` for when that target exists.
   */
  drawFilm(
    mesh: Mesh,
    camera: Camera,
    timeSeconds: number,
    env: Environment,
    sheen: number,
    options: FilmOptions = {},
  ): void {
    this.releaseRun();
    this.scatterSkin();
    const { gl } = this;
    const u = this.filmUniforms;
    gl.useProgram(this.filmProgram);
    gl.uniformMatrix4fv(u['uViewProj'] ?? null, false, this.viewProjFor(camera));

    /*
     * The mirrored scene, where this film lies on the plane one was rendered for.
     *
     * `isReadyFor` is what ties the two together, so a film on a plane the reflection was not
     * rendered for simply gets none rather than a mirror of somewhere else. The caller therefore
     * does not restate the plane here: `beginPlanarReflection` already established it, and a
     * second statement of the same number is a second thing to keep in step.
     */
    const filmReflection = this.planarReflection;
    const mirrorStrength = options.reflectionStrength ?? 0;
    const mirrorReady =
      mirrorStrength > 0 &&
      filmReflection !== null &&
      !this.reflectionPassActive &&
      filmReflection.isReadyFor(options.reflectionPlaneY ?? 0);
    gl.uniformMatrix4fv(
      u['uReflectionViewProj'] ?? null,
      false,
      mirrorReady && filmReflection !== null
        ? filmReflection.viewProjection
        : camera.viewProjection,
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(
      gl.TEXTURE_2D,
      mirrorReady && filmReflection !== null ? filmReflection.texture : null,
    );
    gl.uniform1i(u['uReflectionMap'] ?? null, 0);
    gl.uniform1i(u['uReflectionEnabled'] ?? null, mirrorReady ? 1 : 0);
    gl.uniform1f(u['uReflectionStrength'] ?? null, mirrorReady ? mirrorStrength : 0);
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    gl.uniform1f(u['uTime'] ?? null, timeSeconds);
    gl.uniform1f(u['uSheen'] ?? null, sheen);
    gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    gl.uniform1f(u['uOutputExposure'] ?? null, this.passGradeExposure());
    gl.uniform1f(u['uFilmRoughness'] ?? null, Math.min(1, Math.max(0, options.roughness ?? 0)));
    gl.uniform1f(
      u['uFilmRoughnessCycles'] ?? null,
      Math.max(0.01, options.roughnessCyclesPerMetre ?? 60),
    );
    const clip = this.passClip();
    gl.uniform1i(u['uClipEnabled'] ?? null, clip === null ? 0 : 1);
    if (clip !== null) gl.uniform4fv(u['uClipPlane'] ?? null, clip);
    bindAtmosphere(gl, u, env, this.mediumHeight(camera), this.waterHere);

    gl.enable(gl.BLEND);
    blendKeeping(gl, gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    mesh.draw(gl);
    gl.depthMask(true);
    endBlend(gl);
  }

  /**
   * Scale one plume in a batch, 0 to hide it.
   *
   * For a fire that is not always burning — an oil slick on its ignition cycle. The caller owns
   * *when*; nothing here knows what a slick is.
   */
  setPlumeScale(plumes: PlumeRenderer, index: number, scale: number): void {
    this.releaseRun();
    plumes.setScale(this.gl, index, scale);
  }

  /** Lean one plume in a batch on a wind of its own. See `RendererApi.setPlumeWind`. */
  setPlumeWind(plumes: PlumeRenderer, index: number, x: number, z: number): void {
    this.releaseRun();
    plumes.setWind(this.gl, index, x, z);
  }

  private readonly skyInverse = new Float32Array(16);

  /**
   * The way from a pixel back into the world, for the target being drawn into.
   *
   * A probe's face and a capture are stored upside down (`cubeFaceProjection`), which turns the second row of the way
   * there, and so the second column of the way back. Every mesh takes the way there and had it; the sky alone works
   * backwards from the pixel, and drew its ground where its zenith belonged in the sides of every probe.
   */
  private skyView(camera: Camera): Float32Array {
    const from = camera.invViewProjection as Float32Array;
    if (!this.probePassActive && !this.capturePassActive) return from;
    this.skyInverse.set(from);
    for (let i = 4; i < 8; i++) this.skyInverse[i] = -(from[i] as number);
    return this.skyInverse;
  }

  /** Draw last: the sky only fills pixels the world left untouched. */
  drawSky(camera: Camera, sky: SkyColors, env: Environment): void {
    this.releaseRun();
    const { gl } = this;
    const air = sky.air ?? null;
    let u = this.skyUniforms;
    if (air !== null) {
      this.airSky ??= new AirSkyDraw(gl, this.reversedDepth);
      this.airSky.use(air, sky);
      u = this.airSky.uniforms;
    } else {
      gl.useProgram(this.skyProgram);
      gl.uniform3fv(u['uTopColor'] ?? null, sky.top);
      gl.uniform3fv(u['uHorizonColor'] ?? null, sky.horizon);
      gl.uniform3fv(u['uDeepColor'] ?? null, sky.deep);
      gl.uniform3fv(u['uSunColor'] ?? null, sky.sunColor);
      gl.uniform1f(u['uSunDiscExponent'] ?? null, angularDiscExponent(sky.sunAngularRadius));
    }
    gl.uniformMatrix4fv(u['uInvViewProj'] ?? null, false, this.skyView(camera));
    gl.uniform3fv(u['uCameraPos'] ?? null, camera.position);
    gl.uniform3fv(u['uSunDir'] ?? null, sky.sunDir);
    gl.uniform3fv(u['uMoonDir'] ?? null, sky.moonDir);
    gl.uniform3fv(u['uMoonColor'] ?? null, sky.moonColor);
    gl.uniform1f(u['uMoonAngularRadius'] ?? null, sky.moonAngularRadius);
    gl.uniform1f(u['uMoonPhase'] ?? null, sky.moonPhase);
    gl.uniform1f(u['uNightFactor'] ?? null, sky.nightFactor);
    resolveStars(sky.stars, this.starFloats);
    gl.uniform4fv(u['uStars'] ?? null, this.starFloats, 0, 4);
    gl.uniform4fv(u['uStarSky'] ?? null, this.starFloats, 4, 4);
    gl.uniform4fv(u['uStarTurn'] ?? null, this.starFloats, 8, 4);
    gl.uniform2f(u['uCloudOffset'] ?? null, sky.cloudOffsetX, sky.cloudOffsetZ);
    gl.uniform1f(u['uCloudAmount'] ?? null, sky.clouds ?? 1);
    gl.uniform1i(u['uOutputTransform'] ?? null, this.passGrade());
    gl.uniform1f(u['uOutputExposure'] ?? null, this.passGradeExposure());
    bindAtmosphere(gl, u, env, this.mediumHeight(camera), this.waterHere);

    /*
     * One triangle over the whole picture has no back, and in a mirror or a probe's face, whose triangles are told to be
     * wound the other way, it was taken for one: the sky was missing from every reflection, and the clear colour stood in.
     */
    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(this.skyVao);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    gl.bindVertexArray(null);
    gl.enable(gl.CULL_FACE);
  }

  /**
   * What is under a pixel, for a consumer that has to answer a click.
   *
   * The engine says *what*, and nothing else: enter, leave, capture, bubbling and the
   * difference between a click and a drag are the consumer's, which already has that
   * logic for anything with a drag in it. An event system here would be a second one,
   * disagreeing with the first.
   */
  registerPickable(source: PickableSource, model: Float32Array): number {
    return this.pickables.add(source, model);
  }

  updatePickable(handle: number, model: Float32Array): void {
    this.pickables.update(handle, model);
  }

  unregisterPickable(handle: number): void {
    this.pickables.remove(handle);
  }

  pickAt(camera: Camera, cssX: number, cssY: number): PickHit | null {
    camera.rayThrough(
      this.pickOrigin,
      this.pickDirection,
      cssX,
      cssY,
      this.cssWidth,
      this.cssHeight,
    );
    return this.pickables.pick(this.pickOrigin, this.pickDirection);
  }
}

/** Gaussian-disc exponent whose half-intensity point is `angularRadius`. */
function angularDiscExponent(angularRadius: number): number {
  const finiteRadius = Number.isFinite(angularRadius) ? angularRadius : 0.001;
  const radius = Math.min(Math.max(finiteRadius, 0.001), 0.5);
  return Math.LN2 / -Math.log(Math.cos(radius));
}

/**
 * The name this class had until 2026-08-24, kept because it is on the public barrel.
 *
 * **An alias rather than a rename with a migration**, because nothing measured needs one: no
 * consumer in this repository binds either renderer class. Every one of them reaches the engine
 * through `createRenderer` and holds the result as `RendererApi`, which is the surface both
 * backends implement — so the concrete class is an implementation detail everywhere but here.
 *
 * **What it costs**: two names for one class, and a reader who meets `Renderer` has to learn it
 * means the WebGL2 one. **What would make it wrong**: a consumer starting to bind it, which would
 * turn a free alias into a migration owed. Nothing does today, and `docs/PORTING.md` says which
 * name to prefer. It goes when something else forces a major, and not before.
 */
export { WebGL2Renderer as Renderer };

/** The standard model's numbers: no model, no map. */
const NO_MODEL_PARAMS = new Float32Array(MODEL_PARAM_FLOATS);

/**
 * The lit vertex stage a program of this variant compiles: the standard programs' and the cloth's,
 * which `modelProgram` pairs a model's fragment stage with.
 */
/**
 * The vertex stage a program draws with under a shading model, null for none: the variant's own, but for a lightmapped instanced
 * batch, whose tint lane is each instance's region of the page. See `lightmap.ts`.
 */
function modelVertexOf(variant: string, kind: ModelKey | null): string {
  const vertex = litVertexOf(variant);
  return kind === 'lightmap' && variant === 'instanced' ? lightmapRegionsBound(vertex) : vertex;
}

function litVertexOf(variant: string): string {
  if (variant.startsWith('cloth')) {
    const eight = variant[5] === '8';
    const vertex = flatVert({ skinned: true, morphed: variant.endsWith('m'), instanced: false });
    return clothBound(eight ? skinEight(vertex) : vertex);
  }
  const skinned = variant.startsWith('skinned') || variant.startsWith('both');
  const morphed = variant === 'morphed' || variant.startsWith('both');
  const animated = variant === 'animated';
  const vertex = flatVert({
    skinned,
    morphed,
    instanced: variant === 'instanced' || animated,
    animated,
  });
  return variant.endsWith('8') ? skinEight(vertex) : vertex;
}

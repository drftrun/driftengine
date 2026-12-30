/**
 * A renderer's quality changed while it draws: which fields moved, and which of them a backend takes live.
 *
 * **Every field a backend can change while it runs, it changes live**: `setQuality` records what was asked, and the next frame
 * boundary rebuilds what the change touches and nothing else. A field a backend cannot change while it runs, such as a canvas
 * context's alpha on WebGL2, keeps its value and is said once in the console, with why; the rest of the change still lands.
 * Deciding which moved is here, once, so the two backends cannot disagree about it.
 *
 * **What it gives up** is a change that half lands where a backend refuses one field of a pair that only means something
 * together. **What would make it wrong** is such a pair, and the backend says so in the refusal's own words.
 */
import { DEFAULT_RENDER_QUALITY } from './renderQuality.ts';
import type { RenderQuality } from './renderQuality.ts';

export type QualityField = keyof RenderQuality;

/** Why a backend keeps a field as it is, in a sentence for the console. */
export type QualityRefusals = Readonly<Partial<Record<QualityField, string>>>;

/** Two values of one field, the same where they hold the same: an object (`screenSpaceReflections`) by what it holds. */
function same(one: unknown, two: unknown): boolean {
  if (one === two) return true;
  if (typeof one !== 'object' || typeof two !== 'object' || one === null || two === null)
    return false;
  return JSON.stringify(one) === JSON.stringify(two);
}

/** The fields whose value differs between two profiles. */
export function qualityChanges(
  before: Readonly<RenderQuality>,
  after: Readonly<RenderQuality>,
): QualityField[] {
  const changed: QualityField[] = [];
  for (const field of Object.keys(after) as QualityField[]) {
    if (!same(before[field], after[field])) changed.push(field);
  }
  return changed;
}

/** One change of quality, as a backend applies it. */
export interface QualityStep {
  /** What the renderer draws with from the frame the step is applied. */
  readonly profile: Readonly<RenderQuality>;
  /** The fields that move, which the backend has to apply. */
  readonly changed: readonly QualityField[];
  /** The fields asked for that stay as they were, and why. */
  readonly kept: readonly { readonly field: QualityField; readonly reason: string }[];
}

/** From the profile drawing now to what was asked, through what the backend refuses. */
export function qualityStep(
  current: Readonly<RenderQuality>,
  asked: Readonly<RenderQuality>,
  refusals: QualityRefusals,
): QualityStep {
  const profile: Record<string, unknown> = { ...current };
  const changed: QualityField[] = [];
  const kept: { field: QualityField; reason: string }[] = [];
  for (const field of qualityChanges(current, asked)) {
    const reason = refusals[field];
    if (reason !== undefined) {
      kept.push({ field, reason });
      continue;
    }
    profile[field] = asked[field];
    changed.push(field);
  }
  return { profile: profile as unknown as Readonly<RenderQuality>, changed, kept };
}

/**
 * Every field but those a backend takes live, kept with one reason. A field added to the quality later is kept until a backend
 * says it takes it, rather than taken and half applied.
 */
export function keptExcept(live: ReadonlySet<QualityField>, reason: string): QualityRefusals {
  const kept: Partial<Record<QualityField, string>> = {};
  for (const field of Object.keys(DEFAULT_RENDER_QUALITY) as QualityField[]) {
    if (!live.has(field)) kept[field] = reason;
  }
  return kept;
}

/** Say once, per field, what a change kept and why. */
export function sayKept(step: QualityStep, said: Set<QualityField>): void {
  for (const { field, reason } of step.kept) {
    if (said.has(field)) continue;
    said.add(field);
    console.warn(
      `[driftengine] setQuality: ${field} stays ${JSON.stringify(step.profile[field])}. It ${reason}.`,
    );
  }
}

/** What a backend says of a field it does not take while it runs, yet. */
export const NOT_LIVE_YET =
  'is fixed while this renderer lives: create the renderer again to change it';

/**
 * The fields read where they are used, or re-applied by a line, on either backend: a frame boundary is all they need.
 * `maxLights` and `maxAreaLights` are WebGL2's alone, so WebGPU takes them as nothing to do.
 */
const READ_AS_DRAWN: readonly QualityField[] = [
  'outputTransform',
  'outputExposure',
  'maxDevicePixelRatio',
  'maxDrawingBufferPixels',
  'shadowFilterTaps',
  'lightVolumeSamples',
  'lightVolumeHalfResolution',
  'reliefSteps',
  'directionalShadowMaxDistance',
  'directionalShadowMaxSlope',
  'pointShadowRebakeDistance',
  'pointShadowFacesPerFrame',
  'liveShadowFacesPerFrame',
  'movingLampShadows',
  'waterEdges',
  'waterReflectionFilterTaps',
  'underwaterAtmosphere',
  'plumeNoiseOctaves',
  'discardResolvedAttachments',
  'cullDraws',
  'cameraMotionBlur',
  'temporalAa',
  'orderIndependent',
  'depthOfField',
  'ambientOcclusion',
  'bloom',
  'bloomThreshold',
  'ambientOcclusionRadius',
  'occlusionCulling',
  'pipelineCompile',
  'leanShaders',
  'prepareMeshes',
  'gpuTiming',
  'environmentPrefilterSamples',
  'capabilityClamp',
  'surfaceMirrors',
  'movingSun',
  'litFeatures',
  'directionalShadowMapSize',
  'directionalShadowDepthLayers',
  'pointShadowFaceSize',
  'water',
  'waterReflections',
  'planarReflections',
  'waterReflectionScale',
  'waterResolution',
  'pointLightFalloff',
  'environmentPrefilter',
  'glassShadows',
  'clusteredLights',
  'skinScattering',
];

/** What WebGPU takes while it runs. */
export const LIVE_ON_WEBGPU: ReadonlySet<QualityField> = new Set<QualityField>([
  ...READ_AS_DRAWN,
  'deferFramePass',
  'frameGraph',
  'identifierGraph',
  'maxLights',
  'maxAreaLights',
  'drawsPerFrame',
  'materialChangesPerFrame',
  'sceneSamples',
  'hdrScene',
  'screenEffects',
  'highDynamicRange',
  'transparentCanvas',
  'indirectLight',
  'screenSpaceReflections',
  'evenEdges',
  'globalMediumSteps',
  'globalMediumHalfResolution',
  'ambientOcclusionHalfResolution',
  'reconstruction',
  'directionalShadows',
  'pointShadows',
  'nightEmissive',
  'environmentReflections',
  'reflectionProbeSize',
]);

/**
 * What WebGL2 takes while it runs. It has no rings, no reconstruction, no frame graph, one dynamic range and no indirect light,
 * so those fields mean nothing here and take nothing to change; and its medium is sized where it is drawn.
 */
export const LIVE_ON_WEBGL2: ReadonlySet<QualityField> = new Set<QualityField>([
  ...READ_AS_DRAWN,
  'materialChangesPerFrame',
  'drawsPerFrame',
  'deferFramePass',
  'frameGraph',
  'identifierGraph',
  'reconstruction',
  'highDynamicRange',
  'indirectLight',
  'evenEdges',
  'globalMediumSteps',
  'globalMediumHalfResolution',
  'ambientOcclusionHalfResolution',
  'sceneSamples',
  'screenSpaceReflections',
  'directionalShadows',
  'pointShadows',
  'nightEmissive',
  'environmentReflections',
  'reflectionProbeSize',
  'maxLights',
  'maxAreaLights',
  'hdrScene',
  'screenEffects',
]);

/** What WebGPU keeps when the quality changes while it runs: nothing it has been told how to take. */
export const WEBGPU_KEPT: QualityRefusals = keptExcept(LIVE_ON_WEBGPU, NOT_LIVE_YET);

/**
 * What WebGL2 keeps: the canvas's alpha, which the browser fixes when the context is made, and anything not yet taken.
 * The only field either backend cannot change while it runs.
 */
export const WEBGL2_KEPT: QualityRefusals = {
  ...keptExcept(LIVE_ON_WEBGL2, NOT_LIVE_YET),
  transparentCanvas:
    "is the canvas context's alpha, which WebGL2 fixes when the context is made: create the renderer again to change it",
};

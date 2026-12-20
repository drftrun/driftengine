/**
 * Relief in a flat surface: `SurfaceMaterial.relief`, packed into `uReliefMap` for
 * `shaders/flat/relief.ts`. A picture of heights and how deep it goes, and the surface is looked
 * into: what stands up hides what is behind it, a groove goes as deep as it is, and the mesh under
 * it stays the flat sheet it was.
 *
 * **The line from the eye is followed down into the picture** until it meets something, and every
 * map of the material is then read where it met it. So one height picture moves the colour, the
 * normal map, the roughness, the glow, the layers and a surface made by code together.
 *
 * **Where the heights are.** The lit stage has no texture binding to spare on either backend
 * (`textureUnitBudget.test.ts`), so the heights are read where one already is: in the normal map, when
 * the material names the same texture for both, which is a height kept in a normal map's alpha; or
 * where a shading model's map goes. A material that binds another array there, its `modelMap`, its
 * layers' mask or its detail, keeps its heights in a layer of that array, as its detail does.
 *
 * **What it gives up.** The outline stays the mesh's, and so does its depth: something standing on
 * the surface meets the flat sheet rather than the bottom of a groove, and its shadow falls on the
 * sheet too. Edges inside the relief are found a pixel at a time, so multisampling smooths the
 * mesh's outline and not theirs. Past `slide` times its depth the relief is drawn shallower than it
 * is, which is what keeps a floor seen from its far end from swimming. It is the depth of a tread, a
 * joint or gravel; a step somebody could trip over wants geometry.
 */
import type { Vec3 } from '../math/color.ts';

/** Which channel of the picture a height is in. */
export type ReliefChannel = 'r' | 'g' | 'b' | 'a';

/** Water lying in a relief's low parts. */
export interface ReliefWater {
  /** How high it stands, from 0 at the deepest the relief goes to 1 at its top. */
  readonly level: number;
  /** Metres of water through which a third of the light still comes back. Default 0.05. */
  readonly clarity?: number;
  /** The colour deep water goes to, linear. Default a dark green brown. */
  readonly color?: Vec3;
}

/** A surface's relief: see `surfaceRelief.ts`. */
export interface SurfaceRelief<Texture> {
  /** The picture: white is the surface itself, and black lies `depth` beneath it. */
  readonly heights: Texture;
  /** Its layer in an array. Absent, the one every other map is read at (`MeshData.layers`). */
  readonly layer?: number;
  /** Default `'r'`. `'a'` for a height kept in a normal map's alpha. */
  readonly channel?: ReliefChannel;
  /** How deep black lies, in `unit`. */
  readonly depth: number;
  /**
   * `'metres'`, the default: the depth a ruler would give, whatever the maps repeat at.
   * `'repeats'`: a share of one repeat of the maps, for a mesh whose scale is not known.
   */
  readonly unit?: 'metres' | 'repeats';
  /** The most it may shift sideways, in its own depths. Default 4. */
  readonly slide?: number;
  /**
   * What casts the relief's own shadows on it: nothing, the sun, or the sun and every lamp.
   * **Default `'none'`**, since each light that does is a second walk through the picture.
   */
  readonly shadow?: 'none' | 'sun' | 'all';
  readonly water?: ReliefWater | null;
}

/** The most steps the eye's line may take, which is the shader's own loop. */
export const MAX_RELIEF_STEPS = 64;
/** The most it takes on a part `isWeakGpuFamily` names, where a step is a share of the frame. */
export const WEAK_GPU_RELIEF_STEPS = 8;
/** A shadow's share of the eye's steps, and the fewest it may take. */
const SHADE_SHARE = 3;
const LEAST_SHADE = 2;
/** The most a shadow takes, for its loop. */
export const MAX_RELIEF_SHADE = Math.round(MAX_RELIEF_STEPS / SHADE_SHARE);

/** Floats `packSurfaceRelief` writes: two vectors. */
export const RELIEF_FLOATS = 8;

const CHANNELS: Readonly<Record<ReliefChannel, number>> = { r: 0, g: 1, b: 2, a: 3 };
/** The most layers a number can name beside its channel and its slot. WebGL2 guarantees 256. */
const MOST_LAYERS = 2048;
const DEEP_WATER: Vec3 = [0.012, 0.018, 0.012];

/** Where the heights are read: the model map's slot or the normal map's. */
export type ReliefSlot = 'model' | 'normal';

/**
 * A relief into `out`, `RELIEF_FLOATS` long, and whether there is any: zeros for none, which the
 * shader reads as a flat surface. `steps` is the renderer's own (`RenderQuality.reliefSteps`).
 *
 * The first vector is the depth, below zero where it is in repeats; which texel and channel hold a
 * height, one number; the steps the eye's line takes; and the steps a shadow's takes, below zero
 * where every lamp casts one. The second is the furthest slide, how far below the top water stands,
 * as a share of the depth, or a number past 1 where there is none, its clarity and its colour.
 */
export function packSurfaceRelief(
  relief: SurfaceRelief<unknown> | null,
  slot: ReliefSlot,
  steps: number,
  out: Float32Array,
): boolean {
  out.fill(0);
  if (relief === null || steps < 1 || !Number.isFinite(relief.depth) || relief.depth <= 0) {
    return false;
  }
  out[0] = relief.unit === 'repeats' ? -relief.depth : relief.depth;
  /* Plus one, so that 0 is the surface's own layer. */
  const layer =
    relief.layer === undefined
      ? 0
      : Math.min(MOST_LAYERS - 1, Math.max(0, Math.floor(relief.layer))) + 1;
  out[1] = layer * 8 + CHANNELS[relief.channel ?? 'r'] * 2 + (slot === 'normal' ? 1 : 0);
  out[2] = Math.min(MAX_RELIEF_STEPS, steps);
  const shade = Math.max(LEAST_SHADE, Math.round(steps / SHADE_SHARE));
  const shadow = relief.shadow ?? 'none';
  out[3] = shadow === 'none' ? 0 : shadow === 'all' ? -shade : shade;
  out[4] = Math.max(0, relief.slide ?? 4);
  const water = relief.water ?? null;
  const level = water === null ? 0 : water.level;
  /* Water at nothing is none, and a depth no height reaches is what the shader tests. */
  if (water === null || !(level > 0)) {
    out[5] = 2;
    return true;
  }
  out[5] = 1 - Math.min(1, level);
  out[6] = Math.max(1e-4, water.clarity ?? 0.05);
  out[7] = packColor(water.color ?? DEEP_WATER);
  return true;
}

/** Three channels of eight bits in one number, which a float holds exactly up to 2^24. */
function packColor(color: Vec3): number {
  const byte = (v: number): number => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255);
  return byte(color[0]) * 65536 + byte(color[1]) * 256 + byte(color[2]);
}

/** Why a material's relief is drawn flat, or null where nothing stands in its way. */
export type ReliefRefusal = 'slot' | 'triplanar';

/**
 * Where a material's heights are read, given what else it binds: `normal` its normal map and `taken`
 * whatever is read where a model's map goes; or why they cannot be.
 */
export function reliefSlot(
  relief: SurfaceRelief<unknown>,
  normal: unknown,
  taken: unknown,
  triplanar: boolean,
): ReliefSlot | { readonly refused: ReliefRefusal } {
  if (triplanar) return { refused: 'triplanar' };
  if (taken === null || taken === undefined || taken === relief.heights) return 'model';
  if (normal !== null && normal === relief.heights) return 'normal';
  return { refused: 'slot' };
}

/** The sentence each backend says once when it draws a material without its relief. */
export function reliefRefusalWarning(refusal: ReliefRefusal): string {
  return refusal === 'slot'
    ? "Renderer: a material's relief is drawn flat: its heights are read where a shading model's map " +
        "goes, and this material binds another array there, its `modelMap`, its layers' mask or its " +
        "detail's maps. Put the heights in a layer of that array, or in the normal map's alpha, and " +
        'name that texture as `relief.heights`.'
    : "Renderer: a material's relief is drawn flat: it is laid on three planes (`projection` " +
        "'triplanar'), and there is no one plane to look down into. 'planar' has one.";
}

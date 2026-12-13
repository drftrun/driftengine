import type { AreaLightBuffer } from './areaLights.ts';
import type { FrameLamps } from './shaders/flat/switches.ts';

/**
 * The froxel table: what it looks like in memory, and the CPU binner that fills it.
 *
 * **One table, two producers, one reader.** A compute shader writes this on WebGPU and this file
 * writes it on WebGL2, and the lit pass fetches it the same way on both. That is the 2026-08-13
 * rule applied literally — the decision is backend-neutral and only the binding is per-backend —
 * and it is why the table is a *texture* rather than a storage buffer, which only one backend has.
 *
 * **The layout is chosen so the two producers can be compared, not merely trusted.** The
 * 2026-08-17 rule says two implementations of one decision drift, and drift invisibly when the
 * constants are identical; a CPU binner and a GPU binner are exactly that. So every choice here
 * that could have gone either way went the way that makes a byte-for-byte comparison possible:
 * fixed slots rather than an appended list, an integer ordering rather than a distance sort, and
 * an overflow rule both can evaluate. `scripts/cluster-check.mjs` is the comparison.
 */

/** Tiles across the screen. */
export const CLUSTER_X = 16;
/** Tiles down the screen. */
export const CLUSTER_Y = 9;
/** Depth slices, partitioned exponentially. */
export const CLUSTER_Z = 24;

export const CLUSTER_COUNT = CLUSTER_X * CLUSTER_Y * CLUSTER_Z;

/**
 * Texels a cluster occupies: one for its count, nineteen holding four light indices each.
 *
 * **Fixed rather than packed, and that is what removes the atomics.** One invocation owns one
 * cluster and writes only its own run, so nothing is appended to a shared list, there is no
 * counter to increment atomically and no compaction pass. That is also what lets the GPU binner
 * write through a *write-only* storage texture, which is all core WGSL gives.
 */
export const CLUSTER_TEXELS = 20;

/**
 * How many lights one cluster can hold: nineteen index texels at four indices each, 76.
 *
 * **Sixteen until a candlelit interior drew its froxels as rectangles.** The cap was pinned to
 * `MAX_POINT_LIGHTS` so the one light loop kept one bound. Then a courtyard of candles, lanterns
 * and braziers asked 461 of its 3,456 froxels for more than sixteen, and up to fifty. A full froxel
 * keeps its nearest and drops the rest, and its neighbour keeps a different set, so the step
 * between them drew as hard-edged, screen-aligned rectangles on every vault, on both backends.
 *
 * Seventy-six because it is the next cap the table's shape allows above what was measured: a run
 * must divide the 320-texel row, and the two regions must end on one. What it costs is the table,
 * 292 KB to 1.1 MB, and the loop's bound. The bound is the clustered arm's alone in effect: the
 * fixed arm still leaves at its own count and never passes `MAX_LIGHTS`, so a consumer that does
 * not cluster iterates what it did. What would make 76 wrong is content that asks more of one
 * froxel, and the answer then is the next cap rather than a softer overflow: any overflow rule
 * draws the cluster's edge.
 *
 * **It is not the old limit wearing a new hat.** Sixteen was a budget for the *whole scene*, chosen
 * by distance with a contention band because somebody always had to be last. This is a different
 * set in every froxel, out of `MAX_CLUSTERED_LIGHTS` in the scene.
 */
export const MAX_LIGHTS_PER_CLUSTER = (CLUSTER_TEXELS - 1) * 4;

/**
 * How many lights the clustered path carries at once.
 *
 * **This is the number that replaces `MAX_POINT_LIGHTS`**, and it is not bounded by the same
 * thing: the sixteen is a uniform-array size and an iteration of the widest shader's light loop,
 * while this is a row count in a texture nobody iterates in full. 320 lights is three rows.
 *
 * 320 rather than 256 because the light region has to end on a row boundary — see `TABLE_WIDTH` —
 * and at three texels a light, 320 is the smallest count at or above 256 that does.
 */
export const MAX_CLUSTERED_LIGHTS = 320;

/**
 * Texels one light's record occupies: position and radius, then colour with the emitter size and
 * the weight, then the shadow slot and the fixture: direction, cone, profile, cookie and azimuth.
 *
 * **A plain point light is read in two of the five.** The lit pass fetches this record once per
 * light per fragment, and at eight megapixels with lights crowded together that fetch is the
 * frame: 320 lamps of radius 12 cost 26.2 ms of a 4K main pass when all five texels were read for
 * every light, and 12.7 ms read in two, on the RX 9070 XT `demo/dev/clusterStress.html` was
 * measured on. So the second texel carries a flag, `LIGHT_FIXTURE_FLAG`, and the last three are
 * fetched only for a light that has a shadow slot, a cone, a profile or a cookie. What a plain light
 * would have read there is what the shader assumes in their place, so the picture is the same.
 *
 * **The shadow slot is an index into the existing sixteen-wide shadow uniforms, not a layer.**
 * Clustering lifts how many lights *shade* a fragment; it does not lift how many shadow maps
 * exist, and it should not — the pool is twenty-two octahedral layers at 1024, 92.3 MB, and that
 * is a memory budget rather than a shader limit. So a clustered light either holds one of those
 * slots or casts no shadow, exactly as a light does today, and `-1` says which.
 *
 * GLSL ES can index a *uniform array* with a non-constant expression; it is only sampler arrays
 * it cannot. That is what lets a light index the shadow uniforms by a number read from a texture,
 * and it is the same fact the octahedral array texture was built on.
 */
export const LIGHT_TEXELS = 6;

/**
 * Where each field of a light's record sits, as an offset in `uint`s from `lightBase`.
 *
 * **Written out rather than left to the two writers to agree on**, because there are two: this
 * file's CPU binner and `clusterBinner.ts`'s WGSL kernel, and the 2026-08-17 rule is that two
 * implementations of one decision drift invisibly when the constants are identical.
 * `scripts/cluster-check.mjs` compares the tables byte for byte and is the backstop; this table is
 * so that the two are written from one statement rather than compared after the fact.
 *
 * Slots 10 to 15 arrived with the fourth texel and the spot fields fill them exactly — direction,
 * two cone cosines, and a profile index — with nothing spare. Slots 10 and 11 were already free
 * inside the third texel and were being written as literal zeros.
 *
 * **A fifth texel arrived 2026-08-27 for the photometric azimuth**, and the reason it is affordable
 * is a measurement rather than a shrug: the light region is `MAX_CLUSTERED_LIGHTS * LIGHT_TEXELS`
 * texels — 20 KB at four — against a froxel region of 270 KB, so a fifth texel is **5 KB of 290,
 * 1.7% of the table**. The obvious reading is that a fifth of four is a quarter, and that is a
 * quarter of the *smaller* half. Slot 19 is spare.
 *
 * **Why the azimuth needs a vector at all**, rather than being derived from the direction: there is
 * no continuous field of unit vectors tangent to a sphere — the hairy ball theorem — so *any*
 * reference derived from the aim alone has a direction in which it flips, and an asymmetric fixture
 * rotating through that direction would snap its pattern round. The two obvious constructions put
 * that singularity where these fixtures actually point: `cross(worldUp, dir)` fails for a light
 * aimed straight down, which is a street light.
 *
 * **Reordered 2026-10-02 so a plain light's fields are the first eight**, which is what lets the
 * shader stop after two texels. Nine values are needed by every light and eight fit in two
 * texels, so the emitter size and the weight share slot 7 as two halves; see `packSizeAndWeight`.
 *
 * **A sixth texel arrived in 4.8.7 for a light's own falloff exponent**, the fifth's last slot
 * having gone to the channels: 6 KB more of a table near 300, read only for a light whose record
 * carries a fixture, which a light with an exponent does. Slots 21 and 22 are a rectangle's barn
 * doors and spare on a lamp; slot 23 is spare.
 */
export const LIGHT_RECORD = {
  positionX: 0,
  positionY: 1,
  positionZ: 2,
  radius: 3,
  colorR: 4,
  colorG: 5,
  colorB: 6,
  /** The emitter size and the weight, two halves in one word, and the fixture flag. */
  sizeAndWeight: 7,
  shadowSlot: 8,
  directionX: 9,
  directionY: 10,
  directionZ: 11,
  cosInner: 12,
  cosOuter: 13,
  iesProfile: 14,
  /** A tile of the cookie atlas, or negative for none. */
  cookie: 15,
  /** The fixture's azimuth zero, in world space. See the note above on why it cannot be derived. */
  iesAxisX: 16,
  iesAxisY: 17,
  iesAxisZ: 18,
  /**
   * The light's lighting channels, a mask (`PointLightSet.lightChannels`), in the slot that was
   * spare. A light naming channels other than the default is read as carrying a fixture, so its
   * last texels are fetched; a plain light's are not, and the shader takes the default for it.
   */
  channels: 19,
  /** The light's own falloff exponent, or 0 for the frame's falloff. `PointLightSource.falloffExponent`. */
  falloffExponent: 20,
  /** A rectangle's barn doors: the cosine of their angle from its normal, then their length in metres. */
  barnDoorCos: 21,
  barnDoorLength: 22,
} as const;

/** The lighting channel every light and every surface is on unless it says otherwise. */
export const DEFAULT_LIGHT_CHANNELS = 1;

/**
 * A light's channels as the shader compares them: a whole mask from 1 to 255, or the default where
 * none was named or what was named is not one. The froxel record and the uniform path both write
 * this, so a light named badly is on channel 1 in both rather than on two different guesses.
 */
export function lightChannelsOf(value: number | undefined): number {
  if (value === undefined || !Number.isInteger(value) || value < 1 || value > 255) {
    return DEFAULT_LIGHT_CHANNELS;
  }
  return value;
}

/**
 * A light's own falloff exponent as the shader reads it: a positive finite number, or 0 for the
 * frame's falloff where none was named or what was named is not one. The record and the uniform
 * path both write this, so a light named badly falls off by the frame's rule in both.
 */
export function lightFalloffExponentOf(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;
}

/** Texels the lit pass reads for a light whose record carries no fixture. */
export const PLAIN_LIGHT_TEXELS = 2;

/**
 * The bit of `sizeAndWeight` that says the record's last four texels hold something: the sign of
 * the emitter size's half, which a size never needs.
 */
export const LIGHT_FIXTURE_FLAG = 0x8000;

const halfScratch = new Float32Array(1);
const halfScratchBits = new Uint32Array(halfScratch.buffer);

/**
 * A number as the sixteen bits of an IEEE half: rounded to the nearest, ties to even.
 *
 * **Computed here, once, and copied by both binners rather than converted on the GPU.** WGSL and
 * GLSL both leave the rounding of `pack2x16float` to the implementation, and two producers of one
 * table that round differently would make `scripts/cluster-check.mjs` compare noise.
 *
 * **A value only a subnormal half could hold is flushed to a signed zero.** A GPU may flush a
 * subnormal it unpacks, and the fixed arm reads the same value from a uniform where nothing would;
 * flushing it here means both arms read zero. Nothing is lost that a pixel could show: the largest
 * value flushed is 6.1e-5, a weight no lamp is visible at.
 */
export function halfBits(value: number): number {
  halfScratch[0] = value;
  const x = halfScratchBits[0] ?? 0;
  const sign = (x >>> 16) & 0x8000;
  const exponent = (x >>> 23) & 0xff;
  const mantissa = x & 0x7fffff;
  if (exponent === 0xff) return sign | 0x7c00 | (mantissa === 0 ? 0 : 0x200);
  const e = exponent - 127 + 15;
  if (e >= 0x1f) return sign | 0x7c00;
  if (e <= 0) return sign;
  const truncated = (e << 10) | (mantissa >>> 13);
  const rest = mantissa & 0x1fff;
  /* A carry out of the mantissa lands in the exponent, which is the correct rounding up. */
  const rounded =
    rest > 0x1000 || (rest === 0x1000 && (truncated & 1) === 1) ? truncated + 1 : truncated;
  return sign | rounded;
}

/** The number a half's bits hold. Exact: every half is also a float. */
export function halfValue(half: number): number {
  const sign = (half & 0x8000) === 0 ? 1 : -1;
  const exponent = (half >>> 10) & 0x1f;
  const mantissa = half & 0x3ff;
  if (exponent === 0) return sign * mantissa * 2 ** -24;
  if (exponent === 0x1f) return mantissa === 0 ? sign * Infinity : Number.NaN;
  return sign * (1 + mantissa / 1024) * 2 ** (exponent - 15);
}

/**
 * A lamp's emitter size as both arms read it: its magnitude, at half precision.
 *
 * **The fixed arm is rounded too, and that is what keeps the two arms one picture.**
 * `resolvePointLights` passes the sixteen uniform lights through this and `lampWeight`, so a light
 * moved from the uniform path to the froxel table shades with the same numbers. A negative size was
 * never meaningful and now reads as its magnitude on both.
 */
export function lampSourceRadius(value: number): number {
  return halfValue(halfBits(Math.abs(value)));
}

/** A lamp's weight as both arms read it: at half precision, sign kept. See `lampSourceRadius`. */
export function lampWeight(value: number): number {
  return halfValue(halfBits(value));
}

/**
 * Slot 7 of a record: the emitter size's half in the low bits, the weight's in the high, and the
 * fixture flag in the size's sign. The shader unpacks it with `unpackHalf2x16`, which is exact.
 */
export function packSizeAndWeight(sourceRadius: number, weight: number, fixture: boolean): number {
  const size = halfBits(Math.abs(sourceRadius)) & 0x7fff;
  return ((halfBits(weight) << 16) | size | (fixture ? LIGHT_FIXTURE_FLAG : 0)) >>> 0;
}

/**
 * The cone a light with no cone has: one that admits every direction, exactly.
 *
 * **`smoothstep(cosOuter, cosInner, dot(-L, dir))` must return exactly 1 for a point light**, and
 * these two values are what make it. Every direction on the sphere has `dot >= -1`, so with the
 * outer edge at −2 and the inner at −1 the argument is always at or past the upper edge and
 * `smoothstep` is 1 — no branch, no special case, and the published scenes stay bit-identical by
 * construction rather than by measurement.
 *
 * **Not −1 and −1**, which is the spelling that suggests itself: `smoothstep(a, a, x)` is undefined
 * when the two edges are equal and a driver may answer either bound.
 */
export const POINT_LIGHT_COS_INNER = -1;
export const POINT_LIGHT_COS_OUTER = -2;

/** A light carrying no IES profile. Matches the shader's own test against a negative index. */
export const NO_IES_PROFILE = -1;

/** The record's `w` when a light holds no shadow slot. */
export const NO_SHADOW_SLOT = -1;

/** Texels the light records occupy, which is where the cluster runs begin. */
export const LIGHT_REGION_TEXELS = MAX_CLUSTERED_LIGHTS * LIGHT_TEXELS;

/**
 * Texels across the table.
 *
 * **320, so that neither region straddles a row.** 320 divides by `CLUSTER_TEXELS`, so a cluster's
 * run of five is 64 clusters to a row and never wraps — a cluster split across two rows would need
 * the shader to carry the wrap, and getting that wrong reads as lights belonging to the froxel
 * next door. It divides `LIGHT_REGION_TEXELS` exactly too, so the cluster region starts at the
 * beginning of a row.
 */
export const TABLE_WIDTH = 320;

/** Rows: five of light records and 216 of cluster runs. 1.1 MB of `RGBA32UI`, allocated once. */
export const TABLE_HEIGHT = (LIGHT_REGION_TEXELS + CLUSTER_COUNT * CLUSTER_TEXELS) / TABLE_WIDTH;

/** The table, as the `Uint32Array` both a texture upload and a readback comparison want. */
export function createClusterTable(): Uint32Array {
  return new Uint32Array(TABLE_WIDTH * TABLE_HEIGHT * 4);
}

/** The first `uint` of a cluster's run: its count. Its indices follow four to a texel. */
export function clusterBase(cluster: number): number {
  return (LIGHT_REGION_TEXELS + cluster * CLUSTER_TEXELS) * 4;
}

/** The first `uint` of a light's record. */
export function lightBase(light: number): number {
  return light * LIGHT_TEXELS * 4;
}

/**
 * Which depth slice a view-space depth falls in.
 *
 * Exponential rather than linear, which is what every published clustered renderer settled on: a
 * linear partition spends most of its slices where the eye has no depth discrimination left, and
 * puts almost every light in a scene into the first one.
 *
 * Clamped at both ends rather than allowed to run off. A fragment exactly on the far plane is a
 * real fragment and must land in the last slice, not one past it.
 */
export function sliceOfViewDepth(z: number, near: number, far: number): number {
  if (!(z > near)) return 0;
  const slice = Math.floor((Math.log(z / near) / Math.log(far / near)) * CLUSTER_Z);
  return slice < 0 ? 0 : slice > CLUSTER_Z - 1 ? CLUSTER_Z - 1 : slice;
}

/** The view-space depth a slice begins at. */
export function sliceNearDepth(slice: number, near: number, far: number): number {
  return near * (far / near) ** (slice / CLUSTER_Z);
}

/**
 * The axis-aligned bounds of one cluster, in view space, as `[minX, minY, minZ, maxX, maxY, maxZ]`
 * with z a positive depth.
 *
 * **The AABB of the cluster's eight corners, which is larger than the cluster.** A froxel is a
 * truncated pyramid and its bounding box is not tight at the near end; the cost of that is a light
 * occasionally binned into a cluster it only *nearly* touches, which shades a few fragments
 * against a light contributing almost nothing. The alternative — testing the sphere against six
 * planes — is exact, costs four more dot products per light per cluster, and is what to reach for
 * if a profile ever indicts this. It is stated rather than hidden because the looseness is
 * visible in the conformance script's borderline count and would otherwise read as a bug.
 */
export function clusterViewBounds(
  i: number,
  j: number,
  k: number,
  near: number,
  far: number,
  tanHalfFovY: number,
  aspect: number,
  out: Float32Array,
): void {
  const zNear = sliceNearDepth(k, near, far);
  const zFar = sliceNearDepth(k + 1, near, far);

  /* NDC edges of the tile. The y axis runs the same way as the view's, so no flip lives here. */
  const xLo = -1 + (2 * i) / CLUSTER_X;
  const xHi = -1 + (2 * (i + 1)) / CLUSTER_X;
  const yLo = -1 + (2 * j) / CLUSTER_Y;
  const yHi = -1 + (2 * (j + 1)) / CLUSTER_Y;

  const halfHNear = zNear * tanHalfFovY;
  const halfHFar = zFar * tanHalfFovY;
  const halfWNear = halfHNear * aspect;
  const halfWFar = halfHFar * aspect;

  /* Four products a side, because a tile straddling zero has its extreme at the far plane on
     both sides while one entirely to one side has its minimum at the near plane. */
  out[0] = Math.min(xLo * halfWNear, xLo * halfWFar, xHi * halfWNear, xHi * halfWFar);
  out[3] = Math.max(xLo * halfWNear, xLo * halfWFar, xHi * halfWNear, xHi * halfWFar);
  out[1] = Math.min(yLo * halfHNear, yLo * halfHFar, yHi * halfHNear, yHi * halfHFar);
  out[4] = Math.max(yLo * halfHNear, yLo * halfHFar, yHi * halfHNear, yHi * halfHFar);
  out[2] = zNear;
  out[5] = zFar;
}

/** The light arrays the binner reads, in the shape `Environment` already carries them. */
export interface ClusterLightSet {
  readonly count: number;
  /** Three per light, world space. */
  readonly positions: Float32Array;
  /** Three per light. */
  readonly colors: Float32Array;
  /** One per light: the distance at which illumination falls to zero. */
  readonly radii: Float32Array;
  /** One per light: emitter size in metres. See `sphereLobe`. */
  readonly sourceRadii: Float32Array;
  /** One per light: how present it is, which is what makes a light arrive rather than appear. */
  readonly weights: Float32Array;
  /**
   * Three per light: the direction a spot points, normalised. Absent means every light is a point.
   *
   * Optional, so a consumer that has never heard of spot lights passes exactly what it passed
   * before and gets exactly what it got before — the collapse `POINT_LIGHT_COS_OUTER` describes.
   */
  readonly directions?: Float32Array;
  /** Two per light: the cosine of the inner cone angle, then of the outer. See the constants. */
  readonly coneCos?: Float32Array;
  /** Three per light: a photometric profile's azimuth zero. See `PointLightSet.lightIesAxes`. */
  readonly iesAxes?: Float32Array;
  /** One per light: a tile of the cookie atlas, or negative. See `PointLightSet.lightCookies`. */
  readonly cookies?: Float32Array;
  /** One per light: an index into the IES atlas, or −1. */
  readonly iesProfiles?: Float32Array;
  /** One per light: its lighting channels. See `PointLightSet.lightChannels`. */
  readonly channels?: Float32Array;
  /** One per light: its own falloff exponent, or 0. See `PointLightSource.falloffExponent`. */
  readonly falloffExponents?: Float32Array;
  /**
   * The rectangles shaded through the table, after the `count` point lights: those of `areas` from
   * `areaFrom` on, `areaCount` of them. The ones before `areaFrom` are the fixed arm's, which is
   * where a rectangle's shadow lives. Absent, there are none.
   */
  readonly areas?: AreaLightBuffer | null;
  readonly areaFrom?: number;
  readonly areaCount?: number;
}

/** Where `fillClusterLightSet` reads a frame's lights from: the arrays `Environment` carries. */
export interface ClusterLightArrays {
  readonly lightCount?: number;
  readonly lightPositions: Float32Array;
  readonly lightColors: Float32Array;
  readonly lightRadii: Float32Array;
  readonly lightWeights: Float32Array;
  readonly lightSourceRadii?: Float32Array;
  readonly lightDirections?: Float32Array;
  readonly lightConeCos?: Float32Array;
  readonly lightIesProfiles?: Float32Array;
  readonly lightIesAxes?: Float32Array;
  readonly lightCookies?: Float32Array;
  readonly lightChannels?: Float32Array;
  readonly lightFalloffExponents?: Float32Array;
  readonly areaLights?: AreaLightBuffer | null;
}

/** A `ClusterLightSet` a renderer refills every frame. */
export type ClusterLightScratch = { -readonly [K in keyof ClusterLightSet]: ClusterLightSet[K] };

/** No emitter size at all, which is what the fixed arm reads for a light that was given none. */
const NO_SOURCE_SIZES = new Float32Array(0);

export function createClusterLightSet(): ClusterLightScratch {
  return {
    count: 0,
    positions: NO_SOURCE_SIZES,
    colors: NO_SOURCE_SIZES,
    radii: NO_SOURCE_SIZES,
    sourceRadii: NO_SOURCE_SIZES,
    weights: NO_SOURCE_SIZES,
  };
}

/**
 * A frame's lights as the binner reads them, in place, holding references and allocating nothing.
 *
 * **One assembly for both renderers, and it used to be two that had each dropped the same five
 * fields.** Each backend copied the position, colour, radius, size and weight arrays and nothing
 * else, so a spot's direction and cone, a profile, its axis and a cookie never reached the record:
 * with clustering on, every fixture shaded as a bare point light. On a probe page holding one
 * spot with a profile and a cookie the two arms differed by 357,706 pixels, the clustered one
 * flooding the scene the cone was meant to cut. The record and both shaders were right throughout;
 * the light never arrived.
 *
 * **And a light given no emitter size has none**, as the fixed arm reads it. This read the light's
 * radius in its place, an emitter as wide as the light reaches, which widened every lamp's
 * highlight on a specular surface on the clustered arm alone.
 */
export function fillClusterLightSet(
  env: ClusterLightArrays,
  out: ClusterLightScratch,
  /** How many rectangles the fixed arm shades; the rest of the buffer is clustered. */
  areaFrom = 0,
): ClusterLightSet {
  out.count = Math.min(env.lightCount ?? 0, MAX_CLUSTERED_LIGHTS);
  const areas = env.areaLights ?? null;
  out.areas = areas;
  out.areaFrom = areaFrom;
  out.areaCount = Math.max(
    0,
    Math.min((areas?.count ?? 0) - areaFrom, MAX_CLUSTERED_LIGHTS - out.count),
  );
  out.positions = env.lightPositions;
  out.colors = env.lightColors;
  out.radii = env.lightRadii;
  out.sourceRadii = env.lightSourceRadii ?? NO_SOURCE_SIZES;
  out.weights = env.lightWeights;
  out.directions = env.lightDirections;
  out.coneCos = env.lightConeCos;
  out.iesProfiles = env.lightIesProfiles;
  out.iesAxes = env.lightIesAxes;
  out.cookies = env.lightCookies;
  out.channels = env.lightChannels;
  out.falloffExponents = env.lightFalloffExponents;
  return out;
}

/*
 * Scratch, at module scope, because `buildLightClusters` runs per frame on WebGL2 and the house
 * rule forbids allocating there.
 */
const bounds = new Float32Array(6);
/**
 * Where each slice begins, for the frame being binned: `sliceNearDepth` for every slice and the
 * far plane, computed once. The same expression as a call per cluster, so the same numbers.
 *
 * **Once a binning rather than once a cluster**, which was two `pow` for every light and every
 * cluster it might touch. A courtyard of candles within a few metres of the camera is 640,000 of
 * those pairs, and the binning took 47 ms of a frame. On WebGL2 it runs every `bindMeshPass`, so a
 * probe grid baked at night binned for a minute.
 */
const sliceDepths = new Float64Array(CLUSTER_Z + 1);
/** View-space light centres, kept for the overflow rule, which needs them after the fact. */
const viewX = new Float32Array(MAX_CLUSTERED_LIGHTS);
const viewY = new Float32Array(MAX_CLUSTERED_LIGHTS);
const viewZ = new Float32Array(MAX_CLUSTERED_LIGHTS);

/**
 * A float reinterpreted as the `uint` that carries its bits, and back.
 *
 * The table is `RGBA32UI` because the *indices* are integers and an integer is what a texture can
 * carry exactly. The light records in the same texture are floats, so they travel as their own bit
 * pattern and the shader reads them with `uintBitsToFloat`. One texture, one texture unit, two
 * kinds of payload — rather than a second unit for three rows of numbers.
 */
const bits = new ArrayBuffer(4);
const bitsFloat = new Float32Array(bits);
const bitsUint = new Uint32Array(bits);

function floatBits(value: number): number {
  bitsFloat[0] = value;
  return bitsUint[0] ?? 0;
}

/**
 * Whether a light's record needs its last four texels: it holds a shadow slot, a cone, a profile,
 * a cookie, channels of its own or a falloff exponent of its own. Everything else is a plain light, read in `PLAIN_LIGHT_TEXELS`.
 *
 * **`shadowSlots` is zero where the lit shader has no point shadows**, and both binners are handed
 * it that way: a slot is only read under `POINT_SHADOWS`, so a light holding one in a build without
 * them was paying for three texels the shader then ignored.
 */
export function lightHasFixture(
  lights: ClusterLightSet,
  light: number,
  shadowSlots: number,
): boolean {
  /* A rectangle's record always carries its axes and extents past the second texel. */
  if (light >= lights.count) return true;
  const cone = lights.coneCos;
  return (
    light < shadowSlots ||
    (cone?.[light * 2] ?? POINT_LIGHT_COS_INNER) !== POINT_LIGHT_COS_INNER ||
    (cone?.[light * 2 + 1] ?? POINT_LIGHT_COS_OUTER) !== POINT_LIGHT_COS_OUTER ||
    (lights.iesProfiles?.[light] ?? NO_IES_PROFILE) >= 0 ||
    (lights.cookies?.[light] ?? NO_IES_PROFILE) >= 0 ||
    lightChannelsOf(lights.channels?.[light]) !== DEFAULT_LIGHT_CHANNELS ||
    lightFalloffExponentOf(lights.falloffExponents?.[light]) > 0
  );
}

/**
 * The value of `uClustered` for a frame: 0 with clustering off, 1 when every light is plain, 2 when
 * any carries a fixture.
 *
 * **The third state is a uniform the shader can branch on for free.** The flag test on each light is
 * a branch on a value read from a texture, and a compiler may run both sides of one; 1.3 ms of a 4K
 * main pass of 320 plain lamps was that test. Asked once a frame here, a scene whose lights are all
 * plain never reaches it.
 */
export function clusteredMode(lights: ClusterLightSet, count: number, shadowSlots: number): 1 | 2 {
  for (let light = 0; light < count; light++) {
    if (lightHasFixture(lights, light, shadowSlots)) return 2;
  }
  return 1;
}

const lampScratch = createClusterLightSet();

/**
 * What lamps a frame has, which says how much of the lit stage its surfaces need: `lean.ts`.
 *
 * **A rectangle is asked about before the set is**, because the set holds only what its budget leaves room
 * for, and the fixed arm shades a rectangle whatever the point lights took.
 */
export function frameLamps(env: ClusterLightArrays, shadowSlots: number): FrameLamps {
  if ((env.areaLights?.count ?? 0) > 0) return 'all';
  const set = fillClusterLightSet(env, lampScratch);
  if (set.count === 0) return 'none';
  return clusteredMode(set, set.count, shadowSlots) === 1 ? 'bare' : 'all';
}

/**
 * One light's record, at `at` in `out`, as the lit pass reads it.
 *
 * **The one writer.** The CPU binner calls this into the table and the GPU binner's staging calls
 * it into the buffer its kernel copies verbatim, so a field can only move in both at once; the
 * 2026-08-17 rule is that two implementations of one decision drift invisibly when the constants
 * are identical, and these were two.
 *
 * **A light is plain unless it has a shadow slot, a cone, a profile or a cookie**, and then the
 * flag is clear and the shader reads two texels. Every slot is still written, so a record holds no
 * bytes from a light that was there last frame and the two binners' tables stay comparable.
 *
 * The shadow slot is signed and carried as a float's bits like everything else in the record. The
 * first `MAX_POINT_LIGHTS` lights keep the shadow slots they already have, because
 * `resolvePointLights` orders them so the ones worth shadowing come first, and everything past that
 * is a light without a map, which is what a scene with two hundred lamps has anyway.
 */
export function writeLightRecord(
  lights: ClusterLightSet,
  light: number,
  shadowSlots: number,
  out: Uint32Array,
  at: number,
): void {
  if (light >= lights.count) {
    writeAreaRecord(lights, light, out, at);
    return;
  }
  const directions = lights.directions;
  const cone = lights.coneCos;
  const axes = lights.iesAxes;
  const shadowSlot = light < shadowSlots ? light : NO_SHADOW_SLOT;
  const cosInner = cone?.[light * 2] ?? POINT_LIGHT_COS_INNER;
  const cosOuter = cone?.[light * 2 + 1] ?? POINT_LIGHT_COS_OUTER;
  const profile = lights.iesProfiles?.[light] ?? NO_IES_PROFILE;
  const cookie = lights.cookies?.[light] ?? NO_IES_PROFILE;
  const fixture = lightHasFixture(lights, light, shadowSlots);

  out[at + LIGHT_RECORD.positionX] = floatBits(lights.positions[light * 3] ?? 0);
  out[at + LIGHT_RECORD.positionY] = floatBits(lights.positions[light * 3 + 1] ?? 0);
  out[at + LIGHT_RECORD.positionZ] = floatBits(lights.positions[light * 3 + 2] ?? 0);
  out[at + LIGHT_RECORD.radius] = floatBits(lights.radii[light] ?? 0);
  out[at + LIGHT_RECORD.colorR] = floatBits(lights.colors[light * 3] ?? 0);
  out[at + LIGHT_RECORD.colorG] = floatBits(lights.colors[light * 3 + 1] ?? 0);
  out[at + LIGHT_RECORD.colorB] = floatBits(lights.colors[light * 3 + 2] ?? 0);
  out[at + LIGHT_RECORD.sizeAndWeight] = packSizeAndWeight(
    lights.sourceRadii[light] ?? 0,
    lights.weights[light] ?? 1,
    fixture,
  );
  out[at + LIGHT_RECORD.shadowSlot] = floatBits(shadowSlot);
  /* A light that declared no cone gets the one that admits everything; see the constants. */
  out[at + LIGHT_RECORD.directionX] = floatBits(directions?.[light * 3] ?? 0);
  out[at + LIGHT_RECORD.directionY] = floatBits(directions?.[light * 3 + 1] ?? 0);
  out[at + LIGHT_RECORD.directionZ] = floatBits(directions?.[light * 3 + 2] ?? 0);
  out[at + LIGHT_RECORD.cosInner] = floatBits(cosInner);
  out[at + LIGHT_RECORD.cosOuter] = floatBits(cosOuter);
  out[at + LIGHT_RECORD.iesProfile] = floatBits(profile);
  out[at + LIGHT_RECORD.cookie] = floatBits(cookie);
  /* Zero where a consumer gave none, which the shader reads as "no usable reference" and falls
     back to the first plane, the behaviour every symmetric profile has anyway. */
  out[at + LIGHT_RECORD.iesAxisX] = floatBits(axes?.[light * 3] ?? 0);
  out[at + LIGHT_RECORD.iesAxisY] = floatBits(axes?.[light * 3 + 1] ?? 0);
  out[at + LIGHT_RECORD.iesAxisZ] = floatBits(axes?.[light * 3 + 2] ?? 0);
  out[at + LIGHT_RECORD.channels] = floatBits(lightChannelsOf(lights.channels?.[light]));
  out[at + LIGHT_RECORD.falloffExponent] = floatBits(
    lightFalloffExponentOf(lights.falloffExponents?.[light]),
  );
  out[at + LIGHT_RECORD.barnDoorCos] = 0;
  out[at + LIGHT_RECORD.barnDoorLength] = 0;
  out[at + LIGHT_RECORD.barnDoorLength + 1] = 0;
}

/**
 * Which rectangle of the area buffer clustered light `light` is, for a light past the point
 * lights. See `ClusterLightSet.areas`.
 */
function areaSlot(lights: ClusterLightSet, light: number): number {
  return (lights.areaFrom ?? 0) + light - lights.count;
}

/**
 * A rectangle's record, which the shader tells from a lamp's by its **negative radius** — its
 * reach, negated — and reads to its sixth texel: sidedness where a lamp keeps its shadow slot,
 * the right axis where a spot keeps its direction, the half extents where its cone is, the up
 * axis where the azimuth is, the channels, and the barn doors in the sixth. Never shadowed: a rectangle's occlusion is
 * the fixed arm's, which is why the first `maxAreaLights` stay there.
 */
function writeAreaRecord(
  lights: ClusterLightSet,
  light: number,
  out: Uint32Array,
  at: number,
): void {
  const areas = lights.areas;
  const a = areaSlot(lights, light);
  const pos = areas?.positions;
  const color = areas?.colors;
  const right = areas?.right;
  const up = areas?.up;
  const sizes = areas?.sizes;
  out[at + LIGHT_RECORD.positionX] = floatBits(pos?.[a * 3] ?? 0);
  out[at + LIGHT_RECORD.positionY] = floatBits(pos?.[a * 3 + 1] ?? 0);
  out[at + LIGHT_RECORD.positionZ] = floatBits(pos?.[a * 3 + 2] ?? 0);
  out[at + LIGHT_RECORD.radius] = floatBits(-areaReach(lights, light));
  out[at + LIGHT_RECORD.colorR] = floatBits(color?.[a * 3] ?? 0);
  out[at + LIGHT_RECORD.colorG] = floatBits(color?.[a * 3 + 1] ?? 0);
  out[at + LIGHT_RECORD.colorB] = floatBits(color?.[a * 3 + 2] ?? 0);
  out[at + LIGHT_RECORD.sizeAndWeight] = packSizeAndWeight(0, 1, true);
  out[at + LIGHT_RECORD.shadowSlot] = floatBits(areas?.twoSided[a] ?? 0);
  out[at + LIGHT_RECORD.directionX] = floatBits(right?.[a * 3] ?? 1);
  out[at + LIGHT_RECORD.directionY] = floatBits(right?.[a * 3 + 1] ?? 0);
  out[at + LIGHT_RECORD.directionZ] = floatBits(right?.[a * 3 + 2] ?? 0);
  out[at + LIGHT_RECORD.cosInner] = floatBits(sizes?.[a * 2] ?? 0);
  out[at + LIGHT_RECORD.cosOuter] = floatBits(sizes?.[a * 2 + 1] ?? 0);
  out[at + LIGHT_RECORD.iesProfile] = floatBits(NO_IES_PROFILE);
  out[at + LIGHT_RECORD.cookie] = floatBits(NO_IES_PROFILE);
  out[at + LIGHT_RECORD.iesAxisX] = floatBits(up?.[a * 3] ?? 0);
  out[at + LIGHT_RECORD.iesAxisY] = floatBits(up?.[a * 3 + 1] ?? 1);
  out[at + LIGHT_RECORD.iesAxisZ] = floatBits(up?.[a * 3 + 2] ?? 0);
  out[at + LIGHT_RECORD.channels] = floatBits(DEFAULT_LIGHT_CHANNELS);
  out[at + LIGHT_RECORD.falloffExponent] = 0;
  out[at + LIGHT_RECORD.barnDoorCos] = floatBits(areas?.barnDoors?.[a * 2] ?? 0);
  out[at + LIGHT_RECORD.barnDoorLength] = floatBits(areas?.barnDoors?.[a * 2 + 1] ?? 0);
  out[at + LIGHT_RECORD.barnDoorLength + 1] = 0;
}

/** A clustered rectangle's reach, which its record carries negated. See `AreaLightSource.range`. */
function areaReach(lights: ClusterLightSet, light: number): number {
  const areas = lights.areas;
  const a = areaSlot(lights, light);
  const named = areas?.ranges?.[a] ?? 0;
  if (named > 0) return named;
  const sizes = areas?.sizes;
  return Math.hypot(sizes?.[a * 2] ?? 0, sizes?.[a * 2 + 1] ?? 0);
}

/** How many lights the table carries: the point lights and the clustered rectangles after them. */
export function clusteredLightTotal(lights: ClusterLightSet): number {
  return Math.min(lights.count + (lights.areaCount ?? 0), MAX_CLUSTERED_LIGHTS);
}

/**
 * Fill the table with this frame's light assignment, and answer how many lights it carried.
 *
 * **A cluster's list is written in increasing light index, and that is a decision about the gate
 * rather than about the picture.** Sorting by distance was the first design and it is wrong for
 * one reason that only appears at the conformance check: a float comparison cannot be relied on to
 * rank two nearly equidistant lights the same way in JavaScript and in WGSL. Contraction,
 * evaluation order, and a JS number that is a double until something rounds it are each enough to
 * swap them, and the byte comparison would then fail on a scene where both binners were correct.
 * An integer key has no such freedom.
 *
 * **A float decides one thing only: which lights survive an overflow.** A full cluster meeting a
 * nearer light drops its farthest, and the survivors are re-sorted ascending before the next one
 * arrives, so the bytes stay deterministic even though the membership was chosen by a comparison
 * allowed to differ in its last bit. Keeping the first N encountered was the alternative and it
 * can drop the lamp a viewer is standing under in favour of 28 distant ones, which the fidelity
 * bar does not allow.
 *
 * **Positions are stored in world space and binned in view space.** The lit pass computes
 * `uLightPos[i] - vWorldPos` and the clustered arm must reach the same arithmetic from a different
 * place — storing view-space positions would make the two arms differ by a transform, and the
 * zero-pixel gate between them would stop meaning anything.
 *
 * **Measured, because this runs on the main thread on WebGL2 and a cost nobody measured is a cost
 * nobody can defend.** On this machine, lights of radius 8 in a 0.1 to 500 frustum:
 *
 *     16 lights   0.411 ms a frame
 *     64 lights   1.037 ms a frame
 *    256 lights   2.589 ms a frame
 *
 * Sixteen is today's budget and is nearly free. **256 is 16% of a 60 fps frame**, which is
 * affordable and is not nothing — and it is the honest argument for the GPU binner rather than a
 * stopwatch on a shader. The floor is the per-frame clear of the cluster region; the slope is the
 * tile box, which grows with a light's screen area rather than with the light count, so a scene of
 * small lamps costs far less than this and one of vast overlapping radii costs more.
 *
 * **Re-measured after the tile box moved inside the slice loop**, which is what made the two
 * binners agree: 0.386, 0.895 and 2.001 ms before, so correctness cost between 6% and 29%. Worth
 * recording, because the earlier numbers were for a binner that dropped lights.
 *
 * `shadowSlots` is how many of the shadow uniform slots are live this frame, which is what
 * decides whether a light's record names one. See `LIGHT_TEXELS`.
 *
 * Fills a caller-owned table and allocates nothing.
 */
export function buildLightClusters(
  lights: ClusterLightSet,
  view: Float32Array,
  near: number,
  far: number,
  tanHalfFovY: number,
  aspect: number,
  table: Uint32Array,
  shadowSlots: number,
): number {
  /*
   * The whole cluster region, not just the counts.
   *
   * **An index past the count is never read, so this looks like waste and is not.** The GPU binner
   * writes a cluster's eight texels in one go — a write-only storage texture has no read-modify-
   * write — so its unused slots are zero. If this left last frame's indices sitting there, the two
   * tables would differ in bytes neither shader can see, and the conformance script would have to
   * learn which differences to forgive. A `fill` is a memset and costs less than the loop it
   * replaces; agreeing about the invisible bytes is what keeps the comparison exact.
   */
  table.fill(0, LIGHT_REGION_TEXELS * 4);
  const count = writeLightRecords(lights, shadowSlots, table);
  binLights(lights, view, near, far, tanHalfFovY, aspect, table, wholeTable);
  return count;
}

/** The slices a binning writes into, as `[first, last]`: empty where the first is past the last. */
export type SliceSpan = Int32Array;
const wholeTable: SliceSpan = new Int32Array(2);

/** Every light's record, into the head of the table. Answers how many there are. */
function writeLightRecords(
  lights: ClusterLightSet,
  shadowSlots: number,
  table: Uint32Array,
): number {
  const count = clusteredLightTotal(lights);
  for (let light = 0; light < count; light++) {
    writeLightRecord(lights, light, shadowSlots, table, lightBase(light));
  }
  return count;
}

/** The bounds a slice's tiles have across and up, as `clusterViewBounds` rounds them. See `binLights`. */
const tileLowX = new Float32Array(CLUSTER_X);
const tileHighX = new Float32Array(CLUSTER_X);
const tileLowY = new Float32Array(CLUSTER_Y);
const tileHighY = new Float32Array(CLUSTER_Y);
const sliceDepth = new Float32Array(2);
/** How far, squared, a light is from each tile across and up, for the slice being binned. */
const offX = new Float64Array(CLUSTER_X);

/**
 * Put every light in the froxels it reaches, into a table whose froxel lists are empty. Its records
 * are written already. `span` is left saying which slices were written.
 *
 * **A froxel's box is three intervals, so how far a light is from it is three numbers added**, and two
 * of the three are the same along a whole row or a whole column. Worked out once each, the innermost
 * loop is an addition and a comparison where it was a box of eight products and three tests. The sum is
 * taken across, up, then deep over the bounds `clusterViewBounds` rounds, which is the other binner's own
 * order: the two tables are compared byte for byte, so the answer has to be the same to the bit.
 */
function binLights(
  lights: ClusterLightSet,
  view: Float32Array,
  near: number,
  far: number,
  tanHalfFovY: number,
  aspect: number,
  table: Uint32Array,
  span: SliceSpan,
): void {
  const count = clusteredLightTotal(lights);
  span[0] = CLUSTER_Z;
  span[1] = -1;
  for (let k = 0; k <= CLUSTER_Z; k++) sliceDepths[k] = sliceNearDepth(k, near, far);

  for (let light = 0; light < count; light++) {
    /* A rectangle past the lamps is placed by its centre and binned by its reach. */
    const area = light >= lights.count;
    const from = area ? (lights.areas?.positions ?? lights.positions) : lights.positions;
    const slot = area ? areaSlot(lights, light) : light;
    const x = from[slot * 3] ?? 0;
    const y = from[slot * 3 + 1] ?? 0;
    const z = from[slot * 3 + 2] ?? 0;
    const radius = area ? areaReach(lights, light) : (lights.radii[light] ?? 0);

    /* Column-major, as gl-matrix builds it. The view looks down -z, so depth is -vz. */
    const vx = (view[0] ?? 0) * x + (view[4] ?? 0) * y + (view[8] ?? 0) * z + (view[12] ?? 0);
    const vy = (view[1] ?? 0) * x + (view[5] ?? 0) * y + (view[9] ?? 0) * z + (view[13] ?? 0);
    const vz = (view[2] ?? 0) * x + (view[6] ?? 0) * y + (view[10] ?? 0) * z + (view[14] ?? 0);
    const depth = -vz;
    viewX[light] = vx;
    viewY[light] = vy;
    viewZ[light] = depth;

    /* Entirely behind the camera, so no cluster can reach it. */
    if (depth + radius <= 0) continue;

    /*
     * **A spot is binned by its cone as well as its sphere.** A 10° spot reaching thirty metres
     * touches every froxel its sphere does and lights a sliver of them, and a stage rigged with
     * hundreds of such fixtures put every one of them in nearly every froxel near the floor: 313
     * lights cost 11.7 ms of a 1600x900 frame. The cone is tested against each froxel's bounding
     * sphere in view space, which is conservative, by the construction `coneBoxGap` describes.
     */
    const cosOuter = lights.coneCos?.[light * 2 + 1] ?? POINT_LIGHT_COS_OUTER;
    const directions = lights.directions;
    let coneCos = POINT_LIGHT_COS_OUTER;
    let coneSin = 0;
    let axisX = 0;
    let axisY = 0;
    let axisZ = 0;
    if (!area && directions !== undefined && cosOuter > -1) {
      const dx = directions[light * 3] ?? 0;
      const dy = directions[light * 3 + 1] ?? 0;
      const dz = directions[light * 3 + 2] ?? 0;
      const ax = (view[0] ?? 0) * dx + (view[4] ?? 0) * dy + (view[8] ?? 0) * dz;
      const ay = (view[1] ?? 0) * dx + (view[5] ?? 0) * dy + (view[9] ?? 0) * dz;
      const az = -((view[2] ?? 0) * dx + (view[6] ?? 0) * dy + (view[10] ?? 0) * dz);
      const length = Math.sqrt(ax * ax + ay * ay + az * az);
      /* The shader measures the cone against the direction as given, so a long one is a wider
         cone: `dot(L, d) >= c` is `dot(L, d / |d|) >= c / |d|`. */
      if (length > 1e-6 && cosOuter / length > -1) {
        coneCos = cosOuter / length;
        coneSin = Math.sqrt(Math.max(0, 1 - coneCos * coneCos));
        axisX = ax / length;
        axisY = ay / length;
        axisZ = az / length;
      }
    }
    const spot = coneCos > -1;

    /*
     * The slices the sphere could possibly touch. The tiles are derived per slice, below.
     *
     * **Two versions of this were wrong before the conformance script settled it**, and both were
     * wrong in the same direction: they skipped clusters the exact test would have accepted, so
     * WebGL2 simply lacked lights that WebGPU had. Recorded because the reasoning is seductive.
     *
     * The first projected the sphere at its *nearest* depth, on the argument that a light subtends
     * its largest angle there. That holds for a light straddling the view axis and fails beside
     * it: dividing by the smallest half-height magnifies both endpoints *away* from the centre, so
     * an off-axis interval slides off screen and clamps to one edge tile. A light 8.9 m below the
     * axis at 8.2 m depth with an 8 m radius spanned NDC -58 to -3 there, against -1.8 to -0.09 at
     * the far end of its own extent.
     *
     * The second took the extremes across the sphere's own depth range, which fixed that case and
     * not the next one: **a froxel's box spans its slice's depth range, not the sphere's**, and a
     * slice reaching past the sphere is wider in world x than anything the sphere's extent
     * describes.
     *
     * So the tile box is derived from the slice, inside the loop, by inverting exactly the bounds
     * `clusterViewBounds` builds. It is tight and it is conservative by construction rather than
     * by an argument, which is what the two attempts above were.
     */
    const kLo = sliceOfViewDepth(depth - radius, near, far);
    const kHi = sliceOfViewDepth(depth + radius, near, far);
    const xLo = vx - radius;
    const xHi = vx + radius;
    const yLo = vy - radius;
    const yHi = vy + radius;

    const radiusSq = radius * radius;
    for (let k = kLo; k <= kHi; k++) {
      /* The same two depths `clusterViewBounds` builds this slice's box from. */
      const zNear = sliceDepths[k] ?? 0;
      const zFar = sliceDepths[k + 1] ?? 0;
      const halfHNear = zNear * tanHalfFovY;
      const halfHFar = zFar * tanHalfFovY;
      const halfWNear = halfHNear * aspect;
      const halfWFar = halfHFar * aspect;
      const iLo = tileOf(
        Math.min(xLo / halfWNear, xLo / halfWFar, xHi / halfWNear, xHi / halfWFar),
        CLUSTER_X,
      );
      const iHi = tileOf(
        Math.max(xLo / halfWNear, xLo / halfWFar, xHi / halfWNear, xHi / halfWFar),
        CLUSTER_X,
      );
      const jLo = tileOf(
        Math.min(yLo / halfHNear, yLo / halfHFar, yHi / halfHNear, yHi / halfHFar),
        CLUSTER_Y,
      );
      const jHi = tileOf(
        Math.max(yLo / halfHNear, yLo / halfHFar, yHi / halfHNear, yHi / halfHFar),
        CLUSTER_Y,
      );
      sliceDepth[0] = zNear;
      sliceDepth[1] = zFar;
      const dz =
        depth < (sliceDepth[0] as number)
          ? (sliceDepth[0] as number) - depth
          : depth > (sliceDepth[1] as number)
            ? depth - (sliceDepth[1] as number)
            : 0;
      const dzSq = dz * dz;
      if (dzSq > radiusSq) continue;
      for (let i = iLo; i <= iHi; i++) {
        const lo = -1 + (2 * i) / CLUSTER_X;
        const hi = -1 + (2 * (i + 1)) / CLUSTER_X;
        tileLowX[i] = Math.min(lo * halfWNear, lo * halfWFar, hi * halfWNear, hi * halfWFar);
        tileHighX[i] = Math.max(lo * halfWNear, lo * halfWFar, hi * halfWNear, hi * halfWFar);
        const low = tileLowX[i] as number;
        const high = tileHighX[i] as number;
        const dx = vx < low ? low - vx : vx > high ? vx - high : 0;
        offX[i] = dx * dx;
      }
      if (k < (span[0] as number)) span[0] = k;
      if (k > (span[1] as number)) span[1] = k;
      for (let j = jLo; j <= jHi; j++) {
        const lo = -1 + (2 * j) / CLUSTER_Y;
        const hi = -1 + (2 * (j + 1)) / CLUSTER_Y;
        tileLowY[j] = Math.min(lo * halfHNear, lo * halfHFar, hi * halfHNear, hi * halfHFar);
        tileHighY[j] = Math.max(lo * halfHNear, lo * halfHFar, hi * halfHNear, hi * halfHFar);
        const low = tileLowY[j] as number;
        const high = tileHighY[j] as number;
        const dy = vy < low ? low - vy : vy > high ? vy - high : 0;
        const dySq = dy * dy;
        if (dySq + dzSq > radiusSq) continue;
        const row = j * CLUSTER_X + k * CLUSTER_X * CLUSTER_Y;
        for (let i = iLo; i <= iHi; i++) {
          if ((offX[i] as number) + dySq + dzSq > radiusSq) continue;
          if (spot) {
            boxOf(i, j);
            if (coneBoxGap(vx, vy, depth, axisX, axisY, axisZ, coneCos, coneSin, bounds) > 0) {
              continue;
            }
          }
          insert(table, i, j, i + row, light);
        }
      }
    }
  }
}

/** The box of one tile of the slice being binned, out of the intervals it is made of. */
function boxOf(i: number, j: number): void {
  bounds[0] = tileLowX[i] as number;
  bounds[1] = tileLowY[j] as number;
  bounds[2] = sliceDepth[0] as number;
  bounds[3] = tileHighX[i] as number;
  bounds[4] = tileHighY[j] as number;
  bounds[5] = sliceDepth[1] as number;
}

/**
 * A renderer's froxel table and what it was last built from, so a frame like the last one builds and
 * uploads nothing. See `refreshLightClusters`.
 */
export interface LightClusters {
  readonly table: Uint32Array;
  /** The records as they were last written, to tell what changed of them. */
  readonly records: Uint32Array;
  /** The view and the frustum, then how many lights. */
  readonly seen: Float64Array;
  /** The slices with a light in them. */
  readonly span: SliceSpan;
  /** Texture rows to upload, as `[first, last]`, of records and then of froxels; none where empty. */
  readonly recordRows: Int32Array;
  readonly clusterRows: Int32Array;
  count: number;
}

export function createLightClusters(): LightClusters {
  return {
    table: createClusterTable(),
    records: new Uint32Array(LIGHT_REGION_TEXELS * 4),
    seen: new Float64Array(21).fill(Number.NaN),
    span: Int32Array.of(CLUSTER_Z, -1),
    recordRows: Int32Array.of(0, -1),
    clusterRows: Int32Array.of(0, -1),
    count: 0,
  };
}

/** This frame's view and frustum, beside `LightClusters.seen`. */
const viewNow = new Float64Array(21);
const SLICE_TEXELS = CLUSTER_X * CLUSTER_Y * CLUSTER_TEXELS;
const CLUSTER_ROW = LIGHT_REGION_TEXELS / TABLE_WIDTH;

/**
 * Bring the table up to this frame, doing only what changed, and say which rows of it to upload.
 *
 * **Most frames change less than all of it.** A lamp that flickers changes its colour, which is in its
 * record and in no froxel's list; a world seen from a camera that stands still changes nothing. So the
 * records are written and compared, the froxels are binned again only when something they are binned by
 * moved — a light's place, its reach, its cone, the camera — and only the slices that hold a light now
 * or held one before are cleared and sent. At 256 lights that is 0.4 ms of a WebGL2 frame a still scene
 * does not spend.
 */
export function refreshLightClusters(
  held: LightClusters,
  lights: ClusterLightSet,
  view: Float32Array,
  near: number,
  far: number,
  tanHalfFovY: number,
  aspect: number,
  shadowSlots: number,
): void {
  const { table, records, seen, span, recordRows, clusterRows } = held;
  const count = writeLightRecords(lights, shadowSlots, table);
  viewNow.set(view);
  viewNow[16] = near;
  viewNow[17] = far;
  viewNow[18] = tanHalfFovY;
  viewNow[19] = aspect;
  viewNow[20] = count * (MAX_CLUSTERED_LIGHTS + 1) + lights.count;
  let moved = false;
  for (let k = 0; k < viewNow.length; k++) {
    if (seen[k] === viewNow[k]) continue;
    seen[k] = viewNow[k] as number;
    moved = true;
  }

  recordRows[0] = 0;
  recordRows[1] = -1;
  clusterRows[0] = 0;
  clusterRows[1] = -1;
  let last = -1;
  for (let light = 0; light < count; light++) {
    const base = lightBase(light);
    for (let field = 0; field < LIGHT_TEXELS * 4; field++) {
      const value = table[base + field] as number;
      if (records[base + field] === value) continue;
      records[base + field] = value;
      last = light;
      if (BINNED_BY[field] === 1) moved = true;
    }
  }
  if (last >= 0) recordRows[1] = Math.floor((lightBase(last) / 4 + LIGHT_TEXELS - 1) / TABLE_WIDTH);
  held.count = count;
  if (!moved) return;

  const firstBefore = span[0] as number;
  const lastBefore = span[1] as number;
  if (lastBefore >= firstBefore) {
    const from = (LIGHT_REGION_TEXELS + firstBefore * SLICE_TEXELS) * 4;
    table.fill(0, from, (LIGHT_REGION_TEXELS + (lastBefore + 1) * SLICE_TEXELS) * 4);
  }
  binLights(lights, view, near, far, tanHalfFovY, aspect, table, span);
  const first = Math.min(firstBefore, span[0] as number);
  const final = Math.max(lastBefore, span[1] as number);
  if (final < first) return;
  clusterRows[0] = CLUSTER_ROW + Math.floor((first * SLICE_TEXELS) / TABLE_WIDTH);
  clusterRows[1] = CLUSTER_ROW + Math.ceil(((final + 1) * SLICE_TEXELS) / TABLE_WIDTH) - 1;
}

/** Which of a record's fields decide the froxels a light is put in: place, reach, aim and cone. */
const BINNED_BY = ((): Uint8Array => {
  const by = new Uint8Array(LIGHT_TEXELS * 4);
  for (const field of [
    LIGHT_RECORD.positionX,
    LIGHT_RECORD.positionY,
    LIGHT_RECORD.positionZ,
    LIGHT_RECORD.radius,
    LIGHT_RECORD.directionX,
    LIGHT_RECORD.directionY,
    LIGHT_RECORD.directionZ,
    LIGHT_RECORD.cosInner,
    LIGHT_RECORD.cosOuter,
  ]) {
    by[field] = 1;
  }
  return by;
})();

/**
 * How far a froxel lies outside a spot's cone, in metres, or a negative number where the cone
 * reaches it: positive is a froxel the light cannot shade. Everything in view space with depth
 * positive, as the binner holds it; `axis` is unit length and `cosA`, `sinA` are the outer cone's.
 *
 * **The froxel's bounding sphere against the infinite cone**, after Wronski's cone test for
 * clustered spots. With `V` from the apex to the sphere's centre at an angle `θ` from the axis and
 * `A` the cone's half-angle, the centre's distance from the cone is `|V| sin(θ − A)` — which is
 * `cosA |V⊥| − (V·axis) sinA` — while `θ − A` is under a right angle, and `|V|` past it, where the
 * nearest point of the cone is its apex. Inside the cone it is negative. So the gap is exact for
 * the sphere, and the sphere holds the froxel: the test can only keep a light, never drop one the
 * shader would draw. The apex case is what drops a froxel behind a spot whose sphere reaches it,
 * which the formula alone underestimates.
 *
 * **What it gives up** is tightness at the near end of the frustum, where a froxel is a long thin
 * box whose sphere is much larger than it: a spot grazing such a froxel is kept. **What would make
 * it wrong** is a profile showing those near froxels hold the cost; testing the box's corners is
 * the tight version, at eight dot products a pair.
 *
 * Exported so the conformance page can tell a disagreement at the cone's edge from a real one; the
 * GPU binner writes the same arithmetic in WGSL.
 */
export function coneBoxGap(
  px: number,
  py: number,
  pz: number,
  axisX: number,
  axisY: number,
  axisZ: number,
  cosA: number,
  sinA: number,
  box: Float32Array,
): number {
  const b0 = box[0] ?? 0;
  const b1 = box[1] ?? 0;
  const b2 = box[2] ?? 0;
  const b3 = box[3] ?? 0;
  const b4 = box[4] ?? 0;
  const b5 = box[5] ?? 0;
  const ex = (b3 - b0) * 0.5;
  const ey = (b4 - b1) * 0.5;
  const ez = (b5 - b2) * 0.5;
  const vx = (b0 + b3) * 0.5 - px;
  const vy = (b1 + b4) * 0.5 - py;
  const vz = (b2 + b5) * 0.5 - pz;
  const along = vx * axisX + vy * axisY + vz * axisZ;
  const lengthSq = vx * vx + vy * vy + vz * vz;
  const across = Math.sqrt(Math.max(lengthSq - along * along, 0));
  const reach = Math.sqrt(lengthSq);
  const distance = along < -sinA * reach ? reach : cosA * across - along * sinA;
  return distance - Math.sqrt(ex * ex + ey * ey + ez * ez);
}

/** An NDC coordinate to a tile index, clamped. */
function tileOf(ndc: number, tiles: number): number {
  const tile = Math.floor((ndc + 1) * 0.5 * tiles);
  return tile < 0 ? 0 : tile > tiles - 1 ? tiles - 1 : tile;
}

/**
 * Each member's squared distance from its cluster's centre, slot for slot with the table, for the
 * frame being binned. Allocated on the first binning, so a consumer that never clusters pays nothing.
 *
 * **Measured rather than assumed rare.** The overflow rule used to recompute the cluster's box and
 * all sixteen members' distances on every insert into a full cluster, on the argument that full
 * clusters are rare. Three hundred candles within a few metres of the camera fill 2,152 of the
 * 3,456, and the binning spent 47 ms a frame there. Each distance is the same number whenever it is
 * computed, so it is computed once, at the insert that placed the member.
 */
let memberDistance: Float64Array | null = null;
/** A full cluster's farthest member, and the slot it is in. See `findFarthest`. */
let farthest: Float64Array | null = null;
let farthestSlot: Uint8Array | null = null;

/**
 * Put a light into a cluster, applying the overflow rule. `i` and `j` are its tile in the slice being
 * binned, whose box the light was just tested against.
 *
 * Lights arrive in increasing index, so appending one leaves the list sorted.
 */
function insert(table: Uint32Array, i: number, j: number, cluster: number, light: number): void {
  const base = clusterBase(cluster);
  const count = table[base] as number;
  if (count < MAX_LIGHTS_PER_CLUSTER) {
    table[base + 4 + count] = light;
    table[base] = count + 1;
    if (count + 1 === MAX_LIGHTS_PER_CLUSTER) measureMembers(table, base, i, j, cluster);
    return;
  }

  /* Full. Drop the farthest member if this one is nearer, measured from the cluster's own centre. */
  boxOf(i, j);
  const mine = fromCentre(light);
  if (!(((farthest as Float64Array)[cluster] as number) > mine)) return;
  const distances = memberDistance as Float64Array;
  const at = cluster * MAX_LIGHTS_PER_CLUSTER;
  /* Out of its slot, the rest moved down over it, and this one last, which is where its index puts it:
     lights arrive in order, so the list stays sorted without being sorted. */
  for (
    let n = (farthestSlot as Uint8Array)[cluster] as number;
    n < MAX_LIGHTS_PER_CLUSTER - 1;
    n++
  ) {
    table[base + 4 + n] = table[base + 5 + n] as number;
    distances[at + n] = distances[at + n + 1] as number;
  }
  table[base + 4 + MAX_LIGHTS_PER_CLUSTER - 1] = light;
  distances[at + MAX_LIGHTS_PER_CLUSTER - 1] = mine;
  findFarthest(distances, at, cluster);
}

/**
 * Note which member of a full cluster is farthest, the first of them where two are as far. Kept rather
 * than looked for at each insert: past the first few, most lights offered to a full cluster are farther
 * than all it holds, and one comparison says so.
 */
function findFarthest(distances: Float64Array, at: number, cluster: number): void {
  let worst = -1;
  let slot = 0;
  for (let n = 0; n < MAX_LIGHTS_PER_CLUSTER; n++) {
    const d = distances[at + n] as number;
    if (d > worst) {
      worst = d;
      slot = n;
    }
  }
  (farthest as Float64Array)[cluster] = worst;
  (farthestSlot as Uint8Array)[cluster] = slot;
}

/**
 * A cluster's members' distances, taken once when it fills. Only a full one ever reads them, and two
 * megabytes written an insert at a time were most of what an insert cost.
 */
function measureMembers(
  table: Uint32Array,
  base: number,
  i: number,
  j: number,
  cluster: number,
): void {
  const distances = (memberDistance ??= new Float64Array(CLUSTER_COUNT * MAX_LIGHTS_PER_CLUSTER));
  const at = cluster * MAX_LIGHTS_PER_CLUSTER;
  boxOf(i, j);
  for (let n = 0; n < MAX_LIGHTS_PER_CLUSTER; n++) {
    distances[at + n] = fromCentre(table[base + 4 + n] as number);
  }
  farthest ??= new Float64Array(CLUSTER_COUNT);
  farthestSlot ??= new Uint8Array(CLUSTER_COUNT);
  findFarthest(distances, at, cluster);
}

/** A light's squared distance from the middle of `bounds`. */
function fromCentre(light: number): number {
  return centreDistanceSq(
    light,
    ((bounds[0] as number) + (bounds[3] as number)) * 0.5,
    ((bounds[1] as number) + (bounds[4] as number)) * 0.5,
    ((bounds[2] as number) + (bounds[5] as number)) * 0.5,
  );
}

function centreDistanceSq(light: number, cx: number, cy: number, cz: number): number {
  const dx = (viewX[light] ?? 0) - cx;
  const dy = (viewY[light] ?? 0) - cy;
  const dz = (viewZ[light] ?? 0) - cz;
  return dx * dx + dy * dy + dz * dz;
}

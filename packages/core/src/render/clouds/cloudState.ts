/**
 * What a sky's clouds are, as the numbers their shaders read. No graphics API in sight, so both backends upload
 * the same ones, by name.
 */
import type { Vec3 } from '../../math/color.ts';
import type { Camera } from '../camera.ts';
import { massMap, type CloudMass, type MassMap } from './cloudMasses.ts';

/** A layer of cloud, by its heights in metres. */
export interface CloudLayer {
  /** Where its flat foot is: some 1,000 m for a summer's heaps, 300 for a grey day. */
  readonly base: number;
  /** The highest top any of it reaches. */
  readonly top: number;
  /** How much of the sky it covers, 0 to 1. */
  readonly cover: number;
  /** `'heaps'`, each on its own and domed, or a `'sheet'` broken into cells. Heaps unless stated. */
  readonly kind?: 'heaps' | 'sheet';
  /** How thick it is, 1 unless stated: less lets more light through. */
  readonly density?: number;
  /** How large its billows are, 1 unless stated. A shallow layer looks best with smaller ones. */
  readonly size?: number;
}

/** What a sky holds. Give it to `Clouds.set` when it changes, and not each frame. */
export interface CloudCover {
  /** Two at the most. */
  readonly layers?: readonly CloudLayer[];
  /** Clouds put by hand. */
  readonly masses?: readonly CloudMass[];
  /** Which way their heads spread, `[x, z]`. `[1, 0]` unless stated. */
  readonly lean?: readonly [number, number];
  /** How far one sees before the air hides two thirds of a cloud, in metres. 60,000 unless stated. */
  readonly visibility?: number;
}

/** The light on them and how far they have moved, for one frame. `resolveSkylight` gives all of the light. */
export interface CloudFrame {
  /** From the ground to the sun, or to the moon at night. */
  sunDir: ArrayLike<number>;
  /** Its light up there: `Skylight.cloudSun`. */
  sun: ArrayLike<number>;
  /** What the sky lays on them from above, and the ground from below. */
  sky: ArrayLike<number>;
  ground: ArrayLike<number>;
  /** How far the wind has carried them, in metres. Accumulate the same wind everything else answers to. */
  driftX: number;
  driftZ: number;
  /** Seconds on the caller's clock, by which they billow. Held, they hold still. */
  time: number;
}

/** What every noise the shaders read divides: past it the sky repeats. */
const PERIOD = 192_000;
const wrap = (value: number): number => ((value % PERIOD) + PERIOD) % PERIOD;
/** None of it: a threshold no noise reaches. */
const NONE = 2;
/** What a metre of cloud takes of light at a density of 1: some twenty metres to lose most of it. */
const HEAP_TAKES = 0.05;
const SHEET_TAKES = 0.035;
const MASS_TAKES = 0.03;

export type CloudValues = Readonly<Record<CloudValue, Float32Array>>;
export type CloudValue =
  | 'uLayer'
  | 'uLayerLook'
  | 'uMassPlan'
  | 'uMassHeights'
  | 'uDrift'
  | 'uLean'
  | 'uHeights'
  | 'uShadowPlan'
  | 'uStride'
  | 'uReach'
  | 'uSunDir'
  | 'uSunColor'
  | 'uSkyColor'
  | 'uGroundColor'
  | 'uEye'
  | 'uAcross'
  | 'uUpward'
  | 'uAhead'
  | 'uDepth'
  | 'uFlip'
  | 'uFar'
  | 'uPictureSize';

const floats = (count: number): Float32Array => new Float32Array(count);

export function createCloudValues(): CloudValues {
  return {
    uLayer: floats(8).fill(NONE),
    uLayerLook: floats(8),
    uMassPlan: floats(4),
    uMassHeights: floats(4),
    uDrift: floats(4),
    uLean: floats(2),
    uHeights: floats(2),
    uShadowPlan: floats(4),
    uStride: floats(2),
    uReach: floats(3),
    uSunDir: floats(3),
    uSunColor: floats(3),
    uSkyColor: floats(3),
    uGroundColor: floats(3),
    uEye: floats(3),
    uAcross: floats(3),
    uUpward: floats(3),
    uAhead: floats(3),
    uDepth: floats(3),
    uFlip: floats(1),
    uFar: floats(1),
    uPictureSize: floats(4),
  };
}

/**
 * How much of the plan to draw for a sky that comes out `cover` covered, since the noise carves some of it away
 * again. Measured from straight above over the whole range (`scripts/clouds-check.mjs` holds it there): one curve
 * does for heaps and for a sheet.
 */
function planned(cover: number): number {
  if (cover < 0.065) return Math.sqrt(cover / 1.75);
  /* The last third takes more, since the holes left in a nearly closed sky are the hardest to fill. */
  const closing = Math.max((cover - 0.65) / 0.35, 0);
  return cover + 0.128 + 0.14 * closing * closing;
}

/** Write what `cover` is, and answer the map of its masses. Any cloud at all leaves `uHeights` in order. */
export function writeCover(cover: CloudCover, values: CloudValues): MassMap | null {
  const layers = cover.layers ?? [];
  if (layers.length > 2) {
    throw new Error(`clouds: ${layers.length} layers, and two is the most one sky has`);
  }
  let [low, high] = [Infinity, -Infinity];
  for (let i = 0; i < 2; i++) {
    const layer = layers[i];
    if (layer === undefined || layer.cover <= 0 || !(layer.top > layer.base)) {
      values.uLayer.fill(NONE, i * 4, i * 4 + 4);
      continue;
    }
    const sheet = layer.kind === 'sheet';
    const cover = Math.min(layer.cover, 1);
    values.uLayer.set([layer.base, layer.top, 1 - planned(cover), sheet ? 1 : 0], i * 4);
    const takes = (layer.density ?? 1) * (sheet ? SHEET_TAKES : HEAP_TAKES);
    const size = Math.min(Math.max(layer.size ?? 1, 0.25), 4);
    /* By quarters, so that what is wrapped at the period still repeats within it. */
    const fine = Math.max(Math.round(4 / size) / 4, 0.25);
    /* Thicker here and thinner there, but not where there is nothing to thin or no room to thicken. */
    const uneven = sheet ? 0 : 1.4 * cover * (1 - cover);
    values.uLayerLook.set([takes, fine, uneven, 0.85 + 0.15 * cover * cover], i * 4);
    low = Math.min(low, layer.base);
    high = Math.max(high, layer.top);
  }
  const [lx, lz] = cover.lean ?? [1, 0];
  const long = Math.hypot(lx, lz) || 1;
  const lean: [number, number] = [lx / long, lz / long];
  values.uLean.set(lean);
  const map = massMap(cover.masses ?? [], lean);
  values.uMassHeights.fill(0);
  if (map !== null) {
    values.uMassPlan.set([map.x, map.z, 1 / map.spanX, 1 / map.spanZ]);
    values.uMassHeights.set([map.base, map.top, (map.top - map.base) * 0.45, MASS_TAKES]);
    low = Math.min(low, map.base);
    high = Math.max(high, map.top);
  }
  values.uHeights.set(high > low ? [low, high] : [0, 0]);
  values.uReach[1] = 1 / Math.max(cover.visibility ?? 60_000, 1);
  /* Past five of them there is nothing left to see. */
  values.uReach[0] = 5 * Math.max(cover.visibility ?? 60_000, 1);
  return map;
}

/** Write one frame's light and drift. */
export function writeFrame(frame: CloudFrame, values: CloudValues): void {
  values.uSunDir.set(frame.sunDir);
  values.uSunColor.set(frame.sun);
  values.uSkyColor.set(frame.sky);
  values.uGroundColor.set(frame.ground);
  values.uDrift[0] = wrap(-frame.driftX);
  values.uDrift[1] = wrap(-frame.driftZ);
  /* A metre a second, wrapped where the noise it moves through repeats. */
  values.uDrift[2] = wrap(frame.time);
}

/**
 * Write the camera's lines of sight, for a picture `height` pixels tall: its own axes with the projection's scales
 * in them, so nothing large is subtracted from anything large and no line wavers as it moves.
 */
export function writeView(camera: Camera, height: number, values: CloudValues): void {
  const { view, projection } = camera;
  const across = 1 / (projection[0] as number);
  const upward = 1 / (projection[5] as number);
  const asideX = (projection[8] as number) * across;
  const asideY = (projection[9] as number) * upward;
  for (let c = 0; c < 3; c++) {
    const right = view[c * 4] as number;
    const up = view[c * 4 + 1] as number;
    values.uEye[c] = camera.position[c] as number;
    values.uAcross[c] = right * across;
    values.uUpward[c] = up * upward;
    values.uAhead[c] = -(view[c * 4 + 2] as number) + right * asideX + up * asideY;
  }
  values.uReach[2] = (2 * upward) / Math.max(height, 1);
  values.uFar[0] = camera.far;
}

/**
 * Write what turns the frame's depth into how far ahead it is, and back: `depth = x + y / ahead`, from the
 * projection as the device takes it. `halved` is for a context whose depth still runs from -1 to 1.
 */
export function writeDepth(
  camera: Camera,
  correction: ArrayLike<number>,
  halved: boolean,
  values: CloudValues,
): void {
  const { projection } = camera;
  /* The third row of `correction * projection`, at its third and fourth columns. */
  const row = (column: number): number =>
    (correction[2] as number) * (projection[column] as number) +
    (correction[6] as number) * (projection[column + 1] as number) +
    (correction[10] as number) * (projection[column + 2] as number) +
    (correction[14] as number) * (projection[column + 3] as number);
  const scale = halved ? 0.5 : 1;
  values.uDepth[0] = -row(8) * scale + (halved ? 0.5 : 0);
  values.uDepth[1] = row(12) * scale;
}

export type { CloudMass, MassMap, Vec3 };

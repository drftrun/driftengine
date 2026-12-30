import type { Vec3 } from '../math/color.ts';
import type { GroundSurface } from '../physics/ribbonSurface.ts';
import type { ReadonlyMat4 } from 'gl-matrix';
import type { Camera } from './camera.ts';
import type { RendererApi } from './backend/api.ts';
import { COVER_SIDE, CoverGrid } from './coverGrid.ts';
import { computeLightMatrix } from './lightMatrix.ts';
import {
  FALLING_BLOWS,
  FALLING_CLASSES,
  FALLING_HAIL,
  FALLING_RAIN,
  FALLING_SNOW,
} from './shaders/falling.ts';
import type { ShadowCasters } from './shadowCasters.ts';

/**
 * Rain, snow and hail: what is falling, how much and how, and where it cannot.
 *
 * The card places every drop (`shaders/falling.ts`). What is here is what it is told, a few numbers a frame: how far each
 * size has fallen and been blown since it began, which way the eye goes, and what is over the ground.
 *
 * **Every number may be changed at any time**, from one frame to the next: nothing is made again for one, and nothing that is
 * in the air jumps for it. How hard it rains is `amount`, and the rest is what kind of rain it is.
 *
 * **Seen by one viewer after another it is the same rain.** A drop's place is worked out from its number and the seconds
 * handed to `update`, with no clock and no chance, so a replay and a picture held still have the same one.
 */
/** What falls. */
export type PrecipitationKind = 'rain' | 'snow' | 'hail';

/** Everything about what falls that can be said while it does. `PRECIPITATION` has what each kind is by itself. */
export interface PrecipitationLook {
  /** How hard it falls, 0 to 1: how many of `count` there are. Rain also gets larger with it, as it does. */
  amount: number;
  /** How many there are at the most, within `radiusM`. */
  count: number;
  /** How far across a drop, a flake or a stone is, in metres: the middle one, others being half as large again or smaller. */
  sizeM: number;
  /** How fast it comes down, metres a second. Rain is about 9, drizzle 3, snow 1, hail 14. */
  speedMps: number;
  /** How long a shutter is open, in seconds: how long a streak is. 0.01 is a frozen dash and 0.06 is a curtain. */
  shutterSec: number;
  /** How solid one is, 0 to 1. */
  opacity: number;
  /** A colour it is tinted. It is lit by the scene, so white is right for all but what is no water. */
  colour: Readonly<Vec3>;
  /** How far a flake goes from side to side, in metres, and how often in a second. */
  swayM: number;
  swayHz: number;
  /** How much of a light behind it shines through it towards the eye: what makes rain in front of a lamp glitter. */
  shine: number;
  /** How far away it is still drawn, and how far above and below the eye. */
  radiusM: number;
  heightM: number;
  /** Nearer than this one fades out: it would be a blur across the lens. */
  clearM: number;
  /** How many splashes there are where it lands, 0 to 1, how large one is in metres, and how far away they are drawn. */
  splashes: number;
  splashSizeM: number;
  splashRadiusM: number;
}

/** What each kind is unless told otherwise. */
export const PRECIPITATION: Readonly<Record<PrecipitationKind, Readonly<PrecipitationLook>>> = {
  rain: {
    amount: 1,
    count: 16000,
    sizeM: 0.0044,
    speedMps: 9,
    shutterSec: 0.032,
    opacity: 0.55,
    colour: [1, 1, 1],
    swayM: 0,
    swayHz: 0,
    shine: 2.4,
    radiusM: 26,
    heightM: 13,
    clearM: 0.9,
    splashes: 1,
    splashSizeM: 0.07,
    splashRadiusM: 11,
  },
  snow: {
    amount: 1,
    count: 24000,
    sizeM: 0.014,
    speedMps: 1.1,
    shutterSec: 0.014,
    opacity: 0.95,
    colour: [1, 1, 1],
    swayM: 0.16,
    swayHz: 0.3,
    shine: 0.8,
    radiusM: 24,
    heightM: 11,
    clearM: 0.5,
    splashes: 0,
    splashSizeM: 0.03,
    splashRadiusM: 8,
  },
  hail: {
    amount: 1,
    count: 2200,
    sizeM: 0.011,
    speedMps: 15,
    shutterSec: 0.008,
    opacity: 1,
    colour: [1, 1, 1],
    swayM: 0,
    swayHz: 0,
    shine: 0.5,
    radiusM: 18,
    heightM: 11,
    clearM: 0.6,
    splashes: 0.7,
    splashSizeM: 0.13,
    splashRadiusM: 10,
  },
};

const KIND_CODE: Readonly<Record<PrecipitationKind, number>> = {
  rain: FALLING_RAIN,
  snow: FALLING_SNOW,
  hail: FALLING_HAIL,
};
/** How large each of four is beside the middle one, and how fast it falls: larger falls faster, by what is measured of each. */
const SIZES: Readonly<Record<PrecipitationKind, readonly number[]>> = {
  rain: [0.65, 0.9, 1.15, 1.6],
  snow: [0.55, 0.85, 1.15, 1.75],
  hail: [0.6, 0.9, 1.15, 1.5],
};
const SPEEDS: Readonly<Record<PrecipitationKind, readonly number[]>> = {
  rain: [0.82, 0.95, 1.06, 1.18],
  snow: [0.72, 0.92, 1.1, 1.32],
  hail: [0.85, 0.96, 1.06, 1.16],
};
/** How many splashes there are at the most, all kinds alike: some seven to a square metre of the nearest ground. */
const MOST_SPLASHES = 1600;
/** An eye that goes faster than this was put somewhere else, and leaves no streaks for it. */
const FASTEST_EYE = 70;
/** After so many seconds the clock begins again: a sway is a sine of it, and a long count loses its last places. */
const CLOCK_SEC = 4096;
/** For how long, in seconds, what is sheltered is right before it is looked at again, and what brings that forward. */
const SHELTER_SEC = 2;
/** How far to one side it is taken to fall for every metre down. */
const STEEPEST = 0.32;
const SHELTER_TURN = Math.cos((4 * Math.PI) / 180);

/** What a backend uploads, by the name of the uniform it is. Filled in place by `resolveFalling`. */
export interface FallingNumbers {
  readonly falls: Readonly<Record<string, Float32Array>>;
  readonly lands: Readonly<Record<string, Float32Array>>;
  /** Of what both programs read. */
  readonly both: Readonly<Record<string, Float32Array>>;
  pieces: number;
  splashes: number;
}

/** What a renderer keeps of the last `'shelter'` pass: see `beginShadowPass`. */
export interface Shelter {
  readonly matrix: Float32Array;
  /** Its layer in the sun's array, or -1 while nothing was drawn into one. */
  layer: number;
  /** Texels across. */
  side: number;
}

export function createShelter(): Shelter {
  return { matrix: new Float32Array(16), layer: -1, side: 1 };
}

/** `uShelter`: the layer, texels across, metres deep and metres wide, the last two read off the matrix. */
export function resolveShelter(shelter: Shelter, out: Float32Array): void {
  const m = shelter.matrix;
  out[0] = shelter.layer;
  out[1] = shelter.side;
  out[2] = 2 / Math.max(Math.hypot(m[2] as number, m[6] as number, m[10] as number), 1e-9);
  out[3] = 2 / Math.max(Math.hypot(m[0] as number, m[4] as number, m[8] as number), 1e-9);
}

export function createFallingNumbers(): FallingNumbers {
  return {
    falls: {
      uEyeMoves: new Float32Array(3),
      uBox: new Float32Array(4),
      uPiece: new Float32Array(4),
      uSight: new Float32Array(4),
      uGone: new Float32Array(FALLING_CLASSES * 4),
      uSizes: new Float32Array(4),
      uCarries: new Float32Array(3),
      uBlows: new Float32Array(FALLING_BLOWS * 4),
      uBlowPush: new Float32Array(FALLING_BLOWS),
      uBlowGoes: new Float32Array(FALLING_BLOWS),
    },
    lands: {
      uSplash: new Float32Array(4),
      uSplashAt: new Float32Array(4),
      uSplashSolid: new Float32Array(1),
    },
    both: {
      uTint: new Float32Array(4),
      uCoverAt: new Float32Array(4),
      uShelterMatrix: new Float32Array(16),
      uShelter: new Float32Array([-1, 1, 1, 1]),
      uFallsTo: new Float32Array(3),
    },
    pieces: 0,
    splashes: 0,
  };
}

/** How a blow parts what falls: see `Precipitation.blow`. */
export interface BlowOptions {
  /** How far it reaches, in metres: 2 where absent. */
  readonly radiusM?: number;
  /** How far it pushes what is right beside it: 0.8 where absent. */
  readonly pushM?: number;
  /** How long until all of it falls as before: 0.9 where absent. */
  readonly seconds?: number;
}

/** What a `Precipitation` is made with: a kind, where it lands, and whatever of its look is not the kind's own. */
export interface PrecipitationOptions extends Partial<PrecipitationLook> {
  kind?: PrecipitationKind;
  /**
   * The game's own ground, for what it lands on and the roofs it does not fall through, where there is no `shelter` to draw:
   * the first thing in each column. `shelter` is finer, and is asked first where both are given.
   */
  ground?: GroundSurface;
  /** The height it lands at where there is neither, for the splashes. None are drawn without one of the three. */
  groundY?: number;
}

/**
 * Rain, snow or hail around whoever looks, for `drawPrecipitation` to draw.
 *
 * Move it on with `update` once a frame, say how hard it falls with `setAmount` and anything else with `set`, and let it look for
 * roofs with `shelter`. The card places every piece, so it costs the same whatever its `count` is to the processor: nothing.
 */
export class Precipitation {
  /** What it is told, all of it: `set` changes it. */
  readonly look: Readonly<PrecipitationLook>;
  private asked: Partial<PrecipitationLook>;
  private kindNow: PrecipitationKind;
  groundY: number | null;
  /** The heights of a `ground`, or null without one. */
  readonly cover: CoverGrid | null;

  private readonly gone = new Float64Array(FALLING_CLASSES * 3);
  private clock = 0;
  private readonly wind: [number, number] = [0, 0];
  /** Which way it falls, its gusts evened out: what is sheltered does not follow each of them. */
  private readonly leans: [number, number] = [0, 0];
  private readonly eye = new Float32Array(3);
  private readonly eyeMoves = new Float32Array(3);
  private hasEye = false;

  private readonly shelterMatrix = new Float32Array(16);
  private readonly shelterFrom: Vec3 = [0, 0, 0];
  private readonly shelterAt = new Float32Array(3);
  private shelterAge = Infinity;
  private shelterEpoch = -1;

  /** Blows that part it: where each is and how far it reaches, how far it pushes at the most, how long, and how old it is. */
  private readonly blows = new Float64Array(FALLING_BLOWS * 7);
  private nextBlow = 0;

  constructor(options: PrecipitationOptions = {}) {
    const { kind = 'rain', ground, groundY, ...asked } = options;
    this.kindNow = kind;
    this.asked = asked;
    this.look = { ...PRECIPITATION[kind], ...asked };
    this.groundY = groundY ?? null;
    this.cover =
      ground === undefined ? null : new CoverGrid(ground, this.look.radiusM, this.look.heightM);
  }

  get kind(): PrecipitationKind {
    return this.kindNow;
  }

  /**
   * Change what is falling: any of its numbers, or its kind, which brings that kind's own for every number nobody has set.
   * For now and from here on; what is in the air goes on from where it is. Not for every frame where a kind changes: it makes
   * an object. `amount` alone is `look.amount`'s own setter, `setAmount`.
   */
  set(changes: Partial<PrecipitationLook> & { kind?: PrecipitationKind }): void {
    const { kind, ...rest } = changes;
    if (kind !== undefined) this.kindNow = kind;
    Object.assign(this.asked, rest);
    Object.assign(this.look, PRECIPITATION[this.kindNow], this.asked);
  }

  /** How hard it falls, 0 to 1, for every frame. */
  setAmount(amount: number): void {
    this.asked.amount = amount;
    (this.look as PrecipitationLook).amount = amount;
  }

  /**
   * Part it: a blast, a wing, a hand swung through it. What falls within `radiusM` of a place is pushed away from there by up to
   * `pushM`, the nearest the furthest, and falls back into line within `seconds`. Four at a time, the oldest gives way.
   *
   * The card places every drop, so moving them here would move nothing: this is how a game does. For what lasts, a fan or a
   * helicopter over it, blow again before it is over.
   */
  blow(at: ArrayLike<number>, { radiusM = 2, pushM = 0.8, seconds = 0.9 }: BlowOptions = {}): void {
    const { blows } = this;
    const k = this.nextBlow * 7;
    this.nextBlow = (this.nextBlow + 1) % FALLING_BLOWS;
    blows[k] = at[0] as number;
    blows[k + 1] = at[1] as number;
    blows[k + 2] = at[2] as number;
    blows[k + 3] = radiusM;
    blows[k + 4] = pushM;
    blows[k + 5] = seconds;
    blows[k + 6] = 0;
  }

  /**
   * Let it fall for `dt` seconds round a viewer, on the scene's one wind (metres a second). See `WindField`. `speedMps` is
   * the look's own unless it is given, for a game that says it every frame.
   */
  update(
    dt: number,
    x: number,
    y: number,
    z: number,
    windX = 0,
    windZ = 0,
    speedMps = this.look.speedMps,
  ): void {
    const { look, gone } = this;
    (look as PrecipitationLook).speedMps = speedMps;
    const step = dt > 0 && dt < 10 ? dt : 0;
    const speeds = SPEEDS[this.kindNow];
    const wide = look.radiusM * 2;
    /* Sixty-four boxes high: how many times a drop came round is counted to that and begins again. */
    const high = look.heightM * 2 * 64;
    for (let k = 0; k < FALLING_CLASSES; k++) {
      gone[k * 3] = wrap((gone[k * 3] as number) + windX * step, wide);
      gone[k * 3 + 1] = wrap(
        (gone[k * 3 + 1] as number) + look.speedMps * (speeds[k] as number) * step,
        high,
      );
      gone[k * 3 + 2] = wrap((gone[k * 3 + 2] as number) + windZ * step, wide);
    }
    this.clock = (this.clock + step) % CLOCK_SEC;
    this.wind[0] = windX;
    this.wind[1] = windZ;
    const share = this.hasEye ? 1 - Math.exp(-step / 4) : 1;
    this.leans[0] += (windX - this.leans[0]) * share;
    this.leans[1] += (windZ - this.leans[1]) * share;

    if (step > 0 && this.hasEye) {
      const vx = (x - (this.eye[0] as number)) / step;
      const vy = (y - (this.eye[1] as number)) / step;
      const vz = (z - (this.eye[2] as number)) / step;
      const isThere = Math.hypot(vx, vy, vz) < FASTEST_EYE;
      this.eyeMoves[0] = isThere ? vx : 0;
      this.eyeMoves[1] = isThere ? vy : 0;
      this.eyeMoves[2] = isThere ? vz : 0;
    }
    this.eye[0] = x;
    this.eye[1] = y;
    this.eye[2] = z;
    this.hasEye = true;
    this.shelterAge += step;
    for (let k = 6; k < this.blows.length; k += 7) this.blows[k] = (this.blows[k] as number) + step;
    this.cover?.update(x, y, z);
  }

  /**
   * Draw what keeps it off: everything that casts, still or not, seen from where it comes from. It then stays out from under
   * roofs, bridges and trees, splashes on what it does land on, and the ground there gets neither wet nor white.
   *
   * With the shadows, before the frame begins, and every frame: it draws when it is due, which is every other second, when the
   * wind has turned, and when the viewer has gone on; where nothing falls and nothing lies there is no need to ask. Answers
   * whether it did. Needs `directionalShadows`, whose maps it lives
   * beside; without them nothing is sheltered, which is said once.
   */
  shelter(renderer: RendererApi, casters: ShadowCasters): boolean {
    if (!this.hasEye) return false;
    const { look, eye, shelterFrom: from, shelterAt: at } = this;
    /*
     * No further over than a third of the way: snow goes sideways faster than it falls, and by that a whole room would stand in the
     * open behind its wall. What blows in under a roof is not drawn there.
     */
    const across = Math.hypot(this.leans[0], this.leans[1]);
    const share = Math.min(1, (look.speedMps * STEEPEST) / Math.max(across, 1e-6));
    const leanX = this.leans[0] * share;
    const leanZ = this.leans[1] * share;
    const length = Math.hypot(leanX, look.speedMps, leanZ) || 1;
    const x = -leanX / length;
    const y = look.speedMps / length;
    const z = -leanZ / length;
    const moved = Math.hypot(
      (eye[0] as number) - (at[0] as number),
      (eye[1] as number) - (at[1] as number),
      (eye[2] as number) - (at[2] as number),
    );
    const turned = x * from[0] + y * from[1] + z * from[2];
    if (
      this.shelterAge < SHELTER_SEC &&
      moved < look.radiusM * 0.2 &&
      turned > SHELTER_TURN &&
      this.shelterEpoch === renderer.shadowEpoch
    )
      return false;
    this.shelterAge = 0;
    from[0] = x;
    from[1] = y;
    from[2] = z;
    at.set(eye);
    computeLightMatrix(
      from,
      eye[0] as number,
      eye[1] as number,
      eye[2] as number,
      look.radiusM * 1.25,
      renderer.shadowMapSize,
      this.shelterMatrix,
    );
    const drew = renderer.beginShadowPass(this.shelterMatrix as unknown as ReadonlyMat4, 'shelter');
    if (drew) renderer.drawShadowCasters(casters);
    renderer.endShadowPass();
    this.shelterEpoch = renderer.shadowEpoch;
    return drew;
  }

  /** What a backend draws it by, seen through `camera` on a target so many pixels high. Allocates nothing. */
  resolve(camera: Camera, heightPx: number, shelter: Shelter, out: FallingNumbers): FallingNumbers {
    const { look, gone } = this;
    const { falls, lands, both } = out;
    const amount = Math.min(1, Math.max(0, look.amount));
    const kind = KIND_CODE[this.kindNow];
    /* A drizzle's drops are small and a cloudburst's are not. */
    const size = look.sizeM * (this.kindNow === 'rain' ? 0.72 + 0.38 * amount : 1);
    const alive = Math.max(0, look.count) * amount;
    out.pieces = look.opacity > 0 ? Math.ceil(alive) : 0;
    const pixel = 2 / Math.max((camera.projection[5] as number) * heightPx, 1e-6);

    (falls['uEyeMoves'] as Float32Array).set(this.eyeMoves);
    set(falls['uBox'], look.radiusM, look.heightM, look.shutterSec, this.clock);
    set(falls['uPiece'], size, look.opacity, kind, alive);
    set(falls['uSight'], Math.abs(pixel), look.clearM, look.swayM, look.swayHz);
    const speeds = SPEEDS[this.kindNow];
    const sizes = SIZES[this.kindNow];
    for (let k = 0; k < FALLING_CLASSES; k++) {
      const row = falls['uGone'] as Float32Array;
      row[k * 4] = gone[k * 3] as number;
      row[k * 4 + 1] = gone[k * 3 + 1] as number;
      row[k * 4 + 2] = gone[k * 3 + 2] as number;
      row[k * 4 + 3] = look.speedMps * (speeds[k] as number);
      (falls['uSizes'] as Float32Array)[k] = sizes[k] as number;
    }
    set(falls['uCarries'], this.wind[0], 0, this.wind[1]);
    for (let k = 0; k < FALLING_BLOWS; k++) {
      const { blows } = this;
      const at = k * 7;
      /* Out at once and back slowly: at its furthest a fifth of the way through, and nothing left of it at the end. */
      const long = blows[at + 5] as number;
      const t = long > 0 ? (blows[at + 6] as number) / (long * 0.2) : 5;
      const on = t < 5 ? 1 - (t / 5) ** 4 : 0;
      const swell = t * Math.exp(1 - t) * on;
      for (let c = 0; c < 4; c++)
        (falls['uBlows'] as Float32Array)[k * 4 + c] = blows[at + c] as number;
      (falls['uBlowPush'] as Float32Array)[k] = (blows[at + 4] as number) * swell;
      (falls['uBlowGoes'] as Float32Array)[k] =
        long > 0 && on > 0
          ? ((blows[at + 4] as number) * (1 - t) * Math.exp(1 - t)) / (long * 0.2)
          : 0;
    }

    const knows = shelter.layer >= 0 || this.cover !== null || this.groundY !== null;
    const count = MOST_SPLASHES * Math.min(1, Math.max(0, look.splashes)) * amount;
    out.splashes = knows && this.kindNow !== 'snow' ? Math.ceil(count) : 0;
    set(lands['uSplash'], look.splashRadiusM, look.splashSizeM, count, this.clock);
    set(
      lands['uSplashAt'],
      this.groundY ?? 0,
      this.groundY === null ? 0 : 1,
      Math.abs(pixel),
      kind,
    );
    set(lands['uSplashSolid'], Math.min(1, look.opacity * 1.3));

    set(both['uTint'], look.colour[0], look.colour[1], look.colour[2], look.shine);
    if (this.cover === null) set(both['uCoverAt'], COVER_SIDE, 1, 0, 0);
    else set(both['uCoverAt'], COVER_SIDE, 1 / this.cover.cellM, 0, 1);
    (both['uShelterMatrix'] as Float32Array).set(shelter.matrix);
    resolveShelter(shelter, both['uShelter'] as Float32Array);
    /* The way the map was drawn, which its depth grows along: whoever drew it, and not this one's own wind. */
    const m = shelter.matrix;
    const x = m[2] as number;
    const y = m[6] as number;
    const z = m[10] as number;
    const length = Math.hypot(x, y, z) || 1;
    set(both['uFallsTo'], x / length, y / length, z / length);
    return out;
  }
}

function wrap(value: number, every: number): number {
  return every > 0 ? value - Math.floor(value / every) * every : 0;
}

function set(out: Float32Array | undefined, a: number, b = 0, c = 0, d = 0): void {
  if (out === undefined) return;
  out[0] = a;
  if (out.length > 1) out[1] = b;
  if (out.length > 2) out[2] = c;
  if (out.length > 3) out[3] = d;
}

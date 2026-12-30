/**
 * Bursts told by a seed and the time: dust from a landing, sparks off a wheel, a blast. Where every piece of one is follows from which burst it is and how long ago it began, and from nothing else.
 *
 * A pool that is stepped (`ParticlePool`) is where its last step left it: played at a quarter of the speed its pieces take other ways, a pause lets go of some, and a replay shows another cloud than the one that was seen. Here time is a
 * number somebody hands over. It may stand still, run slowly, run back or jump, and each moment of a burst is the same moment whenever it is asked for and on whatever machine: a photograph of a leap, a rewind, a film rendered
 * picture by picture.
 *
 * ```ts
 * const bursts = new Bursts(400);
 * bursts.begin(DUST, { at: [x, 0, z], when: clock, seed: tick });
 * // …each frame
 * renderer.drawParticles(batch, bursts.at(clock), camera, environment, clock);
 * ```
 *
 * What it gives up is a piece that meets something: nothing here knows a floor but the one it is told (`floor`), where pieces come to rest. What would make it wrong is a cloud that has to go round a corner. That is simulated, or baked
 * (`driftengine fx`). Writing allocates nothing.
 */
import { createParticleInstances } from './particlePool.ts';
import type { ParticleInstances } from './particlePool.ts';

type Three = readonly [number, number, number];
type Two = readonly [number, number];

/** What a burst is made of. A pair is from one piece to another, and a change from the beginning of a piece's life to its end where it says so. */
export interface BurstPlan {
  readonly count: number;
  /** Seconds each piece lives. */
  readonly lives: Two;
  /** Seconds over which they begin: all at once where absent. */
  readonly over?: number;
  /** Metres a second as they leave. */
  readonly speed: Two;
  /** Degrees off the burst's own way they leave at, at most: 180 is every way. */
  readonly spread: number;
  /** Metres from the middle they begin at, at most. */
  readonly from?: number;
  /** Metres a second each second, downward: 9.8 for grit, less than nought for what rises. */
  readonly falls?: number;
  /** How soon the air has stopped them: the share of their speed they lose each second, 0 for a stone and 4 for dust. */
  readonly drag?: number;
  /** Half a piece's width in metres, first and last. */
  readonly size: Two;
  /** Turns a second, either way, at most. */
  readonly spin?: number;
  /** Every piece as its picture is, and none turned by chance: a flame, a jet. */
  readonly isUpright?: boolean;
  readonly colour: Three;
  readonly colourAtEnd?: Three;
  /** How much is seen of it at most, and over which share of its life it comes and goes. */
  readonly opacity?: number;
  readonly comes?: number;
  readonly goes?: number;
  /** Cells of a picture it goes through in its life, for a `'sprite'` or a `'puff'`. */
  readonly frames?: number;
}
/** Where, when and out of which seed a burst began. */
export interface BurstBegun {
  readonly at: Three;
  /** On the clock that `at` is asked with. */
  readonly when: number;
  /** Another number is another burst of the same kind. A tick of the game, or who threw it. */
  readonly seed: number;
  /** Which way it goes: up where absent. */
  readonly way?: Three;
  /** Speed that what it came off had, in metres a second: all of it goes along. */
  readonly along?: Three;
  /** How large, and how fast, as a share of the plan. */
  readonly scale?: number;
  /** The height pieces come to rest at. */
  readonly floor?: number;
}
interface Going {
  plan: BurstPlan | null;
  when: number;
  seed: number;
  scale: number;
  floor: number;
  readonly at: Float64Array;
  readonly way: Float64Array;
  readonly along: Float64Array;
}

/** A number of a piece, 0 to 1: the same for the same burst, piece and question. */
export function chanceOf(seed: number, piece: number, question: number): number {
  let h =
    Math.imul(seed | 0, 0x9e3779b1) ^
    Math.imul(piece | 0, 0x85ebca6b) ^
    Math.imul(question | 0, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const between = ([a, b]: Two, t: number): number => a + (b - a) * t;
const UP: Three = [0, 1, 0];
const NOWHERE: Three = [0, 0, 0];

/** The pieces of one burst at one moment, written into `out` from `first` on. Answers how many there are: those that have not begun and those that are over are not among them. */
export function writeBurst(
  plan: BurstPlan,
  begun: BurstBegun,
  now: number,
  out: ParticleInstances,
  first = 0,
): number {
  const { at, when, seed, way = UP, along = NOWHERE, scale = 1, floor = -Infinity } = begun;
  return write(plan, at, way, along, when, seed, scale, floor, now, out, first);
}

function write(
  plan: BurstPlan,
  at: ArrayLike<number>,
  way: ArrayLike<number>,
  along: ArrayLike<number>,
  when: number,
  seed: number,
  scale: number,
  floor: number,
  now: number,
  out: ParticleInstances,
  first: number,
): number {
  const {
    count,
    lives,
    over = 0,
    speed,
    spread,
    from = 0,
    falls = 0,
    drag = 0,
    size,
    spin = 0,
    colour,
    colourAtEnd = colour,
    opacity = 1,
    comes = 0.05,
    goes = 0.5,
    frames = 0,
    isUpright: isStraight = false,
  } = plan;
  const long = Math.hypot(way[0] as number, way[1] as number, way[2] as number) || 1;
  const [wx, wy, wz] = [
    (way[0] as number) / long,
    (way[1] as number) / long,
    (way[2] as number) / long,
  ];
  /* Two ways across it. */
  const isUpright = Math.abs(wy) < 0.9;
  const [ax, ay, az] = isUpright ? [0, 1, 0] : [1, 0, 0];
  let [rx, ry, rz] = [ay * wz - az * wy, az * wx - ax * wz, ax * wy - ay * wx];
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl;
  ry /= rl;
  rz /= rl;
  const [ux, uy, uz] = [wy * rz - wz * ry, wz * rx - wx * rz, wx * ry - wy * rx];
  const widest = Math.cos((Math.min(180, spread) * Math.PI) / 180);
  let n = first;
  for (let i = 0; i < count && n < out.capacity; i += 1) {
    const life = between(lives, chanceOf(seed, i, 1));
    const age = now - when - over * chanceOf(seed, i, 2);
    if (age < 0 || age >= life) continue;
    const share = age / life;
    /* Even over the cap of a ball. */
    const c = 1 - chanceOf(seed, i, 3) * (1 - widest);
    const s = Math.sqrt(Math.max(0, 1 - c * c));
    const turn = chanceOf(seed, i, 4) * Math.PI * 2;
    const [p, q] = [Math.cos(turn) * s, Math.sin(turn) * s];
    const [dx, dy, dz] = [
      wx * c + rx * p + ux * q,
      wy * c + ry * p + uy * q,
      wz * c + rz * p + uz * q,
    ];
    const fast = between(speed, chanceOf(seed, i, 5)) * scale;
    const [vx, vy, vz] = [
      dx * fast + (along[0] as number),
      dy * fast + (along[1] as number),
      dz * fast + (along[2] as number),
    ];
    /* Speed is lost by a share of itself, so where it has got to is known without going there: and so is its fall against the same air. */
    const left = Math.exp(-drag * age);
    const gone = drag > 1e-4 ? (1 - left) / drag : age;
    const fallen = drag > 1e-4 ? (falls * (age - gone)) / drag : (falls * age * age) / 2;
    const off = from * scale * Math.cbrt(chanceOf(seed, i, 6));
    const half = between(size, share) * scale * (0.75 + 0.5 * chanceOf(seed, i, 7));
    const y = (at[1] as number) + dy * off + vy * gone - fallen;
    const isDown = y < floor + half * 0.3;
    out.positions[n * 3] = (at[0] as number) + dx * off + vx * gone;
    out.positions[n * 3 + 1] = isDown ? floor + half * 0.3 : y;
    out.positions[n * 3 + 2] = (at[2] as number) + dz * off + vz * gone;
    out.velocities[n * 3] = isDown ? 0 : vx * left;
    out.velocities[n * 3 + 1] = isDown ? 0 : vy * left - falls * gone;
    out.velocities[n * 3 + 2] = isDown ? 0 : vz * left;
    out.sizes[n] = half;
    out.spins[n] =
      ((isStraight ? 0 : chanceOf(seed, i, 8)) + (chanceOf(seed, i, 9) * 2 - 1) * spin * gone) *
      Math.PI *
      2;
    for (let k = 0; k < 3; k += 1)
      out.colors[n * 3 + k] =
        (colour[k] as number) + ((colourAtEnd[k] as number) - (colour[k] as number)) * share;
    out.alphas[n] =
      opacity * Math.min(1, comes > 0 ? share / comes : 1, goes > 0 ? (1 - share) / goes : 1);
    out.ages[n] = share;
    out.seeds[n] = chanceOf(seed, i, 10);
    if (out.frames !== undefined)
      out.frames[n] = Math.max(0, Math.min(frames - 1e-3, share * frames));
    if (out.heights !== undefined) out.heights[n] = 0;
    n += 1;
  }
  return n - first;
}

/** Room for so many pieces of as many bursts as fit in it, and whichever of them are going at a moment. */
export class Bursts {
  readonly data: ParticleInstances;
  private readonly going: Going[];
  private next = 0;

  /** `most` pieces at once, and how many bursts are remembered: a rewind finds those that are, 32 where absent. */
  constructor(most: number, remembers = 32) {
    this.data = createParticleInstances(most);
    this.going = Array.from({ length: Math.max(1, remembers) }, () => ({
      plan: null,
      when: 0,
      seed: 0,
      scale: 1,
      floor: -Infinity,
      at: new Float64Array(3),
      way: new Float64Array(3),
      along: new Float64Array(3),
    }));
  }

  /** One begins, in the place of the one that began longest ago. */
  begin(
    plan: BurstPlan,
    { at, when, seed, way = UP, along = NOWHERE, scale = 1, floor = -Infinity }: BurstBegun,
  ): void {
    const one = this.going[this.next] as Going;
    this.next = (this.next + 1) % this.going.length;
    one.plan = plan;
    one.when = when;
    one.seed = seed;
    one.scale = scale;
    one.floor = floor;
    one.at.set(at);
    one.way.set(way);
    one.along.set(along);
  }
  /** None that is to be remembered: another level, another round. */
  clear(): void {
    for (const one of this.going) one.plan = null;
    this.data.count = 0;
  }

  /** All of them as they are at a moment, for `drawParticles`. */
  at(now: number): ParticleInstances {
    const { data } = this;
    let count = 0;
    for (const { plan, at, way, along, when, seed, scale, floor } of this.going)
      if (plan !== null && now >= when)
        count += write(plan, at, way, along, when, seed, scale, floor, now, data, count);
    data.count = count;
    return data;
  }
}

/** Some to begin with: a landing, steel on stone, a stone into sand, smoke after it, and a blast. `BLAST` and `SMOKE` are for a `'puff'` or `'smoke'`, sparks for a `'spark'`. */
export const BURSTS = {
  dust: {
    count: 14,
    lives: [0.5, 1.1],
    speed: [0.6, 1.8],
    spread: 85,
    from: 0.12,
    falls: -0.1,
    drag: 3.2,
    size: [0.07, 0.34],
    spin: 0.15,
    colour: [0.42, 0.37, 0.3],
    opacity: 0.4,
    comes: 0.08,
    goes: 0.8,
    frames: 36,
  },
  sparks: {
    count: 26,
    lives: [0.18, 0.55],
    speed: [2.5, 7.5],
    spread: 48,
    falls: 9.8,
    drag: 1.2,
    size: [0.012, 0.005],
    colour: [5, 2.6, 0.9],
    colourAtEnd: [2.4, 0.5, 0.08],
    comes: 0,
    goes: 0.35,
  },
  grit: {
    count: 30,
    lives: [0.5, 1],
    speed: [1.5, 4.2],
    spread: 40,
    from: 0.08,
    falls: 9.8,
    drag: 0.4,
    size: [0.02, 0.012],
    spin: 2,
    colour: [0.3, 0.26, 0.2],
    comes: 0,
    goes: 0.2,
  },
  smoke: {
    count: 9,
    lives: [1.6, 3.2],
    over: 0.5,
    speed: [0.4, 1.1],
    spread: 35,
    from: 0.15,
    falls: -0.5,
    drag: 1.1,
    size: [0.18, 0.85],
    spin: 0.06,
    colour: [0.24, 0.23, 0.22],
    opacity: 0.55,
    comes: 0.12,
    goes: 0.75,
    frames: 36,
  },
  blast: {
    count: 11,
    lives: [0.8, 1.5],
    over: 0.06,
    speed: [0.8, 3.4],
    spread: 100,
    from: 0.3,
    falls: -0.7,
    drag: 2.6,
    size: [0.45, 1.25],
    spin: 0.05,
    colour: [1, 0.95, 0.9],
    opacity: 0.95,
    comes: 0.02,
    goes: 0.45,
    frames: 36,
  },
} as const satisfies Record<string, BurstPlan>;

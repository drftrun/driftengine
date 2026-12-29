import type { Pose } from './pose.ts';

/**
 * One movement going on into the next: where each joint was and how fast it was going is kept, and dies away while the new one is
 * already under way.
 *
 * **A crossfade plays both and stops what was going on**: an arm in full swing loses its speed in the first picture, and until it is over
 * neither movement is what is drawn. Here only the new one plays, from its first picture, and what lies between the two is told once and
 * let go of along a curve that begins with the old speed and ends with none. It costs nothing once it is over, and no clip has to be
 * kept for it.
 *
 * **What was drawn last was drawn a moment ago.** So a joint's place is taken as far on as it was going, and the speed that is carried is
 * what it had beyond the new movement's own, which is known a picture later. Without the first of these everything that begins does so
 * with a hop backwards, and without the second a walk that goes on into a walk surges.
 *
 * What it gives up is that a pose far from the last is reached by the shortest way of each joint, which can lead a hand through a body:
 * for those a movement that goes there is wanted, or hands kept out of it after (`BodyTouch`). What would make it
 * wrong is a cut in every other picture, which goes nowhere.
 */

/** Where a body stands and which way it faces, `facing` round the vertical, as it is drawn. */
export interface Standing {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
}

/** How one movement goes on into the next. */
export interface CutOptions {
  /** How long until nothing is left of the old movement: 0.15 unless told, 0.06 for one who is struck, 0.2 for one who falls. By joint, where it is a list. */
  readonly seconds?: number | ArrayLike<number>;
  /** How much of its speed is carried on, 0 to 1. What somebody was finishing is mostly on its way home, and 0.4 of it is enough. */
  readonly speed?: number;
}

const SECONDS = 0.15;
/** Further than this a carried speed would swing a joint, in radians or metres over the whole of it, and it goes no faster. */
const SWINGS = 1.3;
const SLIDES = 0.75;
/** A picture that came late is not gone on through: what moved for so long is taken no further than this. */
const LATE = 0.05;

/** One movement going on into the next: `cut` when another begins, and `apply` each picture. What the old one was doing dies away under the new one. */
export class CarryOver {
  private readonly roots: readonly number[];
  private readonly count: number;
  /** Turns, four a joint, and places, three: what was drawn last, and what before that. Of roots as they stand in the world. */
  private shown: Pose2;
  private before: Pose2;
  private readonly first: Pose2;
  /** What is left of the old movement in each joint, three for its turn and three for its place, and how fast that was changing. */
  private readonly off: Float64Array;
  private readonly going: Float64Array;
  private readonly lasts: Float64Array;
  private longest = 0;
  private since = 0;
  /** The time between the two that were drawn last, 0 while there are none to tell a speed by. */
  private between = 0;
  private drawn = 0;
  private share = 1;
  private stage: 'over' | 'asked' | 'begun' | 'going' = 'over';

  /** `joints` as a skeleton has them, `skeleton.joints`. */
  constructor(joints: readonly { readonly parent: number }[]) {
    this.count = joints.length;
    this.roots = joints.flatMap(({ parent }, joint) => (parent < 0 ? [joint] : []));
    this.shown = made(this.count);
    this.before = made(this.count);
    this.first = made(this.count);
    this.off = new Float64Array(this.count * 6);
    this.going = new Float64Array(this.count * 6);
    this.lasts = new Float64Array(this.count).fill(SECONDS);
  }

  /** Whether anything of the old movement is still to be seen. */
  get isGoing(): boolean {
    return this.stage !== 'over';
  }

  /** The next pose that is given is of another movement. Asked again before the first is over, it goes on from what is drawn then. */
  cut({ seconds = SECONDS, speed = 1 }: CutOptions = {}): void {
    if (this.drawn === 0) return;
    this.longest = 0;
    for (let j = 0; j < this.count; j += 1) {
      const lasts = typeof seconds === 'number' ? seconds : (seconds[j] ?? SECONDS);
      this.lasts[j] = Math.max(lasts, 1e-4);
      this.longest = Math.max(this.longest, this.lasts[j] as number);
    }
    this.share = Math.min(1, Math.max(0, speed));
    this.stage = 'asked';
  }

  /** Nothing goes on into what is given next: somebody is put somewhere else, or seen for the first time. */
  forget(): void {
    this.drawn = this.between = 0;
    this.stage = 'over';
  }

  /**
   * Once a picture, with the pose of whatever plays now, `dt` seconds after the last, 0 while the game stands still. The pose is changed
   * where it is. `standing` is where the body is drawn, if a game moves it: a movement that ends elsewhere than it began is then followed
   * by one that is played from there, and nobody slides for it.
   */
  apply(pose: Pose, dt: number, standing: Standing = NOWHERE): void {
    if (dt <= 0 && this.stage === 'asked') {
      this.write(pose, this.shown, standing);
      return;
    }
    this.read(pose, NOW, standing);
    if (this.stage === 'asked') this.begin(dt);
    else if (this.stage === 'begun' && dt > 0) this.measure(dt);
    if (this.stage === 'going' || this.stage === 'begun') {
      if (this.stage === 'going') this.since += Math.max(0, dt);
      this.add();
      this.write(pose, NOW, standing);
      if (this.stage === 'going' && this.since >= this.longest) this.stage = 'over';
    }
    if (dt <= 0 && this.drawn > 0) return;
    const last = this.before;
    this.before = this.shown;
    this.shown = last;
    this.shown.turns.set(NOW.turns.subarray(0, this.count * 4));
    this.shown.places.set(NOW.places.subarray(0, this.count * 3));
    this.drawn += 1;
    this.between = this.drawn > 1 ? dt : 0;
  }

  /** What was drawn after all, where hands or feet were put somewhere after `apply`: the next movement goes on from that. */
  drew(pose: Pose, standing: Standing = NOWHERE): void {
    this.read(pose, NOW, standing);
    this.shown.turns.set(NOW.turns.subarray(0, this.count * 4));
    this.shown.places.set(NOW.places.subarray(0, this.count * 3));
  }

  /** The new movement's first picture: what is between it and the old one, gone on as it was going. */
  private begin(dt: number): void {
    const { off, going, shown, before, between } = this;
    const on = Math.min(dt, LATE);
    for (let j = 0; j < this.count; j += 1) {
      const [t, p, o] = [j * 4, j * 3, j * 6];
      turnBetween(before.turns, shown.turns, t, SPEED);
      turnBetween(NOW.turns, shown.turns, t, APART);
      for (let k = 0; k < 3; k += 1) {
        const turns = between > 0 ? (SPEED[k] as number) / between : 0;
        const goes = between > 0 ? (shown.places[p + k]! - before.places[p + k]!) / between : 0;
        going[o + k] = turns;
        going[o + 3 + k] = goes;
        off[o + k] = (APART[k] as number) + turns * on;
        off[o + 3 + k] = shown.places[p + k]! + goes * on - NOW.places[p + k]!;
      }
    }
    this.first.turns.set(NOW.turns.subarray(0, this.count * 4));
    this.first.places.set(NOW.places.subarray(0, this.count * 3));
    this.since = 0;
    this.stage = 'begun';
  }

  /** Its second: how fast it goes by itself, which is taken from what is carried. */
  private measure(dt: number): void {
    const { off, going, first, lasts, share } = this;
    for (let j = 0; j < this.count; j += 1) {
      const [t, p, o] = [j * 4, j * 3, j * 6];
      const T = lasts[j] as number;
      turnBetween(first.turns, NOW.turns, t, SPEED);
      for (let k = 0; k < 3; k += 1) {
        going[o + k] = (going[o + k]! - (SPEED[k] as number) / dt) * share;
        going[o + 3 + k] =
          (going[o + 3 + k]! - (NOW.places[p + k]! - first.places[p + k]!) / dt) * share;
      }
      held(off, going, o, T, SWINGS);
      held(off, going, o + 3, T, SLIDES);
    }
    this.stage = 'going';
  }

  /** What is left of the old movement, laid over the new one in `NOW`. */
  private add(): void {
    const { off, going, lasts, since } = this;
    for (let j = 0; j < this.count; j += 1) {
      const T = lasts[j] as number;
      const u = Math.min(1, since / T);
      const left = (1 - u) * (1 - u);
      if (left === 0) continue;
      const where = left * (1 + 2 * u);
      const how = left * u * T;
      const o = j * 6;
      for (let k = 0; k < 3; k += 1) {
        SPEED[k] = off[o + k]! * where + going[o + k]! * how;
        NOW.places[j * 3 + k]! += off[o + 3 + k]! * where + going[o + 3 + k]! * how;
      }
      turnBy(NOW.turns, j * 4, SPEED);
    }
  }

  /** A pose with its roots as they stand in the world. */
  private read({ rotation, translation }: Pose, into: Pose2, standing: Standing): void {
    const { count } = this;
    for (let i = 0; i < count * 4; i += 1) into.turns[i] = rotation[i]!;
    for (let i = 0; i < count * 3; i += 1) into.places[i] = translation[i]!;
    if (standing !== NOWHERE) for (const joint of this.roots) stood(into, joint, standing, 1);
  }

  private write({ rotation, translation }: Pose, from: Pose2, standing: Standing): void {
    const { count } = this;
    for (let i = 0; i < count * 4; i += 1) OUT.turns[i] = from.turns[i]!;
    for (let i = 0; i < count * 3; i += 1) OUT.places[i] = from.places[i]!;
    if (standing !== NOWHERE) for (const joint of this.roots) stood(OUT, joint, standing, -1);
    for (let i = 0; i < count * 4; i += 1) rotation[i] = OUT.turns[i]!;
    for (let i = 0; i < count * 3; i += 1) translation[i] = OUT.places[i]!;
  }
}

/** A pose's turns and places, in more digits than it is drawn with. */
interface Pose2 {
  readonly turns: Float64Array;
  readonly places: Float64Array;
}
const made = (count: number): Pose2 => {
  while (NOW.turns.length < count * 4) grow();
  return { turns: new Float64Array(count * 4), places: new Float64Array(count * 3) };
};

/** From how a body faces to how it stands in the world, or back again. */
function stood(at: Pose2, joint: number, { x, y, z, facing }: Standing, way: 1 | -1): void {
  const { turns, places } = at;
  const t = joint * 4;
  const p = joint * 3;
  const c = Math.cos(facing);
  const s = Math.sin(facing) * way;
  const px = places[p]! - (way > 0 ? 0 : x);
  const pz = places[p + 2]! - (way > 0 ? 0 : z);
  places[p] = c * px + s * pz + (way > 0 ? x : 0);
  places[p + 1]! += y * way;
  places[p + 2] = c * pz - s * px + (way > 0 ? z : 0);
  const hc = Math.cos(facing / 2);
  const hs = Math.sin(facing / 2) * way;
  const a = turns[t]!;
  const b = turns[t + 1]!;
  const d = turns[t + 2]!;
  const w = turns[t + 3]!;
  turns[t] = hc * a + hs * d;
  turns[t + 1] = hc * b + hs * w;
  turns[t + 2] = hc * d - hs * a;
  turns[t + 3] = hc * w - hs * b;
}

/** The turn that takes `from` to `to`, the short way, as a line whose length is how far: `to` is that turn over `from`. */
function turnBetween(from: Float64Array, to: Float64Array, at: number, out: Float64Array): void {
  const [ax, ay, az, aw] = [-from[at]!, -from[at + 1]!, -from[at + 2]!, from[at + 3]!];
  const [bx, by, bz, bw] = [to[at]!, to[at + 1]!, to[at + 2]!, to[at + 3]!];
  let w = bw * aw - bx * ax - by * ay - bz * az;
  const side = w < 0 ? -1 : 1;
  const x = (bw * ax + bx * aw + by * az - bz * ay) * side;
  const y = (bw * ay - bx * az + by * aw + bz * ax) * side;
  const z = (bw * az + bx * ay - by * ax + bz * aw) * side;
  w *= side;
  const size = Math.hypot(x, y, z);
  const per = size < 1e-9 ? 2 : (2 * Math.atan2(size, w)) / size;
  out[0] = x * per;
  out[1] = y * per;
  out[2] = z * per;
}

/** Lays a turn told as a line over the one at `at`. */
function turnBy(turns: Float64Array, at: number, line: Float64Array): void {
  const angle = Math.hypot(line[0]!, line[1]!, line[2]!);
  if (angle < 1e-9) return;
  const s = Math.sin(angle / 2) / angle;
  const ax = line[0]! * s;
  const ay = line[1]! * s;
  const az = line[2]! * s;
  const aw = Math.cos(angle / 2);
  const bx = turns[at]!;
  const by = turns[at + 1]!;
  const bz = turns[at + 2]!;
  const bw = turns[at + 3]!;
  turns[at] = aw * bx + ax * bw + ay * bz - az * by;
  turns[at + 1] = aw * by - ax * bz + ay * bw + az * bx;
  turns[at + 2] = aw * bz + ax * by - ay * bx + az * bw;
  turns[at + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/**
 * A carried speed held to what the time left can take: no further out than `most` over all of it, and not so fast toward the new
 * movement that the joint would be past it before it stops.
 */
function held(off: Float64Array, going: Float64Array, o: number, T: number, most: number): void {
  const size = Math.hypot(off[o]!, off[o + 1]!, off[o + 2]!);
  if (size > 1e-9) {
    let toward = 0;
    for (let k = 0; k < 3; k += 1) toward += (going[o + k]! * off[o + k]!) / size;
    const over = Math.min(0, toward + (3 * size) / T);
    for (let k = 0; k < 3; k += 1) going[o + k]! -= (over * off[o + k]!) / size;
  }
  const fast = Math.hypot(going[o]!, going[o + 1]!, going[o + 2]!) * T;
  if (fast > most) for (let k = 0; k < 3; k += 1) going[o + k]! *= most / fast;
}

const NOWHERE: Standing = { x: 0, y: 0, z: 0, facing: 0 };
const SPEED = new Float64Array(3);
const APART = new Float64Array(3);
/* Of whichever body is being told, grown to the largest there is. */
let NOW: Pose2 = { turns: new Float64Array(64 * 4), places: new Float64Array(64 * 3) };
let OUT: Pose2 = { turns: new Float64Array(64 * 4), places: new Float64Array(64 * 3) };
function grow(): void {
  const more = (NOW.turns.length / 4) * 2;
  NOW = { turns: new Float64Array(more * 4), places: new Float64Array(more * 3) };
  OUT = { turns: new Float64Array(more * 4), places: new Float64Array(more * 3) };
}

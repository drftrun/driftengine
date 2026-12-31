/**
 * A step from standing still to standing still, of somebody whose movement stands and whose body goes somewhere all the same: round, aside, or on for a moment as they stop.
 *
 * A foot that is let go of and told by its body from then on goes along with it at once, and as fast: of somebody who spins, a foot that stood is seventy millimetres farther in the next picture, and it stops as suddenly where it lands. So a foot that is picked
 * up here is told by the ground it leaves and the ground it comes to. It is as if it hung from a body of its own, that stays where theirs was and comes after it: each picture it is asked anew where their body will be when the foot is down, and it is on its
 * way there from the speed it has, to stand still as it arrives.
 *
 * It takes as long as its way is: a hand's breadth an eighth of a second, and half a turn a quarter of one.
 *
 * What it gives up is a foot that keeps up with its body: of somebody who is round in 0.15 seconds the feet are there a tenth of a second later. What would make it wrong is somebody who walks, whose feet have a stride of their own to be at: it is for a movement whose foot stays where it is on
 * the body.
 */

import { sizeOf } from '../ikMath.ts';

/** How long a step is at least, in seconds, and how high its foot is picked up, in metres for legs of 0.8. */
const LONG = 8 / 60;
const LIFT = 0.035;
/** No foot gains or loses speed faster than this, in metres a second and second for legs of 0.8, which is 20 millimetres off its way in a sixtieth of one; and so much more for each metre a second that its body goes, or a leg is too short for how far it is left behind. */
const GAINS = 62;
const EAGER = 15;
/** As fast as a body goes at the most for that, in metres a second. */
const HURRIED = 2;
/** How far a body is taken to go on at the most while a foot is on its way, in metres, and how far round, in radians. */
const GOES_ON = 0.4;
const TURNS_ON = 1.8;
/** Nearer to being down than this, in seconds, it is told of nothing more. */
const SETTLED = LONG / 3;
/** What a foot is from the middle at least, as that is reckoned with, in metres for legs of 0.8. */
const NEAR = 0.1;

/** What their body did in this picture: how far it went over the ground, for legs of 0.8 metres, and how far round. And how far from its middle the foot is. */
export interface BodyWent {
  x: number;
  z: number;
  round: number;
  far: number;
}

export class StillStep {
  isGoing = false;
  /** Where the body it hangs from is beside theirs, in the world and for legs of 0.8 metres, and how far round that is; and how high the foot is over where it is to stand. */
  x = 0;
  z = 0;
  round = 0;
  high = 0;
  /** How long it is on its way yet, in seconds. */
  lasts = 0;
  private since = 0;
  /** How fast each of them goes, over the ground and not from their body. */
  private readonly goes = new Float64Array(4);
  /** And how far each has to go yet. */
  private readonly to = new Float64Array(4);

  /** A foot is picked up that is so far from where their body has it: over the ground, and round. */
  begin(x: number, z: number, round: number): void {
    this.isGoing = true;
    this.x = x;
    this.z = z;
    this.round = round;
    this.high = this.since = 0;
    this.lasts = LONG;
    this.goes.fill(0);
  }
  stop(): void {
    this.isGoing = false;
  }
  /** It was taken so far over the ground by something else, in metres, of somebody that large beside legs of 0.8. */
  moves(x: number, z: number, k: number): void {
    this.x += x / k;
    this.z += z / k;
  }

  /** On by `dtSec`. Answers whether it is down. */
  step(went: BodyWent, dtSec: number): boolean {
    if (!(dtSec > 0)) return false;
    const { goes, to } = this;
    const { since } = this;
    /* One that is nearly down comes down where it was going to: asked anew, it had a little farther to go in every picture, and hung over the ground. */
    if (since <= 0 || this.lasts > SETTLED) this.aims(went, dtSec);
    const { lasts } = this;
    this.x += goesOn(goes, to, 0, lasts, dtSec) - went.x;
    this.z += goesOn(goes, to, 1, lasts, dtSec) - went.z;
    this.round += goesOn(goes, to, 2, lasts, dtSec) - went.round;
    /* Up at once, and down again only as it comes to its place. */
    const isUp = lasts > LONG / 2 + 1e-6;
    to[3] = (isUp ? LIFT : 0) - this.high;
    this.high += goesOn(
      goes,
      to,
      3,
      isUp ? Math.max(LONG / 2 - since, LONG / 4, dtSec) : lasts,
      dtSec,
    );
    this.since += dtSec;
    this.lasts = lasts - dtSec;
    return this.lasts <= dtSec * 1e-6;
  }

  /** Where their body will be once the foot is down, from where the foot is, and how long that takes it. */
  private aims({ x, z, round, far }: BodyWent, dtSec: number): void {
    const { since, goes, to } = this;
    const out = Math.max(far, NEAR);
    const pace = Math.sqrt(x * x + z * z + (round * out) ** 2) / dtSec;
    /* The longer it is on its way past what a step takes the more of a hurry it is in: one that takes just as long as it may was a hair late in every picture for whoever turned a little faster, and never came down. */
    const most = (GAINS + EAGER * Math.min(pace, HURRIED)) * (1 + Math.max(0, since - LONG) / LONG);
    const spins = most / out;
    let lasts = Math.max(LONG - since, dtSec);
    /* Two rounds, since what takes longer has farther to go. */
    for (let k = 0; k <= 2; k += 1) {
      const on = lasts / dtSec;
      /* No farther ahead than so much of either: nobody goes on turning as they do in the middle of a turn that is over in six pictures, and a foot sent three quarters round had to come all the way back. */
      const gone = Math.min(1, GOES_ON / Math.max(1e-9, sizeOf(x, 0, z) * on));
      const spun = Math.min(1, TURNS_ON / Math.max(1e-9, Math.abs(round) * on));
      to[0] = x * on * gone - this.x;
      to[1] = z * on * gone - this.z;
      to[2] = round * on * spun - this.round;
      if (k === 2) break;
      lasts = Math.max(
        lasts,
        slowest(to[0], goes[0] as number, most),
        slowest(to[1], goes[1] as number, most),
        slowest(to[2], goes[2] as number, spins),
        /* And down as it goes along: over a body that stops dead there was no way left to go, and it was on the floor from its highest in one picture. */
        slowest(-this.high, goes[3] as number, most),
      );
    }
    this.lasts = lasts;
  }
}

/** On the way to something that far off, to be there and still after `lasts`: how far it goes in this picture, with what is left of that and its speed written after it. */
function goesOn(
  goes: Float64Array,
  to: Float64Array,
  c: number,
  lasts: number,
  dtSec: number,
): number {
  const speed = goes[c] as number;
  const far = to[c] as number;
  const u = Math.min(1, dtSec / lasts);
  const v = 1 - u;
  goes[c] = (6 * far * u * v) / lasts + speed * v * (1 - 3 * u);
  const by = far * u * u * (3 - 2 * u) + speed * lasts * u * v * v;
  to[c] = far - by;
  return by;
}
/** How long it takes at least to be there and still, gaining and losing no more than `most`. */
function slowest(to: number, speed: number, most: number): number {
  const [far, fast] = to < 0 ? [-to, -speed] : [to, speed];
  const gains = (-4 * fast + Math.sqrt(16 * fast * fast + 24 * most * far)) / (2 * most);
  /* One that is too fast for how near it is. */
  const over = 16 * fast * fast - 24 * most * far;
  return Math.max(gains, fast > 0 && over > 0 ? (4 * fast + Math.sqrt(over)) / (2 * most) : 0);
}

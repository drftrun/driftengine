/**
 * A knee that goes evenly while the foot under it is picked up, taken somewhere and put down.
 *
 * **How far a knee is out goes with the root of what its leg is short of being straight.** Whoever stands has legs that are nearly straight, so a foot that is picked up by a centimetre and a half throws its knee a hand's breadth ahead in one picture, and
 * throws it back as it lands. The foot is right in all of it, and the knee is what is seen.
 *
 * So it is that root which is evened out here and not the foot: the ball of the foot goes where it was told and when, and the ankle comes up after it and down after it, as evenly as the knee over it is to go. Its toes are up a little as it leaves the ground
 * and its heel comes down last, which is how anybody steps about.
 *
 * What it gives up is a sole that is level all the way: it is tipped by up to fifteen degrees for a tenth of a second. What would make it wrong is a leg that is bent far already, whose knee has no such root: it is asked only of what is done to a leg beside
 * its movement, and in a bent one next to nothing of that is seen.
 */
import { sizeOf } from '../ikMath.ts';
import { settle } from '../settling.ts';
import { apartOf } from './footing.ts';
import type { LegJoints } from './legBend.ts';
import { ankle } from './legBend.ts';
import { ontoInto, places, within } from './standing.ts';

/** How soon a knee is where its foot has it: a spring that never goes past it, in radians a second. By this a step on the spot has it 20 millimetres off its way at most. */
const QUICK = 30;
/** So near to it, in roots of a metre, there is nothing left to even out: a thousandth of a millimetre of a leg. */
const THERE = 1e-5;
/** And of a foot in the air, whose stride goes on: held to the other number it was never done with a step while somebody ran, and the leg swung to and fro by a hand's breadth in every picture. */
const FLYING = 1e-3;
/** How far a foot is tipped for it, in radians. */
const TIPS = 0.4;
/** No leg is bent for a foot farther off than this much of it, as `bendLeg` has it. */
const STRAIGHT = 0.9995;

/** How a foot is on this picture. One object may be kept and written to again. */
export interface FootTold {
  /** Its ball, from the body, with whatever it is lifted by, and how much that is. */
  x: number;
  y: number;
  z: number;
  up: number;
  /** It was picked up to be put down somewhere else, or comes down out of the air. */
  steps: boolean;
  /** It stands; or its movement has it in the air by itself. The knee of either comes to where its foot has it, moving or not, and that of a step is only behind. */
  held: boolean;
  flies: boolean;
}

export class EvenKnee {
  /** How the sole is laid over for it, four numbers: for `bendLeg`. */
  readonly tilt = new Float64Array([0, 0, 0, 1]);
  /** Whether a knee is still on its way to where its foot has it. */
  isBusy = false;
  /** How much more the leg is bent than its movement has it, as a root, and how fast that goes. And what it was told last, and whether it stood then. */
  private readonly is = new Float64Array(1);
  private readonly goes = new Float64Array(1);
  private told = 0;
  private stood = false;
  /** How far its movement has it bent by itself. */
  private own = 0;
  private isWhole = false;

  /** Nothing is known of how it was. */
  forget(): void {
    this.isBusy = false;
    this.is[0] = this.goes[0] = this.told = 0;
    this.stood = false;
  }

  /** The leg as its movement has it, with its ankle where `ankle` is. Before that is taken anywhere. */
  takes(leg: LegJoints, whole = false): void {
    const own = shortOf(leg);
    if (whole !== this.isWhole) {
      const more = whole ? own : -own;
      this.is[0] = (this.is[0] as number) + more;
      this.told += more;
      this.isWhole = whole;
    }
    this.own = whole ? 0 : own;
  }

  /** `ankle` is over its ball already and as low as that would be with nothing lifted. It is left where it is to be, `tilt` with it. */
  carry(leg: LegJoints, foot: FootTold, dtSec: number): void {
    const { x, y, z, up, held, flies, steps } = foot;
    this.tilt.fill(0, 0, 3);
    this.tilt[3] = 1;
    ankle[1] = (ankle[1] as number) + up;
    if (!(dtSec > 0)) return;
    const to = shortOf(leg) - this.own;
    if (steps && up > 0) this.isBusy = true;
    const was = this.told;
    /* The picture a foot lands in says how fast it came down, and nothing of how it stands. */
    const runs = (held && this.stood) || flies ? (to - was) / dtSec : 0;
    this.told = to;
    this.stood = held;
    if (!this.isBusy) {
      this.goes[0] = runs;
      this.is[0] = to;
      return;
    }
    /* No faster toward it than a spring still stops in: a goal that fell away and stands leaves it with a speed that takes it past, and past it the leg was held straighter than its foot has it, with its heel tipped for that. */
    const off = (this.is[0] as number) - to + runs * dtSec;
    const over = runs - QUICK * off - (this.goes[0] as number);
    if (flies && off > 0 && over > 0) this.goes[0] = (this.goes[0] as number) + over * 0.5;
    settle(this.is, this.goes, 0, to, QUICK, dtSec, runs);
    if (
      (held || flies) &&
      Math.abs((this.is[0] as number) - to) + Math.abs((this.goes[0] as number) - runs) * dtSec <
        (flies ? FLYING : THERE)
    ) {
      this.isBusy = false;
      this.is[0] = to;
      this.goes[0] = runs;
      return;
    }
    this.lay(leg, x, y, z, dtSec);
  }

  /** The ankle as high as the leg is to be bent, on the round it goes about its ball, and the sole laid over with it; as far as a heel comes up and toes do. */
  private lay(leg: LegJoints, x: number, y: number, z: number, dtSec: number): void {
    const h = leg.thigh * 3;
    const hx = (ankle[0] as number) - (places[h] as number);
    const hz = (ankle[2] as number) - (places[h + 2] as number);
    const far = Math.max(0, longOf(leg) - Math.max(0, this.own + (this.is[0] as number)) ** 2);
    const down = Math.sqrt(Math.max(0, far * far - hx * hx - hz * hz));
    const rx = (ankle[0] as number) - x;
    const ry = (ankle[1] as number) - y;
    const rz = (ankle[2] as number) - z;
    const flat = sizeOf(rx, 0, rz);
    const long = sizeOf(rx, ry, rz);
    if (flat < 1e-6) return;
    const is = Math.atan2(ry, flat);
    const to = Math.asin(within(((places[h + 1] as number) - down - y) / long, -1, 1));
    const tips = is + within(to - is, -TIPS, TIPS);
    const k = (Math.cos(tips) * long) / flat;
    ankle[0] = x + rx * k;
    ankle[1] = y + Math.sin(tips) * long;
    ankle[2] = z + rz * k;
    ontoInto(this.tilt, 0, rx, ry, rz, rx * k, Math.sin(tips) * long, rz * k);
    if (tips === to) return;
    /* It was as far as it goes, and what is not to be had is not made up for later. */
    const was = this.is[0] as number;
    this.is[0] = shortOf(leg) - this.own;
    this.goes[0] = (this.goes[0] as number) + (this.is[0] - was) / dtSec;
  }
}

const longOf = (leg: LegJoints): number =>
  (apartOf(leg.thigh, leg.shin) + apartOf(leg.shin, leg.foot)) * STRAIGHT;

/** The root of what a leg is short of being straight with its ankle at `ankle`. Nothing for one that does not reach. */
function shortOf(leg: LegJoints): number {
  const h = leg.thigh * 3;
  const far = sizeOf(
    (ankle[0] as number) - (places[h] as number),
    (ankle[1] as number) - (places[h + 1] as number),
    (ankle[2] as number) - (places[h + 2] as number),
  );
  return Math.sqrt(Math.max(0, longOf(leg) - far));
}

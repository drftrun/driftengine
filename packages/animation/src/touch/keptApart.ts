/**
 * Two who stand in one place, drawn a little apart: their trunks out of each other, the lighter of them moved farther, along the line between them.
 *
 * **Drawing only.** Where they stand is the game's, whose rules are round things of one size, and what is drawn on them leans, bends and is broader. Called for each two that are near, once both
 * are posed and before anything of either is kept off the other, which is `BodyTouch.keepOff`.
 *
 * It comes at once and goes in its own time. And **the line it is along turns no faster than somebody goes round somebody**: where one passes the other close by, the line between their middles is over
 * on its other side within two pictures, and both came out there.
 *
 * What it gives up is a third: of three in a heap each two are drawn apart, and the one in the middle stays in both. What would make it wrong is somebody who has hold of the other, whose hands say how near
 * they are.
 */
import type { BodyTouch } from './bodyTouch.ts';

/** One of the two. One object may be kept and written to again. */
export interface ApartBody {
  readonly touch: BodyTouch;
  /** Where they stand, as a matrix, which is moved. */
  readonly at: Float32Array;
  /** How heavy they are beside the other: 0 for who is not moved at all. 1 unless said. */
  readonly weight?: number;
}

/** How far trunks press into each other before they are drawn apart, in metres: two who lean on each other do. */
const PRESS = 0.035;
/** As far apart as two are drawn beyond where they stand, and how often it is looked for how far that has to be. */
const MOST = 0.4;
const TIMES = 6;
/** How long that takes to come and to go, in seconds. */
const COMES = 0.035;
const GOES = 0.16;
/** How fast the line they are drawn apart along may turn, in radians a second. It gives up that they go the shortest way for as long as it is behind. */
const TURNS = 3 * Math.PI;
/** Drawn apart by less than this they may as well be so along any line, in metres. */
const HARDLY = 0.004;

/** Two bodies, and how far they are drawn from where they stand: kept from one picture to the next. */
export class KeptApart {
  /** How far apart they are drawn beyond where they stand, in metres. */
  much = 0;
  private speed = 0;
  private x = 0;
  private z = 0;
  private readonly another = {} as { touch: BodyTouch; model: Float32Array; mine: Float32Array };

  /** Both where they stand at once: one of them was put somewhere else. */
  forget(): void {
    this.much = this.speed = this.x = this.z = 0;
  }

  /**
   * Moves both out of each other, by their `at`. In the poses their skeletons are in. `isStanding` is false where one of them has fallen or holds the other: they come back to where they are, and are not
   * moved for what is in what.
   */
  step(one: ApartBody, two: ApartBody, dtSec: number, isStanding = true): void {
    this.follow(
      (one.at[12] as number) - (two.at[12] as number),
      (one.at[14] as number) - (two.at[14] as number),
      dtSec,
    );
    const [mine, theirs] = [one.weight ?? 1, two.weight ?? 1];
    /* Whoever is twice as heavy goes half as far, and who weighs nothing here is not moved: a wall of a man, or somebody who has hold of a rail. */
    const goes = mine > 0 ? (theirs > 0 ? theirs / (mine + theirs) : 1) : 0;
    const other = theirs > 0 ? 1 - goes : 0;
    const { another } = this;
    another.touch = two.touch;
    another.model = two.at;
    another.mine = one.at;
    let wants = 0;
    /* How far apart they are drawn already in this frame. */
    let put = 0;
    if (isStanding && goes + other > 0)
      for (let k = 0; k < TIMES && wants < MOST; k += 1) {
        this.move(one.at, two.at, (wants - put) * goes, (wants - put) * other);
        put = wants;
        const deep = one.touch.overlaps(another) - PRESS;
        if (deep < 0.002) break;
        wants = Math.min(MOST, wants + Math.max(0.02, deep));
      }
    /* Out at once and back in its own time, as a spring does that never goes past. */
    const w = 2 / (wants > this.much ? COMES : GOES);
    const step = w * dtSec;
    const e = 1 / (1 + step + 0.48 * step * step + 0.235 * step * step * step);
    const change = this.much - wants;
    const by = (this.speed + w * change) * dtSec;
    this.speed = (this.speed - w * by) * e;
    this.much = wants + (change + by) * e;
    this.move(one.at, two.at, (this.much - put) * goes, (this.much - put) * other);
  }

  /** One a little one way and the other the other. */
  private move(one: Float32Array, two: Float32Array, mine: number, theirs: number): void {
    one[12] = (one[12] as number) + this.x * mine;
    one[14] = (one[14] as number) + this.z * mine;
    two[12] = (two[12] as number) - this.x * theirs;
    two[14] = (two[14] as number) - this.z * theirs;
  }

  /** The line they are drawn apart along, turned toward the one between their middles: at once while they are hardly apart, and else in its own time. */
  private follow(x: number, z: number, dt: number): void {
    const far = Math.sqrt(x * x + z * z);
    const isNew = this.x === 0 && this.z === 0;
    if (far < 1e-3) {
      if (isNew) this.x = 1;
      return;
    }
    const over = Math.atan2(this.x * z - this.z * x, this.x * x + this.z * z);
    const most = TURNS * dt;
    if (isNew || this.much < HARDLY || Math.abs(over) <= most) {
      this.x = x / far;
      this.z = z / far;
      return;
    }
    const by = over < 0 ? -most : most;
    const c = Math.cos(by);
    const s = Math.sin(by);
    const was = this.x;
    this.x = was * c - this.z * s;
    this.z = was * s + this.z * c;
  }
}

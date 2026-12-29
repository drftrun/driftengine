/**
 * How high a foot is carried over ground that is not flat, from where it is picked up to where it comes down.
 *
 * Whoever climbs a stair knows where a foot will be before they lift it. So a foot remembers where on the body it came down last and how long it was in the air, and from the picture it leaves the ground it is on its way to what is there: up early, for the edge
 * is in between, and down late, for the other edge is. It goes there as a thing that has weight, and never at another speed from one picture to the next. Looked for by how fast the foot goes at the moment, the next step was seen a tenth of a second before it
 * was there and the one after it as well: a leg that was out straight had to bend for it at once, and its knee was a hand's breadth ahead in the next picture.
 *
 * What it gives up is somebody who changes their mind in the middle of a step: they come down where they were going to and are put right on the ground. What would make it wrong is ground that is not there yet as a foot is lifted, a lift that comes.
 */
import { asBody, inWorld, spot } from './bodyPlace.ts';
import { smooth } from './footing.ts';

/** How long a step is and how far ahead of the body it ends, in seconds, for a foot that has not taken one yet. */
const [LONG, AHEAD] = [0.4, 0.28];
/** No step is shorter or longer than these. */
const [LEAST, MOST] = [0.18, 0.85];
/** From so much of its way on, one that is down goes by what is under it, and not by what it was going to. */
const COMES = 0.8;
/** By how much of its way a foot that goes up is up, and from how much of it on one that goes down goes down. */
const [EARLY, LATE] = [0.62, 0.34];
/** How soon a foot in the air is where it is to be, and one that carries somebody: a spring that never goes past it, in radians a second. */
const [CARRIES, LANDS] = [26, 45];
/** How much room it leaves over an edge, for legs of 0.8 metres. */
const CLEAR = 0.02;
/** Where between here and there it is asked what is in the way. */
const BETWEEN = [0.15, 0.3, 0.45, 0.6, 0.8];

/** What is known of a foot in one picture. Heights are over the body's own place, in the world. */
export interface FootNow {
  /** Its ball from the body, and in the world, and which way over the ground it points. */
  readonly ofX: number;
  readonly ofZ: number;
  readonly x: number;
  readonly z: number;
  readonly towardX: number;
  readonly towardZ: number;
  /** How far its heel is behind its ball. */
  readonly long: number;
  /** On its way over the ground, and not standing. */
  readonly swings: boolean;
  /** How high the movement has it, and how much of it is down. */
  readonly high: number;
  readonly down: number;
  /** What it would stand on where it is. */
  readonly under: number;
  /** How fast the body goes, and how much it is standing still. */
  readonly goesX: number;
  readonly goesZ: number;
  readonly still: number;
}

export class SwingFoot {
  private swings = false;
  private since = 0;
  private lasted = LONG;
  /** Where it came down last, from the body. Not a number until it did. */
  private landsX = Number.NaN;
  private landsZ = Number.NaN;
  private from = 0;
  private speed = 0;

  /** How near it is to coming down, from nought in the middle of its way to 1 a little before the end of it, and all the while it stands. */
  get lands(): number {
    return this.swings ? smooth((this.since / this.lasted - 0.5) / 0.35) : 1;
  }

  /** Nothing is known of where it was. */
  forget(): void {
    this.swings = false;
    this.since = this.speed = 0;
    this.landsX = this.landsZ = Number.NaN;
    this.lasted = LONG;
  }

  /** How high it is carried now, from how high it was: `is` and what is answered are over the body's own place. `k` is how large they are beside legs of 0.8 metres, and `under` says what a sole would stand on there. */
  carry(
    is: number,
    now: FootNow,
    k: number,
    dtSec: number,
    under: (x: number, z: number, towardX: number, towardZ: number, long: number) => number,
  ): number {
    if (now.swings && !this.swings) {
      this.since = 0;
      this.from = is;
    } else if (!now.swings && this.swings) {
      /* One that was off for a moment, or for longer than anybody steps, slipped or stood on one leg: neither says anything of the next step. */
      if (this.since > LEAST && this.since < MOST) {
        this.landsX = now.ofX;
        this.landsZ = now.ofZ;
        this.lasted = this.since;
      }
    }
    this.swings = now.swings;
    let to = now.under;
    if (now.swings) {
      this.since += dtSec;
      const ahead = this.aims(now, k, under);
      const there = smooth((this.since / this.lasted - COMES) / (1 - COMES));
      to += (ahead - to) * (1 - now.still) * (1 - now.down * there);
    }
    return this.springs(is, to, CARRIES + (LANDS - CARRIES) * (now.swings ? 0 : 1), dtSec);
  }

  /** The body went up so far since the last picture, and heights are told from it. */
  rose(by: number): void {
    this.from -= by;
  }

  /** How high it is to be at this moment for where it is going, and for what is in between. */
  private aims(
    now: FootNow,
    k: number,
    under: (x: number, z: number, towardX: number, towardZ: number, long: number) => number,
  ): number {
    const left = Math.max(0, this.lasted - this.since);
    const { goesX, goesZ, towardX, towardZ, long } = now;
    if (Number.isNaN(this.landsX)) {
      asBody(goesX * AHEAD, 0, goesZ * AHEAD);
      inWorld(now.ofX * 0.3 + (spot[0] as number), 0, spot[2] as number);
    } else inWorld(this.landsX, 0, this.landsZ);
    const x = (spot[0] as number) + goesX * left;
    const z = (spot[2] as number) + goesZ * left;
    const there = under(x, z, towardX, towardZ, long);
    if (Number.isNaN(there)) return now.under;
    const rises = there - this.from;
    const part = this.since / Math.max(this.since + left, 1e-3);
    const way = (p: number): number =>
      this.from + rises * (rises > 0 ? smooth(p / EARLY) : smooth((p - LATE) / (1 - LATE)));
    let to = way(part);
    let more = 0;
    for (const q of BETWEEN) {
      const over = under(now.x + (x - now.x) * q, now.z + (z - now.z) * q, towardX, towardZ, long);
      if (Number.isNaN(over)) continue;
      const has = way(part + (1 - part) * q) + now.high * (1 - q);
      more = Math.max(more, over + CLEAR * k - has);
    }
    to += more;
    return to;
  }

  private springs(is: number, to: number, rate: number, dtSec: number): number {
    const off = is - to;
    const by = (this.speed + rate * off) * dtSec;
    const left = Math.exp(-rate * dtSec);
    this.speed = (this.speed - rate * by) * left;
    return to + (off + by) * left;
  }
}

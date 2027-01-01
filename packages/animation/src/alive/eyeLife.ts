/**
 * What eyes do by themselves: small jumps from one place to another a few times in two seconds, and a blink now and then, sometimes two. Numbers alone, for
 * whoever has eyes that are not joints: `AwakeEyes` puts them on a skeleton.
 *
 * No two people are given the same `seed`, or a room of them blinks as one.
 */

/**
 * How far to a side and up a glance goes, in radians: mostly hardly at all, and one time in four somewhere, which is soon over. Farther than some eight degrees a head goes along, and held for seconds it was
 * somebody staring past whoever they talk to.
 */
const [NEAR, FAR] = [0.05, 0.15];
/** A blink shuts in this many seconds and opens in so many. */
const [SHUTS, OPENS] = [0.07, 0.14];

export class EyeLife {
  /** Where they are off to from where they look, to their own left and up, in radians. */
  aside = 0;
  up = 0;
  /** How far shut they are for a blink, 0 to 1. */
  blink = 0;
  private clock = 0;
  private nextGlance = 0;
  private nextBlink: number;
  private dice: number;

  constructor(seed: number) {
    this.dice = (seed * 2654435761) >>> 0 || 1;
    this.nextBlink = 0.6 + this.roll() * 3;
  }

  private roll(): number {
    this.dice = (Math.imul(this.dice, 1664525) + 1013904223) >>> 0;
    return this.dice / 4294967296;
  }

  /** On by so much. `isSteady` keeps them open, for somebody who aims, and `wanders` is how far their glances go, of 1. */
  step(dtSec: number, isSteady = false, wanders = 1): void {
    this.clock += dtSec;
    if (this.clock > this.nextGlance) {
      const isNear = this.roll() < 0.75;
      const far = (isNear ? NEAR : FAR) * wanders;
      this.aside = (this.roll() * 2 - 1) * far;
      this.up = (this.roll() * 2 - 1.15) * far * 0.5;
      this.nextGlance = this.clock + (isNear ? 0.5 + this.roll() * 2.6 : 0.3 + this.roll() * 0.7);
    }
    if (isSteady && this.nextBlink < this.clock + 0.4 && this.blink === 0)
      this.nextBlink = this.clock + 0.4;
    const since = this.clock - this.nextBlink;
    this.blink =
      since < 0 ? 0 : since < SHUTS ? since / SHUTS : Math.max(0, 1 - (since - SHUTS) / OPENS);
    if (since > SHUTS + OPENS) {
      this.blink = 0;
      this.nextBlink = this.clock + (this.roll() < 0.12 ? 0.12 : 1.6 + this.roll() * 4.4);
    }
  }

  /** They look somewhere else altogether, which is when people blink: soon, unless they have just done so. */
  looksAway(): void {
    if (this.nextBlink > this.clock + 0.5 && this.roll() < 0.6) this.nextBlink = this.clock + 0.02;
  }
}

const RAD = Math.PI / 180;
/** How far an eye turns: to either side, up, and down. */
const SIDE = 28 * RAD;
const HIGH = 17 * RAD;
const LOW = 24 * RAD;
/** From here on to its side something is let go of, and from there on not looked at: behind them. */
const [LEAVES, LEFT] = [60 * RAD, 110 * RAD];

/** How far an eye turns to its left and up for something that is at `x`, `y`, `z` from it, as a head has it that looks along +z: into `out`, in radians. */
export function eyeToward(
  x: number,
  y: number,
  z: number,
  out: { aside: number; up: number },
): void {
  const round = Math.atan2(x, z);
  const past = (Math.abs(round) - LEAVES) / (LEFT - LEAVES);
  const seen = 1 - Math.max(0, Math.min(1, past));
  out.aside = Math.max(-SIDE, Math.min(SIDE, round)) * seen;
  out.up = Math.max(-LOW, Math.min(HIGH, Math.atan2(y, Math.sqrt(x * x + z * z)))) * seen;
}

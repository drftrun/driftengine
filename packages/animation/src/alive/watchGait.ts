/**
 * Whether two legs do the same: how low the hips come on the left foot against how low on the right, over the steps somebody takes, and on which side of them each foot stands while it carries.
 *
 * From where a foot comes down to where the next does is a step, and the lowest the hips are in it is that foot's. Two legs that are bent each by a rule of its own carry a body that dips every other step, a finger's breadth of it, and everybody sees that
 * something is wrong with them and nobody what. The same for feet that come down on one line, or on each other's side: from the front both legs are a bow.
 *
 * **It is seen by how much of their stride it is**, which is what `bounce` is for: whoever walks goes up and down by four centimetres, and two of them more on one foot is a limp; a runner goes up and down by ten and sways by two at every bend.
 *
 * What it gives up is a single bad step, which is a stumble, and stairs and slopes, where steps and treads do not go together and each foot has its own: from level ground alone it is seen whether two legs do the same.
 */
/** So many steps of each foot before anything is said, or a turn on the spot is a limp. */
const STEPS = 3;

export class GaitWatch {
  /** How far the hips are lower on one foot than on the other, and how much farther out one foot stands than the other, in what it was told in. Nought while nobody can say. */
  uneven = 0;
  apart = 0;
  /** How far the hips go up and down in a step, on the whole. */
  bounce = 0;
  /** How far over on the other side of the hips each foot carries them, on the whole: below nought for one that is on its own side. */
  readonly over: [number, number] = [-Infinity, -Infinity];
  private readonly count = [0, 0];
  private readonly lows = [0, 0];
  private readonly outs = [0, 0];
  private readonly wasDown = [true, true];
  private side = -1;
  private low = Infinity;
  private top = -Infinity;
  private bounces = 0;
  private out = 0;
  private pictures = 0;

  /** A picture: which feet are on the ground, how high the hips are over the ground of each, and how far each is out to its own side of them. Where it is not level for both nothing is asked of the step. */
  see(
    isDown: readonly [boolean, boolean],
    high: readonly [number, number],
    out: readonly [number, number],
    isLevel = true,
  ): void {
    if (!isLevel) {
      /* What was counted before stays, and the step that is under way is none. */
      this.side = -1;
      this.wasDown.fill(true);
      return;
    }
    for (const foot of FEET) {
      const comesDown = isDown[foot] && !this.wasDown[foot];
      this.wasDown[foot] = isDown[foot];
      if (!comesDown) continue;
      if (this.side >= 0 && this.side !== foot) this.counts(this.side as 0 | 1);
      this.side = foot;
      this.low = Infinity;
      this.top = -Infinity;
      this.out = this.pictures = 0;
    }
    if (this.side < 0) return;
    const foot = this.side as 0 | 1;
    this.low = Math.min(this.low, high[foot]);
    this.top = Math.max(this.top, high[foot]);
    if (!isDown[foot]) return;
    this.out += out[foot];
    this.pictures += 1;
  }

  private counts(foot: 0 | 1): void {
    const { count, lows, outs, over } = this;
    /* Both came down in one picture, and nothing was seen of the first of them: a landing, and no step. */
    if (this.pictures === 0) return;
    count[foot]! += 1;
    lows[foot]! += this.low;
    outs[foot]! += this.out / this.pictures;
    this.bounces += this.top - this.low;
    this.bounce = this.bounces / (count[0]! + count[1]!);
    if (count[foot]! >= STEPS) over[foot] = -outs[foot]! / count[foot]!;
    if (count[0]! < STEPS || count[1]! < STEPS) return;
    this.uneven = Math.abs(lows[0]! / count[0]! - lows[1]! / count[1]!);
    this.apart = Math.abs(over[0] - over[1]);
  }

  clear(): void {
    for (const one of [this.count, this.lows, this.outs]) one.fill(0);
    this.over.fill(-Infinity);
    this.uneven = this.apart = this.bounce = this.bounces = 0;
    this.wasDown.fill(true);
    this.side = -1;
  }
}
const FEET = [0, 1] as const;

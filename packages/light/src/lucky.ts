/**
 * The few brightest rays of a place, held back until all of them are known, and none of them worth more than so many of the others.
 *
 * **A few centimetres of wall beside a lamp have hundreds of times the light of all the rest**, and hardly a ray meets them. The one that does carries what thousands should have shared: a place in
 * the air came out three times as bright as beside it, once in thirty places at a thousand rays each, and at thirty-two rays a stone of a wall had a bright patch with an edge.
 *
 * Only light that comes by way of a surface is held to it. What shines and is looked at straight, a glowing sign or the sky in a window, is as bright as it is, and few rays that find it are no
 * accident but how small it is.
 *
 * What it gives up is a part of what such a spot lights: it is bounded and no longer right on average. A room that is lit by one bright panel in a frame has three hundredths less than it should, and every
 * place in it is off by six hundredths at thirty-two rays where it was off by ten.
 */

/** How many are held: where a second one of the kind is among the rest, the first is measured by it. */
const HELD = 3;
/** One ray is worth at most so many times what the others are on average: a ceiling close over a lamp is some forty times as bright as its room, and that is right. And of a few rays, for a look, four times as many as there are. */
const AT_MOST = 200;
const OF_A_FEW = 4;
/** Numbers a ray is held in: its three colours, its way, how much it faces the surface, its share, what it brought beside that is added already, and how bright it is. */
const RAY = 10;
const BRIGHT = RAY - 1;

export type Ray = (
  part: number,
  r: number,
  g: number,
  b: number,
  dx: number,
  dy: number,
  dz: number,
  facing: number,
  share: number,
  /** How bright what the same ray looked at straight is, which is added already: a ray is one look and not two, or its place is taken to be surer than it is. */
  beside: number,
) => void;

export class LuckyRays {
  private readonly held: Float64Array;
  private readonly rest: Float64Array;
  private readonly parts: number;
  constructor(parts: number) {
    this.parts = parts;
    this.held = new Float64Array(parts * HELD * RAY);
    this.rest = new Float64Array(parts);
  }

  begin(): void {
    this.held.fill(0);
    this.rest.fill(0);
  }

  /** One ray's light of a part. Answers whether it is none of the brightest and is to be added now; the one it takes the place of goes on to `take`. */
  put(
    part: number,
    r: number,
    g: number,
    b: number,
    dx: number,
    dy: number,
    dz: number,
    facing: number,
    share: number,
    beside: number,
    take: Ray,
  ): boolean {
    const bright = (0.2126 * r + 0.7152 * g + 0.0722 * b) * facing * share;
    const { held, rest } = this;
    let least = part * HELD * RAY;
    for (let k = 1; k < HELD; k++) {
      const at = (part * HELD + k) * RAY;
      if ((held[at + BRIGHT] as number) < (held[least + BRIGHT] as number)) least = at;
    }
    const was = held[least + BRIGHT] as number;
    if (bright <= was) {
      rest[part] = (rest[part] as number) + bright;
      return true;
    }
    rest[part] = (rest[part] as number) + was;
    if (was > 0) this.give(part, least, 1, take);
    held[least] = r;
    held[least + 1] = g;
    held[least + 2] = b;
    held[least + 3] = dx;
    held[least + 4] = dy;
    held[least + 5] = dz;
    held[least + 6] = facing;
    held[least + 7] = share;
    held[least + 8] = beside;
    held[least + BRIGHT] = bright;
    return false;
  }

  /** The held ones of all `rays` that were sent, each for what it may be worth. */
  end(rays: number, take: Ray): void {
    const others = Math.max(1, rays - HELD);
    for (let part = 0; part < this.parts; part++) {
      const most = (Math.min(AT_MOST, OF_A_FEW * rays) * (this.rest[part] as number)) / others;
      for (let k = 0; k < HELD; k++) {
        const at = (part * HELD + k) * RAY;
        const bright = this.held[at + BRIGHT] as number;
        /* Where no other ray found any, there is nothing to measure it by. */
        if (bright > 0) this.give(part, at, most > 0 && bright > most ? most / bright : 1, take);
      }
    }
  }

  private give(part: number, at: number, by: number, take: Ray): void {
    const { held } = this;
    take(
      part,
      (held[at] as number) * by,
      (held[at + 1] as number) * by,
      (held[at + 2] as number) * by,
      held[at + 3] as number,
      held[at + 4] as number,
      held[at + 5] as number,
      held[at + 6] as number,
      held[at + 7] as number,
      held[at + 8] as number,
    );
  }
}

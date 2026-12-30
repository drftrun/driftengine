/** Rectangles put on pages, close together and never on each other, counted in whole texels. */

export interface Box {
  readonly width: number;
  readonly height: number;
}
export interface Spot {
  readonly x: number;
  readonly y: number;
}

/**
 * One page being filled from the top down: how far down it is taken, by stretches from the left to the right. A rectangle goes
 * where its lower edge comes out highest.
 */
export class Page {
  readonly width: number;
  readonly height: number;
  private stretches: { x: number; y: number; width: number }[];
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.stretches = [{ x: 0, y: 0, width }];
  }

  /** Put all of them, or none and answer null. In the order they are given, which should be from the tallest down. */
  put(boxes: readonly Box[]): Spot[] | null {
    const before = this.stretches.map((one) => ({ ...one }));
    const out: Spot[] = [];
    for (const box of boxes) {
      const spot = this.one(box);
      if (spot === null) {
        this.stretches = before;
        return null;
      }
      out.push(spot);
    }
    return out;
  }

  /** How far down and across anything goes. */
  get used(): Box {
    let width = 0;
    let height = 0;
    for (const { x, y, width: wide } of this.stretches) {
      height = Math.max(height, y);
      if (y > 0) width = Math.max(width, x + wide);
    }
    return { width, height };
  }

  private one({ width, height }: Box): Spot | null {
    let best = -1;
    let bestEnd = Infinity;
    let bestWaste = Infinity;
    let bestY = 0;
    const list = this.stretches;
    for (let i = 0; i < list.length; i++) {
      const { x } = list[i]!;
      if (x + width > this.width) break;
      let y = 0;
      let waste = 0;
      for (let j = i, left = width; left > 0; j++) {
        const one = list[j]!;
        if (one.y > y) {
          waste += (one.y - y) * (width - left);
          y = one.y;
        }
        waste += (y - one.y) * Math.min(left, one.width);
        left -= one.width;
      }
      const end = y + height;
      if (end > this.height || end > bestEnd || (end === bestEnd && waste >= bestWaste)) continue;
      best = i;
      bestEnd = end;
      bestWaste = waste;
      bestY = y;
    }
    if (best < 0) return null;
    const { x } = list[best]!;
    list.splice(best, 0, { x, y: bestEnd, width });
    let left = width;
    for (let i = best + 1; left > 0;) {
      const one = list[i]!;
      if (one.width <= left) {
        left -= one.width;
        list.splice(i, 1);
      } else {
        one.x += left;
        one.width -= left;
        left = 0;
      }
    }
    for (let i = Math.max(0, best - 1); i < Math.min(list.length - 1, best + 2);)
      if (list[i]!.y === list[i + 1]!.y) {
        list[i]!.width += list[i + 1]!.width;
        list.splice(i + 1, 1);
      } else i += 1;
    return { x, y: bestY };
  }
}

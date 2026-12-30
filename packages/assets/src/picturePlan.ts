/**
 * How large each picture of a level may be, for all of them to fit in what there is for them. Pure: sizes in, sizes out.
 *
 * **The largest gives way first**, by half its sides at a time, until the whole of it fits: a wall that covers the screen is seen at half its texels as a little softer, where a sign that had few to begin with would be unreadable at
 * half of those. Halving and not any ratio, since what is packed for a card already holds its own halves and a picture that is halved is averaged exactly.
 */
export interface PlannedPicture {
  readonly width: number;
  readonly height: number;
  /** Bytes to a texel as it will be held: 4 as it is, 1 packed, a half for a phone's opaque colour. */
  readonly bytesPerTexel: number;
  /** No side longer than this, whatever there is room for. */
  readonly mostSide?: number;
}

/** A side is never made shorter than this for want of room: below it nothing is saved that is worth having. */
const LEAST_SIDE = 64;

/** What one takes with its chain, which is a third more. */
export function pictureBytes(
  { width, height, bytesPerTexel }: PlannedPicture,
  halvings: number,
): number {
  const texels = Math.max(1, width >> halvings) * Math.max(1, height >> halvings);
  return Math.ceil((texels * bytesPerTexel * 4) / 3);
}

/** How many times to halve each, in their order. */
export function planHalvings(pictures: readonly PlannedPicture[], budget: number): number[] {
  const halvings = pictures.map(({ width, height, mostSide = Infinity }) => {
    let times = 0;
    while (Math.max(width, height) >> times > mostSide) times += 1;
    return times;
  });
  let total = 0;
  pictures.forEach((one, i) => {
    total += pictureBytes(one, halvings[i] as number);
  });
  while (total > budget) {
    let largest = -1;
    let most = 0;
    pictures.forEach((one, i) => {
      const times = halvings[i] as number;
      if (Math.max(one.width, one.height) >> (times + 1) < LEAST_SIDE) return;
      const bytes = pictureBytes(one, times);
      if (bytes > most) [largest, most] = [i, bytes];
    });
    if (largest < 0) break;
    halvings[largest] = (halvings[largest] as number) + 1;
    total += pictureBytes(pictures[largest] as PlannedPicture, halvings[largest] as number) - most;
  }
  return halvings;
}

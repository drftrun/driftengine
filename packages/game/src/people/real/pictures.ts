/**
 * The two pictures a real person needs, drawn from sums when somebody is first seen: the strands every card of hair is cut
 * from, and the pores of skin. So nothing is downloaded for them, and they are the same for everybody.
 */
import { dice } from './shape.ts';

export interface Picture {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray<ArrayBuffer>;
}

/**
 * Strands in four columns, from a full lock to a few stray hairs, roots at the foot: how light each is and where there is one,
 * and beside it how each takes light. Red is how much of it comes straight back, green how far the strand leans out of the way
 * the rest go, and blue how much of the sky gets to it, which is less than half in among the rest. Without the second every strand shines alike, and dark hair against the sun is blonde.
 */
export function strands(size = 512): { readonly color: Picture; readonly way: Picture } {
  const roll = dice(3);
  const shade = new Float32Array(size * size).fill(0.78);
  const cover = new Float32Array(size * size);
  const lean = new Float32Array(size * size).fill(0.5);
  const [tips, column] = [0.91, size / 4];
  const fine = size / 4096;
  for (const [k, [count, thick, least]] of (
    [
      [190, 7.2, 0.8],
      [120, 6.8, 0.62],
      [58, 6.2, 0.45],
      [11, 5.4, 0.6],
    ] as const
  ).entries())
    for (let i = 0; i < count; i += 1) {
      const [home, end] = [0.07 + roll() * 0.86, least + roll() * (1 - least)];
      const [starts, bend, at] = [roll() ** 1.6 * 0.13, 1.5 + roll() * 2.5, roll() * 6];
      const tone = Math.min(1, Math.max(0.42, 0.8 + (roll() + roll() - 1) * 0.36));
      const own = roll();
      const wide = thick * (0.7 + roll() * 0.65) * fine * 2;
      for (let row = 0; row < size * 0.945; row += 1) {
        const y = row / size / tips;
        if (y > end || y < starts) continue;
        /* They come together at a point, the way wet or handled hair does. */
        const pulls = home + (0.5 - home) * 0.34 * y ** 1.6 + 0.01 * Math.sin(y * bend + at) * y;
        const x = (k + pulls) * column;
        const fat = wide * Math.min(1, (end - y) / 0.3) ** 0.7 * Math.min(1, (y - starts) / 0.04);
        for (let c = Math.floor(x - fat / 2 - 1); c <= x + fat / 2 + 1; c += 1) {
          if (c < k * column + 1 || c >= (k + 1) * column - 1) continue;
          const on = Math.min(1, Math.max(0, fat / 2 + 0.5 - Math.abs(c + 0.5 - x)));
          if (on <= 0) continue;
          const j = row * size + c;
          const round = 1 - 0.35 * Math.min(1, Math.abs(c + 0.5 - x) / Math.max(fat / 2, 0.6)) ** 2;
          shade[j] = (shade[j] as number) * (1 - on) + tone * round * on;
          cover[j] = Math.max(cover[j] as number, on);
          lean[j] = (lean[j] as number) * (1 - on) + own * on;
        }
      }
    }
  /* Over the ends of them it is solid, for single hairs that are their own shape. */
  shade.fill(0.85, Math.ceil(size * 0.95) * size);
  cover.fill(1, Math.ceil(size * 0.95) * size);
  const data = new Uint8ClampedArray(size * size * 4);
  const way = new Uint8ClampedArray(size * size * 4);
  for (let row = 0; row < size; row += 1)
    for (let c = 0; c < size; c += 1) {
      const from = row * size + c;
      /* The picture's first row is its top, and the roots are at its foot. */
      const to = ((size - 1 - row) * size + c) * 4;
      const light = (shade[from] as number) * 255;
      data[to] = data[to + 1] = data[to + 2] = light;
      data[to + 3] = (cover[from] as number) * 255;
      way[to] = 26 + light * 0.2;
      way[to + 1] = (lean[from] as number) * 255;
      way[to + 2] = 34 + light * 0.5;
      way[to + 3] = 255;
    }
  return {
    color: { width: size, height: size, data },
    way: { width: size, height: size, data: way },
  };
}

/** Skin close to: pits side by side and creases between them, as which way each place faces. It repeats in both directions. */
export function pores(size = 256): Picture {
  const roll = dice(11);
  const high = new Float32Array(size * size);
  const put = (x: number, y: number, r: number, deep: number): void => {
    const reach = Math.ceil(r * 2.4);
    for (let j = -reach; j <= reach; j += 1)
      for (let i = -reach; i <= reach; i += 1) {
        const d = Math.hypot(i + x - Math.floor(x) - 0.5, j + y - Math.floor(y) - 0.5) / r;
        const at =
          ((((Math.floor(y) - j) % size) + size) % size) * size +
          ((((Math.floor(x) - i) % size) + size) % size);
        high[at] = (high[at] as number) - deep * Math.exp(-d * d);
      }
  };
  const cells = 26;
  for (let j = 0; j < cells; j += 1)
    for (let i = 0; i < cells; i += 1) {
      const [x, y] = [(i + 0.15 + roll() * 0.7) / cells, (j + 0.15 + roll() * 0.7) / cells];
      put(x * size, y * size, size / cells / 4.6, 0.5 + roll() * 0.9);
      put(
        x * size + size / cells / 2,
        y * size + size / cells / 2.4,
        size / cells / 2.6,
        -0.5 * roll(),
      );
    }
  const data = new Uint8ClampedArray(size * size * 4);
  const at = (x: number, y: number): number =>
    high[((y + size) % size) * size + ((x + size) % size)] as number;
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const [dx, dy] = [(at(x - 1, y) - at(x + 1, y)) * 0.55, (at(x, y - 1) - at(x, y + 1)) * 0.55];
      const l = Math.hypot(dx, dy, 1);
      data.set(
        [(dx / l) * 127 + 128, (dy / l) * 127 + 128, (1 / l) * 127 + 128, 255],
        (y * size + x) * 4,
      );
    }
  return { width: size, height: size, data };
}

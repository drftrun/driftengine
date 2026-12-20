/**
 * The lace foam is cut from, as a square that tiles: the threads of water between bubbles, over two sizes of bubble.
 *
 * Foam on water is bubbles that have drained, and what is left of it is the web their walls make: threads that meet three
 * at a time round holes of every size, thick where much is left and broken where little is. So a texel says how near it is to
 * a wall between two cells of a scattered set of points (the nearest but one less the nearest, Worley's web), of big cells
 * and of small ones inside them.
 *
 * **And then every value is given the share of the square below it**, so that cutting at one minus a share covers exactly
 * that share. What asks for a third of the water under foam gets a third of it, whatever the web looks like, and its mips
 * tend to one half as a pixel takes more of it in, which is how the water knows to stop cutting and tint instead.
 *
 * Made once, with the fine waves it shares a texture with. What it gives up: its cells do not pop and join as bubbles do;
 * the water reads it at two scales that drift apart, which opens and closes holes the same.
 */

/** A number from 0 to 1 for a cell of a grid that repeats, the same on every engine. */
function scattered(i: number, j: number, salt: number): number {
  let h = Math.imul(i + 1, 374761393) ^ Math.imul(j + 1, 668265263) ^ Math.imul(salt, 2147483629);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const wrap = (t: number): number => t - Math.floor(t);

/** How near every texel of a square is to a wall between cells, `across` of them on a side: 1 on a wall, 0 well inside. */
function web(
  wave: Float32Array,
  across: number,
  salt: number,
  out: Float32Array,
  weight: number,
): void {
  const size = wave.length;
  const last = size - 1;
  const px = new Float32Array(across * across);
  const pz = new Float32Array(across * across);
  for (let j = 0; j < across; j += 1)
    for (let i = 0; i < across; i += 1) {
      px[j * across + i] = i + scattered(i, j, salt);
      pz[j * across + i] = j + scattered(i, j, salt + 1);
    }
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      /* The square bent before the cells are laid on it, or they stand in the rows they were scattered from. */
      const bentX =
        0.035 * (wave[(2 * y + x) & last] as number) +
        0.018 * (wave[(5 * y - 3 * x) & last] as number);
      const bentY =
        0.035 * (wave[(2 * x - y) & last] as number) +
        0.018 * (wave[(5 * x + 2 * y) & last] as number);
      const u = wrap(x / size + bentX) * across;
      const v = wrap(y / size + bentY) * across;
      const ci = Math.floor(u);
      const cj = Math.floor(v);
      let near = 9;
      let next = 9;
      for (let dj = -1; dj <= 1; dj += 1)
        for (let di = -1; di <= 1; di += 1) {
          const i = ci + di;
          const j = cj + dj;
          const wi = i < 0 ? i + across : i >= across ? i - across : i;
          const wj = j < 0 ? j + across : j >= across ? j - across : j;
          const dx = (px[wj * across + wi] as number) + (i - wi) - u;
          const dz = (pz[wj * across + wi] as number) + (j - wj) - v;
          const far = dx * dx + dz * dz;
          if (far < near) {
            next = near;
            near = far;
          } else if (far < next) next = far;
        }
      const wall = 1 - Math.min(1, (Math.sqrt(next) - Math.sqrt(near)) * 1.6);
      const at = y * size + x;
      out[at] = (out[at] as number) + wall * wall * weight;
    }
}

/** The most the web and the patches can come to. */
const MOST = 2.6;

/** The lace, `size` texels on a side, a power of two, every share of it from 0 to 255 as common as any other. */
export function makeFoamLace(size: number): Uint8Array {
  const last = size - 1;
  /* One turn of a sine, as long as a side: everything here that repeats over the square is read from it. */
  const wave = new Float32Array(size);
  for (let i = 0; i < size; i += 1) wave[i] = Math.sin((i / size) * 2 * Math.PI);
  const lace = new Float32Array(size * size);
  web(wave, 11, 11, lace, 1);
  web(wave, 27, 47, lace, 0.5);
  /* Foam lies in patches, and the web between them thins and breaks first. */
  for (let y = 0; y < size; y += 1) {
    const sway = Math.round(0.11 * size * (wave[(3 * y) & last] as number));
    for (let x = 0; x < size; x += 1) {
      const at = y * size + x;
      const patch =
        0.45 * (wave[(x + 2 * y + (size >> 2)) & last] as number) +
        0.35 * (wave[(3 * x - y + (size >> 1)) & last] as number) +
        0.3 * (wave[(2 * x + 5 * y + sway) & last] as number) +
        0.25 * (wave[(6 * x - 4 * y + sway * 2) & last] as number);
      lace[at] = Math.max(0, (lace[at] as number) + 0.5 + 0.2 * patch);
    }
  }
  /* Where each texel stands among all of them, in a few thousand steps: a sort of them all is ten times the work. */
  const steps = 4096;
  const below = new Uint32Array(steps + 1);
  for (const one of lace) {
    const step = 1 + Math.min(steps - 1, Math.floor((one / MOST) * steps));
    below[step] = (below[step] as number) + 1;
  }
  for (let i = 1; i <= steps; i += 1) below[i] = (below[i] as number) + (below[i - 1] as number);
  const out = new Uint8Array(size * size);
  for (let i = 0; i < out.length; i += 1) {
    const step = Math.min(steps - 1, Math.floor(((lace[i] as number) / MOST) * steps));
    const under = ((below[step] as number) + (below[step + 1] as number)) / 2;
    out[i] = Math.round((under / out.length) * 255);
  }
  return out;
}

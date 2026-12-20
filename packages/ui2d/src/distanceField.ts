/**
 * A picture of a letter, as the distance from its edge: what a glyph atlas made while a game runs holds.
 *
 * One raster of a letter is right at one size. The distance to its edge is right at any, with a shadow and an outline
 * read out of the same texels, which is what an interface that scales with the screen and hangs in the world needs.
 *
 * The exact Euclidean transform of Felzenszwalb and Huttenlocher, a pass down the columns and a pass along the rows, and
 * started from the raster's own antialiased edge rather than from a yes or a no: a texel half covered is half a texel from
 * the edge, and reading it as a whole one puts a step in every slanted stroke. What it gives up is a corner, which a single
 * distance rounds by about a texel, so a letter drawn much larger than it was rastered is rounded there. `glyphAtlas.ts`
 * keeps a second, larger raster for that.
 */

const FAR = 1e20;

/* Reused: a letter is a few thousand texels and they come in runs. Grown to the largest one asked for. */
let outside = new Float64Array(0);
let inside = new Float64Array(0);
let line = new Float64Array(0);
let heights = new Float64Array(0);
let places = new Int32Array(0);
let bounds = new Float64Array(0);

function makeRoom(texels: number, longest: number): void {
  if (outside.length < texels) {
    outside = new Float64Array(texels);
    inside = new Float64Array(texels);
  }
  if (line.length < longest) {
    line = new Float64Array(longest);
    heights = new Float64Array(longest);
    places = new Int32Array(longest);
    bounds = new Float64Array(longest + 1);
  }
}

/** The lower envelope of parabolas along one line of the grid, written back where the line was read. */
function sweep(grid: Float64Array, from: number, stride: number, count: number): void {
  places[0] = 0;
  bounds[0] = -FAR;
  bounds[1] = FAR;
  heights[0] = grid[from] as number;
  let last = 0;
  for (let q = 1; q < count; q += 1) {
    const height = (heights[q] = grid[from + q * stride] as number);
    const square = q * q;
    let cross = 0;
    do {
      const r = places[last] as number;
      cross = (height - (heights[r] as number) + square - r * r) / (2 * (q - r));
    } while (cross <= (bounds[last] as number) && (last -= 1) > -1);
    last += 1;
    places[last] = q;
    bounds[last] = cross;
    bounds[last + 1] = FAR;
  }
  let at = 0;
  for (let q = 0; q < count; q += 1) {
    while ((bounds[at + 1] as number) < q) at += 1;
    const r = places[at] as number;
    line[q] = (heights[r] as number) + (q - r) * (q - r);
  }
  for (let q = 0; q < count; q += 1) grid[from + q * stride] = line[q] as number;
}

function transform(grid: Float64Array, width: number, height: number): void {
  for (let x = 0; x < width; x += 1) sweep(grid, x, width, height);
  for (let y = 0; y < height; y += 1) sweep(grid, y * width, 1, width);
}

/**
 * Write the distance field of `coverage` (0 to 255, a byte a texel) into `out`, as many bytes.
 *
 * 128 is the edge, 255 is `reach` texels or more inside it and 0 as many outside. The raster has to have `reach` empty
 * texels round the letter, or the field is cut where it still says something.
 */
export function distanceField(
  coverage: ArrayLike<number>,
  width: number,
  height: number,
  reach: number,
  out: Uint8Array,
): void {
  const texels = width * height;
  makeRoom(texels, Math.max(width, height));
  for (let i = 0; i < texels; i += 1) {
    const part = (coverage[i] as number) / 255;
    if (part <= 0) {
      outside[i] = FAR;
      inside[i] = 0;
    } else if (part >= 1) {
      outside[i] = 0;
      inside[i] = FAR;
    } else {
      const off = 0.5 - part;
      outside[i] = off > 0 ? off * off : 0;
      inside[i] = off < 0 ? off * off : 0;
    }
  }
  transform(outside, width, height);
  transform(inside, width, height);
  for (let i = 0; i < texels; i += 1) {
    const away = Math.sqrt(outside[i] as number) - Math.sqrt(inside[i] as number);
    out[i] = Math.max(0, Math.min(255, Math.round(128 - (away * 127) / reach)));
  }
}

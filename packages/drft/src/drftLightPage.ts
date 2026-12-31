/**
 * `LMAP`: one page of baked light, as the renderer takes it. Added in 1.31, one chunk a page so that pages stream.
 *
 * A texel is an rgb9e5 word of how much light arrives and four bytes of where it comes from, which is what `createLightmap`
 * uploads: nothing is converted on the way, no picture is decoded and no canvas is asked, since a canvas may answer other
 * numbers than it was given. What comes out is what went in, to the bit.
 *
 * **Required**, so a reader before 1.31 refuses the file by name: without its light a level is nearly black, which is wrong and
 * not merely less.
 *
 * Every texel is told as its difference from what its neighbours on the left and above let expect, in the page's own numbers,
 * and the differences are coded a byte lane at a time (`planes.ts`). Light changes slowly, so most of them are next to nothing.
 *
 *     0  u32  width
 *     4  u32  height
 *     8  u32  what light is in it, a bit each: see `LIGHT_HOLDS`
 *    12  u32  how many lanes follow: 7, or 11 with a direction
 *    16  u32  a lane: how many bytes it takes here
 *    ..  the lanes, one after another: the exponent's difference, then green's, red's less green's and blue's less green's,
 *        two lanes each (low byte, high byte), then the direction's four
 *
 * A page with no direction has light that falls the same on every side of what it lies on, which is `(0, 0, 0, 1)`.
 */
import { DrftError, align } from './drftFormat.ts';
import { packPlane, unpackPlane } from './planes.ts';

/** What light a page may hold, by the bit it is: whoever draws leaves the same light of its own out. */
export const LIGHT_HOLDS = {
  /** The sun where it falls, with its shadow. */
  sun: 1,
  /** What the sun gives back from what it fell on. */
  bounce: 2,
  sky: 4,
  /** Lamps that stand still. */
  lamps: 8,
  /** Surfaces that glow. */
  glow: 16,
} as const;
/** What of the light a page holds, which the renderer then leaves out: the sky, the sun, lamps. */
export type LightKind = keyof typeof LIGHT_HOLDS;

/** A page of baked light, as `createLightmap` takes it. */
export interface DrftLightPage {
  readonly width: number;
  readonly height: number;
  /** An rgb9e5 word a texel, row by row from the top: how much light arrives, in the units every other light here has. */
  readonly irradiance: Uint32Array;
  /** Where it comes from, four bytes a texel, `v * 0.5 + 0.5`; absent for light without a direction. */
  readonly direction?: Uint8Array;
  readonly holds: readonly LightKind[];
}

const HEADER = 16;
/** `(0, 0, 0, 1)` as a page stores it. */
const EVEN = [128, 128, 128, 255] as const;

/** Every texel's direction where a page has none, which is what a renderer is given. */
export function evenDirection(texels: number): Uint8Array {
  const out = new Uint8Array(texels * 4);
  for (let i = 0; i < out.length; i++) out[i] = EVEN[i & 3] as number;
  return out;
}

const zigzag = (v: number): number => (v < 0 ? -2 * v - 1 : 2 * v);
const unzig = (v: number): number => (v & 1 ? -((v + 1) >> 1) : v >> 1);

/** What the value at a place should be, from its left, its upper and its upper left neighbour: a slope goes on, an edge does not. */
const expected = (left: number, up: number, corner: number): number => {
  if (left < up) return corner >= up ? left : corner <= left ? up : left + up - corner;
  return corner >= left ? up : corner <= up ? left : left + up - corner;
};

/** 2 to the power of each exponent there is, and one over it: a power worked out is a call a channel. */
const TIMES = Float64Array.from({ length: 32 }, (_, e) => 2 ** e);
const OVER = Float64Array.from({ length: 32 }, (_, e) => 2 ** -e);
/** A number's own exponent is read off its bits, which is exact where a logarithm is rounded. */
const NUMBER = new Float64Array(1);
const NUMBER_BITS = new Uint32Array(NUMBER.buffer);
const HIGH = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1 ? 1 : 0;

/**
 * What a texel is expected to be: its exponent, and red, green and blue at whichever exponent it then turns out to have. Holds
 * the light of the row above and of this one so far as numbers of the exponent nought.
 */
class Expects {
  private above: Float64Array;
  private here: Float64Array;
  private red = 0;
  private green = 0;
  private blue = 0;
  constructor(width: number) {
    /* One texel of nothing before the row, so that the first has a left neighbour like any other. */
    this.above = new Float64Array(width * 3 + 3);
    this.here = new Float64Array(width * 3 + 3);
  }
  /** Look at the texel at `x`; answers the exponent its light would have. */
  at(x: number): number {
    const { above, here } = this;
    const i = x * 3;
    if (x === 0) {
      /* The left of the first is what is over it, which for the very first row is nothing. */
      here[0] = above[0] = above[3] as number;
      here[1] = above[1] = above[4] as number;
      here[2] = above[2] = above[5] as number;
    }
    const red = expected(here[i] as number, above[i + 3] as number, above[i] as number);
    const green = expected(here[i + 1] as number, above[i + 4] as number, above[i + 1] as number);
    const blue = expected(here[i + 2] as number, above[i + 5] as number, above[i + 2] as number);
    this.red = red;
    this.green = green;
    this.blue = blue;
    const largest = red > green ? (red > blue ? red : blue) : green > blue ? green : blue;
    if (largest < 1) return 0;
    NUMBER[0] = largest;
    /* The exponent at which the largest of them has its nine bits. */
    const exponent = ((NUMBER_BITS[HIGH] as number) >>> 20) - 1023 - 8;
    return exponent < 0 ? 0 : exponent > 31 ? 31 : exponent;
  }
  /** Red, green and blue in their nine bits at `exponent`, one after the other from the lowest. */
  bits(exponent: number): number {
    const over = OVER[exponent] as number;
    const red = this.red * over + 0.5;
    const green = this.green * over + 0.5;
    const blue = this.blue * over + 0.5;
    return (
      (red < 511 ? red | 0 : 511) |
      ((green < 511 ? green | 0 : 511) << 9) |
      ((blue < 511 ? blue | 0 : 511) << 18)
    );
  }
  /** Keep what the texel at `x` really is. */
  keep(x: number, word: number): void {
    const { here } = this;
    const times = TIMES[word >>> 27] as number;
    const i = x * 3 + 3;
    here[i] = (word & 511) * times;
    here[i + 1] = ((word >>> 9) & 511) * times;
    here[i + 2] = ((word >>> 18) & 511) * times;
  }
  /** The row is done, and is the one above now. */
  next(): void {
    [this.above, this.here] = [this.here, this.above];
  }
}

/** How far a page's numbers may be from what they were, for one that is downloaded. Both nought where absent, which is to the bit. */
export interface LightPrecision {
  /** Of the 256 to 511 steps the brightest of a texel's three colours has: 2 is half a hundredth of its light, and less than a step of a screen. */
  readonly light?: number;
  /** Of the 255 steps each part of a direction has. */
  readonly direction?: number;
  /** Smaller again, for a reader of 1.32 and later: see `packPlane`. */
  readonly isSmallest?: boolean;
}
/** What nobody sees: half a hundredth of the light, and a degree of where it comes from. */
export const LIGHT_FINE: LightPrecision = { light: 2, direction: 2 };

/** The difference that is told where one may be `by` off: the nearest that comes in whole steps of that and what lies to either side of it. What a noisy one costs is how many there are to choose from. */
const nearly = (off: number, by: number): number => {
  const step = 2 * by + 1;
  return Math.sign(off) * Math.floor((Math.abs(off) + by) / step) * step;
};
const within = (value: number, most: number): number =>
  value < 0 ? 0 : value > most ? most : value;

/**
 * One `LMAP` block, for whoever writes a container without `writeDrft`.
 *
 * With a `precision` what is told of a texel is a little off, and the next one is told from what a reader has of it and not from what it was, so that nothing adds up. **The file is read by
 * every reader that knows a page**: it holds differences either way.
 */
export function buildLightPage(
  page: DrftLightPage,
  { light = 0, direction: sides = 0, isSmallest = false }: LightPrecision = {},
): Uint8Array {
  const { width, height, irradiance, direction, holds } = page;
  const texels = width * height;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1)
    throw new DrftError(`a light page is ${width} by ${height}`);
  if (irradiance.length !== texels || (direction !== undefined && direction.length !== texels * 4))
    throw new DrftError(
      `a light page of ${width} by ${height} wants ${texels} words and ${texels * 4} bytes of direction, and has ` +
        `${irradiance.length} and ${direction?.length ?? 'none'}`,
    );
  const lanes = Array.from(
    { length: direction === undefined ? 7 : 11 },
    () => new Uint8Array(texels),
  );
  const lane = (i: number): Uint8Array => lanes[i] as Uint8Array;
  const two = (at: number, texel: number, value: number): void => {
    const told = zigzag(value);
    lane(at)[texel] = told & 255;
    lane(at + 1)[texel] = told >> 8;
  };
  const expects = new Expects(width);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = y * width + x;
      const word = irradiance[t] as number;
      const exponent = word >>> 27;
      lane(0)[t] = zigzag(exponent - expects.at(x));
      const guess = expects.bits(exponent);
      const [r, g, b] = [guess & 511, (guess >>> 9) & 511, guess >>> 18] as const;
      /* What nothing falls on stays black. */
      const by = word === 0 ? 0 : light;
      const green = within(g + nearly(((word >>> 9) & 511) - g, by), 511) - g;
      const red = within(r + green + nearly((word & 511) - r - green, by), 511) - r;
      const blue = within(b + green + nearly(((word >>> 18) & 511) - b - green, by), 511) - b;
      two(1, t, green);
      two(3, t, red - green);
      two(5, t, blue - green);
      expects.keep(
        x,
        ((r + red) | ((g + green) << 9) | ((b + blue) << 18) | (exponent << 27)) >>> 0,
      );
    }
    expects.next();
  }
  if (direction !== undefined) turned(direction.slice(), width, lanes.slice(7), true, sides);
  let words = 0;
  for (const kind of holds) words |= LIGHT_HOLDS[kind];
  const packed = lanes.map((plane) => packPlane(plane, isSmallest));
  const start = HEADER + packed.length * 4;
  const out = new Uint8Array(align(packed.reduce((sum, one) => sum + one.length, start)));
  const view = new DataView(out.buffer);
  view.setUint32(0, width, true);
  view.setUint32(4, height, true);
  view.setUint32(8, words, true);
  view.setUint32(12, packed.length, true);
  let at = start;
  packed.forEach((one, i) => {
    view.setUint32(HEADER + i * 4, one.length, true);
    out.set(one, at);
    at += one.length;
  });
  return out;
}

/** The direction's four lanes from its bytes, or its bytes from the lanes. */
function turned(
  direction: Uint8Array,
  width: number,
  lanes: readonly Uint8Array[],
  out: boolean,
  by = 0,
): void {
  const texels = direction.length / 4;
  for (let c = 0; c < 4; c++) {
    const lane = lanes[c] as Uint8Array;
    for (let t = 0; t < texels; t++) {
      const at = t * 4 + c;
      const x = t % width;
      const left =
        x > 0 ? (direction[at - 4] as number) : t > 0 ? (direction[at - width * 4] as number) : 128;
      const up = t >= width ? (direction[at - width * 4] as number) : left;
      const corner = t >= width && x > 0 ? (direction[at - width * 4 - 4] as number) : up;
      const guess = expected(left, up, corner) & 255;
      if (out) {
        const is = direction[at] as number;
        const told = by === 0 ? is : within(guess + nearly(is - guess, by), 255);
        lane[t] = zigzag(((told - guess + 384) & 255) - 128) & 255;
        direction[at] = told;
      } else direction[at] = (guess + unzig(lane[t] as number)) & 255;
    }
  }
}

/** What `buildLightPage` wrote. */
export function readLightPage(
  buffer: ArrayBufferLike,
  offset: number,
  byteLength: number,
): DrftLightPage {
  if (byteLength < HEADER) throw new DrftError('LMAP is too short to hold its header');
  const view = new DataView(buffer, offset, byteLength);
  const width = view.getUint32(0, true);
  const height = view.getUint32(4, true);
  const words = view.getUint32(8, true);
  const count = view.getUint32(12, true);
  const texels = width * height;
  if (texels < 1 || texels > 1 << 28 || (count !== 7 && count !== 11))
    throw new DrftError(`LMAP is ${width} by ${height} in ${count} lanes`);
  let at = HEADER + count * 4;
  if (at > byteLength) throw new DrftError('LMAP ends inside its lanes');
  const lanes: Uint8Array[] = [];
  for (let i = 0; i < count; i++) {
    const length = view.getUint32(HEADER + i * 4, true);
    if (at + length > byteLength) throw new DrftError('LMAP has a lane that runs past its end');
    lanes.push(unpackPlane(new Uint8Array(buffer, offset + at, length), texels));
    at += length;
  }
  const [exponents, green, greenHigh, red, redHigh, blue, blueHigh] = lanes as [
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
    Uint8Array,
  ];
  const irradiance = new Uint32Array(texels);
  const expects = new Expects(width);
  for (let y = 0, t = 0; y < height; y++) {
    for (let x = 0; x < width; x++, t++) {
      const exponent = (expects.at(x) + unzig(exponents[t] as number)) & 31;
      const guess = expects.bits(exponent);
      const g = unzig((green[t] as number) | ((greenHigh[t] as number) << 8));
      const r = unzig((red[t] as number) | ((redHigh[t] as number) << 8)) + g;
      const b = unzig((blue[t] as number) | ((blueHigh[t] as number) << 8)) + g;
      const word =
        ((((guess & 511) + r) & 511) |
          (((((guess >>> 9) & 511) + g) & 511) << 9) |
          ((((guess >>> 18) + b) & 511) << 18) |
          (exponent << 27)) >>>
        0;
      irradiance[t] = word;
      expects.keep(x, word);
    }
    expects.next();
  }
  let direction: Uint8Array | undefined;
  if (count === 11) {
    direction = new Uint8Array(texels * 4);
    turned(direction, width, lanes.slice(7), false);
  }
  const holds = (Object.keys(LIGHT_HOLDS) as LightKind[]).filter(
    (kind) => words & LIGHT_HOLDS[kind],
  );
  return { width, height, irradiance, ...(direction === undefined ? {} : { direction }), holds };
}

/**
 * ETC1S blocks as the ones a device samples: BC1 and BC4 for a desktop, ETC2 and EAC for a phone.
 *
 * Nothing is unpacked into texels on the way. A block is four shades on one line, which is nearly what BC1 is
 * and exactly what ETC is, so each is worked out from the four and the pattern, and the many blocks that share
 * a colour share the work.
 */
import { SHADES, shadesOf, type Codebooks, type Slice } from './etc1s.ts';

/** For each eight-bit value, the two ends whose mixture one third of the way is nearest to it. */
function mixtures(bits: number): Uint8Array {
  const out = new Uint8Array(512);
  const most = (1 << bits) - 1;
  const wide = (v: number): number => (bits === 5 ? (v << 3) | (v >> 2) : (v << 2) | (v >> 4));
  for (let value = 0; value < 256; value++) {
    let best = Infinity;
    for (let a = 0; a <= most; a++) {
      for (let b = 0; b <= most; b++) {
        /* Of two pairs as near, the one closer together, which every device mixes most alike. */
        const off =
          Math.abs((2 * wide(a) + wide(b)) / 3 - value) + Math.abs(wide(a) - wide(b)) * 0.03;
        if (off >= best) continue;
        best = off;
        out[value * 2] = a;
        out[value * 2 + 1] = b;
      }
    }
  }
  return out;
}
let fives: Uint8Array | null = null;
let sixes: Uint8Array | null = null;

const to565 = (r: number, g: number, b: number): number =>
  (Math.round((r * 31) / 255) << 11) |
  (Math.round((g * 63) / 255) << 5) |
  Math.round((b * 31) / 255);

/** Four bytes of two bits a texel, with every shade's bits changed for what `map` gives it. */
function repattern(pattern: number, map: readonly number[]): number {
  let out = 0;
  for (let t = 0; t < 16; t++) {
    out |= (map[(pattern >>> (t * 2)) & 3] as number) << (t * 2);
  }
  return out >>> 0;
}

/** BC1 blocks, eight bytes each, `stride` apart from `offset`. */
export function toBc1(
  { colours, patterns }: Slice,
  books: Codebooks,
  out: Uint8Array,
  offset: number,
  stride: number,
): void {
  fives ??= mixtures(5);
  sixes ??= mixtures(6);
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
  const shades = new Uint8Array(12);
  const shade = (s: number, c: number): number => shades[s * 3 + c] as number;
  for (let i = 0; i < colours.length; i++) {
    const at = i * stride + offset;
    const pattern = books.patterns[patterns[i] as number] as number;
    shadesOf(books.colours, colours[i] as number, shades);
    let [low, high] = [3, 0];
    for (let t = 0; t < 16; t++) {
      const s = (pattern >>> (t * 2)) & 3;
      if (s < low) low = s;
      if (s > high) high = s;
    }
    if (low === high) {
      /* One colour, which a mixture of two others comes nearer than either end could. */
      const [r, g, b] = [shade(low, 0) * 2, shade(low, 1) * 2, shade(low, 2) * 2];
      let one = ((fives[r] as number) << 11) | ((sixes[g] as number) << 5) | (fives[b] as number);
      let two =
        ((fives[r + 1] as number) << 11) |
        ((sixes[g + 1] as number) << 5) |
        (fives[b + 1] as number);
      let texels = 0xaaaaaaaa;
      if (one < two) {
        [one, two] = [two, one];
        texels = 0xffffffff;
      } else if (one === two) texels = 0;
      view.setUint16(at, one, true);
      view.setUint16(at + 2, two, true);
      view.setUint32(at + 4, texels, true);
      continue;
    }
    let one = to565(shade(high, 0), shade(high, 1), shade(high, 2));
    let two = to565(shade(low, 0), shade(low, 1), shade(low, 2));
    /* Each shade by how far it is from one end to the other, in thirds, as BC1 numbers them. */
    const map = [0, 1, 2, 3].map((s) => {
      let along = 0;
      let long = 0;
      for (let c = 0; c < 3; c++) {
        const d = shade(low, c) - shade(high, c);
        along += (shade(s, c) - shade(high, c)) * d;
        long += d * d;
      }
      const third = long === 0 ? 0 : Math.min(Math.max(Math.round((along / long) * 3), 0), 3);
      return [0, 2, 3, 1][third] as number;
    });
    if (one < two) {
      [one, two] = [two, one];
      for (let s = 0; s < 4; s++) map[s] = (map[s] as number) ^ 1;
    } else if (one === two) map.fill(0);
    view.setUint16(at, one, true);
    view.setUint16(at + 2, two, true);
    view.setUint32(at + 4, repattern(pattern, map), true);
  }
}

/** BC4 blocks of one channel, eight bytes each: what BC3 and BC5 are halves of. */
export function toBc4(
  { colours, patterns }: Slice,
  books: Codebooks,
  out: Uint8Array,
  offset: number,
  stride: number,
): void {
  const shades = new Uint8Array(12);
  for (let i = 0; i < colours.length; i++) {
    const at = i * stride + offset;
    const pattern = books.patterns[patterns[i] as number] as number;
    shadesOf(books.colours, colours[i] as number, shades);
    let [low, high] = [3, 0];
    for (let t = 0; t < 16; t++) {
      const s = (pattern >>> (t * 2)) & 3;
      if (s < low) low = s;
      if (s > high) high = s;
    }
    const [one, two] = [shades[high * 3] as number, shades[low * 3] as number];
    out[at] = one;
    out[at + 1] = two;
    /* Eight steps from one end to the other, the first numbered 0, the last 1 and the rest from 2. */
    const map = [0, 1, 2, 3].map((s) => {
      if (one === two) return 0;
      const value = Math.min(Math.max(shades[s * 3] as number, two), one);
      const step = Math.round(((one - value) / (one - two)) * 7);
      return step === 0 ? 0 : step === 7 ? 1 : step + 1;
    });
    let bits = 0;
    let held = 0;
    let into = at + 2;
    for (let t = 0; t < 16; t++) {
      held |= (map[(pattern >>> (t * 2)) & 3] as number) << bits;
      bits += 3;
      while (bits >= 8) {
        out[into++] = held;
        held >>= 8;
        bits -= 8;
      }
    }
  }
}

/** ETC1 blocks, which every ETC2 device samples as they are: one colour for both halves, told by no difference. */
export function toEtc(
  { colours, patterns }: Slice,
  books: Codebooks,
  out: Uint8Array,
  offset: number,
  stride: number,
): void {
  /* ETC numbers its shades by sign and size, where these go from dark to light. */
  const number = [3, 2, 0, 1] as const;
  for (let i = 0; i < colours.length; i++) {
    const at = i * stride + offset;
    const which = (colours[i] as number) * 4;
    const pattern = books.patterns[patterns[i] as number] as number;
    const contrast = books.colours[which + 3] as number;
    for (let c = 0; c < 3; c++) out[at + c] = (books.colours[which + c] as number) << 3;
    out[at + 3] = (contrast << 5) | (contrast << 2) | 2;
    let high = 0;
    let low = 0;
    for (let t = 0; t < 16; t++) {
      const shade = number[(pattern >>> (t * 2)) & 3] as number;
      /* Down each column in turn, where the pattern goes along each row. */
      const bit = (t & 3) * 4 + (t >> 2);
      high |= (shade >> 1) << bit;
      low |= (shade & 1) << bit;
    }
    out[at + 4] = high >> 8;
    out[at + 5] = high;
    out[at + 6] = low >> 8;
    out[at + 7] = low;
  }
}

/** The eight steps of each of EAC's sixteen tables. */
const EAC = [
  [-3, -6, -9, -15, 2, 5, 8, 14],
  [-3, -7, -10, -13, 2, 6, 9, 12],
  [-2, -5, -8, -13, 1, 4, 7, 12],
  [-2, -4, -6, -13, 1, 3, 5, 12],
  [-3, -6, -8, -12, 2, 5, 7, 11],
  [-3, -7, -9, -11, 2, 6, 8, 10],
  [-4, -7, -8, -11, 3, 6, 7, 10],
  [-3, -5, -8, -11, 2, 4, 7, 10],
  [-2, -6, -8, -10, 1, 5, 7, 9],
  [-2, -5, -8, -10, 1, 4, 7, 9],
  [-2, -4, -8, -10, 1, 3, 7, 9],
  [-2, -5, -7, -10, 1, 4, 6, 9],
  [-3, -4, -7, -10, 2, 3, 6, 9],
  [-1, -2, -3, -10, 0, 1, 2, 9],
  [-4, -6, -8, -9, 3, 5, 7, 8],
  [-3, -5, -7, -9, 2, 4, 6, 8],
] as const;

/** The table, multiplier and steps nearest a block's four shades about its middle, by its contrast. */
let eac: { head: number; steps: number[] }[] | null = null;
function eacFor(contrast: number): { head: number; steps: number[] } {
  eac ??= SHADES.map((shades) => {
    let best = { head: 0, steps: [0, 0, 0, 0] };
    let least = Infinity;
    EAC.forEach((table, t) => {
      for (let by = 1; by < 16; by++) {
        let off = 0;
        const steps = shades.map((shade) => {
          let nearest = 0;
          table.forEach((step, k) => {
            if (Math.abs(step * by - shade) < Math.abs((table[nearest] as number) * by - shade)) {
              nearest = k;
            }
          });
          off += ((table[nearest] as number) * by - shade) ** 2;
          return nearest;
        });
        if (off >= least) continue;
        least = off;
        best = { head: (by << 4) | t, steps };
      }
    });
    return best;
  });
  return eac[contrast] as { head: number; steps: number[] };
}

/** EAC blocks of one channel, the alpha half of an ETC2 block. */
export function toEac(
  { colours, patterns }: Slice,
  books: Codebooks,
  out: Uint8Array,
  offset: number,
  stride: number,
): void {
  for (let i = 0; i < colours.length; i++) {
    const at = i * stride + offset;
    const which = (colours[i] as number) * 4;
    const pattern = books.patterns[patterns[i] as number] as number;
    const value = books.colours[which + 1] as number;
    const { head, steps } = eacFor(books.colours[which + 3] as number);
    out[at] = (value << 3) | (value >> 2);
    out[at + 1] = head;
    let bits = 0;
    let held = 0;
    let into = at + 2;
    for (let t = 0; t < 16; t++) {
      const texel = (t & 3) * 4 + (t >> 2);
      held = (held << 3) | (steps[(pattern >>> (texel * 2)) & 3] as number);
      bits += 3;
      while (bits >= 8) {
        bits -= 8;
        out[into++] = held >> bits;
      }
    }
  }
}

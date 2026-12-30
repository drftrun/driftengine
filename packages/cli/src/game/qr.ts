/** A text as a QR code, for a phone to read off the terminal: bytes, the lowest correction, up to 134 of them. */

/** By version from 1: bytes of data, of correction in each block, and how many blocks. */
const SIZES = [
  [19, 7, 1],
  [34, 10, 1],
  [55, 15, 1],
  [80, 20, 1],
  [108, 26, 1],
  [136, 18, 2],
] as const;
const ALIGNED = [0, 18, 22, 26, 30, 34];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = x & 128 ? ((x << 1) ^ 0x11d) & 255 : x << 1;
}
const times = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : EXP[LOG[a]! + LOG[b]!]!);

function corrected(data: Uint8Array, many: number): Uint8Array {
  let shape = new Uint8Array([1]);
  for (let i = 0; i < many; i++) {
    const next = new Uint8Array(shape.length + 1);
    shape.forEach((x, k) => {
      next[k] = next[k]! ^ x;
      next[k + 1] = next[k + 1]! ^ times(x, EXP[i]!);
    });
    shape = next;
  }
  const left = new Uint8Array(data.length + many);
  left.set(data);
  for (let i = 0; i < data.length; i++) {
    const lead = left[i]!;
    if (lead !== 0) shape.forEach((x, k) => (left[i + k] = left[i + k]! ^ times(x, lead)));
  }
  return left.slice(data.length);
}

/** The code as rows of dark and light. */
export function qrOf(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const version = SIZES.findIndex(([data]) => bytes.length + 2 <= data) + 1;
  if (version === 0)
    throw new Error(`${bytes.length} bytes are too many for a code that is read off a screen`);
  const [data, check, blocks] = SIZES[version - 1]!;
  const bits: number[] = [];
  const push = (value: number, count: number): void => {
    for (let i = count - 1; i >= 0; i--) bits.push((value >> i) & 1);
  };
  push(4, 4);
  push(bytes.length, 8);
  for (const byte of bytes) push(byte, 8);
  push(0, Math.min(4, data * 8 - bits.length));
  while (bits.length % 8 > 0) bits.push(0);
  const words = new Uint8Array(data);
  for (let i = 0; i < bits.length; i++)
    words[i >> 3] = words[i >> 3]! | (bits[i]! << (7 - (i & 7)));
  for (let i = bits.length / 8, k = 0; i < data; i++, k++) words[i] = k % 2 === 0 ? 0xec : 0x11;
  const each = data / blocks;
  const parts = Array.from({ length: blocks }, (_, b) => words.slice(b * each, (b + 1) * each));
  const checks = parts.map((part) => corrected(part, check));
  const all: number[] = [];
  for (let i = 0; i < each; i++) for (const part of parts) all.push(part[i]!);
  for (let i = 0; i < check; i++) for (const part of checks) all.push(part[i]!);

  const side = 17 + version * 4;
  const dark = Array.from({ length: side }, () => new Array<boolean>(side).fill(false));
  const fixed = Array.from({ length: side }, () => new Array<boolean>(side).fill(false));
  const set = (x: number, y: number, on: boolean): void => {
    if (x < 0 || y < 0 || x >= side || y >= side) return;
    dark[y]![x] = on;
    fixed[y]![x] = true;
  };
  for (const [cx, cy] of [
    [3, 3],
    [side - 4, 3],
    [3, side - 4],
  ] as const)
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const far = Math.max(Math.abs(x), Math.abs(y));
        set(cx + x, cy + y, far !== 2 && far !== 4);
      }
  for (let i = 8; i < side - 8; i++) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }
  const at = ALIGNED[version - 1]!;
  if (at > 0)
    for (let y = -2; y <= 2; y++)
      for (let x = -2; x <= 2; x++) set(at + x, at + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  set(8, side - 8, true);
  for (let i = 0; i < 9; i++) {
    if (!fixed[8]![i]) set(i, 8, false);
    if (!fixed[i]![8]) set(8, i, false);
  }
  for (let i = 0; i < 8; i++) {
    if (!fixed[8]![side - 1 - i]) set(side - 1 - i, 8, false);
    if (!fixed[side - 1 - i]![8]) set(8, side - 1 - i, false);
  }
  let bit = 0;
  for (let right = side - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let k = 0; k < side; k++) {
      const y = up ? side - 1 - k : k;
      for (const x of [right, right - 1]) {
        if (fixed[y]![x]) continue;
        const on = bit < all.length * 8 && ((all[bit >> 3]! >> (7 - (bit & 7))) & 1) === 1;
        bit += 1;
        /* Every other row turned over, which is one of the eight ways there are and good enough for a screen. */
        dark[y]![x] = on !== (y % 2 === 0);
      }
    }
  }
  /* Which correction and which way it was turned over: the lowest, and the second. */
  let rest = 0b01001 << 10;
  for (let i = 14; i >= 10; i--) if ((rest >> i) & 1) rest ^= 0x537 << (i - 10);
  const format = ((0b01001 << 10) | rest) ^ 0x5412;
  const on = (i: number): boolean => ((format >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) dark[i]![8] = on(i);
  dark[7]![8] = on(6);
  dark[8]![8] = on(7);
  dark[8]![7] = on(8);
  for (let i = 9; i < 15; i++) dark[8]![14 - i] = on(i);
  for (let i = 0; i < 8; i++) dark[8]![side - 1 - i] = on(i);
  for (let i = 8; i < 15; i++) dark[side - 15 + i]![8] = on(i);
  return dark;
}

/** For a terminal, two rows a line, light on dark as most are. */
export function printed(code: readonly (readonly boolean[])[]): string {
  const side = code.length;
  const is = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < side && y < side && code[y]![x] === true;
  const lines: string[] = [];
  for (let y = -2; y < side + 2; y += 2) {
    let line = '  ';
    for (let x = -2; x < side + 2; x++) {
      const [top, bottom] = [!is(x, y), !is(x, y + 1)];
      line += top && bottom ? '█' : top ? '▀' : bottom ? '▄' : ' ';
    }
    lines.push(line);
  }
  return lines.join('\n');
}

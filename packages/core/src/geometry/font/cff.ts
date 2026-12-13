/**
 * PostScript outlines: the `CFF ` table, whose curves have two control points each.
 *
 * Every glyph is a small program for a machine with a stack: numbers, then what to draw with them, with parts
 * that many glyphs share kept as routines. Read from Adobe's notes 5176, the container, and 5177, the machine.
 */
import type { GlyphContour, GlyphPath } from './outline.ts';

export type CffOutlines = (glyph: number) => GlyphPath;
type Dictionary = ReadonlyMap<number, readonly number[]>;

const CHAR_STRINGS = 17;
const PRIVATE = 18;
const SUBROUTINES = 19;
/** Two-byte operators are kept as twelve hundred and something. */
const CHARSTRING_TYPE = 1206;
const FD_ARRAY = 1236;
const FD_SELECT = 1237;
const DEEPEST = 12;

export function readCff(cff: DataView): CffOutlines {
  const names = indexAt(cff, cff.getUint8(2));
  const tops = indexAt(cff, names.end);
  const strings = indexAt(cff, tops.end);
  const shared = indexAt(cff, strings.end).entries;
  const top = dictionaryOf(tops.entries[0] ?? new DataView(new ArrayBuffer(0)));
  if ((top.get(CHARSTRING_TYPE)?.[0] ?? 2) !== 2)
    throw new Error(
      'readFont: its outlines are of the first kind of PostScript, which no OpenType font has',
    );
  const glyphs = indexAt(cff, top.get(CHAR_STRINGS)?.[0] ?? 0).entries;
  const routinesOf = (dictionary: Dictionary): DataView[] => {
    const [size, offset] = dictionary.get(PRIVATE) ?? [];
    if (size === undefined || offset === undefined) return [];
    const own = dictionaryOf(slice(cff, offset, size)).get(SUBROUTINES)?.[0];
    return own === undefined ? [] : indexAt(cff, offset + own).entries;
  };
  /* A font of many scripts splits its glyphs among several sets of routines, and says which each takes. */
  const parts = top.get(FD_ARRAY)?.[0];
  const routines =
    parts === undefined
      ? [routinesOf(top)]
      : indexAt(cff, parts).entries.map((entry) => routinesOf(dictionaryOf(entry)));
  const select = top.get(FD_SELECT)?.[0];
  return (glyph) => {
    const program = glyphs[glyph];
    if (program === undefined) return [];
    const part = select === undefined ? 0 : partOf(cff, select, glyph);
    return run(program, shared, routines[part] ?? []);
  };
}

const slice = (view: DataView, at: number, length: number): DataView =>
  new DataView(view.buffer, view.byteOffset + at, Math.min(length, view.byteLength - at));

/** A counted run of byte strings. */
function indexAt(cff: DataView, at: number): { entries: DataView[]; end: number } {
  const count = cff.getUint16(at);
  if (count === 0) return { entries: [], end: at + 2 };
  const size = cff.getUint8(at + 2);
  const offset = (i: number): number => {
    let value = 0;
    for (let b = 0; b < size; b++) value = value * 256 + cff.getUint8(at + 3 + i * size + b);
    return value;
  };
  const data = at + 2 + (count + 1) * size;
  const entries: DataView[] = [];
  for (let i = 0; i < count; i++)
    entries.push(slice(cff, data + offset(i), offset(i + 1) - offset(i)));
  return { entries, end: data + offset(count) };
}

function dictionaryOf(view: DataView): Dictionary {
  const out = new Map<number, readonly number[]>();
  let numbers: number[] = [];
  for (let at = 0; at < view.byteLength;) {
    const b = view.getUint8(at++);
    if (b <= 21) {
      out.set(b === 12 ? 1200 + view.getUint8(at++) : b, numbers);
      numbers = [];
    } else if (b === 28) {
      numbers.push(view.getInt16(at));
      at += 2;
    } else if (b === 29) {
      numbers.push(view.getInt32(at));
      at += 4;
    } else if (b === 30) {
      /* A decimal, a digit to each half of a byte. */
      let text = '';
      for (let done = false; !done && at < view.byteLength;) {
        const pair = view.getUint8(at++);
        for (const half of [pair >> 4, pair & 15]) {
          if (half === 15) {
            done = true;
            break;
          }
          text +=
            ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', 'E', 'E-', '', '-'][half] ?? '';
        }
      }
      numbers.push(Number(text));
    } else if (b <= 246) numbers.push(b - 139);
    else if (b <= 250) numbers.push((b - 247) * 256 + view.getUint8(at++) + 108);
    else numbers.push(-(b - 251) * 256 - view.getUint8(at++) - 108);
  }
  return out;
}

function partOf(cff: DataView, at: number, glyph: number): number {
  if (cff.getUint8(at) === 0) return cff.getUint8(at + 1 + glyph);
  const count = cff.getUint16(at + 1);
  for (let i = 0; i < count; i++) {
    const range = at + 3 + i * 3;
    if (glyph < cff.getUint16(range + 3)) return cff.getUint8(range + 2);
  }
  return 0;
}

/** How far a routine's number is from its place, by how many there are. */
const bias = (count: number): number => (count < 1240 ? 107 : count < 33900 ? 1131 : 32768);

/** Run one glyph's program, and answer what it drew. */
function run(program: DataView, shared: readonly DataView[], own: readonly DataView[]): GlyphPath {
  const path: GlyphContour[] = [];
  let runs: number[][] | null = null;
  let stack: number[] = [];
  let [x, y] = [0, 0];
  let hints = 0;
  let open = true;

  const move = (dx: number, dy: number): void => {
    [x, y] = [x + dx, y + dy];
    runs = [];
    path.push({ x, y, runs });
  };
  const line = (dx: number, dy: number): void => {
    [x, y] = [x + dx, y + dy];
    runs?.push([x, y]);
  };
  const curve = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void => {
    const [x1, y1] = [x + ax, y + ay];
    const [x2, y2] = [x1 + bx, y1 + by];
    [x, y] = [x2 + cx, y2 + cy];
    runs?.push([x1, y1, x2, y2, x, y]);
  };
  const n = (i: number): number => stack[i] ?? 0;

  const step = (code: DataView, depth: number): void => {
    for (let at = 0; at < code.byteLength && open;) {
      const b = code.getUint8(at++);
      if (b >= 32 || b === 28) {
        if (b === 28) {
          stack.push(code.getInt16(at));
          at += 2;
        } else if (b <= 246) stack.push(b - 139);
        else if (b <= 250) stack.push((b - 247) * 256 + code.getUint8(at++) + 108);
        else if (b <= 254) stack.push(-(b - 251) * 256 - code.getUint8(at++) - 108);
        else {
          stack.push(code.getInt32(at) / 65536);
          at += 4;
        }
        continue;
      }
      if (b === 10 || b === 29) {
        const routines = b === 10 ? own : shared;
        const called = routines[(stack.pop() ?? 0) + bias(routines.length)];
        if (called !== undefined && depth < DEEPEST) step(called, depth + 1);
        continue;
      }
      if (b === 11) return;
      const size = stack.length;
      switch (b) {
        /* A first number too many is the glyph's width, which `hmtx` says as well. */
        case 21:
          move(n(size - 2), n(size - 1));
          break;
        case 22:
          move(n(size - 1), 0);
          break;
        case 4:
          move(0, n(size - 1));
          break;
        case 1:
        case 3:
        case 18:
        case 23:
          hints += size >> 1;
          break;
        case 19:
        case 20:
          hints += size >> 1;
          at += (hints + 7) >> 3;
          break;
        case 5:
          for (let i = 0; i + 1 < size; i += 2) line(n(i), n(i + 1));
          break;
        case 6:
        case 7:
          for (let i = 0; i < size; i++) {
            if ((i % 2 === 0) === (b === 6)) line(n(i), 0);
            else line(0, n(i));
          }
          break;
        case 8:
          for (let i = 0; i + 5 < size; i += 6)
            curve(n(i), n(i + 1), n(i + 2), n(i + 3), n(i + 4), n(i + 5));
          break;
        case 24: {
          let i = 0;
          for (; i + 7 < size; i += 6)
            curve(n(i), n(i + 1), n(i + 2), n(i + 3), n(i + 4), n(i + 5));
          line(n(i), n(i + 1));
          break;
        }
        case 25: {
          let i = 0;
          for (; i + 7 < size; i += 2) line(n(i), n(i + 1));
          curve(n(i), n(i + 1), n(i + 2), n(i + 3), n(i + 4), n(i + 5));
          break;
        }
        case 26: {
          let i = size % 4;
          let aside = i === 1 ? n(0) : 0;
          for (; i + 3 < size; i += 4) {
            curve(aside, n(i), n(i + 1), n(i + 2), 0, n(i + 3));
            aside = 0;
          }
          break;
        }
        case 27: {
          let i = size % 4;
          let aside = i === 1 ? n(0) : 0;
          for (; i + 3 < size; i += 4) {
            curve(n(i), aside, n(i + 1), n(i + 2), n(i + 3), 0);
            aside = 0;
          }
          break;
        }
        case 30:
        case 31: {
          /* Curves that leave along one axis and arrive along the other, turn about. */
          let level = b === 31;
          for (let i = 0; i + 3 < size; i += 4, level = !level) {
            const last = size - i === 5 ? n(i + 4) : 0;
            if (level) curve(n(i), 0, n(i + 1), n(i + 2), last, n(i + 3));
            else curve(0, n(i), n(i + 1), n(i + 2), n(i + 3), last);
          }
          break;
        }
        case 12: {
          const flex = code.getUint8(at++);
          if (flex === 35) {
            curve(n(0), n(1), n(2), n(3), n(4), n(5));
            curve(n(6), n(7), n(8), n(9), n(10), n(11));
          } else if (flex === 34) {
            curve(n(0), 0, n(1), n(2), n(3), 0);
            curve(n(4), 0, n(5), -n(2), n(6), 0);
          } else if (flex === 36) {
            curve(n(0), n(1), n(2), n(3), n(4), 0);
            curve(n(5), 0, n(6), n(7), n(8), -(n(1) + n(3) + n(7)));
          } else if (flex === 37) {
            const [dx, dy] = [n(0) + n(2) + n(4) + n(6) + n(8), n(1) + n(3) + n(5) + n(7) + n(9)];
            curve(n(0), n(1), n(2), n(3), n(4), n(5));
            if (Math.abs(dx) > Math.abs(dy)) curve(n(6), n(7), n(8), n(9), n(10), -dy);
            else curve(n(6), n(7), n(8), n(9), -dx, n(10));
          }
          break;
        }
        case 14:
          open = false;
          break;
        default:
          break;
      }
      stack = [];
    }
  };
  step(program, 0);
  return path;
}

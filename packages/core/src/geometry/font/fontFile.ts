/**
 * A font file, opened: which glyph a character is, how wide each one is, how two stand together, and the curves
 * they are drawn with.
 *
 * TrueType (`.ttf`), OpenType with PostScript outlines (`.otf`), and the first font of a collection (`.ttc`),
 * which is what a system or a foundry hands out. A web font (`.woff`, `.woff2`) is one of those packed for a
 * download, and is refused by that name: give this the file it was packed from.
 *
 * **It lays characters side by side and no more.** A script whose letters join or change with their neighbours
 * needs a shaper, which this is not; each character is its own glyph, moved by the font's own kerning. A
 * variable font is read at its default weight.
 */
import { readCff, type CffOutlines } from './cff.ts';
import { readGlyf } from './glyf.ts';
import { readKerning, type Kerning } from './kerning.ts';
import type { GlyphPath } from './outline.ts';

/** A font, as `readFont` opens it. Lengths are in its own units, `unitsPerEm` of them to the em. */
export interface Font {
  readonly unitsPerEm: number;
  /** How far above and below the line its letters reach, the second below zero. */
  readonly ascent: number;
  readonly descent: number;
  /** What the font asks to be left between two lines, past those. */
  readonly lineGap: number;
  /** How tall a capital H is, or 0 where the font does not say. */
  readonly capHeight: number;
  readonly glyphCount: number;
  /** The glyph of a character, or 0, the box a font draws for what it does not have. */
  glyphOf(codePoint: number): number;
  /** How far the next glyph stands from this one. */
  advanceOf(glyph: number): number;
  /** What is added to that between two, mostly less than nothing. */
  kernOf(left: number, right: number): number;
  /** Its curves, each a closed line. Empty for a space. */
  pathOf(glyph: number): GlyphPath;
}

const fail = (why: string): never => {
  throw new Error(`readFont: ${why}`);
};

/** Open a font file's bytes. Throws, saying why, on what is not one. */
export function readFont(bytes: ArrayBuffer | Uint8Array): Font {
  const file = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.length < 12) fail('too short to be a font');
  let start = 0;
  const tag = tagAt(view, 0);
  if (tag === 'wOFF' || tag === 'wOF2') {
    fail(
      `a ${tag === 'wOFF' ? '.woff' : '.woff2'} is a font packed for a download; use its .ttf or .otf`,
    );
  }
  if (tag === 'ttcf') start = view.getUint32(12);
  const kind = view.getUint32(start);
  if (kind !== 0x00010000 && kind !== 0x4f54544f && kind !== 0x74727565) fail('not a font file');
  const tables = new Map<string, DataView>();
  const count = view.getUint16(start + 4);
  for (let i = 0; i < count; i++) {
    const at = start + 12 + i * 16;
    if (at + 16 > file.length) fail('its list of tables runs past its end');
    const [offset, length] = [view.getUint32(at + 8), view.getUint32(at + 12)];
    if (offset > file.length) continue;
    const size = Math.min(length, file.length - offset);
    tables.set(tagAt(view, at), new DataView(file.buffer, file.byteOffset + offset, size));
  }
  const table = (name: string): DataView => tables.get(name) ?? fail(`it has no '${name}' table`);

  const head = table('head');
  const hhea = table('hhea');
  const hmtx = table('hmtx');
  const glyphCount = table('maxp').getUint16(4);
  const measured = hhea.getUint16(34);
  if (measured === 0) fail('it measures no glyph');
  const os2 = tables.get('OS/2');
  const characters = readCharacters(table('cmap'));
  const kerning: Kerning = readKerning(tables.get('GPOS'), tables.get('kern'));
  const outlines = readOutlines(tables, head, glyphCount);

  return {
    unitsPerEm: head.getUint16(18) || fail('it has no units'),
    ascent: hhea.getInt16(4),
    descent: hhea.getInt16(6),
    lineGap: hhea.getInt16(8),
    capHeight:
      os2 !== undefined && os2.getUint16(0) >= 2 && os2.byteLength >= 90 ? os2.getInt16(88) : 0,
    glyphCount,
    glyphOf: (codePoint) => {
      const glyph = characters(codePoint);
      return glyph < glyphCount ? glyph : 0;
    },
    advanceOf: (glyph) => {
      const at = Math.min(Math.max(glyph, 0), measured - 1) * 4;
      return at + 2 <= hmtx.byteLength ? hmtx.getUint16(at) : 0;
    },
    kernOf: kerning,
    pathOf: outlines,
  };
}

function tagAt(view: DataView, at: number): string {
  return String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(at + i)));
}

function readOutlines(
  tables: ReadonlyMap<string, DataView>,
  head: DataView,
  glyphCount: number,
): (glyph: number) => GlyphPath {
  const [glyf, loca] = [tables.get('glyf'), tables.get('loca')];
  if (glyf !== undefined && loca !== undefined) {
    return readGlyf(glyf, loca, head.getInt16(50) !== 0, glyphCount);
  }
  const cff = tables.get('CFF ');
  if (cff === undefined) {
    return fail(
      tables.has('CFF2')
        ? 'its outlines are variable PostScript ones (CFF2), which this does not read; use a static cut of it'
        : 'it has no outlines, only pictures of letters',
    );
  }
  const read: CffOutlines = readCff(cff);
  return (glyph) => (glyph >= 0 && glyph < glyphCount ? read(glyph) : []);
}

/** Which glyph each character is, from the fullest of the maps a font holds. */
function readCharacters(cmap: DataView): (codePoint: number) => number {
  let best = { rank: -1, at: 0, symbols: false };
  for (let i = 0; i < cmap.getUint16(2); i++) {
    const [platform, encoding] = [cmap.getUint16(4 + i * 8), cmap.getUint16(6 + i * 8)];
    const at = cmap.getUint32(8 + i * 8);
    if (at + 4 > cmap.byteLength) continue;
    const format = cmap.getUint16(at);
    const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    /* Every character there is, before those of the first plane, before a font of symbols' own. */
    const rank =
      format === 12
        ? 4
        : format === 4
          ? unicode
            ? 3
            : 2
          : format === 6
            ? 1
            : format === 0
              ? 0
              : -1;
    if (rank > best.rank) best = { rank, at, symbols: platform === 3 && encoding === 0 };
  }
  if (best.rank < 0) fail('it does not say which glyph a character is, in a way this reads');
  const { at, symbols } = best;
  const format = cmap.getUint16(at);
  if (format === 12) return (code) => inGroups(cmap, at, code);
  if (format === 4) {
    return (code) => {
      const found = inSegments(cmap, at, code);
      /* A font of symbols keeps its letters in a corner of the private area, and says it is one. */
      return found !== 0 || !symbols || code > 0xff ? found : inSegments(cmap, at, 0xf000 + code);
    };
  }
  if (format === 6) {
    const [first, count] = [cmap.getUint16(at + 6), cmap.getUint16(at + 8)];
    return (code) =>
      code >= first && code < first + count ? cmap.getUint16(at + 10 + (code - first) * 2) : 0;
  }
  return (code) => (code < 256 ? cmap.getUint8(at + 6 + code) : 0);
}

function inGroups(cmap: DataView, at: number, code: number): number {
  let [low, high] = [0, cmap.getUint32(at + 12) - 1];
  while (low <= high) {
    const mid = (low + high) >> 1;
    const group = at + 16 + mid * 12;
    if (code < cmap.getUint32(group)) high = mid - 1;
    else if (code > cmap.getUint32(group + 4)) low = mid + 1;
    else return cmap.getUint32(group + 8) + code - cmap.getUint32(group);
  }
  return 0;
}

function inSegments(cmap: DataView, at: number, code: number): number {
  if (code > 0xffff) return 0;
  const twice = cmap.getUint16(at + 6);
  const [ends, starts] = [at + 14, at + 16 + twice];
  let [low, high] = [0, twice / 2 - 1];
  while (low < high) {
    const mid = (low + high) >> 1;
    if (code > cmap.getUint16(ends + mid * 2)) low = mid + 1;
    else high = mid;
  }
  const first = cmap.getUint16(starts + low * 2);
  if (code < first || code > cmap.getUint16(ends + low * 2)) return 0;
  const delta = cmap.getUint16(starts + twice + low * 2);
  const ranges = starts + twice * 2 + low * 2;
  const range = cmap.getUint16(ranges);
  if (range === 0) return (code + delta) & 0xffff;
  const entry = ranges + range + (code - first) * 2;
  const glyph = entry + 2 <= cmap.byteLength ? cmap.getUint16(entry) : 0;
  return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
}

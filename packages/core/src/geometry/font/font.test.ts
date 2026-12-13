/**
 * Fonts read and letters cut, against what fontTools and HarfBuzz say of the same files.
 *
 * `scripts/fixtures/font/cut.ttf` is ten glyphs of Roboto Slab Bold with TrueType outlines and `GPOS` kerning, and
 * `cut.otf` the same ten as PostScript outlines with an old `kern` table. The numbers here were read from them by
 * fontTools, and the kerned pairs by HarfBuzz, over which this reader was also run for every font on a machine
 * that has six hundred.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import type { MeshData } from '../../render/mesh.ts';
import { readFont, type Font } from './fontFile.ts';
import { buildFontMesh, buildGlyphMesh, layOutText, type LetterStyle } from './letters.ts';
import { flatten } from './outline.ts';
import { areaOf, drawnIn, fill, insetOf, regionsOf } from './regions.ts';

const open = (name: string): Font =>
  readFont(readFileSync(new URL(`../../../../../scripts/fixtures/font/${name}`, import.meta.url)));
const FONTS = { 'cut.ttf': open('cut.ttf'), 'cut.otf': open('cut.otf') };
const font = FONTS['cut.ttf'];
const glyph = (char: string, of: Font = font): number => of.glyphOf(char.codePointAt(0) ?? 0);

describe.each(Object.entries(FONTS))('%s', (name, of) => {
  it('SAYS WHAT EVERY LETTER IS, HOW WIDE, AND WHAT ITS OUTLINE HOLDS', () => {
    expect([of.unitsPerEm, of.ascent, of.descent, of.capHeight]).toEqual([2048, 2146, -555, 1456]);
    for (const [char, index, advance, area, left, low, right, high] of [
      ['A', 4, 1471, 926971, 41, 0, 1431, 1456],
      ['o', 10, 1148, 687868, 63, -21, 1084, 1102],
      ['B', 5, 1354, 1139659, 56, 0, 1301, 1456],
      /* Two parts put together, each moved. */
      ['é', 12, 1091, 760785, 67, -21, 1016, 1503],
      ['8', 3, 1115, 952305, 67, -21, 1059, 1477],
      ['i', 9, 660, 463078, 39, 0, 627, 1560],
    ] as const) {
      expect([glyph(char, of), of.advanceOf(index)], char).toEqual([index, advance]);
      const loops = flatten(of.pathOf(index), 0.5);
      const sum = Math.abs(loops.reduce((total, { points }) => total + areaOf(points) / 2, 0));
      expect(Math.abs(sum / area - 1), `${char}'s area`).toBeLessThan(0.002);
      const all = loops.flatMap(({ points }) => points);
      const [xs, ys] = [0, 1].map((axis) => all.filter((_, i) => i % 2 === axis)) as [
        number[],
        number[],
      ];
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      [left, low, right, high].forEach((edge, i) => {
        expect(Math.abs((box[i] as number) - edge), `${char}'s box`).toBeLessThan(2);
      });
    }
    expect(of.pathOf(glyph(' ', of)), 'a space is nothing to see').toEqual([]);
    expect(glyph('Z', of), 'and a letter it has not is the box').toBe(0);
  });

  it('KERNS WHAT IT SAYS IT KERNS', () => {
    const pairs =
      name === 'cut.ttf'
        ? { AV: -200, To: -79, 'T.': -258, Vo: -46, oB: 0 }
        : { AV: -123, To: -77, Vo: 0 };
    for (const [pair, wanted] of Object.entries(pairs)) {
      expect(of.kernOf(glyph(pair[0] as string, of), glyph(pair[1] as string, of)), pair).toBe(
        wanted,
      );
    }
  });
});

describe('what is not a font', () => {
  it('IS REFUSED WITH THE REASON, and a web font with what to use instead', () => {
    expect(() => readFont(new Uint8Array(4))).toThrow(/too short/);
    expect(() => readFont(new Uint8Array(64))).toThrow(/not a font/);
    const web = new Uint8Array(64);
    web.set([...'wOF2'].map((c) => c.charCodeAt(0)));
    expect(() => readFont(web)).toThrow(
      /\.woff2 is a font packed for a download; use its \.ttf or \.otf/,
    );
    const bytes = readFileSync(
      new URL('../../../../../scripts/fixtures/font/cut.ttf', import.meta.url),
    );
    expect(() => readFont(bytes.subarray(0, 100))).toThrow();
  });
});

describe('a shape', () => {
  const square = (x: number, y: number, size: number): number[] => [
    x,
    y,
    x + size,
    y,
    x + size,
    y + size,
    x,
    y + size,
  ];
  const loop = (points: number[]) => ({ points, corners: points.map(() => true) });
  const back = (points: number[]): number[] => {
    const out: number[] = [];
    for (let i = points.length - 2; i >= 0; i -= 2)
      out.push(points[i] as number, points[i + 1] as number);
    return out;
  };
  const filled = (loops: number[][]): number => {
    const points = loops.flat();
    const corners = fill(loops);
    let sum = 0;
    for (let t = 0; t < corners.length; t += 3) {
      const at = [0, 1, 2].flatMap((k) => {
        const i = (corners[t + k] as number) * 2;
        return [points[i] as number, points[i + 1] as number];
      });
      const area = areaOf(at) / 2;
      expect(area).toBeGreaterThan(0);
      sum += area;
    }
    return sum;
  };

  it('KNOWS ITS HOLES BY WHICH WAY THEY ARE DRAWN, whichever way that is', () => {
    const [outer, hole, island] = [square(0, 0, 10), back(square(2, 2, 6)), square(4, 4, 2)];
    for (const loops of [
      [outer, hole, island],
      [back(outer), back(hole), back(island)],
    ]) {
      const regions = regionsOf(loops.map(loop));
      expect(regions.map(({ loops: each }) => each.length).sort()).toEqual([1, 2]);
      /* A hundred, less thirty-six, and four in the middle. */
      const sum = regions.reduce(
        (total, region) => total + filled(region.loops.map((l) => [...l.points])),
        0,
      );
      expect(sum).toBeCloseTo(68, 9);
    }
  });

  it('IS FILLED TO ITS OWN AREA, round any number of holes', () => {
    const outer = square(0, 0, 10);
    const holes = [
      back(square(1, 1, 2)),
      back(square(6, 1, 3)),
      back(square(1, 6, 3)),
      back(square(6, 6, 2)),
    ];
    expect(filled([outer, ...holes])).toBeCloseTo(100 - 4 - 9 - 9 - 4, 9);
  });

  it('COMES IN EVENLY, AND A CORNER ROUNDER THAN THE STEP COMES TO A POINT AND NOT A KNOT', () => {
    expect(drawnIn(square(0, 0, 10), [1, 3])).toEqual([
      [1, 1, 9, 1, 9, 9, 1, 9],
      [3, 3, 7, 3, 7, 7, 3, 7],
    ]);
    /* A square whose corners are arcs of radius one, drawn in by two: a plain square, six across. */
    const round: number[] = [];
    for (const [cx, cy, turn] of [
      [9, 1, -90],
      [9, 9, 0],
      [1, 9, 90],
      [1, 1, 180],
    ] as const) {
      for (let k = 0; k <= 6; k++) {
        const angle = ((turn + k * 15) * Math.PI) / 180;
        round.push(cx + Math.cos(angle), cy + Math.sin(angle));
      }
    }
    const [inner] = drawnIn(round, [2]) ?? [];
    expect(areaOf(inner ?? []) / 2).toBeCloseTo(36, 6);
    for (const value of inner ?? [])
      expect(Math.min(Math.abs(value - 2), Math.abs(value - 8))).toBeLessThan(1e-6);
    expect(
      drawnIn(square(0, 0, 10), [6]),
      'and nothing is left of one drawn in past its middle',
    ).toBeNull();
  });

  it('TAKES NO MORE THAN IT IS THICK ENOUGH FOR', () => {
    const ring = regionsOf([loop(square(0, 0, 10)), loop(back(square(1, 1, 8)))])[0];
    if (ring === undefined) throw new Error('no ring');
    /* A frame one across, drawn in from both sides: half of one is all there is. */
    expect(insetOf(ring, [0.4]).share).toBe(1);
    const { share } = insetOf(ring, [2]);
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThanOrEqual(0.25);
  });
});

describe('solid letters', () => {
  const style: LetterStyle = { size: 2, depth: 0.25, color: [1, 1, 1] };
  /** The volume inside, and how much of the surface faces other than its light says. */
  function weigh(mesh: MeshData): { volume: number; wrong: number } {
    const { positions: p, normals: n, indices = [] } = mesh;
    let [volume, wrong] = [0, 0];
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (indices[t + k] as number) * 3) as [
        number,
        number,
        number,
      ];
      const edge = (to: number, axis: number): number =>
        (p[to + axis] as number) - (p[a + axis] as number);
      const face = [0, 1, 2].map((k) => {
        const [i, j] = [(k + 1) % 3, (k + 2) % 3];
        return edge(b, i) * edge(c, j) - edge(b, j) * edge(c, i);
      }) as [number, number, number];
      volume +=
        (face[0] * (p[a] as number) +
          face[1] * (p[a + 1] as number) +
          face[2] * (p[a + 2] as number)) /
        6;
      for (const at of [a, b, c]) {
        const facing =
          face[0] * (n[at] as number) +
          face[1] * (n[at + 1] as number) +
          face[2] * (n[at + 2] as number);
        if (facing < -1e-7) wrong++;
      }
    }
    return { volume, wrong };
  }

  it('HOLD WHAT THEIR OUTLINE TIMES THEIR DEPTH COMES TO, AND FACE OUT ALL OVER', () => {
    /* The area fontTools gives, in ems of 2,048, times an em of two metres squared and half a metre of depth. */
    for (const [char, area] of [
      ['B', 1139659],
      ['8', 952305],
      ['i', 463078],
      ['é', 760785],
    ] as const) {
      const { volume, wrong } = weigh(buildGlyphMesh(font, glyph(char), { ...style, bevel: 0 }));
      expect(Math.abs(volume / ((area / 2048 ** 2) * 4 * 0.5) - 1), char).toBeLessThan(0.008);
      expect(wrong, char).toBe(0);
    }
  });

  it('LOSE TO A BEVEL WHAT A BEVEL TAKES, and no letter grows for having one', () => {
    for (const bevelSteps of [1, 4]) {
      const bevelled = buildGlyphMesh(font, glyph('T'), { ...style, bevel: 0.02, bevelSteps });
      const { volume, wrong } = weigh(bevelled);
      const plain = weigh(buildGlyphMesh(font, glyph('T'), { ...style, bevel: 0 })).volume;
      const perimeter = flatten(font.pathOf(glyph('T')), 1).reduce((sum, { points }) => {
        for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
          sum += Math.hypot(
            (points[i] as number) - (points[j] as number),
            (points[i + 1] as number) - (points[j + 1] as number),
          );
        }
        return sum;
      }, 0);
      /* Along both edges: a triangle for one straight cut, and what a quarter circle leaves of a square for a round. */
      const cut = (bevelSteps === 1 ? 0.5 : 1 - Math.PI / 4) * 0.04 ** 2 * (perimeter / 1024) * 2;
      expect((plain - volume) / cut, `${bevelSteps} cuts`).toBeGreaterThan(0.9);
      expect((plain - volume) / cut, `${bevelSteps} cuts`).toBeLessThan(1.15);
      expect(wrong).toBe(0);
      const widest = (mesh: MeshData): number =>
        Math.max(...mesh.positions.filter((_, i) => i % 3 === 0));
      expect(widest(bevelled)).toBeCloseTo((1338 / 2048) * 2, 5);
    }
  });

  it('are round where the font is and sharp where it is not', () => {
    const ways = (char: string): number => {
      const { normals, positions } = buildGlyphMesh(font, glyph(char), { ...style, bevel: 0 });
      const seen = new Map<string, Set<string>>();
      for (let i = 0; i < normals.length; i += 3) {
        if (Math.abs(normals[i + 2] as number) > 0.5) continue;
        const [at, way] = [positions, normals].map((of) =>
          [...of.subarray(i, i + 3)].map((v) => v.toFixed(4)).join(),
        );
        (seen.get(at as string) ?? seen.set(at as string, new Set()).get(at as string))?.add(
          way as string,
        );
      }
      return [...seen.values()].filter((set) => set.size > 1).length;
    };
    /* A full stop is four corners at two heights, and an o has none at all. */
    expect(ways('.')).toBe(8);
    expect(ways('o')).toBe(0);
  });
});

describe('a line of text', () => {
  it('STANDS AS WIDE AS ITS LETTERS AND THEIR KERNING SAY, wherever its origin is put', () => {
    const size = 2048;
    const wide = 1471 - 200 + 1468;
    const at = (layout: object) => layOutText(font, 'AV', { size, ...layout });
    expect(at({}).width).toBe(wide);
    expect(at({ align: 'left' }).letters.map(({ x }) => x)).toEqual([0, 1471 - 200]);
    expect(at({}).letters[0]?.x).toBe(-wide / 2);
    expect(at({ align: 'right' }).letters[0]?.x).toBe(-wide);
    expect(at({ letterSpacing: 0.1 }).width).toBeCloseTo(wide + 204.8, 6);
    expect(at({ align: 'left' }).height).toBe(1456);
  });

  it('GOES DOWN A LINE AT A NEWLINE, the last on the ground or the whole about its middle', () => {
    const lines = layOutText(font, 'T\n \nB', { size: 2048, lineHeight: 1.5, align: 'left' });
    expect(lines.letters.map(({ char, y }) => [char, y])).toEqual([
      ['T', 6144],
      ['B', 0],
    ]);
    expect(lines.height).toBe(6144 + 1456);
    const middle = layOutText(font, 'T\nB', { size: 2048, lineHeight: 1.5, baseline: 'center' });
    const [top, bottom] = middle.letters.map(({ y }) => y) as [number, number];
    expect(top + 1456).toBeCloseTo(-bottom, 6);
  });

  it('is its letters in one mesh, each where it was laid', () => {
    const style = {
      size: 1,
      color: [1, 0, 0] as [number, number, number],
      sideColor: [0, 0, 1] as [number, number, number],
    };
    const whole = buildFontMesh(font, 'To.', style);
    const { letters } = layOutText(font, 'To.', style);
    const each = letters.map(({ glyph: of }) => buildGlyphMesh(font, of, style));
    expect(whole.positions.length).toBe(
      each.reduce((sum, { positions }) => sum + positions.length, 0),
    );
    const last = each[2] as MeshData;
    const from = whole.positions.length - last.positions.length;
    expect(whole.positions[from]).toBeCloseTo(
      (last.positions[0] as number) + (letters[2]?.x ?? 0),
      5,
    );
    const colours = new Set<string>();
    for (let i = 0; i < whole.colors.length; i += 3)
      colours.add([...whole.colors.subarray(i, i + 3)].join());
    expect([...colours].sort()).toEqual(['0,0,1', '1,0,0']);
  });
});

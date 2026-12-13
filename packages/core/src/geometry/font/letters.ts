/**
 * Words as solid letters, cut from a font's own outlines: a title that stands in the world, turns in the light
 * and throws a shadow.
 *
 * Every letter is its outline at both faces with a wall between, and a bevel where the two meet: round, or one
 * straight cut. A bevel is cut into the letter and not added around it, so a line of text is as wide and as heavy
 * as the font made it, and a stroke too thin to take the whole of one takes what it can.
 *
 * `layOutText` says where each letter goes, for a title whose letters move by themselves, and `buildGlyphMesh`
 * makes one; `buildFontMesh` is both, as one mesh. `buildTextMesh` is the other kind of solid text, from the
 * engine's own pixel font and with no file to load.
 */
import type { Vec3 } from '../../math/color.ts';
import type { MeshData } from '../../render/mesh.ts';
import { GrowableF32, GrowableU32 } from '../growable.ts';
import type { Font } from './fontFile.ts';
import { flatten } from './outline.ts';
import { fill, insetOf, normalsOf, regionsOf, type Region } from './regions.ts';

/** How a line of text is laid. Lengths are in ems, so they hold whatever size it is. */
export interface LetterLayout {
  /** The em, in metres: a capital is about seven tenths of it, and `Font.capHeight` says exactly. */
  readonly size: number;
  /** Where the origin is across: at the line's left, its middle or its right. The middle unless stated. */
  readonly align?: 'left' | 'center' | 'right';
  /** Where it is up: on the last line's baseline, or halfway up the capitals of all of them. On it unless stated. */
  readonly baseline?: 'bottom' | 'center';
  /** Added between every two letters. */
  readonly letterSpacing?: number;
  /** From one line to the next. What the font asks for, unless stated. */
  readonly lineHeight?: number;
}

/** How letters are cut. Lengths are in ems. */
export interface LetterStyle {
  /** The em, in metres. */
  readonly size: number;
  /** How thick they are. 0.2 unless stated. */
  readonly depth?: number;
  /** How far the bevel comes in at each face, and down the side. 0.02 unless stated, and 0 for none. */
  readonly bevel?: number;
  /** How many cuts round it: 3 unless stated, and 1 for a straight one. */
  readonly bevelSteps?: number;
  /** How far a curve may stray from the font's, 0.002 unless stated: smaller is rounder, and more triangles. */
  readonly tolerance?: number;
  readonly color: Vec3;
  /** The wall's and the bevel's. The face's unless stated. */
  readonly sideColor?: Vec3;
  readonly emissive?: number;
}

/** One letter of a laid-out text: what it is, which glyph, and where its own origin goes, in metres. */
export interface PlacedLetter {
  readonly char: string;
  readonly glyph: number;
  readonly x: number;
  readonly y: number;
}

/** A text laid out: its letters, and how much room they take. */
export interface LaidOutText {
  /** Every letter with something to see, in reading order. Spaces move what follows and are not here. */
  readonly letters: readonly PlacedLetter[];
  /** How wide the widest line is, and how high from the last baseline to the top of the first capitals. */
  readonly width: number;
  readonly height: number;
}

/** Where each letter of `text` goes. A line ends at a newline and nowhere else. */
export function layOutText(font: Font, text: string, layout: LetterLayout): LaidOutText {
  if (!(layout.size > 0))
    throw new Error(`layOutText needs a size above nothing, got ${layout.size}`);
  const scale = layout.size / font.unitsPerEm;
  const spacing = (layout.letterSpacing ?? 0) * layout.size;
  const drop =
    layout.lineHeight === undefined
      ? (font.ascent - font.descent + font.lineGap) * scale
      : layout.lineHeight * layout.size;
  const capitals = (font.capHeight > 0 ? font.capHeight : font.unitsPerEm * 0.7) * scale;
  const lines = text.split('\n');
  const height = drop * (lines.length - 1) + capitals;
  const letters: PlacedLetter[] = [];
  let width = 0;
  for (const [row, line] of lines.entries()) {
    const placed: { char: string; glyph: number; x: number }[] = [];
    let x = 0;
    let before = -1;
    for (const char of line) {
      const glyph = font.glyphOf(char.codePointAt(0) ?? 0);
      if (before >= 0) x += font.kernOf(before, glyph) * scale + spacing;
      placed.push({ char, glyph, x });
      x += font.advanceOf(glyph) * scale;
      before = glyph;
    }
    width = Math.max(width, x);
    const across = layout.align === 'left' ? 0 : layout.align === 'right' ? -x : -x / 2;
    const up = (lines.length - 1 - row) * drop - (layout.baseline === 'center' ? height / 2 : 0);
    for (const letter of placed) {
      if (font.pathOf(letter.glyph).length > 0)
        letters.push({ ...letter, x: letter.x + across, y: up });
    }
  }
  return { letters, width, height };
}

/**
 * `text` as one mesh: x along the line, y up it, z through it and centred, its face toward +z. Coordinates for a
 * texture run an em to the unit across the faces, and along and down the walls.
 */
export function buildFontMesh(
  font: Font,
  text: string,
  style: LetterStyle & LetterLayout,
): MeshData {
  const { letters } = layOutText(font, text, style);
  const out = new LetterWriter(style);
  const cut = new Map<number, Cut[]>();
  for (const { glyph, x, y } of letters) {
    const cuts = cut.get(glyph) ?? cutGlyph(font, glyph, style);
    cut.set(glyph, cuts);
    for (const each of cuts) out.add(each, x, y);
  }
  return out.finish();
}

/** One glyph as a mesh, about its own origin: where `PlacedLetter` says to put it. */
export function buildGlyphMesh(font: Font, glyph: number, style: LetterStyle): MeshData {
  const out = new LetterWriter(style);
  for (const each of cutGlyph(font, glyph, style)) out.add(each, 0, 0);
  return out.finish();
}

/** One shape of a letter, in metres: its lines, how they come in to the face, and the face. */
interface Cut {
  readonly region: Region;
  /** By row from the wall to the face: how far up it is, and how much it faces out and how much forward. */
  readonly rows: readonly { readonly z: number; readonly out: number; readonly up: number }[];
  /** Each loop's points at each row. */
  readonly loops: readonly (readonly (readonly number[])[])[];
  readonly face: { readonly points: readonly number[]; readonly triangles: readonly number[] };
  /** Whether a row's light runs on into the next, as round a bevel, or stops at an edge, as at a straight one. */
  readonly smooth: boolean;
}

function cutGlyph(font: Font, glyph: number, style: LetterStyle): Cut[] {
  const scale = style.size / font.unitsPerEm;
  const half = ((style.depth ?? 0.2) * style.size) / 2;
  const bevel = Math.min(Math.max(style.bevel ?? 0.02, 0) * style.size, half);
  const steps = Math.min(Math.max(Math.round(style.bevelSteps ?? 3), 1), 16);
  const loops = flatten(
    font.pathOf(glyph),
    Math.max(style.tolerance ?? 0.002, 1e-5) * font.unitsPerEm,
  ).map(({ points, corners }) => ({ points: points.map((value) => value * scale), corners }));
  return regionsOf(loops).map((region) => {
    const still = region.loops.map(({ points }) => points);
    const wall = { z: half, out: 1, up: 0 };
    if (bevel === 0) {
      const face = { points: still.flat(), triangles: fill(still) };
      return { region, rows: [wall], loops: still.map((points) => [points]), face, smooth: false };
    }
    const turns = Array.from({ length: steps }, (_, i) => ((i + 1) / steps) * (Math.PI / 2));
    const inset = insetOf(
      region,
      turns.map((turn) => bevel * (steps === 1 ? 1 : 1 - Math.cos(turn))),
    );
    const taken = bevel * inset.share;
    if (taken === 0) {
      const { face } = inset;
      return { region, rows: [wall], loops: still.map((points) => [points]), face, smooth: false };
    }
    const rows = [
      { z: half - taken, out: 1, up: 0 },
      ...turns.map((turn) => ({
        z: half - taken + taken * (steps === 1 ? 1 : Math.sin(turn)),
        out: steps === 1 ? Math.SQRT1_2 : Math.cos(turn),
        up: steps === 1 ? Math.SQRT1_2 : Math.sin(turn),
      })),
    ];
    return {
      region,
      rows,
      loops: inset.loops.map((drawn, i) => [still[i] as number[], ...drawn]),
      face: inset.face,
      smooth: steps > 1,
    };
  });
}

/** One vertex up the wall: which row of points it stands on, how high, and how it faces. */
interface Rung {
  readonly row: number;
  readonly z: number;
  readonly out: number;
  readonly up: number;
}

class LetterWriter {
  private readonly positions = new GrowableF32();
  private readonly normals = new GrowableF32();
  private readonly colors = new GrowableF32();
  private readonly uvs = new GrowableF32();
  private readonly indices = new GrowableU32();
  private count = 0;
  private readonly side: Vec3;

  constructor(private readonly style: LetterStyle) {
    this.side = style.sideColor ?? style.color;
  }

  add(cut: Cut, x: number, y: number): void {
    this.addFaces(cut, x, y);
    /* From the back face to the front one, each stretch by itself where the light does not run on. */
    const { rows } = cut;
    const front = rows.map((row, i): Rung => ({ row: i, ...row }));
    const back = front.map((rung): Rung => ({ ...rung, z: -rung.z, up: -rung.up })).reverse();
    if (cut.smooth) this.addWalls(cut, [...back, ...front], x, y);
    else if (rows.length === 1) this.addWalls(cut, [...back, ...front], x, y);
    else {
      const [from, to] = [front[0] as Rung, front[1] as Rung];
      const slope = { out: to.out, up: to.up };
      this.addWalls(cut, [{ ...from, z: -from.z }, from], x, y);
      this.addWalls(cut, [{ ...from, ...slope }, to], x, y);
      const down = { out: slope.out, up: -slope.up };
      this.addWalls(
        cut,
        [
          { ...to, ...down, z: -to.z },
          { ...from, ...down, z: -from.z },
        ],
        x,
        y,
      );
    }
  }

  private vertex(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    color: Vec3,
    u: number,
    v: number,
  ): number {
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.colors.push(color[0], color[1], color[2]);
    this.uvs.push(u, v);
    return this.count++;
  }

  private addFaces(cut: Cut, x: number, y: number): void {
    const { points, triangles } = cut.face;
    const z = cut.rows.at(-1)?.z ?? 0;
    const { color, size } = this.style;
    for (const way of [1, -1]) {
      const first = this.count;
      for (let i = 0; i < points.length; i += 2) {
        const [px, py] = [(points[i] as number) + x, (points[i + 1] as number) + y];
        this.vertex(px, py, z * way, 0, 0, way, color, px / size, py / size);
      }
      for (let t = 0; t < triangles.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => first + (triangles[t + k] as number)) as [
          number,
          number,
          number,
        ];
        if (way > 0) this.indices.push(a, b, c);
        else this.indices.push(a, c, b);
      }
    }
  }

  /** A strip round every loop for each two rungs, its corners sharp where the letter's are and round between. */
  private addWalls(cut: Cut, rungs: readonly Rung[], x: number, y: number): void {
    const { size } = this.style;
    for (const [index, loop] of cut.region.loops.entries()) {
      const rows = cut.loops[index] as readonly (readonly number[])[];
      const n = loop.points.length / 2;
      const ways = normalsOf(loop.points);
      let along = 0;
      const column = (i: number, nx: number, ny: number): number => {
        const first = this.count;
        for (const { row, z, out, up } of rungs) {
          const points = rows[row] as readonly number[];
          const [px, py] = [(points[i * 2] as number) + x, (points[i * 2 + 1] as number) + y];
          this.vertex(px, py, z, nx * out, ny * out, up, this.side, along / size, z / size);
        }
        return first;
      };
      /* How a column faces at point `i`, seen from the edge numbered `edge`. */
      const facing = (i: number, edge: number): [number, number] => {
        const [ax, ay] = [ways[edge * 2] as number, ways[edge * 2 + 1] as number];
        if (loop.corners[i] === true) return [ax, ay];
        const other = edge === i ? (i + n - 1) % n : i;
        const [bx, by] = [ways[other * 2] as number, ways[other * 2 + 1] as number];
        const long = Math.hypot(ax + bx, ay + by) || 1;
        return [(ax + bx) / long, (ay + by) / long];
      };
      let left = column(0, ...facing(0, 0));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        along += Math.hypot(
          (loop.points[j * 2] as number) - (loop.points[i * 2] as number),
          (loop.points[j * 2 + 1] as number) - (loop.points[i * 2 + 1] as number),
        );
        const right = column(j, ...facing(j, i));
        for (let k = 0; k + 1 < rungs.length; k++) {
          this.indices.push(
            left + k,
            right + k,
            right + k + 1,
            left + k,
            right + k + 1,
            left + k + 1,
          );
        }
        left = loop.corners[j] === true && i + 1 < n ? column(j, ...facing(j, j)) : right;
      }
    }
  }

  finish(): MeshData {
    return {
      positions: this.positions.toTyped(),
      normals: this.normals.toTyped(),
      colors: this.colors.toTyped(),
      emissive: new Float32Array(this.count).fill(this.style.emissive ?? 0),
      uvs: this.uvs.toTyped(),
      indices: this.indices.toTyped(),
    };
  }
}

/**
 * One flat face of a level, covered with laid blocks: stones, bricks, tiles or boards, each with its edges broken and a joint round it that is lower than its face.
 *
 * **Where a joint runs is said by the place and not by the face**: courses are counted from nought, so they go on round a corner, over a door and into the next room as laid ones do. At an outer corner the two faces each make half of
 * the broken edge, and the halves meet; at an inner one a block runs into the other wall. Nothing shows between them from anywhere, which `level.test.ts` holds by counting.
 */
import type { LevelCells } from './levelCells.ts';
import type { LevelSurface } from './levelSurface.ts';

export interface LaidStyle {
  /** How long and how high one is, in metres. */
  readonly size: readonly [number, number];
  /** How far each course is moved along from the one under it, in lengths; `random` is boards cut as they came. */
  readonly bond: number | 'random';
  readonly joint: number;
  readonly depth: number;
  /** How wide the broken edge is. */
  readonly edge: number;
  /** How far one stands before or behind the next. */
  readonly uneven: number;
  /** 0 is new and 1 is a hundred years old: corners are gone and some stones have sunk. */
  readonly worn: number;
  readonly colour: readonly [number, number, number];
  readonly jointColour: readonly [number, number, number];
  /** How far one's colour is from the next, 0 to 1. */
  readonly vary: number;
  /** Courses run along z rather than x, for a floor or a ceiling. */
  readonly isTurned: boolean;
}

/** What a face is on: the plane, which way it looks, and what of it is there. */
export interface Face {
  readonly cells: LevelCells;
  /** The axis it looks along, and which way. */
  readonly axis: 0 | 1 | 2;
  readonly sign: 1 | -1;
  /** Which of the grid's planes. */
  readonly plane: number;
  /** The axes along the courses and across them. */
  readonly u: 0 | 1 | 2;
  readonly v: 0 | 1 | 2;
  /** By cell of the face: which style it has, or -1 where there is no face. */
  readonly style: (iu: number, iv: number) => number;
  /** Which style the face has that meets this one at an outer corner, on the side `du` or `dv` of a cell. */
  readonly round: (iu: number, iv: number, du: number, dv: number) => number;
  readonly mine: number;
  /** How far behind an inner corner a face goes on, unseen, so that no joint of the other one ends in nothing. */
  readonly behind: number;
}

/** What is past one side of a piece. */
const JOINT = 0;
const OUTER = 1;
const FLUSH = 2;
/** The same as flush for a block; what lies under it goes on behind. */
const INNER = 3;
/** The same as flush for a block, where the face goes on in another style: what lies under it is stepped up to that one's plane. */
const OTHER = 4;

/** Numbers of a place: the same for the same place, whatever was laid before. */
function chance(a: number, b: number, c: number, d: number): number {
  let h =
    Math.imul(a | 0, 0x9e3779b1) ^
    Math.imul(b | 0, 0x85ebca6b) ^
    Math.imul(c | 0, 0xc2b2ae35) ^
    Math.imul(d | 0, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

type Rect = readonly [u0: number, u1: number, v0: number, v1: number];

export function layBlocks(face: Face, style: LaidStyle, seed: number, into: LevelSurface): void {
  const { cells, u, v } = face;
  const us = cells.axes[u];
  const vs = cells.axes[v];
  layUnder(face, style, into);
  const [long, high] = style.size;
  const extent = extentOf(face);
  if (extent === null) return;
  const [a0, a1, b0, b1] = extent;
  const [low, top] = [vs[b0] as number, vs[b1] as number];
  const [left, right] = [us[a0] as number, us[a1] as number];
  /* A joint that would run close by a corner runs at it: what was left between them is too thin to be a stone. */
  const near = Math.max(style.edge * 2.5, arrisOf(face) + style.edge) + style.joint;
  const ends = (axis: readonly number[], value: number, size: number): number => {
    const reach = Math.min(near, size * 0.45);
    const at = cellAt(axis, value);
    for (const line of [axis[at] as number, axis[at + 1] as number])
      if (Math.abs(line - value) < reach) return line;
    return value;
  };
  for (let row = Math.floor(low / high) - 1; row * high < top + near; row += 1) {
    const slip =
      style.bond === 'random'
        ? chance(row, seed, 11, face.axis)
        : (((row * style.bond) % 1) + 1) % 1;
    const [v0, v1] = [
      Math.max(low, ends(vs, row * high, high)),
      Math.min(top, ends(vs, (row + 1) * high, high)),
    ];
    if (v1 - v0 < 1e-6) continue;
    for (
      let column = Math.floor(left / long - slip) - 1;
      (column + slip) * long < right + near;
      column += 1
    ) {
      const u0 = Math.max(left, ends(us, (column + slip) * long, long));
      const u1 = Math.min(right, ends(us, (column + 1 + slip) * long, long));
      if (u1 - u0 < 1e-6) continue;
      for (const piece of piecesOf(face, [u0, u1, v0, v1]))
        layOne(
          face,
          style,
          piece,
          chance(row, column, seed, face.plane * 3 + face.axis),
          [row, column, seed],
          into,
        );
    }
  }
}

function extentOf({
  cells,
  u,
  v,
  style,
  mine,
}: Face): readonly [number, number, number, number] | null {
  let [a0, a1, b0, b1] = [Infinity, -1, Infinity, -1];
  for (let b = 0; b < cells.counts[v]; b += 1)
    for (let a = 0; a < cells.counts[u]; a += 1)
      if (style(a, b) === mine) {
        a0 = Math.min(a0, a);
        a1 = Math.max(a1, a + 1);
        b0 = Math.min(b0, b);
        b1 = Math.max(b1, b + 1);
      }
  return a1 < 0 ? null : [a0, a1, b0, b1];
}

/** The cell of an axis that a place just inside it is in. */
function cellAt(axis: readonly number[], value: number): number {
  let [low, high] = [0, axis.length - 1];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if ((axis[middle] as number) <= value) low = middle;
    else high = middle;
  }
  return low;
}
const EPSILON = 1e-5;
/** Whether a place is on one of the level's own lines. */
function isLine(axis: readonly number[], value: number): boolean {
  const at = cellAt(axis, value + EPSILON);
  return (
    Math.abs((axis[at] as number) - value) < EPSILON * 2 ||
    Math.abs((axis[at + 1] as number) - value) < EPSILON * 2
  );
}

/** What is there of a block: all of it, or what a door has left, in as few pieces as each have one kind of neighbour on each side. */
function piecesOf(face: Face, [u0, u1, v0, v1]: Rect): Rect[] {
  const { cells, u, v, style, mine } = face;
  const [us, vs] = [cells.axes[u], cells.axes[v]];
  const [a0, a1] = [cellAt(us, u0 + EPSILON), cellAt(us, u1 - EPSILON)];
  const [b0, b1] = [cellAt(vs, v0 + EPSILON), cellAt(vs, v1 - EPSILON)];
  const wide = a1 - a0 + 1;
  const taken = new Uint8Array(wide * (b1 - b0 + 1));
  const isFree = (a: number, b: number): boolean =>
    style(a, b) === mine && taken[(b - b0) * wide + a - a0] === 0;
  const pieces: Rect[] = [];
  for (let b = b0; b <= b1; b += 1)
    for (let a = a0; a <= a1; a += 1) {
      if (!isFree(a, b)) continue;
      let [ae, be] = [a + 1, b + 1];
      while (ae <= a1 && isFree(ae, b)) ae += 1;
      grow: while (be <= b1) {
        for (let k = a; k < ae; k += 1) if (!isFree(k, be)) break grow;
        be += 1;
      }
      for (let y = b; y < be; y += 1)
        for (let x = a; x < ae; x += 1) taken[(y - b0) * wide + x - a0] = 1;
      split(
        face,
        [
          Math.max(u0, us[a] as number),
          Math.min(u1, us[ae] as number),
          Math.max(v0, vs[b] as number),
          Math.min(v1, vs[be] as number),
        ],
        pieces,
      );
    }
  return pieces;
}

/** A piece whose side has two kinds of neighbour is two pieces. */
function split(face: Face, piece: Rect, into: Rect[]): void {
  const [u0, u1, v0, v1] = piece;
  const { cells, u, v } = face;
  for (const side of [0, 1, 2, 3]) {
    const isAcross = side < 2;
    const axis = isAcross ? cells.axes[v] : cells.axes[u];
    const [from, to] = isAcross ? [v0, v1] : [u0, u1];
    let was = -1;
    for (let k = cellAt(axis, from + EPSILON); k <= cellAt(axis, to - EPSILON); k += 1) {
      const middle = (Math.max(from, axis[k] as number) + Math.min(to, axis[k + 1] as number)) / 2;
      const is = beyond(face, piece, side, middle);
      if (was >= 0 && is !== was) {
        const at = axis[k] as number;
        split(face, isAcross ? [u0, u1, v0, at] : [u0, at, v0, v1], into);
        split(face, isAcross ? [u0, u1, at, v1] : [at, u1, v0, v1], into);
        return;
      }
      was = is;
    }
  }
  into.push(piece);
}

/** What lies past a side at a place along it: 0 the low `u`, 1 the high one, 2 the low `v`, 3 the high one. */
function beyond(
  { cells, axis, sign, plane, u, v, style, round, mine }: Face,
  [u0, u1, v0, v1]: Rect,
  side: number,
  along: number,
): number {
  const [us, vs] = [cells.axes[u], cells.axes[v]];
  const isAcross = side < 2;
  const step = side % 2 === 0 ? -1 : 1;
  const edge = [u0, u1, v0, v1][side] as number;
  const own = isAcross ? us : vs;
  const inside = cellAt(own, edge - step * EPSILON);
  const line = own[step < 0 ? inside : inside + 1] as number;
  /* Its end is in the middle of a wall: the next block. */
  if (Math.abs(line - edge) > EPSILON * 2) return JOINT;
  const other = cellAt(isAcross ? vs : us, along);
  const [iu, iv] = isAcross ? [inside, other] : [other, inside];
  const [ju, jv] = isAcross ? [inside + step, other] : [other, inside + step];
  const next = style(ju, jv);
  if (next === mine) return JOINT;
  if (next >= 0) return OTHER;
  if (isSolid(cells, axis, sign > 0 ? plane : plane - 1, u, ju, v, jv)) return INNER;
  return round(iu, iv, isAcross ? step : 0, isAcross ? 0 : step) === mine ? OUTER : FLUSH;
}

export function isSolid(
  cells: LevelCells,
  axis: number,
  along: number,
  u: number,
  iu: number,
  v: number,
  iv: number,
): boolean {
  const { counts, solid } = cells;
  if (
    along < 0 ||
    iu < 0 ||
    iv < 0 ||
    along >= (counts[axis] as number) ||
    iu >= (counts[u] as number) ||
    iv >= (counts[v] as number)
  )
    return false;
  const at = [0, 0, 0];
  at[axis] = along;
  at[u] = iu;
  at[v] = iv;
  return (
    solid[((at[2] as number) * counts[1] + (at[1] as number)) * counts[0] + (at[0] as number)] === 1
  );
}

/** How wide such a strip is: a little more than what another face reaches behind the corner, which it hides. */
const arrisOf = ({ behind }: Face): number => behind * 1.05;
/**
 * The bed the blocks lie in: the whole of the face, lower by a joint's depth. Where the face ends at an outer corner whose other side is dressed otherwise, a strip of it stands up to the edge and the stones end against that: a joint
 * would run into the body of the other's stone.
 */
function layUnder(face: Face, style: LaidStyle, into: LevelSurface): void {
  const { depth, colour } = style;
  const arris = arrisOf(face);
  const strip = new Pen(face, into, colour);
  const bed = new Pen(face, into, style.jointColour);
  for (const piece of wholePieces(face)) {
    const sides = [0, 1, 2, 3].map((side) => beyond(face, piece, side, middleOf(piece, side)));
    const moved = (by: (kind: number) => number): Rect =>
      piece.map(
        (at, side) => at + (side % 2 === 0 ? -1 : 1) * by(sides[side] as number),
      ) as unknown as Rect;
    const low = moved((kind) =>
      kind === INNER ? face.behind : kind === OUTER ? -depth : kind === FLUSH ? -arris : 0,
    );
    bed.flat(low, -depth);
    /* What stands up from it goes to the edge itself: at a corner with a broken edge it is what closes the end of that. */
    const wide = moved((kind) => (kind === INNER ? face.behind : 0));
    for (const side of [0, 1, 2, 3]) {
      const kind = sides[side];
      if (kind !== FLUSH && kind !== OTHER) continue;
      const at = low[side] as number;
      const [from, to] = side < 2 ? [wide[2], wide[3]] : [wide[0], wide[1]];
      const n = side % 2 === 0 ? 1 : -1;
      const corner = (along: number, out: number): number =>
        side < 2 ? bed.put(at, along, out, n, 0, 0) : bed.put(along, at, out, 0, n, 0);
      const riser = [corner(from, -depth), corner(to, -depth), corner(to, 0), corner(from, 0)];
      bed.fan(side === 0 || side === 3 ? riser : riser.reverse());
      if (kind === FLUSH) {
        const [near, far] = [
          Math.min(at, piece[side] as number),
          Math.max(at, piece[side] as number),
        ];
        strip.flat(side < 2 ? [near, far, from, to] : [from, to, near, far], 0);
        /* Its end, where the face goes on past a door's head and the strip does not. */
        for (const end of side < 2 ? [2, 3] : [0, 1]) {
          if (sides[end] !== JOINT) continue;
          const past = piece[end] as number;
          const m = end % 2 === 0 ? -1 : 1;
          const tip = (across: number, out: number): number =>
            side < 2
              ? strip.put(across, past, out, 0, m, 0)
              : strip.put(past, across, out, m, 0, 0);
          const cap = [tip(near, 0), tip(near, -depth), tip(far, -depth), tip(far, 0)];
          strip.fan(end === 1 || end === 2 ? cap : cap.reverse());
        }
      }
    }
  }
}

/** A face with nothing laid on it: as few rectangles as it is. */
export function plainFace(
  face: Face,
  colour: readonly [number, number, number],
  into: LevelSurface,
): void {
  const pen = new Pen(face, into, colour);
  for (const piece of wholePieces(face)) {
    const [u0, u1, v0, v1] = piece.map(
      (at, side) =>
        at +
        (side % 2 === 0 ? -1 : 1) *
          (beyond(face, piece, side, middleOf(piece, side)) === INNER ? face.behind : 0),
    ) as unknown as Rect;
    pen.flat([u0, u1, v0, v1], 0);
  }
}
const middleOf = ([u0, u1, v0, v1]: Rect, side: number): number =>
  side < 2 ? (v0 + v1) / 2 : (u0 + u1) / 2;
function wholePieces(face: Face): Rect[] {
  const extent = extentOf(face);
  if (extent === null) return [];
  const [us, vs] = [face.cells.axes[face.u], face.cells.axes[face.v]];
  return piecesOf(face, [
    us[extent[0]] as number,
    us[extent[1]] as number,
    vs[extent[2]] as number,
    vs[extent[3]] as number,
  ]);
}

/** Puts corners on a face by where they are along it, across it and out of it, wound to be seen from the front whichever way it looks. */
class Pen {
  private readonly at = [0, 0, 0];
  private readonly turn = [0, 0, 0];
  private readonly base: number;
  private readonly isFlipped: boolean;
  shade = 1;
  du = 0;
  dv = 0;
  constructor(
    private readonly face: Face,
    private readonly into: LevelSurface,
    private readonly colour: readonly [number, number, number],
  ) {
    const { cells, axis, plane, u, v, sign } = face;
    this.base = cells.axes[axis][plane] as number;
    /* `u` by `v` looks along the axis when they follow it in order. */
    this.isFlipped = ((u + 1) % 3 === v ? 1 : -1) !== sign;
  }
  /** A corner; `nu`, `nv` lean its normal along and across, against one straight out. */
  put(u: number, v: number, out: number, nu = 0, nv = 0, straight = 1): number {
    const { face, at, turn, colour, shade } = this;
    at[face.axis] = this.base + face.sign * out;
    at[face.u] = u;
    at[face.v] = v;
    const long = Math.hypot(nu, nv, straight);
    turn[face.axis] = (face.sign * straight) / long;
    turn[face.u] = nu / long;
    turn[face.v] = nv / long;
    const [x, y, z] = at as [number, number, number];
    const [nx, ny, nz] = turn as [number, number, number];
    return this.into.corner(
      x,
      y,
      z,
      nx,
      ny,
      nz,
      colour[0] * shade,
      colour[1] * shade,
      colour[2] * shade,
      u + this.du,
      v + this.dv,
    );
  }
  /** A rectangle, so far out. */
  flat([u0, u1, v0, v1]: Rect, out: number): void {
    this.fan([
      this.put(u0, v0, out),
      this.put(u1, v0, out),
      this.put(u1, v1, out),
      this.put(u0, v1, out),
    ]);
  }
  /** Corners in order against the clock with `u` to the right and `v` up. */
  fan(corners: readonly number[]): void {
    for (let i = 2; i < corners.length; i += 1) {
      const [a, b, c] = [corners[0], corners[i - 1], corners[i]] as [number, number, number];
      if (this.isFlipped) this.into.triangle(a, c, b);
      else this.into.triangle(a, b, c);
    }
  }
}

/** Whether the wall round an outer corner goes on past the end of a piece as this one does, so that a joint here meets one there. */
function goesRound(
  { cells, u, v, round, mine }: Face,
  piece: Rect,
  corner: number,
  along: number,
): boolean {
  const [us, vs] = [cells.axes[u], cells.axes[v]];
  const step = (side: number): number => (side % 2 === 0 ? -1 : 1);
  const inside = (side: number): number =>
    cellAt(side < 2 ? us : vs, (piece[side] as number) - step(side) * EPSILON);
  const past = cellAt(along < 2 ? us : vs, (piece[along] as number) + step(along) * EPSILON);
  return corner < 2
    ? round(inside(corner), past, step(corner), 0) === mine
    : round(past, inside(corner), 0, step(corner)) === mine;
}
/** The last of a joint that would run into the body of the other wall's stone, over a door or under a sill: filled to the face, for as far as what lies behind that corner reaches. */
function fillEnd(
  pen: Pen,
  { joint, depth, edge }: LaidStyle,
  behind: number,
  piece: Rect,
  corner: number,
  along: number,
): void {
  const isU = corner < 2;
  const [at, line] = [piece[corner] as number, piece[along] as number];
  const inner = at + (corner % 2 === 0 ? 1 : -1) * Math.max(edge, behind * 1.05);
  const [a0, a1] = [Math.min(at, inner), Math.max(at, inner)];
  /* As wide as both broken edges, to where the stones' faces begin. */
  const [b0, b1] = [line - joint / 2 - edge, line + joint / 2 + edge];
  const [u0, u1, v0, v1] = isU ? [a0, a1, b0, b1] : [b0, b1, a0, a1];
  pen.flat([u0, u1, v0, v1], 0);
  for (const [x0, y0, x1, y1, nu, nv] of [
    [u0, v0, u1, v0, 0, -1],
    [u1, v0, u1, v1, 1, 0],
    [u1, v1, u0, v1, 0, 1],
    [u0, v1, u0, v0, -1, 0],
  ] as const)
    pen.fan([
      pen.put(x0, y0, 0, nu, nv, 0),
      pen.put(x0, y0, -depth, nu, nv, 0),
      pen.put(x1, y1, -depth, nu, nv, 0),
      pen.put(x1, y1, 0, nu, nv, 0),
    ]);
}

/** Each side, and the corners it goes from and to, against the clock. */
const ROUND = [
  [2, 0, 1],
  [1, 1, 2],
  [3, 2, 3],
  [0, 3, 0],
] as const;
/** The corners of a piece in order: which end of `u` and which of `v`. */
const CORNERS = [
  [0, 2],
  [1, 2],
  [1, 3],
  [0, 3],
] as const;

function layOne(
  face: Face,
  style: LaidStyle,
  piece: Rect,
  luck: number,
  [row, column, seed]: readonly [number, number, number],
  into: LevelSurface,
): void {
  const { joint, depth, uneven, worn, colour, vary } = style;
  const [u0, u1, v0, v1] = piece;
  const sides = [0, 1, 2, 3].map((side) => beyond(face, piece, side, middleOf(piece, side)));
  const { edge } = style;
  const isAtCorner = sides.includes(OUTER);
  /* What a corner has lost is never so much that nothing is left between it and the other one. */
  const least = Math.min(u1 - u0, v1 - v0) * 0.45;
  /* One at a corner, or beside another style, is where the other expects it, and one that runs into a wall is never behind it. */
  const lean =
    (luck * 2 - 1) * uneven -
    (chance(row, column, seed, 5) < worn * 0.12 ? uneven + depth * 0.4 : 0);
  const isHeld = isAtCorner || sides.includes(FLUSH) || sides.includes(OTHER);
  const out = isHeld ? 0 : Math.max(sides.includes(INNER) ? 0 : -depth * 0.7, lean);
  const tone = 1 + (chance(row, column, seed, 7) * 2 - 1) * vary;
  const pen = new Pen(face, into, colour);
  /* Each has its own part of the picture, or grain would run on from one stone into the next. */
  pen.du = Math.floor(chance(row, column, seed, 8) * 16) / 4;
  pen.dv = Math.floor(chance(row, column, seed, 9) * 16) / 4;

  const inward = [1, -1, 1, -1] as const;
  const front: number[] = [];
  const rims: { readonly end: readonly [number, number]; readonly fill: readonly number[] }[] = [];
  /* Against the strip along a corner that is dressed otherwise on its other side. */
  const place = (side: number, by: number): number =>
    (piece[side] as number) +
    (inward[side] as number) * (by + (sides[side] === FLUSH ? arrisOf(face) : 0));
  CORNERS.forEach(([su, sv], k) => {
    const kinds = [sides[su], sides[sv]] as [number, number];
    /* Not where another face or a door's head begins: what closes a joint there knows how wide it is. */
    const isWhole =
      isLine(face.cells.axes[face.u], piece[su]) || isLine(face.cells.axes[face.v], piece[sv]);
    const chip = (n: number): number =>
      worn > 0 && !isWhole ? chance(row * 4 + k, column, seed, n) ** 3 * worn * edge * 3 : 0;
    const inset = (kind: number, n: number): number =>
      kind === JOINT ? Math.min(least, joint / 2 + edge + chip(n)) : kind === OUTER ? edge : 0;
    const [fu, fv] = [place(su, inset(kinds[0], 21)), place(sv, inset(kinds[1], 22))];
    pen.shade = tone;
    front.push(pen.put(fu, fv, out));
    /* Where the broken edge of each side ends at this corner. */
    const [nu, nv] = [-(inward[su] as number), -(inward[sv] as number)];
    const half = edge / 2;
    const rim = (
      kind: number,
      side: number,
      other: number,
      otherKind: number,
      isU: boolean,
    ): number => {
      if (kind !== JOINT && kind !== OUTER) return -1;
      const own = place(side, kind === JOINT ? joint / 2 : half);
      /* Under a joint it runs to where the beds of both walls meet, which is as far in as a joint is deep. */
      const across = place(
        other,
        otherKind === JOINT ? joint / 2 : otherKind === OUTER ? (kind === JOINT ? depth : edge) : 0,
      );
      pen.shade = tone * (kind === JOINT ? 0.62 : 1 + worn * 0.22);
      const lean3 = isU ? ([nu, 0] as const) : ([0, nv] as const);
      return pen.put(
        isU ? own : across,
        isU ? across : own,
        kind === JOINT ? -depth : -half,
        lean3[0],
        lean3[1],
        kind === JOINT ? 0.4 : 1,
      );
    };
    const endU = rim(kinds[0], su, sv, kinds[1], true);
    const endV = rim(kinds[1], sv, su, kinds[0], false);
    const fill: number[] = [];
    if (kinds[0] === OUTER && kinds[1] === OUTER) {
      pen.shade = tone * (1 + worn * 0.22);
      const third = (edge * 2) / 3;
      fill.push(
        front[k] as number,
        endV,
        pen.put(place(su, third), place(sv, third), -third, nu, nv, 1),
        endU,
      );
    } else if (kinds.includes(OUTER) && kinds.includes(JOINT)) {
      fill.push(front[k] as number, endV, endU);
      const [corner, along] = kinds[0] === OUTER ? [su, sv] : [sv, su];
      if (!goesRound(face, piece, corner, along))
        fillEnd(pen, style, face.behind, piece, corner, along);
    }
    rims.push({ end: [endU, endV], fill });
  });
  pen.fan(front);
  /* Each side's broken edge, from one corner to the next. */
  for (const [side, from, to] of ROUND) {
    if (sides[side] !== JOINT && sides[side] !== OUTER) continue;
    const which = side < 2 ? 0 : 1;
    pen.fan([
      front[from] as number,
      rims[from]?.end[which] as number,
      rims[to]?.end[which] as number,
      front[to] as number,
    ]);
  }
  rims.forEach(({ fill }, k) => {
    if (fill.length === 0) return;
    /* Against the clock at two of the corners and with it at the other two. */
    pen.fan(k % 2 === 0 ? fill.slice().reverse() : fill);
  });
}

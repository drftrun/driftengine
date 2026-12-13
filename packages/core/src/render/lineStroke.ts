/**
 * Segments as strokes: which follow which, and which lie close enough to cover one pixel twice.
 *
 * A list of segments says nothing about the line it came from, and drawn one quad each it is cut at
 * every turn: a wedge of background on the outside of a corner and a darker patch on the inside, where
 * two quads overlap. What closes it is in the shader (`shaders/line.ts`), where every fragment works
 * out which segment of the stroke its pixel is nearest and is kept only by that one. This is the half
 * the shader cannot work out for itself, and it is the same on both backends: no GL here.
 *
 * **Which segments make a stroke is read off their ends.** A segment that starts exactly where the last
 * one ended continues it, and one that ends where its stroke began closes it, so a list written by
 * `setPolyline` is a stroke without saying so, and a batch of rain or of a wireframe's edges is as many
 * strokes as it has pieces. Exactly, because the two ends are one number copied twice.
 *
 * Everything lives in one block of texels the caller uploads, four words each: two a segment, then four
 * of candidates. Written in place, and only when something changed, so a stroke that stands still costs
 * a comparison a frame.
 */
import type { LineSegments } from './linePoints.ts';

/** How segments meet. `'round'` by default, which is what an open corner looks closed by. */
export type LineJoin = 'round' | 'miter' | 'bevel';

/** How a stroke that is not closed ends. `'butt'` by default: at its last point, squarely. */
export type LineCap = 'butt' | 'round' | 'square';

/** What a stroke is drawn as, beyond its width and colour. See `RendererApi.drawLines`. */
export interface LineStroke {
  readonly join?: LineJoin;
  /**
   * How far a mitred corner may reach past its point, in half-widths, before it is cut to a bevel: 4 by
   * default, a turn of about 151 degrees. A mitre has no length of its own, and a hairpin's is endless.
   */
  readonly miterLimit?: number;
  readonly cap?: LineCap;
  /**
   * Lay the stroke flat in the plane with this normal, a route painted on a floor; without it a stroke
   * turns to face the camera, which is what a trail in the air wants. A unit vector, in the world.
   */
  readonly normal?: readonly [number, number, number];
}

/** Codes the shader reads, in the order `LineJoin` and `LineCap` name them. */
export const LINE_JOIN_CODE: Readonly<Record<LineJoin, number>> = { round: 0, miter: 1, bevel: 2 };
export const LINE_CAP_CODE: Readonly<Record<LineCap, number>> = { butt: 0, round: 1, square: 2 };

export const DEFAULT_MITER_LIMIT = 4;

/** Round corners and square ends: what a draw that names nothing is given. */
export const PLAIN_STROKE: LineStroke = {};

/** Texels across the block. A power of two, because the shader finds a texel with a shift. */
export const STROKE_TEXELS_WIDE = 1024;
/** `from` and the segment after it; `to` and what the segment is. */
export const TEXELS_PER_SEGMENT = 2;
/** The candidates of one segment: two to a word, four words to a texel. */
export const CANDIDATE_TEXELS = 4;
/**
 * The most segments one fragment is compared with. Past it the rest of a very dense tangle are left
 * out, the nearest along the line kept first, and where those overlap a translucent stroke is darker.
 */
export const MAX_CANDIDATES = CANDIDATE_TEXELS * 8;
/** A candidate is sixteen bits, so the longest batch that can name one. */
const MAX_NAMED = 0xffff;

/** Bits of a segment's last word. The candidate count sits above them, from bit 8. */
export const SEGMENT_CONTINUES = 1;
export const SEGMENT_EMPTY = 2;

/** Neighbours along the line that are asked first, so a full list loses the far ones. */
const NEAR = 8;
/**
 * How much wider than it is two segments' overlap is taken to be where a stroke faces the camera. Its
 * pieces are then drawn as they are *seen*, and one seen nearly end on is short and turns sharply: this
 * holds down to about fourteen degrees from the line of sight.
 */
const SEEN_ASLANT = 16;
/** An overlap thinner than this share of a half-width is two ends meeting, and arithmetic. */
const TOUCHING = 2e-5;
/**
 * And how far apart two ends may be, in half-widths, and still overlap where the stroke faces the
 * camera: perspective leans the cut between two pieces by a little more on one side of the stroke than
 * on the other, so two that only meet in the world can cross by a hair in the picture. Two that run
 * side by side shift against each other by as much as lies between them, which is added.
 */
const SEEN_ASKEW = 0.15;
/**
 * Numbers kept of each segment while its pairs are compared: its middle and half its length, its
 * direction and how far its corner reaches, the next one's direction and how far it reaches along
 * itself, how far its ends reach, and 1 where it has a length.
 */
const TRAITS = 14;
/** Segments a box of them is made of, for leaving out whole stretches at once. */
const BLOCK = 16;

export class StrokeTexels {
  readonly height: number;
  /** The block as it is uploaded. */
  readonly words: Uint32Array;
  /** Where the candidate lists start, in texels. */
  readonly listsAt: number;
  /** Live segments, after the last `update`. */
  count = 0;

  private readonly floats: Float32Array;
  /** The first segment of the stroke each belongs to. */
  private readonly strokeOf: Int32Array;
  private readonly boxes: Float32Array;
  /** The bounds of everything live, local to the caller's model. */
  readonly low = new Float32Array(3);
  readonly high = new Float32Array(3);
  /** What a pair is compared by, `TRAITS` a segment; nothing until a stroke first needs lists. */
  private traits = new Float32Array(0);
  /** Whether any stroke has a second segment, without which nothing here overlaps itself. */
  private joined = false;
  /** The half-width the lists were built for, or 0 where they are of older segments. */
  private listedHalf = 0;
  private readonly listedFor = { corner: false, limit: 1, ended: false, flat: false };
  /** The widest asked for this frame and in the one before it. See `list`. */
  private frame = -1;
  private widest = 0;
  private widestBefore = 0;

  constructor(readonly capacity: number) {
    this.listsAt =
      Math.ceil((capacity * TEXELS_PER_SEGMENT) / STROKE_TEXELS_WIDE) * STROKE_TEXELS_WIDE;
    const texels = this.listsAt + capacity * CANDIDATE_TEXELS;
    this.height = Math.max(1, Math.ceil(texels / STROKE_TEXELS_WIDE));
    this.words = new Uint32Array(this.height * STROKE_TEXELS_WIDE * 4);
    this.floats = new Float32Array(this.words.buffer);
    this.strokeOf = new Int32Array(capacity);
    this.boxes = new Float32Array(Math.ceil(capacity / BLOCK) * 6);
  }

  /** Rows holding the segments themselves, and rows holding their candidates after them. */
  get segmentRows(): number {
    return Math.ceil((this.count * TEXELS_PER_SEGMENT) / STROKE_TEXELS_WIDE);
  }

  /**
   * Take this frame's segments, and say whether they differ from the last ones taken.
   *
   * A list past the capacity loses its tail rather than its frame, as every batch here does.
   */
  update(data: LineSegments): boolean {
    const count = Math.min(data.count, this.capacity);
    const { floats } = this;
    let changed = count !== this.count;
    for (let s = 0; s < count; s++) {
      const at = s * 8;
      const p = s * 3;
      for (let k = 0; k < 3; k++) {
        const from = data.from[p + k] as number;
        const to = data.to[p + k] as number;
        if (floats[at + k] !== from || floats[at + 4 + k] !== to) {
          floats[at + k] = from;
          floats[at + 4 + k] = to;
          changed = true;
        }
      }
    }
    this.count = count;
    if (changed) {
      this.link();
      this.listedHalf = 0;
    }
    return changed;
  }

  /**
   * Make the candidate lists for a stroke this wide, and say whether they were made again.
   *
   * `half` is its half-width in the units the points are in. A list for a wider stroke serves a narrower
   * one, since a candidate too far to matter is one comparison and never wins, so the lists are made
   * half as wide again as asked and kept while they cover it: a camera walking away from a line with a
   * floor on its width does not remake them. They are made narrower again only when a whole `frame`
   * has asked for much less, since one batch may be drawn at several widths in a frame, and WebGPU
   * draws them all with the last lists written.
   */
  list(half: number, shape: StrokeShape, frame: number): boolean {
    if (!this.joined || this.capacity > MAX_NAMED) return false;
    if (frame !== this.frame) {
      this.frame = frame;
      this.widestBefore = this.widest;
      this.widest = 0;
    }
    this.widest = Math.max(this.widest, half);
    const needed = Math.max(this.widest, this.widestBefore);
    const { corner, limit, ended, flat } = shape;
    const kept =
      this.listedHalf >= half &&
      this.listedHalf <= needed * 3 &&
      this.listedFor.corner === corner &&
      this.listedFor.limit === limit &&
      this.listedFor.ended === ended &&
      this.listedFor.flat === flat;
    if (kept) return false;
    this.listedHalf = needed * 1.5;
    this.listedFor.corner = corner;
    this.listedFor.limit = limit;
    this.listedFor.ended = ended;
    this.listedFor.flat = flat;
    this.describe();
    for (let s = 0; s < this.count; s++) {
      const at = s * 8 + 7;
      this.words[at] = (this.words[at] as number) & 0xff;
    }
    const reach = 2 * this.listedHalf * Math.max(corner ? limit : 1, ended ? Math.SQRT2 : 1);
    const near = reach * reach;
    for (let s = 0; s < this.count; s++) {
      this.compare(s, s + 1, Math.min(this.count, s + NEAR + 1), near);
    }
    this.considerFar(near);
    return true;
  }

  /**
   * Work out what a pair is compared by, a segment at a time: its middle, half its length and its
   * direction, the direction of the one after it, and how far its ends and its corner reach.
   */
  private describe(): void {
    if (this.traits.length === 0) this.traits = new Float32Array(this.capacity * TRAITS);
    const { traits, floats, words, count } = this;
    const { corner, limit, ended, flat } = this.listedFor;
    const aslant = flat ? 1 : SEEN_ASLANT;
    const half = this.listedHalf;
    for (let s = 0; s < count; s++) {
      const t = s * TRAITS;
      let length = 0;
      for (let k = 0; k < 3; k++) {
        const from = floats[s * 8 + k] as number;
        const to = floats[s * 8 + 4 + k] as number;
        traits[t + k] = (from + to) / 2;
        traits[t + 4 + k] = to - from;
        length += (to - from) * (to - from);
      }
      length = Math.sqrt(length);
      traits[t + 3] = length / 2;
      const per = length > 0 ? 1 / length : 0;
      for (let k = 0; k < 3; k++) traits[t + 4 + k] = (traits[t + 4 + k] as number) * per;
    }
    for (let s = 0; s < count; s++) {
      const t = s * TRAITS;
      const flags = words[s * 8 + 7] as number;
      const next = (words[s * 8 + 3] as number) - 1;
      /* A segment with nothing after it turns into itself, which is no turn. */
      const n = (next < 0 ? s : next) * TRAITS;
      let cosine = 0;
      for (let k = 0; k < 3; k++) {
        traits[t + 8 + k] = traits[n + 4 + k] as number;
        cosine += (traits[t + 4 + k] as number) * (traits[n + 4 + k] as number);
      }
      const turn = Math.sqrt(Math.max((1 + cosine) / 2, 0));
      const past = corner && next >= 0 && turn * limit >= 1 ? half / turn : half;
      const end = ended && (next < 0 || (flags & SEGMENT_CONTINUES) === 0) ? half * Math.SQRT2 : 0;
      traits[t + 7] = past;
      traits[t + 12] = end;
      traits[t + 11] =
        (traits[t + 3] as number) +
        Math.max(end, past * Math.min(1, Math.sqrt(Math.max(1 - cosine * cosine, 0)) * aslant));
      traits[t + 13] = (flags & SEGMENT_EMPTY) === 0 ? 1 : 0;
    }
  }

  /** Every pair further along than `NEAR`, a block of segments against a block at a time. */
  private considerFar(near: number): void {
    const { boxes } = this;
    const blocks = Math.ceil(this.count / BLOCK);
    for (let a = 0; a < blocks; a++) {
      for (let b = a; b < blocks; b++) {
        let apart = 0;
        for (let k = 0; k < 3; k++) {
          const gap = Math.max(
            (boxes[b * 6 + k] as number) - (boxes[a * 6 + 3 + k] as number),
            (boxes[a * 6 + k] as number) - (boxes[b * 6 + 3 + k] as number),
            0,
          );
          apart += gap * gap;
        }
        if (apart > near) continue;
        const endA = Math.min(this.count, (a + 1) * BLOCK);
        const endB = Math.min(this.count, (b + 1) * BLOCK);
        for (let s = a * BLOCK; s < endA; s++) {
          this.compare(s, Math.max(b * BLOCK, s + NEAR + 1), endB, near);
        }
      }
    }
  }

  /**
   * Compare one segment with a run of others, and name each in the other's list where the two are of
   * one stroke and could overlap.
   *
   * The cheapest question first, since a stroke packed closely asks this of tens of thousands of pairs
   * in a frame it moved in: the middles are too far apart, the bands lie clear of each other along this
   * segment, then along the other one, and only then the distance between them.
   */
  private compare(s: number, first: number, last: number, near: number): void {
    const { traits, strokeOf } = this;
    const a = s * TRAITS;
    if (first >= last || (traits[a + 13] as number) === 0) return;
    const half = this.listedHalf;
    const { flat } = this.listedFor;
    const stroke = strokeOf[s] as number;
    const px = traits[a] as number;
    const py = traits[a + 1] as number;
    const pz = traits[a + 2] as number;
    const length = traits[a + 3] as number;
    const wx = traits[a + 4] as number;
    const wy = traits[a + 5] as number;
    const wz = traits[a + 6] as number;
    const own = traits[a + 11] as number;
    for (let other = first; other < last; other++) {
      /* Strokes lie one after another, so the first of another one is the end of this one's. */
      if (strokeOf[other] !== stroke) return;
      const b = other * TRAITS;
      const x = (traits[b] as number) - px;
      const y = (traits[b + 1] as number) - py;
      const z = (traits[b + 2] as number) - pz;
      const span = x * x + y * y + z * z;
      const their = traits[b + 3] as number;
      const lengths = length + their;
      /* Further than both lengths and the reach, without a root: (l + r)^2 <= 2 l^2 + 2 r^2. */
      if (span > 2 * (lengths * lengths + near)) continue;
      const along = Math.abs(x * wx + y * wy + z * wz);
      const aside = flat ? 0 : Math.sqrt(Math.max(span - along * along, 0));
      const least = flat ? half * TOUCHING : -(half * SEEN_ASKEW + aside);
      /* Clear even of everything the other one could reach, and most are. */
      const past = traits[b + 7] as number;
      const end = traits[b + 12] as number;
      if (own + their + (past > end ? past : end) - along <= least) continue;
      if (this.clear(a, b, along, least)) continue;
      const back = Math.abs(
        x * (traits[b + 4] as number) +
          y * (traits[b + 5] as number) +
          z * (traits[b + 6] as number),
      );
      const backLeast = flat
        ? least
        : -(half * SEEN_ASKEW + Math.sqrt(Math.max(span - back * back, 0)));
      if ((traits[b + 13] as number) === 0 || this.clear(b, a, back, backLeast)) continue;
      if (segmentDistanceSq(this.floats, s * 8, other * 8) > near) continue;
      this.name(s, other);
      this.name(other, s);
    }
  }

  /**
   * Whether two segments' bands lie clear of each other along the first of them, their middles `along`
   * apart that way: whether they overlap by no more than `least`.
   *
   * **Near is not enough, and it is most of what a dense line is.** A stroke's pieces lie end to end, so
   * along a straight or a gently turning one every piece within a half-width is near every other and
   * overlaps none of them: named by distance alone, a walk recorded every few centimetres fills its
   * lists with segments that can never contest a pixel and leaves out the ones that do.
   */
  private clear(a: number, b: number, along: number, least: number): boolean {
    const { traits } = this;
    const half = this.listedHalf;
    const aslant = this.listedFor.flat ? 1 : SEEN_ASLANT;
    const wx = traits[a + 4] as number;
    const wy = traits[a + 5] as number;
    const wz = traits[a + 6] as number;
    const c =
      (traits[b + 4] as number) * wx +
      (traits[b + 5] as number) * wy +
      (traits[b + 6] as number) * wz;
    const n =
      (traits[b + 8] as number) * wx +
      (traits[b + 9] as number) * wy +
      (traits[b + 10] as number) * wz;
    /* The other's band lies across its own direction, and its corner across the next one's too. */
    const band = Math.min(1, Math.sqrt(Math.max(1 - c * c, 0)) * aslant);
    const onward = Math.min(1, Math.sqrt(Math.max(1 - n * n, 0)) * aslant);
    const theirs =
      (traits[b + 3] as number) * Math.abs(c) +
      Math.max(
        half * band,
        traits[b + 12] as number,
        (traits[b + 7] as number) * Math.max(band, onward),
      );
    return (traits[a + 11] as number) + theirs - along <= least;
  }

  private name(s: number, other: number): void {
    const { words } = this;
    const at = s * 8 + 7;
    const held = (words[at] as number) >>> 8;
    if (held >= MAX_CANDIDATES) return;
    const word = (this.listsAt + s * CANDIDATE_TEXELS) * 4 + (held >> 1);
    words[word] =
      (held & 1) === 0 ? other : ((words[word] as number) & 0xffff) | ((other << 16) >>> 0);
    words[at] = (words[at] as number) + 0x100;
  }

  /** Find the strokes: who follows whom, where each begins, and which segments have no length. */
  private link(): void {
    const { floats, strokeOf, count } = this;
    this.joined = false;
    this.low.fill(Infinity);
    this.high.fill(-Infinity);
    for (let start = 0; start < count;) {
      let end = start;
      while (end + 1 < count && samePoint(floats, end * 8 + 4, (end + 1) * 8)) end++;
      this.linkStroke(start, end);
      for (let s = start; s <= end; s++) strokeOf[s] = start;
      start = end + 1;
    }
    for (let block = 0; block * BLOCK < count; block++) {
      const box = block * 6;
      for (let k = 0; k < 3; k++) {
        let low = Infinity;
        let high = -Infinity;
        for (let s = block * BLOCK; s < Math.min(count, (block + 1) * BLOCK); s++) {
          const from = floats[s * 8 + k] as number;
          const to = floats[s * 8 + 4 + k] as number;
          low = Math.min(low, from, to);
          high = Math.max(high, from, to);
        }
        this.boxes[box + k] = low;
        this.boxes[box + 3 + k] = high;
        this.low[k] = Math.min(this.low[k] as number, low);
        this.high[k] = Math.max(this.high[k] as number, high);
      }
    }
  }

  /**
   * Link one stroke's segments, past any with no length: a point given twice has no direction to join
   * by, so the corner is made between the segments either side of it. A stroke that is nothing but one
   * point keeps one such segment, which round caps draw as the dot it is.
   */
  private linkStroke(start: number, end: number): void {
    const { floats, words } = this;
    let first = -1;
    let last = -1;
    let live = 0;
    for (let s = start; s <= end; s++) {
      words[s * 8 + 3] = 0;
      if (samePoint(floats, s * 8, s * 8 + 4)) {
        words[s * 8 + 7] = SEGMENT_EMPTY;
        continue;
      }
      words[s * 8 + 7] = last < 0 ? 0 : SEGMENT_CONTINUES;
      if (last >= 0) words[last * 8 + 3] = s + 1;
      else first = s;
      last = s;
      live += 1;
    }
    if (live === 0) {
      words[start * 8 + 7] = 0;
      return;
    }
    if (live > 1) this.joined = true;
    /* Closed where it ends on its own beginning, and three pieces is the least that encloses anything:
       out and back along one line is a line with two ends. */
    if (live > 2 && samePoint(floats, last * 8 + 4, first * 8)) {
      words[last * 8 + 3] = first + 1;
      words[first * 8 + 7] = (words[first * 8 + 7] as number) | SEGMENT_CONTINUES;
    }
  }
}

/** What of a stroke's shape its lists depend on. */
export interface StrokeShape {
  /** Whether corners are mitred, and so reach past their point, and how far one may. */
  readonly corner: boolean;
  readonly limit: number;
  /** Whether its ends reach past its last points. */
  readonly ended: boolean;
  /** Whether it lies in a plane, and so is never seen aslant to itself. */
  readonly flat: boolean;
}

function samePoint(floats: Float32Array, a: number, b: number): boolean {
  return (
    floats[a] === floats[b] && floats[a + 1] === floats[b + 1] && floats[a + 2] === floats[b + 2]
  );
}

/**
 * The least distance between two segments, squared, each six floats from `a` and `b` with the second
 * point four along. The closest points of the two lines, each held to its own segment: Ericson,
 * _Real-Time Collision Detection_, 5.1.9.
 */
function segmentDistanceSq(f: Float32Array, a: number, b: number): number {
  let dd = 0;
  let ee = 0;
  let de = 0;
  let dr = 0;
  let er = 0;
  for (let k = 0; k < 3; k++) {
    const d = (f[a + 4 + k] as number) - (f[a + k] as number);
    const e = (f[b + 4 + k] as number) - (f[b + k] as number);
    const r = (f[a + k] as number) - (f[b + k] as number);
    dd += d * d;
    ee += e * e;
    de += d * e;
    dr += d * r;
    er += e * r;
  }
  const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
  const denominator = dd * ee - de * de;
  let s = denominator > 1e-12 * dd * ee ? clamp((de * er - dr * ee) / denominator) : 0;
  let t = (de * s + er) / ee;
  if (t < 0) {
    t = 0;
    s = clamp(-dr / dd);
  } else if (t > 1) {
    t = 1;
    s = clamp((de - dr) / dd);
  }
  let sum = 0;
  for (let k = 0; k < 3; k++) {
    const p = (f[a + k] as number) + s * ((f[a + 4 + k] as number) - (f[a + k] as number));
    const q = (f[b + k] as number) + t * ((f[b + 4 + k] as number) - (f[b + k] as number));
    sum += (p - q) * (p - q);
  }
  return sum;
}

/** How a stroke's pieces are resolved against each other this draw: what both backends upload. */
export interface ResolvedStroke {
  /** The join, its limit, the cap, and 1 where fragments have to be told apart. */
  readonly style: Float32Array;
  /** The plane's normal, and 1 where the stroke lies in it. */
  readonly normal: Float32Array;
  /** The line of sight through a pixel: at the target's corner, then along x and along y. */
  readonly sight: Float32Array;
  readonly sightX: Float32Array;
  readonly sightY: Float32Array;
  /** What of the above the lists are made for, refilled in place. */
  readonly shape: { corner: boolean; limit: number; ended: boolean; flat: boolean };
}

export function createResolvedStroke(): ResolvedStroke {
  return {
    style: new Float32Array(4),
    normal: new Float32Array(4),
    sight: new Float32Array(3),
    sightX: new Float32Array(3),
    sightY: new Float32Array(3),
    shape: { corner: false, limit: 1, ended: false, flat: false },
  };
}

/**
 * The line of sight through every pixel of a target, as the three vectors it is made from: the one at
 * the corner, and what each pixel across and each down adds to it.
 *
 * Off the camera's own axes rather than through an inverted matrix, so what is added is a direction and
 * not the difference of two far places. `down` is where a target's rows run from the top, WebGPU's. A
 * camera with no point to see from, an orthographic one, has none, and the shader is told by zeros.
 */
export function resolveSight(
  view: ArrayLike<number>,
  projection: ArrayLike<number>,
  x: number,
  y: number,
  width: number,
  height: number,
  down: boolean,
  out: ResolvedStroke,
): void {
  const perspective = projection[15] === 0;
  const acrossX = 1 / (projection[0] as number);
  const acrossY = 1 / (projection[5] as number);
  const stepX = 2 / Math.max(width, 1);
  const stepY = ((down ? -1 : 1) * 2) / Math.max(height, 1);
  const cornerX = (-1 - x * stepX + (projection[8] as number)) * acrossX;
  const cornerY = ((down ? 1 : -1) - y * stepY + (projection[9] as number)) * acrossY;
  for (let k = 0; k < 3; k++) {
    const right = view[k * 4] as number;
    const up = view[k * 4 + 1] as number;
    const back = view[k * 4 + 2] as number;
    out.sight[k] = perspective ? right * cornerX + up * cornerY - back : 0;
    out.sightX[k] = perspective ? right * stepX * acrossX : 0;
    out.sightY[k] = perspective ? up * stepY * acrossY : 0;
  }
}

/**
 * What this draw asks of the texels, and the numbers it uploads: one decision for both backends.
 * Returns whether the candidate lists were made again, and so have to be uploaded.
 *
 * **Told apart only where telling shows**: a stroke that is opaque and hard-edged covers a pixel twice
 * with one colour, so it is drawn without the comparison and costs what it always did.
 */
export function resolveStroke(
  texels: StrokeTexels,
  stroke: LineStroke,
  model: ArrayLike<number>,
  eye: ArrayLike<number>,
  widthM: number,
  minWidthPerMetre: number,
  blended: boolean,
  /** Any number that moves once a frame, so a batch drawn at several widths in one is known for it. */
  frame: number,
  out: ResolvedStroke,
): boolean {
  const join = stroke.join ?? 'round';
  const cap = stroke.cap ?? 'butt';
  const limit = Math.max(1, stroke.miterLimit ?? DEFAULT_MITER_LIMIT);
  const { style, normal } = out;
  style[0] = LINE_JOIN_CODE[join];
  style[1] = limit;
  style[2] = LINE_CAP_CODE[cap];
  style[3] = blended ? 1 : 0;
  normal[0] = stroke.normal?.[0] ?? 0;
  normal[1] = stroke.normal?.[1] ?? 0;
  normal[2] = stroke.normal?.[2] ?? 0;
  normal[3] = stroke.normal === undefined ? 0 : 1;
  if (!blended || texels.count === 0) return false;

  /* The stroke at its widest: the floor grows with distance, so at the far corner of its bounds. */
  let farSq = 0;
  let least = Infinity;
  for (let row = 0; row < 3; row++) {
    let low = model[12 + row] as number;
    let high = low;
    for (let column = 0; column < 3; column++) {
      const m = model[column * 4 + row] as number;
      const a = m * (texels.low[column] as number);
      const b = m * (texels.high[column] as number);
      low += Math.min(a, b);
      high += Math.max(a, b);
    }
    const away = Math.max(
      Math.abs(low - (eye[row] as number)),
      Math.abs(high - (eye[row] as number)),
    );
    farSq += away * away;
    least = Math.min(
      least,
      Math.hypot(
        model[row * 4] as number,
        model[row * 4 + 1] as number,
        model[row * 4 + 2] as number,
      ),
    );
  }
  const halfWidth = Math.max(widthM, minWidthPerMetre * Math.sqrt(farSq));
  const { shape } = out;
  shape.corner = join === 'miter';
  shape.limit = limit;
  shape.ended = cap !== 'butt';
  shape.flat = stroke.normal !== undefined;
  return texels.list(halfWidth / Math.max(least, 1e-6), shape, frame);
}

/**
 * Hair that swings: where every lock is, from how the head moves, in steps of the same length.
 *
 * A lock is a row of places at the distances they were modelled at. Each goes on as it was going, is drawn back to where it was
 * modelled by as much as it is stiff, falls where the head no longer hangs it, and is kept out of the head and the shoulders. Its first
 * two places are the head's.
 *
 * **How a cut hangs is what was modelled**: it was drawn hanging, so standing still it is that shape to the last place, and what
 * pulls on it is only how gravity differs from what it was when the head stood. What would make it wrong is a cut that is modelled in
 * no gravity, standing straight out.
 *
 * **In steps of the same length**, so that a frame that took long is some steps more and a film rendered twice is the same twice.
 * The picture's alone: nothing here may be what a game goes by.
 *
 * On the processor and not on the device: six hundred locks of twelve places are a millisecond, a test can ask what it did, and what it hands on is a
 * hundred kilobytes. A cut of thousands has `guides`, and the rest go after them: see `follow.ts`.
 */
import { Followers } from './follow.ts';
import type { HairLocks } from './locks.ts';
import { atLeast, countLocks, freedomOf, outOf } from './locks.ts';
import { carriedBy, sheetOf, type HairSheet, type HairSheetOptions } from './sheet.ts';
import { shared } from './tied.ts';

/** How stiff hair is, how freely it swings, and what slows it. */
export interface HairMotionOptions {
  /**
   * How hard what is stiff is drawn back to its shape, and what is free: so many metres a second faster every second, for each metre it
   * is away. A lock that hangs is a pendulum, and one of 30 cm is drawn by 9.8 / 0.3, about 30.
   */
  readonly stiff?: number;
  readonly loose?: number;
  /**
   * How freely the tip of every lock swings at the least, from 0, which is as the cut has it, to 1: for short hair that is still to move, which stays on
   * the head by itself. What it costs is every lock stepped, where the ones that stay cost nothing.
   */
  readonly swing?: number;
  /** How much of its speed is lost to the air, a second. */
  readonly drag?: number;
  readonly gravity?: number;
  /**
   * Of all that swing, so many at the most are worked out, spread over the cut, and each of the others goes after the three it lies nearest to. For a cut
   * of thousands of wisps: 400 to a head are enough that nobody can tell. Left out, every lock is worked out.
   */
  readonly guides?: number;
  /**
   * Which places go after a row of joints and not by themselves, as `tieLocks` tells it: a ponytail, a braid. Where the joints are is told by `tell`, in every
   * frame, and until it is they stay as they were modelled.
   */
  readonly tied?: Float32Array;
  /**
   * What of it is long and loose is hung as one sheet, on a few strings round the back of the head, and no lock of it is worked out by itself: see `sheet.ts`. `true` is seven strings of five places.
   * Short hair in the same cut and what is `tied` go on as they do without it.
   */
  readonly sheet?: HairSheetOptions | true;
  /** How much of the way each lock is drawn, in a step, to where the one before and the one after it in the cut are, against where they were modelled. Nought, and each swings alone. */
  readonly together?: number;
}

/** What hair is kept out of: seven numbers each, two ends of a line and how far about it. In the world. */
export type HairSolids = ArrayLike<number>;
export const SOLID_FLOATS = 7;
/** Of so many of them: a head, a neck, two shoulders, and what else is by. */
export const MOST_KEPT = 8;

const STEP = 1 / 120;
/** No frame is more steps than this: after a stall it goes on from where it is. */
const MOST_STEPS = 12;
/** A head that is farther than this from where it was, a step ago, was put there: a cut, a new round. */
const JUMP = 0.35;
/** A lock whose every place is freer than this nowhere is one that does not swing. */
const LEAST = 0.02;

/** How the locks of a head swing, in fixed steps on the processor, for strands and for cards alike. */
export class HairMotion {
  /** `line` and `out` with no more than the guides in their places, for what adds up the rest by itself. */
  readonly guideLine: Float32Array;
  readonly guideOut: Float32Array;
  /** Whether the locks that go after guides are where those were before the last step. */
  private isBehind = false;
  /** Whether the last `step` moved any of it by more than can be seen. */
  hasMoved = true;

  private readonly count: number;
  private readonly free: Float32Array;
  /**
   * The locks that are worked out: all that go anywhere at all, or `guides` of them. The rest lie where they were modelled, on a head that is told where it
   * is, and cost nothing, or go after these.
   */
  readonly guides: Uint32Array;
  /** What goes after them, where there are fewer than would swing. */
  readonly followers: Followers | null;
  /** How much of the way back to its shape each place is drawn in one step. */
  private readonly back: Float32Array;
  /** How far each place is from the one before it. */
  private readonly apart: Float32Array;
  /** And how near it may come to the one before that: three quarters of how far it was modelled. */
  private readonly over: Float32Array;
  /** How near each place is let to each solid, where it was modelled nearer than the solid is large. */
  private readonly modelled: Float32Array;
  private readonly now: Float32Array;
  private readonly was: Float32Array;
  private readonly head = new Float32Array(16);
  private readonly from = new Float32Array(16);
  private readonly between = new Float32Array(16);
  private left = 0;
  private isPlaced = false;
  /** Whether each lock goes after a row of joints, how far each place of it is along that, and where the joints have gone. */
  private readonly isTied: Uint8Array;
  private readonly tied: Float32Array | null;
  private joints: ArrayLike<number> | null = null;
  private readonly sheet: HairSheet | null = null;
  /** The strings the sheet hangs on, which swing as locks do. */
  private readonly strings: HairMotion | null = null;
  private readonly inSheet: Uint32Array;
  private readonly gone: Float32Array | null;

  constructor(
    private readonly locks: HairLocks,
    private readonly options: HairMotionOptions = {},
  ) {
    this.count = countLocks(locks);
    const { steps } = locks;
    this.free = atLeast(freedomOf(locks), steps, options.swing ?? 0);
    this.tied = options.tied ?? null;
    if (this.tied !== null && this.tied.length !== this.count * steps)
      throw new Error(
        `hair: ${this.count * steps} places, and ${this.tied.length} are told where they are tied`,
      );
    this.isTied = Uint8Array.from({ length: this.count }, (_, k) =>
      this.tied?.subarray(k * steps, (k + 1) * steps).some((one) => one >= 0) === true ? 1 : 0,
    );
    const swings = Uint32Array.from({ length: this.count }, (_, k) => k).filter(
      (k) =>
        this.isTied[k] !== 0 ||
        this.free.subarray(k * steps + 2, (k + 1) * steps).some((one) => one > LEAST),
    );
    this.gone = (options.together ?? 0) > 0 ? new Float32Array(this.count * steps * 3) : null;
    if (options.sheet !== undefined) {
      const asked = options.sheet === true ? {} : options.sheet;
      this.sheet = sheetOf(locks, this.free, asked, this.isTied);
      if (this.sheet !== null) {
        const { strings, long, has } = this.sheet;
        const { drag, gravity = 9.8 } = options;
        /* A string is a pendulum of its length, and drawn back as one is. */
        this.strings = new HairMotion(strings, {
          ...(drag === undefined ? {} : { drag }),
          gravity,
          loose: gravity / long,
          together: asked.together ?? 0.12,
        });
        for (let k = 0; k < this.count; k += 1) if (has[k] === 1) this.isTied[k] = 2;
      }
    }
    const { guides = Infinity } = options;
    if (!(guides >= 1)) throw new Error(`hair: ${guides} guides are none to go after`);
    const many = Math.floor(guides);
    this.followers = many < swings.length ? new Followers(locks, swings, this.free, many) : null;
    this.guides = this.followers?.guides ?? swings;
    this.inSheet = this.guides.filter((k) => this.isTied[k] === 2);
    const n = this.count * locks.steps;
    this.guideLine = locks.line.slice();
    this.guideOut = locks.out.slice();
    this.now = new Float32Array(n * 3);
    this.was = new Float32Array(n * 3);
    this.apart = new Float32Array(n);
    this.modelled = new Float32Array(n * MOST_KEPT).fill(Infinity);
    /* From one to the other by the same share for each step along it: half way out it is far nearer to free. */
    const { stiff = 4000, loose = 25 } = options;
    this.back = Float32Array.from(this.free, (f) => {
      const pull = stiff ** (1 - f) * loose ** f * STEP * STEP;
      return pull / (1 + pull);
    });
    this.over = new Float32Array(n);
    const far = (i: number, j: number): number =>
      Math.sqrt(
        (at(locks.line, i, 0) - at(locks.line, j, 0)) ** 2 +
          (at(locks.line, i, 1) - at(locks.line, j, 1)) ** 2 +
          (at(locks.line, i, 2) - at(locks.line, j, 2)) ** 2,
      );
    for (let i = 0; i < n; i += 1) {
      if (i % locks.steps > 0) this.apart[i] = far(i, i - 1);
      if (i % locks.steps > 1) this.over[i] = far(i, i - 2) * 0.75;
    }
  }

  /**
   * Where each place is now, in the head's own space, as `HairLocks.line` has them. Those that go after guides are worked out when this is asked for:
   * drawn hair by hair, nobody asks.
   */
  get line(): Float32Array {
    this.catchUp();
    return this.guideLine;
  }
  /** And which way is out of the head there, turned with the lock. */
  get out(): Float32Array {
    this.catchUp();
    return this.guideOut;
  }
  private catchUp(): void {
    if (!this.isBehind) return;
    this.isBehind = false;
    this.followers?.follow(this.guideLine, this.guideOut);
  }

  /**
   * Where the joints are that some of it is tied to, for the next `step` and from then on: how far each has gone from where it was modelled, in the space of the head, sixteen numbers each. `tiedJoints` has
   * them of a skeleton. Null leaves what is tied as it was modelled.
   */
  tell(joints: ArrayLike<number> | null): void {
    this.joints = joints;
  }

  /** As it was modelled, on the head as it is, and still: for a cut to another shot, or a new round. */
  reset(): void {
    this.isPlaced = false;
    this.strings?.reset();
  }

  /**
   * So much later, with the head there. `head` is a placement of sixteen numbers, `wind` how fast the air goes, in metres a second.
   * How it is, is then in `line`.
   */
  step(
    head: ArrayLike<number>,
    dtSec: number,
    solids?: HairSolids,
    wind?: ArrayLike<number>,
  ): void {
    const { from, between } = this;
    this.hasMoved = false;
    this.strings?.step(head, dtSec, solids, wind);
    if (
      !this.isPlaced ||
      Math.abs((head[12] as number) - at4(this.head, 12)) +
        Math.abs((head[13] as number) - at4(this.head, 13)) +
        Math.abs((head[14] as number) - at4(this.head, 14)) >
        JUMP
    ) {
      this.head.set(head);
      this.place(this.head, solids);
      this.goesAlong();
      return;
    }
    from.set(this.head);
    this.left += Math.max(0, dtSec);
    const due = Math.floor(this.left / STEP + 1e-6);
    this.left = Math.max(0, this.left - due * STEP);
    const steps = Math.min(MOST_STEPS, due);
    if (steps === 0) {
      this.goesAlong();
      return;
    }
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      for (let k = 0; k < 16; k += 1) between[k] = at4(from, k) * (1 - t) + (head[k] as number) * t;
      this.once(between, solids, wind);
    }
    this.head.set(head);
    this.say();
    this.goesAlong();
  }

  /** What is tied where its joints have it: each place by the one it hangs by, and by halves where two of them meet. */
  private goesAlong(): void {
    this.hangs();
    const { tied, joints, guideLine, guideOut } = this;
    if (tied === null || joints === null) return;
    const { steps, line, out } = this.locks;
    const many = joints.length / 16;
    let most = 0;
    for (let q = 0; q < this.guides.length; q += 1) {
      const k = this.guides[q] as number;
      if (this.isTied[k] !== 1) continue;
      for (let s = 0; s < steps; s += 1) {
        const i = k * steps + s;
        const x = tied[i] as number;
        const o = i * 3;
        if (x >= 0) shared(x, many, BY);
        for (let c = 0; c < 3; c += 1) {
          let at = line[o + c] as number;
          let way = out[o + c] as number;
          if (x >= 0) {
            at = put(joints, BY.by, line, o, c, 1) * (1 - BY.share);
            way = put(joints, BY.by, out, o, c, 0) * (1 - BY.share);
            /* Before the first of them is the head, which goes nowhere in its own space. */
            at +=
              (BY.other < 0 ? (line[o + c] as number) : put(joints, BY.other, line, o, c, 1)) *
              BY.share;
            way +=
              (BY.other < 0 ? (out[o + c] as number) : put(joints, BY.other, out, o, c, 0)) *
              BY.share;
          }
          most = Math.max(most, Math.abs(at - (guideLine[o + c] as number)));
          guideLine[o + c] = at;
          guideOut[o + c] = way;
        }
      }
    }
    if (most <= 5e-5) return;
    this.hasMoved = true;
    this.isBehind = true;
  }

  /** What is in the sheet where its strings have it, and as long as it was: two strings that swing apart would draw a lock between them out. */
  private hangs(): void {
    const { sheet, strings, guideLine, inSheet } = this;
    if (sheet === null || strings === null || !strings.hasMoved) return;
    const { steps, line } = this.locks;
    const now = strings.guideLine;
    for (let q = 0; q < inSheet.length; q += 1) {
      const first = (inSheet[q] as number) * steps;
      for (let s = 0; s < steps; s += 1) {
        const o = (first + s) * 3;
        carriedBy(sheet, now, first + s, GONE);
        let x = (line[o] as number) + at4(GONE, 0);
        let y = (line[o + 1] as number) + at4(GONE, 1);
        let z = (line[o + 2] as number) + at4(GONE, 2);
        if (s > 0) {
          const [ax, ay, az] = [
            at4(guideLine, o - 3),
            at4(guideLine, o - 2),
            at4(guideLine, o - 1),
          ];
          const far = Math.sqrt((x - ax) ** 2 + (y - ay) ** 2 + (z - az) ** 2);
          const k = far > 1e-9 ? (this.apart[first + s] as number) / far : 1;
          x = ax + (x - ax) * k;
          y = ay + (y - ay) * k;
          z = az + (z - az) * k;
        }
        guideLine[o] = x;
        guideLine[o + 1] = y;
        guideLine[o + 2] = z;
      }
    }
    outOf(this.locks, guideLine, this.guideOut, inSheet);
    this.hasMoved = true;
    this.isBehind = true;
  }

  /** Each lock drawn to where the two beside it are, by how far they have gone from where they were modelled. */
  private goTogether(head: Float32Array): void {
    const { gone, now, guides } = this;
    if (gone === null) return;
    const { steps, line } = this.locks;
    const share = (this.options.together ?? 0) * 0.5;
    for (let q = 0; q < guides.length * steps; q += 1) {
      const i = (guides[Math.floor(q / steps)] as number) * steps + (q % steps);
      carry(head, line, i * 3, gone, i * 3);
      for (let c = i * 3; c < i * 3 + 3; c += 1) gone[c] = (now[c] as number) - (gone[c] as number);
    }
    for (let q = 0; q < guides.length; q += 1) {
      const k = guides[q] as number;
      for (let s = 2; s < steps; s += 1)
        for (let c = 0; c < 3; c += 1) {
          const o = (k * steps + s) * 3 + c;
          const own = gone[o] as number;
          let pull = 0;
          if (q > 0)
            pull += (gone[((guides[q - 1] as number) * steps + s) * 3 + c] as number) - own;
          if (q < guides.length - 1)
            pull += (gone[((guides[q + 1] as number) * steps + s) * 3 + c] as number) - own;
          now[o] = (now[o] as number) + pull * share;
        }
    }
  }

  private place(head: Float32Array, solids?: HairSolids): void {
    const { line } = this.locks;
    for (let i = 0; i < line.length; i += 3) carry(head, line, i, this.now, i);
    this.was.set(this.now);
    /* How near each place was modelled to what it is kept out of: a head that is told a little too large does not lift the hair off it. */
    const { modelled } = this;
    modelled.fill(Infinity);
    const many = Math.min(MOST_KEPT, Math.floor((solids?.length ?? 0) / SOLID_FLOATS));
    for (let i = 0; i < line.length / 3; i += 1)
      for (let j = 0; j < many; j += 1)
        modelled[i * MOST_KEPT + j] = farFrom(
          this.now,
          i * 3,
          solids as HairSolids,
          j * SOLID_FLOATS,
        );
    this.guideLine.set(line);
    this.guideOut.set(this.locks.out);
    this.isBehind = false;
    this.left = 0;
    this.isPlaced = true;
    this.hasMoved = true;
  }

  private once(head: Float32Array, solids?: HairSolids, wind?: ArrayLike<number>): void {
    const { now, was, free, apart } = this;
    const { steps, line, wide } = this.locks;
    const { drag = 4, gravity = 9.8 } = this.options;
    const keeps = Math.exp(-drag * STEP);
    /* What gravity is, less what it was as the hair was modelled: straight down in the head's own space. */
    const size = Math.sqrt(at4(head, 4) ** 2 + at4(head, 5) ** 2 + at4(head, 6) ** 2) || 1;
    const fall = gravity * STEP * STEP;
    const gx = (at4(head, 4) / size) * fall;
    const gy = (at4(head, 5) / size - 1) * fall;
    const gz = (at4(head, 6) / size) * fall;
    const blows = (1 - keeps) * STEP;
    const wx = (wind?.[0] ?? 0) * blows;
    const wy = (wind?.[1] ?? 0) * blows;
    const wz = (wind?.[2] ?? 0) * blows;
    const { modelled } = this;
    const many =
      solids === undefined ? 0 : Math.min(MOST_KEPT, Math.floor(solids.length / SOLID_FLOATS));
    const [m0, m1, m2, m4, m5, m6] = [
      at4(head, 0),
      at4(head, 1),
      at4(head, 2),
      at4(head, 4),
      at4(head, 5),
      at4(head, 6),
    ];
    const [m8, m9, m10, m12, m13, m14] = [
      at4(head, 8),
      at4(head, 9),
      at4(head, 10),
      at4(head, 12),
      at4(head, 13),
      at4(head, 14),
    ];
    for (let q = 0; q < this.guides.length; q += 1) {
      const k = this.guides[q] as number;
      if (this.isTied[k] !== 0) continue;
      const first = k * steps;
      const thick = Math.min(0.006, (wide[k * 2] as number) * 0.4 * size);
      for (let s = 0; s < steps; s += 1) {
        const i = first + s;
        const o = i * 3;
        const lx = line[o] as number;
        const ly = line[o + 1] as number;
        const lz = line[o + 2] as number;
        const goalX = m0 * lx + m4 * ly + m8 * lz + m12;
        const goalY = m1 * lx + m5 * ly + m9 * lz + m13;
        const goalZ = m2 * lx + m6 * ly + m10 * lz + m14;
        if (s < 2) {
          now[o] = goalX;
          now[o + 1] = goalY;
          now[o + 2] = goalZ;
          continue;
        }
        const f = free[i] as number;
        const back = this.back[i] as number;
        const x = now[o] as number;
        const y = now[o + 1] as number;
        const z = now[o + 2] as number;
        let nx = x + (x - (was[o] as number)) * keeps + gx * f + wx * f;
        let ny = y + (y - (was[o + 1] as number)) * keeps + gy * f + wy * f;
        let nz = z + (z - (was[o + 2] as number)) * keeps + gz * f + wz * f;
        nx += (goalX - nx) * back;
        ny += (goalY - ny) * back;
        nz += (goalZ - nz) * back;
        was[o] = x;
        was[o + 1] = y;
        was[o + 2] = z;
        now[o] = nx;
        now[o + 1] = ny;
        now[o + 2] = nz;
        for (let j = 0; j < many; j += 1) {
          const least = ((solids as HairSolids)[j * SOLID_FLOATS + 6] as number) + thick;
          const kept = modelled[i * MOST_KEPT + j] as number;
          pushOut(now, o, solids as HairSolids, j * SOLID_FLOATS, kept < least ? kept : least);
        }
        this.reach(o, (apart[i] as number) * size);
        this.open(o, (this.over[i] as number) * size, (apart[i] as number) * size);
      }
    }
    this.goTogether(head);
  }

  /** As far from the place before it as it was modelled, whichever way it lies. */
  private reach(o: number, apart: number): void {
    const { now } = this;
    const dx = (now[o] as number) - (now[o - 3] as number);
    const dy = (now[o + 1] as number) - (now[o - 2] as number);
    const dz = (now[o + 2] as number) - (now[o - 1] as number);
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (far < 1e-9) return;
    const k = apart / far;
    now[o] = (now[o - 3] as number) + dx * k;
    now[o + 1] = (now[o - 2] as number) + dy * k;
    now[o + 2] = (now[o - 1] as number) + dz * k;
  }

  /** No nearer to the place before last than hair bends: a lock that is pushed goes round what pushes it and not back up itself. */
  private open(o: number, least: number, apart: number): void {
    const { now } = this;
    const dx = (now[o] as number) - (now[o - 6] as number);
    const dy = (now[o + 1] as number) - (now[o - 5] as number);
    const dz = (now[o + 2] as number) - (now[o - 4] as number);
    const near = dx * dx + dy * dy + dz * dz;
    if (near >= least * least) return;
    /* The middle one stays, so where this one may be is a circle about the way the lock was going: the nearest place on it. */
    const ax = (now[o - 3] as number) - (now[o - 6] as number);
    const ay = (now[o - 2] as number) - (now[o - 5] as number);
    const az = (now[o - 1] as number) - (now[o - 4] as number);
    const before = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
    /* How far on along that way it has to be for the two to be `least` apart: the law of cosines. */
    const on = (least * least - before * before - apart * apart) / (2 * before);
    const bx = (now[o] as number) - (now[o - 3] as number);
    const by = (now[o + 1] as number) - (now[o - 2] as number);
    const bz = (now[o + 2] as number) - (now[o - 1] as number);
    const along = (bx * ax + by * ay + bz * az) / before;
    let sx = bx - (ax / before) * along;
    let sy = by - (ay / before) * along;
    let sz = bz - (az / before) * along;
    let side = Math.sqrt(sx * sx + sy * sy + sz * sz);
    if (side < 1e-7) {
      /* Straight back on itself: to any side of it. */
      sx = Math.abs(ax) < before * 0.7 ? before : 0;
      sy = sx === 0 ? before : 0;
      sz = 0;
      const k = (sx * ax + sy * ay) / (before * before);
      sx -= ax * k;
      sy -= ay * k;
      sz -= az * k;
      side = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
    }
    const out = Math.sqrt(Math.max(0, apart * apart - on * on)) / side;
    now[o] = (now[o - 3] as number) + (ax / before) * on + sx * out;
    now[o + 1] = (now[o - 2] as number) + (ay / before) * on + sy * out;
    now[o + 2] = (now[o - 1] as number) + (az / before) * on + sz * out;
  }

  /** What is in the world told in the head's own space again. */
  private say(): void {
    const { head, now, guideLine: line } = this;
    const scale = at4(head, 0) ** 2 + at4(head, 1) ** 2 + at4(head, 2) ** 2 || 1;
    let most = 0;
    const [a0, a1, a2] = [at4(head, 0) / scale, at4(head, 1) / scale, at4(head, 2) / scale];
    const [b0, b1, b2] = [at4(head, 4) / scale, at4(head, 5) / scale, at4(head, 6) / scale];
    const [c0, c1, c2] = [at4(head, 8) / scale, at4(head, 9) / scale, at4(head, 10) / scale];
    const [ox, oy, oz] = [at4(head, 12), at4(head, 13), at4(head, 14)];
    const { steps } = this.locks;
    for (let q = 0; q < this.guides.length * steps; q += 1) {
      const k = this.guides[Math.floor(q / steps)] as number;
      if (this.isTied[k] !== 0) continue;
      const i = (k * steps + (q % steps)) * 3;
      const x = (now[i] as number) - ox;
      const y = (now[i + 1] as number) - oy;
      const z = (now[i + 2] as number) - oz;
      const u = x * a0 + y * a1 + z * a2;
      const v = x * b0 + y * b1 + z * b2;
      const w = x * c0 + y * c1 + z * c2;
      const off =
        Math.abs(u - (line[i] as number)) +
        Math.abs(v - (line[i + 1] as number)) +
        Math.abs(w - (line[i + 2] as number));
      if (off > most) most = off;
      line[i] = u;
      line[i + 1] = v;
      line[i + 2] = w;
    }
    /* A twentieth of a millimetre a frame is hair that hangs still. */
    this.hasMoved = most > 5e-5;
    if (!this.hasMoved) return;
    outOf(this.locks, line, this.guideOut, this.guides);
    this.isBehind = true;
  }
}

const at = (from: Float32Array, i: number, c: number): number => from[i * 3 + c] as number;
const at4 = (from: Float32Array, i: number): number => from[i] as number;

function carry(m: Float32Array, from: Float32Array, i: number, to: Float32Array, o: number): void {
  const x = from[i] as number;
  const y = from[i + 1] as number;
  const z = from[i + 2] as number;
  for (let c = 0; c < 3; c += 1)
    to[o + c] = at4(m, c) * x + at4(m, 4 + c) * y + at4(m, 8 + c) * z + at4(m, 12 + c);
}

/** How far a place is from a solid's own line. */
function farFrom(now: Float32Array, o: number, solids: HairSolids, j: number): number {
  const [ax, ay, az] = [solids[j] as number, solids[j + 1] as number, solids[j + 2] as number];
  const bx = (solids[j + 3] as number) - ax;
  const by = (solids[j + 4] as number) - ay;
  const bz = (solids[j + 5] as number) - az;
  const x = (now[o] as number) - ax;
  const y = (now[o + 1] as number) - ay;
  const z = (now[o + 2] as number) - az;
  const long = bx * bx + by * by + bz * bz;
  const t = long > 0 ? Math.min(1, Math.max(0, (x * bx + y * by + z * bz) / long)) : 0;
  return Math.sqrt((x - bx * t) ** 2 + (y - by * t) ** 2 + (z - bz * t) ** 2);
}

/** A place out of a solid by the nearest way, to `least` from its line, where it is nearer. */
function pushOut(now: Float32Array, o: number, solids: HairSolids, j: number, least: number): void {
  const ax = solids[j] as number;
  const ay = solids[j + 1] as number;
  const az = solids[j + 2] as number;
  const bx = (solids[j + 3] as number) - ax;
  const by = (solids[j + 4] as number) - ay;
  const bz = (solids[j + 5] as number) - az;
  const x = (now[o] as number) - ax;
  const y = (now[o + 1] as number) - ay;
  const z = (now[o + 2] as number) - az;
  const long = bx * bx + by * by + bz * bz;
  const t = long > 0 ? Math.min(1, Math.max(0, (x * bx + y * by + z * bz) / long)) : 0;
  const dx = x - bx * t;
  const dy = y - by * t;
  const dz = z - bz * t;
  const far = dx * dx + dy * dy + dz * dz;
  if (far >= least * least || far < 1e-18) return;
  const k = least / Math.sqrt(far) - 1;
  now[o] = (now[o] as number) + dx * k;
  now[o + 1] = (now[o + 1] as number) + dy * k;
  now[o + 2] = (now[o + 2] as number) + dz * k;
}

/** How far a place of a sheet has gone: written to again for each. */
const GONE = new Float32Array(3);
/** Which joints a place goes by: written to again for each. */
const BY = { by: 0, other: 0, share: 0 };
/** One number of a place, or of a way where `placed` is 0, moved as a joint is. */
const put = (
  joints: ArrayLike<number>,
  j: number,
  of: Float32Array,
  o: number,
  c: number,
  placed: 0 | 1,
): number => {
  const m = j * 16 + c;
  return (
    (joints[m] as number) * (of[o] as number) +
    (joints[m + 4] as number) * (of[o + 1] as number) +
    (joints[m + 8] as number) * (of[o + 2] as number) +
    (joints[m + 12] as number) * placed
  );
};

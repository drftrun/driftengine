/**
 * What is sewn onto a garment and shows: patch pockets, a fly, and the stitches beside a seam. One responsibility: how high the cloth stands for them, told of any place on it.
 *
 * They are drawn into its folds and not built: a pocket is a millimetre and a half of cloth, and a stitch four tenths of one. So each is a height over two ways along the cloth, in metres, which whoever draws it asks
 * as finely as its texels are.
 *
 * What it gives up is a pocket that something is put into, and thread of another colour. What would make it wrong is a garment that is not trousers or a top.
 */
import type { MeshData } from '@driftengine/drft';
import type { Measured } from './body.ts';
import { smooth } from './sew.ts';

/** Cloth that stands higher: where every corner is along two ways of it, NaN where it has no part in it, and how high it is at such a place. */
export interface SewnOn {
  readonly across: Float32Array;
  readonly up: Float32Array;
  readonly high: (across: number, up: number) => number;
}
/** What of it a garment has. */
export interface Sewing {
  readonly pockets: boolean;
  readonly fly: boolean;
  readonly stitched: boolean;
}

/** How thick a patch is, how far in from its edge it is stitched, and how far beside a seam, in metres. */
const [THICK, INSET, BESIDE] = [0.0015, 0.004, 0.0055];
/** How long a stitch is with the gap after it, and how much of that is thread; how wide the thread is. */
const [STITCH, THREAD, WIDE] = [0.0042, 0.68, 0.0009];

/** A row of stitches: how high it stands so far beside its line and so far along it. The thread draws the cloth in under it. */
function row(beside: number, along: number): number {
  if (Math.abs(beside) > 0.005) return 0;
  const at = along / STITCH - Math.floor(along / STITCH);
  const thread = at < THREAD ? Math.sin((at / THREAD) * Math.PI) ** 0.5 : 0;
  const over = Math.max(0, 1 - (beside / WIDE) ** 2) ** 0.5;
  return thread * over * 0.0008 - 0.0005 * Math.exp(-((beside / 0.0018) ** 2));
}
/** A patch, `wide` and `tall` from its middle to its edges and lower by a point, with a hem at its top. */
function patch(wide: number, tall: number, point: number): (x: number, y: number) => number {
  return (x, y) => {
    const under = -tall - point * (1 - Math.min(1, Math.abs(x) / wide)) - y;
    const edges = [Math.abs(x) - wide, y - tall, under * 0.97] as const;
    const out = Math.max(...edges);
    if (out > 0.004) return 0;
    const isSide = out === edges[0];
    return (
      THICK * smooth(0.5 - out / 0.0014) +
      (out === edges[1] ? 0 : row(out + INSET, isSide ? y : x)) +
      (out < -INSET ? row(tall - y - 0.018, x) : 0)
    );
  };
}

export function sewnOn(
  { positions: p, normals: n }: MeshData,
  { thighs, hipY, neckAt, limbs }: Measured,
  { pockets, fly, stitched }: Sewing,
  seams: readonly Float32Array[],
): readonly SewnOn[] {
  const count = p.length / 3;
  const out: SewnOn[] = [];
  const middle = (thighs[0][0] + thighs[1][0]) / 2;
  const isTop = highest(p) > hipY + 0.25;
  /** One that lies on the front or the back, from a middle of its own. */
  const lies = (x: number, y: number, way: 1 | -1, high: SewnOn['high']): void => {
    const isOn = (v: number): boolean => n[v * 3 + 2]! * way > 0.15;
    out.push({
      across: Float32Array.from({ length: count }, (_, v) =>
        isOn(v) ? p[v * 3]! - x : Number.NaN,
      ),
      up: Float32Array.from({ length: count }, (_, v) =>
        isOn(v) ? p[v * 3 + 1]! - y : Number.NaN,
      ),
      high,
    });
  };
  if (pockets && isTop) {
    /* One, on the left of a chest. */
    const left = limbs[0]!.line[0]![0] - middle;
    lies(middle + left * 0.5, neckAt[1] - 0.17, 1, patch(0.052, 0.058, 0.012));
  } else if (pockets) {
    for (const { 0: x } of thighs) {
      lies(middle + (x - middle) * 0.95, hipY - 0.035, -1, patch(0.066, 0.07, 0.016));
      /* And one to put a hand in before, cut aslant from the waistband to the side. */
      const s = Math.sign(x - middle);
      lies(middle + s * 0.108, hipY + 0.02, 1, (across, up) => {
        const [a, b] = [across * s, up];
        const beside = (a * 0.13 + b * 0.075) / Math.hypot(0.13, 0.075);
        /* It goes out at either end, where it is sewn into the waistband and into the side. */
        const ends = smooth((0.075 - Math.abs(b)) / 0.012);
        if (ends === 0) return 0;
        const flap = smooth(0.5 - beside / 0.0016) * smooth((beside + 0.03) / 0.03);
        return (THICK * 0.8 * flap + row(beside + 0.005, b)) * ends;
      });
    }
  }
  if (fly && !isTop) {
    const [wide, low] = [0.034, hipY - 0.055];
    lies(middle, low, 1, (across, up) => {
      if (up < -0.004 || Math.abs(across) > 0.05) return 0;
      /* Down beside the middle and round to it, and the edge of the flap in the middle. */
      const isRound = up < wide && across > 0;
      const beside = isRound ? Math.hypot(across, up - wide) - wide : across - wide;
      const along = isRound ? Math.atan2(across, wide - up) * wide : up;
      return (
        THICK * 0.7 * smooth(0.5 - across / 0.0016) * smooth((across + 0.02) / 0.02) +
        (across > 0 ? row(beside, along) : 0)
      );
    });
  }
  if (stitched)
    for (const line of seams)
      out.push({
        across: line.map((off) => (Math.abs(off) < 0.06 ? off : Number.NaN)),
        /* A way that is never level with a seam, or a row along it would be one stitch. */
        up: Float32Array.from(
          { length: count },
          (_, v) => p[v * 3 + 1]! + p[v * 3]! * 0.6 + p[v * 3 + 2]! * 0.35,
        ),
        high: (across, up) => row(Math.abs(across) - BESIDE, up),
      });
  return out;
}

function highest(p: ArrayLike<number>): number {
  let most = -Infinity;
  for (let i = 1; i < p.length; i += 3) most = Math.max(most, p[i]!);
  return most;
}

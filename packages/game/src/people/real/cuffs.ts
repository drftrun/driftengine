/**
 * The cuffs of boxing gloves, on the arms they are on.
 *
 * They are in the file as one size for everybody and all of the hand's, so a strong forearm came out through them, and a hand that was bent took its
 * cuff along and showed what is in it, which is nothing. A cuff is as wide as the arm in it and a little more, and its open end stays with the forearm.
 */

/** How much wider than the arm in it a cuff is, in metres, and how near a point of the skin has to be to be that arm: along it, and round it as a cosine. */
const [ROOM, NEAR, BESIDE] = [0.006, 0.012, 0.88];
/** From how far up its forearm a cuff is that much the forearm's, in metres. */
const [OPEN_AT, OPEN] = [0.045, 0.85];

type V = readonly [number, number, number];

/** Numbers that are changed in place. */
type Numbers = { [i: number]: number };

export interface Cuffed {
  /** The glove's own points, changed, and which of them are its cuff. */
  readonly points: Float32Array;
  readonly isCuff: (i: number) => boolean;
  /** Four joints and four weights of 255 a point, changed. */
  readonly joints: Numbers;
  readonly weights: Numbers;
  readonly skin: Float32Array;
  /** Each side's elbow and wrist, and which joints those are. */
  readonly arms: readonly { elbow: V; wrist: V; forearm: number; hand: number }[];
}

export function cuffed({ points, isCuff, joints, weights, skin, arms }: Cuffed): void {
  for (const { elbow, wrist, forearm, hand } of arms) {
    const line = unit(minus(wrist, elbow));
    /** How far along the forearm a place is from the wrist, and what is left of it: which way it is out from the middle, and how far. */
    const told = (from: Float32Array, i: number): { along: number; way: V; far: number } => {
      const v = minus([from[i * 3] ?? 0, from[i * 3 + 1] ?? 0, from[i * 3 + 2] ?? 0], wrist);
      const along = dot(v, line);
      const out: V = [v[0] - line[0] * along, v[1] - line[1] * along, v[2] - line[2] * along];
      return { along, way: unit(out), far: Math.sqrt(dot(out, out)) };
    };
    const arm = Array.from({ length: skin.length / 3 }, (_, i) => told(skin, i)).filter(
      ({ along, far }) => along > -0.09 && along < 0.03 && far < 0.09,
    );
    for (let i = 0; i < points.length / 3; i += 1) {
      const which = [0, 1, 2, 3].findIndex((c) => joints[i * 4 + c] === hand);
      if (which < 0 || (weights[i * 4 + which] ?? 0) === 0 || !isCuff(i)) continue;
      const { along, way, far } = told(points, i);
      let wide = 0;
      for (const one of arm)
        if (Math.abs(one.along - along) < NEAR && dot(one.way, way) > BESIDE)
          wide = Math.max(wide, one.far);
      const by = Math.max(0, wide + ROOM - far);
      for (let c = 0; c < 3; c += 1)
        points[i * 3 + c] = (points[i * 3 + c] ?? 0) + (way[c] as number) * by;
      /* Its open end goes with the forearm, and less and less of it toward the hand. */
      const t = Math.min(1, Math.max(0, -along / OPEN_AT));
      const free = [0, 1, 2, 3].find((c) => (weights[i * 4 + c] ?? 0) === 0);
      if (free === undefined) continue;
      const share = Math.round((weights[i * 4 + which] ?? 0) * OPEN * t * t * (3 - 2 * t));
      joints[i * 4 + free] = forearm;
      weights[i * 4 + free] = share;
      weights[i * 4 + which] = (weights[i * 4 + which] ?? 0) - share;
    }
  }
}

const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (v: V): V => {
  const long = Math.sqrt(dot(v, v)) || 1;
  return [v[0] / long, v[1] / long, v[2] / long];
};

/** One set of points taken to another: turned, sized and moved as a whole first, and then bent so that each comes to lie where it should, smoothly between them. */
export type Point = readonly [number, number, number];
export type Way = (q: Point) => Point;

/**
 * Turned to look straight ahead, sized and moved. By the line between its eyes and no other: a head that looks down a little was made so, and a face with a chin farther forward than another's is no head that is held higher.
 *
 * How large it is comes from the middle one of several measures, since some faces are small on a large head.
 */
export function wholly(
  from: { readonly eyes: readonly [left: Point, right: Point]; readonly points: readonly Point[] },
  to: readonly Point[],
  sizes: readonly number[],
): { readonly way: Way; readonly size: number } {
  const middle = (all: readonly Point[]): Point =>
    [0, 1, 2].map((c) => all.reduce((sum, p) => sum + p[c]!, 0) / all.length) as unknown as Point;
  const [a, b] = [middle(from.points), middle(to)];
  const size = [...sizes].sort((x, y) => x - y)[sizes.length >> 1]!;
  const [left, right] = from.eyes;
  const [x, y, z] = [left[0] - right[0], left[1] - right[1], left[2] - right[2]];
  const flat = Math.hypot(x, z) || 1;
  const all = Math.hypot(flat, y) || 1;
  const [cy, sy, cr, sr] = [x / flat, z / flat, flat / all, y / all];
  return {
    size,
    way: (p) => {
      const [px, py, pz] = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
      const [ax, az] = [px * cy + pz * sy, pz * cy - px * sy];
      return [
        (ax * cr + py * sr) * size + b[0],
        (py * cr - ax * sr) * size + b[1],
        az * size + b[2],
      ];
    },
  };
}

/** Each of `from` to where it goes in `to`, and what is between them with them: as a thin plate would, with a straight part. `slack` is how much each may miss for the whole to be smoother: 0 is none. */
export function bent(from: readonly Point[], to: readonly Point[], slack = 0): Way {
  const n = from.length;
  const wide = n + 4;
  const m = Array.from({ length: wide }, () => new Float64Array(wide + 3));
  const far = (p: Point, q: Point): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  from.forEach((p, i) => {
    from.forEach((q, j) => {
      m[i]![j] = far(p, q) - (i === j ? slack : 0);
    });
    [1, ...p].forEach((x, k) => {
      m[i]![n + k] = x;
      m[n + k]![i] = x;
    });
    for (let c = 0; c < 3; c += 1) m[i]![wide + c] = to[i]![c]! - p[c]!;
  });
  /* Points that lie in a plane say nothing of what is off it: a little stiffness there keeps it as it was. */
  for (let k = 1; k < 4; k += 1) m[n + k]![n + k] = -1e-3;
  for (let c = 0; c < wide; c += 1) {
    let best = c;
    for (let r = c + 1; r < wide; r += 1)
      if (Math.abs(m[r]![c]!) > Math.abs(m[best]![c]!)) best = r;
    [m[c], m[best]] = [m[best]!, m[c]!];
    const by = m[c]![c]! || 1e-12;
    for (let r = 0; r < wide; r += 1) {
      if (r === c) continue;
      const k = m[r]![c]! / by;
      if (k !== 0) for (let j = c; j < wide + 3; j += 1) m[r]![j]! -= k * m[c]![j]!;
    }
  }
  const weight = m.map((row, i) => [0, 1, 2].map((c) => row[wide + c]! / (row[i]! || 1e-12)));
  return (q) => {
    const out = [q[0], q[1], q[2]];
    from.forEach((p, i) => {
      const d = far(p, q);
      for (let c = 0; c < 3; c += 1) out[c]! += weight[i]![c]! * d;
    });
    [1, ...q].forEach((x, k) => {
      for (let c = 0; c < 3; c += 1) out[c]! += weight[n + k]![c]! * x;
    });
    return out as unknown as Point;
  };
}

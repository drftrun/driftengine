/** Places in the air to keep the light of, for whoever walks through a level. */

export interface GridOptions {
  /** How far apart, in metres: 1.5 where absent. */
  readonly apart?: number;
  /** How high over what somebody can stand on: at the knees and at the head where absent. */
  readonly heights?: readonly number[];
  /** The most there may be: 20,000 where absent. They are set further apart to keep to it. */
  readonly most?: number;
}

/**
 * Places over every floor of a level, on a grid: one over each surface that faces up and has room for somebody above it. Floors over
 * each other each have their own. Places inside of something are left out when the light is gathered, which sees it.
 */
export function placesOver(
  meshes: readonly { readonly positions: Float32Array; readonly indices: Uint32Array }[],
  { apart = 1.5, heights = [0.4, 1.6], most = 20_000 }: GridOptions = {},
): Float32Array {
  for (let step = apart; ; step *= 1.25) {
    const known = new Set<string>();
    const out: number[] = [];
    for (const { positions: p, indices } of meshes)
      for (let t = 0; t < indices.length && out.length <= most * 3; t += 3) {
        const [a, b, c] = [indices[t]! * 3, indices[t + 1]! * 3, indices[t + 2]! * 3] as [
          number,
          number,
          number,
        ];
        const [ux, uy, uz] = [0, 1, 2].map((k) => p[b + k]! - p[a + k]!) as [
          number,
          number,
          number,
        ];
        const [vx, vy, vz] = [0, 1, 2].map((k) => p[c + k]! - p[a + k]!) as [
          number,
          number,
          number,
        ];
        const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
        if (n[1] <= 0.6 * Math.hypot(...n)) continue;
        const whole = ux * vz - uz * vx;
        if (whole === 0) continue;
        const [x0, x1] = [Math.min(p[a]!, p[b]!, p[c]!), Math.max(p[a]!, p[b]!, p[c]!)];
        const [z0, z1] = [
          Math.min(p[a + 2]!, p[b + 2]!, p[c + 2]!),
          Math.max(p[a + 2]!, p[b + 2]!, p[c + 2]!),
        ];
        for (let i = Math.ceil(x0 / step); i <= Math.floor(x1 / step); i++)
          for (let k = Math.ceil(z0 / step); k <= Math.floor(z1 / step); k++) {
            const dx = i * step - p[a]!;
            const dz = k * step - p[a + 2]!;
            const s = (dx * vz - dz * vx) / whole;
            const r = (ux * dz - uz * dx) / whole;
            if (s < 0 || r < 0 || s + r > 1) continue;
            const y = p[a + 1]! + uy * s + vy * r;
            for (const high of heights) {
              /* Two floors a hand apart are one to stand on. */
              const key = `${i},${k},${Math.round((y + high) / 0.5)}`;
              if (known.has(key)) continue;
              known.add(key);
              out.push(i * step, y + high, k * step);
            }
          }
      }
    if (out.length <= most * 3) return Float32Array.from(out);
  }
}

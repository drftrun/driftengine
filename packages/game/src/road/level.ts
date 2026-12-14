/** Ground made level where a road goes, and eased back into the hills on either side of it. */
import type { Ground } from '../runtime/ground.ts';
import type { RoadLine } from './line.ts';

/** How far under the road the ground is put, so that neither shows through the other. */
const UNDER = 0.22;
/** Metres beside the road that are as level as it is. */
const VERGE = 2.5;

export function levelUnder(ground: Ground, roads: readonly RoadLine[]): void {
  const { width, depth, spacingM, heights, origin } = ground;
  const [ox, oy, oz] = origin as unknown as [number, number, number];
  const near = new Float32Array(width * depth).fill(Infinity);
  const wanted = new Float32Array(width * depth);
  for (const line of roads) {
    const half = line.width / 2 + VERGE;
    const reach = half + 26;
    const cells = Math.ceil(reach / spacingM);
    for (let i = 0; i < line.count; i += 1) {
      const [x, y, z] = [
        line.at[i * 3] as number,
        line.at[i * 3 + 1] as number,
        line.at[i * 3 + 2] as number,
      ];
      const [wx, wz, lean] = [
        line.way[i * 2] as number,
        line.way[i * 2 + 1] as number,
        line.lean[i] as number,
      ];
      const [cx, cz] = [Math.round((x - ox) / spacingM), Math.round((z - oz) / spacingM)];
      for (let iz = Math.max(0, cz - cells); iz <= Math.min(depth - 1, cz + cells); iz += 1)
        for (let ix = Math.max(0, cx - cells); ix <= Math.min(width - 1, cx + cells); ix += 1) {
          const [dx, dz] = [ox + ix * spacingM - x, oz + iz * spacingM - z];
          const far = Math.sqrt(dx * dx + dz * dz) - half;
          const at = iz * width + ix;
          if (far >= (near[at] as number) || far > reach - half) continue;
          near[at] = far;
          const left = Math.max(-half, Math.min(half, dx * wz - dz * wx));
          wanted[at] = y - left * lean - UNDER - oy;
        }
    }
  }
  for (let at = 0; at < heights.length; at += 1) {
    const far = near[at] as number;
    if (far === Infinity) continue;
    const was = heights[at] as number;
    const to = wanted[at] as number;
    /* A cutting is as steep as a bank of earth stands: a metre up takes more than a metre along. */
    const over = Math.max(6, Math.min(26, Math.abs(was - to) * 1.8));
    const t = Math.max(0, Math.min(1, far / over));
    heights[at] = to + (was - to) * t * t * (3 - 2 * t);
  }
}

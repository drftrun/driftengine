/**
 * The parts a joined mesh was made of, and the runs of them a camera can see.
 *
 * **Joining by material saves the draws and loses the culling**: a hall of four hundred parts in seventy
 * draws is drawn whole whichever way the camera looks, and a third of its triangles were behind it. The
 * parts are still there, one after another in the index buffer, so a draw of the mesh is one draw for each
 * run of them in view, from buffers that stay bound.
 *
 * **Always, where `cullDraws` is asked for**: that one is off because a mesh its shader displaces is larger
 * than its positions say, and only a mesh nothing displaces has sections. A rig, a bending channel and a
 * rewritten mesh have none, so what is left out here is never seen to be.
 *
 * What it gives up is a draw where a part out of view lies between two in it, so a small one is drawn anyway
 * (`BRIDGED_INDICES`). What would make it wrong is a vertex stage that moves a vertex some new way.
 */
import type { ReadonlyMat4 } from 'gl-matrix';

import type { Bounds } from '../math/bounds.ts';
import { sphereInFrustum, type Frustum } from '../math/frustum.ts';

/** Below this many indices a mesh is drawn whole: the GPU draws it before the CPU has chosen. */
export const SECTIONED_INDICES = 90_000;
/** A part out of view this small or smaller, between two in view, costs less to draw than to step over. */
export const BRIDGED_INDICES = 1_500;

/** A joined mesh's parts in index order: where each starts, how long it is, and the sphere it fills. */
export interface MeshSections {
  readonly count: number;
  /** One more than there are parts: part `i` is `starts[i]` to `starts[i + 1]`. */
  readonly starts: Uint32Array;
  /** Centre and radius, four floats a part, in the mesh's own space. */
  readonly spheres: Float32Array;
  /** The runs found by the last `sectionsInView`: first index and index count, two a run. */
  readonly runs: Uint32Array;
}

/** What a mesh keeps of the parts it was joined from, or null where it is drawn whole. */
export function sectionsOf(
  parts: readonly {
    readonly indexCount: number;
    readonly bounds: Pick<Bounds, 'centre' | 'radius'>;
  }[],
): MeshSections | null {
  let indices = 0;
  for (const part of parts) indices += part.indexCount;
  if (parts.length < 2 || indices < SECTIONED_INDICES) return null;
  const starts = new Uint32Array(parts.length + 1);
  const spheres = new Float32Array(parts.length * 4);
  parts.forEach(({ indexCount, bounds }, i) => {
    starts[i + 1] = (starts[i] as number) + indexCount;
    spheres.set(bounds.centre, i * 4);
    spheres[i * 4 + 3] = bounds.radius;
  });
  return { count: parts.length, starts, spheres, runs: new Uint32Array(parts.length * 2) };
}

/**
 * The runs of parts a camera sees under `model`, into `sections.runs`; returns how many. None is a mesh
 * wholly out of view.
 */
export function sectionsInView(
  sections: MeshSections,
  frustum: Frustum,
  model: ReadonlyMat4,
): number {
  const { count, starts, spheres, runs } = sections;
  const m = model as Float32Array;
  const across = Math.hypot(m[0] as number, m[1] as number, m[2] as number);
  const up = Math.hypot(m[4] as number, m[5] as number, m[6] as number);
  const along = Math.hypot(m[8] as number, m[9] as number, m[10] as number);
  const scale = Math.max(across, up, along);
  let found = 0;
  let end = -1;
  for (let i = 0; i < count; i++) {
    const x = spheres[i * 4] as number;
    const y = spheres[i * 4 + 1] as number;
    const z = spheres[i * 4 + 2] as number;
    const seen = sphereInFrustum(
      frustum,
      (m[0] as number) * x + (m[4] as number) * y + (m[8] as number) * z + (m[12] as number),
      (m[1] as number) * x + (m[5] as number) * y + (m[9] as number) * z + (m[13] as number),
      (m[2] as number) * x + (m[6] as number) * y + (m[10] as number) * z + (m[14] as number),
      (spheres[i * 4 + 3] as number) * scale,
    );
    if (!seen) continue;
    const first = starts[i] as number;
    const next = starts[i + 1] as number;
    if (next === first) continue;
    if (found > 0 && first - end <= BRIDGED_INDICES) {
      const run = (found - 1) * 2;
      runs[run + 1] = next - (runs[run] as number);
    } else {
      runs[found * 2] = first;
      runs[found * 2 + 1] = next - first;
      found += 1;
    }
    end = next;
  }
  return found;
}

import type { JointTrack } from '@driftengine/drft';

import { localMatrix } from './gltf.ts';
import type { GltfDocument } from './gltf.ts';

/**
 * What a skeleton hangs from, carried into its clips.
 *
 * A skin's own joints are kept and the nodes above them are not, so a rig under a node that scales it by a hundredth or
 * stands it up, which is how most characters are exported, came out a hundred times too large and on its back the moment a
 * clip was played. The bind matrices know nothing of it: they are given whole. **So the transforms above are put into the
 * tracks of the joint that lost them**, and a file with nothing above its skeleton is read exactly as it was.
 *
 * The clips are also moved to where the vertices are. A file may hold its mesh around the middle and stand the skeleton on
 * the ground, and since a skinned primitive is not baked, a character would leap by half its height when its clip began.
 * What this gives up is a file whose rest is not its bind for most joints: there the clip stays where its nodes put it.
 */
export interface Above {
  /** Sorted index of the joint whose parent the skin does not have. */
  readonly joint: number;
  readonly matrix: readonly number[];
  readonly turn: readonly number[];
  readonly size: number;
  readonly rest: Readonly<Record<'translation' | 'rotation' | 'scale', readonly number[]>>;
}

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function product(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1)
      for (let k = 0; k < 4; k += 1)
        out[c * 4 + r] =
          (out[c * 4 + r] as number) + (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
  return out;
}

/** The inverse of a transform with no projection in it, or null where it is flat. */
function inverse(m: ArrayLike<number>): number[] | null {
  const [a, b, c] = [0, 4, 8].map((at) => [m[at], m[at + 1], m[at + 2]] as number[]) as [
    number[],
    number[],
    number[],
  ];
  const cross = (x: number[], y: number[]): number[] => [
    (x[1] as number) * (y[2] as number) - (x[2] as number) * (y[1] as number),
    (x[2] as number) * (y[0] as number) - (x[0] as number) * (y[2] as number),
    (x[0] as number) * (y[1] as number) - (x[1] as number) * (y[0] as number),
  ];
  const [bc, ca, ab] = [cross(b, c), cross(c, a), cross(a, b)];
  const d =
    (a[0] as number) * (bc[0] as number) +
    (a[1] as number) * (bc[1] as number) +
    (a[2] as number) * (bc[2] as number);
  if (Math.abs(d) < 1e-20) return null;
  const out = [...IDENTITY];
  for (let k = 0; k < 3; k += 1) {
    out[k * 4] = (bc[k] as number) / d;
    out[k * 4 + 1] = (ca[k] as number) / d;
    out[k * 4 + 2] = (ab[k] as number) / d;
  }
  for (let r = 0; r < 3; r += 1)
    out[12 + r] = -(
      (out[r] as number) * (m[12] as number) +
      (out[4 + r] as number) * (m[13] as number) +
      (out[8 + r] as number) * (m[14] as number)
    );
  return out;
}

const near = (a: readonly number[], b: readonly number[]): boolean => {
  const size = Math.max(1, Math.hypot(a[12] as number, a[13] as number, a[14] as number));
  return a.every((one, i) => Math.abs(one - (b[i] as number)) < (i < 12 ? 0.01 : 0.01 * size));
};

/** The turn of a matrix whose columns are at right angles, and their common length. */
function parted(m: readonly number[]): { readonly turn: number[]; readonly size: number } {
  const lengths = [0, 4, 8].map(
    (at) => Math.hypot(m[at] as number, m[at + 1] as number, m[at + 2] as number) || 1,
  );
  const at = (r: number, c: number): number => (m[c * 4 + r] as number) / (lengths[c] as number);
  const [xx, yy, zz] = [at(0, 0), at(1, 1), at(2, 2)];
  /* The largest of the four is found first, so that none of the others is divided by next to nothing. */
  const w = Math.sqrt(Math.max(0, 1 + xx + yy + zz)) / 2;
  const x = Math.sqrt(Math.max(0, 1 + xx - yy - zz)) / 2;
  const y = Math.sqrt(Math.max(0, 1 - xx + yy - zz)) / 2;
  const z = Math.sqrt(Math.max(0, 1 - xx - yy + zz)) / 2;
  const most = Math.max(w, x, y, z);
  const [a, b, c] = [at(2, 1) - at(1, 2), at(0, 2) - at(2, 0), at(1, 0) - at(0, 1)];
  const [d, e, f] = [at(0, 1) + at(1, 0), at(0, 2) + at(2, 0), at(1, 2) + at(2, 1)];
  const k = 1 / (4 * most);
  const turn =
    most === w
      ? [a * k, b * k, c * k, w]
      : most === x
        ? [x, d * k, e * k, a * k]
        : most === y
          ? [d * k, y, f * k, b * k]
          : [e * k, f * k, z, c * k];
  return {
    turn,
    size: Math.cbrt((lengths[0] as number) * (lengths[1] as number) * (lengths[2] as number)),
  };
}

/** Every joint of a skin that hangs from something the skin does not have, where that moves, turns or scales it. */
export function readAbove(
  doc: GltfDocument,
  parentOf: ReadonlyMap<number, number>,
  order: readonly number[],
  inverseBind: Float32Array,
): Above[] {
  const locals = new Map<number, number[]>();
  const local = (node: number): number[] => {
    const known = locals.get(node) ?? localMatrix(doc.nodes?.[node] ?? {});
    locals.set(node, known);
    return known;
  };
  const whole = (node: number | undefined): number[] => {
    let matrix = [...IDENTITY];
    for (
      let at = node, steps = 0;
      at !== undefined && steps < 1000;
      at = parentOf.get(at), steps += 1
    )
      matrix = product(local(at), matrix);
    return matrix;
  };
  const roots = order.flatMap((node, joint) => {
    const parent = parentOf.get(node);
    if (parent === undefined || order.includes(parent)) return [];
    const above = whole(parent);
    return near(above, IDENTITY) ? [] : [{ joint, node, above }];
  });
  if (roots.length === 0) return [];

  /* Where the nodes put a joint against where the vertices were bound to it: the same for most of them, or not at all. */
  const told = order.flatMap((node, j) => {
    const bind = inverse(inverseBind.subarray(j * 16, j * 16 + 16));
    const rest = inverse(whole(node));
    return bind === null || rest === null ? [] : [product(bind, rest)];
  });
  let shift = IDENTITY;
  let most = Math.max(1, order.length * 0.3);
  for (const one of told) {
    const votes = told.filter((other) => near(one, other)).length;
    if (votes > most) [shift, most] = [one, votes];
  }

  return roots.map(({ joint, node, above }) => {
    const matrix = product(shift, above);
    const own = local(node);
    const { turn } = parted(own);
    return {
      joint,
      matrix,
      ...parted(matrix),
      rest: {
        translation: [own[12] as number, own[13] as number, own[14] as number],
        rotation: turn,
        scale: [0, 4, 8].map((at) =>
          Math.hypot(own[at] as number, own[at + 1] as number, own[at + 2] as number),
        ),
      },
    };
  });
}

const WIDTH = { translation: 3, rotation: 4, scale: 3 } as const;

/** Keys of one joint with what is above it put into them. The array that came in is left alone: files share theirs. */
function carried(
  above: Above,
  path: 'translation' | 'rotation' | 'scale',
  values: ArrayLike<number>,
): Float32Array {
  const out = new Float32Array(values.length);
  const { matrix: m, turn, size } = above;
  const [ax, ay, az, aw] = turn as [number, number, number, number];
  for (let i = 0; i + WIDTH[path] <= values.length; i += WIDTH[path]) {
    const [x, y, z] = [values[i] as number, values[i + 1] as number, values[i + 2] as number];
    if (path === 'scale') out.set([x * size, y * size, z * size], i);
    else if (path === 'translation')
      for (let r = 0; r < 3; r += 1)
        out[i + r] =
          (m[r] as number) * x +
          (m[4 + r] as number) * y +
          (m[8 + r] as number) * z +
          (m[12 + r] as number);
    else {
      const w = values[i + 3] as number;
      out.set(
        [
          aw * x + ax * w + ay * z - az * y,
          aw * y - ax * z + ay * w + az * x,
          aw * z + ax * y - ay * x + az * w,
          aw * w - ax * x - ay * y - az * z,
        ],
        i,
      );
    }
  }
  return out;
}

/** A clip's tracks with what is above each root put into them, and a still one where the clip says nothing of the root. */
export function carryAbove(tracks: readonly JointTrack[], above: readonly Above[]): JointTrack[] {
  if (above.length === 0 || tracks.length === 0) return [...tracks];
  const out: JointTrack[] = [];
  const roots = new Map(above.map((one) => [one.joint, one]));
  for (const track of tracks) {
    const root = roots.get(track.joint);
    out.push(
      root === undefined ? track : { ...track, values: carried(root, track.path, track.values) },
    );
  }
  for (const root of above)
    for (const path of ['translation', 'rotation', 'scale'] as const)
      if (!tracks.some((track) => track.joint === root.joint && track.path === path))
        out.push({
          joint: root.joint,
          path,
          times: new Float32Array([0]),
          values: carried(root, path, root.rest[path]),
        });
  return out;
}

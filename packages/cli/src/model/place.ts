/**
 * Moving, turning and scaling: a part with all that hangs on it, or the whole model with everything in it that has a place.
 *
 * A mesh lies in the file where it stands, and the hierarchy beside it says what it turns about. Both go together here, or a door that was
 * moved would swing about where it hung before.
 */
import type { DrftInstanceGroup, DrftNode, DrftSkin, MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import {
  type Matrix,
  apart,
  back,
  evenScale,
  forNormals,
  grows,
  matrixOf,
  moving,
  placed,
  times,
  turnOf,
  turned,
} from './matrix.ts';
import { namesOf, without } from './parts.ts';
import { type Model, type ModelHands, type Triple, meshOf } from './step.ts';

/** A mesh somewhere else: its places, what faces which way, and its winding where it was turned inside out. */
export function placedMesh(mesh: MeshData, m: Matrix): MeshData {
  const n = forNormals(m);
  const directions = (from: Float32Array, each: 3 | 4, by: ArrayLike<number>): Float32Array => {
    const out = from.slice();
    for (let i = 0; i + 2 < from.length; i += each) {
      const [x, y, z] = turned(by, [from[i]!, from[i + 1]!, from[i + 2]!]);
      const long = Math.hypot(x, y, z) || 1;
      out[i] = x / long;
      out[i + 1] = y / long;
      out[i + 2] = z / long;
    }
    return out;
  };
  const each = (
    from: Float32Array,
    how: (m: ArrayLike<number>, at: number[]) => readonly number[],
  ): Float32Array => {
    const out = new Float32Array(from.length);
    for (let i = 0; i + 2 < from.length; i += 3)
      out.set(how(m, [from[i]!, from[i + 1]!, from[i + 2]!]), i);
    return out;
  };
  const isInsideOut = grows(m) < 0;
  const tangents = mesh.tangents === undefined ? undefined : directions(mesh.tangents, 4, m);
  if (isInsideOut && tangents !== undefined)
    for (let i = 3; i < tangents.length; i += 4) tangents[i] = -tangents[i]!;
  const indices = mesh.indices.slice();
  if (isInsideOut)
    for (let i = 0; i + 2 < indices.length; i += 3)
      [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
  return {
    ...mesh,
    positions: each(mesh.positions, placed),
    normals: directions(mesh.normals, 3, n),
    ...(tangents === undefined ? {} : { tangents }),
    ...(mesh.morphTargets === undefined ? {} : { morphTargets: each(mesh.morphTargets, turned) }),
    ...(mesh.morphNormals == null ? {} : { morphNormals: each(mesh.morphNormals, turned) }),
    indices,
  };
}

const placedCopies = (transforms: Float32Array, m: Matrix): Float32Array => {
  const out = new Float32Array(transforms.length);
  for (let i = 0; i + 15 < transforms.length; i += 16)
    out.set(times(m, transforms.subarray(i, i + 16)), i);
  return out;
};
const placedPoints = (points: ArrayLike<number>, m: Matrix): Float32Array => {
  const out = new Float32Array(points.length);
  for (let i = 0; i + 2 < points.length; i += 3)
    out.set(placed(m, [points[i]!, points[i + 1]!, points[i + 2]!]), i);
  return out;
};

/** Where every object of the hierarchy stands in the model. */
export function standing(nodes: readonly DrftNode[]): number[][] {
  const out: (number[] | undefined)[] = nodes.map(() => undefined);
  const of = (i: number, up = 0): number[] => {
    const known = out[i];
    if (known !== undefined) return known;
    const { parent } = nodes[i]!;
    const own = matrixOf(nodes[i]!);
    const all = parent < 0 || up > nodes.length ? own : times(of(parent, up + 1), own);
    out[i] = all;
    return all;
  };
  return nodes.map((_, i) => of(i));
}

/** The middle of what some parts take up, and how far they go each way. */
export function boxOf(
  model: Model,
  parts: readonly number[],
): { readonly low: Triple; readonly high: Triple; readonly middle: Triple } | null {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  const take = (at: readonly number[]): void => {
    for (let c = 0; c < 3; c++) {
      low[c] = Math.min(low[c]!, at[c]!);
      high[c] = Math.max(high[c]!, at[c]!);
    }
  };
  for (const part of parts) {
    const { positions } = meshOf(model, part);
    const copies = [
      ...(model.instances ?? []),
      ...(model.regions ?? []).flatMap(({ instances }) => instances),
    ].filter(({ mesh }) => mesh === part);
    for (let i = 0; i + 2 < positions.length; i += 3) {
      const at = [positions[i]!, positions[i + 1]!, positions[i + 2]!];
      if (copies.length === 0) take(at);
      else
        for (const { transforms } of copies)
          for (let k = 0; k + 15 < transforms.length; k += 16)
            take(placed(transforms.subarray(k, k + 16), at));
    }
  }
  if (!Number.isFinite(low[0])) return null;
  return {
    low: low as unknown as Triple,
    high: high as unknown as Triple,
    middle: low.map((x, c) => (x + high[c]!) / 2) as unknown as Triple,
  };
}

/** Some parts somewhere else, with everything that hangs on them. */
export function placedParts(model: Model, parts: readonly number[], m: Matrix): Model {
  const nodes = model.nodes ?? [];
  const own = new Set(
    parts.map((part) => nodes.findIndex(({ mesh }) => mesh === part)).filter((at) => at >= 0),
  );
  /* A part whose parent goes as well goes with it, and once. */
  const hangs = (at: number): boolean => {
    for (
      let up = nodes[at]?.parent ?? -1, n = 0;
      up >= 0 && n < nodes.length;
      up = nodes[up]!.parent, n++
    )
      if (own.has(up)) return true;
    return false;
  };
  const going = new Set(nodes.flatMap((_, at) => (own.has(at) || hangs(at) ? [at] : [])));
  const meshes = new Set([
    ...parts,
    ...[...going].map((at) => nodes[at]!.mesh).filter((mesh) => mesh >= 0),
  ]);
  const copied = new Set(
    [
      ...(model.instances ?? []),
      ...(model.regions ?? []).flatMap(({ instances }) => instances),
    ].map(({ mesh }) => mesh),
  );
  for (const mesh of meshes)
    if (meshOf(model, mesh).joints !== undefined)
      throw new Refusal(`"${namesOf(model)[mesh]}" is bent by bones, and moves with them`, {
        fix: 'Leave "what" out to place the whole model',
      });
  const copies = (list: readonly DrftInstanceGroup[]): DrftInstanceGroup[] =>
    list.map((group) =>
      meshes.has(group.mesh) ? { ...group, transforms: placedCopies(group.transforms, m) } : group,
    );
  const stands = standing(nodes);
  const isEven = evenScale(m) !== null;
  const now = stands.map((world, at) => {
    if (!going.has(at)) return world;
    if (isEven) return times(m, world);
    /* A stretch one way is in the mesh, where it can lean; what it turns about goes along. */
    const [x, y, z] = placed(m, [world[12]!, world[13]!, world[14]!]);
    return [...world.slice(0, 12), x, y, z, 1];
  });
  return without({
    ...model,
    meshes: model.meshes.map((mesh, i) =>
      meshes.has(i) && !copied.has(i) ? placedMesh(meshOf(model, i), m) : mesh,
    ),
    nodes: model.nodes?.map((node, at) => {
      if (!going.has(at) || (isEven && hangs(at))) return node;
      return {
        ...node,
        ...apart(node.parent < 0 ? now[at]! : times(back(now[node.parent]!), now[at]!)),
      };
    }),
    instances: model.instances === undefined ? undefined : copies(model.instances),
    regions: model.regions?.map((region) => ({ ...region, instances: copies(region.instances) })),
    lightBinds: model.lightBinds?.map((bind) =>
      meshes.has(bind.mesh) ? { ...bind, places: new Float32Array(0) } : bind,
    ),
    fields: model.fields?.filter(({ mesh }) => !meshes.has(mesh)),
  });
}

/** A skeleton somewhere else or larger, with every one of its joints still of a scale of one, which is what whoever poses it expects. */
function placedSkin(skin: DrftSkin, m: Matrix, s: number, isStraight: boolean): DrftSkin {
  const inverseBind = new Float32Array(skin.inverseBind.length);
  const from = back(m);
  for (let i = 0; i + 15 < inverseBind.length; i += 16) {
    const bind = times(skin.inverseBind.subarray(i, i + 16), from);
    for (let k = 0; k < 16; k++) if (k % 4 < 3) bind[k]! *= s;
    inverseBind.set(bind, i);
  }
  const { solid, ...rest } = skin;
  if (solid === undefined || !isStraight) return { ...rest, inverseBind };
  const [x, y, z] = placed(m, solid.low);
  const skinned = solid.skin.slice();
  for (let i = 0; i + 5 < skinned.length; i += 6)
    skinned.set(placed(m, [skinned[i]!, skinned[i + 1]!, skinned[i + 2]!]), i);
  return {
    ...rest,
    inverseBind,
    solid: {
      ...solid,
      cell: solid.cell * s,
      low: [x, y, z],
      far:
        s === 1
          ? solid.far
          : Int16Array.from(solid.far, (far) =>
              Math.max(-32768, Math.min(32767, Math.round(far * s))),
            ),
      skin: skinned,
    },
  };
}

/** The whole model somewhere else, turned, or larger every way alike. */
export function placedWhole(model: Model, m: Matrix, { note = () => {} }: ModelHands = {}): Model {
  const s = evenScale(m);
  const isSkinned = (model.skins?.length ?? 0) > 0;
  if (s === null && isSkinned)
    throw new Refusal(
      'A model with bones is made larger every way alike, and mirrored not at all',
      { fix: 'Give one number' },
    );
  const isStraight = s !== null && [1, 2, 4, 6, 8, 9].every((i) => Math.abs(m[i]!) < 1e-9);
  const isMoved = isStraight && Math.abs(s - 1) < 1e-9;
  const lost: string[] = [];
  /** What holds only for the model as it stood, and is left out where it was more than moved. */
  const only = <T>(
    what: string,
    value: T | undefined,
    moved: ((value: T) => T) | null,
  ): T | undefined => {
    if (value === undefined || (Array.isArray(value) && value.length === 0)) return undefined;
    if (isMoved && moved !== null) return moved(value);
    lost.push(what);
    return undefined;
  };
  const skins = model.skins?.map((skin) => placedSkin(skin, m, s ?? 1, isStraight));
  if (!isStraight && model.skins?.some(({ solid }) => solid !== undefined) === true)
    lost.push('what of its body is solid');
  const roots = new Set(
    (model.skins ?? []).flatMap(({ joints }) =>
      joints.flatMap(({ parent }, i) => (parent < 0 ? [i] : [])),
    ),
  );
  const q = s === null ? null : turnOf(m.map((x, i) => (i < 12 ? x / s : x)));
  const turnBy = (values: Float32Array): Float32Array => {
    const out = values.slice();
    const [ax, ay, az, aw] = q!;
    for (let i = 0; i + 3 < out.length; i += 4) {
      const [bx, by, bz, bw] = [out[i]!, out[i + 1]!, out[i + 2]!, out[i + 3]!];
      out.set(
        [
          aw * bx + ax * bw + ay * bz - az * by,
          aw * by - ax * bz + ay * bw + az * bx,
          aw * bz + ax * by - ay * bx + az * bw,
          aw * bw - ax * bx - ay * by - az * bz,
        ],
        i,
      );
    }
    return out;
  };
  const clips = !isSkinned
    ? model.clips
    : model.clips?.map((clip) => ({
        ...clip,
        tracks: clip.tracks.map((track) => {
          if (track.path === 'scale') return track;
          if (track.path === 'rotation')
            return roots.has(track.joint) ? { ...track, values: turnBy(track.values) } : track;
          return {
            ...track,
            values: roots.has(track.joint)
              ? placedPoints(track.values, m)
              : track.values.map((x) => x * s!),
          };
        }),
      }));
  const copies = (list: readonly DrftInstanceGroup[]): DrftInstanceGroup[] =>
    list.map((group) => ({ ...group, transforms: placedCopies(group.transforms, m) }));
  const copied = new Set(
    [
      ...(model.instances ?? []),
      ...(model.regions ?? []).flatMap(({ instances }) => instances),
    ].map(({ mesh }) => mesh),
  );
  const stands = standing(model.nodes ?? []);
  const next = without({
    ...model,
    meshes: model.meshes.map((mesh, i) => (copied.has(i) ? mesh : placedMesh(meshOf(model, i), m))),
    nodes: model.nodes?.map((node, at) => {
      if (s !== null) return node.parent < 0 ? { ...node, ...apart(times(m, stands[at]!)) } : node;
      const own = (i: number): number[] => {
        const world = stands[i]!;
        return [...world.slice(0, 12), ...placed(m, [world[12]!, world[13]!, world[14]!]), 1];
      };
      return {
        ...node,
        ...apart(node.parent < 0 ? own(at) : times(back(own(node.parent)), own(at))),
      };
    }),
    instances: model.instances === undefined ? undefined : copies(model.instances),
    regions: model.regions?.map((region) => {
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((k) =>
        placed(m, [
          region.bounds[k & 1 ? 3 : 0]!,
          region.bounds[k & 2 ? 4 : 1]!,
          region.bounds[k & 4 ? 5 : 2]!,
        ]),
      );
      const far = (pick: (...of: number[]) => number): number[] =>
        [0, 1, 2].map((c) => pick(...corners.map((at) => at[c]!)));
      return {
        ...region,
        bounds: [...far(Math.min), ...far(Math.max)],
        levels: region.levels.map((level) => ({ ...level, error: level.error * (s ?? 1) })),
        instances: copies(region.instances),
        occluders: placedPoints(region.occluders, m),
        collision:
          region.collision === null
            ? null
            : { ...region.collision, positions: placedPoints(region.collision.positions, m) },
      };
    }),
    colliders: model.colliders?.map((points) => placedPoints(points, m)),
    lods: model.lods?.map((mesh) => placedMesh(mesh, m)),
    shadows: model.shadows?.map((shadow) => ({ ...shadow, mesh: placedMesh(shadow.mesh, m) })),
    lights: model.lights?.map((light) => {
      const [x, y, z] = turned(m, light.direction);
      const long = Math.hypot(x, y, z) || 1;
      return {
        ...light,
        position: placed(m, light.position),
        direction: [x / long, y / long, z / long] as Triple,
        range: light.range * (s ?? 1),
      };
    }),
    skins,
    clips,
    /* The way light comes from is told in the model's own axes, so a page holds for one that was moved and for no other. */
    lightBinds: isMoved
      ? model.lightBinds?.map((bind) => ({ ...bind, places: new Float32Array(0) }))
      : undefined,
    lightPages: only('its baked light', model.lightPages, (pages) => pages),
    lightSamples: only('the light in its air', model.lightSamples, (samples) => ({
      ...samples,
      positions: placedPoints(samples.positions, m),
    })),
    lightVolume: only('its volume of light', model.lightVolume, (volume) => ({
      ...volume,
      origin: placed(m, volume.origin) as unknown as Triple,
    })),
    fields: only('its distance fields', model.fields, null),
    navigation: only('where one can walk in it', model.navigation, null),
    levels: only('its other levels of detail', model.levels, null),
  });
  if (lost.length > 0)
    note(
      `left out, since ${lost.length === 1 ? 'it holds' : 'they hold'} only for the model as it stood: ${lost.join(', ')}`,
    );
  return next;
}

export { moving };

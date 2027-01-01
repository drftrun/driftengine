/** Changing what is there: where parts stand, which there are, and the triangles they are made of. */
import { deriveTangentsFor, simplifyMesh, takeVertices, weldMesh } from '@driftengine/assets';
import { smoothSolidNormals, solidIntersect, solidSubtract, solidUnion } from '@driftengine/core';
import type { Solid } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { finerMesh } from './finer.ts';
import { meltedMesh } from './melt.ts';
import { Refusal } from '../task.ts';
import { SAME, moving, scaling, times, turning } from './matrix.ts';
import { arranged, meant, namesOf, withMeshes, withParts } from './parts.ts';
import { boxOf, placedMesh, placedParts, placedWhole } from './place.ts';
import { freeName, joined } from './shapes.ts';
import { wrapped } from './wrap.ts';
import { type Model, type Step, type Triple, defineStep, meshOf } from './step.ts';
import { leaving, surfacesOf } from './surface.ts';

const WHAT = {
  kind: 'parts',
  about:
    'Which parts, by name: "door", "door*", "material:oak", "under:crane", or the whole model where left out',
} as const;
const PARTS = {
  kind: 'parts',
  needed: true,
  about: 'Which parts, by name: "door", "door*", "material:oak", "under:crane"',
} as const;
const triple = (by: Triple | number): Triple => (typeof by === 'number' ? [by, by, by] : by);

const whole = (model: Model): NonNullable<ReturnType<typeof boxOf>> => {
  const box = boxOf(
    model,
    model.meshes.map((_, i) => i),
  );
  if (box === null) throw new Refusal('There is nothing in this model yet');
  return box;
};

const origin = defineStep({
  name: 'origin',
  group: 'whole',
  title: 'Stand it on its origin',
  about:
    'The whole model moved, so that the middle of its foot, its own middle, or a place in it is at 0, 0, 0',
  fields: {
    to: { kind: 'choice', of: ['foot', 'middle'], otherwise: 'foot', about: 'What of it' },
    place: { kind: 'triple', unit: 'm', about: 'Or a place in it' },
  },
  example: { to: 'foot' },
  run(model, { to, place }, hands) {
    const { low, middle } = whole(model);
    const [x, y, z] = place ?? (to === 'middle' ? middle : [middle[0], low[1], middle[2]]);
    return placedWhole(model, moving([-x, -y, -z]), hands);
  },
});
const size = defineStep({
  name: 'size',
  group: 'whole',
  title: 'Make it as large as it is',
  about: 'The whole model larger or smaller: so many times, or until it is so high or so long',
  fields: {
    times: { kind: 'number', least: 1e-6, most: 1e6, about: 'So many times' },
    height: { kind: 'number', least: 1e-6, unit: 'm', about: 'Until it is so high' },
    longest: { kind: 'number', least: 1e-6, unit: 'm', about: 'Until its longest side is so long' },
  },
  example: { height: 1.8 },
  run(model, { times: by, height, longest }, hands) {
    if ([by, height, longest].filter((one) => one !== undefined).length !== 1)
      throw new Refusal('It takes one of the three', { fix: '"times", "height" or "longest"' });
    const { low, high } = whole(model);
    const far = high.map((x, c) => x - low[c]!);
    const s = by ?? (height !== undefined ? height / far[1]! : longest! / Math.max(...far));
    if (!Number.isFinite(s)) throw new Refusal('It is flat that way, and has no height to go by');
    return placedWhole(model, scaling([s, s, s]), hands);
  },
});
const call = defineStep({
  name: 'name',
  group: 'whole',
  title: 'Name the model',
  about: 'What the model is called',
  fields: { to: { kind: 'text', needed: true, about: 'Its name' } },
  example: { to: 'gatehouse' },
  run: (model, { to }) => ({ ...model, head: { ...model.head, name: to } }),
});

const move = defineStep({
  name: 'move',
  group: 'parts',
  title: 'Move',
  about: 'Parts moved, with everything that hangs on them',
  fields: {
    what: WHAT,
    by: { kind: 'triple', needed: true, unit: 'm', about: 'How far along x, y and z' },
  },
  example: { what: 'door', by: [0, 0.02, 0] },
  run: (model, { what, by }, hands) =>
    what === undefined
      ? placedWhole(model, moving(by), hands)
      : placedParts(model, meant(model, what), moving(by)),
});
const turn = defineStep({
  name: 'turn',
  group: 'parts',
  title: 'Turn',
  about: 'Parts turned, about their own middle or about a place',
  fields: {
    what: WHAT,
    by: { kind: 'triple', needed: true, unit: '°', about: 'Degrees about x, then y, then z' },
    about: {
      kind: 'triple',
      unit: 'm',
      about: 'About which place: their middle where left out, and 0, 0, 0 for the whole model',
    },
  },
  example: { what: 'door', by: [0, 70, 0], about: [0.45, 0, 0] },
  run(model, { what, by, about }, hands) {
    if (what === undefined) return placedWhole(model, turning(by, about), hands);
    const parts = meant(model, what);
    return placedParts(model, parts, turning(by, about ?? boxOf(model, parts)?.middle));
  },
});
const scale = defineStep({
  name: 'scale',
  group: 'parts',
  title: 'Scale',
  about:
    'Parts made larger or smaller, every way alike or not, about the middle of their foot or a place',
  fields: {
    what: WHAT,
    by: { kind: 'triple', about: 'How much along x, y and z' },
    times: { kind: 'number', least: 1e-6, about: 'Or every way alike' },
    about: {
      kind: 'triple',
      unit: 'm',
      about: 'About which place: the middle of their foot where left out',
    },
  },
  example: { what: 'crate*', times: 1.2 },
  run(model, { what, by, times: alike, about }, hands) {
    const s = by ?? (alike === undefined ? null : triple(alike));
    if (s === null || (by !== undefined && alike !== undefined))
      throw new Refusal('It takes "by" or "times", and one of them');
    if (s.some((x) => x <= 0))
      throw new Refusal('A scale is more than 0', {
        fix: 'To turn a part inside out take "mirror"',
      });
    if (what === undefined) return placedWhole(model, scaling(s, about), hands);
    const parts = meant(model, what);
    const box = boxOf(model, parts);
    return placedParts(
      model,
      parts,
      scaling(s, about ?? (box === null ? undefined : [box.middle[0], box.low[1], box.middle[2]])),
    );
  },
});
const mirror = defineStep({
  name: 'mirror',
  group: 'parts',
  title: 'Mirror',
  about:
    'Parts on the other side, as in a mirror, or a second one there with the first where it was',
  fields: {
    what: WHAT,
    across: {
      kind: 'choice',
      of: ['x', 'y', 'z'],
      otherwise: 'x',
      about: 'Along which axis they change sides',
    },
    at: { kind: 'number', unit: 'm', otherwise: 0, about: 'Where on it the mirror stands' },
    both: { kind: 'flag', about: 'The first ones stay as well' },
  },
  example: { what: 'left arm', across: 'x', both: true },
  run(model, { what, across, at, both = false }, hands) {
    const axis = 'xyz'.indexOf(across);
    const m = scaling(
      [0, 1, 2].map((c) => (c === axis ? -1 : 1)) as unknown as Triple,
      [0, 1, 2].map((c) => (c === axis ? at : 0)) as unknown as Triple,
    );
    if (what === undefined && !both) return placedWhole(model, m, hands);
    const parts = meant(model, what);
    return both ? copied(model, parts, [m]) : placedParts(model, parts, m);
  },
});
const place = defineStep({
  name: 'place',
  group: 'parts',
  title: 'Put it somewhere',
  about: 'Parts moved until the middle of their foot is at a place',
  fields: {
    what: PARTS,
    at: { kind: 'triple', needed: true, unit: 'm', about: 'Where their foot stands' },
  },
  example: { what: 'lamp', at: [1.2, 0.75, 0] },
  run(model, { what, at }) {
    const parts = meant(model, what);
    const box = boxOf(model, parts);
    return box === null
      ? model
      : placedParts(
          model,
          parts,
          moving([at[0] - box.middle[0], at[1] - box.low[1], at[2] - box.middle[2]]),
        );
  },
});

/** Parts once more for each place, each an object of its own. */
function copied(
  model: Model,
  parts: readonly number[],
  places: readonly (readonly number[])[],
): Model {
  const names = namesOf(model);
  let next = model;
  for (const m of places)
    for (const part of parts) {
      const mesh = meshOf(model, part);
      if (mesh.joints !== undefined)
        throw new Refusal(`"${names[part]}" is bent by bones, and is there once`);
      const node = model.nodes?.find((one) => one.mesh === part);
      const box = boxOf(model, [part]);
      const from =
        node === undefined || box === null
          ? [0, 0, 0]
          : node.parent < 0
            ? node.translation
            : box.middle;
      const at = times(m, moving(from as unknown as Triple));
      next = withParts(next, [
        {
          name: freeName(next, names[part]!),
          mesh: placedMesh(mesh, m),
          material: surfacesOf(model)[part]!,
          node: { translation: [at[12]!, at[13]!, at[14]!] },
        },
      ]);
    }
  return next;
}
const copy = defineStep({
  name: 'copy',
  group: 'parts',
  title: 'Copy',
  about:
    'Parts again, so many times, each so far and so turned from the last: a row of posts, a ring of chairs',
  fields: {
    what: PARTS,
    by: {
      kind: 'triple',
      unit: 'm',
      otherwise: [0, 0, 0],
      about: 'How far each stands from the last',
    },
    turn: {
      kind: 'triple',
      unit: '°',
      otherwise: [0, 0, 0],
      about: 'How each is turned from the last',
    },
    about: {
      kind: 'triple',
      unit: 'm',
      otherwise: [0, 0, 0],
      about: 'About which place they are turned',
    },
    times: { kind: 'number', least: 1, most: 2000, otherwise: 1, about: 'How many more' },
  },
  example: { what: 'chair', turn: [0, 60, 0], times: 5 },
  run(model, { what, by, turn: round, about, times: count }) {
    const each = times(moving(by), turning(round, about));
    const places: number[][] = [];
    for (let i = 0, m: readonly number[] = SAME; i < Math.round(count); i++)
      places.push((m = times(each, m)) as number[]);
    return copied(model, meant(model, what), places);
  },
});
const remove = defineStep({
  name: 'remove',
  group: 'parts',
  title: 'Take away',
  about: 'Parts taken out, with the pictures only they wore',
  fields: { what: PARTS },
  example: { what: 'helper*' },
  run: (model, { what }) => leaving(model, meant(model, what)),
});
const keep = defineStep({
  name: 'keep',
  group: 'parts',
  title: 'Keep only',
  about: 'Everything taken out but these parts',
  fields: { what: PARTS },
  example: { what: 'under:crane' },
  run(model, { what }) {
    const kept = new Set(meant(model, what));
    return leaving(
      model,
      model.meshes.flatMap((_, i) => (kept.has(i) ? [] : [i])),
    );
  },
});
const rename = defineStep({
  name: 'rename',
  group: 'parts',
  title: 'Rename',
  about: 'What a part is called. Several get a number each',
  fields: { what: PARTS, to: { kind: 'text', needed: true, about: 'Its new name' } },
  example: { what: 'Cube.012', to: 'left door' },
  run(model, { what, to }) {
    const parts = meant(model, what);
    const named = withParts(model, []);
    const nodes = [
      ...(named.nodes ??
        model.meshes.map((_, mesh) => ({
          parent: -1,
          translation: [0, 0, 0] as const,
          rotation: [0, 0, 0, 1] as const,
          scale: [1, 1, 1] as const,
          mesh,
          name: namesOf(model)[mesh]!,
        }))),
    ];
    parts.forEach((part, i) => {
      const name = parts.length === 1 ? to : `${to} ${i + 1}`;
      const at = nodes.findIndex(({ mesh }) => mesh === part);
      if (at >= 0) nodes[at] = { ...nodes[at]!, name };
      else
        nodes.push({
          parent: -1,
          translation: [0, 0, 0],
          rotation: [0, 0, 0, 1],
          scale: [1, 1, 1],
          mesh: part,
          name,
        });
    });
    return { ...model, nodes };
  },
});

const sameSurface = (a: object, b: object): boolean => {
  const bare = ({
    name: _name,
    color: __,
    roughness: ___,
    specular: ____,
    emissive: _____,
    emissiveColor: ______,
    ...rest
  }: Record<string, unknown>): string => JSON.stringify(rest);
  return bare(a as Record<string, unknown>) === bare(b as Record<string, unknown>);
};
const join = defineStep({
  name: 'join',
  group: 'parts',
  title: 'Join',
  about:
    'Parts made one, so that they are drawn at once. Those that wear other pictures or are glass stay apart',
  fields: { what: WHAT, name: { kind: 'text', about: 'What to call it' } },
  example: { what: 'plank*', name: 'planks' },
  run(model, { what, name }, { note }) {
    const surfaces = surfacesOf(model);
    const copies = new Set(
      [
        ...(model.instances ?? []),
        ...(model.regions ?? []).flatMap((region) => [
          ...region.instances,
          ...region.levels.flatMap(({ meshes }) => meshes.map((mesh) => ({ mesh }))),
        ]),
      ].map(({ mesh }) => mesh),
    );
    const groups: number[][] = [];
    for (const part of meant(model, what)) {
      const mesh = meshOf(model, part);
      if (mesh.morphTargets !== undefined || copies.has(part)) continue;
      const group = groups.find(
        ([first]) =>
          sameSurface(surfaces[first!]!, surfaces[part]!) &&
          (meshOf(model, first!).uvs === undefined) === (mesh.uvs === undefined) &&
          (meshOf(model, first!).joints === undefined) === (mesh.joints === undefined),
      );
      if (group === undefined) groups.push([part]);
      else group.push(part);
    }
    const made = new Map<number, MeshData>();
    const gone: number[] = [];
    for (const [first, ...rest] of groups) {
      if (rest.length === 0) continue;
      made.set(first!, joined([first!, ...rest].map((part) => meshOf(model, part))));
      gone.push(...rest);
    }
    note?.(
      gone.length === 0
        ? 'nothing there can be one: no two of them look alike'
        : `${gone.length} parts went into others`,
    );
    const next = withMeshes(model, made);
    const one = [...made.keys()][0];
    const called =
      name === undefined || made.size !== 1
        ? next
        : {
            ...next,
            nodes: (next.nodes ?? []).map((node) => (node.mesh === one ? { ...node, name } : node)),
          };
    return leaving(called, gone);
  },
});
const split = defineStep({
  name: 'split',
  group: 'parts',
  title: 'Split into pieces',
  about: 'A part made into its loose pieces, each a part of its own',
  fields: {
    what: PARTS,
    most: {
      kind: 'number',
      least: 2,
      most: 2000,
      otherwise: 200,
      about: 'No more than so many, the smallest together in the last',
    },
  },
  example: { what: 'furniture' },
  run(model, { what, most }) {
    let next = model;
    const names = namesOf(model);
    const gone: number[] = [];
    for (const part of meant(model, what)) {
      const pieces = piecesOf(meshOf(model, part), Math.round(most));
      if (pieces.length < 2) continue;
      gone.push(part);
      const node = model.nodes?.find((one) => one.mesh === part);
      next = withParts(
        next,
        pieces.map((mesh, i) => ({
          name: `${names[part]} ${i + 1}`,
          mesh,
          material: surfacesOf(model)[part]!,
          ...(node === undefined ? {} : { node: { ...node, mesh: -1 } }),
        })),
      );
    }
    return leaving(next, gone);
  },
});
/** What of a mesh hangs together, the largest first. Corners at one place are one, whatever their normals. */
export function piecesOf(mesh: MeshData, most: number): MeshData[] {
  const count = mesh.positions.length / 3;
  const root = Uint32Array.from({ length: count }, (_, i) => i);
  const find = (i: number): number => {
    let at = i;
    while (root[at] !== at) at = root[at] = root[root[at]!]!;
    return at;
  };
  const seen = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const key = [0, 1, 2].map((c) => Math.round(mesh.positions[i * 3 + c]! * 1e5)).join();
    const first = seen.get(key);
    if (first === undefined) seen.set(key, i);
    else root[find(i)] = find(first);
  }
  for (let i = 0; i + 2 < mesh.indices.length; i += 3)
    for (const k of [1, 2]) root[find(mesh.indices[i + k]!)] = find(mesh.indices[i]!);
  const groups = new Map<number, number[]>();
  for (let i = 0; i + 2 < mesh.indices.length; i += 3) {
    const of = find(mesh.indices[i]!);
    const list = groups.get(of) ?? [];
    list.push(mesh.indices[i]!, mesh.indices[i + 1]!, mesh.indices[i + 2]!);
    groups.set(of, list);
  }
  const all = [...groups.values()].sort((a, b) => b.length - a.length);
  const kept = all.length <= most ? all : [...all.slice(0, most - 1), all.slice(most - 1).flat()];
  return kept.map((indices) => onlyUsed(mesh, Uint32Array.from(indices)));
}
/** A mesh with the vertices these triangles use and no others. */
export function onlyUsed(mesh: MeshData, indices: Uint32Array): MeshData {
  const to = new Map<number, number>();
  const from: number[] = [];
  const next = indices.map((index) => {
    let at = to.get(index);
    if (at === undefined) {
      at = from.length;
      to.set(index, at);
      from.push(index);
    }
    return at;
  });
  return takeVertices(mesh, Uint32Array.from(from), next);
}

/** One change to the mesh of every part that is meant. */
const each = (
  model: Model,
  what: string | readonly string[] | undefined,
  change: (mesh: MeshData, part: number) => MeshData,
  keepsLight = false,
): Model => {
  const made = new Map<number, MeshData>();
  for (const part of meant(model, what)) {
    const mesh = meshOf(model, part);
    const next = change(mesh, part);
    if (next !== mesh) made.set(part, next);
  }
  return withMeshes(model, made, keepsLight);
};
const triangles = (model: Model): number =>
  model.meshes.reduce((sum, mesh) => sum + ('indices' in mesh ? mesh.indices.length / 3 : 0), 0);

const weld = defineStep({
  name: 'weld',
  group: 'shape',
  title: 'Weld',
  about: 'Corners that are the same made one, which every model wants once',
  fields: { what: WHAT },
  example: {},
  run: (model, { what }) => each(model, what, weldMesh, true),
});
const smooth = defineStep({
  name: 'smooth',
  group: 'shape',
  title: 'Smooth or sharp',
  about:
    'Which edges are round to the eye and which are sharp, by how far their faces turn from each other',
  fields: {
    what: WHAT,
    angle: {
      kind: 'number',
      least: 0,
      most: 180,
      unit: '°',
      otherwise: 40,
      about: 'Sharper edges than this are seen: 0 for every face flat, 180 for none sharp',
    },
  },
  example: { what: 'vase', angle: 60 },
  run: (model, { what, angle }) =>
    each(model, what, (mesh) => {
      if (mesh.morphTargets !== undefined)
        throw new Refusal(
          'This part has shapes it changes into, and their normals go with those it has',
        );
      const loose = takeVertices(
        mesh,
        mesh.indices,
        Uint32Array.from({ length: mesh.indices.length }, (_, i) => i),
      );
      const flat = { ...loose, normals: faceNormals(loose) };
      const { normals } =
        angle === 0
          ? flat
          : smoothSolidNormals(
              {
                positions: flat.positions,
                normals: flat.normals,
                uvs: flat.uvs ?? new Float32Array((flat.positions.length / 3) * 2),
                indices: flat.indices,
              },
              angle,
            );
      const next = weldMesh({ ...flat, normals });
      return next.tangents === undefined
        ? next
        : deriveTangentsFor({ ...next, tangents: undefined } as unknown as MeshData);
    }),
});
function faceNormals({ positions, indices }: MeshData): Float32Array {
  const out = new Float32Array(positions.length);
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const u = [0, 1, 2].map((k) => positions[b + k]! - positions[a + k]!) as [
      number,
      number,
      number,
    ];
    const v = [0, 1, 2].map((k) => positions[c + k]! - positions[a + k]!) as [
      number,
      number,
      number,
    ];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const long = Math.hypot(...n) || 1;
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) out[at + k] = n[k]! / long;
  }
  return out;
}
const simplify = defineStep({
  name: 'simplify',
  group: 'shape',
  title: 'Fewer triangles',
  about:
    'As few triangles as the shape needs, with what is painted on it where it was. People and faces stay as they are',
  fields: {
    what: WHAT,
    error: {
      kind: 'number',
      least: 1e-6,
      unit: 'm',
      about: 'How far its surface may move: a two-hundredth of its size where nothing is said',
    },
    share: {
      kind: 'number',
      least: 0.001,
      most: 1,
      about: 'Stop where this much of its triangles is left',
    },
  },
  example: { what: 'curtain', error: 0.002 },
  run(model, { what, error, share }, { note }) {
    const before = triangles(model);
    const next = each(model, what, (mesh, part) => {
      const box = boxOf(model, [part]);
      const large = box === null ? 1 : Math.max(...box.high.map((x, c) => x - box.low[c]!));
      return simplifyMesh(mesh, {
        maxError: error ?? (share === undefined ? large / 200 : large / 10),
        ...(share === undefined ? {} : { minRatio: share }),
      });
    });
    note?.(
      `${before.toLocaleString('en')} triangles before and ${triangles(next).toLocaleString('en')} now`,
    );
    return next;
  },
});
const finer = defineStep({
  name: 'finer',
  group: 'shape',
  title: 'More triangles, and rounder',
  about:
    'Every triangle four, and a rough shape round where it was rough. Its picture and what moves it stay where they were',
  fields: {
    what: WHAT,
    times: {
      kind: 'number',
      least: 1,
      most: 4,
      otherwise: 1,
      about: 'How often: each time is four times as many triangles',
    },
    sharp: {
      kind: 'number',
      least: 0,
      most: 180,
      unit: '°',
      otherwise: 50,
      about:
        'Edges and corners that turn by more than this stay as they are: 180 rounds everything',
    },
  },
  example: { what: 'torso', times: 2 },
  run(model, { what, times, sharp }, { note }) {
    const before = triangles(model);
    const next = each(model, what, (mesh) => finerMesh(mesh, { times: Math.round(times), sharp }));
    note?.(
      `${before.toLocaleString('en')} triangles before and ${triangles(next).toLocaleString('en')} now`,
    );
    return next;
  },
});
const melt = defineStep({
  name: 'melt',
  group: 'shape',
  title: 'Melt together',
  about:
    'Closed shapes that touch or go into each other as one soft skin, with no crease where they met: a shoe out of a ball, a box and a post. It has no picture, and many triangles that "simplify" takes out',
  fields: {
    what: {
      kind: 'parts',
      needed: true,
      about: 'The shapes: the first keeps its name and its colour, the others are gone',
    },
    grid: {
      kind: 'number',
      least: 1e-4,
      unit: 'm',
      about:
        'How fine it is told what is inside: a hundredth of its size where left out. What is thinner is lost',
    },
    soft: {
      kind: 'number',
      least: 0,
      unit: 'm',
      about: 'How round creases and edges come out: twice the grid where left out',
    },
  },
  example: { what: 'shoe*', grid: 0.004, soft: 0.008 },
  run(model, { what, grid, soft }, { note }) {
    const parts = meant(model, what);
    const meshes = parts.map((part) => meshOf(model, part));
    meshes.forEach((mesh, i) => {
      if (mesh.joints !== undefined)
        throw new Refusal(
          `"${namesOf(model)[parts[i]!]}" is bent by bones, which are lost as it melts`,
          { fix: 'Melt it first and have it held after, with "hold"' },
        );
    });
    const box = boxOf(model, parts);
    const large = box === null ? 1 : Math.max(...box.high.map((x, c) => x - box.low[c]!));
    const fine = grid ?? large / 100;
    const made = meltedMesh(meshes, { grid: fine, soft: soft ?? fine * 2 });
    note?.(`${(made.indices.length / 3).toLocaleString('en')} triangles`);
    const [first, ...others] = parts as [number, ...number[]];
    const colour = meshes[0]!.colors.slice(0, 3);
    const colors = Float32Array.from(made.colors, (_, i) => colour[i % 3]!);
    return leaving(withMeshes(model, new Map([[first, { ...made, colors }]])), others);
  },
});
const flip = defineStep({
  name: 'flip',
  group: 'shape',
  title: 'Turn inside out',
  about: 'Which side of parts is seen: for one that is there only from behind',
  fields: { what: PARTS },
  example: { what: 'roof' },
  run: (model, { what }) =>
    each(model, what, (mesh) => {
      const indices = mesh.indices.slice();
      for (let i = 0; i + 2 < indices.length; i += 3)
        [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
      return { ...mesh, indices, normals: mesh.normals.map((x) => -x) };
    }),
});
const wrap = defineStep({
  name: 'wrap',
  group: 'shape',
  title: 'Lay out for a picture',
  about:
    'Coordinates for a picture from whichever way each face looks, so many metres to a side of it',
  fields: {
    what: WHAT,
    size: {
      kind: 'number',
      least: 0.0001,
      unit: 'm',
      otherwise: 1,
      about: 'How large the picture is on it',
    },
  },
  example: { what: 'wall', size: 2 },
  run: (model, { what, size: large }) =>
    each(
      model,
      what,
      (mesh, part) => {
        const next = wrapped(mesh, large);
        return (surfacesOf(model)[part]?.normalMap ?? -1) >= 0 ? deriveTangentsFor(next) : next;
      },
      true,
    ),
});
const slide = defineStep({
  name: 'slide',
  group: 'shape',
  title: 'Move the picture on it',
  about: 'A picture moved, turned or repeated on parts',
  fields: {
    what: WHAT,
    times: {
      kind: 'points',
      each: 2,
      otherwise: [1, 1],
      about: 'How often it repeats, across and down',
    },
    by: {
      kind: 'points',
      each: 2,
      otherwise: [0, 0],
      about: 'How far it moves, 1 for a whole picture',
    },
    turn: { kind: 'number', unit: '°', otherwise: 0, about: 'How far it turns' },
  },
  example: { what: 'floor', times: [4, 4] },
  run: (model, { what, times: [tu = 1, tv = 1], by: [bu = 0, bv = 0], turn: round }) => {
    const [c, s] = [Math.cos((round * Math.PI) / 180), Math.sin((round * Math.PI) / 180)];
    return each(
      model,
      what,
      (mesh) => {
        if (mesh.uvs === undefined) return mesh;
        const uvs = mesh.uvs.slice();
        for (let i = 0; i < uvs.length; i += 2) {
          const [u, v] = [uvs[i]! * tu, uvs[i + 1]! * tv];
          uvs[i] = u * c - v * s + bu;
          uvs[i + 1] = u * s + v * c + bv;
        }
        return { ...mesh, uvs };
      },
      true,
    );
  },
});

const solidOf = ({ positions, normals, uvs, indices }: MeshData): Solid => ({
  positions,
  normals,
  uvs: uvs ?? new Float32Array((positions.length / 3) * 2),
  indices,
});
const HOW = { cut: solidSubtract, unite: solidUnion, cross: solidIntersect } as const;
/** One part and others as closed bodies, and what comes of them wearing the first one's look. */
const between = (
  name: keyof typeof HOW,
  title: string,
  about: string,
  example: Readonly<Record<string, unknown>>,
): Step =>
  defineStep({
    name,
    group: 'shape',
    title,
    about,
    fields: {
      what: { kind: 'parts', needed: true, about: 'The part that is changed' },
      with: {
        kind: 'parts',
        needed: true,
        about: 'The parts it is changed with, which are gone afterwards',
      },
      keep: { kind: 'flag', about: 'Those stay as well' },
    },
    example,
    run(model, { what, with: others, keep: stays = false }) {
      const tools = meant(model, others);
      const parts = meant(model, what).filter((part) => !tools.includes(part));
      if (parts.length === 0) throw new Refusal('A part cannot be changed with itself');
      const made = new Map<number, MeshData>();
      for (const part of parts) {
        const mesh = meshOf(model, part);
        if (mesh.joints !== undefined)
          throw new Refusal(`"${namesOf(model)[part]}" is bent by bones, and cannot be cut`);
        let body = solidOf(mesh);
        for (const tool of tools) body = HOW[name](body, solidOf(meshOf(model, tool)));
        const count = body.positions.length / 3;
        if (count === 0)
          throw new Refusal(`Nothing of "${namesOf(model)[part]}" would be left`, {
            fix: 'Both have to be closed bodies that touch',
          });
        made.set(
          part,
          weldMesh({
            positions: body.positions,
            normals: body.normals,
            ...(mesh.uvs === undefined ? {} : { uvs: body.uvs }),
            ...alike(mesh, count),
            indices: body.indices,
          }),
        );
      }
      const next = withMeshes(model, made);
      return stays ? next : leaving(next, tools);
    },
  });
/** What a mesh has the same all over, on another count of vertices. Shades that were painted on it are not: nobody can say where they went. */
function alike(
  mesh: MeshData,
  count: number,
): Pick<MeshData, 'colors' | 'emissive'> & Partial<MeshData> {
  const one = (
    name: 'colors' | 'emissive' | 'specular' | 'roughness' | 'emissiveColor' | 'grain' | 'relief',
    size: number,
  ): object => {
    const from = mesh[name];
    return from === undefined || from.length < size
      ? {}
      : { [name]: Float32Array.from({ length: count * size }, (_, i) => from[i % size]!) };
  };
  return {
    ...one('colors', 3),
    ...one('emissive', 1),
    ...one('specular', 1),
    ...one('roughness', 1),
    ...one('emissiveColor', 3),
    ...one('grain', 1),
    ...one('relief', 1),
  } as Pick<MeshData, 'colors' | 'emissive'>;
}

export const CHANGE_STEPS: readonly Step[] = [
  origin,
  size,
  call,
  move,
  turn,
  scale,
  place,
  mirror,
  copy,
  remove,
  keep,
  rename,
  join,
  split,
  weld,
  smooth,
  simplify,
  finer,
  melt,
  flip,
  wrap,
  slide,
  between(
    'cut',
    'Cut out of it',
    'A part with others cut out of it: a door in a wall, a hole in a plank. Both are closed bodies',
    { what: 'wall', with: 'hole' },
  ),
  between('unite', 'Grow together', 'Parts grown into one body, with nothing left inside', {
    what: 'tower',
    with: 'porch',
  }),
  between('cross', 'Keep what both have', 'Only what a part and another have in common', {
    what: 'dome',
    with: 'block',
  }),
];
export { arranged };

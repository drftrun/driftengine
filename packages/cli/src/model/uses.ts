/** What a model is for: what it collides as, how it is lit, the lamps in it, its lighter selves for far away, its movements and the game's own numbers. */
import { mirrorClip, otherSides } from '@driftengine/animation';
import { isSolidsData, levelSolids, packSolids, simplifyMesh } from '@driftengine/assets';
import { MAX_COLLIDER_HULLS, writeDrft } from '@driftengine/drft';
import type { AnimationClip, DrftLight, DrftNode, MeshData } from '@driftengine/drft';
import { navMeshFor, polyArea } from '@driftengine/nav';
import { decomposeConvex } from '@driftengine/physics';
import { Refusal } from '../task.ts';
import { meant, namesOf, withParts, without } from './parts.ts';
import { boxOf, placedMesh } from './place.ts';
import { type Model, type Step, defineStep, meshOf } from './step.ts';

const WHAT = { kind: 'parts', about: 'Which parts, or all of them' } as const;

/** Parts as they stand, a copy for each place they are put in. */
function standingMeshes(model: Model, parts: readonly number[]): MeshData[] {
  return parts.flatMap((part) => {
    const mesh = meshOf(model, part);
    const copies = (model.instances ?? []).filter((group) => group.mesh === part);
    return copies.length === 0
      ? [mesh]
      : copies.flatMap(({ transforms }) =>
          Array.from({ length: transforms.length / 16 }, (_, i) =>
            placedMesh(mesh, [...transforms.subarray(i * 16, i * 16 + 16)]),
          ),
        );
  });
}

const collide = defineStep({
  name: 'collide',
  group: 'use',
  title: 'What it collides as',
  about:
    'Simple bodies a game bumps into in place of the model: a box or one tight body for each part, or as many as its shape needs',
  fields: {
    what: WHAT,
    as: {
      kind: 'choice',
      of: ['box', 'hull', 'pieces', 'none'],
      otherwise: 'hull',
      about: 'A box, one tight body, several for what is hollow or bent, or none at all',
    },
    most: {
      kind: 'number',
      least: 1,
      most: MAX_COLLIDER_HULLS,
      otherwise: 8,
      about: 'With "pieces": no more than so many for each part',
    },
    more: { kind: 'flag', about: 'Beside those there are, and not in their place' },
  },
  example: { what: 'crane', as: 'pieces', most: 12 },
  run(model, { what, as, most, more = false }, { note }) {
    const before = more ? [...(model.colliders ?? [])] : [];
    if (as === 'none') return without({ ...model, colliders: undefined });
    const made = meant(model, what).flatMap((part) => {
      if (as === 'box') {
        const box = boxOf(model, [part]);
        return box === null
          ? []
          : [
              Float32Array.from(
                [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) =>
                  [0, 1, 2].map((c) => ((k >> c) & 1 ? box.high : box.low)[c]!),
                ),
              ),
            ];
      }
      return standingMeshes(model, [part]).flatMap(({ positions, indices }) =>
        decomposeConvex(positions, indices, {
          maxHulls: as === 'hull' ? 1 : Math.round(most),
        }).parts.map(({ points }) => points),
      );
    });
    const colliders = [...before, ...made];
    if (colliders.length > MAX_COLLIDER_HULLS)
      throw new Refusal(
        `That is ${colliders.length} bodies, and a file holds ${MAX_COLLIDER_HULLS}`,
        { fix: 'Name fewer parts, or take fewer "most"' },
      );
    note?.(`it collides as ${colliders.length} ${colliders.length === 1 ? 'body' : 'bodies'}`);
    return colliders.length === 0
      ? without({ ...model, colliders: undefined })
      : { ...model, colliders };
  },
});

const role = defineStep({
  name: 'role',
  group: 'use',
  title: 'What parts are for',
  about:
    'What a part of a level is to whoever walks in it: ground to stand on, solid to bump into, something to climb, or gone through',
  fields: {
    what: { kind: 'parts', needed: true, about: 'Which parts' },
    as: {
      kind: 'choice',
      of: ['ground', 'solid', 'climb', 'none'],
      needed: true,
      about: '"none" for leaves, smoke and what is only seen',
    },
  },
  example: { what: 'fern*', as: 'none' },
  run(model, { what, as }) {
    const chosen = new Set(meant(model, what));
    const named = withParts(model, []);
    const nodes: readonly DrftNode[] =
      named.nodes ??
      model.meshes.map((_, mesh) => ({
        parent: -1,
        translation: [0, 0, 0] as const,
        rotation: [0, 0, 0, 1] as const,
        scale: [1, 1, 1] as const,
        mesh,
        name: namesOf(model)[mesh]!,
      }));
    const bare = [...chosen].filter((mesh) => !nodes.some((node) => node.mesh === mesh));
    return {
      ...model,
      nodes: [
        ...nodes.map((node) =>
          chosen.has(node.mesh) ? { ...node, props: { ...node.props, role: as } } : node,
        ),
        ...bare.map((mesh) => ({
          parent: -1,
          translation: [0, 0, 0] as const,
          rotation: [0, 0, 0, 1] as const,
          scale: [1, 1, 1] as const,
          mesh,
          name: namesOf(model)[mesh]!,
          props: { role: as },
        })),
      ],
    };
  },
});

/** All that is solid in it, as triangles in the world. */
const solidsOf = (model: Model): ReturnType<typeof levelSolids> =>
  levelSolids({
    meshes: model.meshes.map((_, i) => meshOf(model, i)),
    materials: model.materials ?? [],
    nodes: model.nodes ?? [],
    instances: model.instances ?? [],
    regions: model.regions ?? [],
    substances: model.substances ?? [],
    kit: model.kit ?? [],
  });

const solids = defineStep({
  name: 'solids',
  group: 'use',
  title: 'Keep what is solid',
  about:
    'What of a level is bumped into and stood on, made from what is drawn and kept in the file with the tree that searches it, so that a phone does not make it as the level opens',
  fields: { none: { kind: 'flag', about: 'Take it out' } },
  example: {},
  run(model, { none = false }, { note }) {
    const others = (model.data ?? []).filter((one) => !isSolidsData(one));
    if (none) return without({ ...model, data: others.length === 0 ? undefined : others });
    const made = solidsOf(model);
    note?.(
      `${(made.indices.length / 3).toLocaleString('en')} triangles of ${made.parts.length} parts are solid`,
    );
    return { ...model, data: [...others, ...packSolids(made)] };
  },
});

const walkable = defineStep({
  name: 'walkable',
  group: 'use',
  title: 'Where one can walk',
  about:
    'The ground somebody of a size can walk on, worked out from what is drawn and kept in the file, for whoever finds their own way in a level',
  fields: {
    height: { kind: 'number', otherwise: 1.8, least: 0.1, unit: 'm', about: 'How tall they are' },
    radius: { kind: 'number', otherwise: 0.3, least: 0.02, unit: 'm', about: 'Half of how wide' },
    step: {
      kind: 'number',
      otherwise: 0.35,
      least: 0.01,
      unit: 'm',
      about: 'The highest step they take',
    },
    slope: {
      kind: 'number',
      otherwise: 45,
      least: 1,
      most: 89,
      unit: '°',
      about: 'The steepest ground they stand on',
    },
    cell: {
      kind: 'number',
      least: 0.02,
      unit: 'm',
      about: 'How fine: a third of the radius where left out; coarser for a large level',
    },
    none: { kind: 'flag', about: 'Take it out' },
  },
  example: { height: 1.8, radius: 0.3 },
  run(model, { height, radius, step, slope, cell, none = false }, { note }) {
    if (none) return without({ ...model, navigation: undefined });
    const { positions, indices } = solidsOf(model);
    const made = navMeshFor(
      { positions, indices },
      { height, radius, step, slope, ...(cell === undefined ? {} : { cell }) },
    );
    if (made.polyCount === 0)
      throw new Refusal('There is no ground in it that somebody of this size can stand on', {
        fix: 'Say which parts are ground with "role", or give them a smaller height and radius',
      });
    const area =
      Array.from({ length: made.polyCount }, (_, i) => Math.abs(polyArea(made, i))).reduce(
        (sum, one) => sum + one,
        0,
      ) *
      made.cellSize ** 2;
    note?.(`${area.toFixed(area < 100 ? 1 : 0)} m² to walk on, in ${made.polyCount} pieces`);
    return { ...model, navigation: made };
  },
});

const levels = defineStep({
  name: 'levels',
  group: 'use',
  title: 'Lighter ones for far away',
  about:
    'The same model with fewer and fewer triangles, kept in the file, for a game that draws a lighter one where it is small',
  fields: {
    shares: {
      kind: 'points',
      each: 1,
      otherwise: [0.4, 0.12],
      about: 'How much of its triangles each keeps',
    },
    none: { kind: 'flag', about: 'Take them out' },
  },
  example: { shares: [0.5, 0.2, 0.05] },
  run(model, { shares, none = false }, { note }) {
    if (none) return without({ ...model, levels: undefined });
    const box = boxOf(
      model,
      model.meshes.map((_, i) => i),
    );
    const large = box === null ? 1 : Math.max(...box.high.map((x, c) => x - box.low[c]!));
    const full = model.meshes.reduce(
      (sum, mesh) => sum + ('indices' in mesh ? mesh.indices.length / 3 : 0),
      0,
    );
    const {
      levels: _,
      lods: __,
      colliders: ___,
      lightPages,
      lightBinds,
      lightSamples: ____,
      data: _____,
      ...rest
    } = model;
    const made = shares.map((share) => {
      const meshes = model.meshes.map((_mesh, i) =>
        simplifyMesh(meshOf(model, i), {
          maxError: large / 12 / Math.sqrt(share * 20 + 1),
          minRatio: share,
        }),
      );
      note?.(
        `${Math.round(share * 100)}%: ${meshes.reduce((sum, { indices }) => sum + indices.length / 3, 0).toLocaleString('en')} of ${full.toLocaleString('en')} triangles`,
      );
      return new Uint8Array(writeDrft(without({ ...rest, meshes, lightPages, lightBinds })));
    });
    return { ...model, levels: made };
  },
});

const light = defineStep({
  name: 'light',
  group: 'use',
  isSlow: true,
  title: 'Bake its light',
  about:
    'Light worked out once and kept on the model: from its own lamps, or from what a plan says shines. "none" takes it off',
  fields: {
    plan: {
      kind: 'any',
      about: 'As the file of "driftengine light" has it: { "sun": …, "sky": …, "lamps": [ … ] }',
    },
    none: { kind: 'flag', about: 'Take off what was baked' },
  },
  example: { plan: { sky: { above: [0.6, 0.7, 0.9], below: [0.2, 0.2, 0.2] } } },
  run(model, { plan, none = false }, { light: bake }) {
    if (none)
      return without({
        ...model,
        lightPages: undefined,
        lightBinds: undefined,
        lightSamples: undefined,
      });
    if (bake === undefined) throw new Refusal('There is nothing here that bakes light');
    return bake(model, plan ?? {});
  },
});

const lamp = defineStep({
  name: 'lamp',
  group: 'use',
  title: 'A lamp in it',
  about:
    'A lamp the model brings along, for the game to light and for baking. One of the same name takes its place',
  fields: {
    name: {
      kind: 'text',
      needed: true,
      about: 'What it is called. "hall: left" puts it in the group "hall"',
    },
    at: { kind: 'triple', unit: 'm', otherwise: [0, 2, 0], about: 'Where it hangs' },
    colour: { kind: 'colour', otherwise: '#ffe9cb', about: 'Its colour' },
    strength: {
      kind: 'number',
      least: 0,
      otherwise: 20,
      about: 'In candela: 20 is about a 25-watt bulb',
    },
    reach: {
      kind: 'number',
      least: 0,
      unit: 'm',
      about: 'How far it is looked for: from its strength where left out',
    },
    toward: {
      kind: 'triple',
      otherwise: [0, -1, 0],
      about: 'Which way it shines, for a spot or a sun',
    },
    spread: {
      kind: 'number',
      otherwise: 60,
      least: 1,
      most: 179,
      unit: '°',
      about: 'How wide a spot is, from side to side',
    },
    as: {
      kind: 'choice',
      of: ['point', 'spot', 'sun'],
      otherwise: 'point',
      about: 'A bulb, a spot or a sun',
    },
    none: { kind: 'flag', about: 'Take out the one of this name' },
  },
  example: { name: 'desk', at: [0.4, 1.1, 0], strength: 30, colour: '#ffd9a0' },
  run(model, { name, at, colour, strength, reach, toward, spread, as, none = false }) {
    const others = (model.lights ?? []).filter((one) => one.name !== name);
    if (none) {
      if (others.length === (model.lights?.length ?? 0))
        throw new Refusal(`No lamp is called "${name}"`, {
          fix: `There ${others.length === 1 ? 'is' : 'are'} ${others.map((one) => one.name).join(', ') || 'none'}`,
        });
      return without({ ...model, lights: others.length === 0 ? undefined : others });
    }
    const long = Math.hypot(...toward);
    if (long === 0)
      throw new Refusal('It shines nowhere', { fix: '"toward" is a direction, as [0, -1, 0]' });
    const made: DrftLight = {
      kind: as === 'sun' ? 'directional' : as,
      name,
      position: at as DrftLight['position'],
      direction: toward.map((x) => x / long) as unknown as DrftLight['direction'],
      color: colour as DrftLight['color'],
      intensity: strength,
      range: as === 'sun' ? 0 : (reach ?? Math.max(1, Math.sqrt(strength / 0.05))),
      innerConeRad: as === 'spot' ? ((spread / 2) * 0.7 * Math.PI) / 180 : 0,
      outerConeRad: as === 'spot' ? ((spread / 2) * Math.PI) / 180 : 0,
    };
    return { ...model, lights: [...others, made] };
  },
});

const data = defineStep({
  name: 'data',
  group: 'use',
  title: 'The game’s own numbers',
  about:
    'Numbers or words that travel in the file under a name: where doors are, a path to walk, a note',
  fields: {
    name: { kind: 'text', needed: true, about: 'What the game asks for them by' },
    numbers: { kind: 'points', each: 1, about: 'Numbers in a row' },
    width: { kind: 'number', least: 1, about: 'How many of them belong together: 3 for places' },
    words: { kind: 'text', about: 'Or words' },
    none: { kind: 'flag', about: 'Take out what has this name' },
  },
  example: { name: 'doors', numbers: [2.4, 0, 1, -2.4, 0, 1], width: 3 },
  run(model, { name, numbers, width, words, none = false }) {
    const others = (model.data ?? []).filter((one) => one.name !== name);
    if (none) return without({ ...model, data: others.length === 0 ? undefined : others });
    if ((numbers === undefined) === (words === undefined))
      throw new Refusal('It takes "numbers" or "words", and one of them');
    return {
      ...model,
      data: [
        ...others,
        numbers === undefined
          ? { name, values: words! }
          : { name, values: Float32Array.from(numbers), ...(width === undefined ? {} : { width }) },
      ],
    };
  },
});

/** A movement of a model by its name, or a sentence that says which there are. */
export const clipNamed = (model: Model, name: string): AnimationClip => {
  const found = model.clips?.find((clip) => clip.name === name);
  if (found === undefined)
    throw new Refusal(`No movement is called "${name}"`, {
      fix: `There ${model.clips?.length === 1 ? 'is' : 'are'} ${(model.clips ?? []).map((clip) => clip.name).join(', ') || 'none'}`,
    });
  return found;
};
/** A movement from one moment to another, with a key of its own at both ends. */
export function cutClip(clip: AnimationClip, from: number, to: number, faster = 1): AnimationClip {
  const tracks = clip.tracks.map((track) => {
    const width = track.path === 'rotation' ? 4 : 3;
    const at = (t: number): number[] => {
      const { times: keys, values } = track;
      let k = 0;
      while (k + 1 < keys.length && keys[k + 1]! <= t) k += 1;
      const next = Math.min(k + 1, keys.length - 1);
      const span = keys[next]! - keys[k]!;
      const share = span <= 0 ? 0 : Math.min(1, Math.max(0, (t - keys[k]!) / span));
      const a = [...values.subarray(k * width, k * width + width)];
      const b = [...values.subarray(next * width, next * width + width)];
      const way = width === 4 && a.reduce((sum, x, i) => sum + x * b[i]!, 0) < 0 ? -1 : 1;
      const mixed = a.map((x, i) => x + (b[i]! * way - x) * share);
      const long = width === 4 ? Math.hypot(...mixed) || 1 : 1;
      return mixed.map((x) => x / long);
    };
    const inside = [...track.times].filter((t) => t > from + 1e-5 && t < to - 1e-5);
    const keys = track.times.length <= 1 ? [from] : [from, ...inside, to];
    return {
      ...track,
      times: Float32Array.from(keys, (t) => (t - from) / faster),
      values: Float32Array.from(keys.flatMap(at)),
    };
  });
  const rests = clip.rests
    ?.filter((rest) => rest.to > from && rest.from < to)
    .map((rest) => ({
      ...rest,
      from: Math.max(0, (rest.from - from) / faster),
      to: (Math.min(to, rest.to) - from) / faster,
    }));
  return {
    ...clip,
    durationSec: (to - from) / faster,
    tracks,
    ...(rests === undefined ? {} : { rests }),
  };
}
/** The same with the other side of its body. */
function acrossOf(model: Model, clip: AnimationClip): AnimationClip {
  const skeleton = model.skins?.[0];
  if (skeleton === undefined)
    throw new Refusal('A movement is mirrored on a skeleton, and this model has none');
  const { joints, inverseBind } = skeleton;
  if (otherSides(joints).every((one, i) => one === i))
    throw new Refusal('No two joints are each other’s other side by their names', {
      fix: 'Joints are found by names such as arm.L and arm.R, or LeftArm and RightArm',
    });
  return mirrorClip(clip, joints, inverseBind);
}
const movement = defineStep({
  name: 'movement',
  group: 'movement',
  title: 'Change a movement',
  about:
    'A movement renamed, cut to a piece of it, made faster, done with the other side, copied under another name, or taken out',
  fields: {
    clip: { kind: 'text', needed: true, about: 'Which one, by name' },
    to: { kind: 'text', about: 'What it is called now' },
    from: { kind: 'number', otherwise: 0, least: 0, unit: 's', about: 'Where it begins' },
    until: { kind: 'number', least: 0, unit: 's', about: 'Where it ends' },
    faster: {
      kind: 'number',
      otherwise: 1,
      least: 0.01,
      most: 100,
      about: 'So many times as fast',
    },
    mirrored: {
      kind: 'flag',
      about: 'The left does what the right did, and the right what the left did',
    },
    copy: { kind: 'flag', about: 'The one it was stays as well' },
    none: { kind: 'flag', about: 'Take it out' },
  },
  example: { clip: 'take 3', from: 1.2, until: 2.4, to: 'pick up' },
  run(
    model,
    { clip: name, to, from, until, faster, mirrored = false, copy = false, none = false },
  ) {
    const clip = clipNamed(model, name);
    const all = model.clips ?? [];
    if (none)
      return without({
        ...model,
        clips: all.length === 1 ? undefined : all.filter((one) => one !== clip),
      });
    const end = until ?? clip.durationSec;
    if (end <= from || end > clip.durationSec + 1e-4)
      throw new Refusal(`"${name}" is ${clip.durationSec.toFixed(2)} s long`, {
        fix: '"until" comes after "from" and before its end',
      });
    const isWhole = from === 0 && end === clip.durationSec && faster === 1;
    const cut = isWhole ? clip : cutClip(clip, from, end, faster);
    const made = { ...(mirrored ? acrossOf(model, cut) : cut), name: to ?? name };
    if (all.some((one) => one !== clip && one.name === made.name) || (copy && made.name === name))
      throw new Refusal(`There is a movement called "${made.name}" already`, {
        fix: 'Give another name with "to"',
      });
    return {
      ...model,
      clips: copy ? [...all, made] : all.map((one) => (one === clip ? made : one)),
    };
  },
});

export const USE_STEPS: readonly Step[] = [
  role,
  solids,
  walkable,
  collide,
  levels,
  light,
  lamp,
  data,
  movement,
];
export { namesOf };

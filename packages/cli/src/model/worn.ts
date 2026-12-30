/** Steps that make a clean solid a thing somebody used: its edges rounded, and what years did to it. */
import { weathered } from '@driftengine/light';
import { Refusal } from '../task.ts';
import { Clay } from './clay/clay.ts';
import { beside, bevel, edgeKey } from './clay/edit.ts';
import { meant, withMeshes } from './parts.ts';
import { type Step, type Triple, defineStep, meshOf } from './step.ts';

/** The way a triangle of clay looks. */
function wayOf(clay: Clay, t: number): Triple {
  const [a, b, c] = [0, 1, 2].map((k) => clay.point(t, k) * 3) as [number, number, number];
  const { at } = clay;
  const [e, f] = [b, c].map((k) => [0, 1, 2].map((i) => at[k + i]! - at[a + i]!)) as [
    number[],
    number[],
  ];
  const n = [
    e[1]! * f[2]! - e[2]! * f[1]!,
    e[2]! * f[0]! - e[0]! * f[2]!,
    e[0]! * f[1]! - e[1]! * f[0]!,
  ];
  const l = Math.hypot(...n) || 1;
  return n.map((x) => x / l) as unknown as Triple;
}
/** Edges where the surface turns by more than so many degrees; those it turns inward at only where asked. And how many have but one side. */
function sharpEdges(
  clay: Clay,
  degrees: number,
  hollows: boolean,
): { readonly edges: [number, number][]; readonly open: number } {
  const limit = Math.cos((degrees * Math.PI) / 180);
  const ways = Array.from({ length: clay.triangles }, (_, t) =>
    clay.gone.has(t) ? null : wayOf(clay, t),
  );
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  let open = 0;
  for (let t = 0; t < clay.triangles; t += 1) {
    if (ways[t] === null) continue;
    for (let k = 0; k < 3; k += 1) {
      const [a, b, far] = [
        clay.point(t, k),
        clay.point(t, (k + 1) % 3),
        clay.point(t, (k + 2) % 3),
      ];
      const key = edgeKey(a, b);
      if (seen.has(key)) continue;
      seen.add(key);
      const sides = beside(clay, a, b);
      if (sides.length !== 2) {
        open += 1;
        continue;
      }
      const other = sides[0] === t ? sides[1]! : sides[0]!;
      const [n, m] = [ways[t]!, ways[other]!];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > limit) continue;
      /* It turns inward where this one's far corner lies before the other's face. */
      const out = [0, 1, 2].reduce(
        (sum, c) => sum + m[c]! * (clay.at[far * 3 + c]! - clay.at[a * 3 + c]!),
        0,
      );
      if (out > 0 && !hollows) continue;
      edges.push([a, b]);
    }
  }
  return { edges, open };
}

const round = defineStep({
  name: 'round',
  group: 'shape',
  title: 'Round its edges',
  about:
    'Every sharp edge of a part taken off a little and rounded, as no made thing has a sharp one, so that light catches on it',
  fields: {
    what: { kind: 'parts', about: 'Which parts, or all of them' },
    much: {
      kind: 'number',
      needed: true,
      least: 0.00001,
      most: 1000,
      unit: 'm',
      about: 'How much is taken off on either side: 0.002 for a drawer, 0.02 for a stone step',
    },
    steps: {
      kind: 'number',
      least: 1,
      most: 8,
      otherwise: 2,
      about: 'In how many faces it is rounded: 1 for a plain slope',
    },
    sharp: {
      kind: 'number',
      least: 5,
      most: 175,
      unit: '°',
      otherwise: 40,
      about: 'By how much it has to turn at an edge for that to be a sharp one',
    },
    hollows: { kind: 'flag', about: 'Those that turn inward too: the foot of a wall' },
  },
  example: { what: 'table', much: 0.004 },
  run(model, { what, much, steps, sharp, hollows = false }, { note }) {
    const made = new Map<number, ReturnType<typeof meshOf>>();
    let [taken, open] = [0, 0];
    for (const part of meant(model, what)) {
      const clay = new Clay(meshOf(model, part));
      const found = sharpEdges(clay, sharp, hollows);
      open += found.open;
      if (found.edges.length === 0) continue;
      taken += found.edges.length;
      bevel(clay, found.edges, much, Math.round(steps));
      made.set(part, clay.mesh());
    }
    if (taken === 0)
      throw new Refusal('It has no sharp edge', {
        fix: open > 0 ? 'Its triangles are not joined: "weld" it first' : 'Take less for "sharp"',
      });
    note?.(
      `${taken.toLocaleString('en')} edges were rounded${open > 0 ? `, and ${open.toLocaleString('en')} have a face on one side only and stay` : ''}`,
    );
    return withMeshes(model, made);
  },
});

const weather = defineStep({
  name: 'weather',
  group: 'surface',
  title: 'Wear, dirt and shade',
  about:
    'What years do to a thing, in its own colours: edges worn to what is under the paint, dirt where nothing wipes it off, shade where it is narrow',
  fields: {
    what: { kind: 'parts', about: 'Which parts, or all of them. The others shade them as well' },
    wear: {
      kind: 'number',
      least: 0,
      most: 1,
      otherwise: 0.5,
      about: 'How far its edges are worn',
    },
    dirt: { kind: 'number', least: 0, most: 1, otherwise: 0.4, about: 'How dirty it is' },
    shade: {
      kind: 'number',
      least: 0,
      most: 1,
      otherwise: 0.6,
      about: 'How dark it is in corners: 0 where its light is baked',
    },
    reach: {
      kind: 'number',
      least: 0.0001,
      unit: 'm',
      about: 'How far away something has to be to do nothing: a tenth of its size where left out',
    },
    edge: { kind: 'number', least: 0.0001, unit: 'm', about: 'How far in from an edge it is worn' },
    finer: {
      kind: 'number',
      least: 0.0005,
      unit: 'm',
      about:
        'Triangles split until no side is longer, since a colour is from point to point: a third of "reach" where left out',
    },
    under: {
      kind: 'colour',
      about: 'What is under the paint: a lighter one of its own where left out',
    },
    'dirt-colour': { kind: 'colour', about: 'What dirt is: a dark brown where left out' },
    seed: { kind: 'number', otherwise: 1, about: 'Another number is another one of its kind' },
  },
  example: { wear: 0.6, dirt: 0.3, under: '#9a958c' },
  run(
    model,
    { what, wear, dirt, shade, reach, edge, finer, under, 'dirt-colour': dirtColour, seed },
    { note },
  ) {
    const parts = meant(model, what);
    const made = new Map<number, ReturnType<typeof meshOf>>();
    let points = 0;
    for (const part of parts) {
      const mesh = meshOf(model, part);
      if (mesh.joints !== undefined)
        throw new Refusal('What is bent by bones wears otherwise', {
          fix: 'Name parts that have none',
        });
      const [low, high] = [
        [Infinity, Infinity, Infinity],
        [-Infinity, -Infinity, -Infinity],
      ];
      mesh.positions.forEach((x, i) => {
        low[i % 3] = Math.min(low[i % 3]!, x);
        high[i % 3] = Math.max(high[i % 3]!, x);
      });
      const far = reach ?? Math.max(...high.map((x, c) => x - low[c]!)) / 10;
      const others = model.meshes.flatMap((one, i) =>
        i !== part &&
        'positions' in one &&
        one.joints === undefined &&
        model.instances?.some((group) => group.mesh === i) !== true
          ? [one]
          : [],
      );
      const next = weathered(
        mesh,
        {
          wear,
          dirt,
          shade,
          reach: far,
          finer: finer ?? far / 3,
          seed,
          ...(edge === undefined ? {} : { edge }),
          ...(under === undefined ? {} : { under }),
          ...(dirtColour === undefined ? {} : { dirtColour }),
        },
        others,
      );
      points += next.positions.length / 3;
      made.set(part, next);
    }
    note?.(`${points.toLocaleString('en')} points carry it`);
    return withMeshes(model, made, false);
  },
});

export const WORN_STEPS: readonly Step[] = [round, weather];

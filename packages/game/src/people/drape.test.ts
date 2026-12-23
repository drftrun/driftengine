/** A coat and a skirt as cloth, on somebody simple and somebody real. */
import { SkinnedCloth, validateClothSetup } from '@driftengine/physics';
import { beforeAll, describe, expect, it } from 'vitest';
import { drapeOf } from './drape.ts';
import type { Drape } from './drape.ts';
import { figureOf } from './figure.ts';
import type { Figure } from './figure.ts';
import { ORDINARY } from './look.ts';
import type { Look } from './look.ts';
import { JOINTS, indexOf } from './rig.ts';
import { personBytes } from './real/bytes.ts';
import { realFigureOf } from './real/figure.ts';
import { readPerson } from './real/file.ts';

const COAT: Look = { ...ORDINARY, top: 'coat', hangs: 'raincoat' };
const SKIRT: Look = { ...ORDINARY, bottoms: 'skirt', hangs: 'raincoat' };
const made = new Map<string, { figure: Figure; drape: Drape }>();

beforeAll(async () => {
  const file = readPerson(await personBytes());
  for (const [name, look] of [
    ['coat', COAT],
    ['skirt', SKIRT],
  ] as const) {
    for (const [body, figure] of [
      ['simple', figureOf(look)],
      ['real', realFigureOf(file, { ...look, body: 'real' }, 1)],
    ] as const)
      made.set(`${body} ${name}`, { figure, drape: drapeOf(figure, look) as Drape });
  }
}, 60_000);

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** Every joint where it was modelled, and the left leg up in front by so much. */
function stood({ rig }: Figure, up = 0): Float32Array {
  const at = (j: number): [number, number, number] =>
    [12, 13, 14].map((k) => -(rig.inverseBind[j * 16 + k] as number)) as [number, number, number];
  const out = new Float32Array(JOINTS.length * 16);
  const hip = at(indexOf('leftUpperLeg'));
  JOINTS.forEach((name, j) => {
    const [x, y, z] = at(j);
    const o = j * 16;
    out.set(IDENTITY, o);
    if (!/^left(UpperLeg|LowerLeg|Foot|Toe)$/.test(name) || up === 0)
      return void out.set([x, y, z], o + 12);
    const [c, s] = [Math.cos(-up), Math.sin(-up)];
    const [dy, dz] = [y - hip[1], z - hip[2]];
    out.set([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0], o);
    out.set([x, hip[1] + dy * c - dz * s, hip[2] + dy * s + dz * c], o + 12);
  });
  return out;
}
const WORLD = Float32Array.from(IDENTITY);

describe.each(['simple coat', 'simple skirt', 'real coat', 'real skirt'])('a %s', (name) => {
  const of = (): { figure: Figure; drape: Drape } =>
    made.get(name) as { figure: Figure; drape: Drape };

  it('IS LAID IN THE OUTSIDE OF WHAT WAS MODELLED, with an inside no farther in than cloth is thick', () => {
    const { figure, drape } = of();
    expect(() => validateClothSetup(drape.setup)).not.toThrow();
    const { positions } = figure.mesh;
    let hanging = 0;
    let [out, inside] = [0, 0];
    for (let v = 0; v < drape.whole.weights.length; v += 1) {
      if (drape.whole.weights[v] === 0) continue;
      hanging += 1;
      out = Math.max(out, drape.whole.offsets[v] as number);
      inside = Math.min(inside, drape.whole.offsets[v] as number);
      expect(positions[v * 3 + 1] as number).toBeLessThan(1.03);
    }
    expect(hanging).toBeGreaterThan(400);
    /* Half of how far apart the points of the net are, past which it would open like a fan. */
    expect(out).toBeLessThan(0.028);
    expect(inside).toBeGreaterThan(-0.0061);
  });

  it('is bound the same in every mesh they are drawn with', () => {
    const { drape } = of();
    const much = (one: { weights: Float32Array } | null): number =>
      one?.weights.filter((w) => w > 0).length ?? 0;
    expect(much(drape.rest)).toBe(much(drape.whole));
    expect(much(drape.piece)).toBe(much(drape.whole));
    if (name.startsWith('real')) expect(much(drape.shade)).toBeGreaterThan(100);
    else expect(drape.shade).toBeNull();
  });

  it('is moved off where it was modelled by little of who wears it, so no shelf of it stands out over the hips', () => {
    const { figure, drape } = of();
    const { positions, inverseMass, distance, limits, ...rest } = drape.setup;
    /* One step of nothing but what it is kept out of: no weight, and nothing that holds it together. */
    const cloth = new SkinnedCloth({
      ...rest,
      positions,
      inverseMass,
      distance: {
        pairs: distance.pairs.slice(0, 0),
        rest: new Float32Array(0),
        compliance: new Float32Array(0),
      },
      limits: { thickness: limits?.thickness as Float32Array },
      parameters: { gravity: [0, 0, 0], substeps: 1 },
    });
    cloth.setPose(stood(figure), WORLD);
    cloth.advance(1 / 60);
    let sum = 0;
    for (let v = 0; v < inverseMass.length; v += 1)
      sum += Math.hypot(
        ...[0, 1, 2].map(
          (k) => (cloth.positions[v * 3 + k] as number) - (positions[v * 3 + k] as number),
        ),
      );
    /* A tight skirt lies nearer than a round leg is, which is what the leg is thick for. */
    expect(sum / inverseMass.length).toBeLessThan(name.endsWith('skirt') ? 0.014 : 0.008);
  });

  it('HANGS WHERE IT DID WHEN NOBODY MOVES, and goes up before a thigh that does', () => {
    const { figure, drape } = of();
    const cloth = new SkinnedCloth(drape.setup);
    cloth.setPose(stood(figure), WORLD);
    for (let t = 0; t < 60; t += 1) cloth.advance(1 / 60);
    const across = drape.setup.inverseMass.filter((m) => m === 0).length;
    const start = drape.setup.positions;
    const hem = start.length / 3 - across;
    let strayed = 0;
    for (let v = hem; v < start.length / 3; v += 1)
      strayed +=
        Math.hypot(
          ...[0, 1, 2].map(
            (k) => (cloth.positions[v * 3 + k] as number) - (start[v * 3 + k] as number),
          ),
        ) / across;
    expect(strayed).toBeLessThan(0.07);

    for (let t = 1; t <= 60; t += 1) {
      cloth.setPose(stood(figure, Math.min(1, t / 30) * 1.2), WORLD);
      cloth.advance(1 / 60);
    }
    /* The knee is out in front of the hips now, and what hung there lies over it and not in it. */
    const legs = stood(figure, 1.2);
    const o = indexOf('leftLowerLeg') * 16 + 12;
    const [kx, ky, kz] = [legs[o], legs[o + 1], legs[o + 2]] as unknown as [number, number, number];
    let nearest = 9;
    let above = 0;
    for (let v = across; v < start.length / 3; v += 1) {
      const p = [0, 1, 2].map((k) => cloth.positions[v * 3 + k] as number) as [
        number,
        number,
        number,
      ];
      nearest = Math.min(nearest, Math.hypot(p[0] - kx, p[1] - ky, p[2] - kz));
      if (p[2] > kz * 0.5 && p[1] > ky) above += 1;
      expect(Number.isFinite(p[0] + p[1] + p[2])).toBe(true);
    }
    expect(nearest).toBeGreaterThan(0.03);
    if (name.endsWith('skirt')) expect(above).toBeGreaterThan(1);
  });
});

it('GOES ALL THE WAY ROUND FOR A SKIRT, and from one front edge to the other for a coat', () => {
  /* Whether the last point of the first ring is tied to the first of it. */
  const isRound = (name: string): boolean => {
    const { inverseMass, distance } = (made.get(name) as { drape: Drape }).drape.setup;
    const last = inverseMass.filter((m) => m === 0).length - 1;
    return Array.from(distance.rest, (_, k) => k).some(
      (k) => distance.pairs[k * 2] === last && distance.pairs[k * 2 + 1] === 0,
    );
  };
  expect(['simple skirt', 'real skirt', 'simple coat', 'real coat'].map(isRound)).toEqual([
    true,
    true,
    false,
    false,
  ]);
});

it('is nothing for who wears neither, or whose coat is moved with their legs', () => {
  const [silk, stiff] = [
    { ...ORDINARY, hangs: 'silk' },
    { ...COAT, hangs: 'legs' },
  ];
  expect(drapeOf(figureOf(ORDINARY), silk)).toBeNull();
  expect(drapeOf(figureOf(ORDINARY), stiff)).toBeNull();
});

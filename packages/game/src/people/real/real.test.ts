/** Real people, from the file they are made of: what each of them promises whoever poses, dresses and draws them. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { MeshData } from '@driftengine/drft';

import { ORDINARY } from '../look.ts';
import type { Look } from '../look.ts';
import { JOINTS, indexOf } from '../rig.ts';
import { personBytes } from './bytes.ts';
import { realFigureOf } from './figure.ts';
import { readPerson } from './file.ts';
import type { PersonFile } from './file.ts';
import type { Fineness } from './hair.ts';

let file: PersonFile;
beforeAll(async () => {
  file = readPerson(await personBytes());
});
const made = (look: Partial<Look> = {}, fineness: Fineness = 0) =>
  realFigureOf(file, { ...ORDINARY, body: 'real', ...look }, fineness);
const heights = ({ positions }: MeshData): [number, number] => {
  let [low, high] = [Infinity, -Infinity];
  for (let i = 1; i < positions.length; i += 3) {
    low = Math.min(low, positions[i] as number);
    high = Math.max(high, positions[i] as number);
  }
  return [low, high];
};

/** Every corner of what is worn somewhere, outside and in. */
const cornersOf = (zones: ReturnType<typeof made>['zones'], zone: string): number[] =>
  zones
    .filter((one) => one.zone === zone)
    .flatMap((one) => Array.from({ length: one.count }, (_, i) => one.from + i));

describe('a real person', () => {
  it('WEARS NOTHING OF A TOP ON THEIR HEAD, and has the whole of it to be seen', () => {
    /* A vest was once cut out of the ears as well: its neck opens out as it goes up, and that far out it had nothing left to open. */
    const above = ({ mesh, zones }: ReturnType<typeof made>, zone: string): number =>
      cornersOf(zones, zone).filter(
        (i) => (mesh.positions[(mesh.indices?.[i] ?? i) * 3 + 1] as number) > 1.6,
      ).length;
    const bald = { hair: 'none', height: 1.75 } as const;
    const head = above(made({ ...bald, figure: 0, top: 'none' }), 'skin');
    expect(head).toBeGreaterThan(1000);
    for (const figure of [0, 1])
      for (const top of ['none', 'vest', 'tshirt', 'shirt', 'jacket', 'coat'] as const) {
        const one = made({ ...bald, figure, top });
        expect([top, figure, above(one, 'top')]).toEqual([top, figure, 0]);
      }
    expect(above(made({ ...bald, figure: 0, top: 'vest' }), 'skin')).toBe(head);
  });

  it('STANDS ON THE GROUND AS TALL AS THEY ARE SAID TO BE, on the skeleton every motion is made for', () => {
    for (const height of [1.2, 1.75, 2.1]) {
      const { mesh, rig, real } = made({ height, hair: 'none', shoes: 'none' });
      const [low, high] = heights(mesh);
      expect(Math.abs(low)).toBeLessThan(0.012 * height);
      expect(Math.abs(high - height)).toBeLessThan(0.02 * height);
      expect(rig.at).toHaveLength(JOINTS.length);
      expect(real?.names.slice(0, JOINTS.length)).toEqual([...JOINTS]);
    }
  });

  it('IS WHOLE: every point is somewhere, faces some way and is held by joints they have', () => {
    for (const fineness of [0, 1, 2] as const) {
      const { mesh, real } = made(
        {
          figure: 1,
          build: 1,
          hair: 'long',
          top: 'coat',
          bottoms: 'skirt',
          headwear: 'cap',
          beard: true,
        },
        fineness,
      );
      for (const one of [mesh, real?.hair as MeshData]) {
        const points = one.positions.length / 3;
        expect(one.positions.every(Number.isFinite)).toBe(true);
        expect(one.colors.every((c) => c >= 0 && c <= 1)).toBe(true);
        expect(one.indices.every((i) => i < points)).toBe(true);
        const [joints, weights] = [one.joints as Float32Array, one.weights as Float32Array];
        let [worst, flat, highest] = [0, 0, 0];
        for (let i = 0; i < points; i += 1) {
          const held = [0, 1, 2, 3].reduce((sum, k) => sum + (weights[i * 4 + k] as number), 0);
          worst = Math.max(worst, Math.abs(held - 1));
          const n = [0, 1, 2].map((k) => one.normals[i * 3 + k] as number);
          if (Math.abs(Math.hypot(...n) - 1) > 0.01) flat += 1;
          for (let k = 0; k < 4; k += 1) highest = Math.max(highest, joints[i * 4 + k] as number);
        }
        expect([worst < 0.005, flat, highest < (real?.names.length ?? 0)]).toEqual([true, 0, true]);
      }
    }
  });

  it('IS NEVER UNDRESSED: with nothing chosen, what is under it is what is seen', () => {
    const worn = (look: Partial<Look>, zone: string): number =>
      made({ shoes: 'none', ...look })
        .zones.filter((one) => one.zone === zone)
        .reduce((sum, one) => sum + one.count, 0);
    for (const figure of [0, 0.5, 1])
      expect(worn({ figure, bottoms: 'none', top: 'none' }, 'bottoms')).toBeGreaterThan(1000);
    for (const figure of [0.3, 1])
      expect(worn({ figure, bottoms: 'none', top: 'none' }, 'top')).toBeGreaterThan(1000);
  });

  it('HAS AN INSIDE TO EVERY HEM, so nobody sees the sky through a trouser leg', () => {
    const { mesh, zones } = made({ bottoms: 'loose', top: 'vest', shoes: 'none' });
    const legs = cornersOf(zones, 'bottoms');
    const at = (corner: number, k: number): number =>
      mesh.positions[(mesh.indices[corner] as number) * 3 + k] as number;
    /* The middle of one leg at its hem, and the triangles there which face it. */
    const band: number[] = [];
    let hem = Infinity;
    for (const c of legs) hem = Math.min(hem, at(c, 1));
    for (const c of legs)
      if (c % 3 === 0 && at(c, 0) > 0 && at(c, 1) > hem + 0.04 && at(c, 1) < hem + 0.075)
        band.push(c);
    const [x, z] = [0, 2].map((k) => band.reduce((sum, c) => sum + at(c, k), 0) / band.length) as [
      number,
      number,
    ];
    const inwards = band.filter((c) => {
      const [ux, uy, uz] = [0, 1, 2].map((k) => at(c + 1, k) - at(c, k)) as [
        number,
        number,
        number,
      ];
      const [vx, vy, vz] = [0, 1, 2].map((k) => at(c + 2, k) - at(c, k)) as [
        number,
        number,
        number,
      ];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
      return n[0] * (x - at(c, 0)) + n[2] * (z - at(c, 2)) > 0;
    });
    expect(band.length).toBeGreaterThan(20);
    expect(inwards.length / band.length).toBeGreaterThan(0.4);
  });

  it('WEARS NOTHING WHERE SOMETHING ELSE LIES OVER IT, so trousers do not come through a vest', () => {
    const top = (look: Partial<Look>): number => {
      const { mesh, zones } = made({ bottoms: 'loose', ...look });
      let high = -Infinity;
      for (const c of cornersOf(zones, 'bottoms'))
        high = Math.max(high, mesh.positions[(mesh.indices[c] as number) * 3 + 1] as number);
      return high;
    };
    expect(top({ top: 'vest' })).toBeLessThan(top({ top: 'none' }) - 0.03);
    /* And a hand's breadth of them is left under its hem, for when they bend. */
    expect(top({ top: 'vest' })).toBeGreaterThan(top({ top: 'none' }) - 0.12);
  });

  it('HAS THE FACE OF THEIR NUMBER, the same whenever it is asked for and nobody else’s', () => {
    const face = (number: number): Float32Array =>
      made({ face: number, hair: 'none' }).mesh.positions;
    expect(face(4)).toEqual(face(4));
    const [one, other] = [face(4), face(5)];
    const apart = one.reduce(
      (most, at, i) => Math.max(most, Math.abs(at - (other[i] as number))),
      0,
    );
    /* Millimetres make somebody else, and more than two centimetres nobody. */
    expect(apart).toBeGreaterThan(0.002);
    expect(apart).toBeLessThan(0.02);
  });

  it('WEIGHS A THIRD AS MUCH ON A PHONE, and is as tall there, as broad and as dressed', () => {
    const [desk, phone] = [made({}, 0), made({}, 1)];
    const drawn = (one: typeof desk): number =>
      one.mesh.indices.length + (one.real?.hair?.indices.length ?? 0);
    expect(drawn(phone)).toBeLessThan(drawn(desk) * 0.4);
    expect(heights(phone.mesh)[1]).toBeCloseTo(heights(desk.mesh)[1], 2);
    expect(phone.zones.map((one) => one.zone)).toEqual(desk.zones.map((one) => one.zone));
  });

  it('GROWS MORE HAIR WHERE THERE IS TO BE MORE, and longer where it is to be longer', () => {
    const hair = (look: Partial<Look>): MeshData =>
      made({ hair: 'long', figure: 1, ...look }).real?.hair as MeshData;
    expect(hair({ hairFullness: 1.6 }).indices.length).toBeGreaterThan(
      hair({ hairFullness: 0.6 }).indices.length * 1.5,
    );
    const lowest = (one: MeshData): number => heights(one)[0];
    expect(lowest(hair({ hairLength: 1.4 }))).toBeLessThan(lowest(hair({ hairLength: 0.6 })) - 0.1);
  });

  it('keeps a taller body’s joints where its own skeleton has them, the fingers on the hands', () => {
    const { rig, real } = made({ height: 2, arms: 1.2 });
    const at = (name: string): number[] => {
      const j = (real?.names.indexOf(name) ?? 0) * 16 + 12;
      return [0, 1, 2].map((k) => -(real?.inverseBind[j + k] as number));
    };
    expect(at('leftHand')[0]).toBeCloseTo(rig.at[indexOf('leftHand')]?.[0] as number, 5);
    const [hand, finger] = [at('leftHand'), at('leftIndex1')];
    expect(Math.hypot(...hand.map((one, k) => one - (finger[k] as number)))).toBeLessThan(0.13);
  });
});

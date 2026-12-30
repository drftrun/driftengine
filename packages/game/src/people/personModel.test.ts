import { readDrft, writeDrft } from '@driftengine/drft';
import { beforeAll, expect, test } from 'vitest';
import { personModel } from './personModel.ts';
import { FACE_SHAPES, faceFile } from './real/does.ts';
import { personBytes } from './real/bytes.ts';
import { readPerson } from './real/file.ts';
import type { PersonFile } from './real/file.ts';
import { mixed } from './real/shape.ts';
import { FEATURES } from './real/named.ts';

const png = (): Uint8Array => new Uint8Array([137, 80, 78, 71]);
let file: PersonFile;
beforeAll(async () => {
  file = readPerson(await personBytes());
});

/** Where a mark of the face is, on somebody with those features. */
const markOn = (features: object, k: number): readonly number[] => {
  const at = mixed(file, { woman: 0, heavy: 0, strong: 0, ways: [], features });
  const v = file.head.marks[k]! * 3;
  return [at[v]!, at[v + 1]!, at[v + 2]!];
};

test('A FACE IS WHAT IS SAID OF IT: a longer nose goes down, a wider jaw goes out, and the neck stays', () => {
  const [noseWas, noseIs] = [markOn({}, 33), markOn({ noseLong: 1 }, 33)];
  expect(noseWas[1]! - noseIs[1]!).toBeGreaterThan(0.001);
  expect(noseWas[1]! - noseIs[1]!).toBeLessThan(0.006);
  const [jawWas, jawIs] = [markOn({}, 12), markOn({ jawWide: 1 }, 12)];
  expect(jawIs[0]! - jawWas[0]!).toBeGreaterThan(0.001);
  const all = Object.fromEntries(FEATURES.map((name) => [name, 1]));
  const [was, is] = [
    mixed(file, { woman: 0, heavy: 0, strong: 0, ways: [] }),
    mixed(file, { woman: 0, heavy: 0, strong: 0, ways: [], features: all }),
  ];
  const chin = file.head.marks[8]!;
  let low = 0;
  for (let i = file.head.head; i < was.length / 3; i += 1)
    if (was[i * 3 + 1]! < was[chin * 3 + 1]! - 0.06)
      low = Math.max(
        low,
        Math.hypot(
          is[i * 3]! - was[i * 3]!,
          is[i * 3 + 1]! - was[i * 3 + 1]!,
          is[i * 3 + 2]! - was[i * 3 + 2]!,
        ),
      );
  expect(low).toBe(0);
  expect(() => markOn({ noselong: 1 }, 33)).toThrow(/a face has no "noselong": jawWide/);
});

test('SOMEBODY REAL IS A FILE THAT NEEDS NOTHING OF THIS PACKAGE: skin, hair, bones, limits and a face that does things', async () => {
  const { notes, ...model } = await personModel(
    { body: 'real', hair: 'short', top: 'tshirt' },
    { fineness: 2, solid: false, png },
  );
  expect(notes.join(' ')).toMatch(/CC0.*MIT|ICT-FaceKit/);
  const read = readDrft(writeDrft(model));
  const names = read.materials.map(({ name }) => name);
  expect(names).toEqual(
    expect.arrayContaining(['skin', 'eyes', 'hair', 'top', 'bottoms', 'mouth']),
  );
  const [skin, hair] = ['skin', 'hair'].map((name) => names.indexOf(name)) as [number, number];
  expect(read.materials[skin]?.shade?.kind).toBe('skin');
  expect(read.materials[hair]?.shade?.kind).toBe('hair');
  const [body] = read.skins;
  expect(body?.joints).toHaveLength(59);
  expect(body?.limits?.length).toBeGreaterThan(15);
  body?.joints.forEach(({ parent }, j) => expect(parent).toBeLessThan(j));
  expect(read.meshes[skin]?.morphNames).toEqual([...FACE_SHAPES]);
  /* A word of it is in the file, since the licence of the head asks to go where it goes. */
  expect(read.data.map(({ name }) => name)).toEqual(['person', 'notice']);
}, 30_000);

test('A BLINK SHUTS AN EYE AND A JAW OPENS A MOUTH, with the teeth and the lashes', async () => {
  const { notes: _, ...model } = await personModel(
    { body: 'real', hair: 'none' },
    { fineness: 0, solid: false, levels: false, png },
  );
  const face = await faceFile();
  const [blink, jaw] = ['blink', 'jaw'].map((name) => face.real(`face.${name}`)) as [
    Float32Array,
    Float32Array,
  ];
  const down = (by: Float32Array, k: number): number =>
    by[(file.head.marks[k]! - file.head.head) * 3 + 1]!;
  /* The middle of an upper lid comes down by most of a centimetre and the lower one hardly; a chin by more than two. */
  expect(down(blink, 43)).toBeLessThan(-0.004);
  expect(Math.abs(down(blink, 47))).toBeLessThan(0.003);
  expect(down(jaw, 8)).toBeLessThan(-0.02);
  expect(Math.abs(down(jaw, 30))).toBeLessThan(0.003);
  const mesh = (name: string) =>
    model.meshes[model.materials!.findIndex((one) => one.name === name)] as {
      positions: Float32Array;
      morphTargets: Float32Array;
      morphTargetCount: number;
    };
  const most = (name: string, shape: (typeof FACE_SHAPES)[number]): number => {
    const { morphTargets, morphTargetCount: n } = mesh(name);
    const t = FACE_SHAPES.indexOf(shape);
    let far = 0;
    for (let v = 0; v < morphTargets.length / 3 / n; v += 1)
      far = Math.max(
        far,
        Math.hypot(...morphTargets.subarray((v * n + t) * 3, (v * n + t) * 3 + 3)),
      );
    return far;
  };
  expect(most('mouth', 'jaw')).toBeGreaterThan(0.015);
  expect(most('mouth', 'blink')).toBe(0);
  expect(most('hair', 'blink')).toBeGreaterThan(0.004);
}, 30_000);

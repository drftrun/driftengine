import { Skeleton, bakeSolid, bindPose, farAt, farFrom, litresOf } from '@driftengine/animation';
import type { BodySolid } from '@driftengine/animation';
import { clothIn } from '@driftengine/assets';
import type { MeshData } from '@driftengine/drft';
import { beforeAll, expect, test } from 'vitest';
import { PEOPLE_STEPS } from '../people.ts';
import { done } from '../steps.ts';
import type { Model } from '../step.ts';
import { rimsOf, sheetOf } from './cut.ts';
import { reachOf } from './over.ts';

/** Somebody real and bare. One is enough: they are made once. */
let bare: Model;
const hands = { png: () => new Uint8Array([1]) };
beforeAll(async () => {
  bare = await done(
    { meshes: [] },
    { do: 'person', look: { body: 'real', top: 'none', bottoms: 'none', shoes: 'none' } },
    hands,
  );
}, 60_000);
const partOf = (model: Model, name: string): MeshData =>
  model.meshes[model.materials!.findIndex((one) => one.name === name)] as MeshData;
const heights = ({ positions, indices }: MeshData): readonly [low: number, high: number] => {
  let [low, high] = [Infinity, -Infinity];
  for (const v of indices) {
    low = Math.min(low, positions[v * 3 + 1]!);
    high = Math.max(high, positions[v * 3 + 1]!);
  }
  return [low, high];
};
const deepest = (of: MeshData, into: MeshData): number => {
  const far = farFrom(into, 0.03);
  let least = Infinity;
  for (const v of new Set(of.indices))
    least = Math.min(
      least,
      far(of.positions[v * 3]!, of.positions[v * 3 + 1]!, of.positions[v * 3 + 2]!),
    );
  return least;
};
const shirt = {
  do: 'wear',
  kind: 'top',
  long: 0.6,
  sleeves: 0.24,
  room: 0.02,
  name: 'shirt',
} as const;
const trousers = {
  do: 'wear',
  kind: 'trousers',
  long: 0.95,
  waist: 0.1,
  room: 0.014,
  name: 'trousers',
} as const;

test('A GARMENT IS AS LONG AS IT WAS ASKED FOR, AND NONE OF IT IS IN THE BODY', async () => {
  const model = await done(bare, shirt, hands);
  const long = await done(bare, { ...shirt, long: 0.5 }, hands);
  const own = partOf(model, 'shirt');
  expect(heights(partOf(long, 'shirt'))[0] - heights(own)[0]).toBeCloseTo(0.1, 2);
  expect(deepest(own, partOf(bare, 'skin'))).toBeGreaterThan(0.002);
  /* Neck, hem and two cuffs: four ends of folded cloth, and no other opening. */
  const once = new Map<string, number>();
  const at = Array.from({ length: own.positions.length / 3 }, (_, v) => {
    const key = [0, 1, 2].map((c) => Math.round(own.positions[v * 3 + c]! * 1e5)).join();
    return once.get(key) ?? (once.set(key, v), v);
  });
  expect(rimsOf({ indices: Array.from(own.indices, (v) => at[v]!) })).toHaveLength(4);
}, 60_000);

test('A SHIRT OVER TROUSERS IS CUT FROM THE HIPS THAT ARE UNDER THEM', async () => {
  /* The trousers take out the skin of the hips. Cut from what was left, a shirt ended where they began. */
  const over = await done(await done(bare, trousers, hands), shirt, hands);
  const alone = await done(bare, shirt, hands);
  expect(heights(partOf(over, 'shirt'))[0]).toBeCloseTo(heights(partOf(alone, 'shirt'))[0], 2);
  const own = partOf(over, 'shirt');
  const met = reachOf(own, partOf(over, 'trousers'));
  const outer = [...new Set(own.indices)].filter(
    (v) =>
      own.normals[v * 3]! * own.positions[v * 3]! +
        own.normals[v * 3 + 2]! * own.positions[v * 3 + 2]! >
      0,
  );
  expect(outer.filter((v) => own.positions[v * 3 + 1]! < 1.05 && met[v]! > 0)).toHaveLength(0);
  /* And there is no gap between the two of them. */
  expect(heights(partOf(over, 'trousers'))[1]).toBeGreaterThan(
    heights(partOf(over, 'shirt'))[0] + 0.02,
  );
}, 60_000);

test('a skirt has a net to swing by, held at its waist and facing out as what is drawn does', async () => {
  const model = await done(
    bare,
    { do: 'wear', kind: 'skirt', long: 0.5, flare: 0.1, name: 'skirt' },
    hands,
  );
  const cloth = clothIn(model.data, 'skirt')!;
  expect(cloth.held.reduce((a, b) => a + b, 0)).toBe(24);
  let out = 0;
  for (let i = 0; i < cloth.triangles.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) =>
      Array.from(
        cloth.positions.slice(cloth.triangles[i + k]! * 3, cloth.triangles[i + k]! * 3 + 3),
      ),
    ) as [number[], number[], number[]];
    const nx = (b[1]! - a[1]!) * (c[2]! - a[2]!) - (b[2]! - a[2]!) * (c[1]! - a[1]!);
    const nz = (b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!);
    if (nx * a[0]! + nz * a[2]! > 0) out += 1;
  }
  expect(out).toBe(cloth.triangles.length / 3);
}, 60_000);

test('what is stiff hangs on one bone, whole, and is moved out of whoever wears it', async () => {
  const thigh = partOf(bare, 'skin');
  const box = await done(
    bare,
    { do: 'box', size: [0.05, 0.12, 0.05], at: [0.12, 0.7, 0], name: 'holster' },
    hands,
  );
  expect(deepest(partOf(box, 'holster'), thigh)).toBeLessThan(0);
  const model = await done(box, { do: 'fit', what: 'holster' }, hands);
  const own = partOf(model, 'holster');
  expect(new Set(own.joints!.filter((_, i) => i % 4 === 0)).size).toBe(1);
  expect(own.weights!.every((w, i) => w === (i % 4 === 0 ? 1 : 0))).toBe(true);
  expect(deepest(own, thigh)).toBeGreaterThan(0);
}, 60_000);

test('a top that would be cut round each leg is refused, with what to do', async () => {
  await expect(done(bare, { ...shirt, long: 1 }, hands)).rejects.toThrow(
    /goes past where the legs part/,
  );
}, 60_000);

test('the examples of what is done to people are done', async () => {
  const holster = await done(
    bare,
    { do: 'box', size: [0.05, 0.12, 0.05], at: [0.12, 0.7, 0], name: 'holster' },
    hands,
  );
  for (const { name, example } of PEOPLE_STEPS.filter(({ name }) => name !== 'head')) {
    /* What falls has to be worn. */
    const from = name === 'drape' ? await done(holster, shirt, hands) : holster;
    const { meshes } = await done(from, { do: name, ...example }, hands);
    expect(meshes.length, name).toBeGreaterThan(2);
  }
}, 150_000);

test('WHOEVER WEARS IT IS SOLID THOUGH THE SKIN UNDER IT IS CUT AWAY, two garments over each other as well', async () => {
  const names = bare.skins![0]!.joints.map(({ name }) => name);
  const parents = bare.skins![0]!.joints.map(({ parent }) => parent);
  const said: string[] = [];
  const solidOf = (meshes: readonly MeshData[]): BodySolid =>
    bakeSolid(meshes, { parents, names, hears: ({ says }) => said.push(says) });
  const dressed = await done(
    await done(await done(bare, shirt, hands), trousers, hands),
    { ...shirt, long: 0.5, sleeves: 0, room: 0.032, name: 'vest' },
    hands,
  );
  const worn = ['shirt', 'trousers', 'vest'].map((name) => partOf(dressed, name));
  /* Every one of them is two-sided, half of its faces look at the body, and of the skin of the trunk next to nothing is left. */
  const trunkOf = ({ joints, indices }: MeshData): number =>
    [...indices].filter((v) => /hips|spine|chest/i.test(names[joints![v * 4]!]!)).length;
  const seen = partOf(dressed, 'skin');
  expect(trunkOf(seen)).toBeLessThan(trunkOf(partOf(bare, 'skin')) / 10);
  const [whole, cut] = [solidOf([partOf(bare, 'skin'), ...worn]), solidOf([seen, ...worn])];
  const hit = { far: 0, part: -1, out: new Float64Array(3) };
  /* Up the middle of the trunk, from the hips to under the collar bones. */
  const at = (name: string): number[] => {
    const own = bindPose(bare.skins![0]!.joints, bare.skins![0]!.inverseBind);
    const skeleton = new Skeleton(bare.skins![0]!.joints, bare.skins![0]!.inverseBind);
    skeleton.applyPose(own);
    return [
      ...skeleton.world.subarray(names.indexOf(name) * 16 + 12, names.indexOf(name) * 16 + 15),
    ];
  };
  const [low, high] = [at('hips'), at('chest')];
  for (let i = 0; i <= 8; i += 1) {
    const [x, y, z] = low.map((from, c) => from + ((high[c]! - from) * i) / 8) as [
      number,
      number,
      number,
    ];
    for (const one of [whole, cut]) {
      expect(farAt(one, x, y, z, hit), `${i} of 8`).toBe(true);
      expect(hit.far, `${i} of 8`).toBeLessThan(-0.04);
    }
  }
  expect(Math.abs(litresOf(cut) / litresOf(whole) - 1)).toBeLessThan(0.05);
  expect(said).toEqual([]);
}, 60_000);

/** How far down it is open behind and before, from how high the neck's joint is: where the edge of it crosses the middle of the body. */
const openings = (
  model: Model,
  name: string,
  neck: number,
): readonly [behind: number, before: number] => {
  /* Joined by where they are: cloth is cut apart where its threads go another way. */
  const { positions, indices } = sheetOf(partOf(model, name));
  const rim = rimsOf({ indices })
    .map((one) => [...one].map((v) => [0, 1, 2].map((c) => positions[v * 3 + c]!)))
    .reduce((a, b) =>
      Math.min(...a.map((q) => q[1]!)) > Math.min(...b.map((q) => q[1]!)) ? a : b,
    );
  const middle = rim.filter(([x]) => Math.abs(x!) < 0.02);
  const zs = middle.map(([, , z]) => z!);
  const between = (Math.min(...zs) + Math.max(...zs)) / 2;
  const low = (of: readonly number[][]): number => neck - Math.min(...of.map((q) => q[1]!));
  return [
    low(middle.filter(([, , z]) => z! < between)),
    low(middle.filter(([, , z]) => z! >= between)),
  ];
};
/** The same person with the bone of their neck so far back, where a spine is, and not a hair of their skin moved. */
const withNeckBack = (model: Model, by: number): Model => {
  const skin = model.skins![0]!;
  const j = skin.joints.findIndex(({ name }) => name === 'neck');
  const inverseBind = skin.inverseBind.slice();
  /* The inverse of a bind that is `by` farther back: what it takes a place to is so much farther ahead. */
  for (let r = 0; r < 3; r += 1)
    inverseBind[j * 16 + 12 + r] =
      inverseBind[j * 16 + 12 + r]! + inverseBind[j * 16 + 8 + r]! * by;
  return { ...model, skins: [{ ...skin, inverseBind }] };
};

test('A NECK IS OPEN ROUND THE NECK AND NOT ROUND ITS BONE, which on many bodies lies in the spine: it was a deep V behind and shut before', async () => {
  const skin = bare.skins![0]!;
  const j = skin.joints.findIndex(({ name }) => name === 'neck');
  const height = -skin.inverseBind[j * 16 + 13]!;
  const was = openings(await done(bare, shirt, hands), 'shirt', height);
  for (const by of [0.02, 0.035]) {
    const is = openings(await done(withNeckBack(bare, by), shirt, hands), 'shirt', height);
    expect(Math.abs(is[0] - was[0]), `behind, ${by} back`).toBeLessThan(0.006);
    expect(Math.abs(is[1] - was[1]), `before, ${by} back`).toBeLessThan(0.006);
  }
});

test('and it may be open less behind than before, as a tailor cuts it', async () => {
  const skin = bare.skins![0]!;
  const height = -skin.inverseBind[skin.joints.findIndex(({ name }) => name === 'neck') * 16 + 13]!;
  const same = openings(await done(bare, shirt, hands), 'shirt', height);
  const cut = openings(
    await done(bare, { ...shirt, neck: 0.06, neckBehind: 0.015 }, hands),
    'shirt',
    height,
  );
  expect(cut[0]).toBeLessThan(same[0] - 0.008);
  expect(cut[1]).toBeGreaterThan(same[1] + 0.008);
});

test('BANDS ARE A PART BY THEMSELVES, as wide as they were asked for, and both together are the garment that has none', async () => {
  const plain = await done(bare, { ...shirt, room: 0.012 }, hands);
  const model = await done(
    bare,
    { ...shirt, room: 0.012, bands: 0.05, bandColour: '#ffffff' },
    hands,
  );
  const [own, bands, whole] = [
    partOf(model, 'shirt'),
    partOf(model, 'shirt-bands'),
    partOf(plain, 'shirt'),
  ];
  /* Down to where it was asked for, and what is over the band ends five centimetres higher. */
  expect(heights(bands)[0]).toBeCloseTo(heights(whole)[0], 2);
  expect(heights(own)[0] - heights(bands)[0]).toBeCloseTo(0.05, 2);
  expect(bands.colors[0]).toBeCloseTo(1, 5);
  expect(own.colors[0]).toBeLessThan(0.1);
  /* No gap between the two: every corner on the line is a corner of both. */
  const line = (of: MeshData): Set<string> => {
    const out = new Set<string>();
    const low = heights(own)[0];
    for (const v of of.indices)
      if (Math.abs(of.positions[v * 3 + 1]! - low) < 1e-4 && Math.abs(of.positions[v * 3]!) < 0.2)
        out.add([0, 1, 2].map((c) => Math.round(of.positions[v * 3 + c]! * 1e4)).join());
    return out;
  };
  const [a, b] = [line(own), line(bands)];
  expect(a.size).toBeGreaterThan(20);
  expect([...a].filter((one) => !b.has(one))).toEqual([]);
}, 60_000);

import { deflateSync } from 'node:zlib';
import type { MeshData } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { done } from './steps.ts';
import type { Model } from './step.ts';

/* Pictures as the bytes they are made of, with how large they are before them: what is tested is what is on them. */
const hands = (drawn: Map<string, Uint8Array>) => ({
  png: (width: number, height: number, rgba: Uint8Array): Uint8Array => {
    const bytes = new Uint8Array(deflateSync(rgba));
    drawn.set(`${bytes.length} ${bytes[20]} ${width}x${height}`, rgba.slice());
    return bytes;
  },
  texels: ({
    bytes,
    width,
    height,
  }: {
    readonly bytes: Uint8Array;
    readonly width: number;
    readonly height: number;
  }) =>
    Promise.resolve({
      rgba: drawn.get(`${bytes.length} ${bytes[20]} ${width}x${height}`)!,
      width,
      height,
    }),
});
const through = async (
  steps: readonly object[],
  drawn: Map<string, Uint8Array>,
): Promise<Model> => {
  let model: Model = { meshes: [] };
  for (const step of steps) model = await done(model, step as never, hands(drawn) as never);
  return model;
};

it('PARTS WITH PICTURES OF THEIR OWN SHARE ONE SHEET, each with its own on it, and go together into one', async () => {
  const drawn = new Map<string, Uint8Array>();
  const model = await through(
    [
      { do: 'box', name: 'coat-a', size: [1, 1, 1], colour: '#808080' },
      { do: 'box', name: 'coat-b', size: [0.5, 0.5, 0.5], at: [2, 0, 0] },
      { do: 'pattern', what: 'coat-a', of: 'bricks', size: 64 },
      { do: 'unfold', what: 'coat-*', size: 256 },
    ],
    drawn,
  );
  const [a, b] = model.materials!;
  for (const slot of ['albedo', 'normalMap', 'ormMap'] as const) {
    expect(a![slot]).toBeGreaterThanOrEqual(0);
    expect(b![slot]).toBe(a![slot]);
  }
  const { bytes } = model.textures![a!.albedo]!;
  const sheet = drawn.get(`${bytes.length} ${bytes[20]} 256x256`)!;
  const under = ({ uvs }: MeshData): Set<number> => {
    const out = new Set<number>();
    /* The middle of each side, which two corners across from each other have between them. */
    for (let v = 0; v + 3 < uvs!.length / 2; v += 4) {
      const [x, y] = [0, 1].map((c) =>
        Math.floor(([0, 1, 2, 3].reduce((s, k) => s + uvs![(v + k) * 2 + c]!, 0) / 4) * 256),
      );
      for (let d = -6; d <= 6; d += 1) out.add(sheet[((y! + d) * 256 + x!) * 4]!);
    }
    return out;
  };
  /* The plain one is white on it, and bricks are of more than one shade. */
  expect([...under(model.meshes[1] as MeshData)]).toEqual([255]);
  expect(under(model.meshes[0] as MeshData).size).toBeGreaterThan(3);
  const one = await done(model, { do: 'join', what: 'coat-*' });
  expect(one.meshes).toHaveLength(1);
});

it('A DETAILED PART IS DRAWN ONTO THE PLAIN ONE AND IS GONE, with how rough the plain one was kept beside its shade', async () => {
  const drawn = new Map<string, Uint8Array>();
  const model = await through(
    [
      { do: 'box', name: 'plain', size: [1, 1, 1], roughness: 0.4 },
      { do: 'unfold', what: 'plain' },
      {
        do: 'box',
        name: 'fine',
        size: [1.004, 1.004, 1.004],
        at: [0, -0.002, 0],
        colour: '#ff0000',
      },
      { do: 'cast', what: 'plain', from: 'fine', size: 128, shade: 16 },
    ],
    drawn,
  );
  expect(model.meshes).toHaveLength(1);
  const [surface] = model.materials!;
  const of = (at: number): Uint8Array => {
    const { bytes } = model.textures![at]!;
    return drawn.get(`${bytes.length} ${bytes[20]} 128x128`)!;
  };
  const { uvs } = model.meshes[0] as MeshData;
  const [x, y] = [0, 1].map((c) =>
    Math.floor(([0, 1, 2, 3].reduce((s, k) => s + uvs![k * 2 + c]!, 0) / 4) * 128),
  );
  const o = (y! * 128 + x!) * 4;
  expect([...of(surface!.albedo).subarray(o, o + 3)]).toEqual([255, 0, 0]);
  const normal = [...of(surface!.normalMap).subarray(o, o + 3)];
  [128, 128, 255].forEach((v, c) => expect(Math.abs(normal[c]! - v)).toBeLessThanOrEqual(1));
  expect([...of(surface!.ormMap).subarray(o, o + 3)]).toEqual([255, 102, 0]);
  expect(surface).toMatchObject({ roughnessScale: 1, occlusionStrength: 1 });
});

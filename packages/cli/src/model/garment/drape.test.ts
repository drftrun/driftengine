/** Folds as a picture: that what is read back from it is how the cloth lay, on whatever pose and whatever coordinates, and that a garment which fell has any. */
import { bindPose } from '@driftengine/animation';
import { deriveTangentsFor } from '@driftengine/assets';
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { done } from '../steps.ts';
import type { Model } from '../step.ts';
import { sheetOf } from './cut.ts';
import { drawnAnew, overWeave } from './drape.ts';
import { drawn } from './folds.ts';
import type { Folds } from './folds.ts';
import { finer } from './net.ts';

type V = readonly [number, number, number];
const unit = ([x, y, z]: V): V => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const plus = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const three = (of: ArrayLike<number>, at: number): V => [of[at]!, of[at + 1]!, of[at + 2]!];

/** A sleeve of ten centimetres' radius round the height, whose one bone lies down by a quarter turn about the depth. Its own coordinates go round it once and up it once, or in metres with their first way so many radians up from round it. */
const ROUND = 32;
const sleeve = (askew?: number, way = 1): { mesh: MeshData; skin: DrftSkin } => {
  const [positions, normals, uvs, indices]: number[][] = [[], [], [], []];
  for (let j = 0; j <= 8; j += 1)
    for (let i = 0; i <= ROUND; i += 1) {
      const a = (i / ROUND) * 2 * Math.PI;
      positions!.push(0.1 * Math.cos(a), j * 0.05, -0.1 * Math.sin(a));
      normals!.push(Math.cos(a), 0, -Math.sin(a));
      const [round, up] = [a * 0.1, j * 0.05];
      if (askew === undefined) uvs!.push(i / ROUND, j / 8);
      else
        uvs!.push(
          way * (round * Math.cos(askew) + up * Math.sin(askew)),
          up * Math.cos(askew) - round * Math.sin(askew),
        );
      if (j === 8 || i === ROUND) continue;
      const v = j * (ROUND + 1) + i;
      indices!.push(v, v + 1, v + ROUND + 2, v, v + ROUND + 2, v + ROUND + 1);
    }
  const count = positions!.length / 3;
  return {
    mesh: {
      positions: Float32Array.from(positions!),
      normals: Float32Array.from(normals!),
      colors: new Float32Array(count * 3).fill(1),
      emissive: new Float32Array(count),
      uvs: Float32Array.from(uvs!),
      indices: Uint32Array.from(indices!),
      joints: new Float32Array(count * 4),
      weights: Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 === 0 ? 1 : 0)),
    },
    skin: {
      joints: [{ name: 'arm', parent: -1 }],
      inverseBind: Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    },
  };
};
/** What was up is to the left, and what was to the right is up. */
const lying = ([x, y, z]: V): V => [-y, x, z];

function laid(tilt: V, askew?: number, way?: number): { folds: Folds; mesh: MeshData } {
  const { mesh, skin } = sleeve(askew, way);
  const net = finer(sheetOf(mesh));
  const faces = new Float32Array(net.count * 3);
  for (let v = 0; v < net.count; v += 1)
    faces.set(unit(plus(lying(three(net.normals, v * 3)), tilt)), v * 3);
  const pose = bindPose(skin.joints, skin.inverseBind);
  pose.rotation.set([0, 0, Math.SQRT1_2, Math.SQRT1_2]);
  return { mesh, folds: drawn(mesh, net, faces, skin, { pose, size: 512, strength: 1 }) };
}
/** For the middle of each triangle: which way the picture has it face, as a shader reads it, on the garment lying there; and the way it faces of itself, and where it is on its own old coordinates. */
function* read(folds: Folds, normal: Uint8Array): Generator<{ is: V; face: V; at: number }> {
  const { mesh, width, height } = folds;
  const [n, t, uv, ix] = [mesh.normals, mesh.tangents!, mesh.uvs!, mesh.indices];
  for (let i = 0; i < ix.length; i += 3) {
    const mean = (of: ArrayLike<number>, wide: number, c: number): number =>
      [0, 1, 2].reduce((sum, k) => sum + of[ix[i + k]! * wide + c]! / 3, 0);
    const face = unit(lying([mean(n, 3, 0), mean(n, 3, 1), mean(n, 3, 2)]));
    const along = lying([mean(t, 4, 0), mean(t, 4, 1), mean(t, 4, 2)]);
    const on = along[0] * face[0] + along[1] * face[1] + along[2] * face[2];
    const T = unit(plus(along, face, -on));
    const hand = t[ix[i]! * 4 + 3]!;
    const B = cross(face, T).map((x) => x * hand) as unknown as V;
    const at = Math.floor(mean(uv, 2, 1) * height) * width + Math.floor(mean(uv, 2, 0) * width);
    const [x, y, z] = [0, 1, 2].map((c) => normal[at * 4 + c]! / 127.5 - 1) as [
      number,
      number,
      number,
    ];
    yield { is: unit(plus(plus([face[0] * z, face[1] * z, face[2] * z], T, x), B, y)), face, at };
  }
}
const degrees = (a: V, b: V): number =>
  (Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180) / Math.PI;

test('WHAT IS READ FROM THE PICTURE IS HOW THE CLOTH LAY, all round a sleeve that lies in another pose than it was built in', () => {
  const tilt: V = [0.35, 0.2, -0.15];
  const { folds } = laid(tilt);
  let [most, seen] = [0, 0];
  for (const { is, face } of read(folds, folds.normal)) {
    most = Math.max(most, degrees(is, unit(plus(face, tilt))));
    seen += 1;
  }
  expect(seen).toBe(ROUND * 8 * 2);
  /* A byte of a slope is half a degree, and a texel is a little off the middle. */
  expect(most).toBeLessThan(2);
});

test('AND WHAT IT HAD ON GOES ALONG: a colour is where it was, and a weave runs the way it ran', () => {
  const { folds } = laid([0, 0, 0]);
  /* Red round it and green up it, as they are told by its own coordinates. */
  const side = 64;
  const colour = new Uint8Array(side * side * 4).fill(255);
  for (let o = 0; o < side * side; o += 1) {
    colour[o * 4] = ((o % side) + 0.5) * 4;
    colour[o * 4 + 1] = (Math.floor(o / side) + 0.5) * 4;
  }
  const anew = drawnAnew(folds, { rgba: colour, width: side, height: side });
  let seen = 0;
  for (const { face, at } of read(folds, folds.normal)) {
    /* How far round it is, by which way it faces where it lies. */
    const round = (Math.atan2(-face[2], face[1]) / (2 * Math.PI) + 1) % 1;
    if (round < 0.03 || round > 0.97) continue;
    expect(Math.abs(anew[at * 4]! / 256 - round)).toBeLessThan(0.02);
    seen += 1;
  }
  expect(seen).toBeGreaterThan(400);

  /* A weave whose every texel looks 0.4 along its first way, which goes 30 degrees up from round the sleeve, and 0.3 along the second. */
  const l = Math.hypot(0.4, 0.3, 1);
  const weave = new Uint8Array(
    [0.4 / l, 0.3 / l, 1 / l, 1].map((x) => Math.round(127.5 + 127.5 * x)),
  );
  /* And the other way round as well, as the second half of somebody is often laid: a mirroring is the same with two of its four numbers changed about. */
  for (const way of [1, -1]) {
    const askew = laid([0, 0, 0], Math.PI / 6, way);
    const woven = overWeave(askew.folds, { rgba: weave, width: 1, height: 1 });
    const hand = deriveTangentsFor(askew.mesh).tangents![3]!;
    let most = 0;
    for (const { is, face } of read(askew.folds, woven)) {
      /* Round it is across what it faces and its length, which lies to the left. */
      const round = cross([-1, 0, 0], face);
      const along = plus(
        [0, 0, 0],
        plus(
          round.map((x) => x * Math.cos(Math.PI / 6)) as unknown as V,
          [-1, 0, 0],
          Math.sin(Math.PI / 6),
        ),
        way,
      );
      const over = cross(face, along).map((x) => x * hand) as unknown as V;
      most = Math.max(most, degrees(is, unit(plus(plus(face, along, 0.4), over, 0.3))));
    }
    expect(most).toBeLessThan(2);
  }
});

test('A SHIRT THAT FELL HAS FOLDS, WITH AS MANY TRIANGLES WHERE THEY WERE, and one that is sewn no larger has far fewer', async () => {
  let drawnLast = new Uint8Array();
  const hands = {
    png: (_: number, __: number, rgba: Uint8Array) => {
      drawnLast = Uint8Array.from(rgba);
      return new Uint8Array([1]);
    },
    note: (line: string) => notes.push(line),
  };
  const notes: string[] = [];
  const bare = await done(
    { meshes: [] },
    { do: 'person', look: { body: 'real', top: 'none', bottoms: 'none', shoes: 'none' } },
    hands,
  );
  const worn = await done(
    bare,
    { do: 'wear', kind: 'top', long: 0.45, room: 0.02, name: 'vest' },
    hands,
  );
  const at = worn.materials!.findIndex(({ name }) => name === 'vest');
  const fell = async (full: number): Promise<[Model, number]> => {
    notes.length = 0;
    const next = await done(worn, { do: 'drape', what: 'vest', full, size: 256 }, hands);
    return [next, Number(/faces (\d+) degrees/.exec(notes.join())![1])];
  };
  const [draped, round] = await fell(0.06);
  const [was, is] = [worn, draped].map((one) => one.meshes[at] as MeshData) as [MeshData, MeshData];
  expect(is.indices.length).toBe(was.indices.length);
  const places = (of: MeshData): Set<string> =>
    new Set(
      Array.from(of.indices, (v) =>
        three(of.positions, v * 3)
          .map((x) => x.toFixed(4))
          .join(),
      ),
    );
  expect(places(is)).toEqual(places(was));
  expect(draped.textures![draped.materials![at]!.normalMap]!.name).toBe('vest-folds.png');
  /* Nothing of anybody else was drawn anew. */
  expect(draped.meshes.filter((mesh, i) => i !== at && mesh !== worn.meshes[i])).toEqual([]);
  expect(round).toBeGreaterThan(5);
  const [, plain] = await fell(0);
  expect(plain).toBeLessThan(round * 0.7);
  /* In a moment of a movement, bent far over, it lies otherwise than at the beginning of it. */
  const spine = worn.skins![0]!.joints.findIndex(({ name }) => /spine/i.test(name));
  const bends = {
    name: 'bends',
    durationSec: 1,
    tracks: [
      {
        joint: spine,
        path: 'rotation' as const,
        times: Float32Array.from([0, 1]),
        values: Float32Array.from([0, 0, 0, 1, Math.sin(0.5), 0, 0, Math.cos(0.5)]),
      },
    ],
  };
  const moving: Model = { ...worn, clips: [bends] };
  const falls = async (at: number): Promise<Uint8Array> => {
    await done(moving, { do: 'drape', what: 'vest', full: 0, size: 256, clip: 'bends', at }, hands);
    return drawnLast;
  };
  const [upright, bent] = [await falls(0), await falls(1)];
  expect(bent.length).toBe(upright.length);
  const other = bent.filter((x, i) => Math.abs(x - upright[i]!) > 12).length;
  expect(other / upright.length).toBeGreaterThan(0.05);
  await expect(done(moving, { do: 'drape', what: 'vest', clip: 'sits' }, hands)).rejects.toThrow(
    /No movement is called "sits"/,
  );
  await expect(done(draped, { do: 'drape', what: 'vest' }, hands)).rejects.toThrow(
    /has its folds already/,
  );
}, 150_000);

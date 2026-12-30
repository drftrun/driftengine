/**
 * A model packed and read back by the reader every game uses: how far everything moved against what the
 * report says, what was joined, put in order and left out, and what must not change at all.
 *
 * The files are Blender's own exports (`scripts/fixtures/blend`) and one built here with everything a
 * character has at once, since no export small enough to keep has both a skeleton and shape keys.
 */
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

import type { MeshData } from '@driftengine/drft';
import { exactJson, writeGlb } from '../glbWrite.ts';
import { readGlb } from '../gltf.ts';
import type { GltfDocument } from '../gltf.ts';
import { readModel } from '../readModel.ts';
import { directionError, rotationError } from './lattice.ts';
import { packModel } from './packModel.ts';
import type { PackOptions } from './packModel.ts';

const fixture = (name: string): Uint8Array =>
  new Uint8Array(readFileSync(new URL(`../../../../scripts/fixtures/${name}`, import.meta.url)));
const read = (bytes: Uint8Array) => readModel({ name: 'model.glb', bytes, deriveTangents: false });
const pack = (bytes: Uint8Array, options?: PackOptions) =>
  packModel({ name: 'model.glb', bytes }, options);
const documentOf = (glb: Uint8Array): GltfDocument => readGlb(glb.slice().buffer).json;

/**
 * The furthest any corner of any triangle went, by what it is: `keepOrder` keeps the triangles in step, and
 * a triangle may begin at another of its corners.
 */
function moved(a: MeshData, b: MeshData): Record<string, number> {
  expect(b.indices.length).toBe(a.indices.length);
  const most: Record<string, number> = {};
  const at = (m: MeshData, name: 'positions', v: number, k: number): number =>
    m[name][v * 3 + k] as number;
  const away = (v: number, w: number): number =>
    Math.hypot(...[0, 1, 2].map((k) => at(a, 'positions', v, k) - at(b, 'positions', w, k)));
  for (let i = 0; i < a.indices.length; i += 3) {
    const from = [0, 1, 2].map((k) => a.indices[i + k] as number);
    const to = [0, 1, 2].map((k) => b.indices[i + k] as number);
    const by = (turn: number): number =>
      Math.max(...from.map((v, k) => away(v, to[(k + turn) % 3] as number)));
    const turn = [0, 1, 2].reduce((best, each) => (by(each) < by(best) ? each : best));
    from.forEach((v, k) => {
      const w = to[(k + turn) % 3] as number;
      const note = (name: string, far: number): void => {
        most[name] = Math.max(most[name] ?? 0, far);
      };
      for (let c = 0; c < 3; c++) {
        note('positions', Math.abs(at(a, 'positions', v, c) - at(b, 'positions', w, c)));
        note('colors', Math.abs((a.colors[v * 3 + c] as number) - (b.colors[w * 3 + c] as number)));
      }
      note('normals', angle(a.normals, v * 3, b.normals, w * 3));
      if (a.tangents !== undefined) {
        const other = b.tangents as Float32Array;
        note('tangents', angle(a.tangents, v * 4, other, w * 4));
        expect(other[w * 4 + 3]).toBe(a.tangents[v * 4 + 3]);
      }
      for (let c = 0; a.uvs !== undefined && c < 2; c++) {
        const other = (b.uvs as Float32Array)[w * 2 + c] as number;
        note('uvs', Math.abs((a.uvs[v * 2 + c] as number) - other));
      }
      for (let k = 0; a.weights !== undefined && a.joints !== undefined && k < 4; k++) {
        const held = (b.weights as Float32Array)[w * 4 + k] as number;
        note('weights', Math.abs((a.weights[v * 4 + k] as number) - held));
        const joint = held > 0 ? a.joints[v * 4 + k] : 0;
        expect((b.joints as Float32Array)[w * 4 + k]).toBe(joint);
      }
      const shapes = (a.morphTargetCount ?? 0) * 3;
      for (let c = 0; c < shapes; c++) {
        const other = (b.morphTargets as Float32Array)[w * shapes + c] as number;
        note(
          'shapes',
          Math.abs(((a.morphTargets as Float32Array)[v * shapes + c] as number) - other),
        );
      }
    });
  }
  return most;
}

function angle(a: Float32Array, i: number, b: Float32Array, j: number): number {
  const x = [0, 1, 2].map((k) => a[i + k] as number);
  const y = [0, 1, 2].map((k) => b[j + k] as number);
  /* By the chord, since a cosine this near to one has no digits left to say how near. */
  return 2 * Math.asin(Math.hypot(...x.map((v, k) => v - (y[k] as number))) / 2);
}

/**
 * A tube of skin: 60 rings of 40, the corners at its seam written twice alike, on three joints, two shapes of
 * which one moves a hand's breadth of it, a clip, and what no reader here looks at.
 */
function tube(): Uint8Array {
  const [rings, round] = [60, 40];
  const vertices = rings * (round + 1) + 3;
  const floats = (width: number): Float32Array => new Float32Array(vertices * width);
  const at = { POSITION: floats(3), NORMAL: floats(3), TANGENT: floats(4), TEXCOORD_0: floats(2) };
  const more = { TEXCOORD_1: floats(2), COLOR_0: floats(4), WEIGHTS_0: floats(4) };
  const joints = new Uint8Array(vertices * 4);
  const shapes = [floats(3), floats(3)] as const;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s <= round; s++) {
      const v = r * (round + 1) + s;
      /* The seam's two corners are one vertex here: same place, same coordinates. */
      const turn = ((s % round) / round) * Math.PI * 2;
      const up = r / (rings - 1);
      const wide = 0.2 + 0.05 * Math.sin(up * 9);
      at.POSITION.set([Math.cos(turn) * wide, up * 1.7, Math.sin(turn) * wide], v * 3);
      at.NORMAL.set([Math.cos(turn), 0, Math.sin(turn)], v * 3);
      at.TANGENT.set([-Math.sin(turn), 0, Math.cos(turn), s % round < 20 ? 1 : -1], v * 4);
      at.TEXCOORD_0.set([(s % round) / round, up * 3], v * 2);
      more.TEXCOORD_1.set([up, up], v * 2);
      more.COLOR_0.set([up, 0.03 + up * 0.01, 1 - up, 1], v * 4);
      joints.set([0, 1, 2, 2], v * 4);
      const [low, high] = [Math.max(0, 1 - up * 2), Math.max(0, up * 2 - 1)];
      more.WEIGHTS_0.set([low, 1 - low - high, high, 0], v * 4);
      if (r > 50) shapes[0].set([Math.cos(turn) * 0.01, 0, Math.sin(turn) * 0.02], v * 3);
      shapes[1].set([0, up * 0.1, 0], v * 3);
    }
  }
  const indices: number[] = [];
  for (let r = 0; r + 1 < rings; r++) {
    for (let s = 0; s < round; s++) {
      const a = r * (round + 1) + s;
      const b = a + round + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const order = scattered(indices);
  const times = Float32Array.from({ length: 30 }, (_, i) => i / 30);
  const turns = new Float32Array(120);
  const places = new Float32Array(90);
  for (let i = 0; i < 30; i++) {
    const half = Math.sin(i / 5) * 0.6;
    turns.set([0, 0, Math.sin(half), Math.cos(half)], i * 4);
    places.set([0, 0.85, 0], i * 3);
  }
  const bind = new Float32Array(48);
  [0, 1, 2].forEach((j) =>
    bind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -0.85 * j, 0, 1], j * 16),
  );

  const chunks: Uint8Array[] = [];
  const bufferViews: object[] = [];
  const accessors: object[] = [];
  let byteOffset = 0;
  const add = (
    values: Float32Array | Uint8Array | Uint16Array,
    type: string,
    width: number,
  ): number => {
    const bytes = new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
    const padded = new Uint8Array((bytes.length + 3) & ~3);
    padded.set(bytes);
    chunks.push(padded);
    bufferViews.push({ buffer: 0, byteOffset, byteLength: bytes.length });
    byteOffset += padded.length;
    const componentType =
      values instanceof Float32Array ? 5126 : values instanceof Uint16Array ? 5123 : 5121;
    const bufferView = bufferViews.length - 1;
    return accessors.push({ bufferView, componentType, count: values.length / width, type }) - 1;
  };
  const primitive = {
    attributes: {
      POSITION: add(at.POSITION, 'VEC3', 3),
      NORMAL: add(at.NORMAL, 'VEC3', 3),
      TANGENT: add(at.TANGENT, 'VEC4', 4),
      TEXCOORD_0: add(at.TEXCOORD_0, 'VEC2', 2),
      TEXCOORD_1: add(more.TEXCOORD_1, 'VEC2', 2),
      COLOR_0: add(more.COLOR_0, 'VEC4', 4),
      JOINTS_0: add(joints, 'VEC4', 4),
      WEIGHTS_0: add(more.WEIGHTS_0, 'VEC4', 4),
    },
    indices: add(Uint16Array.from(order), 'SCALAR', 1),
    material: 0,
    targets: shapes.map((moves) => ({
      POSITION: add(moves, 'VEC3', 3),
      NORMAL: add(moves, 'VEC3', 3),
    })),
  };
  const input = add(times, 'SCALAR', 1);
  const samplers = [
    { input, output: add(turns, 'VEC4', 4) },
    { input, output: add(places, 'VEC3', 3) },
  ];
  const document = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0, 1] }],
    nodes: [
      { mesh: 0, skin: 0 },
      { name: 'low', children: [2] },
      { name: 'middle', translation: [0, 0.85, 0], children: [3] },
      { name: 'high', translation: [0, 0.85, 0] },
    ],
    meshes: [{ name: 'tube', primitives: [primitive], extras: { targetNames: ['swell', 'rise'] } }],
    materials: [{ name: 'skin' }],
    skins: [{ joints: [1, 2, 3], inverseBindMatrices: add(bind, 'MAT4', 16) }],
    animations: [
      {
        name: 'sway',
        samplers,
        channels: [
          { sampler: 0, target: { node: 2, path: 'rotation' } },
          { sampler: 1, target: { node: 2, path: 'translation' } },
        ],
      },
    ],
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
  };
  return writeGlb(document, chunks);
}

/** Triangles in no order, so that putting them in one has something to do. */
function scattered(indices: readonly number[]): number[] {
  const triangles = indices.length / 3;
  return Array.from({ length: triangles }, (_, t) => (t * 1009) % triangles).flatMap((t) =>
    indices.slice(t * 3, t * 3 + 3),
  );
}

test('EVERYTHING A CHARACTER HAS COMES BACK WITHIN WHAT THE REPORT SAYS, each bound worked out from its bits', async () => {
  const source = tube();
  const { glb, report } = await pack(source, { keepOrder: true });
  const [before, after] = [await read(source), await read(glb)];
  const most = moved(before.meshes[0] as MeshData, after.meshes[0] as MeshData);

  /* 1.7 m counted in 2⁻¹⁵ m, so half of one; twelve bits a direction; and the filters' own arithmetic. */
  expect(report.within.position).toBe(2 ** -16);
  expect(most['positions']).toBeLessThanOrEqual(2 ** -16);
  expect(most['shapes']).toBeLessThanOrEqual(2 ** -16);
  expect(most['uvs']).toBeLessThanOrEqual(2 ** -16);
  expect(most['weights']).toBeLessThanOrEqual(2 ** -12);
  expect(most['colors']).toBeLessThanOrEqual(2 ** -13);
  expect(report.within.normal).toBeCloseTo(
    ((0.5 / 2047) * Math.sqrt(18) * 180) / Math.PI / 57.3,
    4,
  );
  expect(most['normals']).toBeLessThanOrEqual(directionError(12));
  expect(most['tangents']).toBeLessThanOrEqual(directionError(12));
  /* And none of them by so little that the bound says nothing. */
  expect(most['positions']).toBeGreaterThan(2 ** -18);
  expect(most['normals']).toBeGreaterThan(directionError(12) / 4);

  const weights = after.meshes[0]?.weights as Float32Array;
  for (let i = 0; i < weights.length; i += 4) {
    expect(weights.slice(i, i + 4).reduce((sum, one) => sum + one)).toBe(1);
  }
  expect(after.skins).toEqual(before.skins);
  expect(after.meshes[0]?.morphNames).toEqual(['swell', 'rise']);
  expect(after.materials).toEqual(before.materials);
});

test('A CLIP TURNS AS IT DID AND LASTS AS LONG, and a track that never changes is its first key and its last', async () => {
  const source = tube();
  const { glb, report } = await pack(source);
  const [before] = (await read(source)).clips ?? [];
  const [after] = (await read(glb)).clips ?? [];
  expect(after?.durationSec).toBe(before?.durationSec);
  const track = (clip: typeof before, path: string) => clip?.tracks.find((t) => t.path === path);
  const turns = [track(before, 'rotation'), track(after, 'rotation')] as const;
  expect(turns[1]?.times).toEqual(turns[0]?.times);
  let most = 0;
  turns[0]?.values.forEach((value, i) => {
    most = Math.max(most, Math.abs(value - (turns[1]?.values[i] as number)));
  });
  expect(report.within.rotation).toBe(rotationError(16));
  expect(most).toBeLessThanOrEqual(rotationError(16));
  const still = track(after, 'translation');
  expect([...(still?.times ?? [])]).toEqual([0, Math.fround(29 / 30)]);
  [...(still?.values ?? [])].forEach((value, i) => {
    expect(Math.abs(value - ([0, 0.85, 0][i % 3] as number))).toBeLessThanOrEqual(2 ** -19);
  });
});

test('TRIANGLES ARE PUT IN AN ORDER THAT SHADES FAR FEWER VERTICES, and every one of them is still there', async () => {
  const source = tube();
  const { glb, report } = await pack(source);
  const [part] = report.parts;
  expect(part?.shaded.before).toBeGreaterThan(2.5);
  expect(part?.shaded.after).toBeLessThan(0.85);
  const kept = (await read((await pack(source, { keepOrder: true })).glb)).meshes[0] as MeshData;
  const ordered = (await read(glb)).meshes[0] as MeshData;
  expect(shapes(ordered)).toEqual(shapes(kept));
});

/** Every triangle as the places of its corners, from its lowest, in an order of their own. */
function shapes(mesh: MeshData): string[] {
  const corner = (v: number): string => mesh.positions.slice(v * 3, v * 3 + 3).join();
  const all: string[] = [];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const three = [0, 1, 2].map((k) => corner(mesh.indices[i + k] as number));
    const first = three.indexOf([...three].sort()[0] as string);
    all.push([0, 1, 2].map((k) => three[(first + k) % 3]).join(' / '));
  }
  return all.sort();
}

test('CORNERS THAT ARE ONE VERTEX ARE JOINED, and what nothing reads is left out and said', async () => {
  const { glb, report } = await pack(tube(), { dropUnplaced: true });
  /* The seam was written twice and three vertices belong to no triangle. */
  expect(report.parts[0]?.vertices).toEqual({ before: 60 * 41 + 3, after: 60 * 40 });
  const primitive = documentOf(glb).meshes?.[0]?.primitives[0];
  expect(Object.keys(primitive?.attributes ?? {})).not.toContain('TEXCOORD_1');
  expect(primitive?.targets?.map((target) => Object.keys(target))).toEqual([
    ['POSITION'],
    ['POSITION'],
  ]);
  expect(report.left).toEqual([
    'TEXCOORD_1, which no picture is placed by',
    "shape keys' normals, which are not read",
  ]);
  const all = documentOf((await pack(tube(), { keepUnread: true })).glb).meshes?.[0]?.primitives[0];
  expect(Object.keys(all?.attributes ?? {})).toContain('TEXCOORD_1');
  expect(Object.keys(all?.targets?.[0] ?? {})).toContain('NORMAL');
});

test('A SECOND SET OF COORDINATES IS KEPT UNLESS SOMEBODY SAYS OTHERWISE: that is what baked light lies by', async () => {
  const { glb, report } = await pack(tube());
  expect(Object.keys(documentOf(glb).meshes?.[0]?.primitives[0]?.attributes ?? {})).toContain(
    'TEXCOORD_1',
  );
  expect(report.kept).toEqual([
    'TEXCOORD_1, which no picture is placed by: it may be for baked light',
  ]);
  expect(report.left.join()).not.toContain('TEXCOORD');
});

test('A SHAPE THAT MOVES A PART OF A MESH IS WRITTEN FOR THAT PART', async () => {
  const doc = documentOf((await pack(tube())).glb);
  const [swell, rise] = (doc.meshes?.[0]?.primitives[0]?.targets ?? []).map(
    (target) => doc.accessors?.[target['POSITION'] as number],
  );
  expect(swell?.sparse?.count).toBe(9 * 40);
  expect(rise?.sparse).toBeUndefined();
});

test('TWO MESHES CUT FROM ONE SURFACE STILL MEET, one of them in hundredths under a node that says so', async () => {
  const edge = Array.from({ length: 40 }, (_, i) => [
    Math.sin(i) * 0.3,
    i * 0.0431,
    Math.cos(i * 3),
  ]);
  const strip = (scale: number, side: number): number[] =>
    edge.flatMap(([x = 0, y = 0, z = 0]) => [x, y, z, x + side, y, z].map((v) => v * scale));
  const parts = [strip(1, 1), strip(100, -1)].map((all) => Float32Array.from(all));
  const faces = Array.from({ length: 78 }, (_, t) =>
    t % 2 ? [t, t + 2, t + 1] : [t, t + 1, t + 2],
  );
  const indices = Uint16Array.from(faces.flat());
  const size = (parts[0] as Float32Array).byteLength;
  const document = {
    asset: { version: '2.0' },
    scenes: [{ nodes: [0, 1] }],
    nodes: [{ mesh: 0 }, { mesh: 1, scale: [0.01, 0.01, 0.01] }],
    meshes: [0, 1].map((POSITION) => ({ primitives: [{ attributes: { POSITION }, indices: 2 }] })),
    accessors: [
      { bufferView: 0, componentType: 5126, count: 80, type: 'VEC3' },
      { bufferView: 1, componentType: 5126, count: 80, type: 'VEC3' },
      { bufferView: 2, componentType: 5123, count: indices.length, type: 'SCALAR' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: size },
      { buffer: 0, byteOffset: size, byteLength: size },
      { buffer: 0, byteOffset: size * 2, byteLength: indices.byteLength },
    ],
    buffers: [{ byteLength: size * 2 + indices.byteLength }],
  };
  const chunks = [...parts, indices].map((each) => new Uint8Array(each.buffer));
  const { glb, report } = await pack(writeGlb(document, chunks), { positionError: 0.001 });
  const [near, far] = (await read(glb)).meshes as [MeshData, MeshData];
  const places = (mesh: MeshData): number[][] =>
    Array.from({ length: mesh.positions.length / 3 }, (_, v) => [
      ...mesh.positions.slice(v * 3, v * 3 + 3),
    ]);
  expect(report.within.position).toBeLessThanOrEqual(0.001);
  for (const on of edge) {
    const away = [near, far].map((mesh) =>
      Math.min(
        ...places(mesh).map((at) => Math.max(...at.map((v, k) => Math.abs(v - (on[k] as number))))),
      ),
    );
    for (const each of away) expect(each).toBeLessThanOrEqual(report.within.position + 1e-6);
  }
});

test.each([
  'blend/rig.glb',
  'blend/shapes.glb',
  'blend/materials.glb',
  'blend/placed.glb',
  'gltf/rig-meshopt.glb',
  'gltf/shapes-draco.glb',
])(
  '%s COMES BACK WITHIN WHAT THE REPORT SAYS, in no more meshes, materials or clips than it had',
  async (name) => {
    const source = fixture(name);
    const { glb, report } = await pack(source, { keepOrder: true });
    const [before, after] = [await read(source), await read(glb)];
    expect(after.meshes.length).toBe(before.meshes.length);
    before.meshes.forEach((mesh, m) => {
      const most = moved(mesh, after.meshes[m] as MeshData);
      /* A float's own rounding, where a node's matrix stands between the step and the mesh. */
      expect(most['positions']).toBeLessThanOrEqual(report.within.position * Math.sqrt(3) + 1e-6);
      expect(most['normals']).toBeLessThanOrEqual(report.within.normal);
      expect(most['uvs'] ?? 0).toBeLessThanOrEqual(report.within.uv);
      expect(most['weights'] ?? 0).toBeLessThanOrEqual(report.within.weight);
      expect(most['shapes'] ?? 0).toBeLessThanOrEqual(report.within.position);
    });
    expect(after.materials).toEqual(before.materials);
    expect(after.textures?.map(({ name: one, bytes }) => [one, bytes])).toEqual(
      before.textures?.map(({ name: one, bytes }) => [one, bytes]),
    );
    expect(after.clips?.map(({ name: one, durationSec }) => [one, durationSec])).toEqual(
      before.clips?.map(({ name: one, durationSec }) => [one, durationSec]),
    );
  },
);

test('PACKED EXACTLY, IT IS THE SAME MODEL TO THE BIT', async () => {
  const source = tube();
  const { glb, report } = await pack(source, { exact: true });
  expect(await read(glb)).toEqual(await read(source));
  expect(report.within.position).toBe(0);
  expect(glb.length).toBeLessThan(source.length * 0.75);
});

test('A BLENDED MATERIAL KEEPS ITS TRIANGLES IN ORDER, since there the order is the picture', async () => {
  const { json, binary } = readGlb(tube().slice().buffer);
  const blended = { ...json, materials: [{ name: 'smoke', alphaMode: 'BLEND' }] };
  const { glb, report } = await pack(writeGlb({ ...blended }, [binary as Uint8Array]));
  expect(report.parts[0]?.shaded.after).toBeGreaterThan(2);
  const kept = await read((await pack(tube(), { keepOrder: true })).glb);
  expect((await read(glb)).meshes[0]?.positions).toEqual(kept.meshes[0]?.positions);
});

test('A PICTURE IS LEFT AS IT IS, OR IS WHAT THE HOST MADE OF IT, and one no material shows is left out', async () => {
  const source = fixture('blend/materials.glb');
  const seen: string[] = [];
  const small = Uint8Array.of(0xff, 0xd8, 0xff, 1);
  const { glb } = await packModel(
    { name: 'm.glb', bytes: source },
    {
      picture: (picture) => {
        seen.push(picture.name);
        return Promise.resolve(
          picture.name === 'albedo' ? { ...picture, mimeType: 'image/jpeg', bytes: small } : null,
        );
      },
    },
  );
  expect(seen).toContain('albedo');
  const image = documentOf(glb).images?.find(({ name }) => name === 'albedo');
  expect(image?.mimeType).toBe('image/jpeg');

  const { json, binary } = readGlb(source.slice().buffer);
  const bare = { ...json, materials: json.materials?.map(({ name }) => ({ name: name ?? '' })) };
  const without = await pack(writeGlb(bare, [binary as Uint8Array]));
  expect(documentOf(without.glb).images).toBeUndefined();
  expect(without.report.left).toContain('3 pictures no material shows');
});

test('A FILE THAT NAMES ITS DATA IN A WAY THIS DOES NOT KNOW IS REFUSED BY THAT NAME', async () => {
  const { json, binary } = readGlb(tube().slice().buffer);
  const odd = { ...json, extensionsUsed: ['EXT_mesh_gpu_instancing'] };
  await expect(pack(writeGlb(odd, [binary as Uint8Array]))).rejects.toThrow(
    /uses EXT_mesh_gpu_instancing/,
  );
  expect(exactJson(odd)).toContain('EXT_mesh_gpu_instancing');
});

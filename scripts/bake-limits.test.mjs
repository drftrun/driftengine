/**
 * A model's joints held to how far they go, through the real baker: what is refused, what is let by on purpose, and what the file says after.
 *
 * The model is a leg of three joints and one triangle, with a clip that folds its knee 30 degrees the wrong way and one that folds it right.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { promisify } from 'node:util';

const root = new URL('..', import.meta.url).pathname;
const folder = mkdtempSync(path.join(tmpdir(), 'bake-legs-'));
after(() => rmSync(folder, { recursive: true, force: true }));

/** A leg as a `.gltf`: a hip at 1, a knee at 0.5 and an ankle at 0, each its own bone's, `extras` on the nodes that are given any. */
function leg(extras = {}, weights = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]) {
  const binds = [1, 0.5, 0].flatMap((y) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -y, 0, 1]);
  const fold = (degrees) => {
    const half = (degrees * Math.PI) / 360;
    return [Math.sin(half), 0, 0, Math.cos(half)];
  };
  const parts = [
    new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    new Uint8Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
    new Float32Array(weights),
    new Float32Array(binds),
    new Float32Array([0, 0.5, 1]),
    new Float32Array([...fold(0), ...fold(-30), ...fold(0)]),
    new Float32Array([...fold(0), ...fold(110), ...fold(0)]),
  ].map((a) => Buffer.from(a.buffer));
  let at = 0;
  const views = parts.map((part) => {
    const view = { buffer: 0, byteOffset: at, byteLength: part.length };
    at += part.length;
    return view;
  });
  const [float, byte] = [5126, 5121];
  const node = (name, y, more = {}) => ({
    name,
    translation: [0, y, 0],
    ...(extras[name] === undefined ? {} : { extras: extras[name] }),
    ...more,
  });
  const clip = (name, output) => ({
    name,
    channels: [{ sampler: 0, target: { node: 2, path: 'rotation' } }],
    samplers: [{ input: 4, output }],
  });
  const uri = `data:application/octet-stream;base64,${Buffer.concat(parts).toString('base64')}`;
  return {
    asset: { version: '2.0' },
    scenes: [{ nodes: [0, 1] }],
    nodes: [
      {
        name: 'skin',
        mesh: 0,
        skin: 0,
        ...(extras.skin === undefined ? {} : { extras: extras.skin }),
      },
      node('hip', 1, { children: [2] }),
      node('knee', -0.5, { children: [3] }),
      node('ankle', -0.5),
    ],
    skins: [{ joints: [1, 2, 3], inverseBindMatrices: 3 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } }] }],
    animations: [clip('backwards', 5), clip('right', 6)],
    accessors: [
      { bufferView: 0, componentType: float, count: 3, type: 'VEC3' },
      { bufferView: 1, componentType: byte, count: 3, type: 'VEC4' },
      { bufferView: 2, componentType: float, count: 3, type: 'VEC4' },
      { bufferView: 3, componentType: float, count: 3, type: 'MAT4' },
      { bufferView: 4, componentType: float, count: 3, type: 'SCALAR' },
      { bufferView: 5, componentType: float, count: 3, type: 'VEC4' },
      { bufferView: 6, componentType: float, count: 3, type: 'VEC4' },
    ],
    bufferViews: views,
    buffers: [{ byteLength: at, uri }],
  };
}

const run = promisify(execFile);
let count = 0;
/** Bake it, and answer what was said, whether it was written, and the path it was written to. */
async function bake(model, rules) {
  const name = path.join(folder, `leg-${(count += 1)}`);
  writeFileSync(`${name}.gltf`, JSON.stringify(model));
  const args = [
    '--conditions=drift-source',
    '--import',
    'tsx',
    'packages/cli/src/main.ts',
    'bake',
    `${name}.gltf`,
    '-o',
    `${name}.drft`,
  ];
  if (rules !== undefined) {
    writeFileSync(`${name}.json`, JSON.stringify(rules));
    args.push('--limits', `${name}.json`);
  }
  const { stdout, stderr, code } = await run(process.execPath, args, { cwd: root }).then(
    (out) => ({ ...out, code: 0 }),
    (error) => error,
  );
  return {
    said: `${stdout}${stderr}`,
    code,
    file: `${name}.drft`,
    written: existsSync(`${name}.drft`),
  };
}
const has = (file, chunk) => readFileSync(file).includes(chunk);
const KNEE = { kind: 'hinge', axis: [1, 0, 0], from: -5, to: 150 };

test('a clip that bends a knee the wrong way stops the bake, and nothing is written', async () => {
  const { said, code, written } = await bake(leg(), { limits: { knee: KNEE } });
  assert.equal(code, 1);
  assert.equal(written, false);
  assert.match(said, /backwards: "knee" is 25 degrees past where it goes at frame 30 \(0\.50 s\)/);
  assert.doesNotMatch(said, /right: /);
});

test('it is written where the joint is free in that clip, with its limits in it', async () => {
  const rules = {
    limits: { knee: KNEE },
    free: { backwards: ['knee'] },
    follows: { ankle: { of: 'knee' } },
  };
  const { said, written, file } = await bake(leg(), rules);
  assert.equal(written, true, said);
  assert.ok(has(file, 'LIMT'));
});

test('a model that says so itself is told of what is past, and is baked', async () => {
  const { said, written, file } = await bake(leg({ knee: { drift_limit: KNEE } }));
  assert.equal(written, true, said);
  assert.match(said, /not what this body does: backwards: "knee"/);
  assert.ok(has(file, 'LIMT'));
});

test('one that says nothing is baked as it was before there was anything to say', async () => {
  const { said, written, file } = await bake(leg());
  assert.equal(written, true, said);
  assert.doesNotMatch(said, /limit/);
  assert.equal(has(file, 'LIMT'), false);
});

test('a part that says it is rigid and is held by two joints is refused, by where it is', async () => {
  const shared = leg({ skin: { drift_rigid: true } }, [1, 0, 0, 0, 1, 0, 0, 0, 0.6, 0.4, 0, 0]);
  const { said, code, written } = await bake(shared);
  assert.equal(code, 1);
  assert.equal(written, false);
  assert.match(said, /"skin" says it is rigid.*knee, hip/);
  const whole = await bake(leg({ skin: { drift_rigid: true } }));
  assert.equal(whole.written, true, whole.said);
});

/**
 * A trunk and one arm of boxes, each its own joint's, as a `.gltf`: a shoulder beside the trunk, an elbow and a hand under it, and a clip in which the
 * arm swings into the trunk and out again.
 */
function trunk() {
  const boxes = [
    [[0, 1.1, 0], [0.18, 0.4, 0.12], 0],
    [[0.26, 1.31, 0], [0.03, 0.13, 0.03], 1],
    [[0.26, 1.03, 0], [0.016, 0.13, 0.02], 2],
    [[0.26, 0.85, 0], [0.012, 0.05, 0.04], 3],
  ];
  const [positions, normals, joints, indices] = [[], [], [], []];
  const n = 8;
  for (const [middle, half, joint] of boxes)
    for (let axis = 0; axis < 3; axis += 1)
      for (const side of [-1, 1]) {
        const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
        const first = positions.length / 3;
        for (let i = 0; i <= n; i += 1)
          for (let j = 0; j <= n; j += 1) {
            const p = [...middle];
            p[axis] += side * half[axis];
            p[u] += half[u] * ((2 * i) / n - 1);
            p[v] += half[v] * ((2 * j) / n - 1);
            positions.push(...p);
            normals.push(...[0, 1, 2].map((k) => (k === axis ? side : 0)));
            joints.push(joint, 0, 0, 0);
          }
        for (let i = 0; i < n; i += 1)
          for (let j = 0; j < n; j += 1) {
            const a = first + i * (n + 1) + j;
            const [b, c, d] = [a + n + 1, a + n + 2, a + 1];
            indices.push(...(side > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
          }
      }
  const at = [
    [0, 1, 0],
    [0.26, 1.45, 0],
    [0.26, 1.17, 0],
    [0.26, 0.9, 0],
  ];
  const up = [-1, 0, 1, 2];
  const swing = (degrees) => [
    0,
    0,
    Math.sin((degrees * Math.PI) / 360),
    Math.cos((degrees * Math.PI) / 360),
  ];
  const count = positions.length / 3;
  const parts = [
    new Float32Array(positions),
    new Float32Array(normals),
    new Uint8Array(joints),
    new Float32Array(Array.from({ length: count }, () => [1, 0, 0, 0]).flat()),
    new Uint32Array(indices),
    new Float32Array(
      at.flatMap(([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]),
    ),
    new Float32Array([0, 0.5, 1]),
    new Float32Array([...swing(20), ...swing(-20), ...swing(20)]),
  ].map((a) => Buffer.from(a.buffer));
  let o = 0;
  const views = parts.map((part) => {
    const view = { buffer: 0, byteOffset: o, byteLength: part.length };
    o += part.length;
    return view;
  });
  const [float, byte, uint] = [5126, 5121, 5125];
  const accessor = (bufferView, componentType, type, many, more = {}) => ({
    bufferView,
    componentType,
    type,
    count: many,
    ...more,
  });
  const names = ['trunk', 'upper', 'lower', 'hand'];
  const uri = `data:application/octet-stream;base64,${Buffer.concat(parts).toString('base64')}`;
  return {
    asset: { version: '2.0' },
    scenes: [{ nodes: [0, 1] }],
    nodes: [
      { name: 'skin', mesh: 0, skin: 0 },
      ...names.map((name, j) => ({
        name,
        translation: at[j].map((x, k) => x - (at[up[j]]?.[k] ?? 0)),
        ...(j < 3 ? { children: [j + 2] } : {}),
      })),
    ],
    skins: [{ joints: [1, 2, 3, 4], inverseBindMatrices: 5 }],
    meshes: [
      {
        primitives: [
          { attributes: { POSITION: 0, NORMAL: 1, JOINTS_0: 2, WEIGHTS_0: 3 }, indices: 4 },
        ],
      },
    ],
    animations: [
      {
        name: 'swing',
        channels: [{ sampler: 0, target: { node: 2, path: 'rotation' } }],
        samplers: [{ input: 6, output: 7 }],
      },
    ],
    buffers: [{ byteLength: o, uri }],
    bufferViews: views,
    accessors: [
      accessor(0, float, 'VEC3', count, { min: [-0.3, 0, -0.2], max: [0.3, 2, 0.2] }),
      accessor(1, float, 'VEC3', count),
      accessor(2, byte, 'VEC4', count),
      accessor(3, float, 'VEC4', count),
      accessor(4, uint, 'SCALAR', indices.length),
      accessor(5, float, 'MAT4', 4),
      accessor(6, float, 'SCALAR', 3, { min: [0], max: [1] }),
      accessor(7, float, 'VEC4', 3),
    ],
  };
}
const HANDS = {
  arm: { root: 'upper', mid: 'lower', tip: 'hand', pole: [0, 0, -1], palm: [-1, 0, 0] },
};

test('A HAND THAT GOES INTO THE BODY STOPS THE BAKE, and one that is said to rest on it and does not', async () => {
  const inside = await bake(trunk(), { solid: true, hands: HANDS });
  assert.equal(inside.written, false);
  assert.match(inside.said, /swing: "(hand|lower)" is \d+ mm inside of "trunk" at frame \d+/);
  const rests = { swing: [{ hand: 'arm', on: ['trunk'], from: 0, to: 0.1 }] };
  const air = await bake(trunk(), { solid: true, hands: HANDS, rests, deep: 1 });
  assert.equal(air.written, false);
  assert.match(air.said, /said to rest on "trunk"/);
  const nobody = await bake(trunk(), {
    solid: true,
    hands: HANDS,
    rests: { swing: [{ ...rests.swing[0], hand: 'tail' }] },
  });
  assert.match(nobody.said, /"tail" is said to rest, and its hands are arm/);
});

test('OR IS PUT RIGHT, and the file has the body it was put right by and what rests on it', async () => {
  const rests = { swing: [{ hand: 'arm', on: ['trunk'], from: 0.45, to: 0.55 }] };
  const { said, written, file } = await bake(trunk(), {
    solid: true,
    hands: HANDS,
    rests,
    mend: true,
  });
  assert.equal(written, true, said);
  assert.ok(has(file, 'SOLD') && has(file, 'RSTS'));
  assert.doesNotMatch(said, /inside|rest on/);
});

/** Somebody of a dozen bones as a `.gltf`, with a triangle on their left forearm that it and their hand hold. */
function somebody() {
  const bones = [
    ['hips', -1, 0, 0.9, 0],
    ['chest', 0, 0, 0.3, 0],
    ['neck', 1, 0, 0.2, 0],
    ['head', 2, 0, 0.1, 0],
    ...[
      ['l', 1],
      ['r', -1],
    ].flatMap(([s, x], i) => [
      [`${s}Arm`, 1, 0.18 * x, 0.15, 0],
      [`${s}Fore`, 4 + i * 7, 0.05 * x, -0.25, 0],
      [`${s}Hand`, 5 + i * 7, 0.02 * x, -0.25, 0.02],
      [`${s}Thigh`, 0, 0.1 * x, -0.04, 0],
      [`${s}Shin`, 7 + i * 7, 0, -0.4, 0.02],
      [`${s}Foot`, 8 + i * 7, 0, -0.4, -0.02],
      [`${s}Toe`, 9 + i * 7, 0, -0.05, 0.12],
    ]),
  ];
  const at = [];
  for (const [, up, ...by] of bones) at.push(by.map((v, c) => v + (up < 0 ? 0 : at[up][c])));
  const [fore, hand] = [at[5], at[6]];
  const along = (t, x) => fore.map((v, c) => v + (hand[c] - v) * t + (c === 0 ? x : 0));
  const parts = [
    new Float32Array([...along(0.2, 0.04), ...along(0.5, -0.04), ...along(0.95, 0.04)]),
    new Uint8Array([5, 6, 0, 0, 5, 6, 0, 0, 5, 6, 0, 0]),
    new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 0.6, 0.4, 0, 0]),
    new Float32Array(
      at.flatMap(([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]),
    ),
  ].map((a) => Buffer.from(a.buffer));
  let from = 0;
  const views = parts.map((part) => {
    const view = { buffer: 0, byteOffset: from, byteLength: part.length };
    from += part.length;
    return view;
  });
  return {
    asset: { version: '2.0' },
    scenes: [{ nodes: [0, 1] }],
    nodes: [
      { name: 'skin', mesh: 0, skin: 0 },
      ...bones.map(([name, , ...translation], j) => {
        const children = bones.flatMap(([, up], k) => (up === j ? [k + 1] : []));
        return { name, translation, ...(children.length === 0 ? {} : { children }) };
      }),
    ],
    skins: [{ joints: bones.map((_, j) => j + 1), inverseBindMatrices: 3 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } }] }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' },
      { bufferView: 1, componentType: 5121, count: 3, type: 'VEC4' },
      { bufferView: 2, componentType: 5126, count: 3, type: 'VEC4' },
      { bufferView: 3, componentType: 5126, count: bones.length, type: 'MAT4' },
    ],
    bufferViews: views,
    buffers: [
      {
        byteLength: from,
        uri: `data:application/octet-stream;base64,${Buffer.concat(parts).toString('base64')}`,
      },
    ],
  };
}

test('ANYBODY IS GIVEN THE JOINTS THAT KEEP THEIR SKIN ITS SIZE where they are asked for, and nobody who did not ask', async () => {
  const side = (s) => ({
    upperArm: `${s}Arm`,
    forearm: `${s}Fore`,
    hand: `${s}Hand`,
    thigh: `${s}Thigh`,
    shin: `${s}Shin`,
    foot: `${s}Foot`,
    toe: `${s}Toe`,
  });
  const person = { neck: 'neck', head: 'head', left: side('l'), right: side('r') };
  const with_ = await bake(somebody(), { person, helpers: true });
  assert.equal(with_.code, 0, with_.said);
  assert.ok(has(with_.file, 'lFore.turned'));
  /* The right arm holds nothing of it. */
  assert.ok(!has(with_.file, 'rFore.turned'));
  const without = await bake(somebody(), { person });
  assert.equal(without.code, 0, without.said);
  assert.ok(!has(without.file, 'lFore.turned'));
  const nobody = await bake(somebody(), { helpers: true });
  assert.notEqual(nobody.code, 0);
  assert.match(nobody.said, /needs `person`/);
});

/**
 * The command a game's author types, end to end: a model in, a smaller one out, a picture made smaller, and
 * a wrong flag said. What packing does to a model is `packages/assets/src/pack`'s own tests'.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { encodePng } from '../packages/core/scripts/png.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const run = (...args) =>
  spawnSync('npx', ['tsx', '--conditions=drift-source', 'scripts/pack.mjs', ...args], {
    cwd: ROOT,
    encoding: 'utf8',
  });

/** A `.gltf` of a wavy sheet with its buffer and a picture beside it, which is how a download often comes. */
function sheet(dir) {
  const side = 60;
  const corners = side * side;
  const at = new Float32Array(corners * 3);
  const on = new Float32Array(corners * 2);
  const indices = [];
  for (let i = 0; i < corners; i += 1) {
    const [x, z] = [i % side, Math.trunc(i / side)];
    at.set([x / side, Math.sin(x / 7) * 0.1, z / side], i * 3);
    on.set([x / side, z / side], i * 2);
    if (x + 1 < side && z + 1 < side) {
      indices.push(i, i + side, i + 1, i + 1, i + side, i + side + 1);
    }
  }
  const faces = Uint16Array.from(indices);
  const parts = [at, on, faces].map((each) => Buffer.from(each.buffer));
  const views = [];
  let byteOffset = 0;
  for (const part of parts) {
    views.push({ buffer: 0, byteOffset, byteLength: part.length });
    byteOffset += part.length;
  }
  writeFileSync(path.join(dir, 'sheet.bin'), Buffer.concat(parts));
  writeFileSync(
    path.join(dir, 'cloth.png'),
    encodePng(64, 64, new Uint8Array(64 * 64 * 4).fill(200)),
  );
  const document = {
    asset: { version: '2.0' },
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [
      { primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, indices: 2, material: 0 }] },
    ],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
    textures: [{ source: 0 }],
    images: [{ uri: 'cloth.png' }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: corners, type: 'VEC3' },
      { bufferView: 1, componentType: 5126, count: corners, type: 'VEC2' },
      { bufferView: 2, componentType: 5123, count: faces.length, type: 'SCALAR' },
    ],
    bufferViews: views,
    buffers: [{ uri: 'sheet.bin', byteLength: byteOffset }],
  };
  writeFileSync(path.join(dir, 'sheet.gltf'), JSON.stringify(document));
  return byteOffset;
}

test('a model and the files beside it become one smaller file, its picture no wider than it was asked to be', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'pack-model-'));
  try {
    const before = sheet(dir);
    const out = path.join(dir, 'small.glb');
    const { status, stdout, stderr } = run(
      path.join(dir, 'sheet.gltf'),
      '-o',
      out,
      '--max-texture',
      '16',
    );
    assert.equal(status, 0, stderr);
    assert.match(stdout, /1 mesh, 6962 triangles/);
    const glb = readFileSync(out);
    assert.ok(glb.length < before / 2.5, `${glb.length} bytes of ${before}`);
    const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
    const picture = doc.bufferViews[doc.images[0].bufferView];
    const bytes = glb.subarray(28 + glb.readUInt32LE(12) + picture.byteOffset);
    assert.equal(bytes.readUInt32BE(16), 16);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a flag it does not have is refused by its name, and a file that is no model by its own', () => {
  const wrong = run('a.glb', '--smaller');
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /--smaller is not a flag/);
  const missing = run('nothing-here.glb');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /nothing-here\.glb: /);
});

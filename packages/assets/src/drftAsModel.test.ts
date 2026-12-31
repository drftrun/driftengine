import { expect, test } from 'vitest';
import { type DrftMaterial, type DrftSource, readDrft, writeDrft } from '@driftengine/drft';
import { drftAsModel } from './drftAsModel.ts';
import { DrftAside, answerDrft } from './drftAside.ts';
import type { AsideRequest, DrftThread } from './drftAside.ts';
import { drftToGlb } from './gltfExport.ts';
import { readModel } from './readModel.ts';

const material: DrftMaterial = {
  name: 'brick',
  color: [1, 1, 1],
  specular: 0.5,
  roughness: 0.75,
  emissive: 0,
  emissiveColor: [0, 0, 0],
  opacity: 1,
  albedo: 0,
  normalMap: -1,
  ormMap: -1,
  emissiveMap: -1,
  roughnessScale: 1,
  metallicScale: 1,
  occlusionStrength: 0,
  reflectivity: 0,
  cutout: 0,
};
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1,
  0, 0, 0, 1, 8, 6, 0, 0, 0,
]);
const LEVEL: DrftSource = {
  head: { name: 'wall', generator: 'test', unitScale: 1 },
  meshes: [
    {
      positions: new Float32Array([0, 0, 0, 2, 0, 0, 0, 2, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      colors: new Float32Array(9).fill(1),
      emissive: new Float32Array(3),
      uvs: new Float32Array([0, 0, 1, 0, 0, 1]),
      indices: new Uint32Array([0, 1, 2]),
    },
  ],
  materials: [material],
  textures: [{ name: 'brick.png', codec: 1, width: 1, height: 1, bytes: PNG }],
  nodes: [
    {
      name: 'wall',
      parent: -1,
      translation: [0, 0, 0],
      rotation: [0, 0, 0, 1],
      scale: [1, 1, 1],
      mesh: 0,
    },
  ],
  colliders: [new Float32Array([0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 1])],
};

test('A GAME THAT DRESSES ITS OWN MESHES CHANGES A FILE’S NAME AND NOTHING ELSE: a .drft reads as the .glb it was', async () => {
  const drft = writeDrft(LEVEL);
  const { glb } = drftToGlb(readDrft(drft));
  const [ours, theirs] = await Promise.all([
    readModel({ name: 'wall.drft', bytes: new Uint8Array(drft) }),
    readModel({ name: 'wall.glb', bytes: glb }),
  ]);
  for (const field of ['positions', 'normals', 'colors', 'uvs', 'indices'] as const)
    expect(ours.meshes[0]![field], field).toEqual(theirs.meshes[0]![field]);
  expect(ours.materials).toMatchObject([material]);
  expect(ours.materials?.[0]?.albedo).toBe(theirs.materials?.[0]?.albedo);
  expect(ours.textures?.[0]?.name).toBe(theirs.textures?.[0]?.name);
  expect([...ours.textures![0]!.bytes!]).toEqual([...theirs.textures![0]!.bytes!]);
  expect(ours.nodes?.map(({ name, mesh }) => [name, mesh])).toEqual(
    theirs.nodes?.map(({ name, mesh }) => [name, mesh]),
  );
  expect(ours.carried?.colliders).toEqual(theirs.carried?.colliders);
});

test('IT IS KNOWN BY WHAT IT IS, whatever it is called', async () => {
  const { meshes } = await readModel({
    name: 'level.glb',
    bytes: new Uint8Array(writeDrft(LEVEL)),
  });
  expect(meshes).toHaveLength(1);
});

test('A MODEL WITHOUT A SKELETON HAS EMPTY LISTS, from a .drft and from a .glb alike', async () => {
  const drft = writeDrft(LEVEL);
  const { glb } = drftToGlb(readDrft(drft));
  const other = await readModel({ name: 'wall.glb', bytes: glb });
  expect([other.skins, other.clips]).toEqual([[], []]);
  const model = drftAsModel(drft);
  expect([model.skins, model.clips]).toEqual([[], []]);
});

/** A thread as a page has one, in this one: what is sent is cloned, and what is given away is gone. */
class Thread implements DrftThread {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  isStopped = false;
  postMessage(request: AsideRequest, transfer: Transferable[]): void {
    const got = structuredClone(request, { transfer });
    setTimeout(() => {
      if (this.isStopped) return;
      const { reply, gives } = answerDrft(got);
      this.onmessage?.({ data: structuredClone(reply, { transfer: gives }) });
    });
  }
  terminate(): void {
    this.isStopped = true;
  }
}

test('A .drft IS READ ASIDE AS IT IS READ HERE, its bytes given away, and what cannot be read is refused in the same words', async () => {
  const aside = new DrftAside(() => new Thread());
  const bytes = writeDrft(LEVEL);
  const here = readDrft(bytes.slice(0));
  const nothing = new ArrayBuffer(64);
  const [asset, refused] = await Promise.all([
    aside.read(bytes),
    aside.read(nothing).catch((error: Error) => error),
  ]);
  expect(asset).toEqual(here);
  expect(bytes.byteLength).toBe(0);
  expect((refused as Error).message).toBe('drft: not a drft file — the magic does not match');
  const late = aside.read(writeDrft(LEVEL));
  aside.close();
  await expect(late).rejects.toThrow('was closed while');
  await expect(aside.read(writeDrft(LEVEL))).rejects.toThrow('was closed');
  /* Where no thread can be had it is read here. */
  const without = new DrftAside(() => {
    throw new Error('no Worker');
  });
  expect(await without.read(writeDrft(LEVEL))).toEqual(here);
});

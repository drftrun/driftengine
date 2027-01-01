import { expect, test, vi } from 'vitest';
import { placesOn, writeDrft } from '@driftengine/drft';
import type { DrftLightPage, DrftSource, MeshData } from '@driftengine/drft';
import type { LightmapOptions, LightmapPage, MeshInstances, RendererApi } from '@driftengine/core';
import { DrftLoader } from './drftLoader.ts';
import { LightPages } from './lightPages.ts';
import type { DrftLoaderOptions } from './drftLoader.ts';

/** A device that writes down what reached it, in its order. */
function device(): {
  renderer: RendererApi;
  meshes: MeshData[];
  order: string[];
  live: Set<unknown>;
  batches: MeshInstances[];
} {
  const meshes: MeshData[] = [];
  const order: string[] = [];
  const live = new Set<unknown>();
  const batches: MeshInstances[] = [];
  const made = (kind: string): { kind: string } => {
    const handle = { kind };
    live.add(handle);
    order.push(kind);
    return handle;
  };
  const gone = (handle: unknown): void => void live.delete(handle);
  const renderer = {
    createMesh: (mesh: MeshData) => (meshes.push(mesh), made('mesh')),
    joinMeshes: () => null,
    disposeMesh: gone,
    createSurfaceTexture: () => made('picture'),
    createLightmap: ({ width }: { width: number }) => made(`page ${width}`),
    disposeSurfaceTexture: gone,
    createInstanced: () => made('batch'),
    uploadInstanced: (_batch: unknown, data: MeshInstances) => void batches.push(data),
    disposeInstanced: gone,
  } as unknown as RendererApi;
  return { renderer, meshes, order, live, batches };
}

const square = (x: number): MeshData => ({
  positions: new Float32Array([x, 0, 0, x + 1, 0, 0, x + 1, 1, 0, x, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array(12).fill(1),
  emissive: new Float32Array(4),
  lightmapUvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
  indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
});
const page = (width: number): DrftLightPage => ({
  width,
  height: 4,
  irradiance: new Uint32Array(width * 4).fill(5),
  holds: ['sky', 'lamps'],
});
const bind = (
  mesh: number,
  of: number,
  region: readonly [number, number, number, number] = [1, 1, 0, 0],
) => ({ mesh, page: of, region, places: placesOn(square(mesh * 2)) });

async function loaded(source: DrftSource, options: DrftLoaderOptions = {}) {
  const at = device();
  const loader = new DrftLoader(at.renderer, options);
  await loader.consume(new Response(writeDrft(source)), { fit: 'none' });
  for (let frame = 0; frame < 24; frame++) loader.update(1 / 60);
  return { ...at, loader };
}

test('A MESH WAITS FOR ITS PAGE, and parts of one page are one draw with their places written in, never of two', async () => {
  const { loader, meshes, order } = await loaded({
    meshes: [square(0), square(2), square(4)],
    lightPages: [page(8), page(16)],
    lightBinds: [bind(0, 0, [0.5, 0.5, 0, 0]), bind(1, 0, [0.5, 0.5, 0.5, 0.25]), bind(2, 1)],
  });
  expect(order.indexOf('page 8')).toBeLessThan(order.indexOf('mesh'));
  expect(order.lastIndexOf('page 16')).toBeLessThan(order.lastIndexOf('mesh'));
  expect(loader.progress.phase).toBe('ready');
  expect(loader.parts.length).toBe(2);
  const [first, second] = loader.parts;
  expect(first?.light?.page).not.toBe(second?.light?.page);
  expect(first?.light?.model.holds).toEqual(['sky', 'lamps']);
  /* The two of the first page as one mesh: the second of them moved to its half. */
  const both = meshes.find(({ positions }) => positions.length === 24);
  expect([...(both?.lightmapUvs ?? [])]).toEqual([
    0, 0, 0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0.25, 1, 0.25, 1, 0.75, 0.5, 0.75,
  ]);
  expect(loader.lightBytes).toBe((8 + 16) * 4 * 8);
});

test('COPIES HAVE A PLACE EACH ON THE PAGE, or all the one of what they are copies of', async () => {
  const transforms = Float32Array.from({ length: 32 }, (_, i) =>
    i % 5 === 0 && i % 16 < 16 ? 1 : 0,
  );
  const source = (copies?: Float32Array): DrftSource => ({
    meshes: [square(0)],
    instances: [{ mesh: 0, transforms }],
    lightPages: [page(8)],
    lightBinds: [{ ...bind(0, 0), ...(copies === undefined ? {} : { copies }) }],
  });
  const own = new Float32Array([0.5, 1, 0, 0, 0.5, 1, 0.5, 0]);
  expect([...((await loaded(source(own))).batches[0]?.lightmapRegions ?? [])]).toEqual([...own]);
  expect([...((await loaded(source())).batches[0]?.lightmapRegions ?? [])]).toEqual([
    1, 1, 0, 0, 1, 1, 0, 0,
  ]);
});

test('EVERYTHING IS LET GO IN ONE CALL, pages and meshes for shadows alone too', async () => {
  const { loader, live } = await loaded({
    meshes: [square(0)],
    lightPages: [page(8)],
    lightBinds: [bind(0, 0)],
    shadows: [{ mesh: square(9) }, { mesh: square(12), thin: true }],
  });
  const cast = (sink: 'casters' | 'nearCasters', from = loader): number => {
    let count = 0;
    from[sink]({ mesh: () => void (count += 1) } as never);
    return count;
  };
  expect([cast('casters'), cast('nearCasters')]).toEqual([2, 3]);
  loader.dispose();
  expect(live.size).toBe(0);
});

test('A GAME MAY TAKE A PAGE ITSELF, or have them at half the size, and is told in the console where a mesh was moved since', async () => {
  const source: DrftSource = {
    meshes: [square(0)],
    lightPages: [page(8)],
    lightBinds: [bind(0, 0)],
  };
  const taken: number[] = [];
  const own = await loaded(source, { onLightmap: (_page, ordinal) => (taken.push(ordinal), true) });
  expect(taken).toEqual([0]);
  expect(own.loader.parts[0]?.light ?? null).toBeNull();
  expect(own.meshes[0]?.lightmapUvs).toBeUndefined();
  expect((await loaded(source, { halfLight: true })).order).toContain('page 4');
  const said = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  await loaded(source, { checkLight: true });
  expect(said).not.toHaveBeenCalled();
  await loaded({ ...source, meshes: [square(0.4)] }, { checkLight: true });
  expect(String(said.mock.calls[0]?.[0])).toMatch(/mesh 0 lies 0\.400 .*bake it again/);
  said.mockRestore();
});

test("A GAME'S OWN DATA AND THE LIGHT IN THE AIR ARE HANDED ON", async () => {
  const { loader } = await loaded({
    meshes: [square(0)],
    data: [{ name: 'grips', values: new Float32Array([1, 2, 3]) }],
    lightSamples: {
      positions: new Float32Array([1, 2, 3]),
      light: new Float32Array(27).fill(0.5),
      holds: ['sky'],
    },
  });
  expect(loader.data[0]?.name).toBe('grips');
  expect(loader.lightSamples?.light[0]).toBe(0.5);
});

test('A SECOND BAKE LIES OVER THE FIRST, page by page, as strong as the one object says, and what does not fit is said', async () => {
  const given: { second?: { irradiance: Uint32Array } }[] = [];
  const at = device();
  (at.renderer as unknown as { createLightmap(page: unknown): unknown }).createLightmap = (one) => (
    given.push(one as never),
    { kind: 'page' }
  );
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const lamps = { strength: 1 };
  const lampsOnly: DrftLightPage = {
    ...page(8),
    irradiance: new Uint32Array(32).fill(9),
    holds: ['lamps'],
  };
  const dark: DrftLightPage = { ...page(8), holds: ['sky'] };
  const light = new LightPages(at.renderer, {
    secondLight: { pages: [lampsOnly, page(4)], by: lamps },
  });
  light.bound([bind(0, 0), bind(1, 1)]);
  light.arrived(dark, 0);
  light.arrived(dark, 1);
  light.uploadNext();
  light.uploadNext();
  expect(given[0]?.second?.irradiance[0]).toBe(9);
  expect(light.of(0)?.model.second).toBe(lamps);
  /* A live lamp for whoever walks by is on no wall that has it from the second bake. */
  expect(light.of(0)?.model.holds).toEqual(['sky', 'lamps']);
  expect(light.of(1)?.model.holds).toEqual(['sky']);
  expect(light.bytes, 'twice as much where there are two').toBe(8 * 4 * 8 * 3);
  /* Another size is another bake: its places are not these. */
  expect(given[1]?.second).toBeUndefined();
  expect(light.of(1)?.model.second).toBeNull();
  expect(said.mock.calls.flat().join(' ')).toContain('page 1');
  said.mockRestore();
});

test('LAMPS THAT THE FILE SWITCHES BY THEMSELVES LIE OVER THEIR PAGE, each part as strong as its own group, and one without any reads its page alone', async () => {
  const given: { second?: { irradiance: Uint32Array } }[] = [];
  const at = device();
  (at.renderer as unknown as { createLightmap(page: unknown): unknown }).createLightmap = (one) => (
    given.push(one as never),
    { kind: 'page' }
  );
  const over: DrftLightPage = {
    ...page(8),
    irradiance: new Uint32Array(32).fill(9),
    holds: ['lamps'],
  };
  const own: DrftLightPage = { ...page(8), holds: ['sky'] };
  const shop = { strength: 0.5 };
  const light = new LightPages(at.renderer, { lightSwitches: { shop } });
  const second = (group: string) => ({ page: 0, group });
  light.bound([
    { ...bind(0, 1), second: second('shop') },
    { ...bind(1, 1), second: second('office') },
    bind(2, 1),
    { ...bind(3, 1), second: second('shop') },
  ]);
  light.arrived(over, 0);
  expect(light.isBusy, 'it goes with the page it lies over').toBe(false);
  light.arrived(own, 1);
  light.uploadNext();
  expect(given).toHaveLength(1);
  expect(given[0]?.second?.irradiance[0]).toBe(9);
  expect(light.of(0)?.model.second).toBe(shop);
  expect(light.of(1)?.model.second).toBe(light.switches.office);
  expect(light.switches.office).toEqual({ strength: 1 });
  expect(light.of(2)?.model.second).toBeNull();
  expect(light.of(0)?.model.holds).toEqual(['sky', 'lamps']);
  /* Those of one group join into one draw, and no others do. */
  expect(light.keyOf(0)).toBe(light.keyOf(3));
  expect(new Set([0, 1, 2].map((mesh) => light.keyOf(mesh))).size).toBe(3);
  expect(light.of(0)?.model).toBe(light.of(3)?.model);
  expect(light.bytes).toBe(8 * 4 * 16);
});

test('A PAGE AND A PICTURE THE CARD LOST COME OUT OF THE FILE ONCE MORE, made as they were, and only then is it read again', async () => {
  const words = (seed: number, count: number): Uint32Array =>
    Uint32Array.from({ length: count }, (_, i) => Math.imul(i + seed, 0x9e3779b1) >>> 5);
  const own = { ...page(8), irradiance: words(3, 32) };
  const file = new Uint8Array(
    writeDrft({
      meshes: [square(0)],
      lightPages: [page(16), own],
      lightBinds: [bind(0, 1)],
    }),
  );
  const asked: string[] = [];
  const fetchImpl = (_: string, init?: RequestInit): Promise<Response> => {
    const range = new Headers(init?.headers).get('range');
    asked.push(range ?? 'all of it');
    const [from, to] = (range?.slice(6).split('-') ?? [0, Infinity]).map(Number) as [
      number,
      number,
    ];
    return Promise.resolve(
      new Response(file.slice(from, to + 1), { status: range === null ? 200 : 206 }),
    );
  };
  const at = device();
  const made: { page: LightmapPage; again?: LightmapOptions['again'] }[] = [];
  const renderer = {
    ...at.renderer,
    createLightmap: (one: LightmapPage, options: LightmapOptions = {}) => {
      made.push({ page: one, again: options.again });
      return {};
    },
  } as unknown as RendererApi;
  const loader = new DrftLoader(renderer, { fetchImpl });
  await loader.load('/level.drft', { fit: 'none' });
  for (let frame = 0; frame < 24; frame++) loader.update(1 / 60);
  expect(asked).toEqual(['all of it']);
  const both = await Promise.all(made.map(({ again }) => again!()));
  expect(both.map(({ irradiance, direction }) => [irradiance, direction])).toEqual(
    made.map(({ page: { irradiance, direction } }) => [irradiance, direction]),
  );
  expect(both[1]!.irradiance).toEqual(own.irradiance);
  /* And bytes that came from nowhere have no way back, which is said by there being none. */
  made.length = 0;
  const other = new DrftLoader(renderer, {});
  await other.consume(new Response(file), { fit: 'none' });
  for (let frame = 0; frame < 24; frame++) other.update(1 / 60);
  expect(made.map(({ again }) => again)).toEqual([undefined, undefined]);
});

import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { BcWorker } from './bcLoad.ts';
import { packPicture, spreadColour } from './pictureAnswer.ts';
import type { PictureRequest } from './pictureAnswer.ts';
import { writeKtx2 } from './ktx2Write.ts';
import { SurfacePictures } from './surfacePictures.ts';

/** The first bytes of a PNG of a size, which is all that is read of one here. */
function png(width: number, height: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(bytes.buffer).setUint32(16, width);
  new DataView(bytes.buffer).setUint32(20, height);
  bytes.set([8, 6], 24);
  return bytes;
}
const SIZES: Record<string, number> = { 'wall.png': 2048, 'floor.png': 2048, 'sign.png': 256 };
const fetched: string[] = [];
const fetch = async (url: string): Promise<Response> => {
  fetched.push(url);
  const side = SIZES[url];
  if (side === undefined) return new Response('no', { status: 404 });
  return new Response(png(side, side), { headers: { 'content-type': 'image/png' } });
};

/** A card, and what is on it. */
function card(formats: readonly string[] = ['bc7', 'bc7-srgb']) {
  const on = new Map<object, { width: number; format: string }>();
  let full = (): void => {};
  let lost: (said: { texture: object; isPutBack: boolean }) => void = () => {};
  const note = (texture: object, source: { width: number; format?: string }): void =>
    void on.set(texture, { width: source.width, format: source.format ?? 'as it is' });
  const renderer = {
    compressedFormats: formats,
    createSurfaceTexture: (source: never) => {
      const texture = {};
      note(texture, source);
      return texture;
    },
    updateSurfaceTexture: note,
    disposeSurfaceTexture: (texture: object) => void on.delete(texture),
    onOutOfMemory: (listener: () => void) => void (full = listener),
    onPictureLost: (listener: typeof lost) => void (lost = listener),
  };
  const spoils = (texture: object, isPutBack = false): void => lost({ texture, isPutBack });
  return { on, renderer: renderer as never, runsOut: () => full(), spoils };
}
/** A worker that packs nothing and answers blocks of the right number. */
const worker = (seen: PictureRequest[] = []): BcWorker => {
  const one: BcWorker = {
    onmessage: null,
    terminate: () => {},
    postMessage: (request) => {
      const asked = request as unknown as PictureRequest;
      seen.push(asked);
      queueMicrotask(() =>
        one.onmessage?.({
          data: {
            id: asked.id,
            format: asked.packAs === 'bc7' ? 'bc7' : 'etc2-rgb8',
            levels: [new ArrayBuffer((asked.width * asked.height * 4) / 3)],
          },
        }),
      );
    },
  };
  return one;
};
const MB = 1024 * 1024;

beforeEach(() => {
  fetched.length = 0;
  vi.stubGlobal(
    'createImageBitmap',
    async (_: Blob, { resizeWidth, resizeHeight }: ImageBitmapOptions) => ({
      width: resizeWidth ?? 2048,
      height: resizeHeight ?? 2048,
      close: () => {},
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

test('EVERY PICTURE IS PACKED AND ALL OF THEM FIT: the largest gives way, one already there as well, and comes back when there is room', async () => {
  const { on, renderer } = card();
  const pictures = new SurfacePictures(renderer, { budget: 7.5 * MB, worker, fetch });
  const wall = await pictures.load('wall.png');
  expect([wall.width, on.get(wall.texture)?.format]).toEqual([2048, 'bc7']);
  const { texture } = wall;
  const [floor, sign] = await Promise.all([pictures.load('floor.png'), pictures.load('sign.png')]);
  await pictures.settled();
  /* Two of 5.33 MB and one of 0.08 in seven and a half: one of the two is halved. */
  expect([wall.width, floor.width, sign.width].sort((a, b) => a - b)).toEqual([256, 1024, 2048]);
  expect(pictures.bytes).toBeLessThan(7.5 * MB);
  expect(wall.texture).toBe(texture);
  pictures.release(wall);
  await pictures.settled();
  expect([floor.width, on.size]).toEqual([2048, 2]);
  pictures.dispose();
  expect(on.size).toBe(0);
});

test('a card with no more to give is given half of what it had, and goes on', async () => {
  const { renderer, runsOut } = card();
  const pictures = new SurfacePictures(renderer, { worker, fetch });
  const wall = await pictures.load('wall.png');
  runsOut();
  await pictures.settled();
  expect([wall.width, pictures.budget < 2.7 * MB]).toEqual([1024, true]);
});

test('A PICTURE THE CARD NO LONGER HAS IS MADE AGAIN, from what was kept of it and on the same texture', async () => {
  const { on, renderer, spoils } = card();
  const pictures = new SurfacePictures(renderer, { worker, fetch });
  const [wall, floor] = await Promise.all([pictures.load('wall.png'), pictures.load('floor.png')]);
  await pictures.settled();
  on.clear();
  spoils(wall.texture);
  await pictures.settled();
  expect([...on.keys()]).toEqual([wall.texture]);
  expect(on.get(wall.texture)).toEqual({ width: 2048, format: 'bc7' });
  spoils(floor.texture, true);
  await pictures.settled();
  expect(on.size).toBe(1);
  expect(fetched).toHaveLength(2);
});

test('one asked for twice is fetched once and is there until both have let go of it', async () => {
  const { on, renderer } = card();
  const pictures = new SurfacePictures(renderer, { worker, fetch });
  const [a, b] = await Promise.all([pictures.load('sign.png'), pictures.load('sign.png')]);
  expect([a === b, fetched.length]).toEqual([true, 1]);
  pictures.release(a);
  expect(on.size).toBe(1);
  pictures.release(b);
  expect(on.size).toBe(0);
});

test('a phone gets its own blocks, a card with none and a game with no worker the picture as it is, said once', async () => {
  const seen: PictureRequest[] = [];
  const phone = card(['etc2-rgb8', 'etc2-rgb8-srgb', 'etc2-rgba8', 'etc2-rgba8-srgb']);
  await new SurfacePictures(phone.renderer, { worker: () => worker(seen), fetch }).load(
    'sign.png',
    { colorSpace: 'srgb' },
  );
  expect([seen[0]?.packAs, seen[0]?.srgb]).toEqual(['etc2', true]);
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const plain = card();
  const pictures = new SurfacePictures(plain.renderer, { fetch, budget: 7 * MB });
  const wall = await pictures.load('wall.png');
  /* Four bytes a texel: 21 MB whole, 5.3 at half. */
  expect([wall.width, plain.on.get(wall.texture)?.format, wall.bytes]).toEqual([
    1024,
    'as it is',
    (1024 * 1024 * 16) / 3 + 2 / 3,
  ]);
  expect(said).toHaveBeenCalledTimes(1);
  said.mockRestore();
});

test('one that is not there is refused by its address and the reason, and the others are not kept from coming', async () => {
  const { renderer } = card();
  const pictures = new SurfacePictures(renderer, { worker, fetch });
  const [gone, sign] = await Promise.allSettled([
    pictures.load('gone.png'),
    pictures.load('sign.png'),
  ]);
  expect(String((gone as PromiseRejectedResult).reason)).toContain(
    'gone.png: the server answered 404',
  );
  expect(sign?.status).toBe('fulfilled');
  expect(pictures.progress).toEqual({ done: 1, asked: 1 });
});

test('`quick` is there with a small one at once, and whole when it is ready, behind the same handle', async () => {
  const { on, renderer } = card();
  const pictures = new SurfacePictures(renderer, { worker, fetch });
  const wall = await pictures.load('wall.png', { quick: true });
  const { texture, width } = wall;
  expect([width, on.get(texture)?.format]).toEqual([128, 'as it is']);
  await pictures.settled();
  expect([wall.texture === texture, wall.width, on.get(texture)?.format]).toEqual([
    true,
    2048,
    'bc7',
  ]);
});

test('ONE PACKED BEFOREHAND IS TAKEN AS IT IS, the desktop’s or the phone’s, its own halves where there is less room, and the picture itself where there is none', async () => {
  const levels = [64, 32, 16, 8, 4, 2, 1].map(
    (side) => new Uint8Array(Math.ceil(side / 4) ** 2 * 16),
  );
  const file = writeKtx2({ format: 'bc7', width: 64, height: 64, levels });
  const asked: string[] = [];
  const seen: PictureRequest[] = [];
  const from = async (url: string): Promise<Response> => {
    asked.push(url);
    return url === 'far/wall.desktop.ktx2?v=2'
      ? new Response(new Uint8Array(file))
      : await fetch(url.replace('far/', '').replace(/\?.*/, ''));
  };
  const { on, renderer } = card();
  const pictures = new SurfacePictures(renderer, { worker: () => worker(seen), fetch: from });
  const wall = await pictures.load('far/wall.png?v=2', { packed: true });
  expect([asked, seen.length, wall.width, on.get(wall.texture)?.format]).toEqual([
    ['far/wall.desktop.ktx2?v=2'],
    0,
    64,
    'bc7',
  ]);
  const floor = await pictures.load('far/floor.png', { packed: true });
  expect([asked.slice(1), seen.length, floor.width]).toEqual([
    ['far/floor.desktop.ktx2', 'far/floor.png'],
    1,
    2048,
  ]);
  pictures.release(floor);
  pictures.setBudget(100);
  await pictures.settled();
  expect(wall.width).toBe(64);
  const large = await pictures.load('far/wall.png?v=2', { packed: true, mostSide: 32 });
  expect([large.width, large.bytes]).toEqual([32, 1024 + 256 + 64 + 16 * 3]);
});

test('WHAT IS WHOLLY SEE-THROUGH TAKES THE COLOUR BESIDE IT, so a leaf made smaller has no dark edge', () => {
  const rgba = new Uint8Array(8 * 8 * 4);
  for (let y = 0; y < 8; y += 1) rgba.set([40, 160, 30, 255], (y * 8 + 3) * 4);
  spreadColour(rgba, 8, 8);
  expect([...rgba.subarray(0, 4)]).toEqual([40, 160, 30, 0]);
  expect([...rgba.subarray(63 * 4)]).toEqual([40, 160, 30, 0]);
  /* And it is packed with its alpha, where a whole one on a phone is not. */
  expect(packPicture(rgba, 8, 8, 'etc2', true).format).toBe('etc2-rgba8');
  expect(packPicture(new Uint8Array(64 * 4).fill(255), 8, 8, 'etc2', true).format).toBe(
    'etc2-rgb8',
  );
  expect(packPicture(rgba, 8, 8, 'bc7', true).levels.map((level) => level.length)).toEqual([
    64, 16, 16, 16,
  ]);
});

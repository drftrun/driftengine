import { expect, test } from 'vitest';
import type { DrftLightPage } from './drftLightPage.ts';
import { pickDrft } from './drftPick.ts';
import { readDrft } from './drftRead.ts';
import { writeDrft } from './drftWrite.ts';

const MESH = {
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array(9),
  emissive: new Float32Array(3),
  indices: new Uint32Array([0, 1, 2]),
};
/** Noise, or a page is packed to nothing and the file is over before it began. */
const noise = (seed: number, count: number): Uint32Array =>
  Uint32Array.from({ length: count }, (_, i) => Math.imul(i * 31 + seed, 0x9e3779b1) >>> 5);
const page = (seed: number): DrftLightPage => ({
  width: 64,
  height: 64,
  irradiance: noise(seed, 64 * 64),
  direction: Uint8Array.from(noise(seed + 7, 64 * 64 * 4)),
  holds: ['bounce'],
});
const picture = (name: string, byte: number) => ({
  name,
  codec: 1,
  width: 8,
  height: 8,
  bytes: new Uint8Array(3000).fill(byte),
});
const FILE = new Uint8Array(
  writeDrft({
    meshes: [MESH],
    lightPages: [page(1), page(2), page(4)],
    textures: [picture('a', 7), picture('b', 9)] as never,
  }),
);
/** A server that answers with a stretch, or with all of it a few hundred bytes at a time; and what it sent. */
function server(hasStretches: boolean, file = FILE) {
  const sent = { bytes: 0, times: 0 };
  const ask = (from: number, to: number): Promise<Response> => {
    sent.times += 1;
    if (hasStretches) {
      const some = file.slice(from, to + 1);
      sent.bytes += some.length;
      return Promise.resolve(new Response(some, { status: 206 }));
    }
    let at = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(stream) {
        if (at >= file.length) return stream.close();
        const some = file.slice(at, (at += 700));
        sent.bytes += some.length;
        stream.enqueue(some);
      },
    });
    return Promise.resolve(new Response(body));
  };
  return { ask, sent };
}

test.each([
  ['a server that answers with a stretch', true],
  ['one that always sends all of it', false],
])(
  'ONE PAGE OF LIGHT AND ONE PICTURE COME OUT AS THEY DID WITH THE WHOLE FILE, from %s',
  async (_, has) => {
    const whole = readDrft(FILE.buffer);
    const { ask } = server(has);
    const got = await pickDrft(ask, { lightPages: [1], textures: [1] }, FILE.length);
    expect([...got.lightPages.keys(), ...got.textures.keys()]).toEqual([1, 1]);
    expect(got.lightPages.get(1)!.irradiance).toEqual(whole.lightPages[1]!.irradiance);
    expect(got.lightPages.get(1)!.direction).toEqual(whole.lightPages[1]!.direction);
    expect(got.textures.get(1)!.bytes).toEqual(whole.textures[1]!.bytes);
  },
);

test('NO MORE IS SENT THAN HAS TO BE: it leaves when the last is there', async () => {
  const { ask, sent } = server(false);
  await pickDrft(ask, { lightPages: [0] });
  expect(sent.bytes).toBeLessThan(FILE.length / 2);
});

test('A FILE THAT IS ANOTHER ONE NOW is refused, and so is a page in its place', async () => {
  const { ask } = server(true);
  await expect(pickDrft(ask, { lightPages: [0] }, FILE.length - 4)).rejects.toThrow('another one');
  await expect(
    pickDrft(() => Promise.resolve(new Response('<html>')), { lightPages: [0] }),
  ).rejects.toThrow();
  await expect(
    pickDrft(() => Promise.resolve(new Response('', { status: 404 })), { lightPages: [0] }),
  ).rejects.toThrow('404');
});

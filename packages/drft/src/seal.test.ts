import { describe, expect, it } from 'vitest';
import {
  DrftStream,
  SealedError,
  Unsealer,
  gameKey,
  isSealed,
  keysFromDate,
  keysFromServer,
  keysInBuild,
  newGameKey,
  openDrft,
  openFile,
  opened,
  readDrft,
  resealed,
  sealDrft,
  sealFile,
  writeDrft,
} from './index.ts';
import type { KeySource } from './index.ts';

/** Two meshes and a word of the game's own, so that there are blocks to change places. */
function file(): ArrayBuffer {
  const mesh = (at: number) => ({
    positions: new Float32Array([at, 0, 0, at + 1, 0, 0, at, 1, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(9).fill(0.5),
    emissive: new Float32Array(3),
    indices: new Uint32Array([0, 1, 2]),
  });
  return writeDrft({
    meshes: [mesh(0), mesh(5)],
    data: [{ name: 'word', values: 'behind the third stone' }],
  });
}
const TEXT = newGameKey();
const OTHER = newGameKey();
const keys = keysInBuild({ chapter: TEXT });
const seal = async (id = 'chapter', key = TEXT) => ({
  key: await gameKey(key),
  id,
  owner: 'Somebody',
  licence: 'All rights reserved',
});
const stateOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
  } catch (error) {
    if (error instanceof SealedError) return error.state;
    throw error;
  }
  return 'opened';
};
const shows = (bytes: ArrayBuffer | Uint8Array, word: string): boolean =>
  new TextDecoder('latin1').decode(bytes as ArrayBuffer).includes(word);

const same = (a: Uint8Array, b: Uint8Array): boolean =>
  a.length === b.length && a.every((byte, i) => byte === b[i]);

describe('a sealed file', () => {
  it('OPENS TO THE FILE IT WAS WITH ITS KEY, and shows nothing without: only its blocks, whose it is and which key', async () => {
    const open = file();
    const sealed = await sealDrft(open, await seal());
    expect(shows(open, 'third stone')).toBe(true);
    expect(shows(sealed, 'third stone')).toBe(false);
    for (const said of ['MESH', 'chapter', 'Somebody', 'All rights reserved'])
      expect(shows(sealed, said), said).toBe(true);
    expect(isSealed(sealed)).toBe(true);
    expect(isSealed(open)).toBe(false);
    expect(new Uint8Array(await openDrft(sealed, keys))).toEqual(new Uint8Array(open));
    expect(await openDrft(open, keys)).toBe(open);
    /* Nothing of it is the same twice, though the file and the key are. */
    expect(new Uint8Array(await sealDrft(open, await seal()))).not.toEqual(new Uint8Array(sealed));
  });

  it('SAYS WHY IT DID NOT OPEN: no key, another key, or bytes that are not the ones that were sealed', async () => {
    const sealed = await sealDrft(file(), await seal());
    expect(() => readDrft(sealed)).toThrow(/sealed/);
    expect(await stateOf(openDrft(sealed, () => Promise.resolve(null)))).toBe('no key');
    expect(await stateOf(openDrft(sealed, keysInBuild({ chapter: OTHER })))).toBe('wrong key');
    const last = new Uint8Array(sealed.slice(0));
    const [at] = [last.length - 9];
    last[at] = (last[at] as number) ^ 1;
    expect(await stateOf(openDrft(last.buffer, keys))).toBe('changed');
    /* Somebody else's name on it is a change too. */
    const name = new Uint8Array(sealed.slice(0));
    const from = new TextDecoder('latin1').decode(name).indexOf('Somebody');
    name[from] = 'X'.charCodeAt(0);
    expect(await stateOf(openDrft(name.buffer, keys))).toBe('wrong key');
  });

  it('DOES NOT OPEN WITH A BLOCK MOVED, LEFT OUT OR PUT IN OPEN: each is tied to its place', async () => {
    const sealed = await sealDrft(file(), await seal());
    const view = new DataView(sealed);
    const count = view.getUint32(12, true);
    const meshes = Array.from({ length: count }, (_, i) => 32 + i * 16).filter((entry) =>
      shows(sealed.slice(entry, entry + 4), 'MESH'),
    );
    expect(meshes.length).toBe(2);
    const moved = sealed.slice(0);
    const [a, b] = meshes.map((entry) => view.getUint32(entry + 4, true)) as [number, number];
    new DataView(moved).setUint32((meshes[0] as number) + 4, b, true);
    new DataView(moved).setUint32((meshes[1] as number) + 4, a, true);
    expect(await stateOf(openDrft(moved, keys))).toBe('changed');
    const open = sealed.slice(0);
    new DataView(open).setUint16((meshes[0] as number) + 12, 1, true);
    expect(await stateOf(openDrft(open, keys))).toBe('changed');
  });

  it('OPENS AS IT ARRIVES, in pieces of any length, and an open file passes through the same way', async () => {
    const open = file();
    for (const given of [open, await sealDrft(open, await seal())])
      for (const piece of [1, 37, 4096]) {
        const unsealer = new Unsealer(keys);
        const names: string[] = [];
        const stream = new DrftStream({
          onMesh: (_mesh, ordinal) => names.push(`mesh ${ordinal}`),
          onData: ({ values }) => names.push(String(values)),
        });
        for (let at = 0; at < given.byteLength; at += piece) {
          const part = await unsealer.push(new Uint8Array(given.slice(at, at + piece)));
          if (part !== null) stream.push(part);
        }
        expect(names).toEqual(['behind the third stone', 'mesh 0', 'mesh 1']);
      }
  });

  it('OPENS BEHIND A RESPONSE, for whatever reads one, and one that breaks off is an error and no shorter file', async () => {
    const open = new Uint8Array(file());
    const sealed = new Uint8Array(await sealDrft(file(), await seal()));
    const over = async (bytes: Uint8Array): Promise<Uint8Array> => {
      const answer = opened(
        new Response(bytes.slice(), { headers: { 'content-length': `${bytes.length}` } }),
        keys,
      );
      expect(answer.headers.get('content-length')).toBeNull();
      return new Uint8Array(await answer.arrayBuffer());
    };
    expect(same(await over(sealed), open)).toBe(true);
    expect(same(await over(open), open)).toBe(true);
    await expect(over(sealed.slice(0, -40))).rejects.toThrow(/ends before its blocks do/);
  });

  it('CHANGES ITS KEY WITHOUT BEING SEALED AGAIN, for a .drft and for any other file', async () => {
    const both: KeySource = (id) => keysInBuild({ chapter: TEXT, second: OTHER })(id);
    const sealed = new Uint8Array(await sealDrft(file(), await seal()));
    const again = await resealed(sealed, both, await seal('second', OTHER));
    expect(await stateOf(openDrft(again.slice().buffer, keys))).toBe('no key');
    expect(new Uint8Array(await openDrft(again.slice().buffer, both))).toEqual(
      new Uint8Array(file()),
    );
    expect(again.slice(-300)).toEqual(sealed.slice(-300));
    for (const length of [0, 5, 256 * 1024, 600_000]) {
      const bytes = Uint8Array.from({ length }, (_, i) => i * 7);
      const hidden = await sealFile(bytes, await seal());
      expect(same(await openFile(hidden, keys), bytes), String(length)).toBe(true);
      expect(
        await openFile(await resealed(hidden, both, await seal('second', OTHER)), both),
      ).toEqual(bytes);
      const cut = hidden.slice(0, -1);
      expect(await stateOf(openFile(cut, keys))).toBe('changed');
    }
    expect(await openFile(Uint8Array.of(1, 2, 3), keys)).toEqual(Uint8Array.of(1, 2, 3));
  });
});

describe('where a key comes from', () => {
  it('ASKS A SERVER ONCE, takes a refusal for "not for you" and asks again after a line that was down', async () => {
    const asked: string[] = [];
    let answers: (Response | Error)[] = [];
    const source = keysFromServer('/keys/', (url) => {
      asked.push(url);
      const answer = answers.shift() as Response | Error;
      return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
    });
    answers = [new Error('down'), new Response('', { status: 403 }), new Response(TEXT)];
    await expect(source('a b')).rejects.toThrow('down');
    expect(await source('a b')).toBeNull();
    const key = await source('a b');
    expect(await source('a b')).toBe(key);
    expect(asked).toEqual(['/keys/a%20b', '/keys/a%20b', '/keys/a%20b']);
  });

  it('GIVES NONE BEFORE ITS DAY, and refuses a text that is no key', async () => {
    let now = new Date('2027-01-01');
    const source = keysFromDate(new Date('2027-02-01'), () => now, keys);
    expect(await source('chapter')).toBeNull();
    now = new Date('2027-02-01');
    expect(await source('chapter')).not.toBeNull();
    await expect(gameKey('short')).rejects.toThrow(/32 bytes/);
  });
});

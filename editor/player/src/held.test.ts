import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Held } from './held.ts';
import type { Place } from './held.ts';

/** A browser that lets a page hold `most` bytes as Blobs and not one more, as Chrome does on a phone off the record. */
class Browser {
  held = 0;
  waited: number[] = [];
  asked: string[] = [];
  readonly folder = new Map<string, Blob>();
  readonly files = new Map<string, string>();
  /** What the first times a file is asked for give instead of it. */
  readonly trouble = new Map<string, (number | 'dropped')[]>();

  constructor(
    readonly most = Infinity,
    readonly hasFolder = true,
  ) {}

  get = async (path: string): Promise<Response> => {
    this.asked.push(path);
    const wrong = this.trouble.get(path)?.shift();
    if (wrong === 'dropped') throw new TypeError('Failed to fetch');
    const text = this.files.get(path);
    if (wrong !== undefined || text === undefined)
      return new Response(null, { status: wrong ?? 404 });
    return new Response(text, { headers: { 'content-type': 'image/webp' } });
  };

  /** Bytes as a Blob, for as many as there may be. */
  pack = async (parts: BlobPart[], type: string): Promise<Blob> => {
    const blob = new Blob(parts, { type });
    if (this.held + blob.size > this.most) throw new TypeError('Failed to fetch');
    this.held += blob.size;
    return blob;
  };

  place = async (): Promise<Place | null> =>
    this.hasFolder
      ? async (name, what) => {
          const kept = new Blob([what]);
          this.folder.set(name, kept);
          return kept;
        }
      : null;

  /** What a page asks before it holds anything, and what it was asked for. */
  room = async (size: number): Promise<boolean> => {
    this.roomFor.push(size);
    return size <= this.most;
  };
  roomFor: number[] = [];

  hold(): Held {
    return new Held({
      get: this.get,
      pack: this.pack,
      place: this.place,
      room: this.room,
      wait: async (ms) => void this.waited.push(ms),
    });
  }
}

const text = async (held: Held, path: string): Promise<string | null> =>
  (await (await held.read(path))?.text()) ?? null;

describe('the files of a game while it is played', () => {
  it('A PAGE THAT MAY HOLD LITTLE HAS ALL OF THEM, those it held before it was refused and those after', async () => {
    const browser = new Browser(10);
    for (const name of ['a', 'b', 'c', 'd', 'e']) browser.files.set(name, name.repeat(4));
    const held = browser.hold();
    await Promise.all([...browser.files.keys()].map((path) => held.load(path)));
    for (const name of browser.files.keys()) expect(await text(held, name)).toBe(name.repeat(4));
    expect((await held.read('e'))?.type).toBe('image/webp');
    /* None is left where there was so little room: a game makes Blobs of its own. */
    expect(browser.folder.size).toBe(5);
  });

  it('AND WHERE THERE WILL BE NO ROOM FOR THEM NONE OF IT IS USED, so that the game has it: its own code comes as a Blob', async () => {
    const browser = new Browser(20 * 1048576);
    for (const name of ['a', 'b', 'c']) browser.files.set(name, name.repeat(4));
    const held = browser.hold();
    held.expect(19 * 1048576);
    await Promise.all(['a', 'b', 'c'].map((path) => held.load(path)));
    expect([browser.held, browser.folder.size]).toEqual([0, 3]);
    expect(await text(held, 'c')).toBe('cccc');
    /* Asked for with room to spare, and only where there is enough of them to wonder. */
    expect(browser.roomFor).toEqual([35 * 1048576]);
    const small = browser.hold();
    small.expect(3 * 1048576);
    await small.load('a');
    expect([browser.held, browser.roomFor.length]).toEqual([4, 1]);
  });

  it('and where there is no folder either, they are held as bytes and are a Blob when they are read', async () => {
    const browser = new Browser(4, false);
    browser.files.set('a', 'aaaa');
    browser.files.set('b', 'bbbb');
    const held = browser.hold();
    await held.load('a');
    await held.load('b');
    expect([await text(held, 'a'), await text(held, 'b')]).toEqual(['aaaa', 'bbbb']);
    expect((await held.read('b'))?.type).toBe('image/webp');
  });

  it('a browser with room keeps them itself, and nothing is written', async () => {
    const browser = new Browser();
    browser.files.set('a', 'aaaa');
    const held = browser.hold();
    await held.load('a');
    expect([await text(held, 'a'), browser.folder.size, browser.asked]).toEqual(['aaaa', 0, ['a']]);
  });

  it('ONE THAT DID NOT ARRIVE IS ASKED FOR AGAIN, after a while and then a longer one', async () => {
    const browser = new Browser();
    browser.files.set('a', 'aaaa');
    browser.trouble.set('a', ['dropped', 503, 'dropped']);
    const held = browser.hold();
    await held.load('a');
    expect(await text(held, 'a')).toBe('aaaa');
    expect(browser.waited).toEqual([400, 1500, 4000]);
  });

  it('and says which it was where it never does', async () => {
    const browser = new Browser();
    browser.files.set('assets/hall.bin', 'aaaa');
    browser.trouble.set('assets/hall.bin', [503, 503, 503, 503]);
    await expect(browser.hold().load('assets/hall.bin')).rejects.toThrow(
      'assets/hall.bin did not load (503).',
    );
    browser.trouble.set('assets/hall.bin', ['dropped', 'dropped', 'dropped', 'dropped']);
    await expect(browser.hold().load('assets/hall.bin')).rejects.toThrow(
      'assets/hall.bin did not load. The connection may have dropped.',
    );
  });

  it('one that is not there is none, and is asked for once', async () => {
    const browser = new Browser();
    const held = browser.hold();
    await held.load('gone');
    expect([await held.read('gone'), browser.asked, browser.waited]).toEqual([null, ['gone'], []]);
  });
});

/** A line that brings some of a file and then nothing, and does not say so: a phone that goes from wifi to a mast. */
describe('a line that goes quiet', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const line = (answers: readonly ((signal: AbortSignal) => Promise<Response>)[]) => {
    const asked: AbortSignal[] = [];
    const held = new Held({
      get: (_path, signal) => {
        asked.push(signal);
        return (answers[asked.length - 1] ?? answers.at(-1)!)(signal);
      },
      pack: async (parts, type) => new Blob(parts, { type }),
      place: async () => null,
      room: async () => true,
      wait: (ms) => new Promise((done) => setTimeout(done, ms)),
    });
    return { held, asked };
  };
  /** `pieces` of ten bytes, `every` so many milliseconds, and then the end or nothing any more. */
  const brings = (pieces: number, every: number, ends: boolean) => async (): Promise<Response> =>
    new Response(
      new ReadableStream<Uint8Array>({
        async start(to) {
          for (let k = 0; k < pieces; k += 1) {
            await new Promise((done) => setTimeout(done, every));
            to.enqueue(new Uint8Array(10).fill(k));
          }
          if (ends) to.close();
        },
      }),
    );
  const nothing = (): Promise<Response> => new Promise(() => undefined);

  it('IS GIVEN UP ON AND ASKED AGAIN, where a page waited for ever: in the middle of a file, and before it began', async () => {
    const { held, asked } = line([brings(3, 100, false), nothing, brings(4, 100, true)]);
    const came: number[] = [];
    let isHere = false;
    void held.load('hall.bin', (bytes) => came.push(bytes)).then(() => (isHere = true));
    await vi.advanceTimersByTimeAsync(19_000);
    expect([asked.length, isHere]).toEqual([1, false]);
    await vi.advanceTimersByTimeAsync(45_000);
    expect([asked.length, isHere]).toEqual([3, true]);
    /* Those two are let go of, so that the browser takes another line. */
    expect(asked.map((one) => one.aborted)).toEqual([true, true, false]);
    /* What came of it is said as it comes, and begins again with it. */
    expect(came).toEqual([10, 20, 30, 0, 0, 10, 20, 30, 40]);
    expect((await held.read('hall.bin'))?.size).toBe(40);
  });

  it('AND A SLOW ONE IS WAITED FOR, however long it takes, as long as something comes', async () => {
    const { held, asked } = line([brings(30, 15_000, true)]);
    let isHere = false;
    void held.load('hall.bin').then(() => (isHere = true));
    await vi.advanceTimersByTimeAsync(440_000);
    expect(isHere).toBe(false);
    await vi.advanceTimersByTimeAsync(20_000);
    expect([asked.length, isHere]).toEqual([1, true]);
  });

  it('and one that stays quiet is said to be lost, after as many tries as any other', async () => {
    const { held, asked } = line([nothing]);
    let wrong = '';
    void held.load('hall.bin').catch((error: Error) => (wrong = error.message));
    await vi.advanceTimersByTimeAsync(100_000);
    expect(asked.length).toBe(4);
    expect(wrong).toBe('hall.bin did not load. The connection may have dropped.');
  });
});

/** A file of a hundred bytes on a host that hands out the rest of one, over a line that brings so many bytes each time and then nothing. */
describe('a file that was half here', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const WHOLE = Uint8Array.from({ length: 100 }, (_, k) => k);
  const host = (
    each: number,
    told: { mark?: string; hasParts?: boolean; changes?: number } = {},
  ) => {
    const { mark = '"one"', hasParts = true, changes = Infinity } = told;
    const asked: (string | undefined)[] = [];
    const held = new Held({
      get: async (_path, _signal, rest) => {
        asked.push(rest?.['range']);
        const now = asked.length > changes ? '"two"' : mark;
        const from =
          hasParts && rest?.['if-range'] === now ? Number(/\d+/.exec(rest['range']!)![0]) : 0;
        return new Response(
          new ReadableStream<Uint8Array>({
            start(to) {
              const end = Math.min(100, from + each);
              for (let k = from; k < end; k += 5) to.enqueue(WHOLE.slice(k, Math.min(end, k + 5)));
              if (end === 100) to.close();
            },
          }),
          {
            status: from > 0 ? 206 : 200,
            headers: {
              ...(mark === '' ? {} : { etag: now }),
              ...(from > 0 ? { 'content-range': `bytes ${from}-99/100` } : {}),
            },
          },
        );
      },
      pack: async (parts, type) => new Blob(parts, { type }),
      place: async () => null,
      room: async () => true,
      wait: (ms) => new Promise((done) => setTimeout(done, ms)),
    });
    return { held, asked };
  };
  const bytes = async (held: Held): Promise<number[]> => [
    ...new Uint8Array(await (await held.read('hall.bin'))!.arrayBuffer()),
  ];

  it('GOES ON WHERE IT STOPPED, so that a line that dies after every so many bytes brings all of it in the end', async () => {
    const { held, asked } = host(15);
    const came: number[] = [];
    let isHere = false;
    void held.load('hall.bin', (size) => came.push(size)).then(() => (isHere = true));
    await vi.advanceTimersByTimeAsync(200_000);
    expect(isHere).toBe(true);
    expect(asked).toEqual([undefined, ...[15, 30, 45, 60, 75, 90].map((from) => `bytes=${from}-`)]);
    expect(await bytes(held)).toEqual([...WHOLE]);
    /* And what is here never becomes less. */
    expect(came).toEqual([...came].sort((a, b) => a - b));
  });

  it('and goes on after it was given up on, once somebody asks for it again', async () => {
    const { held, asked } = host(60);
    let isHere = false;
    void held.load('hall.bin').then(() => (isHere = true));
    await vi.advanceTimersByTimeAsync(30_000);
    expect([isHere, asked.at(-1)]).toEqual([true, 'bytes=60-']);
  });

  it('and one that is all here, but for the word that it is, is asked for once more and had', async () => {
    let times = 0;
    const asked: (string | undefined)[] = [];
    const held = new Held({
      get: async (_path, _signal, rest) => {
        asked.push(rest?.range);
        if (rest !== undefined) return new Response(null, { status: 416 });
        times += 1;
        const ends = times === 2;
        return new Response(
          new ReadableStream<Uint8Array>({
            start(to) {
              to.enqueue(WHOLE);
              if (ends) to.close();
            },
          }),
          { headers: { etag: '"one"' } },
        );
      },
      pack: async (parts, type) => new Blob(parts, { type }),
      place: async () => null,
      room: async () => true,
      wait: async () => undefined,
    });
    void held.load('hall.bin');
    await vi.advanceTimersByTimeAsync(30_000);
    expect(asked).toEqual([undefined, 'bytes=100-', undefined]);
    expect(await bytes(held)).toEqual([...WHOLE]);
  });

  it('BEGINS AGAIN where it is another file by now, where nobody says which it is, and where a host hands out no parts', async () => {
    for (const told of [{ changes: 1 }, { mark: '' }, { mark: 'W/"one"' }, { hasParts: false }]) {
      const { held, asked } = host(60, told);
      let wrong = '';
      void held.load('hall.bin').catch((error: Error) => (wrong = error.message));
      await vi.advanceTimersByTimeAsync(130_000);
      /* Sixty bytes each time and never the rest: as many tries as any other, and no file made of two. */
      const name = JSON.stringify(told);
      if (told.changes === 1) expect(await bytes(held), name).toEqual([...WHOLE]);
      else
        expect([wrong, asked.length], name).toEqual([
          'hall.bin did not load. The connection may have dropped.',
          4,
        ]);
    }
  });
});

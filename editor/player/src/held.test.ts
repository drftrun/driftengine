import { describe, expect, it } from 'vitest';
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
    const answer = new Response(text, { headers: { 'content-type': 'image/webp' } });
    const { blob } = answer;
    answer.blob = async () => {
      if (this.held + text.length > this.most) throw new TypeError('Failed to fetch');
      this.held += text.length;
      return blob.call(answer);
    };
    return answer;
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

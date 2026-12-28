import { MemoryStore } from '@driftengine/core';
import { describe, expect, it } from 'vitest';
import { completeProject, createProject } from '../project/create.ts';
import { openGame } from '../code/page.ts';
import type { Page } from '../code/contract.ts';
import { holderAt, savesFor } from './following.ts';
import type { SavesHolder } from './following.ts';
import { MOST_SAVED, savesFit } from './values.ts';
import type { SavesAsk, SavesTold } from './values.ts';

const GAME = { id: 'lamps', version: '1.2.0' };
const INDEX = 'driftgame:saves:lamps';

/** A page round the game, that answers as it is told to and remembers what it was asked. */
class Around implements SavesHolder {
  readonly asked: SavesAsk[] = [];
  private hear: ((told: SavesTold) => void) | null = null;

  constructor(private readonly answer: (asked: SavesAsk) => SavesTold | null) {}

  say(asked: SavesAsk): void {
    this.asked.push(asked);
    const told = this.answer(asked);
    if (told !== null) queueMicrotask(() => this.hear?.(told));
  }

  listen(hear: (told: SavesTold) => void): () => void {
    this.hear = hear;
    return () => (this.hear = null);
  }

  /** What was sent to be kept, in the order it was. */
  get kept(): unknown[] {
    return this.asked.flatMap((one) => (one.ask === 'keep' ? [one.here] : []));
  }
}

/** Somebody signed in, whose account has these, and a page that decides for the account. */
const account = (values: Record<string, string>, use: Record<string, string> | null = values) =>
  new Around((asked) =>
    asked.ask === 'open'
      ? { has: Object.keys(values) }
      : asked.ask === 'meet'
        ? { use, at: 500 }
        : null,
  );

let clock = 1000;
const now = (): number => (clock += 10);

describe('saves that follow a player', () => {
  it('ARE THERE BEFORE THE GAME BEGINS, in place of what the device had', async () => {
    const device = new MemoryStore();
    device.write(INDEX, JSON.stringify({ keys: ['progress', 'gone'], at: 400 }));
    device.write('progress', 'the old way in');
    device.write('gone', 'a thing the account has no more');
    device.write('picture', 'high');
    const around = account({ progress: 'the second floor' });
    const saves = await savesFor(GAME, around, device, { now });

    expect(around.asked[1]).toEqual({
      ask: 'meet',
      here: { progress: 'the old way in', gone: 'a thing the account has no more' },
      at: 400,
      version: '1.2.0',
    });
    expect(saves.read('progress')).toBe('the second floor');
    expect(device.read('progress')).toBe('the second floor');
    expect(saves.read('gone')).toBeNull();
    expect(device.read('picture')).toBe('high');
    expect(JSON.parse(device.read(INDEX) ?? '')).toEqual({ keys: ['progress'], at: 500 });
  });

  it('A SAVE FROM BEFORE THERE WAS THIS is shown to the page and not written over unseen', async () => {
    const device = new MemoryStore();
    device.write('progress', 'an evening of play');
    const around = account({ progress: 'another evening' }, null);
    const saves = await savesFor(GAME, around, device, { now });
    expect(around.asked[1]).toMatchObject({ here: { progress: 'an evening of play' }, at: 0 });
    expect(saves.read('progress')).toBe('an evening of play');
  });

  it('one the account has not is taken up when the game reads it', async () => {
    const device = new MemoryStore();
    device.write('progress', 'an evening of play');
    const around = account({});
    const saves = await savesFor(GAME, around, device, { now });
    expect(around.kept).toEqual([]);
    expect(saves.read('progress')).toBe('an evening of play');
    expect(around.kept).toEqual([{ progress: 'an evening of play' }]);
    saves.read('progress');
    expect(around.kept).toHaveLength(1);
  });

  it('EVERY WRITE IS ON THE DEVICE AT ONCE and told to the page with all the others', async () => {
    const device = new MemoryStore();
    const around = account({ progress: 'one' });
    const saves = await savesFor(GAME, around, device, { now });
    saves.write('progress', 'two');
    expect(device.read('progress')).toBe('two');
    saves.write('learned', '["jump"]');
    saves.remove('progress');
    expect(device.read('progress')).toBeNull();
    expect(around.kept).toEqual([
      { progress: 'two' },
      { progress: 'two', learned: '["jump"]' },
      { learned: '["jump"]' },
    ]);
    const times = around.asked.flatMap((one) => (one.ask === 'keep' ? [one.at] : []));
    expect(new Set(times).size).toBe(3);
    expect(JSON.parse(device.read(INDEX) ?? '')).toEqual({ keys: ['learned'], at: times[2] });
  });

  it('the same thing written again is no news, and two in one moment are two', async () => {
    const around = account({});
    const saves = await savesFor(GAME, around, new MemoryStore(), { now: () => 7000 });
    saves.write('progress', 'one');
    saves.write('progress', 'one');
    saves.write('progress', 'two');
    expect(around.asked.flatMap((one) => (one.ask === 'keep' ? [one.at] : []))).toEqual([
      7000, 7001,
    ]);
  });

  it('WITH NOBODY SIGNED IN the device’s are played on, and the page hears that they went on', async () => {
    const device = new MemoryStore();
    device.write('progress', 'mine');
    const around = new Around((asked) => (asked.ask === 'open' ? { has: null } : null));
    const saves = await savesFor(GAME, around, device, { now });
    expect(saves.read('progress')).toBe('mine');
    saves.write('progress', 'further');
    expect(device.read('progress')).toBe('further');
    expect(around.asked.map((one) => one.ask)).toEqual(['open', 'keep', 'keep']);
  });

  it('A PAGE THAT DOES NOT ANSWER holds nobody up', async () => {
    const device = new MemoryStore();
    device.write('progress', 'mine');
    const around = new Around(() => null);
    const saves = await savesFor(GAME, around, device, { now, patience: 5 });
    expect(saves.read('progress')).toBe('mine');
  });

  it('with no page round it they are the device’s own', async () => {
    const device = new MemoryStore();
    expect(await savesFor(GAME, null, device)).toBe(device);
  });

  it('a page is believed only where it is one of ours', () => {
    const at = (said: string): string | null =>
      holderAt(`https://play.driftengine.dev/p/x/?go=1&saves=${encodeURIComponent(said)}`);
    expect(at('https://studio.driftengine.dev')).toBe('https://studio.driftengine.dev');
    expect(at('http://localhost:5641')).toBe('http://localhost:5641');
    expect(at('https://studio.driftengine.dev.evil.example')).toBeNull();
    expect(at('https://evil.example')).toBeNull();
    expect(holderAt('https://play.driftengine.dev/p/x/')).toBeNull();
  });

  it('fit where they are small enough, by what they weigh and not by their letters', () => {
    expect(savesFit({ a: 'x'.repeat(MOST_SAVED - 1) })).toBe(true);
    expect(savesFit({ a: 'x'.repeat(MOST_SAVED) })).toBe(false);
    expect(savesFit({ a: 'é'.repeat(MOST_SAVED / 2) })).toBe(false);
    expect(savesFit(Object.fromEntries(Array.from({ length: 65 }, (_, i) => [`k${i}`, ''])))).toBe(
      false,
    );
  });
});

describe('a game that is a program', () => {
  const opened = async (options: object): Promise<Page> => {
    let given: Page | null = null;
    const element = (): Record<string, unknown> => ({
      style: {},
      append: () => undefined,
      after: () => undefined,
      focus: () => undefined,
      remove: () => undefined,
    });
    const canvas = { ...element(), ownerDocument: { createElement: element } };
    await openGame({
      canvas: canvas as unknown as HTMLCanvasElement,
      project: completeProject(createProject('Program')),
      assets: { read: () => Promise.resolve(null) },
      code: { run: (page) => void (given = page) },
      ...options,
    });
    if (given === null) throw new Error('it did not run');
    return given;
  };

  it('is given its saves beside its store, and the store where nothing follows anybody', async () => {
    const store = new MemoryStore();
    const saves = new MemoryStore();
    expect(await opened({ store, saves })).toMatchObject({ store, saves });
    expect((await opened({ store })).saves).toBe(store);
    expect((await opened({})).saves).toBeNull();
  });
});

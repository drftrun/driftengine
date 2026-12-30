import { describe, expect, it } from 'vitest';
import { SaveSlots, meetSaves, readSave, writeSave } from './saves.ts';
import type { SaveSchema } from './saves.ts';
import { MemoryStore } from './storage.ts';

interface Hero {
  readonly name: string;
  readonly gold: number;
  readonly bag: readonly string[];
}
/** The third shape of a game's save: at first gold was called coins, and there was no bag until the third. */
const HERO: SaveSchema<Hero> = {
  version: 3,
  steps: {
    1: (old) => {
      const { coins, ...rest } = old as { coins: number };
      return { ...rest, gold: coins };
    },
    2: (old) => ({ ...(old as object), bag: [] }),
  },
  check: (state) => (typeof (state as Hero).gold === 'number' ? null : 'gold is no number'),
};
const HAN: Hero = { name: 'Han "one eye"', gold: 12.5, bag: ['rope', 'Lämpchen'] };
const written = (version: number, state: unknown): string =>
  writeSave(state, { version }, { device: 'a', at: 5 });

describe('a save', () => {
  it('COMES BACK AS IT WAS, and says when it was made', () => {
    const read = readSave(writeSave(HAN, HERO, { device: 'desk', at: 1000 }), HERO);
    expect(read).toEqual({ ok: true, state: HAN, version: 3, at: 1000, lines: { desk: 1 } });
  });

  it('OF ANY OLDER VERSION IS BROUGHT UP STEP BY STEP, and never one of a version to come', () => {
    expect(readSave(written(1, { name: 'Han', coins: 7 }), HERO)).toMatchObject({
      ok: true,
      version: 1,
      state: { name: 'Han', gold: 7, bag: [] },
    });
    expect(readSave(written(2, { name: 'Han', gold: 7 }), HERO)).toMatchObject({
      ok: true,
      version: 2,
      state: { name: 'Han', gold: 7, bag: [] },
    });
    expect(readSave(written(4, {}), HERO)).toMatchObject({
      ok: false,
      why: 'newer',
      says: expect.stringMatching(/version 4.*reads up to 3/),
    });
    /* A step that is missing is a mistake of the game and not of whoever plays, and is said with its number. */
    expect(
      readSave(written(1, { coins: 7 }), { version: 3, steps: { 2: (old) => old } }),
    ).toMatchObject({
      ok: false,
      why: 'unreadable',
      says: expect.stringMatching(/no step from version 1 to 2/),
    });
  });

  it('THAT WAS CUT OFF, CHANGED, OR IS SOMETHING ELSE IS NOT TAKEN FOR A SAVE', () => {
    const whole = writeSave(HAN, HERO, { device: 'desk', at: 1000 });
    expect(readSave(whole.slice(0, -9), HERO)).toMatchObject({ ok: false, why: 'damaged' });
    expect(readSave(whole.replace('12.5', '99.5'), HERO)).toMatchObject({
      ok: false,
      why: 'damaged',
    });
    expect(readSave('{"volume":3}', HERO)).toMatchObject({ ok: false, why: 'unreadable' });
    expect(readSave(written(3, { gold: 'much' }), HERO)).toMatchObject({
      ok: false,
      why: 'unreadable',
      says: expect.stringMatching(/gold is no number/),
    });
    /* A step that throws is told of and does not take the game with it. */
    const breaks: SaveSchema<Hero> = {
      version: 2,
      steps: { 1: (old) => (old as { a: { b: number } }).a.b },
    };
    expect(readSave(written(1, {}), breaks)).toMatchObject({ ok: false, why: 'unreadable' });
  });

  it('FROM BEFORE THERE WAS THIS is read by whoever knew its shape', () => {
    const older: SaveSchema<Hero> = {
      ...HERO,
      before: (text) =>
        text.startsWith('hero;') ? { version: 2, state: { name: text.slice(5), gold: 0 } } : null,
    };
    expect(readSave('hero;Han', older)).toMatchObject({
      ok: true,
      version: 2,
      state: { name: 'Han', gold: 0, bag: [] },
    });
    expect(readSave('villain;Han', older)).toMatchObject({ ok: false, why: 'unreadable' });
  });
});

describe('two devices', () => {
  const on = (device: string, state: unknown, since?: string): string =>
    writeSave(state, HERO, { device, at: 1, ...(since === undefined ? {} : { since }) });

  it('THE ONE THAT GREW OUT OF THE OTHER IS THE LATER, whatever the clocks say', () => {
    const first = on('desk', HAN);
    const second = writeSave({ ...HAN, gold: 20 }, HERO, {
      device: 'phone',
      at: -500,
      since: first,
    });
    expect(meetSaves(first, second)).toBe('second');
    expect(meetSaves(second, first)).toBe('first');
    expect(meetSaves(second, second)).toBe('same');
    expect(meetSaves(first, null)).toBe('first');
    expect(meetSaves(null, first)).toBe('second');
  });

  it('AND WHERE BOTH WENT ON SINCE THEY WERE ONE, neither is', () => {
    const one = on('desk', HAN);
    expect(
      meetSaves(on('desk', { ...HAN, gold: 1 }, one), on('phone', { ...HAN, gold: 2 }, one)),
    ).toBe('both');
  });
});

describe('slots', () => {
  const slots = (store: MemoryStore, device: string, now = 100) =>
    new SaveSlots(store, HERO, { device, now: () => now });

  it('KEEP WHAT WAS THERE BEFORE, so that a damaged one is not the end of it', () => {
    const store = new MemoryStore();
    const saves = slots(store, 'desk');
    expect(saves.read('one')).toBeNull();
    saves.write('one', HAN);
    saves.write('one', { ...HAN, gold: 50 });
    saves.write('two', { ...HAN, gold: 3 });
    expect(saves.list().map(({ slot, at }) => [slot, at])).toEqual([
      ['one', 100],
      ['two', 100],
    ]);
    store.write('save.one', store.read('save.one')!.slice(0, 20));
    expect(saves.read('one')).toMatchObject({ ok: true, state: { gold: 12.5 }, isBefore: true });
    /* What is written then does not put the damaged one in the good one's place. */
    saves.write('one', { ...HAN, gold: 60 });
    store.write('save.one', '');
    expect(saves.read('one')).toMatchObject({ state: { gold: 12.5 }, isBefore: true });
    saves.remove('one');
    expect(saves.read('one')).toBeNull();
    expect(saves.list().map(({ slot }) => slot)).toEqual(['two']);
  });

  it('TAKE THE LATER OF TWO, ASK WHERE THERE IS NONE, and are then of one mind on both', () => {
    const [desk, phone] = [slots(new MemoryStore(), 'desk'), slots(new MemoryStore(), 'phone')];
    desk.write('one', HAN);
    expect(phone.bring('one', desk.text('one')!)).toBe('taken');
    expect(phone.bring('one', desk.text('one')!)).toBe('same');
    phone.write('one', { ...HAN, gold: 30 });
    expect(phone.bring('one', desk.text('one')!)).toBe('kept');
    desk.write('one', { ...HAN, bag: ['sword'] });
    expect(phone.bring('one', desk.text('one')!)).toBe('both');
    expect(phone.read('one')).toMatchObject({ state: { gold: 30 } });
    const joins = (mine: Hero, theirs: Hero): Hero => ({
      ...mine,
      gold: Math.max(mine.gold, theirs.gold),
      bag: [...new Set([...mine.bag, ...theirs.bag])],
    });
    expect(phone.bring('one', desk.text('one')!, joins)).toBe('joined');
    expect(phone.read('one')).toMatchObject({
      state: { gold: 30, bag: ['rope', 'Lämpchen', 'sword'] },
    });
    expect(desk.bring('one', phone.text('one')!)).toBe('taken');
    expect(desk.read('one')).toMatchObject({ state: { gold: 30 } });
    expect(desk.bring('one', 'nonsense')).toBe('kept');
  });

  it('MAKE A DEVICE A NAME OF ITS OWN where it was given none, and keep it', () => {
    const store = new MemoryStore();
    const [one, two] = [
      new SaveSlots(store, HERO, { now: () => 1 }),
      new SaveSlots(store, HERO, { now: () => 2 }),
    ];
    one.write('a', HAN);
    two.write('a', HAN);
    const read = two.read('a');
    expect(read?.ok === true ? Object.values(read.lines) : null).toEqual([2]);
  });
});

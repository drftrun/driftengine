import { beforeEach, describe, expect, it } from 'vitest';
import { Lobby, readAttend, readSeek, tripBetween } from './lobby.ts';
import type { Known, LobbySaid, Seek, Seeker } from './lobby.ts';

let now = 0;
let drawn = 0;
let lobby: Lobby;
beforeEach(() => {
  now = 1_000_000;
  drawn = 0;
  lobby = new Lobby({ now: () => now, chance: () => (drawn = (drawn + 0.381966) % 1) });
});

interface Somebody {
  readonly id: number;
  readonly heard: LobbySaid[];
  closed: string | null;
  match(): Extract<LobbySaid, { t: 'match' }> | undefined;
}
const come = (more: Partial<Seek> = {}, known: Partial<Known> = {}): Somebody => {
  const heard: LobbySaid[] = [];
  const one = {
    id: 0,
    heard,
    closed: null as string | null,
    match: () => heard.filter((said) => said.t === 'match').at(-1),
  };
  const seek = readSeek(
    JSON.stringify({ t: 'find', name: 'Ana', made: 'a', version: '1', kind: 'quick', ...more }),
  );
  if (seek === null) throw new Error('that is nothing to look for');
  const kept = lobby.enter(
    seek,
    { who: '', at: null, ...known },
    {
      send: (said) => heard.push(JSON.parse(String(said)) as LobbySaid),
      close: (_, why) => (one.closed = why),
    },
  );
  one.id = kept?.id ?? 0;
  return one;
};
/** Somebody who has the game's page for playing with others open, and does nothing there. */
const stand = (): Somebody => {
  const heard: LobbySaid[] = [];
  const one = { id: 0, heard, closed: null as string | null, match: () => undefined };
  one.id = lobby.attend({
    send: (said) => heard.push(JSON.parse(String(said)) as LobbySaid),
    close: (_, why) => (one.closed = why),
  });
  return one;
};
/** Asked now and once more when that says, as whoever keeps it does. */
const later = (ms: number): void => {
  lobby.tick();
  now += ms;
  lobby.tick();
};
const inside = (...all: Somebody[]): void => {
  for (const one of all) lobby.text(one.id, '{"t":"in"}');
};

/** Places as a server would work them out. */
const on = (latitude: number, longitude: number): [number, number, number] => {
  const [a, b] = [(latitude * Math.PI) / 180, (longitude * Math.PI) / 180];
  return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)];
};
const ROME = on(41.9, 12.5);
const MILAN = on(45.5, 9.2);
const TOKYO = on(35.7, 139.7);

describe('who goes with whom', () => {
  it('TWO WHO FIT ARE CALLED AT ONCE, to one room, with a seat each, and told of each other', () => {
    const ana = come({ name: 'Ana', key: 'fox', rating: 1510 }, { at: ROME });
    expect(lobby.tick()).toEqual({ made: [], off: [], next: null });
    const bo = come(
      { name: 'Bo', key: 'owl', rating: 1490, tags: { from: 'Milan' } },
      { at: MILAN },
    );
    const { made } = lobby.tick();
    expect(made).toHaveLength(1);
    const [a, b] = [ana.match(), bo.match()];
    expect(a?.code).toMatch(/^[A-Z]{5}$/);
    expect([b?.code, b?.match]).toEqual([a?.code, a?.match]);
    expect([a?.seat, b?.seat].sort()).toEqual([0, 1]);
    expect(made[0]?.seekers[a?.seat ?? 9]?.name).toBe('Ana');
    expect(a?.others).toEqual([
      { seat: b?.seat, name: 'Bo', key: 'owl', rating: 1490, tags: { from: 'Milan' }, trip: 16 },
    ]);
  });

  it('NEVER TWO WHOSE GAMES DIFFER, however long they wait, nor one who wants it to count with one who does not', () => {
    come({ made: 'a' });
    come({ made: 'b' });
    come({ made: 'a', kind: 'ranked' });
    come({ made: 'a', most: 4 });
    for (let i = 0; i < 100; i += 1) {
      expect(lobby.tick().made).toEqual([]);
      now += 10_000;
    }
  });

  it('nobody plays against themselves', () => {
    come({ kind: 'ranked' }, { who: 'p1' });
    come({ kind: 'ranked' }, { who: 'p1' });
    now += 100_000;
    expect(lobby.tick()).toEqual({ made: [], off: [], next: null });
    come({ kind: 'ranked' }, { who: 'p2' });
    expect(lobby.tick().made).toHaveLength(1);
  });

  it('SOMEBODY TOO GOOD WILL DO AFTER A WHILE, and it says to the moment when to look again', () => {
    come({ rating: 1500 });
    now += 5000;
    come({ rating: 1850 });
    /* 250 more than at once is ten seconds, of the one who came last. */
    expect(lobby.tick()).toEqual({ made: [], off: [], next: 10_000 });
    now += 9999;
    expect(lobby.tick().made).toEqual([]);
    now += 1;
    expect(lobby.tick().made).toHaveLength(1);
  });

  it('anybody will do after forty seconds', () => {
    come({ rating: 0 });
    come({ rating: 4000 });
    expect(lobby.tick().next).toBe(40_000);
    now += 40_000;
    expect(lobby.tick().made).toHaveLength(1);
  });

  it('HOW FAR IS THE SMALLER OF THE TWO WISHES, and grows as well', () => {
    expect([tripBetween(ROME, MILAN), tripBetween(ROME, TOKYO), tripBetween(ROME, null)]).toEqual([
      16, 143, -1,
    ]);
    come({ far: 1000 }, { at: ROME });
    come({ far: 120 }, { at: TOKYO });
    expect(lobby.tick()).toMatchObject({ made: [], next: 2300 });
    now += 2300;
    expect(lobby.tick().made).toHaveLength(1);
  });

  it('whoever waited longest is first to be asked', () => {
    const first = come({ name: 'First' });
    now += 10;
    const second = come({ name: 'Second' });
    now += 10;
    const third = come({ name: 'Third' });
    expect(
      lobby
        .tick()
        .made[0]?.seekers.map((one) => one.name)
        .sort(),
    ).toEqual(['First', 'Second']);
    expect([first.match() !== undefined, second.match() !== undefined, third.match()]).toEqual([
      true,
      true,
      undefined,
    ]);
  });

  it('a game for four waits for four, and goes with those who are there after a quarter of a minute', () => {
    for (let i = 0; i < 3; i += 1) come({ most: 4 });
    expect(lobby.tick()).toMatchObject({ made: [], next: 15_000 });
    now += 15_000;
    expect(lobby.tick().made[0]?.seekers).toHaveLength(3);
    for (let i = 0; i < 5; i += 1) come({ most: 4 });
    expect(lobby.tick().made[0]?.seekers).toHaveLength(4);
  });
});

describe('until they are in the room', () => {
  it('ONCE ALL ARE IN IT, IT IS DONE WITH THEM', () => {
    const [ana, bo] = [come(), come()];
    lobby.tick();
    inside(ana);
    lobby.tick();
    expect(ana.heard.some((one) => one.t === 'go')).toBe(false);
    inside(bo);
    expect(lobby.tick()).toEqual({ made: [], off: [], next: null });
    for (const one of [ana, bo]) expect([one.heard.at(-1)?.t, one.closed]).toEqual(['go', 'go']);
    expect(lobby.crowd.waiting).toBe(0);
  });

  it('WHO DOES NOT COME IS LET GO, AND THE OTHER IS WHERE THEY WERE IN THE LINE', () => {
    const ana = come({ name: 'Ana' });
    now += 5000;
    const bo = come({ name: 'Bo' });
    const { made } = lobby.tick();
    inside(ana);
    expect(lobby.tick().next).toBe(10_000);
    now += 10_000;
    const { off } = lobby.tick();
    expect(off).toEqual([made[0]?.id]);
    expect(ana.heard.some((one) => one.t === 'again')).toBe(true);
    expect([bo.heard.at(-1), bo.closed]).toEqual([{ t: 'no', why: 'late' }, 'late']);
    expect(lobby.waiting.map((one) => now - one.since)).toEqual([15_000]);
    come();
    expect(lobby.tick().made).toHaveLength(1);
  });

  it('one who goes away on the way there does not hold the other up', () => {
    const [ana, bo] = [come(), come()];
    lobby.tick();
    lobby.leave(bo.id);
    expect(lobby.tick().off).toHaveLength(1);
    expect(ana.heard.some((one) => one.t === 'again')).toBe(true);
    expect(lobby.waiting).toHaveLength(1);
  });

  it('it can be put down in the middle and taken up again', () => {
    const kept: Seeker[] = [];
    const [ana, bo] = [come(), come()];
    for (const { seekers } of lobby.tick().made) kept.push(...seekers);
    const other = new Lobby({ now: () => now, chance: () => 0.5 });
    const heard: string[] = [];
    for (const one of kept)
      other.restore(one, { send: (said) => heard.push(String(said)), close: () => undefined });
    for (const one of [ana, bo]) other.text(one.id, '{"t":"in"}');
    other.tick();
    expect(heard.filter((one) => one.includes('"go"'))).toHaveLength(2);
  });
});

describe('what is told', () => {
  it('HOW MANY WAIT AND HOW MANY PLAY, when it changes and not otherwise', () => {
    const ana = come({ made: 'a' });
    lobby.tick();
    lobby.room('ABCDE', 2);
    lobby.room('FGHJK', 3);
    come({ made: 'b' });
    lobby.tick();
    expect(ana.heard.at(-1)).toEqual({ t: 'here', waiting: 2, playing: 5, here: 7 });
    const before = ana.heard.length;
    lobby.tick();
    expect(ana.heard).toHaveLength(before);
    lobby.room('ABCDE', 0);
    expect(lobby.crowd).toEqual({ waiting: 2, playing: 3, here: 5 });
  });

  it('SOMEBODY WHO ONLY STANDS THERE IS SEEN BY EVERYBODY, and is brought together with nobody', () => {
    const ana = stand();
    expect(ana.heard).toEqual([{ t: 'here', waiting: 0, playing: 0, here: 1 }]);
    lobby.tick();
    const bo = stand();
    expect(bo.heard).toEqual([{ t: 'here', waiting: 0, playing: 0, here: 2 }]);
    later(1000);
    expect(ana.heard.at(-1)).toEqual({ t: 'here', waiting: 0, playing: 0, here: 2 });
    const cy = come();
    later(1000);
    for (const one of [ana, bo, cy])
      expect(one.heard.at(-1)).toEqual({ t: 'here', waiting: 1, playing: 0, here: 3 });
    expect(lobby.waiting.map((one) => one.id)).toEqual([cy.id]);
    lobby.leave(ana.id);
    later(1000);
    expect([bo, cy].map((one) => one.heard.at(-1))).toEqual(
      Array(2).fill({ t: 'here', waiting: 1, playing: 0, here: 2 }),
    );
    later(60_000);
    expect(lobby.tick()).toEqual({ made: [], off: [], next: null });
  });

  it('ONE WHO GOES FROM STANDING THERE INTO LINE IS NOT SEEN TO LEAVE, nor are ten who come at once told ten times', () => {
    const ana = stand();
    const bo = stand();
    later(1000);
    const before = ana.heard.length;
    lobby.leave(bo.id);
    lobby.tick();
    now += 200;
    come({ name: 'Bo' });
    for (let i = 0; i < 10; i += 1) {
      stand();
      expect(lobby.tick().next).toBe(800);
    }
    expect(ana.heard).toHaveLength(before);
    later(800);
    expect(ana.heard.slice(before)).toEqual([{ t: 'here', waiting: 1, playing: 0, here: 12 }]);
  });

  it('two who are called to a room are here on their way to it', () => {
    const ana = stand();
    const [bo, cy] = [come(), come()];
    lobby.tick();
    expect(lobby.crowd).toEqual({ waiting: 0, playing: 0, here: 3 });
    lobby.room(bo.match()?.code ?? '', 1);
    inside(bo);
    expect(lobby.crowd).toEqual({ waiting: 0, playing: 1, here: 3 });
    lobby.room(cy.match()?.code ?? '', 2);
    inside(cy);
    later(1000);
    expect(ana.heard.at(-1)).toEqual({ t: 'here', waiting: 0, playing: 2, here: 3 });
  });

  it('who stands there is answered, is found again after a sleep, and is turned away from a place that is full', () => {
    const ana = stand();
    lobby.text(ana.id, '{"t":"ping"}');
    expect(ana.heard.at(-1)).toEqual({ t: 'pong' });
    expect([lobby.attends(ana.id), lobby.about(ana.id)]).toEqual([true, null]);
    const other = new Lobby({ now: () => now, chance: () => 0.5 });
    other.restoreStanding(ana.id, { send: () => undefined, close: () => undefined });
    expect(other.crowd.here).toBe(1);
    expect(other.attend({ send: () => undefined, close: () => undefined })).toBe(ana.id + 1);
    for (let i = 1; i < 2000; i += 1) stand();
    const late = stand();
    expect([late.id, late.closed, late.heard]).toEqual([0, 'full', [{ t: 'no', why: 'full' }]]);
    expect(lobby.crowd.here).toBe(2000);
    expect(come().closed).toBeNull();
  });

  it('takes nothing for what it is not', () => {
    for (const wrong of [
      '',
      'x',
      '[]',
      'null',
      '{"t":"find"}',
      '{"t":"find","made":"a","kind":"other"}',
    ])
      expect([readSeek(wrong), readAttend(wrong)]).toEqual([null, false]);
    expect([readSeek('{"t":"attend"}'), readAttend('{"t":"attend"}')]).toEqual([null, true]);
    const odd = {
      t: 'find',
      made: 'a',
      kind: 'quick',
      rating: 'x',
      far: -5,
      most: 99,
      waited: 1e12,
      tags: 'no',
      name: 4,
    };
    expect(readSeek(JSON.stringify(odd))).toMatchObject({
      rating: 1500,
      far: 20,
      most: 16,
      waited: 600_000,
      tags: {},
      name: 'Somebody',
    });
  });

  it('what is known of somebody stands over what they say of themselves', () => {
    come({ kind: 'ranked', rating: 400 }, { who: 'p', rating: 2100 });
    expect(lobby.waiting[0]?.rating).toBe(2100);
  });
});

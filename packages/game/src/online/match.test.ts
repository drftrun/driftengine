import { RoomsHere, findMatch, madeOf } from '@driftengine/network';
import type { FoundMatch, OnlinePlace } from '@driftengine/network';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createProject } from '../project/create.ts';
import { onlineOf } from '../project/onlineTable.ts';
import type { ProjectData } from '../project/types.ts';
import type { Cue } from '../runtime/cues.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { InputFrame } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { InStep } from './instep.ts';
import { Table } from './table.ts';
import type { MakePlay } from './table.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** Two on a plank, and whoever falls off it has lost. */
function plank(): ProjectData {
  const project = createProject('Plank');
  const scene = project.scenes[project.game.start];
  if (scene === undefined) throw new Error('a project has a scene');
  project.game.online = { players: 2, way: 'together', ranked: true };
  scene.entities = {
    plank: {
      name: 'Plank',
      position: [0, -0.5, 0],
      components: { shape: { size: [30, 1, 3] }, body: {} },
    },
    player: { name: 'Player', tags: ['player'], components: { character: { moves: 'world' } } },
    west: { name: 'West', tags: ['start'], position: [-4, 0.1, 0], components: {} },
    east: { name: 'East', tags: ['start'], position: [4, 0.1, 0], components: {} },
    below: {
      name: 'Below',
      position: [0, -6, 0],
      components: { shape: { size: [60, 1, 60] }, body: { kind: 'sensor' } },
    },
  };
  scene.rules = [
    {
      when: { type: 'touch', who: 'below', by: 'player' },
      do: [{ type: 'lose', text: 'Over the edge' }],
    } as never,
  ];
  return project;
}

it('TWO WHO WERE FOUND PLAY ONE MATCH, AND BOTH HOLD THE SAME PROOF OF IT, which a third can play again', async () => {
  const project = plank();
  const online = onlineOf(project.game);
  if (online === null) throw new Error('it is for two');
  const rooms = new RoomsHere();
  rooms.line = { delay: 40, jitter: 15, loss: 0.05 };
  const place: OnlinePlace = {
    relay: 'ws://here',
    game: 'plank',
    code: null,
    watch: false,
    link: (code) => code,
    pass: () => Promise.resolve(null),
    direct: false,
    socket: rooms.socket,
  };
  const make: MakePlay = (about) => new Play({ project, ...about });
  const looked = ['Ana', 'Bo'].map((name) =>
    findMatch(place, { name, made: madeOf(project), version: '1.0.0', kind: 'quick' }),
  );
  const all = Promise.all(looked);
  await vi.advanceTimersByTimeAsync(3000);
  const found: FoundMatch[] = await all;
  const heard: Cue[][] = [[], []];
  const tables = found.map(
    ({ room }) =>
      new Table(room, online, make, {
        changed: () => undefined,
        opened: () => undefined,
        came: () => undefined,
        went: () => undefined,
        closed: (why) => {
          throw new Error(why);
        },
      }),
  );
  await vi.advanceTimersByTimeAsync(500);
  const host = tables.find((one) => one.runs);
  expect(tables.map((one) => one.ready)).toEqual([true, true]);
  host?.begin(project.game.start, 7);
  const walk = (seat: number): InputFrame => ({
    ...NO_INPUT,
    /* The one in the second seat walks off the side of it. */
    sticks: { move: seat === 1 ? [0, 1] : [0, 0] },
  });
  for (let i = 0; i < 600 && heard.some((one) => !one.some((cue) => cue.kind === 'over')); i += 1) {
    for (const [at, table] of tables.entries())
      heard[at]?.push(...table.step(walk(found[at]?.seat ?? 0)));
    await vi.advanceTimersByTimeAsync(1000 / 60);
  }
  const overs = heard.map((one) => one.find((cue) => cue.kind === 'over'));
  expect(overs[0]).toBeDefined();
  expect(overs[1]).toEqual(overs[0]);
  const [a, b] = tables.map((one) => one.record());
  expect(a?.log.length).toBeGreaterThan(1000);
  expect(a).toEqual(b);
  expect(a?.digest).toMatch(/^[0-9a-f]{16}$/);

  const again = (log: Uint8Array): Promise<number | null> =>
    InStep.again(log, (scene, seed, seats, me) =>
      make({ scene, seed, seats, me, role: 'together' }),
    );
  expect(await again(a?.log ?? new Uint8Array())).toBe(0);
  /* One that was cut short says nothing about who won. */
  await expect(again((a?.log ?? new Uint8Array()).slice(0, 900))).rejects.toThrow();
});

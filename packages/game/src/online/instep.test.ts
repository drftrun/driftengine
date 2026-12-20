import { LoopbackNetwork } from '@driftengine/network';
import type { Impairment } from '@driftengine/network';
import { expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { ProjectData } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { InputFrame } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { InStep, sumOf } from './instep.ts';
import { lineOver } from '@driftengine/network';

/** Crates to push about, and as many players as there are. */
function yard(): ProjectData {
  const project = createProject('In step');
  const scene = project.scenes[project.game.start];
  if (scene === undefined) throw new Error('a project has a scene');
  project.game.online = { players: 3, way: 'together' };
  scene.entities['camera'] = { name: 'Camera', components: { camera: { kind: 'orbit' } } };
  for (let i = 0; i < 6; i += 1)
    scene.entities[`crate${i}`] = {
      name: 'Crate',
      position: [i * 1.4 - 3, 0.6, -4],
      components: { shape: {}, body: { kind: 'loose' } },
    };
  return project;
}

interface Room {
  readonly all: readonly InStep[];
  run(steps: number, inputs: (who: number, step: number) => InputFrame): void;
}

function room(project: ProjectData, bad: Impairment, people = 2, guessing = true): Room {
  const [sure, fast] = [new LoopbackNetwork(), new LoopbackNetwork()];
  const make = (scene: string, seed: number, seats: Play['seats'], me: number): Play =>
    new Play({ project, scene, seed, seats, me, role: 'together' });
  const all = Array.from(
    { length: people },
    (_, i) => new InStep({ id: i + 1, name: `P${i + 1}` }, i === 0, make, guessing),
  );
  const [first, ...others] = all as [InStep, ...InStep[]];
  others.forEach((one, i) => {
    /* A pair of ends for each of them, on numbers that nobody else has. */
    const ends = [100 + i * 2, 101 + i * 2] as const;
    const line = (self: number, to: number): ReturnType<typeof lineOver> => {
      const a = sure.open({ self, impairment: { latencyMs: bad.latencyMs ?? 0 } });
      const b = fast.open({ self, impairment: bad, seed: self });
      const only = (transport: typeof a): typeof a =>
        new Proxy(transport, {
          get: (target, name) =>
            name === 'send'
              ? (_: number, bytes: Uint8Array) => target.send(to, bytes)
              : (Reflect.get(target, name, target) as unknown),
        });
      const bound = (transport: typeof a): typeof a => {
        const made = only(transport);
        return {
          get state() {
            return transport.state;
          },
          self,
          send: (_: number, bytes: Uint8Array) => made.send(to, bytes),
          drain: (into: Parameters<typeof a.drain>[0]) => transport.drain(into),
          close: () => transport.close(),
        } as unknown as typeof a;
      };
      return lineOver(bound(a), bound(b));
    };
    first.add(one.me.id, line(ends[0], ends[1]));
    one.add(1, line(ends[1], ends[0]));
  });
  first.begin(
    project.game.start,
    3,
    all.map((one) => one.me),
  );
  let step = 0;
  return {
    all,
    run(steps, inputs) {
      for (let i = 0; i < steps; i += 1) {
        sure.advance(1000 / 60);
        fast.advance(1000 / 60);
        all.forEach((one, who) => one.step(inputs(who, step)));
        step += 1;
      }
    },
  };
}

const wander = (who: number, step: number): InputFrame => ({
  ...NO_INPUT,
  sticks: { move: [Math.sin(step / 40 + who * 2), Math.cos(step / 55 + who)] },
  held: new Set(step % 90 < 8 ? ['jump'] : []),
  pressed: new Set(step % 90 === 0 ? ['jump'] : []),
  look: [who === 1 ? 0.01 : 0, 0],
});

it('TWO COMPUTERS HAVE THE SAME GAME, to the last bit, over a line that is slow and loses a tenth', () => {
  const { all, run } = room(yard(), { latencyMs: 45, jitterMs: 20, loss: 0.1 });
  run(900, wander);
  const [a, b] = all;
  const [ticks, theirs] = [a?.play?.tick ?? 0, b?.play?.tick ?? 0];
  /* It goes on at nearly the rate it should, once it has found how far ahead to press. */
  expect(ticks).toBeGreaterThan(800);
  expect(Math.abs(ticks - theirs)).toBeLessThan(20);
  expect([a?.trouble, b?.trouble]).toEqual([null, null]);
  /* Nobody presses anything for a while, so that nothing is a guess that could be wrong, and then the same step of both. */
  run(90, () => NO_INPUT);
  const [ours, theirsAt] = [new Map<number, number>(), new Map<number, number>()];
  for (let i = 0; i < 60; i += 1) {
    run(1, () => NO_INPUT);
    if (a?.play != null) ours.set(a.play.tick, sumOf(a.play));
    if (b?.play != null) theirsAt.set(b.play.tick, sumOf(b.play));
  }
  const both = [...ours.keys()].filter((tick) => theirsAt.has(tick));
  expect(both.length).toBeGreaterThan(30);
  for (const tick of both) expect(ours.get(tick)).toBe(theirsAt.get(tick));
  /* And something happened in it. */
  expect(
    Math.hypot(a?.play?.seats[0]?.thing?.x ?? 0, a?.play?.seats[0]?.thing?.z ?? 0),
  ).toBeGreaterThan(2);
  expect(a?.corrected).toBeGreaterThan(50);
});

it('WHAT IS PRESSED IS SEEN TWO STEPS LATER, however far the other is, and the same game comes of it as by waiting', () => {
  const walk = (who: number, step: number): InputFrame => ({
    ...NO_INPUT,
    sticks: { move: step >= 120 && step < 240 ? [who === 1 ? 1 : -1, 0.3] : [0, 0] },
  });
  const games = [true, false].map((guessing) => {
    const { all, run } = room(yard(), { latencyMs: 55 }, 2, guessing);
    run(121, walk);
    const before = all[1]?.play?.seats[1]?.thing?.x ?? 0;
    let seen = 0;
    while (seen < 40 && Math.abs((all[1]?.play?.seats[1]?.thing?.x ?? 0) - before) < 1e-4) {
      run(1, walk);
      seen += 1;
    }
    run(400, walk);
    return { all, seen };
  });
  const [guessed, waited] = games;
  expect(guessed?.seen).toBeLessThanOrEqual(3);
  /* The time of a message there and back, which is what a guess is for. */
  expect(waited?.seen).toBeGreaterThan(6);
  expect(guessed?.all[1]?.corrected).toBeGreaterThan(0);
  const ends = games.map(({ all }) => {
    const crates = all[0]?.play?.things.filter((one) => one.id.startsWith('crate')) ?? [];
    return crates.map((one) => one.body >= 0);
  });
  expect(ends[0]).toEqual(ends[1]);
  for (const { all } of games) expect(all.map((one) => one.trouble)).toEqual([null, null]);
});

it('what happens for good is said once, and only when it is sure', () => {
  const project = yard();
  const scene = project.scenes[project.game.start];
  scene?.rules.push({
    when: { type: 'press', action: 'jump' },
    do: [
      { type: 'burst', at: '#player', kind: 'stars', amount: 1 },
      { type: 'win', text: 'First to jump' },
    ],
  });
  const { all, run } = room(project, { latencyMs: 50 });
  const heard: string[][] = [[], []];
  all.forEach((one, who) => {
    const step = one.step.bind(one);
    one.step = (input) => {
      const cues = step(input);
      heard[who]?.push(
        ...cues.filter((cue) => cue.kind === 'over').map((cue) => JSON.stringify(cue)),
      );
      return cues;
    };
  });
  run(240, (who, step) => ({
    ...NO_INPUT,
    pressed: new Set(step === 100 + who * 2 ? ['jump'] : []),
  }));
  /* Both pressed within a message of each other, and both computers say the same one was first. */
  expect(heard[0]).toHaveLength(1);
  expect(heard[1]).toEqual(heard[0]);
});

it('each of them sees their own view turn at once, and walks by it for everybody', () => {
  const { all, run } = room(yard(), { latencyMs: 30 });
  run(200, wander);
  const [a, b] = all;
  /* Placed facing +z, which is half a turn for a view. */
  expect(a?.play?.camera.yaw).toBe(Math.PI);
  /* As far as was pressed, with nothing of it still on the way round. */
  expect(b?.play?.camera.yaw).toBeCloseTo(Math.PI - 0.01 * (b?.play?.tick ?? 0), 5);
  const second = (one: InStep | undefined): number => one?.play?.seats[1]?.yaw ?? 0;
  expect(second(a)).toBeLessThan(Math.PI - 1);
  expect(second(a)).toBeCloseTo(second(b), 1);
});

it('one of three goes, and the others go on, in the same game', () => {
  const { all, run } = room(yard(), { latencyMs: 20 }, 3);
  run(120, wander);
  const [a, b] = all;
  a?.leave(3);
  run(240, (who, step) => (who === 2 ? NO_INPUT : wander(who, step)));
  expect(a?.play?.seats.map((one) => one.id)).toEqual([1, 2]);
  expect(b?.play?.seats.map((one) => one.id)).toEqual([1, 2]);
  expect(a?.play?.tick).toBeGreaterThan(300);
  expect([a?.trouble, b?.trouble]).toEqual([null, null]);
});

it('two games that are no longer one are found out within a few seconds, and stopped with a reason', () => {
  const { all, run } = room(yard(), { latencyMs: 20 });
  run(60, wander);
  /* With nothing to guess wrong: going back to before it was tampered with would mend it. */
  run(60, () => NO_INPUT);
  const crate = all[1]?.play?.find('crate2');
  crate?.node.setPosition(9, 9, 9);
  if (crate !== undefined) all[1]?.play?.solids.place(crate);
  run(240, () => NO_INPUT);
  expect(all[0]?.trouble).toMatch(/same game/);
  expect(all[1]?.trouble).toMatch(/same game/);
});

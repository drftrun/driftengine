/**
 * The last seconds shown again, against what was drawn the first time: a game with things that fall, go
 * round, are made and are taken away, drawn at no particular moments between its steps.
 */
import { describe, expect, it } from 'vitest';
import { Camera } from '@driftengine/core';
import { createPose } from '@driftengine/animation';
import { createProject } from '../project/create.ts';
import type { EntityData, ProjectData, SceneData } from '../project/types.ts';
import { validate } from '../project/validate.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { between } from './placing.ts';
import { Replay, replayIn } from './replay.ts';
import type { Posed, ReplayAsked } from './replay.ts';

const box = { shape: { kind: 'box' } };
const THINGS: Record<string, EntityData> = {
  ball: {
    name: 'Ball',
    position: [4, 6, 0],
    components: { shape: { kind: 'sphere' }, body: { kind: 'loose', bounce: 0.6 } },
  },
  lift: {
    name: 'Lift',
    position: [-4, 1, 0],
    components: { ...box, motion: { kind: 'bob', amount: 2, speed: 40 } },
  },
  car: { name: 'Car', position: [0, 1, 12], components: { ...box, vehicle: {} } },
  crate: { name: 'Crate', position: [2, 8, 4], components: { ...box, body: { kind: 'loose' } } },
  door: { name: 'Door', position: [3, 1, -9], components: box },
  wall: { name: 'Wall', position: [0, 1, -9], components: box },
};
const RULES = [
  {
    when: { type: 'after', seconds: 1.2 },
    do: [{ type: 'glide', who: 'door', by: [0, 3, 0], seconds: 1 }],
  },
  { when: { type: 'after', seconds: 1 }, do: [{ type: 'destroy', who: 'crate' }] },
  {
    when: { type: 'after', seconds: 1.5 },
    do: [{ type: 'make', prefab: 'coin', at: 'wall', offset: [0, 4, 0] }],
  },
  {
    when: { type: 'after', seconds: 1.75 },
    do: [{ type: 'move', who: 'lift', to: null, place: [30, 5, 0] }],
  },
];

function game(): ProjectData {
  const project = createProject('Again');
  const main = project.scenes['main'] as SceneData;
  main.entities = { ...main.entities, ...THINGS };
  main.rules = RULES as SceneData['rules'];
  project.prefabs['coin'] = {
    name: 'Coin',
    root: 'coin',
    entities: { coin: { name: 'Coin', components: { ...box, body: { kind: 'loose' } } } },
  };
  return project;
}

/** Somebody who turns an arm, a step at a time, in place of the bodies a device draws. */
function dancer(thing: () => Thing | undefined): {
  readonly posed: (one: Thing) => Posed | null;
  turn(to: number): void;
} {
  const body = { shown: createPose(3), at: new Float32Array(16) };
  return {
    posed: (one) => (one === thing() ? body : null),
    turn: (to) => {
      body.shown.rotation.set([0, Math.sin(to / 2), 0, Math.cos(to / 2)], 4);
      body.at.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, to, 0, 0, 1]);
    },
  };
}

interface Seen {
  readonly at: number;
  readonly places: ReadonlyMap<string, Float32Array>;
  readonly arm: number;
  readonly eye: number;
}
const SHOWN = ['door', 'ball', 'lift', 'car', 'crate', 'wall', 'player'];

function played(seconds: number) {
  const play = new Play({ project: game(), scene: 'main' });
  const replay = new Replay();
  replay.expect(3);
  const body = dancer(() => play.find('player'));
  const camera = new Camera();
  const seen: Seen[] = [];
  /** Drawn at 100 pictures a second, so most are between two steps and now and then there is none for a step. */
  let drawn = 0;
  const draw = (alpha: number): void => {
    const at = play.tick - 1 + alpha;
    body.turn(at / 20);
    camera.position[0] = at / 10;
    replay.keep(play, alpha, camera, false, [body]);
    const places = new Map<string, Float32Array>();
    for (const id of [...SHOWN, ...play.things.map((one) => one.id)]) {
      const thing = play.find(id);
      if (thing === undefined || !thing.shown) continue;
      const m = new Float32Array(16);
      between(thing, alpha, m, 0);
      places.set(id, m);
    }
    seen.push({ at, places, arm: at / 20, eye: at / 10 });
  };
  const go = (until: number): void => {
    while (play.tick < until * 60) {
      play.step(NO_INPUT);
      play.takeCues();
      for (; drawn < play.tick * (100 / 60); drawn += 1)
        draw(Math.max(0, drawn * 0.6 - play.tick + 1));
    }
  };
  go(seconds);
  return { play, replay, camera, body, seen, go };
}

const asked = (over: Partial<ReplayAsked> = {}): ReplayAsked => ({
  seconds: 2,
  speed: 1,
  way: 'forwards',
  camera: null,
  ...over,
});

/** Everything a step can change or go by, as one string: what is only drawn left out. */
function stateOf(play: Play): string {
  const numbers = new Map<object, number>();
  const out: string[] = [];
  /* And the scratch a ray is cast with, which the camera of every frame writes whatever it shows. */
  const DRAWN = ['carried', 'project', 'scene', 'roads', 'past', 'roams', 'stack'];
  const go = (value: unknown): void => {
    if (typeof value === 'function') return;
    if (typeof value !== 'object' || value === null) return void out.push(String(value));
    const known = numbers.get(value);
    if (known !== undefined) return void out.push(`#${known}`);
    numbers.set(value, numbers.size);
    if (ArrayBuffer.isView(value)) out.push((value as Float32Array).join());
    else if (value instanceof Map || value instanceof Set) {
      for (const [key, one] of value.entries()) {
        if (DRAWN.includes(key as string)) continue;
        go(key);
        if (key !== one) go(one);
      }
    } else
      for (const [key, one] of Object.entries(value)) {
        if (DRAWN.includes(key)) continue;
        out.push(key);
        go(one);
      }
  };
  go(play);
  return out.join('|');
}

/** Two pictures from the same step of the clock may be up to a thirtieth of a second apart, and a ball bounces between. */
const near = (a: ArrayLike<number>, b: ArrayLike<number>, most: number): boolean =>
  Array.from(a).every((v, i) => Math.abs(v - (b[i] as number)) <= most);

describe('the last seconds shown again', () => {
  it('IS WHAT WAS DRAWN, every thing in the place it had at that moment and every joint as it was turned', () => {
    const { play, replay, camera, seen } = played(2.6);
    expect(replay.begin(play, asked())).toBe(true);
    const pose = createPose(3);
    const at = new Float32Array(16);
    let looked = 0;
    const dt = 1 / 144;
    for (; replay.showing; replay.pass(dt, () => undefined)) {
      replay.during(play, () => {
        const moment = play.tick - 1;
        const then = seen.reduce((a, b) =>
          Math.abs(b.at - moment) < Math.abs(a.at - moment) ? b : a,
        );
        if (Math.abs(then.at - moment) > 0.02) return;
        looked += 1;
        for (const id of SHOWN) {
          const was = then.places.get(id);
          const thing = play.having('shape').find((one) => one.id === id) ?? play.find(id);
          /* In the step it comes or goes it is in the nearer picture's, which need not be the nearer of these. */
          const around = seen.filter((one) => Math.abs(one.at - moment) < 1.2);
          if (around.some((one) => one.places.has(id) !== (was !== undefined))) continue;
          expect(thing?.shown === true, `${id} at ${moment}`).toBe(was !== undefined);
          if (was === undefined || thing === undefined) continue;
          expect(near(thing.drawn, was, 0.02), `${id} at ${moment}`).toBe(true);
          expect([...thing.before], id).toEqual([...thing.drawn]);
        }
        replay.aim(play, camera, dt, 0, 1);
        expect(camera.position[0]).toBeCloseTo(then.eye, 1);
        expect(replay.posed(play.find('player') as Thing, pose, at)).toBe(true);
        const arm = 2 * Math.atan2(pose.rotation[5] as number, pose.rotation[7] as number);
        expect(Math.cos(arm - then.arm)).toBeGreaterThan(0.9999);
        expect(at[12]).toBeCloseTo(then.arm, 2);
      });
    }
    expect(looked).toBeGreaterThan(20);
  });

  it('LEAVES THE RUN AS IT WAS, and the run goes on as one that was never shown again does', () => {
    const one = played(2.2);
    const other = played(2.2);
    const before = stateOf(one.play);
    for (const way of ['forwards', 'backwards', 'both'] as const) {
      expect(one.replay.begin(one.play, asked({ way, speed: 0.7, camera: 'camera' }))).toBe(true);
      let frames = 0;
      let unlike = 0;
      for (; one.replay.showing; one.replay.pass(1 / 60, () => undefined)) {
        one.replay.during(one.play, () => {
          one.replay.aim(one.play, one.camera, 1 / 60, 0, 1);
          if (stateOf(one.play) !== before) unlike += 1;
        });
        frames += 1;
      }
      /* What was looked at meanwhile was another moment, or this would prove nothing. */
      expect(unlike).toBeGreaterThan(frames / 2);
      expect(stateOf(one.play)).toBe(before);
      expect(one.play.things.every((thing) => thing.carried === null)).toBe(true);
      expect(one.play.past).toBeNull();
    }
    one.go(4);
    other.go(4);
    /* Where every move is counted, the count goes on over both runs, so it is what is left out of this one. */
    const went = (play: Play): string => stateOf(play).replace(/\|(\w*Revision)\|\d+/g, '|$1');
    expect(went(one.play)).toBe(went(other.play));
  });

  it('PUTS BACK EVERYTHING EVEN WHERE THE DRAWING FAILS', () => {
    const { play, replay } = played(2);
    const before = stateOf(play);
    replay.begin(play, asked());
    expect(() =>
      replay.during(play, () => {
        throw new Error('the device went away');
      }),
    ).toThrow('the device went away');
    expect(stateOf(play)).toBe(before);
  });

  it('GOES FORWARDS TO WHERE THE GAME IS, backwards from there, and there and back again with no shot cut to', () => {
    const { play, replay, camera } = played(2.6);
    const run = (way: ReplayAsked['way'], speed: number) => {
      replay.begin(play, asked({ way, speed, seconds: 1 }));
      const moments: number[] = [];
      let cuts = 0;
      let clock = 0;
      for (; replay.showing; replay.pass(1 / 60, () => undefined)) {
        replay.during(play, () => {
          moments.push(play.tick - 1);
          if (replay.aim(play, camera, 1 / 60, 0, 1)) cuts += 1;
        });
        clock += 1 / 60;
      }
      return { first: moments[0], last: moments.at(-1), cuts, after: replay.takeCut(), clock };
    };
    const now = play.tick - 1;
    const slow = run('forwards', 0.5);
    expect(slow.first).toBeCloseTo(now - 60, 0);
    expect(slow.last).toBeGreaterThan(now - 1.6);
    expect([slow.cuts, slow.after]).toEqual([1, false]);
    expect(slow.clock).toBeCloseTo(2, 1);
    const back = run('backwards', 2);
    expect(back.first).toBeGreaterThan(now - 1.1);
    expect(back.last).toBeLessThan(now - 57);
    expect([back.cuts, back.after]).toEqual([0, true]);
    const both = run('both', 1);
    expect([both.cuts, both.after]).toEqual([0, false]);
    expect(both.clock).toBeCloseTo(2, 1);
  });

  it('WHAT WAS HEARD IS HEARD AGAIN AT ITS MOMENT, as slow and as low as what is seen, and not backwards', () => {
    const { play, replay } = played(2);
    play.step(NO_INPUT);
    replay.heard({ kind: 'sound', file: null, built: 'hit', volume: 1, pitch: 1.5, at: null });
    replay.heard({ kind: 'shake', strength: 1, seconds: 1 });
    for (let i = 0; i < 30; i += 1) play.step(NO_INPUT);
    replay.keep(play, 0, new Camera(), false, []);
    const heard = (way: ReplayAsked['way']): unknown[] => {
      const all: unknown[] = [];
      replay.begin(play, asked({ way, speed: 0.5, seconds: 1 }));
      while (replay.showing)
        replay.pass(1 / 60, (cue) => all.push([cue.kind, 'pitch' in cue && cue.pitch]));
      return all;
    };
    expect(heard('forwards')).toEqual([['sound', 0.75]]);
    expect(heard('backwards')).toEqual([]);
  });

  it('NOTHING IS KEPT IN A GAME THAT NEVER ASKS, and as long as the longest is in one that does', () => {
    const project = game();
    expect(replayIn(project)).toBe(0);
    const { play, replay } = played(1);
    replay.expect(0);
    replay.keep(play, 1, new Camera(), false, []);
    expect(replay.begin(play, asked())).toBe(false);

    const main = project.scenes['main'] as SceneData;
    main.rules = [
      {
        when: { type: 'message', message: 'goal' },
        do: [{ type: 'replay' }, { type: 'replay', seconds: 4.5, way: 'both' }],
      },
    ];
    expect(replayIn(project)).toBe(4.5);
    expect(validate(project)).toEqual([]);
    main.rules[0]?.do.push({ type: 'replay', seconds: 900, camera: 'nobody' });
    expect(replayIn(project)).toBe(10);
    expect(validate(project).length).toBeGreaterThan(0);
  });

  it('A RULE ASKS FOR IT AND CHANGES NOTHING ELSE', () => {
    const run = (more: SceneData['rules']): { cues: unknown[]; state: string } => {
      const project = game();
      (project.scenes['main'] as SceneData).rules.push(...more);
      const play = new Play({ project, scene: 'main' });
      const cues: unknown[] = [];
      for (let i = 0; i < 90; i += 1) {
        play.step(NO_INPUT);
        cues.push(...play.takeCues().filter((cue) => cue.kind === 'replay'));
      }
      return {
        cues,
        state: play.things.map((one) => `${one.id} ${one.node.worldMatrix.join()}`).join(),
      };
    };
    const when = { type: 'after', seconds: 1 };
    const shown = run([
      { when, do: [{ type: 'replay', seconds: 2, way: 'backwards', camera: 'camera' }] },
    ]);
    expect(shown.cues).toEqual([
      { kind: 'replay', seconds: 2, speed: 0.5, way: 'backwards', camera: 'camera' },
    ]);
    expect(shown.state).toBe(run([{ when, do: [] }]).state);
  });
});

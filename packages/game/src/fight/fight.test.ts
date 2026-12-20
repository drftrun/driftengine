/** A fight: what a command is, what a move does to whom, and that a match has an end and the same one every time. */
import { describe, expect, it } from 'vitest';

import { createProject } from '../project/create.ts';
import { inputsOf } from '../project/inputs.ts';
import type { ComponentData, MovesData, ProjectData } from '../project/types.ts';
import { checkMoves, validate } from '../project/validate.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { InputFrame } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { BASIC_MOVES } from './basic.ts';
import { Presses, readCommand } from './commands.ts';
import type { Command } from './commands.ts';
import { actingOf } from '../view/acting.ts';
import { BODY, fighterOf, gapOf } from './fighter.ts';
import type { Fighter } from './fighter.ts';
import { matchOf } from './match.ts';

const ring = (
  first: ComponentData,
  second: ComponentData,
  match: ComponentData | null,
  apart = 1.1,
): ProjectData => {
  const project = createProject('Ring');
  const scene = project.scenes['main'];
  if (scene === undefined) throw new Error('no scene');
  const { ground, camera } = scene.entities;
  scene.entities = {
    ...(ground === undefined ? {} : { ground }),
    camera: {
      ...camera,
      name: 'Camera',
      position: [0, 1.2, 5],
      components: { camera: { kind: 'versus' } },
    },
    a: {
      name: 'Ada',
      position: [-apart / 2, 0, 0],
      tags: ['player'],
      components: { person: {}, fighter: first },
    },
    b: { name: 'Bo', position: [apart / 2, 0, 0], components: { person: {}, fighter: second } },
    ...(match === null ? {} : { match: { name: 'Match', components: { match } } }),
  };
  return project;
};

/** A run with a hand on it: what is held, pressed for one step at a time. */
class Run {
  readonly play: Play;
  readonly a: Fighter;
  readonly b: Fighter;
  readonly heard: string[] = [];
  constructor(project: ProjectData, seed = 1) {
    this.play = new Play({ project, scene: 'main', seed });
    const thing = (id: string) => {
      const found = this.play.find(id);
      if (found === undefined) throw new Error(id);
      return found;
    };
    this.a = fighterOf(this.play, thing('a'));
    this.b = fighterOf(this.play, thing('b'));
    const emit = this.play.rules.emit.bind(this.play.rules);
    this.play.rules.emit = (event) => {
      if (event.type === 'fight') this.heard.push(`${event.who?.id} ${event.what}`);
      emit(event);
    };
  }
  step(frame: Partial<InputFrame> = {}, times = 1): this {
    for (let i = 0; i < times; i += 1) this.play.step({ ...NO_INPUT, ...frame });
    return this;
  }
  press(...names: string[]): this {
    return this.step({ pressed: new Set(names), held: new Set(names) });
  }
  hold(x: number, y = 0, times = 1): this {
    return this.step({ sticks: { move: [x, y] } }, times);
  }
}
const alone = (
  first: ComponentData = {},
  second: ComponentData = { control: 'nobody' },
  apart = 1.1,
) => new Run(ring(first, second, null, apart)).step({}, 3);

describe('a command', () => {
  const command = (typed: string): Command => {
    const read = readCommand(typed);
    if ('why' in read) throw new Error(read.why);
    return read;
  };
  it('is read in words and in their short forms, and says what it does not understand', () => {
    expect(command('down, down-forward, forward + right punch')).toEqual(command('d, df, f+rp'));
    expect(readCommand('forward + elbow')).toEqual({
      why: '“elbow” is neither a way nor one of the four buttons.',
    });
    expect(readCommand('forward')).toEqual({
      why: 'It ends with no button, so nothing sets it off.',
    });
  });
  it('WAITS A MOMENT FOR A FIGHTER WHO IS BUSY, AND NOT LONGER', () => {
    const presses = new Presses();
    const idle = { forward: 0, up: 0, down: new Set<never>(), fresh: new Set<never>() };
    presses.push({
      forward: 0,
      up: 0,
      down: new Set(['left punch']),
      fresh: new Set(['left punch']),
    });
    for (let i = 0; i < 9; i += 1) presses.push(idle);
    expect(presses.match(command('left punch'))).toBe(9);
    presses.push(idle);
    expect(presses.match(command('left punch'))).toBe(-1);
  });
  it('wants its moments in order', () => {
    const go = (ways: readonly (readonly [number, number])[]): number => {
      const presses = new Presses();
      for (const [forward, up] of ways)
        presses.push({ forward, up, down: new Set(), fresh: new Set() });
      const [forward, up] = ways.at(-1) ?? [0, 0];
      presses.push({
        forward,
        up,
        down: new Set(['right punch']),
        fresh: new Set(['right punch']),
      });
      return presses.match(command('down, down-forward, forward + right punch'));
    };
    expect(
      go([
        [0, 0],
        [0, -1],
        [1, -1],
        [1, 0],
      ]),
    ).toBe(0);
    expect(
      go([
        [0, 0],
        [1, -1],
        [0, -1],
        [1, 0],
      ]),
    ).toBe(-1);
  });
});

describe('a blow', () => {
  it('LANDS ON THE STEP ITS ROW SAYS, AND TAKES WHAT IT SAYS', () => {
    const run = alone();
    run.press('left-punch');
    expect(run.a.move?.id).toBe('jab');
    run.step({}, 9);
    expect(run.b.health).toBe(100);
    run.step();
    expect(run.b.health).toBe(95);
    expect(run.heard).toEqual(['b hit', 'a hits']);
  });

  it('IS SEEN TO TAKE HOLD OF WHOEVER IT HITS WHILE IT HOLDS THEM BOTH STILL, and goes on from there', () => {
    const run = alone();
    const moment = (one: Fighter): number => actingOf(one.thing)?.seconds ?? 0;
    run.press('left-punch').step({}, 9);
    run.step();
    expect(run.b.stop).toBeGreaterThan(0);
    const [by, of] = [moment(run.a), moment(run.b)];
    const seen: number[] = [];
    while (run.b.stop > 0) {
      run.step();
      seen.push(moment(run.b));
      /* The steps of whoever is hit have not begun, and whoever hit them waits. */
      expect(run.b.since).toBe(0);
      expect(moment(run.a)).toBe(by);
    }
    expect(seen.length).toBeGreaterThan(3);
    expect(seen[seen.length - 1]).toBeGreaterThan(of + 0.05);
    const last = actingOf(run.b.thing)?.motion;
    for (let i = 0; i < 60 && actingOf(run.b.thing)?.motion === last; i += 1) {
      run.step();
      if (actingOf(run.b.thing)?.motion === last) seen.push(moment(run.b));
    }
    seen.slice(1).forEach((now, i) => expect(now).toBeGreaterThanOrEqual(seen[i] as number));
    expect(seen[seen.length - 1]).toBeCloseTo(last?.seconds ?? 0, 1);
  });

  it('REACHES AS FAR AS ITS ROW SAYS AND NO FURTHER', () => {
    /* A jab reaches 0.95 and steps 0.12, and is measured to a body 0.31 thick. */
    const near = alone({}, { control: 'nobody' }, 1.35);
    near.press('left-punch').step({}, 14);
    expect(near.b.health).toBeLessThan(100);
    const far = alone({}, { control: 'nobody' }, 1.42);
    far.press('left-punch').step({}, 14);
    expect(far.b.health).toBe(100);
  });

  it('leaves whoever is hit later by as many steps as the row says', () => {
    const run = alone();
    run.press('left-punch');
    let first = -1;
    let second = -1;
    for (let i = 0; i < 80 && second < 0; i += 1) {
      run.step();
      if (first < 0 && run.a.state === 'free') first = i;
      if (run.b.state === 'free' && run.b.health < 100) second = i;
    }
    expect(second - first).toBe(8);
  });

  it('IS STOPPED BY THE GUARD FOR ITS HEIGHT AND BY NO OTHER', () => {
    const against = (
      buttons: string[],
      stick: [number, number],
      guard: [number, number],
    ): number => {
      const run = new Run(ring({}, { control: 'second' }, null)).step({}, 3);
      const sticks = { move: stick, 'move-2': guard };
      run.step({ sticks }, 2);
      run.step({ sticks, pressed: new Set(buttons), held: new Set(buttons) });
      run.step({ sticks: { 'move-2': guard } }, 30);
      return run.b.health;
    };
    /* The second player stands on the right, so holding right is holding back. */
    const [standing, crouching] = [
      [1, 0],
      [1, -1],
    ] as [[number, number], [number, number]];
    expect(against(['left-kick'], [0, 0], standing)).toBe(100);
    expect(against(['left-kick'], [0, 0], crouching)).toBeLessThan(100);
    expect(against(['left-kick'], [0, -1], standing)).toBeLessThan(100);
    expect(against(['left-kick'], [0, -1], crouching)).toBe(100);
    /* A high one goes over whoever crouches, guarding or not. */
    expect(against(['left-punch'], [0, 0], [0, -1])).toBe(100);
  });

  it('a throw takes hold of somebody who only guards, and pressing back at once gets out of it', () => {
    const thrown = (answer: boolean): Run => {
      const run = new Run(ring({}, { control: 'second' }, null, 0.8)).step({}, 3);
      const sticks = { 'move-2': [1, 0] as const };
      run.step({ sticks, pressed: new Set(['left-punch', 'right-punch']), held: new Set() });
      for (let i = 0; i < 30 && run.b.state !== 'held'; i += 1) run.step();
      run.step({}, 4);
      if (answer) run.press('left-punch-2');
      return run.step({}, 110);
    };
    expect(thrown(false).b.health).toBe(70);
    const out = thrown(true);
    expect(out.b.health).toBe(100);
    expect(out.heard).toContain('b escapes');
  });

  it('thrown up, somebody can be hit again, each time for less', () => {
    const run = alone({}, { control: 'nobody' }, 0.95);
    run.step({
      sticks: { move: [1, -1] },
      pressed: new Set(['right-punch']),
      held: new Set(['right-punch']),
    });
    for (let i = 0; i < 40 && run.b.state !== 'up'; i += 1) run.step();
    const one = run.b.health;
    expect(one).toBe(87);
    for (let i = 0; i < 70 && run.b.combo < 2; i += 1) run.press('left-punch');
    expect(run.b.combo).toBe(2);
    expect(one - run.b.health).toBeCloseTo(5 * 0.8, 6);
  });
});

describe('walking', () => {
  it('TWO WHO ARE IN EACH OTHER COME APART OVER A FEW STEPS, and not all at once', () => {
    const run = new Run(ring({ control: 'nobody' }, { control: 'nobody' }, null, 0.2));
    let gap = gapOf(run.a, run.b);
    let [most, steps] = [0, 0];
    while (gap < BODY * 2 - 0.02 && steps < 30) {
      run.step();
      most = Math.max(most, gapOf(run.a, run.b) - gap);
      gap = gapOf(run.a, run.b);
      steps += 1;
    }
    /* Four tenths of a metre of it: a third at most in any step, and gone within a fifth of a second. */
    expect(most).toBeLessThan(0.16);
    expect(steps).toBeGreaterThan(4);
    expect(steps).toBeLessThan(12);
  });

  it('two never stand in each other, and each faces the other', () => {
    const run = alone({}, { control: 'nobody' }, 3);
    run.hold(1, 0, 120);
    expect(gapOf(run.a, run.b)).toBeGreaterThanOrEqual(BODY * 2 - 1e-6);
    expect(gapOf(run.a, run.b)).toBeLessThan(BODY * 2 + 0.05);
    expect(Math.sin(run.a.heading)).toBeCloseTo(1, 3);
    expect(Math.sin(run.b.heading)).toBeCloseTo(-1, 3);
  });
  it('a tap up steps round and a longer one leaps', () => {
    const tap = alone().hold(0, 1, 4).hold(0, 0, 25);
    expect(Math.abs(tap.a.thing.z)).toBeGreaterThan(0.3);
    const leap = alone().hold(0, 1, 14);
    expect(leap.a.state).toBe('jump');
    leap.step({}, 70);
    expect(leap.a.thing.y).toBeCloseTo(0, 6);
    expect(leap.a.state).toBe('free');
  });

  it('GOES AS ITS OWN NUMBERS SAY: twice the walk is twice the ground, and a heavier one comes down sooner', () => {
    const walked = (data: ComponentData): number => {
      const run = alone(data, { control: 'nobody' }, 4);
      const from = run.a.thing.x;
      run.hold(1, 0, 30);
      return run.a.thing.x - from;
    };
    expect(walked({ walk: 3.8 }) / walked({})).toBeCloseTo(2, 2);
    const aloft = (data: ComponentData): number => {
      const run = alone(data).hold(0, 1, 14);
      let steps = 0;
      while (run.a.state === 'jump' && steps < 200) {
        run.step();
        steps += 1;
      }
      return steps + 14;
    };
    /* Up at 5.4 and down at 15 is 0.72 s in the air, 43 steps; at 60 it is a quarter of that. */
    const [usual, heavy] = [aloft({}), aloft({ weight: 60 })];
    expect(heavy).toBeLessThan(usual * 0.4);
  });

  it('A TAP IS AS LONG AS THE FIGHTER SAYS: four steps up is a step round, or a leap where a tap is two', () => {
    expect(alone().hold(0, 1, 4).a.state).not.toBe('jump');
    expect(alone({ tap: 2 }).hold(0, 1, 4).a.state).toBe('jump');
  });
});

describe('a match', () => {
  const two = (one: number, other: number, match: ComponentData = {}): ProjectData =>
    ring({ control: 'computer', level: one }, { control: 'computer', level: other }, match, 2.4);
  const through = (project: ProjectData, seed: number): Run => {
    const run = new Run(project, seed);
    for (let i = 0; i < 60 * 400 && run.play.over === null; i += 1) run.step();
    return run;
  };

  it('HAS AN END, AND THE SAME ONE EVERY TIME', () => {
    const [x, y] = [through(two(3, 3), 5), through(two(3, 3), 5)];
    expect(x.play.over).not.toBeNull();
    expect(x.heard.length).toBeGreaterThan(20);
    expect(y.heard).toEqual(x.heard);
    expect(y.play.tick).toBe(x.play.tick);
    expect(y.a.thing.x).toBe(x.a.thing.x);
  });

  it('A HIGHER LEVEL WINS MORE OFTEN', () => {
    let strong = 0;
    for (let seed = 1; seed <= 12; seed += 1) {
      const run = through(two(5, 1, { rounds: 1 }), seed);
      const match = run.play.find('match');
      if (match !== undefined && matchOf(match).wins[0] === 1) strong += 1;
    }
    expect(strong).toBeGreaterThanOrEqual(11);
  });

  it('counts down, stands both still before it, and says what happens in variables', () => {
    const run = new Run(
      ring({}, { control: 'nobody', health: 20 }, { opening: 1, rounds: 1, atEnd: 'rules' }),
    );
    run.hold(1, 0, 30);
    expect(run.a.thing.x).toBeCloseTo(-0.55, 6);
    expect(run.play.variables.get('announce')).toBe('Round 1');
    run.step({}, 40);
    expect(run.play.variables.get('announce')).toBe('Fight!');
    for (let i = 0; i < 400 && run.b.health > 0; i += 1) run.press('right-kick').step({}, 3);
    run.step();
    expect(run.play.pace).toBeLessThan(1);
    expect(run.play.variables.get('announce')).toBe('K.O.');
    run.step({}, 340);
    expect(run.play.pace).toBe(1);
    expect(run.play.variables.get('wins1')).toBe(1);
    expect(run.heard).toContain('a match');
  });

  it('ends at its time with whoever has more left', () => {
    const run = new Run(
      ring({}, { control: 'nobody' }, { opening: 0.1, time: 2, rounds: 1, atEnd: 'rules' }),
    );
    run.step({}, 10).press('left-punch').step({}, 600);
    expect(run.play.variables.get('wins1')).toBe(1);
    expect(run.b.health).toBe(95);
  });

  it('keeps both in its ring', () => {
    const run = new Run(ring({}, { control: 'nobody' }, { opening: 0.1, arena: 3, time: 0 }));
    run.step({}, 10).hold(-1, 0, 300);
    expect(Math.hypot(run.a.thing.x, run.a.thing.z)).toBeCloseTo(3 - BODY, 4);
  });
});

describe('the files', () => {
  it('EVERY MOVE OF THE ALL-ROUND SET CAN BE PRESSED AND IS WHAT ITS TABLE ALLOWS', () => {
    expect(checkMoves(BASIC_MOVES, ['moves', 'basic'])).toEqual([]);
  });
  it('says which string leads nowhere and which buttons are none', () => {
    const set: MovesData = {
      name: 'Bad',
      moves: { one: { name: 'One', data: { input: 'sideways' }, next: [{ move: 'two' }] } },
    };
    expect(checkMoves(set, []).map((one) => one.message)).toEqual([
      'One: “sideways” cannot be pressed. “sideways” is neither a way nor one of the four buttons.',
      'One goes on into “two”, which is not one of these moves.',
    ]);
  });
  it('a fighter brings the buttons it needs, and a second player takes the arrows', () => {
    const one = inputsOf(ring({}, { control: 'computer' }, {}));
    expect(one['left-kick']?.keys).toEqual(['KeyJ']);
    expect(one['move']?.left).toEqual(['KeyA', 'ArrowLeft']);
    expect(one['left-kick-2']).toBeUndefined();
    const two = inputsOf(ring({}, { control: 'second' }, {}));
    expect(two['move']?.left).toEqual(['KeyA']);
    expect(two['move-2']?.left).toEqual(['ArrowLeft']);
    expect(two['left-kick-2']?.pad).toBe(1);
  });
  it('a ring with a match is a project with nothing wrong, and a match with one fighter is not', () => {
    const project = ring({}, { control: 'computer' }, {});
    expect(validate(project)).toEqual([]);
    const scene = project.scenes['main'];
    delete scene?.entities['b'];
    expect(validate(project).map((one) => one.message)).toEqual([
      'Match is a match with only one to fight it. It needs two things with fighter.',
    ]);
  });
});

describe('the view', () => {
  it('HAS THE FIRST ON THE LEFT AS EVERY ROUND BEGINS, and forward is towards the other from either side', () => {
    const run = new Run(ring({}, { control: 'nobody', health: 10 }, { opening: 0.2 }));
    const right = (): number => {
      const { yaw } = run.play.camera;
      return (
        (run.b.thing.x - run.a.thing.x) * Math.cos(yaw) -
        (run.b.thing.z - run.a.thing.z) * Math.sin(yaw)
      );
    };
    run.step({}, 3);
    expect(right()).toBeGreaterThan(1);
    const match = matchOf(run.play.find('match') as NonNullable<ReturnType<Play['find']>>);
    for (let i = 0; i < 900 && match.round < 2; i += 1) run.press('right-kick').step({}, 2);
    expect(match.round).toBe(2);
    run.step();
    expect(right()).toBeGreaterThan(1);
  });
});

describe('a move shown with an animation of the game’s own', () => {
  const own = (
    lands?: number,
    id = 'chop',
  ): { readonly run: Run; readonly seconds: () => number; readonly clip: () => string } => {
    const project = ring({ moves: 'own' }, {}, null);
    project.animations[id] = {
      name: 'Chop',
      length: 1,
      skeleton: 'person',
      bones: {},
      ...(lands === undefined ? {} : { lands }),
    };
    project.moves['own'] = {
      name: 'Own',
      moves: {
        chop: {
          name: 'Chop',
          data: { input: 'left punch', motion: id, startup: 20, active: 2, recovery: 18 },
        },
      },
    };
    const run = new Run(project);
    run.a.wants = 'chop';
    const acting = () => run.a.thing.memory.get('acting') as { seconds: number; clip: string };
    return { run, seconds: () => acting().seconds, clip: () => acting().clip };
  };

  it('LANDS ON THE FRAME THE MOVE CAN HIT, at the moment the animation says, and ends as the move does', () => {
    const { run, seconds } = own(0.3);
    while (run.a.state !== 'move') run.play.step(NO_INPUT);
    while (run.a.since < 20) run.play.step(NO_INPUT);
    expect(seconds()).toBeCloseTo(0.3, 5);
    while (run.a.since < 39) run.play.step(NO_INPUT);
    expect(seconds()).toBeGreaterThan(0.95);
  });

  it('AND IT IS THE GAME’S OWN WHERE THE ENGINE HAS A MOTION BY THE SAME NAME, as it is everywhere else', () => {
    const { run, seconds, clip } = own(0.3, 'jab');
    while (run.a.state !== 'move') run.play.step(NO_INPUT);
    while (run.a.since < 20) run.play.step(NO_INPUT);
    expect(clip()).toBe('jab');
    expect(seconds()).toBeCloseTo(0.3, 5);
  });

  it('and goes through evenly where it does not say', () => {
    const { run, seconds } = own();
    while (run.a.state !== 'move') run.play.step(NO_INPUT);
    while (run.a.since < 20) run.play.step(NO_INPUT);
    expect(seconds()).toBeCloseTo(0.5, 5);
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  tryOut,
  NO_INPUT,
  Play,
  compileScripts,
  linkScripts,
  DriftScripts,
  validate,
} from '@driftengine/game';
import type { ComponentData, Cue, InputFrame, ProjectData, Triple } from '@driftengine/game';
import { TEMPLATES } from './index.ts';

/* A whole race is driven here, step by step: 22 to 28 seconds beside the rest of the suite, which is too near to the thirty it had. */
vi.setConfig({ testTimeout: 120_000 });

interface Run {
  readonly play: Play;
  readonly said: string[];
  readonly cues: Cue[];
  step(steps: number, input?: InputFrame): void;
  /** Stand somewhere, for a moment. */
  at(place: Triple, input?: InputFrame): void;
  readonly won: string | null;
}

async function start(project: ProjectData): Promise<Run> {
  const said: string[] = [];
  const cues: Cue[] = [];
  const compiled = await compileScripts(project.scripts);
  expect(compiled.diagnostics).toEqual([]);
  const scripts =
    compiled.scripts.length === 0
      ? null
      : new DriftScripts(await linkScripts(compiled.scripts), (path, message) =>
          said.push(`${path}: ${message}`),
        );
  const play = new Play({ project, scene: project.game.start, scripts });
  const run: Run = {
    play,
    said,
    cues,
    step: (steps, input = NO_INPUT) => {
      for (let i = 0; i < steps && play.over === null; i += 1) {
        play.step(i === 0 ? input : { ...input, pressed: new Set() });
        for (const cue of play.takeCues()) {
          cues.push(cue);
          if (cue.kind === 'log') said.push(cue.text);
        }
      }
    },
    at: (place, input) => {
      const [player] = play.tagged('player');
      if (player !== undefined) play.teleport(player, ...place);
      run.step(12, input);
    },
    get won() {
      return cues.find((one) => one.kind === 'over' && one.won)?.kind === 'over'
        ? ((cues.find((one) => one.kind === 'over') as { text: string }).text ?? '')
        : null;
    },
  };
  return run;
}

const placeOf = (project: ProjectData, id: string): Triple =>
  project.scenes[project.game.start]?.entities[id]?.position ?? [0, 0, 0];

describe('the games people start from', () => {
  it.each(TEMPLATES)(
    '$name HAS NOTHING WRONG IN IT, and runs ten seconds without a word of complaint',
    async ({ make }) => {
      const project = make();
      const compiled = await compileScripts(project.scripts);
      expect(validate(project, new Set(compiled.components.map((one) => one.name)))).toEqual([]);
      const run = await start(project);
      run.step(600);
      expect(run.said).toEqual([]);
      const [player] = run.play.tagged('player');
      expect(player?.gone).toBe(false);
      expect(player?.y).toBeGreaterThan(-1);
    },
  );

  const template = (id: string): ProjectData =>
    (TEMPLATES.find((one) => one.id === id) as (typeof TEMPLATES)[number]).make();

  it('Star Garden is won by every star', async () => {
    const project = template('garden');
    const run = await start(project);
    for (let i = 1; i <= 9; i += 1) run.at(placeOf(project, `star-${i}`));
    run.step(120);
    expect(run.won).toBe('Every star is home.');
  });

  it('Cloud Steps is won at the bell', async () => {
    const run = await start(template('steps'));
    run.at(placeOf(template('steps'), 'bell'));
    run.step(120);
    expect(run.won).toContain('You rang the bell');
  });

  it('Night Shift is won by thirty robots, and its bolts switch them off', async () => {
    const run = await start(template('arena'));
    for (let i = 0; i < 900 && run.won === null; i += 1) {
      const [player] = run.play.tagged('player');
      /* One after another, because the nearest may stand behind a crate. */
      const robots = run.play.tagged('robot');
      const robot = robots[i % Math.max(1, robots.length)];
      const walker = player?.memory.get('walker') as { heading: number } | undefined;
      if (player !== undefined && robot !== undefined && walker !== undefined)
        walker.heading = Math.atan2(robot.x - player.x, robot.z - player.z);
      player?.components.set('health', {
        ...player.components.get('health'),
        hurtBy: '',
      } as ComponentData);
      run.step(10, { ...NO_INPUT, held: new Set(['fire']) });
    }
    expect(run.won).toBe('The floor is quiet.');
  });

  it('Night Shift has a bench that fits what scrap pays for, once, and holds the floor meanwhile', () => {
    const project = template('arena');
    project.game.variables['scrap'] = 8;
    const run = tryOut(project, {
      seconds: 8,
      watch: ['door-north'],
      inputs: [
        { at: 0, for: 1.2, go_to: 'bench' },
        { at: 1.4, for: 0.1, hold: ['use'] },
        { at: 2, press: 'A quicker trigger' },
        { at: 2.5, press: 'Lighter boots' },
        { at: 3, press: 'Back to work' },
      ],
    });
    expect(run.text).toContain('scrap 8 → 2');
    expect(run.text).toContain('quick false → true');
    expect(run.text).not.toContain('light false → true');
  });

  it('Dock Nine is won by fifteen guards, with a rifle that has to be loaded again', async () => {
    const run = await start(template('harbour'));
    run.step(120);
    const { play } = run;
    let empty = 0;
    for (let i = 0; i < 400 && run.won === null; i += 1) {
      const [me] = play.tagged('player');
      const [guard] = play.tagged('guard');
      if (me === undefined) break;
      (me.components.get('health') as ComponentData)['hurtBy'] = '';
      play.teleport(me, 0, 0.1, -20.5);
      /* Down the yard, and a guard where the cross is: the camera is over the right shoulder. */
      play.camera.yaw = Math.PI;
      play.camera.pitch = 0;
      if (guard !== undefined) play.teleport(guard, -0.62, 0.1, -14);
      const left = play.number('rounds');
      if (left === 0) empty += 1;
      run.step(10, {
        ...NO_INPUT,
        held: new Set(left === 0 ? ['reload'] : ['fire']),
        pressed: new Set(left === 0 ? ['reload'] : []),
      });
    }
    expect(run.won).toBe('The yard is yours.');
    expect(empty).toBeGreaterThan(0);
  });

  it('Hill Rally is won through every gate in order, and not out of it', async () => {
    const project = template('rally');
    const run = await start(project);
    const through = (i: number): void => {
      const [x, , z] = placeOf(project, `gate-${i}`);
      run.at([x, 3, z]);
    };
    through(3);
    expect(run.play.number('gate')).toBe(0);
    for (let i = 1; i <= 10; i += 1) through(i);
    expect(run.play.number('gate')).toBe(10);
    expect(run.won).toContain('Home in');
  });

  it('The Weight Room opens its door to two crates and shuts it when one is taken off', async () => {
    const project = template('crates');
    const run = await start(project);
    const put = (crate: string, at: Triple): void => {
      const one = run.play.find(crate);
      if (one !== undefined) run.play.teleport(one, ...at);
      run.step(150);
    };
    put('crate-1', [-5.5, 0.62, -5]);
    expect(run.play.find('door')?.y).toBeCloseTo(1.5, 1);
    put('crate-2', [5.5, 0.62, -5]);
    expect(run.play.find('door')?.y).toBeGreaterThan(4);
    put('crate-2', [5.5, 0.62, 2]);
    expect(run.play.find('door')?.y).toBeLessThan(2);
    run.at([0, 0.9, -16.6]);
    expect(run.won).toContain('Out.');
  });

  it('The Last Lantern is won at the door, once all four are lit', async () => {
    const project = template('lanterns');
    const run = await start(project);
    const use: InputFrame = { ...NO_INPUT, pressed: new Set(['use']) };
    run.at([0, 1, -37.8]);
    expect(run.won).toBeNull();
    for (let i = 1; i <= 4; i += 1) {
      const [x, , z] = placeOf(project, `lantern-${i}`);
      run.at([x - Math.sign(x) * 1.2, 1, z], NO_INPUT);
      run.step(5, use);
    }
    expect(run.play.number('lit')).toBe(4);
    run.at([0, 1, -30]);
    run.at([0, 1, -37.8]);
    expect(run.won).toBe('The door was open all along.');
  });

  it('The Keeper is won by six barrels and the landing, and lost to the fog', async () => {
    const project = template('keeper');
    const run = await start(project);
    run.at(placeOf(project, 'landing'));
    run.step(30);
    expect(run.won).toBeNull();
    for (let i = 1; i <= 6; i += 1) run.at(placeOf(project, `barrel-${i}`));
    run.at([0, 0, 0]);
    run.at(placeOf(project, 'landing'));
    run.step(60);
    expect(run.won).toBe('The lamp burns till morning.');

    const still = tryOut(template('keeper'), { seconds: 90 });
    expect(still.won).toBe(false);
  });

  it('The Keeper can be rowed home with time to spare', () => {
    const project = template('keeper');
    /* Straight from one to the next, as fast as a boat that has to turn goes. */
    let at = 0.5;
    let from = placeOf(project, 'player');
    const inputs = [2, 3, 6, 5, 4, 1, 0].map((i) => {
      const id = i === 0 ? 'landing' : `barrel-${i}`;
      const to = placeOf(project, id);
      const long = Math.hypot(to[0] - from[0], to[2] - from[2]) / 5.2 + 1.6;
      const one = { at, for: long, go_to: id };
      [at, from] = [at + long, to];
      return one;
    });
    const run = tryOut(project, { seconds: 80, inputs });
    expect(run.text).toContain('The lamp burns till morning.');
    expect(run.won).toBe(true);
    expect(run.seconds).toBeLessThan(60);
  });

  it('Paper Coast is won at the kite', async () => {
    const run = await start(template('paper'));
    run.at([81.5, 3.6, 0]);
    run.step(90);
    expect(run.won).toContain('Got it');
  });

  it('Dusk Ring is won by three fights, the first of them by a string a beginner can press', async () => {
    const run = await start(TEMPLATES.find((one) => one.id === 'dusk')?.make() as ProjectData);
    const hand = (): InputFrame => {
      const beat = run.play.tick % 22;
      const names =
        beat === 0
          ? ['left-punch']
          : beat === 9
            ? ['right-punch']
            : beat === 16
              ? ['left-kick']
              : [];
      const way = run.play.tick % 90 < 60 ? 1 : -1;
      return {
        ...NO_INPUT,
        sticks: { move: [way, 0] },
        pressed: new Set(names),
        held: new Set(names),
      };
    };
    const ended = (): Cue | undefined =>
      run.cues.find((one) => one.kind === 'scene' || one.kind === 'over');
    for (let i = 0; i < 60 * 240 && ended() === undefined; i += 1) run.step(1, hand());
    expect(run.said).toEqual([]);
    expect(ended()).toMatchObject({ kind: 'scene', scene: 'second' });
    /* And the last of the three ends the game for whoever wins it. */
    const project = TEMPLATES.find((one) => one.id === 'dusk')?.make() as ProjectData;
    const third = new Play({ project, scene: 'third', seed: 2 });
    const [me, foe] = [third.find('player'), third.find('foe')];
    if (me === undefined || foe === undefined) throw new Error('nobody');
    Object.assign(me.data('fighter'), { control: 'computer', level: 5 });
    Object.assign(foe.data('fighter'), { level: 1 });
    for (let i = 0; i < 60 * 400 && third.over === null; i += 1) third.step(NO_INPUT);
    expect(third.over).toBe('won');
  });

  it('Neon Mile is won by somebody who drives well and lost by one who does not go', async () => {
    const race = async (drives: boolean): Promise<Run> => {
      const run = await start(TEMPLATES.find((one) => one.id === 'neon')?.make() as ProjectData);
      const [me] = run.play.tagged('player');
      if (me !== undefined && drives)
        Object.assign(me.data('vehicle'), { control: 'rival', skill: 1 });
      run.step(60 * 60 * 4);
      return run;
    };
    const run = await race(true);
    expect(run.won).toMatch(/^You came (1st|2nd|3rd)$/);
    expect(run.play.number('lap')).toBe(3);
    expect((await race(false)).won).toBeNull();
  });
});

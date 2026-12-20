import { NO_INPUT, Play, seatFor, sumOf } from '@driftengine/game';
import type { InputFrame } from '@driftengine/game';
import { expect, it } from 'vitest';
import { dusk } from './dusk.ts';
import { harbour } from './harbour.ts';

const press = (button: string, step: number, move: [number, number] = [0, 0]): InputFrame => ({
  ...NO_INPUT,
  sticks: { move },
  held: new Set(step % 40 < 4 ? [button] : []),
  pressed: new Set(step % 40 === 0 ? [button] : []),
});

it('SOMEBODY WHO COMES TO A FIGHT TAKES THE COMPUTER’S PLACE, and gives it back when they go', () => {
  const project = dusk();
  project.game.online = { players: 2, way: 'together' };
  const play = new Play({
    project,
    scene: project.game.start,
    seats: [seatFor(1, 'Ana'), seatFor(2, 'Bo')],
    me: 1,
    role: 'together',
  });
  const [ana, bo] = play.seats;
  expect([ana?.thing?.id, bo?.thing?.id]).toEqual(['player', 'foe']);
  expect(bo?.thing?.text('fighter', 'control')).toBe('second');
  for (let i = 0; i < 400; i += 1) {
    if (bo !== undefined) bo.input = press('right-punch', i, [-1, 0]);
    play.step(NO_INPUT);
  }
  /* Bo walked up and hit: what one of them presses is what their fighter does. */
  expect(play.number('health1')).toBeLessThan(
    Number(play.project.game.variables['health1'] ?? 1e9),
  );
  expect(sumOf(play)).toBeGreaterThan(0);
  play.quit(2);
  expect(play.find('foe')?.text('fighter', 'control')).toBe('computer');
  expect(play.find('foe')?.seat).toBe(-1);
});

it('IN DOCK NINE WHOEVER SHOOTS ANOTHER HAS THE POINTS AND THE ROUNDS THAT ARE GONE, and who was shot starts elsewhere', () => {
  const project = harbour();
  /* Nobody else in the yard. */
  delete project.scenes['yard']?.entities['gate'];
  const play = new Play({
    project,
    scene: 'yard',
    seats: [seatFor(1, 'Ana'), seatFor(2, 'Bo')],
    me: 1,
    role: 'together',
  });
  const [ana, bo] = play.seats;
  const [one, two] = [ana?.thing, bo?.thing];
  if (ana === undefined || bo === undefined || !one || !two) throw new Error('two came');
  expect(ana.color).not.toBe(bo.color);
  for (let i = 0; i < 200 && play.number('points', bo) === 0; i += 1) {
    play.teleport(two, 0, 0.1, -20.5);
    if (play.number('points', bo) === 0) play.teleport(one, -0.62, 0.1, -14);
    bo.yaw = Math.PI;
    bo.pitch = 0;
    bo.input = { ...NO_INPUT, held: new Set(['fire']) };
    play.step(NO_INPUT);
  }
  expect([play.number('points', ana), play.number('points', bo)]).toEqual([0, 2]);
  expect(play.number('rounds', bo)).toBeLessThan(14);
  expect(play.number('rounds', ana)).toBe(14);
  expect(Math.hypot(one.x + 0.62, one.z + 14)).toBeGreaterThan(5);
});

it('WHO WINS A FIGHT OR A RACE IS WHO WON IT, and not the one they won it against', () => {
  const project = dusk();
  project.game.online = { players: 2, way: 'together' };
  project.game.variables['people'] = 2;
  const ended = (type: 'fight' | 'race', what: string, winner: 0 | 1): unknown => {
    const scene = project.scenes[project.game.start];
    if (scene !== undefined && type === 'race')
      scene.rules = ['player', 'foe'].map(
        (who) =>
          ({ when: { type, who, what }, do: [{ type: 'win', text: `${who} wins` }] }) as never,
      );
    const play = new Play({
      project,
      scene: project.game.start,
      seats: [seatFor(1, 'Ana'), seatFor(2, 'Bo')],
      me: 1,
      role: 'together',
    });
    play.step(NO_INPUT);
    const both = play.seats.map((one) => one.thing);
    const [who, by] = [both[winner], both[1 - winner]];
    if (!who || !by) throw new Error('two came');
    play.rules.emit(type === 'fight' ? { type, what, who, by } : { type, what, who });
    for (let i = 0; i < 3; i += 1) play.step(NO_INPUT);
    const over = play.takeCues().find((cue) => cue.kind === 'over');
    return over?.kind === 'over' ? [over.won, over.whose] : null;
  };
  for (const [type, what] of [
    ['fight', 'match'],
    ['race', 'finishes'],
  ] as const)
    expect([type, ended(type, what, 0), ended(type, what, 1)]).toEqual([
      type,
      [true, 1],
      [true, 2],
    ]);
});

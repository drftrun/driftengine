import { Memento, NO_INPUT, Play, hostFor, sumOf } from '@driftengine/game';
import type { InputFrame, ProjectData } from '@driftengine/game';
import { compileScripts, linkScripts } from '@driftengine/game';
import { expect, it } from 'vitest';
import { TEMPLATES } from './index.ts';

const hands = (step: number): InputFrame => ({
  ...NO_INPUT,
  sticks: { move: [Math.sin(step / 31), Math.cos(step / 47)], 'move-2': [Math.cos(step / 23), 0] },
  held: new Set([
    ...(step % 70 < 6 ? ['jump'] : []),
    ...(step % 24 < 12 ? ['fire'] : []),
    ...(step % 37 < 4 ? ['punch1'] : []),
    ...(step % 53 < 4 ? ['kick2'] : []),
  ]),
  pressed: new Set([
    ...(step % 70 === 0 ? ['jump', 'use'] : []),
    ...(step % 37 === 0 ? ['punch1'] : []),
    ...(step % 53 === 0 ? ['kick2'] : []),
  ]),
  look: [0.004, 0],
});

async function running(project: ProjectData): Promise<Play> {
  const { scripts } = await compileScripts(project.scripts);
  const host = hostFor({ scripts: await linkScripts(scripts), code: null, say: () => undefined });
  return new Play({ project, scene: project.game.start, scripts: host });
}

/** Every number there is to compare, and not only where things stand. */
const told = (play: Play): string =>
  JSON.stringify([
    sumOf(play),
    [...play.variables],
    play.camera.yaw,
    play.things.map((one) => [one.id, one.hidden, [...one.node.rotation], [...one.components]]),
  ]);

/*
 * What playing on from a guess stands on: a run that is put back and played again with the same hands is the same run. Held
 * against every game there is to start from, with their fights, races, scripts and all, since nobody lists what state is.
 */
it.each(TEMPLATES.map((one) => [one.name, one] as const))(
  'A RUN PUT BACK AND PLAYED AGAIN IS THE SAME RUN: %s',
  async (_, template) => {
    const play = await running(template.make());
    for (let i = 0; i < 200; i += 1) play.step(hands(i));
    const kept = Memento.of(play);
    const first: string[] = [];
    for (let i = 200; i < 290; i += 1) {
      play.step(hands(i));
      first.push(told(play));
    }
    /* Something else happens first, as it does when a guess was wrong. */
    kept.restore();
    for (let i = 0; i < 40; i += 1) play.step(hands(i * 7 + 3));
    kept.restore();
    expect(play.tick).toBe(200);
    for (let i = 200; i < 290; i += 1) {
      play.step(hands(i));
      expect(told(play) === first[i - 200], `step ${i}`).toBe(true);
    }
    play.dispose();
  },
);

it('costs little enough to be done every step, in a game that is played so', async () => {
  const ring = TEMPLATES.find((one) => one.id === 'dusk');
  if (ring === undefined) throw new Error('the fight is among them');
  const play = await running(ring.make());
  for (let i = 0; i < 120; i += 1) play.step(hands(i));
  const from = performance.now();
  for (let i = 0; i < 60; i += 1) Memento.of(play);
  const each = (performance.now() - from) / 60;
  console.log(`${each.toFixed(2)} ms, ${Memento.of(play).size} things kept`);
  expect(each).toBeLessThan(8);
});

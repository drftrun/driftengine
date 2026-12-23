import { createPose } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { describe, expect, it } from 'vitest';

import { enter, fighterOf } from '../fight/fighter.ts';
import { createPlaced } from '../people/posture.ts';
import { playMotion } from '../people/playMotion.ts';
import { JOINTS, indexOf, ordinaryRig } from '../people/rig.ts';
import { createProject } from '../project/create.ts';
import type { ComponentData, ProjectData } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { KnockedOut } from './knockedOut.ts';

function fight(
  fighter: ComponentData = {},
  animations: ProjectData['animations'] = {},
): { readonly play: Play; readonly ana: Thing } {
  const empty = createProject('Fight');
  const { start } = empty.game;
  const of = (x: number, more: ComponentData) => ({
    name: 'Somebody',
    position: [x, 0, 0] as [number, number, number],
    components: { person: {}, fighter: { control: 'nobody', knockedOut: 'limp', ...more } },
  });
  const project: ProjectData = {
    ...empty,
    animations,
    scenes: {
      [start]: {
        ...(empty.scenes[start] as ProjectData['scenes'][string]),
        entities: {
          ana: of(-1, fighter),
          ben: of(1, {}),
          match: { name: 'Match', components: { match: { opening: 0.1, fallen: 40, result: 60 } } },
        },
      },
    },
  };
  const play = new Play({ project, scene: start, model: () => undefined });
  play.settle();
  return { play, ana: play.find('ana') as Thing };
}
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const standing = (): Pose => {
  const placed = createPlaced(createPose(JOINTS.length));
  playMotion(ordinaryRig(), 'guard', 0, placed);
  return placed.pose;
};
/** How high their hips are as they are drawn. */
const hips = (pose: Pose): number => pose.translation[indexOf('hips') * 3 + 1] as number;

describe('a fighter knocked out', () => {
  it('IS DRAWN AS THEY FIGHT UNTIL THEY ARE, falls the way they were thrown, and stands again when a round begins', () => {
    const { play, ana } = fight();
    const out = new KnockedOut(ordinaryRig());
    const pose = standing();
    const frame = (n: number): Pose => {
      let shown = pose;
      for (let i = 0; i < n; i += 1) {
        play.step(NO_INPUT);
        shown = out.follow(play, ana, pose, IDENTITY);
      }
      return shown;
    };
    expect(frame(30)).toEqual(pose);
    const fighter = fighterOf(play, ana);
    fighter.health = 1;
    expect(frame(3)).toEqual(pose);
    /* As a blow leaves them: down, and pushed. */
    enter(fighter, 'down', 60);
    fighter.health = 0;
    fighter.vx = -6;
    const first = frame(1);
    expect(hips(first)).toBeGreaterThan(0.7);
    const lies = frame(39);
    expect(hips(lies)).toBeLessThan(0.65);
    expect(lies.translation[0]).toBeLessThan(-0.1);
    /* Where they are for the fight is not where they fell to. */
    expect(ana.x).toBeGreaterThan(-3);
    fighter.health = 100;
    expect(frame(1)).toEqual(pose);
  });

  it('goes no further while the run stands still, however often it is drawn', () => {
    const { play, ana } = fight();
    const out = new KnockedOut(ordinaryRig());
    const pose = standing();
    for (let i = 0; i < 10; i += 1) {
      play.step(NO_INPUT);
      out.follow(play, ana, pose, IDENTITY);
    }
    fighterOf(play, ana).health = 0;
    for (let i = 0; i < 12; i += 1) {
      play.step(NO_INPUT);
      out.follow(play, ana, pose, IDENTITY);
    }
    out.follow(play, ana, pose, IDENTITY);
    const still = out.follow(play, ana, pose, IDENTITY).rotation.slice();
    for (let i = 0; i < 30; i += 1) out.follow(play, ana, pose, IDENTITY);
    expect(out.follow(play, ana, pose, IDENTITY).rotation).toEqual(still);
  });
});

describe('what a fighter does before a round and after one', () => {
  const own = { name: 'Bows', length: 3, skeleton: 'person', bones: {} };
  const doing = (
    thing: Thing,
  ): { readonly clip: string; readonly motion: { readonly seconds: number } } =>
    thing.memory.get('acting') as { clip: string; motion: { seconds: number } };

  it('IS WHAT THEIR MAKER CHOSE, an animation of the game or a motion of the engine, and the engine’s own where nothing was', () => {
    const { play, ana } = fight({ opens: 'bows', wins: 'bows' }, { bows: own });
    play.step(NO_INPUT);
    expect(doing(ana)).toMatchObject({ clip: 'bows', motion: { seconds: 3 } });
    expect(doing(play.find('ben') as Thing).clip).toBe('');
    for (let i = 0; i < 20; i += 1) play.step(NO_INPUT);
    fighterOf(play, play.find('ben') as Thing).health = 0;
    for (let i = 0; i < 150 && doing(ana).clip !== 'bows'; i += 1) play.step(NO_INPUT);
    expect(doing(ana)).toMatchObject({ clip: 'bows' });
  });
});

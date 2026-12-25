/** Two who fight, as they are drawn: a blow stops at whom it hits, and the fight itself knows nothing of it. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { MeshHandle, RendererApi } from '@driftengine/core';

import { begin, fighterOf, stand } from '../fight/fighter.ts';
import { createProject } from '../project/create.ts';
import type { ProjectData } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { keepApart, limbsOf } from './apart.ts';
import type { Aside, Parted } from './apart.ts';
import type { Images } from './images.ts';
import type { Models } from './models.ts';
import { People } from './people.ts';
import { figureOf } from '../people/figure.ts';
import { restOfRig } from '../people/limits.ts';
import { ORDINARY } from '../people/look.ts';
import { JOINTS, SKELETON_JOINTS } from '../people/rig.ts';
import { solidOf } from '../people/solid.ts';
import { Skeleton, createPose } from '@driftengine/animation';

const renderer = {
  createMesh: () => ({}) as MeshHandle,
  disposeMesh: () => undefined,
} as unknown as RendererApi;
const noFiles = { borrowed: () => null } as unknown as Models;

function ring(isSolid: boolean): ProjectData {
  const project = createProject('Ring');
  const scene = project.scenes[project.game.start];
  const ground = scene?.entities['ground'];
  if (scene === undefined || ground === undefined) throw new Error('no ground');
  const one = (name: string, x: number) => ({
    name,
    position: [x, 0, 0] as [number, number, number],
    components: { person: { solid: isSolid, joints: 'hard' }, fighter: { control: 'none' } },
  });
  scene.entities = { ground, a: one('Ada', -0.5), b: one('Bo', 0.5) };
  return project;
}

const figure = figureOf(ORDINARY);
const solid = solidOf(figure);

/** A blow of the first against the second from so near: in how many pictures any limb is deeper in them than flesh gives, and where the two stand after. */
async function blow(move: string, gap: number, isSolid: boolean) {
  const people = new People(renderer, noFiles, {} as unknown as Images);
  const project = ring(isSolid);
  await people.prepare(project);
  const play = new Play({ project, scene: project.game.start, seed: 5 });
  play.settle();
  const [a, b] = ['a', 'b'].map((id) => fighterOf(play, play.find(id) as Thing));
  if (a === undefined || b === undefined) throw new Error('nobody');
  const draw = (): void => people.update(play, 1, 1 / 60);
  for (let i = 0; i < 5; i += 1) {
    play.step(NO_INPUT);
    draw();
  }
  stand(a, -gap / 2, a.floor, 0);
  stand(b, gap / 2, b.floor, 0);
  const told = a.moves.get(move);
  if (told === undefined) throw new Error(move);
  begin(play, a, told);
  /* Asked of bodies of their own, posed as the two were drawn. */
  const [mine, theirs] = [0, 1].map(() => {
    const skeleton = new Skeleton(SKELETON_JOINTS, figure.rig.inverseBind);
    skeleton.applyPose(restOfRig(figure.rig));
    return { skeleton, touch: limbsOf(skeleton, solid, null), at: new Float32Array(16) };
  }) as [Posed, Posed];
  let through = 0;
  for (let i = 0; i < 40; i += 1) {
    play.step(NO_INPUT);
    draw();
    for (const [one, id] of [
      [mine, 'a'],
      [theirs, 'b'],
    ] as const) {
      const drawn = people.posed(play.find(id) as Thing);
      if (drawn === null) throw new Error(`${id} was not drawn`);
      one.skeleton.applyPose(drawn.shown);
      one.at.set(drawn.at);
    }
    const of = { touch: theirs.touch, model: theirs.at, mine: mine.at };
    let deepest = -1;
    for (const limb of ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const)
      deepest = Math.max(deepest, mine.touch.deepestIn(limb, of));
    if (deepest > 0.03) through += 1;
  }
  people.dispose();
  return { through, met: a.met, ends: [a.thing.x, a.thing.z, b.thing.x, b.thing.z, b.health] };
}
interface Posed {
  readonly skeleton: Skeleton;
  readonly touch: ReturnType<typeof limbsOf>;
  readonly at: Float32Array;
}

describe('two who fight', () => {
  const seen: Record<string, Awaited<ReturnType<typeof blow>>> = {};
  beforeAll(async () => {
    for (const move of ['jab', 'front-kick'])
      for (const isSolid of [false, true])
        seen[`${move} ${isSolid}`] = await blow(move, 1, isSolid);
  }, 60_000);

  it('A BLOW STOPS AT WHOM IT HITS as it is drawn, where it went through them for a third of a second', () => {
    for (const move of ['jab', 'front-kick']) {
      expect(seen[`${move} true`]?.met, move).toBe('hit');
      const went = seen[`${move} false`]?.through ?? 0;
      expect(went, move).toBeGreaterThan(12);
      /* Not in none: whoever is hit folds over what hit them, and their arms are brushed aside by it. */
      expect(seen[`${move} true`]?.through, move).toBeLessThan(went / 2);
    }
  });

  it('AND THE FIGHT IS THE SAME TO THE LAST BIT: where they stand, and what it cost', () => {
    for (const move of ['jab', 'front-kick'])
      expect(seen[`${move} true`]?.ends).toEqual(seen[`${move} false`]?.ends);
  });
});

describe('TWO WHO PASS EACH OTHER CLOSE BY GO ROUND EACH OTHER', () => {
  const rest = restOfRig(figure.rig);
  const body = (): Parted & { readonly skeleton: Skeleton } => {
    const skeleton = new Skeleton(SKELETON_JOINTS, figure.rig.inverseBind);
    return {
      skeleton,
      touch: limbsOf(skeleton, solid, null),
      pose: createPose(JOINTS.length),
      at: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
      stoppedBy: undefined,
    };
  };

  /** The farthest that either is moved from one picture to the next beyond their own way, in metres, and the farthest they are drawn from where they are. */
  function passed(beside: number, speed: number): { jump: number; most: number } {
    const [one, two] = [body(), body()];
    const aside: Aside = { much: 0, speed: 0, x: 0, z: 0 };
    let jump = 0;
    let most = 0;
    let was: readonly [number, number] | null = null;
    for (let x = -0.7; x < 0.8; x += speed / 60) {
      for (const each of [one, two]) {
        each.pose?.translation.set(rest.translation);
        each.pose?.rotation.set(rest.rotation);
        each.pose?.scale.set(rest.scale);
        each.skeleton.applyPose(rest);
      }
      one.at[12] = x;
      one.at[14] = beside;
      two.at[12] = 0;
      two.at[14] = 0;
      keepApart(one, two, aside, true, 1 / 60);
      const now = [one.at[12] - x, one.at[14] - beside] as const;
      if (was !== null) jump = Math.max(jump, Math.hypot(now[0] - was[0], now[1] - was[1]));
      most = Math.max(most, Math.hypot(now[0], now[1]));
      was = now;
    }
    return { jump, most };
  }

  it('and does not come out on the other side of whom they pass from one picture to the next', () => {
    /* Right through the middle of them as well, where there is no line between the two. */
    for (const beside of [0, 0.02, 0.1])
      for (const speed of [1.5, 4]) {
        const { jump, most } = passed(beside, speed);
        const what = `${beside * 100} cm beside at ${speed} m a second`;
        expect(most, what).toBeGreaterThan(0.05);
        expect(jump, what).toBeLessThan(0.07);
      }
  }, 60_000);
});

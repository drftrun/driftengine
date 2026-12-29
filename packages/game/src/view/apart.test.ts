/** Two who fight, as they are drawn: a blow stops at whom it hits, and the fight itself knows nothing of it. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { MeshHandle, RendererApi } from '@driftengine/core';

import { begin, enter, fighterOf, show, stand } from '../fight/fighter.ts';
import { createProject } from '../project/create.ts';
import type { ProjectData } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { limbsOf } from './apart.ts';
import type { Parted } from './apart.ts';
import type { Images } from './images.ts';
import type { Models } from './models.ts';
import { People } from './people.ts';
import { figureOf } from '../people/figure.ts';
import { restOfRig } from '../people/limits.ts';
import { ORDINARY } from '../people/look.ts';
import { JOINTS, SKELETON_JOINTS } from '../people/rig.ts';
import { solidOf } from '../people/solid.ts';
import { KeptApart, Skeleton, createPose } from '@driftengine/animation';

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

/** A blow of the first against the second from so near: how much deeper in them than flesh gives its limbs are, in metres over all of its pictures, and where the two stand after. */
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
    through += Math.max(0, deepest - 0.03);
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
      expect(went, move).toBeGreaterThan(0.5);
      /*
       * Not in none: whoever is hit folds over what hit them, their arms are brushed aside by it, and the leg they stand on stays where it is. How much
       * and not how often, since a shin that touches a planted leg for longer is no blow that goes through anybody. And a forearm that guards has
       * nowhere to go between a fist and its own chest: that is most of what is left of the jab, four centimetres of one arm in another.
       */
      /* The kick has more of it than the jab: whoever is hit steps back evenly, so the leg they stood on is in its way for two pictures more. */
      expect(seen[`${move} true`]?.through, move).toBeLessThan(went / 2.5);
    }
  });

  it('AND THE FIGHT IS THE SAME TO THE LAST BIT: where they stand, and what it cost', () => {
    for (const move of ['jab', 'front-kick'])
      expect(seen[`${move} true`]?.ends).toEqual(seen[`${move} false`]?.ends);
  });
});

it('WHOEVER IS HIT WITH A LEG UP BRINGS IT DOWN AS A LEG COMES DOWN, and does not have it on the floor in the next picture', async () => {
  const people = new People(renderer, noFiles, {} as unknown as Images);
  const project = ring(false);
  await people.prepare(project);
  const play = new Play({ project, scene: project.game.start, seed: 5 });
  play.settle();
  const [a, b] = ['a', 'b'].map((id) => fighterOf(play, play.find(id) as Thing));
  if (a === undefined || b === undefined) throw new Error('nobody');
  const skeleton = new Skeleton(SKELETON_JOINTS, figure.rig.inverseBind);
  const feet = (['leftFoot', 'rightFoot'] as const).map((name) => JOINTS.indexOf(name) * 16 + 12);
  const drawn = (): number[] => {
    people.update(play, 1, 1 / 60);
    const now = people.posed(b.thing);
    if (now === null) throw new Error('nobody');
    skeleton.applyPose(now.shown);
    return feet.flatMap((o) => [...skeleton.world.subarray(o, o + 3)]);
  };
  const kick = b.moves.get('round-kick') ?? b.moves.get('front-kick');
  if (kick === undefined) throw new Error('no kick');
  begin(play, b, kick);
  for (let i = 0; i < kick.startup; i += 1) {
    play.step(NO_INPUT);
    drawn();
  }
  let last = drawn();
  /* Struck as it is out. */
  enter(b, 'stunned', 30);
  show(b, 'hurtMid', 0.04);
  let most = 0;
  for (let i = 0; i < 20; i += 1) {
    play.step(NO_INPUT);
    const now = drawn();
    for (const o of [0, 3])
      most = Math.max(most, Math.hypot(...[0, 1, 2].map((c) => now[o + c]! - last[o + c]!)) * 60);
    last = now;
  }
  people.dispose();
  /* In metres a second. It was over fifty. */
  expect(most).toBeGreaterThan(5);
  expect(most).toBeLessThan(26);
}, 30_000);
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
    const aside = new KeptApart();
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
      aside.step(one, two, 1 / 60);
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

describe('THE FEET OF TWO WHO FIGHT STAY WHERE THEY STAND', () => {
  /** How far feet that are down slide in so many seconds of two computers at each other, in metres, and how deep the lowest of them is in the floor. */
  async function fought(seconds: number) {
    const people = new People(renderer, noFiles, {} as unknown as Images);
    const project = ring(true);
    const scene = project.scenes[project.game.start];
    for (const id of ['a', 'b']) {
      const one = scene?.entities[id];
      Object.assign(one?.components?.['fighter'] ?? {}, {
        control: 'computer',
        level: 4,
        health: 400,
      });
    }
    await people.prepare(project);
    const play = new Play({ project, scene: project.game.start, seed: 5 });
    play.settle();
    const skeleton = new Skeleton(SKELETON_JOINTS, figure.rig.inverseBind);
    const built = figure.rig.at;
    const toes = ['leftToe', 'rightToe'].map((name) =>
      JOINTS.indexOf(name as (typeof JOINTS)[number]),
    );
    const was = new Map<string, number[]>();
    let [slid, stood, deep] = [0, 0, 0];
    for (let f = 0; f < seconds * 60; f += 1) {
      play.step(NO_INPUT);
      people.update(play, 1, 1 / 60);
      for (const id of ['a', 'b']) {
        const thing = play.find(id) as Thing;
        const drawn = people.posed(thing);
        const fighter = fighterOf(play, thing);
        if (drawn === null || fighter === undefined) throw new Error(id);
        skeleton.applyPose(drawn.shown);
        for (const toe of toes) {
          const o = toe * 16 + 12;
          const now = [0, 1, 2].map(
            (r) =>
              (drawn.at[r] as number) * (skeleton.world[o] as number) +
              (drawn.at[4 + r] as number) * (skeleton.world[o + 1] as number) +
              (drawn.at[8 + r] as number) * (skeleton.world[o + 2] as number) +
              (drawn.at[12 + r] as number),
          ) as [number, number, number];
          const before = was.get(id + toe) as [number, number, number] | undefined;
          was.set(id + toe, now);
          if (fighter.y !== 0 || ['down', 'up', 'held', 'rising'].includes(fighter.state)) continue;
          const low = (built[toe] as readonly number[])[1] as number;
          deep = Math.max(deep, low - now[1]);
          if (before === undefined || Math.max(now[1], before[1]) > low + 0.01) continue;
          stood += 1;
          /* No more than a foot that skates: one that swings past a finger over the floor, as somebody reels, is not one that stands, and a few of those would be all of the sum. */
          slid += Math.min(0.012, Math.hypot(now[0] - before[0], now[2] - before[2]));
        }
      }
    }
    people.dispose();
    return { slid, stood, deep };
  }

  it('whatever keeps their joints to how far they go and the two of them out of each other', async () => {
    const { slid, stood, deep } = await fought(20);
    expect(stood).toBeGreaterThan(300);
    /* In metres a picture. It was over six millimetres, a foot that skates; a foot that is on its way down or off goes a little, whoever it is of. */
    expect(slid / stood).toBeLessThan(0.001);
    expect(deep).toBeLessThan(0.01);
  }, 60_000);
});

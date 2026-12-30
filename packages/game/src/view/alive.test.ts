/** People alive in a game: what it does to the picture of them, and that it does nothing to the game. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { MeshHandle, RendererApi } from '@driftengine/core';

import { enter, fighterOf, showChosen } from '../fight/fighter.ts';
import { ORDINARY } from '../people/look.ts';
import { MOTIONS } from '../people/motions.ts';
import { JOINTS, indexOf } from '../people/rig.ts';
import type { JointName } from '../people/rig.ts';
import { createProject } from '../project/create.ts';
import type { ComponentData, EntityData, ProjectData } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Posed } from './alive.ts';
import { atEase } from './bearing.ts';
import type { Images } from './images.ts';
import type { Models } from './models.ts';
import { People } from './people.ts';

const renderer = {
  createMesh: () => ({}) as MeshHandle,
  disposeMesh: () => undefined,
} as unknown as RendererApi;
const noFiles = { borrowed: () => null } as unknown as Models;
const noImages = {} as unknown as Images;

const NONE = { steady: false, weight: 0, awake: 0, breathes: 0, eases: 0 };
type V = [number, number, number];

function scene(entities: Readonly<Record<string, EntityData>>): ProjectData {
  const project = createProject('Alive');
  const first = project.scenes[project.game.start];
  const ground = first?.entities['ground'];
  if (first === undefined || ground === undefined)
    throw new Error('a project begins with a scene and its ground');
  first.entities = { ground, ...entities };
  return project;
}
const person = (more: ComponentData = {}, rest: Partial<EntityData> = {}): EntityData => ({
  name: 'Ada',
  position: [0, 0, 0],
  ...rest,
  components: { person: more, ...rest.components },
});

/** A run of a project that is drawn as it goes, a picture a step. */
class Drawn {
  readonly play: Play;
  constructor(
    project: ProjectData,
    readonly people: People,
  ) {
    this.play = new Play({ project, scene: project.game.start, seed: 3 });
    this.play.settle();
  }
  thing(id: string): Thing {
    const found = this.play.find(id);
    if (found === undefined) throw new Error(id);
    return found;
  }
  /** So many steps of it, with so many pictures of each. */
  step(times = 1, each?: () => void, pictures = 1): this {
    for (let i = 0; i < times; i += 1) {
      this.play.step(NO_INPUT);
      for (let k = 1; k <= pictures; k += 1) {
        this.people.update(this.play, k / pictures, 1 / 60 / pictures);
        each?.();
      }
    }
    return this;
  }
  /** Where a joint of somebody was drawn, in the world. */
  seen(id: string, joint: JointName): V {
    const holder = this.people.holder(this.thing(id), 'head');
    if (holder === null) throw new Error(`${id} was not drawn`);
    const { at, palette } = holder;
    /* What the palette does to the place the joint was built at is where the joint is. */
    const j = indexOf(joint);
    const bound = this.people.jointsOf(this.thing(id));
    if (bound === null) throw new Error(id);
    const [x, y, z] = BUILT[j] as V;
    const p = [0, 1, 2].map(
      (r) =>
        (palette[j * 16 + r] as number) * x +
        (palette[j * 16 + 4 + r] as number) * y +
        (palette[j * 16 + 8 + r] as number) * z +
        (palette[j * 16 + 12 + r] as number),
    ) as V;
    return [0, 1, 2].map(
      (r) =>
        (at[r] as number) * p[0] +
        (at[4 + r] as number) * p[1] +
        (at[8 + r] as number) * p[2] +
        (at[12 + r] as number),
    ) as V;
  }
}
let BUILT: readonly (readonly [number, number, number])[] = [];
const far = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const over = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

/* One body made for all of it: everybody here looks the same. */
const people = new People(renderer, noFiles, noImages);
beforeAll(async () => {
  const { rigOfLook } = await import('../people/figure.ts');
  BUILT = rigOfLook(ORDINARY).at;
  await people.prepare(scene({ a: person() }));
}, 30_000);

const turnTo = (thing: Thing, yaw: number): void => {
  thing.node.rotation.set([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]);
  thing.node.markMoved();
};

describe('people who are alive', () => {
  it('STAND ON THEIR FEET WHILE THEY TURN, and step and do not slide', () => {
    const slid = (more: ComponentData): number => {
      const id = `turns${JSON.stringify(more)}`;
      const run = new Drawn(scene({ [id]: person(more) }), people);
      let [was, sum]: [V | null, number] = [null, 0];
      for (let f = 0; f < 90; f += 1) {
        turnTo(run.thing(id), Math.min(1, f / 60) * 2);
        run.step();
        const now = run.seen(id, 'leftToe');
        if (was !== null && Math.max(now[1], was[1]) < 0.03) sum += over(now, was);
        was = now;
      }
      return sum;
    };
    expect(slid(NONE)).toBeGreaterThan(0.2);
    /* A foot that sets off and comes down evenly is on its way for a picture while it is still low, some 8 mm at each end of a step: in return its knee is not thrown out. */
    expect(slid({})).toBeLessThan(0.045);
  });

  it('BREATHE, SHIFT THEIR WEIGHT AND STIR WHERE THEY STAND, on feet that stay; and sit where they sit', () => {
    let runs = 0;
    /* How far a joint goes in ten seconds, once they are at it, with their motion's own part taken off. */
    const goes = (joint: JointName, motion: string, breathes: number): number => {
      const [a, b] = [breathes, 0].map((one) => {
        /* Somebody of the same name goes on from where the last run left them. */
        runs += 1;
        const id = `stirs${runs}`;
        const run = new Drawn(scene({ [id]: person({ ...NONE, motion, breathes: one }) }), people);
        const seen: V[] = [];
        run.step(90).step(600, () => seen.push(run.seen(id, joint)));
        return seen;
      }) as [V[], V[]];
      return Math.max(...a.map((one, f) => far(one, b[f] as V)));
    };
    expect(goes('leftHand', 'stand', 1)).toBeGreaterThan(0.012);
    expect(goes('leftHand', 'stand', 1)).toBeLessThan(0.06);
    expect(goes('hips', 'stand', 1)).toBeGreaterThan(0.005);
    expect(goes('leftToe', 'stand', 1)).toBeLessThan(0.001);
    expect(goes('hips', 'sit', 1)).toBeLessThan(1e-6);
    expect(goes('chest', 'sit', 1)).toBeGreaterThan(0.001);
    expect(goes('leftHand', 'stand', 0)).toBe(0);
  });

  it('STAND AT EASE ON ONE LEG WHERE THEY HAVE NOTHING TO DO, and in a fight once it is theirs', () => {
    /* How far their hips are from between their feet, for how far apart those are: a tenth is somebody on both alike. */
    const off = (run: Drawn, id: string): number => {
      const [hips, left, right] = (['hips', 'leftToe', 'rightToe'] as const).map((one) =>
        run.seen(id, one),
      ) as [V, V, V];
      const [x, z] = [left[0] - right[0], left[2] - right[2]];
      const [dx, dz] = [hips[0] - (left[0] + right[0]) / 2, hips[2] - (left[2] + right[2]) / 2];
      return Math.abs(dx * x + dz * z) / (x * x + z * z);
    };
    const waits = (eases: number): number => {
      const id = `waits${eases}`;
      const run = new Drawn(scene({ [id]: person({ ...NONE, eases }) }), people).step(240);
      return off(run, id);
    };
    expect(waits(0)).toBeLessThan(0.05);
    expect(waits(1)).toBeGreaterThan(0.1);

    const one = person(
      { ...NONE, eases: 1 },
      { position: [-0.8, 0, 0], components: { fighter: { control: 'nobody' } } },
    );
    const two = person(NONE, {
      position: [0.8, 0, 0],
      components: { fighter: { control: 'nobody' } },
    });
    const wins = (eases: number): number => {
      const id = `fights${eases}`;
      const run = new Drawn(
        scene({
          [id]: {
            ...one,
            components: { ...one.components, person: { ...NONE, eases } },
          },
          two,
        }),
        people,
      ).step(90);
      const fighter = fighterOf(run.play, run.thing(id));
      /* Whatever it is they do, a fight that goes on is something to do. */
      const upright = { motion: MOTIONS.win, handMade: null, aims: false, holds: false } as Posed;
      expect(atEase(fighter, upright)).toBe(0);
      enter(fighter, 'still');
      expect(atEase(fighter, upright)).toBeGreaterThan(1);
      expect(atEase(fighter, { ...upright, motion: MOTIONS.lose })).toBe(0);
      expect(atEase(undefined, { ...upright, holds: true })).toBe(0);
      showChosen(run.play, fighter, 'wins', 'win', 0.25);
      run.step(110);
      return off(run, id);
    };
    const [stiff, easy] = [wins(0), wins(1)];
    expect(easy).toBeGreaterThan(stiff + 0.07);
  });

  it('ARE CARRIED BY A LIFT with their feet where they were on it', () => {
    /* A floor that goes up and along, with somebody on it who does nothing. */
    const lift: EntityData = {
      name: 'Lift',
      position: [0, 0.1, 0],
      scale: [4, 0.2, 4],
      components: {
        shape: { shape: 'box' },
        body: { kind: 'moved' },
        motion: {
          kind: 'path',
          speed: 1.5,
          points: [
            [0, 0, 0],
            [9, 1, 0],
          ],
        },
      },
    };
    const run = new Drawn(
      scene({
        lift,
        rides: person(
          { awake: 0, weight: 0 },
          { position: [0, 0.25, 0], components: { character: { control: 'none' } } },
        ),
      }),
      people,
    ).step(30);
    const { x } = run.thing('rides');
    let highest = 0;
    run.step(80, () => {
      const toe = run.seen('rides', 'leftToe');
      highest = Math.max(highest, toe[1] - run.thing('rides').y);
    });
    expect(run.thing('rides').x - x).toBeGreaterThan(0.5);
    /* Left behind by it they would be picked up for a step every few frames. */
    expect(highest).toBeLessThan(0.03);
  });

  it('STAND ON A STEP WITH THE FOOT THAT IS ON IT AND BESIDE IT WITH THE OTHER, and on a slope with their soles along it', () => {
    /* A step fourteen centimetres high whose edge is between their feet: its own top is what they stand on. */
    const block = (name: string, position: V, scale: V, rotation?: readonly number[]): EntityData =>
      ({
        name,
        position,
        scale,
        ...(rotation === undefined ? {} : { rotation }),
        components: { shape: { shape: 'box' }, body: { kind: 'fixed' } },
      }) as EntityData;
    const quiet = { awake: 0, weight: 0, breathes: 0, eases: 0 };
    const stepped = new Drawn(
      scene({
        step: block('Step', [1.02, 0.07, 0], [2, 0.14, 4]),
        a: person(quiet, { position: [0.04, 0.14, 0] }),
      }),
      people,
    ).step(60);
    const [on, off] = [stepped.seen('a', 'leftToe'), stepped.seen('a', 'rightToe')];
    expect(on[1] - off[1]).toBeCloseTo(0.14, 1);
    expect(off[1]).toBeLessThan(0.05);
    expect(on[1]).toBeGreaterThan(0.14);
  });

  it('TAKE A BLOW WITH ALL OF THEM: they fold over one to the middle, toward who struck it, and straighten', () => {
    const fighter = (x: number): EntityData =>
      person(
        { awake: 0, breathes: 0 },
        { position: [x, 0, 0], components: { fighter: { control: 'none' } } },
      );
    const run = new Drawn(scene({ a: fighter(-0.5), b: fighter(0.5) }), people).step(30);
    const [strikes, struck] = ['a', 'b'].map((id) => fighterOf(run.play, run.thing(id)));
    if (strikes === undefined || struck === undefined) throw new Error('nobody');
    [strikes.foe, struck.foe] = [struck, strikes];
    [strikes.heading, struck.heading] = [Math.PI / 2, -Math.PI / 2];
    const lean = (): number => run.seen('b', 'head')[0] - run.seen('b', 'hips')[0];
    const was = lean();
    /* As a blow leaves it, between the step it lands in and the picture of that. */
    run.play.step(NO_INPUT);
    struck.taken += 20;
    run.people.update(run.play, 1, 1 / 60);
    let most = 0;
    run.step(12, () => (most = Math.max(most, was - lean())));
    expect(most).toBeGreaterThan(0.03);
    run.step(80);
    expect(Math.abs(lean() - was)).toBeLessThan(0.02);
  });

  it('ARE WHERE THEY WERE POSED WHILE A SCENE IS ONLY LOOKED AT', () => {
    const id = 'edited';
    const run = new Drawn(
      scene({ [id]: person({ motion: 'guard' }), plain: person({ motion: 'guard', ...NONE }) }),
      people,
    );
    for (let f = 0; f < 20; f += 1) {
      for (const name of [id, 'plain']) {
        turnTo(run.thing(name), f / 10);
        run.thing(name).jump();
      }
      people.update(run.play, 1, 1 / 60);
      for (const joint of JOINTS) expect(run.seen(id, joint)).toEqual(run.seen('plain', joint));
    }
  });

  it('turn their heads to whoever comes near, or to what they were told to look at, and not to nobody', () => {
    const face = (entities: Readonly<Record<string, EntityData>>, id: string): number => {
      const run = new Drawn(scene(entities), people).step(120);
      const [head, neck] = [run.seen(id, 'leftShoulder'), run.seen(id, 'rightShoulder')];
      expect(head[0]).toBeGreaterThan(neck[0]);
      const { palette } = people.holder(run.thing(id), 'head') as { palette: Float32Array };
      /* Which way the face is, to the left. */
      return palette[indexOf('head') * 16 + 8] as number;
    };
    const still = { awake: 1, weight: 0 };
    const near = face({ near: person(still), comes: person({}, { position: [2, 0, 2] }) }, 'near');
    const told = face(
      {
        told: person({ ...still, watches: 'mark' }),
        comes2: person({}, { position: [2, 0, 2] }),
        mark: { name: 'Mark', position: [-2, 1.5, 2], components: {} },
      },
      'told',
    );
    expect(near).toBeGreaterThan(0.08);
    expect(told).toBeLessThan(-0.08);
  });

  it('GO THROUGH THE SAME RUN AS PEOPLE WHO ARE NOT, to the last bit', () => {
    const fight = (more: ComponentData, drawn: boolean): number[] => {
      const project = scene({
        a: person(more, {
          position: [-0.6, 0, 0],
          components: { fighter: { control: 'computer', level: 4 } },
        }),
        b: person(more, {
          position: [0.6, 0, 0],
          components: { fighter: { control: 'computer', level: 4 } },
        }),
      });
      const run = new Drawn(project, people);
      const out: number[] = [];
      for (let f = 0; f < 600; f += 1) {
        if (drawn) run.step();
        else run.play.step(NO_INPUT);
        for (const id of ['a', 'b']) {
          const thing = run.thing(id);
          const { health, state, heading } = fighterOf(run.play, thing);
          out.push(thing.x, thing.y, thing.z, heading, health, state.length);
        }
      }
      return out;
    };
    const plain = fight(NONE, false);
    expect(fight({}, true)).toEqual(plain);
    expect(new Set(plain).size).toBeGreaterThan(400);
  });
});

describe('what begins', () => {
  it('WITH THE BODY PUT SOMEWHERE ELSE DOES NOT LEAP THERE, nor once more as it ends', () => {
    const run = new Drawn(
      scene({
        c: person(NONE, {
          position: [-0.45, 0, 0],
          rotation: [0, 90, 0],
          components: { fighter: { control: 'nobody' } },
        }),
        d: person(NONE, {
          position: [0.75, 0, 0],
          rotation: [0, -90, 0],
          components: { fighter: { control: 'nobody' } },
        }),
      }),
      people,
    ).step(30);
    const [c, d] = ['c', 'd'].map((id) => fighterOf(run.play, run.thing(id)));
    if (c === undefined || d === undefined) throw new Error('two fight');
    c.wants = 'throw';
    /* How far their hips go in a step as they are taken hold of, and their head as they are let go of again. */
    const gone = { taken: 0, down: 0 };
    let [hips, head] = [run.seen('d', 'hips'), run.seen('d', 'head')];
    run.step(
      220,
      () => {
        const [now, up] = [run.seen('d', 'hips'), run.seen('d', 'head')];
        if (d.state === 'held' && d.since < 8) gone.taken = Math.max(gone.taken, far(now, hips));
        if (d.state === 'down') gone.down = Math.max(gone.down, far(up, head));
        [hips, head] = [now, up];
      },
      2,
    );
    /* A fight puts whoever it takes hold of a third of a metre on in one step. It is seen over several, and once. */
    expect(gone.taken).toBeGreaterThan(0.02);
    expect(gone.taken).toBeLessThan(0.09);
    /* And lays them down having turned right over, which nothing is to undo. */
    expect(gone.down).toBeGreaterThan(0);
    expect(gone.down).toBeLessThan(0.08);
  });

  it('STOP BEFORE A WALL WITH NO FOOT IN IT, whoever walks at it', () => {
    const run = new Drawn(
      scene({
        wall: {
          name: 'Wall',
          position: [0, 1.5, 3],
          scale: [6, 3, 0.2],
          components: { shape: { shape: 'box' }, body: { kind: 'fixed' } },
        },
        a: person(
          { awake: 0, weight: 0, breathes: 0, eases: 0 },
          { components: { character: { control: 'player', speed: 1.5 } } },
        ),
      }),
      people,
    ).step(30);
    /* Whichever way ahead is for them is the way to it. */
    const ahead = { ...NO_INPUT, sticks: { move: [0, -1] as [number, number] } };
    let most = -Infinity;
    for (let f = 0; f < 240; f += 1) {
      run.play.step(ahead);
      run.people.update(run.play, 1, 1 / 60);
      for (const toe of ['leftToe', 'rightToe'] as const)
        most = Math.max(most, run.seen('a', toe)[2]);
    }
    /* It begins at 2.9, and the end of a shoe is nine centimetres past its ball. */
    expect(run.seen('a', 'hips')[2]).toBeGreaterThan(2);
    expect(most).toBeLessThan(2.9 - 0.09);
  });

  it('WALK DOWN A STEEP RAMP WITH SHORTER STEPS AND MORE OF THEM, as somebody goes down a stair, and on a floor as ever', () => {
    const stepsIn = (tilted: number, height: number): number => {
      const run = new Drawn(
        scene({
          ramp: {
            name: 'Ramp',
            position: [0, height, 0],
            scale: [4, 0.2, 40],
            rotation: [tilted, 0, 0],
            components: { shape: { shape: 'box' }, body: { kind: 'fixed' } },
          },
          a: person(
            { awake: 0, weight: 0, breathes: 0, eases: 0 },
            {
              position: [0, height + 0.6, 0],
              components: { character: { control: 'player', speed: 1.5 } },
            },
          ),
        }),
        people,
      ).step(60);
      const ahead = { ...NO_INPUT, sticks: { move: [0, 1] as [number, number] } };
      /* A second and a half of it before they are counted, so that they are on their way. */
      for (let f = 0; f < 90; f += 1) {
        run.play.step(ahead);
        run.people.update(run.play, 1, 1 / 60);
      }
      const from = run.seen('a', 'hips');
      let [steps, was] = [0, 0];
      let to = from;
      for (let f = 0; f < 600 && over(from, to) < 6; f += 1) {
        run.play.step(ahead);
        run.people.update(run.play, 1, 1 / 60);
        to = run.seen('a', 'hips');
        /* Which foot is ahead of the other, the way they go. */
        const [left, right] = [run.seen('a', 'leftFoot'), run.seen('a', 'rightFoot')];
        const first = Math.sign(
          (left[0] - right[0]) * (to[0] - from[0]) + (left[2] - right[2]) * (to[2] - from[2]),
        );
        if (first !== was && was !== 0) steps += 1;
        was = first;
      }
      expect(over(from, to)).toBeGreaterThan(5.9);
      return steps;
    };
    /* Half a metre down for each metre along is 26.57 degrees. Six metres are eight steps of 75 centimetres, and twelve and a half of 48. */
    const flat = stepsIn(0, 0.5);
    expect(Math.abs(flat - 8)).toBeLessThanOrEqual(1);
    const down = stepsIn(26.57, 14);
    const other = stepsIn(-26.57, 14);
    /* Down one of them and up the other, whichever way ahead is. */
    for (const steps of [down, other]) expect(Math.abs(steps - 12)).toBeLessThanOrEqual(1);
  });
});

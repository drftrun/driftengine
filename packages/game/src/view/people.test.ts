import type { Images } from './images.ts';
import { figureOf, rigOfLook } from '../people/figure.ts';
import { ORDINARY } from '../people/look.ts';
import { ZONES, centred, zoneMesh } from '../people/zones.ts';
import type { Zone } from '../people/zones.ts';
import { bare } from './dressable.ts';
import { describe, expect, it } from 'vitest';
import type { MeshHandle, RendererApi } from '@driftengine/core';
import { createProject } from '../project/create.ts';
import type { ComponentData, ProjectData } from '../project/types.ts';
import { BodyTouch, Skeleton, personHands } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { PERSON_PARTS, bodyLimits, restOfRig } from '../people/limits.ts';
import { solidOf } from '../people/solid.ts';
import { MOTIONS } from '../people/motions.ts';
import { JOINTS, PARENT, indexOf } from '../people/rig.ts';
import { ordinaryRig } from '../people/rig.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Models } from './models.ts';
import { People } from './people.ts';

/** A renderer that only counts the bodies it was given and the ones it was told to let go. */
function counting(): { readonly renderer: RendererApi; readonly living: Set<unknown> } {
  const living = new Set<unknown>();
  const renderer = {
    createMesh: () => {
      const made = {};
      living.add(made);
      return made as MeshHandle;
    },
    disposeMesh: (mesh: unknown) => void living.delete(mesh),
  };
  return { renderer: renderer as unknown as RendererApi, living };
}

const noFiles = { borrowed: () => null } as unknown as Models;

function withPerson(person: ComponentData): ProjectData {
  const empty = createProject('People');
  const { start } = empty.game;
  const scene = empty.scenes[start];
  if (scene === undefined) throw new Error('a project begins with a scene');
  return {
    ...empty,
    scenes: {
      [start]: { ...scene, entities: { ana: { name: 'Ana', components: { person } } } },
    },
  };
}

/** What the editor does at every change: the whole scene is built again, and everybody in it is a new object. */
function built(person: ComponentData): { readonly play: Play; readonly ana: Thing } {
  const project = withPerson(person);
  const play = new Play({ project, scene: project.game.start, model: () => undefined });
  play.settle();
  const ana = play.find('ana');
  if (ana === undefined) throw new Error('Ana is in the scene');
  return { play, ana };
}

const until = async (there: () => boolean): Promise<void> => {
  for (let i = 0; i < 400 && !there(); i += 1) await new Promise((done) => setTimeout(done, 10));
};

/** None of them wears a picture. */
const noImages = {} as unknown as Images;
/** How many meshes one body made is. */
const MESHES = 3;

describe('people', () => {
  it('SOMEBODY WHOSE SCENE IS BUILT AGAIN IS STILL SEEN, in the body they had, until the new one is made', async () => {
    const { renderer } = counting();
    const people = new People(renderer, noFiles, noImages);
    await people.prepare(withPerson({ legs: 1 }));
    const before = built({ legs: 1 });
    people.update(before.play, 1, 1 / 60);
    expect(people.holder(before.ana, 'head')).not.toBeNull();

    const after = built({ legs: 1.29 });
    people.update(after.play, 1, 1 / 60);
    expect(people.holder(after.ana, 'head')).not.toBeNull();
    people.dispose();
  }, 30_000);

  /* What came before was a pose nobody was ever in, every joint of it in one place: they came out of their own hips over the first eighth of a second. */
  it('IS WHOLE IN THE FIRST PICTURE OF THEM, whatever they are doing by then', async () => {
    const reach = ({ translation }: Pose): number => {
      let long = 0;
      for (let j = 1; j < JOINTS.length; j += 1)
        long += Math.hypot(...translation.subarray(j * 3, j * 3 + 3));
      return long;
    };
    const { renderer } = counting();
    const people = new People(renderer, noFiles, noImages);
    const walks = { motion: 'walk', speed: 1 };
    await people.prepare(withPerson(walks));
    const { play, ana } = built(walks);
    /* A step from the middle of the world, which was taken for having been put there from it. */
    ana.node.setPosition(1, 0, 0);
    ana.node.updateWorld();
    const drawn = (): number => {
      people.update(play, 1, 1 / 60);
      const now = people.posed(ana);
      if (now === null) throw new Error('Ana was not drawn');
      return reach(now.shown);
    };
    const first = drawn();
    for (let i = 0; i < 30; i += 1) drawn();
    expect(first).toBeCloseTo(drawn(), 2);
    people.dispose();
  }, 30_000);

  it('A SLIDER DRAGGED THROUGH TWENTY LOOKS MAKES THE ONE IT IS ON AND THE LAST, and not the twenty', async () => {
    const { renderer, living } = counting();
    const people = new People(renderer, noFiles, noImages);
    await people.prepare(withPerson({ legs: 1 }));
    /* A body made is three meshes: the whole of it, for its shadow, and its skin and the rest, which are drawn. */
    expect(living.size).toBe(MESHES);
    people.update(built({ legs: 1 }).play, 1, 1 / 60);
    for (let i = 1; i <= 20; i += 1) people.update(built({ legs: 1 + i / 100 }).play, 1, 1 / 60);
    const last = built({ legs: 1.2 });
    await until(() => {
      people.update(last.play, 1, 1 / 60);
      return living.size >= 3 * MESHES;
    });
    await new Promise((done) => setTimeout(done, 300));
    people.update(last.play, 1, 1 / 60);
    expect(living.size).toBe(3 * MESHES);
    people.dispose();
  }, 60_000);

  it('WHAT IS KEPT OF SOMEBODY IS WHAT WAS DRAWN, feet and head and all, and they go on as if it was never shown', async () => {
    const person = { motion: 'walk', legs: 1 };
    const [people, control] = [counting(), counting()].map(
      ({ renderer }) => new People(renderer, noFiles, noImages),
    ) as [People, People];
    await Promise.all([people, control].map((one) => one.prepare(withPerson(person))));
    const { play, ana } = built(person);
    const paletteOf = (one: People): number[] => [...(one.holder(ana, 'head')?.palette ?? [])];
    const frames = (count: number): void => {
      for (let i = 0; i < count; i += 1) {
        play.step(NO_INPUT);
        for (const one of [people, control]) one.update(play, 1, 1 / 60);
      }
    };
    frames(40);
    const drawn = paletteOf(people);
    const kept = people.posed(ana);
    if (kept === null) throw new Error('Ana was drawn');
    const pose = {
      translation: kept.shown.translation.slice(),
      rotation: kept.shown.rotation.slice(),
      scale: kept.shown.scale.slice(),
    };
    const at = kept.at.slice();
    frames(25);
    expect(paletteOf(people)).not.toEqual(drawn);

    people.again(
      play,
      (_thing, into, place) => {
        into.translation.set(pose.translation);
        into.rotation.set(pose.rotation);
        into.scale.set(pose.scale);
        place.set(at);
        place[12] = 40;
        return true;
      },
      1 / 60,
      false,
    );
    expect(paletteOf(people)).toEqual(drawn);
    /* Another motion begins at the very next step, and mixes with what they were doing and not with the past. */
    ana.memory.set('acting', {
      motion: MOTIONS.hurtHigh,
      clip: null,
      mirrored: false,
      seconds: 0.02,
      serial: 5,
      blend: 0.2,
    });
    frames(3);
    expect(paletteOf(people)).toEqual(paletteOf(control));
    expect([...(people.posed(ana)?.at ?? [])]).toEqual([...(control.posed(ana)?.at ?? [])]);
    for (const one of [people, control]) one.dispose();
  }, 30_000);

  it('A BODY IN PIECES IS THE WHOLE BODY, each piece with its bones, and the middle of a shirt is where its print is', () => {
    const { mesh, zones } = figureOf({ ...ORDINARY, hands: 'gloves', headwear: 'cap' });
    const cut = (Object.keys(ZONES) as Zone[]).map(
      (zone) => [zone, zoneMesh(mesh, zones, zone)] as const,
    );
    expect(cut.filter(([, one]) => one === null)).toEqual([['trim', null]]);
    expect(cut.reduce((sum, [, one]) => sum + (one?.indices.length ?? 0), 0)).toBe(
      mesh.indices.length,
    );
    for (const [zone, one] of cut) {
      if (one === null) continue;
      const corners = one.positions.length / 3;
      expect([zone, Math.max(...one.indices) + 1]).toEqual([zone, corners]);
      expect([zone, one.joints?.length, one.weights?.length]).toEqual([
        zone,
        corners * 4,
        corners * 4,
      ]);
    }
    const top = cut.find(([zone]) => zone === 'top')?.[1];
    if (top == null) throw new Error('no shirt');
    const dressed = bare(top, centred(top));
    const front = [...Array(top.positions.length / 3).keys()].filter(
      (i) =>
        (top.normals[i * 3 + 2] as number) > 0.9 && Math.abs(top.positions[i * 3] as number) < 0.1,
    );
    const across = front.map((i) => dressed.uvs?.[i * 2] as number);
    const up = front.map((i) => dressed.uvs?.[i * 2 + 1] as number);
    expect(front.length).toBeGreaterThan(20);
    expect(Math.min(...across)).toBeGreaterThan(-0.11);
    expect(Math.max(...across)).toBeLessThan(0.11);
    expect(Math.min(...up)).toBeLessThan(0);
    expect(Math.max(...up)).toBeGreaterThan(0);
  }, 30_000);
});

describe('how far their joints go', () => {
  /** A knee folded forward by 60 degrees and a head right round, held there. */
  const wrong = (free?: string[]): ProjectData['animations'][string] => ({
    name: 'Wrong',
    length: 1,
    loop: true,
    skeleton: 'person',
    ...(free === undefined ? {} : { free }),
    bones: {
      leftLowerLeg: { turn: [{ at: 0, value: [-60, 0, 0] }] },
      head: { turn: [{ at: 0, value: [0, 150, 0] }] },
    },
  });
  /** How far each joint of somebody is past its end as they are drawn, by its name, where it is at all. */
  const drawn = async (person: ComponentData, free?: string[]): Promise<Record<string, number>> => {
    const { renderer } = counting();
    const people = new People(renderer, noFiles, noImages);
    const project: ProjectData = {
      ...withPerson({ motion: 'wrong', steady: false, weight: 0, awake: 0, ...person }),
      animations: { wrong: wrong(free) },
    };
    await people.prepare(project);
    const play = new Play({ project, scene: project.game.start, model: () => undefined });
    play.settle();
    for (let i = 0; i < 30; i += 1) people.update(play, 1, 1 / 60);
    const pose = people.posed(play.find('ana') as Thing)?.shown;
    if (pose === undefined) throw new Error('Ana is drawn');
    const limits = bodyLimits(ordinaryRig(), 'report');
    limits.apply({ ...pose, rotation: pose.rotation.slice() });
    return Object.fromEntries(
      JOINTS.flatMap((name, j) => {
        const past = Math.round(limits.past[j] as number);
        return past > 0 ? [[name, past]] : [];
      }),
    );
  };

  it('IS ANYWHERE UNLESS THEY ARE KEPT, and then no motion puts one past its end', async () => {
    const plain = await drawn({});
    expect(plain['leftLowerLeg']).toBeGreaterThan(40);
    expect(plain['head']).toBeGreaterThan(80);
    expect(await drawn({ joints: 'hard' })).toEqual({});
    expect(await drawn({ joints: 'soft' })).toEqual({});
  });

  it('but for the bones an animation lets go of', async () => {
    const broken = await drawn({ joints: 'hard' }, ['leftLowerLeg']);
    expect(Object.keys(broken)).toEqual(['leftLowerLeg']);
    expect(broken['leftLowerLeg']).toBeGreaterThan(40);
  });
});

describe('what of them touches them', () => {
  /** An arm brought down and in, so that its hand is in their thigh, and what is said to rest. */
  const into = (
    rests?: ProjectData['animations'][string]['rests'],
    degrees = -58,
  ): ProjectData['animations'][string] => ({
    name: 'In',
    length: 1,
    loop: true,
    skeleton: 'person',
    ...(rests === undefined ? {} : { rests }),
    bones: { leftUpperArm: { turn: [{ at: 0, value: [0, 0, degrees] }] } },
  });
  /** How deep their left hand is in them as they are drawn, and how much of its palm is on their thigh and hips. */
  const drawn = async (
    person: ComponentData,
    animation = into(),
    frames = 30,
  ): Promise<{ readonly deep: number; readonly share: number }> => {
    const people = new People(counting().renderer, noFiles, noImages);
    const project: ProjectData = {
      ...withPerson({ motion: 'in', steady: false, weight: 0, awake: 0, ...person }),
      animations: { in: animation },
    };
    await people.prepare(project);
    const play = new Play({ project, scene: project.game.start, model: () => undefined });
    play.settle();
    for (let i = 0; i < frames; i += 1) people.update(play, 1, 1 / 60);
    const pose = people.posed(play.find('ana') as Thing)?.shown;
    if (pose === undefined) throw new Error('Ana is drawn');
    /* Asked of a body of its own, made here. */
    const figure = figureOf(ORDINARY);
    const { rig } = figure;
    const joints = JOINTS.map((name, j) => ({ name, parent: PARENT[j] as number }));
    const skeleton = new Skeleton(joints, rig.inverseBind);
    const touch = new BodyTouch(
      skeleton,
      solidOf(figure),
      personHands(joints, restOfRig(rig), PERSON_PARTS),
    );
    skeleton.applyPose(pose);
    people.dispose();
    return {
      deep: touch.deepest('left').depth,
      share: touch.share('left', ['leftUpperLeg', 'hips']),
    };
  };

  it('IS WHAT THEY ARE ANIMATED INTO, UNLESS THEIR HANDS ARE KEPT OUT OF THEM', async () => {
    expect((await drawn({})).deep).toBeGreaterThan(0.03);
    expect((await drawn({ solid: true })).deep).toBeLessThan(0.012);
    expect((await drawn({ solid: true, joints: 'hard' })).deep).toBeLessThan(0.012);
  }, 60_000);

  it('AND A HAND LIES WHERE AN ANIMATION SAYS IT RESTS, with nothing turned on for it', async () => {
    const rests = [{ hand: 'left' as const, on: ['leftUpperLeg', 'hips'], from: 0, to: 1 }];
    const air = await drawn({}, into(undefined, -35));
    expect(air.share).toBe(0);
    const laid = await drawn({}, into(rests, -35));
    expect(laid.share).toBeGreaterThan(0.55);
    expect(laid.deep).toBeLessThan(0.012);
  }, 60_000);

  it('AND STAYS THERE ONCE THE ANIMATION HAS ENDED, as long as they stand as it left them', async () => {
    const rests = [{ hand: 'left' as const, on: ['leftUpperLeg', 'hips'], from: 0.4, to: 0.5 }];
    const { loop: _, ...once } = into(rests, -35);
    /* A tenth of a second past its end, which was the first tenth of it to a hand and none of its rest. */
    const held = await drawn({}, { ...once, length: 0.5 }, 36);
    expect(held.share).toBeGreaterThan(0.55);
  }, 60_000);

  it('AND GOES WITH THE HIP WHERE THEY GO OVER TO THE OTHER LEG, and does not leap about on it', async () => {
    const at = (value: [number, number, number]) => ({ turn: [{ at: 0, value }] });
    /* A hand at their waist, with its elbow as far as an elbow goes. */
    const akimbo: ProjectData['animations'][string] = {
      name: 'Akimbo',
      length: 1,
      loop: true,
      skeleton: 'person',
      rests: [
        {
          hand: 'left',
          on: ['hips', 'leftUpperLeg', 'spine'],
          from: 0,
          to: 1,
          fingers: [-0.45, -0.75, 0.5],
        },
      ],
      bones: {
        hips: { ...at([-2.3, 6, 2.8]), move: [{ at: 0, value: [0.032, -0.021, 0] }] },
        spine: at([-3.5, -0.5, 0.5]),
        chest: at([-5.6, -0.9, 0.8]),
        leftShoulder: at([2.9, 10.4, 2.1]),
        leftUpperArm: at([57.5, -15.2, 3.7]),
        leftLowerArm: at([-41.6, -139.9, 92.2]),
        leftHand: at([-17.4, 63.6, -2]),
        leftUpperLeg: at([-12.1, -1.6, -8.6]),
        leftLowerLeg: at([25.3, 2.4, 0.5]),
        leftFoot: at([-11.8, 7.3, 4.1]),
        rightUpperLeg: at([-3.6, 16.2, 3.4]),
        rightLowerLeg: at([27.1, -2.6, -0.6]),
        rightFoot: at([-21.3, -15.5, 0.5]),
      },
    };
    const people = new People(counting().renderer, noFiles, noImages);
    const project: ProjectData = {
      ...withPerson({ motion: 'akimbo', joints: 'hard', eases: 1, awake: 0 }),
      animations: { akimbo },
    };
    await people.prepare(project);
    const play = new Play({ project, scene: project.game.start, model: () => undefined });
    play.settle();
    const ana = play.find('ana') as Thing;
    const skeleton = new Skeleton(
      JOINTS.map((name, j) => ({ name, parent: PARENT[j] as number })),
      rigOfLook(ORDINARY).inverseBind,
    );
    const [hips, hand] = [indexOf('hips'), indexOf('leftHand')];
    const [seen, across]: [number[][], number[]] = [[], []];
    for (let f = 0; f < 800; f += 1) {
      play.step(NO_INPUT);
      people.update(play, 1, 1 / 60);
      skeleton.applyPose(people.posed(ana)?.shown as Pose);
      const w = skeleton.world;
      const by = [12, 13, 14].map(
        (c) => (w[hand * 16 + c] as number) - (w[hips * 16 + c] as number),
      );
      /* As the pelvis has it, however that is turned. */
      seen.push(
        [0, 4, 8].map((c) =>
          by.reduce((sum, x, r) => sum + x * (w[hips * 16 + c + r] as number), 0),
        ),
      );
      across.push(w[hips * 16 + 12] as number);
    }
    people.dispose();
    const leapt = seen.map((p, f) =>
      Math.hypot(...p.map((x, c) => x - ((seen[f - 1] ?? p)[c] as number))),
    );
    /* From the one leg to the other, five centimetres: what people do. It was eleven, and they swayed. */
    expect(Math.max(...across.slice(60)) - Math.min(...across.slice(60))).toBeGreaterThan(0.04);
    expect(Math.max(...leapt.slice(60))).toBeLessThan(0.005);
  }, 60_000);
});

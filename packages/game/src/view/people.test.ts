import type { Images } from './images.ts';
import { figureOf } from '../people/figure.ts';
import { ORDINARY } from '../people/look.ts';
import { ZONES, centred, zoneMesh } from '../people/zones.ts';
import type { Zone } from '../people/zones.ts';
import { bare } from './dressable.ts';
import { describe, expect, it } from 'vitest';
import type { MeshHandle, RendererApi } from '@driftengine/core';
import { createProject } from '../project/create.ts';
import type { ComponentData, ProjectData } from '../project/types.ts';
import { MOTIONS } from '../people/motions.ts';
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

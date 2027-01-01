import { expect, test } from 'vitest';
import { Thing, solidsIn } from '@driftengine/assets';
import { readDrft, sourceOf, writeDrft } from '@driftengine/drft';
import type { MeshData } from '@driftengine/drft';
import { solidVolume } from '../../test/model.ts';
import { edgesOf } from './shown.ts';
import { touched } from './touch.ts';
import { ModelWork } from './work.ts';
import { grows } from './matrix.ts';
import { meant, namesOf } from './parts.ts';
import { boxOf, standing } from './place.ts';
import type { Model, Told } from './step.ts';
import { EMPTY, STEPS, allDone, done, schemaOf } from './steps.ts';

const make = (...steps: Told[]): Promise<Model> => allDone(EMPTY, steps);
const box = (model: Model, what?: string): { low: number[]; high: number[] } => {
  const { low, high } = boxOf(model, meant(model, what))!;
  const near = (list: readonly number[]): number[] =>
    list.map((x) => Math.round(x * 1e4) / 1e4 + 0);
  return { low: near(low), high: near(high) };
};
const mesh = (model: Model, what: string): MeshData =>
  model.meshes[meant(model, what)[0]!] as MeshData;

test('EVERY STEP DOES ITS OWN EXAMPLE, says what it takes, and what comes of it can be written and read', async () => {
  const shapes = STEPS.filter(({ group }) => group === 'add');
  for (const step of shapes.filter(({ name }) => name !== 'letters')) {
    const model = await make({ do: step.name, ...step.example });
    const { meshes, nodes } = readDrft(writeDrft(model));
    expect(meshes[0]!.indices.length, step.name).toBeGreaterThan(5);
    expect(nodes[0]!.name).toBe(step.name === 'rooms' ? 'walls' : step.name);
    const { low } = box(model);
    const stands = !['sheet', 'sweep', 'ground', 'letters', 'rooms'].includes(step.name);
    if (stands)
      expect(low[1], `${step.name} stands on its foot`).toBeCloseTo(
        (step.example.at as number[] | undefined)?.[1] ?? 0,
        2,
      );
    expect(schemaOf(step)).toMatchObject({
      type: 'object',
      required: expect.arrayContaining(['do']),
    });
  }
  for (const { name, about, title, fields } of STEPS) {
    expect(`${title}${about}`, name).not.toMatch(/[—]|\.$/);
    for (const field of Object.values(fields))
      expect(field.about.length, `${name} says what it takes`).toBeGreaterThan(3);
  }
  expect(new Set(STEPS.map(({ name }) => name)).size).toBe(STEPS.length);
});

test('EVERY SHAPE IS CLOSED AND THE RIGHT SIDE OUT: what it holds is more than nothing', async () => {
  for (const name of [
    'box',
    'ball',
    'cylinder',
    'tube',
    'ring',
    'capsule',
    'lathe',
    'extrude',
    'sweep',
    'wall',
    'arch',
    'stairs',
    'rock',
  ]) {
    const step = STEPS.find((one) => one.name === name)!;
    const model = await make({ do: name, ...step.example, at: [0, 0, 0] });
    expect(solidVolume(model.meshes[0] as MeshData), name).toBeGreaterThan(0.0001);
  }
  const one = await make({ do: 'extrude', outline: [0, 0, 2, 0, 2, 1, 0, 1], height: 0.5 });
  expect(box(one)).toEqual({ low: [0, 0, 0], high: [2, 0.5, 1] });
  const standingUp = await make({
    do: 'extrude',
    outline: [0, 0, 2, 0, 2, 1, 0, 1],
    height: 0.5,
    standing: true,
  });
  expect(box(standingUp)).toEqual({ low: [0, 0, -0.25], high: [2, 1, 0.25] });
});

test('A PART MOVES WITH WHAT HANGS ON IT, and still turns about its own place', async () => {
  const crane = await make(
    { do: 'box', name: 'mast', size: [1, 4, 1] },
    { do: 'box', name: 'arm', size: [3, 0.5, 0.5], at: [2, 4, 0] },
    { do: 'box', name: 'hut', size: [1, 1, 1], at: [9, 0, 0] },
  );
  const hung: Model = {
    ...crane,
    nodes: crane.nodes!.map((node) => (node.name === 'arm' ? { ...node, parent: 0 } : node)),
  };
  const moved = await done(hung, { do: 'move', what: 'mast', by: [0, 0, 5] });
  expect(box(moved, 'arm')).toEqual({ low: [0.5, 4, 4.75], high: [3.5, 4.5, 5.25] });
  expect(box(moved, 'hut')).toEqual(box(hung, 'hut'));
  expect(standing(moved.nodes!)[1]!.slice(12, 15)).toEqual([2, 4, 5]);
  const turned = await done(hung, { do: 'turn', what: 'mast', by: [0, 90, 0], about: [0, 0, 0] });
  expect(box(turned, 'arm')).toEqual({ low: [-0.25, 4, -3.5], high: [0.25, 4.5, -0.5] });
  const place = standing(turned.nodes!)[1]!;
  expect(place.slice(12, 15).map((x) => Math.round(x * 1e6) / 1e6 + 0)).toEqual([0, 4, -2]);
  expect(grows(place)).toBeCloseTo(1);
  const stretched = await done(hung, { do: 'scale', what: 'mast', by: [1, 2, 1] });
  expect(box(stretched, 'mast').high[1]).toBe(8);
  expect(box(stretched, 'arm').low[1]).toBe(8);
});

test('A MIRRORED PART IS STILL THE RIGHT SIDE OUT', async () => {
  const model = await make(
    { do: 'wall', openings: [0.6, 0, 0.9, 2.1] },
    { do: 'mirror', what: 'wall', at: 5, both: true },
  );
  expect(namesOf(model)).toEqual(['wall', 'wall 2']);
  expect(box(model, 'wall 2')).toEqual({ low: [8, 0, -0.1], high: [12, 3, 0.1] });
  expect(solidVolume(mesh(model, 'wall 2'))).toBeCloseTo(solidVolume(mesh(model, 'wall')), 5);
});

test('A HOLE IS CUT, what cut it is gone, and the names of what is left hold', async () => {
  const model = await make(
    { do: 'box', name: 'plank', size: [2, 0.1, 1], colour: '#804020' },
    { do: 'cylinder', name: 'drill', radius: 0.2, height: 1, at: [0, -0.5, 0] },
    { do: 'ball', name: 'knob' },
    { do: 'cut', what: 'plank', with: 'drill' },
  );
  expect(namesOf(model)).toEqual(['plank', 'knob']);
  expect(solidVolume(mesh(model, 'plank'))).toBeCloseTo(0.2 - Math.PI * 0.04 * 0.1, 2);
  expect(model.materials!.map(({ name }) => name)).toEqual(['plank', 'knob']);
  expect(
    [...mesh(model, 'plank').colors.slice(0, 3)].map((x) => Math.round(x * 100) / 100),
  ).toEqual([0.22, 0.05, 0.01]);
});

test('PARTS ARE TAKEN OUT WITH ALL THAT WAS ONLY ABOUT THEM, and everything else points where it did', async () => {
  const model = await make(
    { do: 'box', name: 'a' },
    { do: 'box', name: 'b' },
    { do: 'box', name: 'c' },
  );
  const full: Model = {
    ...model,
    substances: [{ material: 2, substance: 'iron' }] as unknown as Model['substances'],
    instances: [
      { mesh: 1, transforms: Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 7, 0, 0, 1]) },
    ],
    textures: [
      { name: 'x', codec: 1, width: 1, height: 1, bytes: new Uint8Array(1) },
      { name: 'y', codec: 1, width: 1, height: 1, bytes: new Uint8Array(2) },
    ],
    materials: model.materials!.map((one, i) => ({ ...one, albedo: i === 0 ? 0 : 1 })),
  };
  const next = await done(full, { do: 'remove', what: 'a' });
  expect(namesOf(next)).toEqual(['b', 'c']);
  expect(next.instances![0]!.mesh).toBe(0);
  expect(next.substances![0]).toMatchObject({ material: 1 });
  expect(next.textures!.map(({ name }) => name)).toEqual(['y']);
  expect(next.materials!.map(({ albedo }) => albedo)).toEqual([0, 0]);
  expect(full.meshes).toHaveLength(3);
});

test('JOINED PARTS ARE ONE DRAW AND SPLIT ONES ARE THEIR PIECES AGAIN', async () => {
  const row = await make(
    { do: 'box', name: 'post', size: [0.1, 1, 0.1] },
    { do: 'copy', what: 'post', by: [1, 0, 0], times: 4 },
  );
  expect(row.meshes).toHaveLength(5);
  const one = await done(row, { do: 'join', what: 'post*', name: 'fence' });
  expect(namesOf(one)).toEqual(['fence']);
  expect(mesh(one, 'fence').indices).toHaveLength(5 * 36);
  const again = await done(one, { do: 'split', what: 'fence' });
  expect(again.meshes).toHaveLength(5);
  expect(box(again)).toEqual(box(row));
});

test('A SMOOTH BALL OF FLAT FACES AND BACK: which edges are seen is by their angle', async () => {
  const ball = await make({ do: 'ball', sides: 16 });
  const flat = await done(ball, { do: 'smooth', angle: 0 });
  const round = await done(flat, { do: 'smooth', angle: 60 });
  expect(mesh(flat, 'ball').positions.length).toBeGreaterThan(
    mesh(ball, 'ball').positions.length * 2,
  );
  expect(mesh(round, 'ball').positions.length).toBeLessThan(
    mesh(flat, 'ball').positions.length / 2,
  );
  const { positions, normals } = mesh(round, 'ball');
  const lean = Array.from(
    { length: positions.length / 3 },
    (_, i) =>
      (positions[i * 3]! * normals[i * 3]! +
        (positions[i * 3 + 1]! - 0.5) * normals[i * 3 + 1]! +
        positions[i * 3 + 2]! * normals[i * 3 + 2]!) /
      0.5,
  );
  expect(Math.min(...lean)).toBeGreaterThan(0.97);
});

test('A MODEL WITH BONES IS MADE LARGER WITH ITS SKELETON AND ITS MOVEMENTS, every joint still of a scale of one', async () => {
  const arm = await make({ do: 'box', name: 'arm', size: [0.2, 2, 0.2] });
  const one = arm.meshes[0] as MeshData;
  const count = one.positions.length / 3;
  const weights = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) weights[i * 4] = 1;
  const joints = Float32Array.from({ length: count * 4 }, (_, i) =>
    i % 4 === 0 && one.positions[Math.floor(i / 4) * 3 + 1]! > 1 ? 1 : 0,
  );
  const model: Model = {
    ...arm,
    meshes: [{ ...one, joints, weights }],
    skins: [
      {
        joints: [
          { parent: -1, name: 'shoulder' },
          { parent: 0, name: 'elbow' },
        ],
        inverseBind: Float32Array.from([
          1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1,
          0, 1,
        ]),
      },
    ],
    clips: [
      {
        name: 'walk',
        durationSec: 1,
        tracks: [
          {
            joint: 0,
            path: 'translation',
            times: Float32Array.of(0, 1),
            values: Float32Array.of(0, 0, 0, 1, 0, 0),
          },
          {
            joint: 1,
            path: 'translation',
            times: Float32Array.of(0),
            values: Float32Array.of(0, 1, 0),
          },
        ],
      },
    ],
  };
  const large = await allDone(model, [
    { do: 'size', times: 2 },
    { do: 'turn', by: [0, 90, 0] },
  ]);
  expect(box(large).high[1]).toBe(4);
  const { inverseBind } = large.skins![0]!;
  expect([...inverseBind.slice(16, 32)].map((x) => Math.round(x * 1e5) / 1e5 + 0)).toEqual([
    0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, -2, 0, 1,
  ]);
  const [walk, elbow] = large.clips![0]!.tracks;
  expect([...walk!.values].map((x) => Math.round(x * 1e5) / 1e5 + 0)).toEqual([0, 0, 0, 0, 0, -2]);
  expect([...elbow!.values]).toEqual([0, 2, 0]);
  await expect(done(model, { do: 'move', what: 'arm', by: [1, 0, 0] })).rejects.toThrow(
    /bent by bones/,
  );
});

test('A MOVEMENT IS CUT WITH A KEY AT EITHER END, and nothing is named twice', async () => {
  const model: Model = {
    ...(await make({ do: 'box' })),
    skins: [
      {
        joints: [{ parent: -1, name: 'a' }],
        inverseBind: Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
      },
    ],
    clips: [
      {
        name: 'take',
        durationSec: 4,
        tracks: [
          {
            joint: 0,
            path: 'translation',
            times: Float32Array.of(0, 2, 4),
            values: Float32Array.of(0, 0, 0, 2, 0, 0, 2, 2, 0),
          },
        ],
      },
    ],
  };
  const next = await done(model, {
    do: 'movement',
    clip: 'take',
    from: 1,
    until: 3,
    faster: 2,
    to: 'step',
    copy: true,
  });
  expect(next.clips!.map(({ name, durationSec }) => [name, durationSec])).toEqual([
    ['take', 4],
    ['step', 1],
  ]);
  const { times, values } = next.clips![1]!.tracks[0]!;
  expect([[...times], [...values]]).toEqual([
    [0, 0.5, 1],
    [1, 0, 0, 2, 0, 0, 2, 1, 0],
  ]);
  await expect(done(next, { do: 'movement', clip: 'take', to: 'step' })).rejects.toThrow(/already/);
  await expect(done(next, { do: 'movement', clip: 'take', mirrored: true })).rejects.toThrow(
    /other side by their names/,
  );
  const eye = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const twoArmed = {
    ...model,
    skins: [
      {
        joints: [
          { parent: -1, name: 'arm.L' },
          { parent: -1, name: 'arm.R' },
        ],
        inverseBind: Float32Array.from([...eye, ...eye])
          .fill(-0.2, 12, 13)
          .fill(0.2, 28, 29),
      },
    ],
  };
  const across = await done(twoArmed, {
    do: 'movement',
    clip: 'take',
    mirrored: true,
    copy: true,
    to: 'other',
  });
  expect(across.clips?.[1]?.tracks[0]?.joint).toBe(1);
  expect(across.clips?.[1]?.tracks[0]?.values[3]).toBeCloseTo(-2, 5);
});

test('A MISTAKE IS TOLD WITH ITS STEP AND WHAT WOULD BE RIGHT, and nothing is half done', async () => {
  const refusal = async (...steps: Told[]): Promise<string> =>
    make({ do: 'box', name: 'crate' }, ...steps).then(
      () => 'fine',
      (error: { sentence: string }) => error.sentence,
    );
  expect(await refusal({ do: 'move', what: 'krate', by: [0, 1, 0] })).toMatch(
    /No part is called "krate" \(step 2, move\)\. There is crate/,
  );
  expect(await refusal({ do: 'move', what: 'crate' })).toMatch(/"move" needs "by"/);
  expect(await refusal({ do: 'move', what: 'crate', by: [0, 1] })).toMatch(/three numbers/);
  expect(await refusal({ do: 'move', what: 'crate', by: [0, 1, 0], how: 1 })).toMatch(
    /takes no "how"/,
  );
  expect(await refusal({ do: 'dissolve' })).toMatch(/no step called "dissolve"/);
  expect(await refusal({ do: 'surface', colour: 'red' })).toMatch(/a colour, as "#8a5a33"/);
});

test('A FILE THAT IS OPENED, CHANGED AND WRITTEN LOSES NOTHING THAT WAS NOT CHANGED', async () => {
  const first = await make(
    { do: 'box', name: 'crate' },
    { do: 'collide' },
    { do: 'lamp', name: 'one' },
    { do: 'data', name: 'doors', numbers: [1, 2, 3], width: 3 },
    { do: 'levels', shares: [0.5] },
  );
  const asset = readDrft(writeDrft(first));
  const next = readDrft(
    writeDrft(await done(sourceOf(asset), { do: 'surface', what: 'crate', roughness: 0.25 })),
  );
  expect([
    next.colliders.length,
    next.lights[0]!.name,
    next.data[0]!.name,
    next.levels.length,
  ]).toEqual([1, 'one', 'doors', 1]);
  expect(next.meshes[0]!.roughness?.[0]).toBe(0.25);
});

test('A STEP IN THE MIDDLE IS TAKEN OUT OR SAID OTHERWISE and those after it are done again, or nothing is', async () => {
  const work = new ModelWork(EMPTY);
  await Promise.all([
    work.do({ do: 'box', name: 'a' }),
    work.do({ do: 'box', name: 'b', at: [3, 0, 0] }),
    work.do({ do: 'move', what: 'b', by: [0, 1, 0] }),
  ]);
  expect(work.steps.map((one) => one.do)).toEqual(['box', 'box', 'move']);
  await work.change(1, { do: 'box', name: 'b', at: [5, 0, 0] });
  expect(box(work.model, 'b').low).toEqual([4.5, 1, -0.5]);
  await expect(work.change(1, null)).rejects.toThrow(
    /Step 2, "move", has nothing to work on then: No part is called "b"/,
  );
  expect(namesOf(work.model)).toEqual(['a', 'b']);
  await work.change(0, null);
  expect(namesOf(work.model)).toEqual(['b']);
  work.undo();
  work.undo();
  expect(work.model.meshes).toHaveLength(0);
  work.redo();
  expect(box(work.model, 'b').low).toEqual([4.5, 0, -0.5]);
  await work.do({ do: 'ball' });
  expect(work.canRedo).toBe(false);
});

test('A PRESS ON THE PICTURE MEETS THE NEAREST PART, copies and all', async () => {
  const model = await make(
    { do: 'box', name: 'front' },
    { do: 'box', name: 'back', at: [0, 0, -5] },
  );
  const copied: Model = {
    ...model,
    instances: [
      { mesh: 0, transforms: Float32Array.from([2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 3, 1]) },
    ],
  };
  expect(touched(model, [0, 0.5, 10], [0, 0, -1])).toMatchObject({ part: 0, far: 9.5 });
  expect(touched(copied, [0, 0.5, 10], [0, 0, -2])).toMatchObject({
    part: 0,
    far: 6,
    at: [0, 0.5, 4],
  });
  expect(touched(model, [0, 0.5, 10], [0, 0, -1], (part) => part === 0)).toMatchObject({
    part: 1,
    far: 14.5,
  });
  expect(touched(model, [3, 0.5, 10], [0, 0, -1])).toBeNull();
});

test('WHAT IS DRAWN ROUND A PART IS ITS EDGES and not the diagonals of its flat faces, and a ball has all of its own', async () => {
  const model = await make({ do: 'box' }, { do: 'ball', sides: 48 });
  expect(edgesOf(model, [0]).lines.length / 6).toBe(18);
  expect(edgesOf(model, [0], 1000, 20).lines.length / 6).toBe(12);
  expect(edgesOf(model, [1], 1e5, 20).lines.length / 6).toBeGreaterThan(1000);
  expect(edgesOf(model, [1], 100)).toMatchObject({ left: expect.any(Number) });
  expect(edgesOf(model, [1], 100).lines.length / 6).toBe(100);
});

test('WHAT A FORM SHOWS IS WHAT A STEP DOES: its own numbers are said once', async () => {
  const box_ = STEPS.find(({ name }) => name === 'box')!;
  expect(
    (schemaOf(box_)['properties'] as Record<string, { default?: unknown }>)['size']!.default,
  ).toEqual([1, 1, 1]);
  const said = Object.fromEntries(
    Object.entries(box_.fields).flatMap(([name, { otherwise }]) =>
      otherwise === undefined ? [] : [[name, otherwise]],
    ),
  );
  expect((await make({ do: 'box', ...said })).meshes).toEqual((await make({ do: 'box' })).meshes);
});

test('A LEVEL KEEPS WHAT IS SOLID OF IT, by what each part is for', async () => {
  const model = await make(
    { do: 'box', name: 'floor', size: [9, 0.2, 9] },
    { do: 'rock' },
    { do: 'tree' },
    { do: 'role', what: 'floor', as: 'ground' },
    { do: 'role', what: 'tree', as: 'none' },
    { do: 'solids' },
  );
  const solids = solidsIn(readDrft(writeDrft(model)).data)!;
  expect(solids.parts.map(({ name, role }) => [name, role])).toEqual([
    ['floor', 'ground'],
    ['rock', 'solid'],
  ]);
  expect((await done(model, { do: 'solids', none: true })).data).toBeUndefined();
});

test('ROOMS ARE PARTS WITH NAMES AND ROLES AND FEW BODIES, and sand lies on their floor and on nothing else', async () => {
  const example = {
    do: 'rooms',
    rooms: [0, 0, 0, 6, 3, 5],
    openings: [2, 0, -0.4, 3.1, 2.2, 0.1],
    outside: 'none',
  };
  const model = await make(example, { do: 'loose', of: 'rubble' });
  expect(namesOf(model)).toEqual(['walls', 'floors', 'ceilings', 'rubble', 'stones']);
  expect(model.nodes?.map(({ props }) => props?.role)).toEqual([
    'solid',
    'ground',
    'solid',
    /* A foot stands on what lies there, or it is in it to the ankle. A stone is stepped over. */
    'ground',
    'none',
  ]);
  expect(model.colliders?.length).toBeLessThan(12);
  const { low, high } = box(model, 'rubble');
  /* Within the thickness of a wall, where the floor itself goes on a little behind it. */
  const reach = [low[0]!, 6 - high[0]!, low[2]! + 0.3, 5 - high[2]!, 0.2 - high[1]!];
  expect(Math.min(...reach)).toBeGreaterThan(-0.05);
  expect(box(model, 'stones').high[1]).toBeLessThan(0.4);
  await expect(make({ ...example, rooms: [0, 0, 0] })).rejects.toThrow('six numbers');
  await expect(make(example, { do: 'loose', from: -5 })).rejects.toThrow('No floor');
});

test('EVERY SHARP EDGE IS ROUNDED AND IT STAYS CLOSED, and one that was cut out of another as well', async () => {
  const crate = await make(
    { do: 'box', size: [1, 0.6, 0.8] },
    { do: 'round', much: 0.03, steps: 3 },
  );
  const made = mesh(crate, 'box');
  const sides = new Map<string, number>();
  const place = (v: number): string =>
    [0, 1, 2].map((c) => Math.round(made.positions[v * 3 + c]! * 1e5)).join();
  for (let i = 0; i < made.indices.length; i += 1) {
    const to = made.indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const key = [place(made.indices[i]!), place(to)].sort().join(' ');
    sides.set(key, (sides.get(key) ?? 0) + 1);
  }
  expect([...sides.values()].every((n) => n === 2)).toBe(true);
  /* A slope of 3 cm off each of twelve edges, 9.6 m in all, rounded out again by most of half of it. */
  expect(solidVolume(made)).toBeLessThan(0.48 - 0.0015);
  expect(solidVolume(made)).toBeGreaterThan(0.48 - 0.0045);
  expect(box(crate)).toEqual({ low: [-0.5, 0, -0.4], high: [0.5, 0.6, 0.4] });
  await expect(make({ do: 'ball' }, { do: 'round', much: 0.01 })).rejects.toThrow('no sharp edge');
});

test('WEATHERED, its colours are not one colour any more, its shape is what it was, and it can be written', async () => {
  const model = await make(
    { do: 'box', size: [1, 1, 1], colour: '#803020' },
    { do: 'round', much: 0.02 },
    { do: 'weather', wear: 1, dirt: 0.8 },
  );
  const { colors, positions } = mesh(model, 'box');
  expect(
    new Set(Array.from({ length: colors.length / 3 }, (_, i) => colors[i * 3]!.toFixed(2))).size,
  ).toBeGreaterThan(10);
  expect(positions.length / 3).toBeGreaterThan(1000);
  expect(solidVolume(mesh(model, 'box'))).toBeCloseTo(
    solidVolume(
      mesh(await make({ do: 'box', size: [1, 1, 1] }, { do: 'round', much: 0.02 }), 'box'),
    ),
    5,
  );
  expect(readDrft(writeDrft(model)).meshes[0]!.colors.length).toBe(colors.length);
});

test('A DOOR IS HUNG AND ITS HANDLE NAMED, kept in the file, and it opens there as it was hung', async () => {
  const model = await make(
    { do: 'box', name: 'frame', size: [1.1, 2.1, 0.1], at: [2, 0, 1] },
    { do: 'box', name: 'door', size: [0.9, 2, 0.04], at: [2, 0, 1.1] },
    { do: 'box', name: 'knob', size: [0.05, 0.05, 0.06], at: [2.4, 1, 1.15] },
    { do: 'hinge', what: ['door', 'knob'], at: [1.55, 0, 1.1], from: 0, to: 110 },
    { do: 'spot', name: 'handle', at: [2.4, 1, 1.18], on: 'door' },
  );
  const read = readDrft(writeDrft(model));
  const thing = new Thing(read.nodes);
  expect([thing.joints.map(({ name, from, to }) => [name, from, to]), thing.spots]).toEqual([
    [['door', 0, 110]],
    ['handle'],
  ]);
  const at = (): number[] =>
    [...thing.spot('handle').subarray(12, 15)].map((x) => Math.round(x * 1000) / 1000);
  expect(at()).toEqual([2.4, 1, 1.18]);
  thing.set('door', 90);
  /* 0.85 along the door and 0.08 before it, a quarter turn about the hinge. */
  expect(at()).toEqual([1.63, 1, 0.25]);
  expect([...thing.matrixOf(2)]).toEqual([...thing.matrixOf(1)]);
  expect([...thing.matrixOf(0)].slice(12, 15)).toEqual([0, 0, 0]);
  await expect(
    make({ do: 'box', name: 'lid' }, { do: 'hinge', what: 'lid', from: 0 }),
  ).rejects.toThrow('one end');
  await expect(
    make({ do: 'box', name: 'lid' }, { do: 'hinge', what: 'lid', from: 0, to: 90, rests: 120 }),
  ).rejects.toThrow('cannot be');
});

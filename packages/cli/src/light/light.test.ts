import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { readDrft, writeDrft } from '@driftengine/drft';
import { heardBy } from '../voice.ts';
import { type LightGiven, lightFile } from './light.ts';

const FLOOR = {
  positions: new Float32Array([0, 0, 0, 0, 0, 3, 3, 0, 3, 3, 0, 0]),
  normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
  colors: new Float32Array(12).fill(0.5),
  emissive: new Float32Array(4),
  uvs: new Float32Array([0, 0, 0, 1, 1, 1, 1, 0]),
  indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
};
const root = mkdtempSync(path.join(tmpdir(), 'lit-'));
const put = (name: string, text: string | Uint8Array): void =>
  writeFileSync(path.join(root, name), text);
put('level.drft', new Uint8Array(writeDrft({ meshes: [FLOOR] })));
put(
  'lights.json',
  JSON.stringify({ sky: { above: [1, 1, 1], below: [0, 0, 0] }, samples: { at: [[1.5, 1, 1.5]] } }),
);
const bake = async (told: LightGiven, level = 'level.drft') => {
  const heard: string[] = [];
  const voice = {
    say: (line: string) => void heard.push(line),
    warn: (line: string) => void heard.push(line),
  };
  const lit = await heardBy(voice, () =>
    lightFile(level, { lights: 'lights.json', rays: 8, density: 2, threads: 0, ...told }, root),
  );
  return { lit, heard: heard.join('\n') };
};

it('A GRADE FOR MANY ROOMS IS TAKEN FOR ONE THAT HAS NOT ALL OF ITS PARTS, and says which it has not', async () => {
  put(
    'grade.json',
    JSON.stringify({ strength: { candles: 2, sky: 0.5 }, tint: { moon: [0, 0, 1] } }),
  );
  const plain = await bake({ out: 'plain.drft' });
  expect(plain.heard).not.toContain('the grade has');
  const graded = await bake({ out: 'graded.drft', grade: 'grade.json' });
  expect(graded.heard).toContain('the grade has "candles", "moon", and this light has');
  expect(graded.lit.traced).toBe(false);
  const light = (name: string): number =>
    readDrft(Uint8Array.from(readFileSync(path.join(root, name))).buffer).lightSamples!.light[0]!;
  expect(light('graded.drft') / light('plain.drft')).toBeCloseTo(0.5, 3);
});

it('a place in the air of one own is kept, and a level without any says that nothing that moves is lit', async () => {
  const lit = await bake({ out: 'some.drft' });
  expect(lit.lit.samples).toBe(1);
  expect(lit.heard).not.toContain('no light is kept in the air');
  expect((await bake({ out: 'none.drft', samples: 'none' })).heard).toContain(
    'no light is kept in the air',
  );
});

it('a folder for --parts is answered with a file in it, and not with a stack trace', async () => {
  mkdirSync(path.join(root, 'kept'));
  await expect(bake({ parts: 'kept' })).rejects.toThrow('kept is a folder');
});

it('PIECES THAT LIE ON EACH OTHER ARE SAID BY THE NAME OF THEIR MESH where the bake stops for them, and a summary counts the charts', async () => {
  const level = (name: string, lightmapUvs: Float32Array): void =>
    put(
      name,
      new Uint8Array(
        writeDrft({
          meshes: [{ ...FLOOR, lightmapUvs }],
          nodes: [
            {
              name: 'north wall',
              parent: -1,
              mesh: 0,
              translation: [0, 0, 0],
              rotation: [0, 0, 0, 1],
              scale: [1, 1, 1],
            },
          ],
        }),
      ),
    );
  /* Folded along its diagonal, so that one half lies on the other. */
  level('folded.drft', new Float32Array([0, 0, 0, 3, 3, 3, 0, 3]));
  await expect(bake({}, 'folded.drft')).rejects.toThrow(
    /"north wall" \(mesh 0\) has pieces that lie on each other/,
  );
  level('flat.drft', new Float32Array([0, 0, 0, 3, 3, 3, 3, 0]));
  expect((await bake({}, 'flat.drft')).heard).toContain('full with 1 chart;');
});

it('GROUPS OF LAMPS THAT GO ON AND OFF BY THEMSELVES ARE IN THE ONE FILE, with the floor in as many pieces as it has grounds, and nothing is traced for it', async () => {
  const lamp = (x: number, z: number, group: string) => ({
    x,
    y: 0.6,
    z,
    r: 1,
    g: 1,
    b: 1,
    radius: 4,
    group,
  });
  put(
    'rooms.json',
    JSON.stringify({ lamps: [lamp(0.7, 2.3, 'shop'), lamp(2.3, 0.7, 'office')], samples: false }),
  );
  put('on.json', JSON.stringify({ switched: ['shop', 'office', 'cellar'] }));
  const wide = { lights: 'rooms.json', density: 6, rays: 16 };
  const plain = await bake({ ...wide, out: 'rooms.drft' });
  expect(plain.heard).not.toContain('left out there');
  const { lit, heard } = await bake({ ...wide, out: 'rooms.on.drft', grade: 'on.json' });
  expect(lit.traced).toBe(false);
  expect(heard).toContain('the grade has "cellar"');
  const file = readDrft(Uint8Array.from(readFileSync(path.join(root, 'rooms.on.drft'))).buffer);
  expect(file.lightBinds.map(({ second }) => second?.group).sort()).toEqual(['office', 'shop']);
  expect(file.lightPages).toHaveLength(2);
  for (const { page, second } of file.lightBinds) expect(second!.page).toBe(page - 1);
  put('wrong.json', JSON.stringify({ switched: 'shop' }));
  await expect(bake({ ...wide, grade: 'wrong.json' })).rejects.toThrow('a list of names');
});

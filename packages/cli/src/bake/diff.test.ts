import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { drftToGlb } from '@driftengine/assets';
import { readDrft, writeDrft, type AnimationClip } from '@driftengine/drft';
import { ball } from '../../test/model.ts';
import { heardBy } from '../voice.ts';
import { bakeFile } from './bake.ts';
import { compareModels } from './diff.ts';

const quiet = <T>(work: () => Promise<T>): Promise<T> =>
  heardBy({ say: () => {}, warn: () => {} }, work);
const upright = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const joint = (name: string, parent: number) => ({
  name,
  parent,
  translation: [0, 0, 0] as const,
  rotation: [0, 0, 0, 1] as const,
  scale: [1, 1, 1] as const,
});
const nod: AnimationClip = {
  name: 'nod',
  durationSec: 1,
  tracks: [
    {
      joint: 1,
      path: 'rotation',
      times: new Float32Array([0, 1]),
      values: new Float32Array([0, 0, 0, 1, 0.2588, 0, 0, 0.9659]),
    },
  ],
};

it('AN OLD .glb IS HELD AGAINST THE NEW .drft: the same where nothing was lost, and told where a movement was', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'diff-'));
  const at = (name: string): string => path.join(root, name);
  const skins = [
    {
      joints: [joint('root', -1), joint('head', 0)],
      inverseBind: Float32Array.from([...upright, ...upright]),
    },
  ];
  const whole = writeDrft({ meshes: [ball()], skins, clips: [nod] });
  writeFileSync(at('old.glb'), drftToGlb(readDrft(whole)).glb);
  await quiet(() => bakeFile(at('old.glb'), { out: at('new.drft'), pack: true }));
  expect((await quiet(() => compareModels(at('old.glb'), at('new.drft')))).same).toBe(true);
  /* And one that came out without its movement is not the same, though every triangle is there. */
  writeFileSync(at('still.drft'), new Uint8Array(writeDrft({ meshes: [ball()], skins })));
  const lost = await quiet(() => compareModels(at('old.glb'), at('still.drft')));
  expect(lost.same).toBe(false);
  expect(lost.differing).toContain('movements');
});

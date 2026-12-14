import { NO_INPUT, Play } from '@driftengine/game';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TEMPLATES } from '../templates/index.ts';
import { SCENES } from './acts.ts';
import {
  BEFORE,
  LETTERS,
  arrivalsOf,
  arriving,
  beginsAt,
  namedBy,
  typed,
  wordsAt,
} from './reel.ts';
import type { Act } from './reel.ts';

const ACT: Act = {
  id: 'x',
  words: 'A hill, then two trees.',
  cues: [
    { after: 'A hill', things: ['hill'] },
    { after: 'trees', things: ['tree-*'], way: 'pop', over: 1 },
  ],
};

describe('the games behind the first page', () => {
  it.each(SCENES)(
    '$id SAYS NOTHING THAT DOES NOT COME: every word it waits for is in it, and brings something',
    (scene) => {
      const project = scene.make();
      const play = new Play({ project, scene: project.game.start });
      const ids = play.things.map((one) => one.id);
      for (const cue of scene.cues) {
        expect(beginsAt(scene, cue)).toBeLessThanOrEqual(BEFORE + typed(scene));
        for (const name of cue.things ?? [])
          expect(namedBy({ ...cue, things: [name] }, ids), name).not.toEqual([]);
        expect((cue.things?.length ?? 0) + Object.keys(cue.world ?? {}).length).toBeGreaterThan(0);
      }
      /* Nobody comes twice. */
      const all = arrivalsOf(scene, ids).map((one) => one.id);
      expect(new Set(all).size).toBe(all.length);
      expect(scene.words.length).toBeLessThan(100);
    },
  );

  it.each(SCENES)(
    '$id plays itself: whoever is played has gone somewhere after ten seconds',
    (scene) => {
      const project = scene.make();
      const play = new Play({ project, scene: project.game.start });
      for (let i = 0; i < 4; i += 1) play.step(NO_INPUT);
      scene.ready?.(play);
      for (let i = 0; i < 240; i += 1) play.step(scene.drive(play));
      const [x, z] = [play.find('player')?.x ?? 0, play.find('player')?.z ?? 0];
      let far = 0;
      for (let i = 0; i < 360; i += 1) {
        play.step(scene.drive(play));
        const one = play.find('player');
        far = Math.max(far, Math.hypot((one?.x ?? 0) - x, (one?.z ?? 0) - z));
      }
      expect(far).toBeGreaterThan(0.5);
      expect(play.over).toBeNull();
    },
  );
});

it('a thing comes as the last letter of its word lands, and several one after another', () => {
  const [hill, first, last] = arrivalsOf(ACT, ['sea', 'hill', 'tree-1', 'tree-2']);
  expect(hill).toMatchObject({ id: 'hill', way: 'rise', at: BEFORE + 6 / LETTERS });
  expect(first?.at).toBeCloseTo(BEFORE + 22 / LETTERS, 6);
  expect(last?.at).toBeCloseTo(BEFORE + 22 / LETTERS + 1, 6);
  expect(wordsAt(ACT, 0)).toBe('');
  expect(wordsAt(ACT, BEFORE + 6.5 / LETTERS)).toBe('A hill');
  expect(wordsAt(ACT, 99)).toBe(ACT.words);
  expect(() => beginsAt(ACT, { after: 'a lake' })).toThrow(/a lake/);
});

it('what rises keeps its foot on the ground, what drops keeps its size, and both end where they stand', () => {
  const place = [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 5, 3, -4, 1];
  const out = new Float32Array(16);
  const half = arriving('rise', 0.05, place, 1, out);
  const tall = (half[5] as number) / 2;
  expect(tall).toBeGreaterThan(0.1);
  expect(tall).toBeLessThan(0.9);
  /* The middle is as far over the foot as the whole has grown. */
  expect(half[13]).toBeCloseTo(1 + 2 * tall, 5);
  expect(half[0]).toBe(2);
  const high = arriving('drop', 0, place, 1, out);
  expect([high[5], high[13]]).toEqual([2, 10]);
  for (const way of ['rise', 'drop', 'pop'] as const)
    expect([...arriving(way, 1, place, 1, out)]).toEqual(place);
});

it('every starter has its picture, and every act one to stand in for it', () => {
  const there = (path: string): boolean =>
    existsSync(new URL(`../../../public/${path}.webp`, import.meta.url));
  for (const { id } of TEMPLATES)
    if (id !== 'empty') expect(there(`templates/${id}`), id).toBe(true);
  for (const { id } of SCENES) expect(there(`stage/${id}`), id).toBe(true);
});

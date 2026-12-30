import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Dialogue } from '@driftengine/core';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { readWav, wavOf } from '../sound/wav.ts';
import { hearDialogue } from './listen.ts';
import { speak } from './speaker.ts';

let root = '';
const LINES = {
  mamma: 'mama papa sofa',
  pomodoro: 'tomate simpatia',
  fumo: 'pane e fumo',
  nessuno: 'nessuno ama i ponti',
  gridato: 'una tuta sotto i tetti',
  nuovo: 'non e fatto',
};
const FILE = {
  languages: ['it', 'en'],
  recordings: 'voices/{language}/{line}.wav',
  speakers: { a: {} },
  lines: Object.fromEntries(
    Object.entries(LINES).map(([line, it]) => [
      line,
      {
        who: 'a',
        text: line === 'nuovo' ? { it } : { it, en: it },
        ...(line === 'nuovo' ? {} : {}),
      },
    ]),
  ),
};
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), 'dialogue-'));
  mkdirSync(path.join(root, 'src'));
  mkdirSync(path.join(root, 'public/voices/it'), { recursive: true });
  writeFileSync(
    path.join(root, 'src/dialogue.json'),
    JSON.stringify({
      ...FILE,
      languages: ['it'],
      lines: Object.fromEntries(
        Object.entries(LINES).map(([line, text]) => [line, { who: 'a', text }]),
      ),
    }),
  );
  const put = (line: string, text: string, change: (x: number) => number = (x) => x): void => {
    const { samples, rate } = speak(`_${text.replaceAll(' ', '_')}_`);
    writeFileSync(
      path.join(root, `public/voices/it/${line}.wav`),
      wavOf([samples.map(change)], rate),
    );
  };
  put('mamma', LINES.mamma);
  /* Two that were swapped, one recorded too loud, and one nobody recorded. */
  put('pomodoro', LINES.nessuno);
  put('nessuno', LINES.pomodoro);
  put('fumo', LINES.fumo);
  put('gridato', LINES.gridato, (x) => Math.max(-1, Math.min(1, x * 4)));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

test('WHAT IS WRONG WITH THE RECORDINGS IS TOLD BY LINE: swapped, too loud, not there', async () => {
  const { wrong, recordings, lines, heard } = await hearDialogue('src/dialogue.json', root);
  expect([lines, recordings]).toEqual([6, 5]);
  expect(wrong.map(({ line, kind }) => `${line}: ${kind}`).sort()).toEqual([
    'gridato: clipped',
    'nessuno: other words',
    'nuovo: missing',
    'pomodoro: other words',
  ]);
  expect(wrong.find(({ line }) => line === 'pomodoro')!.says).toContain('sounds like "nessuno"');
  /* And what a game reads of it stands as long as it was recorded. */
  const said = new Dialogue(
    { ...FILE, languages: ['it'], lines: { mamma: { who: 'a', text: 'mama papa sofa' } } },
    { heard },
  ).said('mamma');
  expect(said.isHeard).toBe(true);
  expect(said.seconds).toBeCloseTo(2.18, 1);
  expect(said.mouth?.rate).toBe(50);
}, 60_000);

test('what was heard once is not listened to again', async () => {
  await hearDialogue('src/dialogue.json', root);
  const begun = performance.now();
  await hearDialogue('src/dialogue.json', root);
  /* The two that are doubted are looked at again, and the others are read. */
  expect(performance.now() - begun).toBeLessThan(2500);
}, 60_000);

test('a plain .wav is read as it was written, in one channel or two, and one that is packed is not', () => {
  const [left, right] = [Float32Array.of(0, 0.5, -0.5, 0.25), Float32Array.of(1, -1, 0, 0.1)];
  const { channels, rate } = readWav(wavOf([left, right], 44_100))!;
  expect(rate).toBe(44_100);
  expect([...channels[0]!].map((x) => Number(x.toFixed(3)))).toEqual([0, 0.5, -0.5, 0.25]);
  expect(channels[1]![3]).toBeCloseTo(0.1, 3);
  expect(
    readWav(new TextEncoder().encode('OggS and forty bytes and more of something else')),
  ).toBeNull();
});

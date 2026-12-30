import { mouthAt } from '@driftengine/animation';
import { expect, test } from 'vitest';
import { unitsOf } from './letters.ts';
import { mouthOf } from './mouth.ts';
import { speak } from './speaker.ts';
import type { Spoken } from './speaker.ts';

const [OPEN, WIDE, ROUND, BITE, SHUT] = [0, 1, 2, 3, 4] as const;
/** What the track has in the middle of every letter of a kind, and what of it is shut that should not be. */
function heardOf(spoken: Spoken, given: Parameters<typeof mouthOf>[2]) {
  const { track, misfit } = mouthOf(spoken.samples, spoken.rate, given);
  const out = [0, 0, 0, 0, 0];
  const at = (seconds: number, move: number): number => {
    mouthAt(track, Math.round(seconds * track.rate) / track.rate, out);
    return out[move]!;
  };
  const of = (letters: string, move: number): number[] =>
    spoken.at
      .filter(({ letter }) => letters.includes(letter))
      .map(({ from, to }) => at((from + to) / 2, move));
  return { of, misfit, track };
}
const mean = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / all.length;
const LINES = ['_mama_papa_sofa_', '_tomate_simpatia_', '_pane_e_fumo_', '_nessuno_ama_i_ponti_'];
const said = (line: string): string => line.replaceAll('_', ' ').trim();

test('LIPS ARE SHUT IN EVERY M AND P AND IN NOTHING ELSE, when what is said is known', () => {
  for (const line of LINES)
    for (const voice of [
      { pitch: 110 },
      { pitch: 215, higher: 1.17 },
      { pitch: 90, higher: 0.92, rate: 48_000 },
    ]) {
      const { of } = heardOf(speak(line, voice), { text: said(line), language: 'it' });
      const where = `${line} at ${voice.pitch} Hz`;
      expect(Math.min(...of('mp', SHUT)), where).toBe(1);
      expect(Math.max(...of('aeiounts', SHUT)), where).toBe(0);
    }
});

test('an A is open and an I is not, an I is wide, an O and a U are round, and an F has its lip under the teeth', () => {
  const all = LINES.map((line) => heardOf(speak(line), { text: said(line), language: 'it' }));
  const of = (letters: string, move: number): number =>
    mean(all.flatMap((one) => one.of(letters, move)));
  expect(of('a', OPEN)).toBeGreaterThan(0.6);
  expect(of('iu', OPEN)).toBeLessThan(0.35);
  expect(of('i', WIDE)).toBeGreaterThan(0.6);
  expect(of('ou', WIDE)).toBeLessThan(0.15);
  expect(of('ou', ROUND)).toBeGreaterThan(0.5);
  expect(of('aei', ROUND)).toBeLessThan(0.2);
  expect(of('f', BITE)).toBeGreaterThan(0.7);
  expect(of('_', OPEN)).toBeLessThan(0.12);
});

test('with no text some lips that shut are found by ear, few that are none, and a mouth is open where a voice is', () => {
  let [right, all, wrong, others] = [0, 0, 0, 0];
  for (const line of LINES) {
    const { of } = heardOf(speak(line), {});
    const [shut, open] = [of('mp', SHUT), of('aeiou', SHUT)];
    right += shut.filter((x) => x > 0.5).length;
    all += shut.length;
    wrong += [...open, ...of('nts', SHUT)].filter((x) => x > 0.5).length;
    others += open.length + of('nts', SHUT).length;
  }
  expect(right / all).toBeGreaterThan(0.25);
  expect(wrong / others).toBeLessThan(0.08);
  const { of } = heardOf(speak(LINES[0]!), {});
  expect(mean(of('a', OPEN))).toBeGreaterThan(0.6);
  expect(mean(of('_', OPEN))).toBeLessThan(0.15);
});

test('ANOTHER TEXT FITS WORSE than the one that was said', () => {
  const spoken = LINES.map((line) => speak(line));
  LINES.forEach((line, i) => {
    const own = heardOf(spoken[i]!, { text: said(line), language: 'it' }).misfit;
    LINES.forEach((other, k) => {
      if (k === i) return;
      const theirs = heardOf(spoken[i]!, { text: said(other), language: 'it' }).misfit;
      expect(theirs, `${line} read as ${other}`).toBeGreaterThan(own * 1.5);
    });
  });
});

test('letters say where lips shut in many scripts, and which of them may be silent', () => {
  const shut = (text: string, language: string): number =>
    unitsOf(text, language).filter(({ does }) => does === 'shut').length;
  expect(shut('Bring me the lamp, Bob.', 'en')).toBe(5);
  expect(shut('Komm, Papa!', 'de')).toBe(3);
  expect(shut('Мама мыла раму', 'ru')).toBe(4);
  expect(shut('ママはパンを食べます', 'ja')).toBe(5);
  /* What ends one syllable and begins the next is one time that they are shut. */
  expect(shut('엄마 밥', 'ko')).toBe(3);
  expect(shut('Buenos días, vecino', 'es')).toBe(2);
  expect(unitsOf('the knife', 'en').map(({ does }) => does)).toEqual([
    'pause',
    'tongue',
    'vowel',
    'pause',
    'tongue',
    'vowel',
    'bite',
    'vowel',
    'pause',
  ]);
  expect(unitsOf('phone', 'en').filter(({ does }) => does === 'bite')).toHaveLength(1);
});

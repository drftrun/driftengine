import { expect, test } from 'vitest';
import { beside, inOrder, toldBy, toldInLines } from './rounds.ts';

test('A FAULT IS THE SAME ONE WHATEVER ITS NUMBERS ARE, a new one is told once, and one that is gone is told as gone', () => {
  const known = [
    'walk, hero: "leftHand" leaps: 48.2 mm at 1.20 s',
    'walk, hero: "hips" slides: 90 mm/s',
  ];
  const now = [
    'walk, hero: "leftHand" leaps: 51 mm at 0.93 s',
    'walk, hero: "rightHand" leaps: 60 mm at 1.00 s',
    'walk, hero: "rightHand" leaps: 61 mm at 2.00 s',
  ];
  expect(beside(now, known)).toEqual({
    fresh: ['walk, hero: "rightHand" leaps: 60 mm at 1.00 s'],
    gone: ['walk, hero: "hips" slides: 90 mm/s'],
  });
  expect(beside(now)).toMatchObject({ fresh: { length: 2 }, gone: [] });
});

test('THE ONE THAT FOUND SOMETHING NEW THE LAST TIME GOES FIRST, and then the quickest, one that never ran among them', () => {
  const went = {
    slow: { seconds: 90, isNew: false },
    quick: { seconds: 4, isNew: false },
    red: { seconds: 60, isNew: true },
  };
  expect(inOrder(['slow', 'never', 'quick', 'red'], went)).toEqual([
    'red',
    'never',
    'quick',
    'slow',
  ]);
});

test('WHAT A TASK OF OURS FOUND IS TAKEN OUT OF ITS JSON, and one that lists nothing and is not right is one fault', () => {
  const found = [{ act: 'run', who: 'hero', says: '"leftFoot" slides: 300 mm/s' }];
  expect(toldBy({ ok: false, found })).toEqual({
    isRight: false,
    faults: ['run, hero: "leftFoot" slides: 300 mm/s'],
  });
  expect(toldBy({ ok: false, changed: ['gate', 'tower'] }).faults).toEqual(['gate', 'tower']);
  expect(toldBy({ ok: false, wrong: 3 }).faults).toEqual(['it is not right']);
  expect(toldBy({ ok: true, found: [] })).toEqual({ isRight: true, faults: [] });
  /* One that could not be run at all says why. */
  expect(toldBy({ ok: false, error: { what: 'hero.glb is not there' } }).faults).toEqual([
    'hero.glb is not there',
  ]);
});

test('OF ANY OTHER COMMAND IT IS THE LINES THAT TELL A FAULT, by a pattern of its own where it has one, or the last of what it said', () => {
  const text = '\u001b[31m× opens the gate\u001b[0m\n  at gate.ts:4\nFAIL doors\n3 passed\n';
  expect(toldInLines(text, 1).faults).toEqual(['× opens the gate', 'FAIL doors']);
  expect(toldInLines(text, 0).faults).toEqual([]);
  expect(toldInLines('one\nthe gate is shut\n\n', 2).faults).toEqual(['the gate is shut']);
  expect(toldInLines('off by 4 mm\nfine\n', 0, '^off by').faults).toEqual(['off by 4 mm']);
  expect(toldInLines('', 3).faults).toEqual(['it ended with 3']);
});

import { expect, test } from 'vitest';
import { Dialogue, secondsToRead } from './dialogue.ts';
import type { DialogueFile } from './dialogue.ts';

const FILE: DialogueFile = {
  languages: ['en', 'de', 'ja'],
  recordings: 'voices/{language}/{line}.ogg',
  speakers: {
    keeper: { name: { en: 'The keeper', de: 'Der Wärter' }, color: '#ffcc88' },
    radio: {},
  },
  lines: {
    hello: { who: 'keeper', text: { en: 'Who is there?', de: 'Wer ist da?' }, as: 'half asleep' },
    static: { who: 'radio', text: '...', recording: false },
    bell: { who: 'radio', text: 'One. Two.', recording: 'shared/bell.ogg' },
  },
  talks: { gate: ['hello', { line: 'bell', after: 1.5 }, 'static'] },
};

test('A LINE IS WHAT IS SAID, BY WHOM AND IN WHICH RECORDING, in the language that is on', () => {
  const dialogue = new Dialogue(FILE);
  expect(dialogue.said('hello')).toMatchObject({
    line: 'hello',
    who: 'keeper',
    name: 'The keeper',
    text: 'Who is there?',
    as: 'half asleep',
    recording: 'voices/en/hello.ogg',
  });
  dialogue.language = 'de';
  expect(dialogue.said('hello')).toMatchObject({
    name: 'Der Wärter',
    text: 'Wer ist da?',
    recording: 'voices/de/hello.ogg',
  });
  expect(dialogue.said('static').recording).toBeNull();
  expect(dialogue.said('bell').recording).toBe('shared/bell.ogg');
  /* Asked again it is the one there was: this is asked while a game runs. */
  expect(dialogue.said('hello')).toBe(dialogue.said('hello'));
});

test('words a language has not got are those of the first, with its recording, and are told of', () => {
  const dialogue = new Dialogue(FILE, { language: 'ja' });
  expect(dialogue.said('hello')).toMatchObject({
    text: 'Who is there?',
    recording: 'voices/en/hello.ogg',
    language: 'en',
  });
  expect(dialogue.missing('ja')).toEqual(['hello']);
  expect(dialogue.missing('de')).toEqual([]);
});

test('IT STANDS AS LONG AS ITS RECORDING TAKES, and where there is none as long as it takes to read', () => {
  const heard = {
    version: 1 as const,
    lines: { en: { hello: { seconds: 2.4, mouth: { rate: 50, mouth: 'AAAAAAA=' } } } },
  };
  const dialogue = new Dialogue(FILE, { heard });
  expect(dialogue.said('hello')).toMatchObject({ seconds: 2.4, isHeard: true });
  expect(dialogue.said('hello').mouth).toEqual({ rate: 50, mouth: 'AAAAAAA=' });
  expect(dialogue.said('bell')).toMatchObject({
    isHeard: false,
    seconds: secondsToRead('One. Two.'),
  });
});

test('a longer text is given longer, one in signs as long as somebody reads those, and the shortest is still seen', () => {
  expect(secondsToRead('No.')).toBeCloseTo(1.2, 5);
  /* Sixteen letters a second and half a second to find it: 42 letters. */
  expect(secondsToRead('x'.repeat(42))).toBeCloseTo(0.5 + 42 / 16, 5);
  /* Ten signs are read in the time of two and a half times as many letters. */
  expect(secondsToRead('彼は誰もいないと言った。')).toBeCloseTo(0.5 + (12 * 2.5) / 16, 5);
});

test('a talk is its lines one after another, each when the one before is over', () => {
  const dialogue = new Dialogue(FILE);
  const [a, b, c] = dialogue.talk('gate');
  expect([a!.at, b!.at, c!.at].map((x) => Number(x.toFixed(3)))).toEqual([
    0,
    Number((a!.said.seconds + 1.5).toFixed(3)),
    Number((a!.said.seconds + 1.5 + b!.said.seconds + 0.25).toFixed(3)),
  ]);
});

test('WHAT IS WRONG IN THE FILE IS SAID AS IT IS READ, by name', () => {
  const broken =
    (change: object): (() => Dialogue) =>
    () =>
      new Dialogue({ ...FILE, ...change } as DialogueFile);
  expect(broken({ languages: [] })).toThrow(/no language/);
  expect(broken({ lines: { x: { who: 'nobody', text: 'A' } } })).toThrow(
    /"x" is said by "nobody", and there are keeper, radio/,
  );
  expect(broken({ lines: { x: { who: 'radio', text: { fr: 'A' } } } })).toThrow(/"x".*"fr"/);
  expect(broken({ lines: { x: { who: 'radio', text: { de: 'A' } } } })).toThrow(/"x".*en/);
  expect(broken({ talks: { gate: ['helo'] } })).toThrow(/"gate".*"helo"/);
  expect(() => new Dialogue(FILE).said('helo')).toThrow(/"helo"/);
  expect(() => new Dialogue(FILE, { language: 'fr' })).toThrow(/fr.*en, de, ja/);
});

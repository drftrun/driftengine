/**
 * Recordings of what is said, listened to: one by itself, or all of a dialogue file with what is wrong with any of them.
 *
 * Every line is kept by its recording and its words, so that one that is recorded again is the only one that is listened to again. A plain .wav is read here; anything packed is opened by Chrome, once for all of them.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { SpeechTrack } from '@driftengine/animation';
import { Dialogue, recordingOf } from '@driftengine/core';
import type { DialogueFile, HeardFile } from '@driftengine/core';
import { cacheOf, keyOf, writeWhole } from '../cache.ts';
import { measured } from '../sound/level.ts';
import { RATE, withStudio } from '../sound/studio.ts';
import { readWav } from '../sound/wav.ts';
import { Refusal } from '../task.ts';
import { version } from '../version.ts';
import { align } from './aligned.ts';
import { hear } from './heard.ts';
import { unitsOf } from './letters.ts';
import { mouthOf } from './mouth.ts';

export interface Listened {
  readonly seconds: number;
  readonly mouth: SpeechTrack;
  /** How badly the words fit: under 1 for these, over it for others. 0 where there were none to fit. */
  readonly misfit: number;
  /** Samples that were cut off as it was recorded, how loud it is to an ear, and how many syllables a second are said while somebody speaks. */
  readonly clipped: number;
  readonly loudness: number;
  readonly pace: number;
}

interface Asked {
  readonly file: string;
  readonly text?: string;
  readonly language?: string;
}
type Decode = (
  file: string,
) => Promise<{ readonly channels: readonly Float32Array[]; readonly rate: number }>;

/** Everything at once in one, for what says a mouth's shape and how it was recorded. */
export function listenTo(
  channels: readonly Float32Array[],
  rate: number,
  { text, language }: Omit<Asked, 'file'>,
): Listened {
  const mono =
    channels.length === 1 ? channels[0]! : channels[0]!.map((x, i) => (x + channels[1]![i]!) / 2);
  const { track, misfit, spans } = mouthOf(mono, rate, {
    ...(text === undefined ? {} : { text }),
    ...(language === undefined ? {} : { language }),
  });
  const { clipped, loudness } = measured(channels, rate);
  const spoken = spans.filter(({ unit }) => unit.does !== 'pause');
  const moments = spoken.reduce((sum, { from, to }) => sum + to - from, 0);
  return {
    seconds: mono.length / rate,
    mouth: track,
    misfit,
    clipped,
    loudness,
    pace:
      moments === 0
        ? 0
        : (spoken.filter(({ unit }) => unit.does === 'vowel').length / moments) * 100,
  };
}

/** `use` with something that opens a recording, Chrome only where one is packed. */
export async function withRecordings<T>(
  files: readonly string[],
  use: (decode: Decode) => Promise<T>,
): Promise<T> {
  const plain = new Map(
    files.map(
      (file) =>
        [file, /\.wav$/i.test(file) ? readWav(new Uint8Array(readFileSync(file))) : null] as const,
    ),
  );
  const own: Decode = async (file) => plain.get(file)!;
  if ([...plain.values()].every((one) => one !== null)) return use(own);
  return withStudio(async (studio) =>
    use(
      async (file) =>
        plain.get(file) ?? {
          channels: await studio.decode(new Uint8Array(readFileSync(file)), path.basename(file)),
          rate: RATE,
        },
    ),
  );
}

/** Each of `asked`, out of what was heard before or anew. */
export async function listenAll(
  root: string,
  asked: readonly Asked[],
  onEach?: (done: number) => void,
): Promise<Listened[]> {
  const marks = asked.map(({ file, text, language }) =>
    path.join(
      cacheOf(root),
      'speech',
      `${keyOf('speech', { version, files: [file], settings: { text, language, made: 1 } })}.json`,
    ),
  );
  const out = marks.map((mark) =>
    existsSync(mark) ? (JSON.parse(readFileSync(mark, 'utf8')) as Listened) : null,
  );
  const left = asked.flatMap((one, i) => (out[i] === null ? [{ one, i }] : []));
  if (left.length > 0)
    await withRecordings([...new Set(left.map(({ one }) => one.file))], async (decode) => {
      let done = 0;
      for (const { one, i } of left) {
        const { channels, rate } = await decode(one.file);
        const heard = listenTo(channels, rate, one);
        out[i] = heard;
        writeWhole(marks[i]!, new TextEncoder().encode(JSON.stringify(heard)));
        onEach?.((done += 1));
      }
    });
  return out as Listened[];
}

export interface DialogueHeard {
  readonly heard: HeardFile;
  /** What is wrong, by name, for whoever records or writes. */
  readonly wrong: readonly {
    readonly line: string;
    readonly language: string;
    readonly kind: 'missing' | 'silent' | 'clipped' | 'fast' | 'other words' | 'no words';
    readonly says: string;
  }[];
  readonly lines: number;
  readonly recordings: number;
}
/** Syllables a second that nobody follows who also plays: ordinary speech is four to six. */
const FAST = 8;
/**
 * From here on a line is held against others: what fits so well is what was said. How well words fit says little by itself, since a short text fits much, so what tells is another one that fits far better. Held against those that are
 * about as long, as many of them as are looked through in a second. And from the last on they are other words whatever else there is.
 */
const [DOUBT, BETTER, BESIDE, OTHERS] = [0.18, 0.62, 40, 1.4];

/** A dialogue file as it is on the disk, looked through. */
export function readDialogue(
  named: string,
  root: string,
): { readonly file: DialogueFile; readonly folder: string } {
  const at = path.resolve(root, named);
  if (!existsSync(at)) throw new Refusal(`There is no ${named}`);
  try {
    const file = JSON.parse(readFileSync(at, 'utf8')) as DialogueFile;
    new Dialogue(file);
    return { file, folder: path.dirname(at) };
  } catch (error) {
    throw new Refusal(error instanceof Error ? error.message : String(error), {
      where: named,
      fix: '{ "languages": ["en"], "recordings": "voices/{language}/{line}.ogg", "speakers": { "guard": { "name": "Guard" } }, "lines": { "halt": { "who": "guard", "text": "Halt!" } } }',
    });
  }
}

/** Every recording a dialogue file asks for, looked for beside it and in what the game serves. */
export async function hearDialogue(
  named: string,
  root: string,
  folders: readonly string[] = [],
  onEach?: (done: number, all: number) => void,
): Promise<DialogueHeard> {
  const { file, folder } = readDialogue(named, root);
  const wrong: DialogueHeard['wrong'][number][] = [];
  const places = [
    folder,
    ...folders.map((one) => path.resolve(root, one)),
    path.join(root, 'public'),
    root,
  ];
  const asked: {
    readonly line: string;
    readonly language: string;
    readonly text: string;
    readonly file: string;
  }[] = [];
  let lines = 0;
  for (const [line, { text }] of Object.entries(file.lines))
    for (const language of file.languages) {
      const words = typeof text === 'string' ? text : text[language];
      lines += 1;
      if (words === undefined) {
        wrong.push({
          line,
          language,
          kind: 'no words',
          says: `"${line}" has no words in ${language}`,
        });
        continue;
      }
      const recording = recordingOf(file, line, language);
      if (recording === null) continue;
      const at = places.map((one) => path.join(one, recording)).find((one) => existsSync(one));
      if (at === undefined)
        wrong.push({
          line,
          language,
          kind: 'missing',
          says: `"${line}" is not recorded in ${language}: ${recording}`,
        });
      else asked.push({ line, language, text: words, file: at });
    }
  const listened = await listenAll(root, asked, (done) => onEach?.(done, asked.length));
  const heard: Record<string, Record<string, { seconds: number; mouth: SpeechTrack }>> = {};
  const doubted: number[] = [];
  asked.forEach(({ line, language }, i) => {
    const { seconds, mouth, clipped, loudness, pace, misfit } = listened[i]!;
    (heard[language] ??= {})[line] = { seconds: Number(seconds.toFixed(3)), mouth };
    const tell = (kind: DialogueHeard['wrong'][number]['kind'], says: string): void =>
      void wrong.push({ line, language, kind, says: `"${line}" in ${language} ${says}` });
    if (loudness < -60) return tell('silent', 'has nothing to be heard');
    if (clipped > 8) tell('clipped', `was recorded too loud: ${clipped} samples are cut off`);
    if (pace > FAST)
      tell(
        'fast',
        `is said at ${pace.toFixed(1)} syllables a second, and four to six are followed`,
      );
    if (misfit > DOUBT) doubted.push(i);
  });
  if (doubted.length > 0)
    await withRecordings([...new Set(doubted.map((i) => asked[i]!.file))], async (decode) => {
      for (const i of doubted) {
        const { line, language, file: at } = asked[i]!;
        const { misfit } = listened[i]!;
        const { channels, rate } = await decode(at);
        const own = hear(channels[0]!, rate);
        const long = (own.count / 100) * 11;
        const beside = asked
          .filter((other) => other.language === language && other.line !== line)
          .map((other) => ({ other, units: unitsOf(other.text, language) }))
          .sort((a, b) => Math.abs(a.units.length - long) - Math.abs(b.units.length - long))
          .slice(0, BESIDE);
        let best: { readonly line: string; readonly misfit: number } | null = null;
        for (const { other, units } of beside) {
          const theirs = align(own, units).misfit;
          if (best === null || theirs < best.misfit) best = { line: other.line, misfit: theirs };
        }
        if (best !== null && best.misfit < misfit * BETTER)
          wrong.push({
            line,
            language,
            kind: 'other words',
            says: `"${line}" in ${language} sounds like "${best.line}"`,
          });
        else if (misfit > OTHERS)
          wrong.push({
            line,
            language,
            kind: 'other words',
            says: `"${line}" in ${language} does not sound like its words`,
          });
      }
    });
  /* How fast other words were said is nothing to look at. */
  const others = new Set(
    wrong.flatMap(({ kind, line, language }) =>
      kind === 'other words' ? [`${language} ${line}`] : [],
    ),
  );
  const told = wrong.filter(
    ({ kind, line, language }) => kind !== 'fast' || !others.has(`${language} ${line}`),
  );
  return { heard: { version: 1, lines: heard }, wrong: told, lines, recordings: asked.length };
}

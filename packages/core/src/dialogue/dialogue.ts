/**
 * Everything that is said in a game, in one file: who says it, the words in each language, how it is meant, and which recording it is.
 *
 * One file and not one for the subtitles, one for the voices and one for whoever translates, because those drift apart: a line is recorded anew and its subtitle stands as long as the old one did. The file is written by hand.
 * What a tool finds out about the recordings, how long each is and what a mouth does beside it, is in a second file beside it (`driftengine lips` writes that), so nobody types a length and nothing written by hand is written
 * over.
 *
 * Whatever is wrong with it is said as it is read, by name: a line said by nobody, a talk with a line that is not there. Words that one language has not got yet are the first one's, with the first one's recording, since a voice
 * and a text that do not agree are worse than either: `missing` says which.
 *
 * What it gives up is choices and conditions. Who says what when is a game's rules, and this is what they say.
 */

/** Words, the same in every language or one text for each. */
export type Words = string | Readonly<Record<string, string>>;

/** Somebody who speaks: their name, and the colour it is written in. */
export interface DialogueSpeaker {
  /** What stands before a subtitle. Nothing where absent: a voice nobody has met yet. */
  readonly name?: Words;
  /** `#rrggbb`: what the name is written in. */
  readonly color?: string;
}
/** One line: who says it, in which words, and where it is recorded. */
export interface DialogueLine {
  readonly who: string;
  readonly text: Words;
  /** How it is said, for who speaks it: `half asleep`, `shouted over the wind`. No game reads it. */
  readonly as?: string;
  /** Where its recording is: `recordings` of the file says where they all are, and this is for one that is elsewhere. False is a line nobody recorded. */
  readonly recording?: Words | false;
}
/** A line of a talk by its name, at once or some seconds after the one before. */
export type TalkStep =
  | string
  | { readonly line: string; /** Seconds after the line before it. */ readonly after?: number };

/** What a dialogue file holds: languages, speakers, lines and the talks made of them. */
export interface DialogueFile {
  /** The first is what is said where another has no words of its own. */
  readonly languages: readonly string[];
  /** Where the recordings are, with `{language}` and `{line}` in it: `voices/{language}/{line}.ogg`. Nobody speaks where absent. */
  readonly recordings?: string;
  readonly speakers: Readonly<Record<string, DialogueSpeaker>>;
  readonly lines: Readonly<Record<string, DialogueLine>>;
  /** Lines that are said one after another. */
  readonly talks?: Readonly<Record<string, readonly TalkStep[]>>;
}

/** What a mouth does beside a recording: `SpeechTrack` of `@driftengine/animation`, which plays it. */
export interface MouthTrack {
  readonly rate: number;
  readonly mouth: string;
  readonly lead?: number;
  readonly lag?: number;
}
/** What was found out about each recording, by language and line. */
export interface HeardFile {
  readonly version: 1;
  readonly lines: Readonly<
    Record<
      string,
      Readonly<Record<string, { readonly seconds: number; readonly mouth?: MouthTrack }>>
    >
  >;
}

/** One line as it is said now. */
export interface Said {
  readonly line: string;
  readonly who: string;
  /** Empty for somebody without a name. */
  readonly name: string;
  readonly color: string | null;
  readonly text: string;
  readonly as: string | null;
  /** The language these words are in, which is the first where this one has none. */
  readonly language: string;
  readonly recording: string | null;
  /** How long it takes: as long as the recording, or as long as it takes to read. */
  readonly seconds: number;
  /** Whether that is the recording's length. */
  readonly isHeard: boolean;
  readonly mouth: MouthTrack | null;
}

/** The language it begins in, and what is known of its recordings. */
export interface DialogueOptions {
  /** The first of the file where absent. */
  readonly language?: string;
  readonly heard?: HeardFile;
}

/** Characters somebody reads in a second beside looking at the picture, and what finding a text takes. */
const READS = 16;
const FINDS = 0.5;
const LEAST = 1.2;
/** How many letters a sign is worth that stands for a syllable or a word. */
const SIGN = 2.5;
const SIGNS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}、。？！]/u;
/** Between two lines of a talk where the talk says nothing. */
const BREATH = 0.25;

/** How much there is to read in a text, in letters: a sign that is a word or a syllable is more than one. */
export function readingLength(text: string): number {
  let sum = 0;
  for (const one of text) sum += SIGNS.test(one) ? SIGN : 1;
  return sum;
}
/** How long it takes somebody to read a text who is looking at a game, in seconds. */
export const secondsToRead = (text: string): number =>
  Math.max(LEAST, FINDS + readingLength(text) / READS);

const quoted = (names: Iterable<string>): string => [...names].join(', ');

/** A dialogue file, looked through, and what is said by the name of a line. */
export class Dialogue {
  private now: string;
  private readonly kept = new Map<string, Said>();

  constructor(
    readonly file: DialogueFile,
    { language = file.languages[0], heard }: DialogueOptions = {},
  ) {
    lookThrough(file);
    this.heard = heard ?? null;
    this.now = this.known(language as string);
  }
  private readonly heard: HeardFile | null;

  get language(): string {
    return this.now;
  }
  /** What is said from here on is in this language. */
  set language(language: string) {
    if (language === this.now) return;
    this.now = this.known(language);
    this.kept.clear();
  }

  private known(language: string): string {
    if (this.file.languages.includes(language)) return language;
    throw new Error(
      `dialogue: there is no "${language}"; there are ${quoted(this.file.languages)}`,
    );
  }

  /** A line as it is said now. The same object until the language is another. */
  said(line: string): Said {
    const kept = this.kept.get(line);
    if (kept !== undefined) return kept;
    const { file, heard, now } = this;
    const told = file.lines[line];
    if (told === undefined) throw new Error(`dialogue: there is no line "${line}"`);
    const [first] = file.languages as [string];
    const language = wordsIn(told.text, now) === undefined ? first : now;
    const text = wordsIn(told.text, language) ?? '';
    const speaker = file.speakers[told.who];
    const recording = recordingOf(file, line, language);
    const known = recording === null ? undefined : heard?.lines[language]?.[line];
    const said: Said = {
      line,
      who: told.who,
      name:
        speaker?.name === undefined
          ? ''
          : (wordsIn(speaker.name, now) ?? wordsIn(speaker.name, first) ?? ''),
      color: speaker?.color ?? null,
      text,
      as: told.as ?? null,
      language,
      recording,
      seconds: known?.seconds ?? secondsToRead(text),
      isHeard: known !== undefined,
      mouth: known?.mouth ?? null,
    };
    this.kept.set(line, said);
    return said;
  }

  /** The lines of a talk and when each begins, from the first: for a scene that is laid out ahead. Whoever may interrupt it plays them one by one. */
  talk(name: string): readonly { readonly at: number; readonly said: Said }[] {
    const steps = this.file.talks?.[name];
    if (steps === undefined) throw new Error(`dialogue: there is no talk "${name}"`);
    let at = 0;
    return steps.map((step, i) => {
      const { line, after = BREATH } = typeof step === 'string' ? { line: step } : step;
      const said = this.said(line);
      if (i > 0) at += after;
      const begins = at;
      at += said.seconds;
      return { at: begins, said };
    });
  }

  /** The lines that have no words in a language yet. */
  missing(language: string): string[] {
    this.known(language);
    return Object.keys(this.file.lines).filter(
      (line) => wordsIn(this.file.lines[line]?.text ?? '', language) === undefined,
    );
  }
}

const wordsIn = (words: Words, language: string): string | undefined =>
  typeof words === 'string' ? words : words[language];

/** Where the recording of a line is in a language, or null where nobody recorded it. */
export function recordingOf(
  { recordings, lines }: Pick<DialogueFile, 'recordings' | 'lines'>,
  line: string,
  language: string,
): string | null {
  const own = lines[line]?.recording;
  if (own === false) return null;
  if (own !== undefined) return wordsIn(own, language) ?? null;
  return recordings === undefined
    ? null
    : recordings.replaceAll('{language}', language).replaceAll('{line}', line);
}

/** Everything that can be wrong with one, as it is read. */
function lookThrough({ languages, speakers, lines, talks = {} }: DialogueFile): void {
  const [first] = languages;
  if (first === undefined) throw new Error('dialogue: it says no language');
  const fits = (what: string, words: Words | undefined): void => {
    if (words === undefined || typeof words === 'string') return;
    for (const language of Object.keys(words))
      if (!languages.includes(language))
        throw new Error(
          `dialogue: ${what} has words in "${language}", and the languages are ${quoted(languages)}`,
        );
    if (words[first] === undefined)
      throw new Error(
        `dialogue: ${what} has no words in ${first}, which is said where another has none`,
      );
  };
  for (const [who, { name }] of Object.entries(speakers)) fits(`the name of "${who}"`, name);
  for (const [line, { who, text }] of Object.entries(lines)) {
    if (speakers[who] === undefined)
      throw new Error(
        `dialogue: "${line}" is said by "${who}", and there are ${quoted(Object.keys(speakers))}`,
      );
    fits(`"${line}"`, text);
  }
  for (const [talk, steps] of Object.entries(talks))
    for (const step of steps) {
      const line = typeof step === 'string' ? step : step.line;
      if (lines[line] === undefined)
        throw new Error(`dialogue: the talk "${talk}" has a line "${line}" that there is not`);
    }
}

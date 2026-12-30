/**
 * A folder of recordings made into a bank: a folder is a sound and its files are its takes, and so are `door-1.wav` and `door-2.wav`.
 *
 * Every take is cut to where something is heard, made as loud as the others to an ear, and laid one after another into a few files that
 * `SoundBank` plays. How loud a sound is in the game is said in `sounds.json` beside them and not in the recording, so whoever mixes
 * turns a number and records nothing again.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { BankIndex, BankTake, SoundRule } from '@driftengine/audio';
import { cacheOf, keyOf, writeWhole } from '../cache.ts';
import { Refusal } from '../task.ts';
import { version } from '../version.ts';
import { say, warn } from '../voice.ts';
import { type Heard, measured } from './level.ts';
import { oggOf } from './ogg.ts';
import { RATE, withStudio } from './studio.ts';

/** Files with a sound in them. */
export const SOUND = /\.(wav|flac|mp3|ogg|opus|m4a|aac|aiff?|webm)$/i;
/** What `sounds.json` may say of a sound beside how it is played. */
interface Said extends SoundRule {
  /** In two channels, for what is all round. One where absent. */
  readonly stereo?: boolean;
  /** How loud it is made to an ear, in LUFS, over what the command says. */
  readonly loudness?: number;
  /** As it was recorded, its silence and all. */
  readonly whole?: boolean;
}

export interface PackSoundsGiven {
  readonly out?: string;
  readonly loudness?: number;
  readonly bitrate?: number;
  readonly check?: boolean;
  readonly uses?: readonly string[];
}
export interface PackedSounds {
  readonly sounds: number;
  readonly takes: number;
  readonly seconds: number;
  readonly bytes: number;
  readonly out: string | null;
  readonly wrong: readonly string[];
  readonly ok: boolean;
}

/** Every sound of a folder by its name, and the files that are its takes. */
export function soundsIn(folder: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const add = (name: string, file: string): void =>
    void out.set(name, [...(out.get(name) ?? []), file]);
  const walk = (at: string, name: string): void => {
    const entries = readdirSync(at, { withFileTypes: true })
      .filter((one) => !one.name.startsWith('.'))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
    const files = entries
      .filter((one) => one.isFile() && SOUND.test(one.name))
      .map((one) => one.name);
    const stems = files.map((one) => one.replace(/\.[^.]+$/, ''));
    const bare = stems.map((stem) => stem.replace(/[\s_.-]*\d+$/, ''));
    /* A folder is one sound where its files have no names of their own: only numbers, or all the same but for one. */
    const isOne =
      name !== '' &&
      files.length > 0 &&
      !entries.some((one) => one.isDirectory()) &&
      new Set(bare).size === 1;
    files.forEach((file, i) => {
      const own = bare[i] === '' ? stems[i]! : bare[i]!;
      const isTake = own !== stems[i] && bare.filter((one) => one === own).length > 1;
      add(
        isOne ? name : `${name === '' ? '' : `${name}/`}${isTake ? own : stems[i]!}`,
        path.join(at, file),
      );
    });
    for (const one of entries)
      if (one.isDirectory())
        walk(path.join(at, one.name), `${name === '' ? '' : `${name}/`}${one.name}`);
  };
  walk(folder, '');
  return out;
}

/** The names that a game's code asks a bank for: `.play('door')`, and none that is put together while it runs. */
export function askedIn(root: string, folders: readonly string[]): Set<string> {
  const names = new Set<string>();
  const walk = (at: string): void => {
    if (!existsSync(at)) return;
    if (statSync(at).isDirectory()) {
      for (const one of readdirSync(at))
        if (one !== 'node_modules' && !one.startsWith('.')) walk(path.join(at, one));
    } else if (/\.([cm]?[jt]sx?|drs)$/.test(at) && !/\.test\./.test(at))
      for (const [, name] of readFileSync(at, 'utf8').matchAll(
        /(?:bank|sounds?|sfx|audio)\w*(?:\??\.)play\(\s*['"`]([^'"`$]+)['"`]/gi,
      ))
        names.add(name!);
  };
  folders.forEach((one) => walk(path.resolve(root, one)));
  return names;
}

const fits = (pattern: string, name: string): boolean =>
  new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`).test(name);

export async function packSounds(
  named: string,
  told: PackSoundsGiven,
  root: string,
): Promise<PackedSounds> {
  const folder = path.resolve(root, named);
  if (!existsSync(folder) || !statSync(folder).isDirectory())
    throw new Refusal(`${named} is no folder`, { fix: 'Name the one the recordings are in' });
  const found = soundsIn(folder);
  if (found.size === 0)
    throw new Refusal(`There are no recordings in ${named}`, {
      fix: 'A .wav, .flac, .mp3, .ogg, .opus or .m4a, in a folder for each sound',
    });
  const table = tableOf(path.join(folder, 'sounds.json'), named);
  const { loudness = -20, bitrate = 64, check = false, uses = [] } = told;
  const out = check ? null : path.resolve(root, told.out ?? `${path.basename(folder)}.sounds`);
  const files = [...found.values()].flat();
  const key = keyOf('sounds', {
    version,
    files: [...files, path.join(folder, 'sounds.json')],
    settings: { loudness, bitrate, names: [...found.keys()] },
  });
  const mark = path.join(cacheOf(root), 'sounds', `${key}.json`);
  const wrong: string[] = [];
  const asked = askedIn(root, uses);
  for (const name of asked)
    if (!found.has(name)) wrong.push(`the game asks for "${name}", and there is no such sound`);
  if (uses.length > 0)
    for (const name of found.keys())
      if (!asked.has(name)) say(`  nothing in ${uses.join(', ')} asks for "${name}" by that name`);
  if (out !== null && existsSync(mark) && existsSync(path.join(out, 'sounds.json'))) {
    const kept = JSON.parse(readFileSync(mark, 'utf8')) as PackedSounds & { readonly to: string };
    if (kept.to === out) {
      for (const one of [...kept.wrong, ...wrong]) warn(one);
      say(
        `${path.relative(root, out)}: nothing has changed, ${kept.sounds} sounds of ${kept.takes} takes`,
      );
      return {
        ...kept,
        wrong: [...kept.wrong, ...wrong],
        ok: kept.wrong.length + wrong.length === 0,
      };
    }
  }
  const banks: {
    readonly channels: number;
    length: number;
    readonly parts: { readonly at: number; readonly samples: readonly Float32Array[] }[];
  }[] = [];
  const takes = new Map<
    string,
    { readonly bank: number; readonly start: number; readonly length: number }[]
  >();
  let seconds = 0;
  const packed = await withStudio(async (studio) => {
    for (const [name, list] of found) {
      const rule = ruleOf(table, name);
      for (const file of list) {
        const where = path.relative(folder, file);
        const read = await studio.decode(new Uint8Array(readFileSync(file)), where);
        const channels =
          rule.stereo === true
            ? read.length === 2
              ? read
              : [read[0]!, read[0]!]
            : [read.length === 1 ? read[0]! : read[0]!.map((x, i) => (x + read[1]![i]!) / 2)];
        const heard = measured(channels, RATE);
        wrong.push(...wrongWith(where, heard, channels[0]!.length, rule));
        if (heard.peak < 0.0012) continue;
        const cut = cutOut(channels, heard, rule);
        const gain = Math.min(
          10 ** (((rule.loudness ?? loudness) - heard.loudest) / 20),
          0.97 / heard.peak,
        );
        seconds += cut.length / RATE;
        const samples = cut.samples.map((one) => one.map((x) => x * gain));
        /* A minute to a file: they are decoded side by side, and what goes round for long has one of its own. */
        let bank = banks.findIndex(
          (one) =>
            one.channels === channels.length &&
            one.length + cut.length < RATE * 60 &&
            cut.length < RATE * 20,
        );
        if (bank < 0) bank = banks.push({ channels: channels.length, length: 0, parts: [] }) - 1;
        const into = banks[bank]!;
        into.parts.push({ at: into.length, samples });
        takes.set(name, [
          ...(takes.get(name) ?? []),
          { bank, start: into.length + cut.before, length: cut.length - cut.before - cut.after },
        ]);
        into.length += samples[0]!.length + Math.round(RATE * 0.05);
      }
    }
    if (out === null) return [];
    const made: Uint8Array[] = [];
    for (const { channels, length, parts } of banks) {
      const all = Array.from({ length: channels }, () => new Float32Array(length));
      for (const { at, samples } of parts) samples.forEach((one, c) => all[c]!.set(one, at));
      const { packets, each, skip } = await studio.encode(
        all,
        bitrate * 1000 * (channels === 2 ? 1.6 : 1),
      );
      made.push(oggOf({ packets, each, channels, skip, length }));
    }
    return made;
  });
  const round = (x: number): number => Math.round(x * 1e6) / 1e6;
  const index: BankIndex = {
    version: 1,
    files: packed.map((_, i) => `sounds-${i}.ogg`),
    sounds: Object.fromEntries(
      [...takes].map(([name, list]) => {
        const { stereo: _, loudness: __, whole: ___, ...rule } = ruleOf(table, name);
        return [
          name,
          {
            takes: list.map(({ bank, start, length }): BankTake => [
              bank,
              round(start / RATE),
              round(length / RATE),
              1,
            ]),
            ...rule,
          },
        ];
      }),
    ),
  };
  const bytes = packed.reduce((sum, one) => sum + one.length, 0);
  const result: PackedSounds = {
    sounds: takes.size,
    takes: [...takes.values()].flat().length,
    seconds: Math.round(seconds * 10) / 10,
    bytes,
    out: out === null ? null : path.relative(root, out),
    wrong,
    ok: wrong.length === 0,
  };
  for (const one of wrong) warn(one);
  if (out !== null) {
    packed.forEach((one, i) => writeWhole(path.join(out, `sounds-${i}.ogg`), one));
    writeWhole(path.join(out, 'sounds.json'), `${JSON.stringify(index)}\n`);
    writeWhole(
      mark,
      JSON.stringify({
        ...result,
        wrong: wrong.filter((one) => !one.startsWith('the game asks')),
        to: out,
      }),
    );
  }
  say(
    `${out === null ? named : path.relative(root, out)}: ${result.sounds} sounds of ${result.takes} takes, ${result.seconds} s${out === null ? '' : `, ${(bytes / 1024).toFixed(0)} KB in ${packed.length} ${packed.length === 1 ? 'file' : 'files'}`}${wrong.length === 0 ? '' : `. ${wrong.length} to look at`}`,
  );
  return result;
}

function tableOf(file: string, named: string): Readonly<Record<string, Said>> {
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as Record<string, Said>;
  } catch (error) {
    throw new Refusal((error as Error).message, { where: `${named}/sounds.json` });
  }
}
/** What a table says of a sound: what fits it only by a star first, and its own name over that. */
const ruleOf = (table: Readonly<Record<string, Said>>, name: string): Said =>
  Object.assign(
    {},
    ...Object.entries(table)
      .filter(([pattern]) => pattern !== name && fits(pattern, name))
      .map(([, rule]) => rule),
    table[name] ?? {},
  ) as Said;

function wrongWith(
  where: string,
  { peak, clipped, from, to, clicks, loudest }: Heard,
  length: number,
  rule: Said,
): string[] {
  if (peak < 0.0012) return [`${where} is silent, and is left out`];
  const long = (to - from) / RATE;
  return [
    ...(clipped > 20
      ? [`${where} is cut off at the top ${clipped} times: it was recorded too loud`]
      : []),
    ...(loudest < -50
      ? [`${where} is very quiet: made as loud as the others, its hiss is as well`]
      : []),
    ...(rule.loop !== true && clicks.length > 0 && clicks.length < 6 && peak > 0.2
      ? [`${where} clicks at ${clicks.map((at) => at.toFixed(2)).join(', ')} s`]
      : []),
    ...(rule.loop !== true && long > 30
      ? [
          `${where} is ${Math.round(long)} s long: music and what goes on for long is better streamed`,
        ]
      : []),
    ...(rule.loop === true && length / RATE < 0.5
      ? [
          `${where} goes round every ${(length / RATE).toFixed(2)} s, which is a tone and not a sound`,
        ]
      : []),
  ];
}

/** What of a take is kept, faded at its end so that it stops and is not cut. What goes round is kept whole, with a little of its other end at each. */
function cutOut(
  channels: readonly Float32Array[],
  { from, to }: Heard,
  rule: Said,
): {
  readonly samples: Float32Array[];
  readonly length: number;
  readonly before: number;
  readonly after: number;
} {
  const all = channels[0]!.length;
  if (rule.loop === true) {
    /* The codec smears a hundredth of a second: with its own other end there, what it smears is what is played next. */
    const edge = Math.min(Math.round(RATE * 0.02), all);
    const samples = channels.map((one) => {
      const out = new Float32Array(all + edge * 2);
      out.set(one.subarray(all - edge));
      out.set(one, edge);
      out.set(one.subarray(0, edge), edge + all);
      return out;
    });
    return { samples, length: samples[0]!.length, before: edge, after: edge };
  }
  const [a, b] =
    rule.whole === true
      ? [0, all]
      : [Math.max(0, from - Math.round(RATE * 0.004)), Math.min(all, to + Math.round(RATE * 0.06))];
  const fade = Math.min(Math.round(RATE * 0.025), Math.floor((b - a) / 3));
  const samples = channels.map((one) => {
    const out = one.slice(a, b);
    for (let i = 0; i < fade; i++) out[out.length - 1 - i]! *= i / fade;
    return out;
  });
  return { samples, length: b - a, before: 0, after: 0 };
}

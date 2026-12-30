import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { namesIn, newsFor, ownFiles, readAll, replaceable } from '../adopt/adopt.ts';
import { rawModels } from '../adopt/raw.ts';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

const KEPT = '.driftengine/adopt.json';

export const adopt = defineTask({
  name: 'adopt',
  about: 'What of your own code the engine does by now, and what is new for this game',
  takes: '',
  examples: ['driftengine adopt', 'driftengine adopt --since 4.31.0', 'driftengine adopt --json'],
  notes: [
    'It changes nothing of yours, and notes for itself in .driftengine when it was asked. What it names is a guess from the words in a file: read it, run both, and delete yours when they agree.',
    'After an update it tells what changed in what this game uses since it was last asked.',
  ],
  options: {
    since: { kind: 'text', about: 'New since this version, instead of since it was last asked' },
    all: { kind: 'flag', about: 'Every file by name, and not the five longest of each' },
  },
  run({ options, root }) {
    const { since: asked, all = false } = options;
    if (asked !== undefined && !/^\d+\.\d+\.\d+$/.test(asked))
      throw new Refusal(`${asked} is no version`, { fix: 'As --since 4.31.0' });
    const texts = readAll(root, ownFiles(root));
    const found = replaceable(texts);
    for (const { task, use, since, compare, files, lines } of found) {
      say(
        `${task}: ${files.length} ${files.length === 1 ? 'file' : 'files'}, ${lines.toLocaleString('en')} lines`,
      );
      const shown = all ? files : files.slice(0, 5);
      say(
        `  ${shown.map(({ file }) => file).join(', ')}${files.length > shown.length ? ` and ${files.length - shown.length} more` : ''}`,
      );
      say(`  does it now: ${use} (since ${since})`);
      say(`  see that it does: ${compare}`);
    }
    const lines = found.reduce((sum, one) => sum + one.lines, 0);
    say(
      found.length === 0
        ? 'Nothing here looks like something the engine does.'
        : `${lines.toLocaleString('en')} lines in all, if every guess is right. Read each before it goes.`,
    );

    const raw = rawModels(root);
    if (raw.files.length > 0)
      say(
        `${raw.files.length} ${raw.files.length === 1 ? 'model ships' : 'models ship'} as they came, ${(raw.bytes / 1e6).toFixed(1)} MB: driftengine bake --all makes .drft of them, and says how much smaller each is.`,
      );

    const core = coreOf(root);
    const kept = existsSync(path.join(root, KEPT))
      ? (JSON.parse(readFileSync(path.join(root, KEPT), 'utf8')) as { seen?: string }).seen
      : undefined;
    const from = asked ?? kept;
    const news =
      core === null || from === undefined
        ? []
        : newsFor(core.changelog, namesIn(texts.map(({ text }) => text)), from, core.version);
    if (core !== null && from !== undefined) {
      say(
        news.length === 0
          ? `Nothing this game uses has changed between ${from} and ${core.version}.`
          : `Changed since ${from} in what this game uses:`,
      );
      for (const { version, kind, names, says } of news)
        say(`  ${version} ${kind}, ${names.slice(0, 3).join(', ')}: ${says}`);
    }
    if (core !== null)
      writeWhole(path.join(root, KEPT), `${JSON.stringify({ seen: core.version }, null, 2)}\n`);
    return {
      replaceable: found,
      lines,
      raw,
      news,
      ...(core === null ? {} : { engine: core.version }),
    };
  },
});

/** The engine this project has, with its history. */
function coreOf(
  root: string,
): { version: string; changelog: Parameters<typeof newsFor>[0] } | null {
  try {
    const folder = path.dirname(
      createRequire(path.join(root, 'package.json')).resolve('@driftengine/core/package.json'),
    );
    const read = (name: string): unknown =>
      JSON.parse(readFileSync(path.join(folder, name), 'utf8'));
    return {
      version: (read('package.json') as { version: string }).version,
      changelog: read('CHANGELOG.json') as Parameters<typeof newsFor>[0],
    };
  } catch {
    return null;
  }
}

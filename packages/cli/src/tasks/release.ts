import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { saidOf } from '../release/pack.ts';
import { release as released } from '../release/release.ts';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

export const release = defineTask({
  name: 'release',
  about: 'A version of the game: checked, numbered, built, marked and sent, or none of it',
  takes: '<patch | minor | major | version>',
  examples: [
    'driftengine release patch',
    'driftengine release minor --news "The harbour, and boats to steal"',
    'driftengine release 1.0.0 --send "npx @driftengine/editor publish studio" --push',
  ],
  notes: [
    'The checks run first: typecheck, lint and test of package.json, as far as there are such. Then the number is written, the game built (pack where there is a driftengine.json, build otherwise), committed under its number and tagged. What sends it comes last.',
    'Where a step fails the number, the commit and the tag are taken back, and what you wrote meanwhile stays. The same command begins again.',
    'Kept in driftengine.json: { "release": { "checks": ["npm test"], "builds": ["npm run build"], "sends": ["npx @driftengine/editor publish studio"], "push": true } }.',
  ],
  options: {
    news: { kind: 'text', about: 'What is new, in your words: the tag says it' },
    check: { kind: 'many', about: 'Commands to run before, instead of the usual ones' },
    build: { kind: 'many', about: 'Commands that build it, instead of the usual one' },
    send: { kind: 'many', about: 'Commands that bring it to whoever plays' },
    push: { kind: 'flag', about: 'Push the branch and the tag once all of it is done' },
  },
  async run({ given, options, root }) {
    const [by] = given;
    if (by === undefined)
      throw new Refusal('Which version it is to be was not said', {
        fix: 'driftengine release patch',
      });
    const { scripts = {} } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
    };
    const said = saidOf(root).release ?? {};
    const has = (name: string): string[] =>
      scripts[name] === undefined ? [] : [`npm run ${name}`];
    const done = await released(root, {
      by,
      checks: options.check ?? said.checks ?? ['typecheck', 'lint', 'test'].flatMap(has),
      builds:
        options.build ??
        said.builds ??
        (existsSync(path.join(root, 'driftengine.json')) ? ['npx driftengine pack'] : has('build')),
      sends: options.send ?? said.sends ?? [],
      isPushed: options.push ?? said.push ?? false,
      ...(options.news === undefined ? {} : { news: options.news }),
      say,
    });
    say(
      `${done.version} is committed and tagged ${done.tag}${done.sent.length === 0 ? ', on this machine' : `, and sent with ${done.sent.join(' and ')}`}`,
    );
    for (const one of done.changes.slice(0, 12)) say(`  ${one}`);
    return { ...done };
  },
});

import { expect, test } from 'vitest';
import { heardBy, say, warn } from './voice.ts';

/** What reached whoever listens to all of it, with `work` done by somebody who listens in between. */
const reached = (work: () => void): string[] => {
  const lines: string[] = [];
  heardBy(
    { say: (line) => void lines.push(line), warn: (line) => void lines.push(`! ${line}`) },
    work,
  );
  return lines;
};

test('WHAT A LISTENER SAYS GOES TO WHO LISTENED BEFORE IT, and not to itself again', () => {
  /* A file opened quietly: its lines are kept, its warnings handed on by the very word they were said with. */
  expect(
    reached(() => {
      heardBy({ say: () => {}, warn }, () => {
        say('48 triangles');
        warn('it has no normals');
      });
      say('opened');
    }),
  ).toEqual(['! it has no normals', 'opened']);
  /* A folder of them: each warning as a line of the whole, with the file it is about. */
  expect(
    reached(() =>
      heardBy({ say: () => {}, warn: (line) => say(`crate: ${line}`) }, () => warn('it is large')),
    ),
  ).toEqual(['crate: it is large']);
});

test('and to the one before that, however many there are, after a wait as well', async () => {
  const lines: string[] = [];
  await heardBy({ say: (line) => void lines.push(line), warn: () => {} }, () =>
    heardBy({ say: (line) => say(`b ${line}`), warn }, () =>
      heardBy({ say: (line) => say(`a ${line}`), warn }, async () => {
        await Promise.resolve();
        say('done');
      }),
    ),
  );
  expect(lines).toEqual(['b a done']);
});

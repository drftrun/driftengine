/**
 * A script watched while it runs: which steps are come to, and what everything was that was worked out.
 *
 * The script that runs is a copy with a word put in before each step and round each number, and the one that is written has none of it. What it costs is that a watched script runs slower by those words, which is
 * nothing beside a frame; what would make it wrong is a script that counts how long it takes itself.
 */
import { changed } from './tidy.ts';
import { readFlows } from './read.ts';
import type { ReadOptions } from './read.ts';
import type { FlowNode, PinType } from './types.ts';

/** What was seen of a node, and in which of the pictures since the watching began. */
export interface Seen {
  readonly at: number;
  readonly value?: number | string | boolean;
}

/** What is seen of the scripts that are watched, by the number their words were given. One for the page: there is one game played in it at a time. */
class Watch {
  /** The picture it is. Whoever draws the nodes says when there is another. */
  now = 0;
  private readonly seen: (Seen | undefined)[] = [];
  tell(which: number, value?: number | string | boolean): void {
    this.seen[which] = value === undefined ? { at: this.now } : { at: this.now, value };
  }
  of(which: number): Seen | undefined {
    return this.seen[which];
  }
  clear(): void {
    this.seen.length = 0;
    this.now = 0;
  }
}
export const watch = new Watch();

const THROUGH: Partial<Record<PinType, string>> = {
  number: 'seen',
  text: 'seenText',
  flag: 'seenFlag',
};

export interface Watched {
  readonly source: string;
  /** By a node's name, the number it is seen under. */
  readonly numbers: ReadonlyMap<string, number>;
  /** The first number nobody has. */
  readonly next: number;
}

/** A script with the words in it. `first` is the number its first node is seen under, so that several scripts can be watched at once; `steps` leaves the numbers out, for one they do not compile in. */
export function watchedScript(
  source: string,
  options: ReadOptions,
  first = 0,
  steps = false,
): Watched {
  const { flows, problem } = readFlows(source, [], options);
  const numbers = new Map<string, number>();
  if (problem !== null) return { source, numbers, next: first };
  const edits: { start: number; end: number; text: string }[] = [];
  const names = new Set<string>();
  let next = first;
  const number = (node: FlowNode): number => {
    numbers.set(node.id, next);
    next += 1;
    return next - 1;
  };
  for (const flow of flows) {
    /* A function may be asked for in the middle of working something out, where no step can be. Its steps are watched all the same: it has a body. */
    for (const node of flow.nodes) {
      /* `else if` has no room before it for a word, and is given braces. */
      for (const room of Object.values(node.rooms ?? {}))
        if (room.isBare === true)
          edits.push(
            { start: room.start, end: room.start, text: '{\n' },
            { start: room.end, end: room.end, text: '\n}' },
          );
      if (node.look === 'event') {
        const room = node.rooms?.[0];
        if (room === undefined) continue;
        edits.push({ start: room.start, end: room.start, text: `\ngame.came(${number(node)})\n` });
        names.add('came');
      } else if (node.isStep) {
        edits.push({
          start: node.at.start,
          end: node.at.start,
          text: `game.came(${number(node)})\n`,
        });
        names.add('came');
      } else if (!steps) {
        const through = THROUGH[node.outputs[0]?.type ?? 'any'];
        if (through === undefined) continue;
        edits.push({
          start: node.at.start,
          end: node.at.start,
          text: `game.${through}(${number(node)}, `,
        });
        edits.push({ start: node.at.end, end: node.at.end, text: ')' });
        names.add(through);
      }
    }
  }
  if (names.size === 0) return { source, numbers, next };
  const words = nested(source, edits);
  const { module } = options.parse(source);
  const has = module.imports.find((one) => one.module === 'drift/game' && one.alias === undefined);
  /* Before everything else in the text, so the places of the edits are still theirs. */
  const all = [...new Set([...(has?.names ?? []), ...names])].sort().join(', ');
  const head = `import { ${all} } from "drift/game"`;
  return {
    source:
      has === undefined
        ? `${head}\n${words}`
        : words.replace(source.slice(has.span.start, has.span.end), head),
    numbers,
    next,
  };
}

/** Edits of which some are round others: of two that begin at one place the outer one is first, and of two that end at one the inner one. */
function nested(
  source: string,
  edits: readonly { readonly start: number; readonly end: number; readonly text: string }[],
): string {
  const [opens, closes] = [
    edits.filter((one) => one.text !== ')'),
    edits.filter((one) => one.text === ')'),
  ];
  const at = new Map<number, { before: string; after: string }>();
  const of = (place: number): { before: string; after: string } => {
    const found = at.get(place) ?? { before: '', after: '' };
    at.set(place, found);
    return found;
  };
  /* A node is made after what it is worked out from, so of those that begin at one place the last one made is the outermost. */
  for (const one of opens) {
    const place = of(one.start);
    if (one.text.startsWith('game.seen')) place.after = one.text + place.after;
    else if (one.text === '{\n') place.before = one.text + place.before;
    else place.before += one.text;
  }
  for (const one of closes) of(one.start).before = `)${of(one.start).before}`;
  return changed(
    source,
    [...at].map(([place, { before, after }]) => ({
      start: place,
      end: place,
      text: before + after,
    })),
  );
}

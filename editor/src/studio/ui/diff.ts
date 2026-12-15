/** What changes in a text, line by line, for somebody to look at before it is written. */
import { h } from './dom.ts';

export interface DiffLine {
  readonly kind: 'same' | 'out' | 'in' | 'gap';
  readonly text: string;
}

/** Lines that stay round what changes, so that it is known where it is. */
const ROUND = 2;

export function lineDiff(before: string, after: string): DiffLine[] {
  const split = (text: string): string[] =>
    text === '' ? [] : text.replace(/\n$/, '').split('\n');
  const [a, b] = [split(before), split(after)];
  let top = 0;
  while (top < a.length && top < b.length && a[top] === b[top]) top += 1;
  let end = 0;
  while (end < a.length - top && end < b.length - top && a.at(-1 - end) === b.at(-1 - end))
    end += 1;
  const [from, to] = [a.slice(top, a.length - end), b.slice(top, b.length - end)];
  const lines: DiffLine[] = a.slice(0, top).map((text) => ({ kind: 'same', text }));
  if (from.length * to.length > 1_000_000)
    lines.push(
      ...from.map((text): DiffLine => ({ kind: 'out', text })),
      ...to.map((text): DiffLine => ({ kind: 'in', text })),
    );
  else {
    /* The longest run of lines both have, found from the end so that it can be read from the start. */
    const wide = to.length + 1;
    const long = new Uint32Array((from.length + 1) * wide);
    for (let i = from.length - 1; i >= 0; i -= 1)
      for (let k = to.length - 1; k >= 0; k -= 1)
        long[i * wide + k] =
          from[i] === to[k]
            ? (long[(i + 1) * wide + k + 1] as number) + 1
            : Math.max(long[(i + 1) * wide + k] as number, long[i * wide + k + 1] as number);
    let [i, k] = [0, 0];
    while (i < from.length || k < to.length)
      if (i < from.length && k < to.length && from[i] === to[k]) {
        lines.push({ kind: 'same', text: from[i] as string });
        i += 1;
        k += 1;
      } else if (
        k >= to.length ||
        (i < from.length &&
          (long[(i + 1) * wide + k] as number) >= (long[i * wide + k + 1] as number))
      ) {
        lines.push({ kind: 'out', text: from[i] as string });
        i += 1;
      } else {
        lines.push({ kind: 'in', text: to[k] as string });
        k += 1;
      }
  }
  lines.push(...a.slice(a.length - end).map((text): DiffLine => ({ kind: 'same', text })));
  const near = lines.map((_, at) =>
    lines.slice(Math.max(0, at - ROUND), at + ROUND + 1).some((one) => one.kind !== 'same'),
  );
  return lines.flatMap((line, at): DiffLine[] =>
    near[at] === true
      ? [line]
      : near[at - 1] === true || at === 0
        ? [{ kind: 'gap', text: '' }]
        : [],
  );
}

const SIGN = { same: ' ', out: '-', in: '+', gap: '' } as const;

/** The same, to be seen. */
export const diffView = (path: string, before: string | null, after: string): HTMLElement =>
  h(
    'figure',
    { class: 'diff' },
    h('figcaption', null, path, before === null ? h('small', null, 'a new file') : null),
    h(
      'pre',
      null,
      lineDiff(before ?? '', after).map((one) =>
        h(
          'span',
          { class: `is-${one.kind}` },
          one.kind === 'gap' ? '…' : `${SIGN[one.kind]} ${one.text}`,
          '\n',
        ),
      ),
    ),
  );

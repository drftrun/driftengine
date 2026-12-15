/**
 * The words of a mind's plan, and its lines read: what it does, and when. Read here, where a project is checked, and run in
 * `runtime/plan.ts`, where the engine's behaviour tree follows it.
 */

/** What a plan can do, in the words of its lines. */
export const DOINGS = ['chase', 'flee', 'patrol', 'wander', 'home', 'stand'] as const;
export type Doing = (typeof DOINGS)[number];

/** What a plan can wait on. */
export const WHENS = ['sees', 'hurt', 'near', 'far', 'night'] as const;
export type When = (typeof WHENS)[number];

/** One line read: what it does, and every when that has to hold, each perhaps turned round by `not`. */
export interface Line {
  readonly doing: Doing;
  readonly whens: readonly { readonly when: When; readonly not: boolean }[];
}

/** A plan's lines, or what is wrong with one of them in words. */
export function readPlan(text: string): readonly Line[] | string {
  const lines: Line[] = [];
  for (const [n, raw] of text.split('\n').entries()) {
    const said = raw.trim().toLowerCase();
    if (said === '' || said.startsWith('#')) continue;
    const [what = '', rest = ''] = said.split(/\s+when\s+/);
    const doing = what.trim();
    if (!(DOINGS as readonly string[]).includes(doing))
      return `Line ${n + 1} does "${doing}", which a mind cannot: it can ${DOINGS.join(', ')}.`;
    const whens: { when: When; not: boolean }[] = [];
    if (rest !== '')
      for (const part of rest.split(/\s+and\s+/)) {
        const words = part.trim().split(/\s+/);
        const not = words[0] === 'not';
        const when = (not ? words[1] : words[0]) ?? '';
        if (!(WHENS as readonly string[]).includes(when) || words.length > (not ? 2 : 1))
          return `Line ${n + 1} waits for "${part.trim()}", which a mind cannot tell: it knows ${WHENS.join(', ')}, each perhaps with not before it.`;
        whens.push({ when: when as When, not });
      }
    lines.push({ doing: doing as Doing, whens });
  }
  return lines.length === 0 ? 'The plan says nothing to do.' : lines;
}

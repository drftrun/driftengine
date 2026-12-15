/** A part of a WGSL module: one function with all it needs, to stand in another. */

/** One thing declared at the top of a WGSL module, with the attributes it has. */
interface Declared {
  readonly name: string;
  readonly text: string;
}

function declarationsOf(wgsl: string): Declared[] {
  const out: Declared[] = [];
  let from = 0;
  let depth = 0;
  for (let at = 0; at < wgsl.length; at += 1) {
    const one = wgsl[at];
    if (one === '{' || one === '(') depth += 1;
    else if (one === '}' || one === ')') depth -= 1;
    if (depth !== 0 || (one !== ';' && one !== '}')) continue;
    const text = wgsl.slice(from, at + 1).trim();
    from = at + 1;
    const name = /\b(?:fn|struct|const|override|alias)\s+(\w+)|\bvar(?:<[^>]*>)?\s+(\w+)/.exec(
      text,
    );
    if (name !== null) out.push({ name: (name[1] ?? name[2]) as string, text });
  }
  return out;
}

/** A function out of a module with everything it needs and nothing else. `without` is there already where it goes. */
export function partOf(wgsl: string, wanted: string, without: readonly string[]): string {
  const all = new Map(declarationsOf(wgsl).map((one) => [one.name, one]));
  const kept = new Set<string>();
  const take = (name: string): void => {
    const one = all.get(name);
    if (one === undefined || kept.has(name) || without.includes(name)) return;
    kept.add(name);
    for (const [word] of one.text.matchAll(/\b[A-Za-z_]\w*/g)) if (word !== name) take(word);
  };
  take(wanted);
  return [...all.values()]
    .filter((one) => kept.has(one.name))
    .map((one) => one.text)
    .join('\n');
}

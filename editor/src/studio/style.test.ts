import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

/* Two things by one name are drawn as one, and whoever wrote the second sees the first go wrong somewhere else. */
it('NOTHING IN THE SHEET IS SAID TWICE: a name is one thing', () => {
  const sheet = readFileSync(path.join(import.meta.dirname, 'style.css'), 'utf8');
  const bare = sheet.replace(/\/\*[\s\S]*?\*\//g, '');
  const said = new Map<string, number>();
  let depth = 0;
  let head = '';
  for (const letter of bare) {
    if (letter === '{') {
      const name = head.trim();
      if (depth === 0 && !name.startsWith('@')) said.set(name, (said.get(name) ?? 0) + 1);
      depth += 1;
      head = '';
    } else if (letter === '}') {
      depth -= 1;
      head = '';
    } else head += letter;
  }
  expect(said.size).toBeGreaterThan(300);
  expect([...said].filter(([, times]) => times > 1).map(([name]) => name)).toEqual([]);
});

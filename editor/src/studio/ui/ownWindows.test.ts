/** Every file of the studio, read as text: what asks somebody something does it in a window of ours. */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const STUDIO = new URL('../', import.meta.url).pathname;
const THEIRS = /(^|[^.\w])(window\.)?(alert|confirm|prompt)\(/m;

const walk = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((one) =>
    one.isDirectory() ? walk(`${folder}${one.name}/`) : [`${folder}${one.name}`],
  );

describe('what the studio asks', () => {
  it('IN A WINDOW OF ITS OWN, and never in one of the browser’s', () => {
    const files = walk(STUDIO).filter((path) => path.endsWith('.ts') && !path.endsWith('.test.ts'));
    expect(files.length).toBeGreaterThan(40);
    expect(files.filter((path) => THEIRS.test(readFileSync(path, 'utf8')))).toEqual([]);
  });
});

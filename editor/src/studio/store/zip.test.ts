import { describe, expect, it } from 'vitest';
import { readZip, writeZip } from './zip.ts';

const words = async (files: ReadonlyMap<string, Blob>): Promise<Record<string, string>> =>
  Object.fromEntries(
    await Promise.all([...files].map(async ([path, blob]) => [path, await blob.text()] as const)),
  );
const FILES = new Map<string, string | Blob>([
  ['game.json', JSON.stringify({ name: 'Città', words: 'again and '.repeat(200) })],
  ['assets/a.png', new Blob(['not packed again'])],
  ['code/è.ts', 'export {};'],
  ['empty.txt', ''],
]);
const SAME = {
  'game.json': FILES.get('game.json'),
  'assets/a.png': 'not packed again',
  'code/è.ts': 'export {};',
  'empty.txt': '',
};

describe('a ZIP file', () => {
  it('comes back as it went, smaller, and the same bytes every time', async () => {
    const zip = await writeZip(FILES);
    expect(await words(await readZip(zip))).toEqual(SAME);
    expect(zip.size).toBeLessThan(1200);
    expect(await (await writeZip(FILES)).text()).toBe(await zip.text());
  });

  it('IS READ IN ITS LARGER FORM AS WELL, where a size, a place or a count does not fit the smaller', async () => {
    for (const most of [0, 1, 40, 2000]) {
      const zip = await writeZip(FILES, most);
      expect([most, await words(await readZip(zip))]).toEqual([most, SAME]);
    }
  });

  it('may have one folder around everything, and a comment after its end', async () => {
    const inside = new Map([...FILES].map(([path, content]) => [`my-game/${path}`, content]));
    const zip = await writeZip(inside);
    const bytes = new Uint8Array(await zip.arrayBuffer());
    new DataView(bytes.buffer).setUint16(bytes.length - 2, 5, true);
    expect(await words(await readZip(new Blob([bytes, 'hello'])))).toEqual(SAME);
  });

  it('is refused where it names a place outside itself, is larger than it says, or is no ZIP', async () => {
    await expect(readZip(await writeZip(new Map([['../a', 'x']])))).rejects.toThrow(/outside/);
    await expect(readZip(new Blob(['nothing of the kind, but long enough']))).rejects.toThrow(
      /not a ZIP/,
    );
    const zip = await writeZip(new Map([['a.txt', 'a'.repeat(5000)]]));
    const bytes = new Uint8Array(await zip.arrayBuffer());
    const view = new DataView(bytes.buffer);
    const listed = view.getUint32(bytes.length - 6, true);
    view.setUint32(listed + 24, 100, true);
    await expect(readZip(new Blob([bytes]))).rejects.toThrow(/larger than/);
  });
});

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { packGame } from './pack.ts';
import { refusedBy } from './takes.ts';

const home = mkdtempSync(path.join(tmpdir(), 'pack-'));
afterAll(() => rmSync(home, { recursive: true, force: true }));
const put = (file: string, text: string | Uint8Array): void => {
  mkdirSync(path.dirname(path.join(home, file)), { recursive: true });
  writeFileSync(path.join(home, file), text);
};
symlinkSync(
  path.resolve(import.meta.dirname, '../../../../node_modules'),
  path.join(home, 'node_modules'),
);
put('package.json', '{ "name": "@me/light-house", "version": "0.3.0", "type": "module" }');
put('driftengine.json', '{ "name": "Lighthouse", "content": { "two": true, "three": false } }');
for (const name of ['one.drft', 'two.drft', 'three.drft', 'bell.opus'])
  put(`assets/${name}`, new Uint8Array(50).fill(name.length));
put('src/two.ts', `import url from "../assets/two.drft?url"; export default url;`);
put('src/three.ts', `import url from "../assets/three.drft?url"; export default url + 'SECRET';`);
const ENTRY = `import { two, three } from 'driftengine:content'; import one from "../assets/one.drft?url"; import bell from "../assets/bell.opus?url";
export default { async run() { if (two) console.log((await import('./two.ts')).default); if (three) console.log((await import('./three.ts')).default); console.log(one, bell); } };`;
put('src/studio.ts', ENTRY);

test(
  'A GAME BECOMES ONE FOLDER WITH WHAT ITS CODE ASKS FOR, and with nothing of a chapter that is switched off',
  { timeout: 60_000 },
  async () => {
    const said: string[] = [];
    const packed = await packGame(home, 'studio', (line) => said.push(line));
    expect(packed).toMatchObject({ files: 3, version: '0.3.0' });
    expect(readdirSync(path.join(home, 'studio/assets')).sort()).toEqual([
      'bell.ogg',
      'one.drft',
      'two.drft',
    ]);
    expect(
      readFileSync(path.join(home, 'studio/code/lib/lighthouse/index.js'), 'utf8'),
    ).not.toContain('SECRET');
    expect(JSON.parse(readFileSync(path.join(home, 'studio/game.json'), 'utf8'))).toMatchObject({
      id: 'light-house',
      name: 'Lighthouse',
      version: '0.3.0',
      custom: true,
    });
    expect(said.join()).toMatch(/left out.*three/);
  },
);

test(
  'WHAT THE STUDIO CANNOT RUN IS REFUSED, and the last folder that was right stays',
  { timeout: 60_000 },
  async () => {
    put('src/studio.ts', `const x = await fetch('/a'); console.log(x);\n${ENTRY}`);
    await expect(packGame(home, 'studio', () => {})).rejects.toThrow(/waits at the top of a file/);
    expect(existsSync(path.join(home, 'studio/game.json'))).toBe(true);
    expect(existsSync(path.join(home, 'studio.making'))).toBe(false);
    await expect(packGame(home, 'src', () => {})).rejects.toThrow(/is there and is something else/);
  },
);

test('EVERY LIMIT IS TOLD WITH THE FILE AND THE NUMBER', () => {
  const MB = 1024 * 1024;
  expect(refusedBy([{ path: 'a.drft', size: MB }])).toEqual([]);
  expect(refusedBy([{ path: 'a.drft', size: 26 * MB }])[0]).toBe(
    'a.drft is 26.0 MB, and a file may be 25.0 MB',
  );
  expect(refusedBy([{ path: 'a.exe', size: 1 }])[0]).toMatch(
    /^a\.exe is a \.exe, and the Studio takes png/,
  );
  expect(refusedBy(Array.from({ length: 401 }, (_, i) => ({ path: `${i}.png`, size: 1 })))).toEqual(
    ['there are 401 files, and a game may have 400'],
  );
  expect(
    refusedBy([
      { path: 'a.glb', size: 24 * MB },
      { path: 'b.glb', size: 24 * MB },
      { path: 'c.glb', size: 20 * MB },
    ])[0],
  ).toMatch(/68\.0 MB, and a game may be 60\.0 MB\. The largest are a\.glb \(24\.0 MB\)/);
  /* 6 MB once the Studio has made one module of it, which has an eighth more letters. */
  expect(refusedBy([], 5_592_405)).toEqual([]);
  expect(refusedBy([], 5_592_406)[0]).toMatch(/5,592,406 letters, and it may be 5,592,405/);
  /* And the manual says the same. */
  const manual = new URL('../../../../docs/manual/systems/shipping.md', import.meta.url);
  expect(readFileSync(manual, 'utf8')).toContain('| 5,592,405 letters after minifying');
});

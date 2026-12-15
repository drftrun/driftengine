/** The studio and somebody's own editor in one folder: who wins, and what is never lost. */
import { beforeEach, describe, expect, it } from 'vitest';
import { createProject, toFiles } from '@driftengine/game';
import type { ProjectData, SceneData } from '@driftengine/game';

import { FolderLink, handleAccess } from './folder.ts';

/** A folder as a browser hands one over, kept in a map. */
class Disk {
  readonly files = new Map<string, { text: string; at: number }>();
  private now = 1000;

  put(path: string, text: string): void {
    this.files.set(path, { text, at: (this.now += 10) });
  }

  handle(prefix = ''): FileSystemDirectoryHandle {
    const missing = (): never => {
      throw new DOMException('missing', 'NotFoundError');
    };
    const file = (path: string) => ({
      kind: 'file',
      getFile: async () => {
        const one = this.files.get(path) ?? missing();
        return new File([one.text], path, { lastModified: one.at });
      },
      createWritable: async () => {
        let held = '';
        return {
          write: async (content: string | Blob) =>
            void (held += typeof content === 'string' ? content : await content.text()),
          close: async () => this.put(path, held),
        };
      },
    });
    return {
      kind: 'directory',
      name: 'game',
      entries: () => this.walk(prefix, file),
      getDirectoryHandle: async (name: string) => this.handle(`${prefix}${name}/`),
      getFileHandle: async (name: string, options?: { create?: boolean }) =>
        this.files.has(prefix + name) || options?.create === true ? file(prefix + name) : missing(),
      removeEntry: async (name: string) => void this.files.delete(prefix + name),
    } as unknown as FileSystemDirectoryHandle;
  }

  private async *walk(prefix: string, file: (path: string) => unknown): AsyncGenerator<unknown> {
    const names = new Set(
      [...this.files.keys()]
        .filter((path) => path.startsWith(prefix))
        .map((path) => path.slice(prefix.length).split('/')),
    );
    const seen = new Set<string>();
    for (const [name = '', ...rest] of names) {
      if (seen.has(name)) continue;
      seen.add(name);
      yield [name, rest.length > 0 ? this.handle(`${prefix}${name}/`) : file(prefix + name)];
    }
  }
}

let disk: Disk;
let link: FolderLink;
let mine: ProjectData;

/** One look at the folder, as the timer takes it, taken into `mine` as the session takes it. */
async function look(): Promise<string[]> {
  const said: string[] = [];
  await link.check(
    () => mine,
    async (read) => {
      mine = read.project;
      said.push(...read.problems.map((one) => one.path));
    },
  );
  return said;
}
const named = (name: string): ProjectData => ({
  ...mine,
  scenes: { ...mine.scenes, main: { ...(mine.scenes['main'] as SceneData), name } },
});
const scene = (path = 'scenes/main.json') => JSON.parse(disk.files.get(path)?.text ?? '{}');

beforeEach(async () => {
  disk = new Disk();
  mine = createProject('Shared');
  link = new FolderLink(handleAccess(disk.handle()));
  await link.write(mine, new Map());
});

describe('a folder with two people in it', () => {
  it('NOTICES A NUMBER CHANGED TO ANOTHER OF THE SAME LENGTH, however long ago', async () => {
    const before = disk.files.get('scenes/main.json')?.text ?? '';
    disk.put('scenes/main.json', before.replace('0, 5, 9', '0, 5, 7'));
    await look();
    expect(mine.scenes['main']?.entities['camera']?.position).toEqual([0, 5, 7]);
  });

  it('NEVER TOUCHES A FILE IT CANNOT READ, and takes it once it can', async () => {
    const typed = '{ "name": "Half a sce';
    disk.put('scenes/main.json', typed);
    expect(await look()).toEqual([]);
    expect(await look()).toEqual(['scenes/main.json']);
    expect(mine.scenes['main']?.name).toBe('Main');

    /* Saving here meanwhile, with and without a change to that very scene. */
    expect(await link.write(mine, new Map())).toEqual([]);
    expect(await link.write(named('Mine'), new Map())).toEqual(['scenes/main.json']);
    expect(disk.files.get('scenes/main.json')?.text).toBe(typed);

    disk.put('scenes/main.json', '{ "name": "Whole" }');
    await look();
    expect(mine.scenes['main']?.name).toBe('Whole');
  });

  it('TREATS A FILE THAT IS JSON AND NO SCENE THE SAME WAY', async () => {
    disk.put('scenes/main.json', '{ "entities": [1, 2] }');
    expect(await look()).toEqual(['scenes/main.json']);
    expect(mine.scenes['main']?.entities['player']).toBeDefined();
    await link.write(mine, new Map());
    expect(disk.files.get('scenes/main.json')?.text).toBe('{ "entities": [1, 2] }');
  });

  it('KEEPS WHAT EACH SIDE DID to different files in the same moment', async () => {
    mine = named('Renamed here');
    mine = { ...mine, scripts: { 'scripts/new.drs': '// new here' } };
    disk.put('game.json', (disk.files.get('game.json')?.text ?? '').replace('Shared', 'Theirs'));
    disk.put('scenes/second.json', '{ "name": "Second" }');
    await look();
    expect(mine.game.name).toBe('Theirs');
    expect(mine.scenes['main']?.name).toBe('Renamed here');
    expect(Object.keys(mine.scenes).sort()).toEqual(['main', 'second']);
    await link.write(mine, new Map());
    expect(scene().name).toBe('Renamed here');
    expect(disk.files.get('scripts/new.drs')?.text).toBe('// new here');
  });

  it('leaves a file laid out another way as it is until something in it changes here', async () => {
    const theirs = JSON.stringify(scene());
    disk.put('scenes/main.json', theirs);
    await look();
    await link.write(mine, new Map());
    expect(disk.files.get('scenes/main.json')?.text).toBe(theirs);
    mine = named('Now');
    await link.write(mine, new Map());
    expect(scene().name).toBe('Now');
  });

  it('follows what is taken away on either side', async () => {
    disk.put('scenes/second.json', '{ "name": "Second" }');
    await look();
    disk.files.delete('scenes/second.json');
    await look();
    expect(Object.keys(mine.scenes)).toEqual(['main']);
    mine = { ...mine, scripts: { 'scripts/a.drs': '// a' } };
    await link.write(mine, new Map());
    mine = { ...mine, scripts: {} };
    await link.write(mine, new Map());
    expect([...disk.files.keys()].sort()).toEqual([...toFiles(mine).keys()].sort());
  });

  it('KEEPS EVERY KIND OF FILE A PROJECT IS MADE OF, there and back', async () => {
    mine = {
      ...mine,
      prefabs: { coin: { name: 'Coin', root: 'a', entities: { a: { name: 'A' } } } },
      timelines: { lift: { name: 'Lift', length: 2, tracks: [] } },
      moves: { boxer: { name: 'Boxer', moves: {} } },
      materials: { gold: { name: 'Gold', surface: { color: '#d4af37' } } },
      scripts: { 'scripts/a.drs': '// a' },
      code: { 'code/main.ts': 'export default {};', 'code/data/levels.json': '[]' },
      shaders: { 'shaders/lava.glsl': 'void surface(inout Surface s) {}' },
    };
    await link.write(mine, new Map());
    expect([...disk.files.keys()].sort()).toEqual([...toFiles(mine).keys()].sort());
    disk.put('shaders/lava.glsl', 'void surface(inout Surface s) { s.alpha = 1.0; }');
    const before = mine;
    await look();
    expect(mine).toEqual({
      ...before,
      shaders: { 'shaders/lava.glsl': 'void surface(inout Surface s) { s.alpha = 1.0; }' },
    });
  });

  it('TAKES A MODEL EXPORTED AGAIN UNDER THE SAME NAME, from the folder and from here', async () => {
    disk.put('assets/ship.glb', 'one');
    const bytes: string[] = [];
    const take = async (): Promise<void> =>
      link.check(
        () => mine,
        async (read) => {
          mine = read.project;
          for (const blob of read.assets.values()) bytes.push(await blob.text());
        },
      );
    await take();
    disk.put('assets/ship.glb', 'two');
    await take();
    expect(bytes).toEqual(['one', 'two']);
    const here = new Map([['assets/ship.glb', new Blob(['six'])]]);
    await link.write(mine, here);
    expect(disk.files.get('assets/ship.glb')?.text).toBe('two');
    await link.write(mine, here, new Set(['assets/ship.glb']));
    expect(disk.files.get('assets/ship.glb')?.text).toBe('six');
  });
});

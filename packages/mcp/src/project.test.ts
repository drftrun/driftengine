/**
 * What the server says about an installed engine, read from a project made up here: two packages with
 * the declaration files `tsc` writes, a changelog, a model and nothing else.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Api, shown } from './api.ts';
import { followingServer, serverFor } from './cli.ts';
import { describeModel } from './models.ts';
import { after, releaseNotes } from './notes.ts';
import { findProject, followedRoot, type Project } from './project.ts';
import type { ToolResult } from './protocol.ts';
import { toolsFor } from './tools.ts';

/** The module the barrel below names, apart so that no gate here takes it for an import of this file. */
const PILE = './pile.js';

let root: string;
let project: Project;

function write(file: string, text: string | Uint8Array): void {
  const full = path.join(root, file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, text);
}

beforeAll(() => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), 'mcp-project-')));
  write('package.json', '{"name":"game"}');
  const core = 'node_modules/@driftengine/core';
  write(`${core}/package.json`, '{"name":"@driftengine/core","version":"4.10.0"}');
  write(
    `${core}/dist/index.d.ts`,
    `/*! a licence */
export { Pile, heap } from '${PILE}';
export type { PileOptions } from '${PILE}';
export { hidden as shownName } from '${PILE}';
`,
  );
  write(
    `${core}/dist/pile.d.ts`,
    `/** Options for a pile, with a brace } in its comment. */
export interface PileOptions {
    /** How many; a semicolon; and more. */
    readonly count?: number;
    readonly grow?: (by: number) => { readonly next: number; };
}
/**
 * A pile of things.
 *
 * Adding to it is what it is for.
 */
export declare class Pile {
    private readonly things;
    constructor(options?: PileOptions);
    /** Put one on top. */
    addThing(thing: {
        /** What it weighs. */
        weight: number;
    }, at?: number): this;
    get height(): number;
}
/** One heap. */
export declare function heap(of: string): Pile;
export declare function heap(of: string, count: number): Pile;
export declare const hidden: { readonly a: 1; };
export declare function inner(): void;
`,
  );
  write(
    `${core}/CHANGELOG.json`,
    JSON.stringify([
      {
        version: '4.10.0',
        date: 'x',
        entries: [{ kind: 'added', short: 'Piles.', text: 'Piles, at length.' }],
      },
      {
        version: '4.9.0',
        date: 'x',
        entries: [{ kind: 'fixed', short: 'Heaps.', text: 'Heaps, at length.' }],
      },
      { version: '4.2.0', date: 'x', entries: [{ kind: 'added', text: 'Once, a pile.' }] },
    ]),
  );
  project = findProject(path.join(root, 'node_modules'));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const call = async (name: string, args: object = {}): Promise<ToolResult> => {
  const tool = toolsFor(project).find((each) => each.name === name);
  if (tool === undefined) throw new Error(`no tool ${name}`);
  const context = { signal: new AbortController().signal, progress: () => {} };
  return await tool.run(args as Record<string, unknown>, context);
};
const textOf = ({ content }: ToolResult): string =>
  content.map((each) => (each.type === 'text' ? each.text : '(picture)')).join('\n');

describe('a project', () => {
  it('is found from any folder in it, by the engine it has installed', () => {
    expect(project.root).toBe(root);
    expect(project.engineVersion()).toBe('4.10.0');
    expect(project.enginePackages().map(({ name }) => name)).toEqual(['core']);
  });

  it('of another version than the server says so, and how to put the two together', () => {
    const { instructions } = serverFor(root);
    expect(instructions).toContain('DriftEngine 4.10.0');
    expect(instructions).toContain('npm install --save-dev @driftengine/mcp@4.10.0');
  });

  it('GIVES A MODEL NOTHING FROM OUTSIDE ITSELF', () => {
    expect(() => project.inside('../x')).toThrow(/outside the project/);
    expect(() => project.inside('/etc/hostname')).toThrow(/outside the project/);
    expect(project.inside('package.json')).toBe(path.join(root, 'package.json'));
  });
});

describe('a name looked up', () => {
  const api = (): Api => new Api(project.enginePackages());

  it('IS ITS DECLARATION, ITS COMMENT AND THE PACKAGE A GAME IMPORTS IT FROM', async () => {
    const said = textOf(await call('lookup_api', { name: 'heap' }));
    expect(said).toContain("import { heap } from '@driftengine/core';");
    expect(said).toContain('One heap.');
    /* Both ways to call it. */
    expect(said).toContain('function heap(of: string): Pile;');
    expect(said).toContain('function heap(of: string, count: number): Pile;');
    expect(said).not.toContain('hidden');
  });

  it('ends where it ends, past a brace in a comment, a function in a type and an object in a call', () => {
    const [options] = api().named('PileOptions');
    expect(options?.text.trimEnd().endsWith('next: number; };\n}')).toBe(true);
    const [pile] = api().named('Pile');
    expect(pile?.text.trimEnd().endsWith('get height(): number;\n}')).toBe(true);
    expect(pile === undefined ? '' : shown(pile)).toContain('addThing');
  });

  it('may be a member, by its owner or alone, and what is private is not one', async () => {
    for (const name of ['Pile.addThing', 'addThing']) {
      const said = textOf(await call('lookup_api', { name }));
      expect(said).toContain('Pile.addThing, in @driftengine/core');
      expect(said).toContain('Put one on top.');
    }
    expect(api().members('things', 'Pile')).toEqual([]);
  });

  it('is found under the name it is exported by, and marked where it is not exported at all', async () => {
    expect(api().named('shownName')[0]?.exported).toBe(true);
    expect(textOf(await call('lookup_api', { name: 'inner' }))).toContain(
      'a game cannot import it',
    );
  });

  it('THAT DOES NOT EXIST SAYS SO AND OFFERS THE NEAREST, A METHOD AMONG THEM', async () => {
    const answer = await call('lookup_api', { name: 'addThingy' });
    expect(answer.isError).toBe(true);
    expect(textOf(answer)).toContain('the installed engine has no addThingy');
    expect(textOf(answer)).toContain(
      '- Pile.addThing (method, @driftengine/core): Put one on top.',
    );
  });
});

describe('the release notes', () => {
  it('ARE EVERY RELEASE AFTER THE ONE NAMED, BY NUMBER AND NOT BY HOW A NUMBER IS SPELLED', () => {
    expect(after('4.10.0', '4.9.0')).toBe(true);
    expect(after('4.9.0', '4.9.0')).toBe(false);
    expect(releaseNotes(project, '4.2.0', undefined)).toBe(
      '## 4.10.0, x\n- added: Piles.\n\n## 4.9.0, x\n- fixed: Heaps.',
    );
    expect(releaseNotes(project, undefined, undefined)).toBe('## 4.10.0, x\n- added: Piles.');
    expect(releaseNotes(project, '4.10.0', undefined)).toContain('4.10.0 is installed');
  });

  it('searched, are what mentions the word, in full and from every release', () => {
    const said = releaseNotes(project, undefined, 'PILE');
    expect(said).toContain('Piles, at length.');
    expect(said).toContain('Once, a pile.');
    expect(said).not.toContain('Heaps');
  });
});

describe('a model', () => {
  it('in a .glb is named by its clips with their lengths, its bones and its materials', async () => {
    const json = JSON.stringify({
      asset: { generator: 'a modeller' },
      meshes: [{ name: 'body', primitives: [] }],
      materials: [{ name: 'skin' }, {}],
      nodes: [{ name: 'hip' }, { name: 'hand' }],
      skins: [{ joints: [0, 1] }],
      animations: [{ name: 'walk', samplers: [{ input: 0 }, { input: 1 }] }],
      accessors: [
        { count: 2, max: [1.2] },
        { count: 2, max: [0.5] },
      ],
    });
    const text = new TextEncoder().encode(json);
    const bytes = new Uint8Array(20 + text.length);
    const view = new DataView(bytes.buffer);
    bytes.set(new TextEncoder().encode('glTF'));
    view.setUint32(12, text.length, true);
    bytes.set(text, 20);
    write('hero.glb', bytes);
    const said = await describeModel(project, 'hero.glb');
    expect(said).toContain('clips: walk 1.20 s');
    expect(said).toContain('2 joints: hip, hand');
    expect(said).toContain('materials: skin, (1, unnamed)');
    expect(said).not.toContain('pictures');
  });

  it('of another format says to bake it, and one that needs a package not installed says which', async () => {
    write('hero.fbx', 'x');
    write('hero.drft', 'x');
    await expect(describeModel(project, 'hero.fbx')).rejects.toThrow(/Bake it/);
    await expect(describeModel(project, 'hero.drft')).rejects.toThrow(
      /npm install @driftengine\/drft/,
    );
  });
});

describe('a server that was there before the game was', () => {
  /** A folder to begin in, with nothing in it, and a way to put a game under it. */
  const begin = (): {
    at: string;
    game: (dir: string, changed: number, own?: boolean) => string;
  } => {
    const at = realpathSync(mkdtempSync(path.join(tmpdir(), 'mcp-follow-')));
    begun.push(at);
    return {
      at,
      game: (dir, changed, own = false) => {
        const to = path.join(at, dir);
        const core = path.join(to, 'node_modules/@driftengine/core');
        mkdirSync(core, { recursive: true });
        writeFileSync(path.join(core, 'package.json'), '{"version":"4.20.0"}');
        writeFileSync(path.join(to, 'package.json'), '{"name":"game"}');
        if (own) writeFileSync(path.join(to, '.mcp.json'), '{"mcpServers":{"driftengine":{}}}');
        for (const one of [path.join(to, 'package.json'), to]) utimesSync(one, changed, changed);
        return to;
      },
    };
  };
  const begun: string[] = [];
  afterAll(() => begun.forEach((at) => rmSync(at, { recursive: true, force: true })));

  it('FINDS THE GAME THAT IS MADE LATER, in a folder under it, and of two the one changed last', async () => {
    const { at, game: make } = begin();
    const server = followingServer(at);
    const asked = async (): Promise<string> => {
      const tool = server.tools.find(({ name }) => name === 'check_script');
      const { content } = await tool!.run(
        {},
        { signal: new AbortController().signal, progress: () => {} },
      );
      return content.map((one) => (one.type === 'text' ? one.text : '')).join();
    };
    expect(await asked(), 'with none, the folder itself').toContain(`in ${at}`);
    const first = make('one', 1000);
    expect(await asked()).toContain(`in ${first}`);
    const second = make('games/two', 2000);
    expect(await asked()).toContain(`in ${second}`);
    make('games/deep/three', 3000);
    expect(await asked(), 'three down is not looked for').toContain(`in ${second}`);
    expect(followedRoot(path.join(first, 'src')), 'from inside a game, that game').toBe(first);
  });

  it('is the same tools while it is the same game, and none where the game starts its own', () => {
    const { at, game: make } = begin();
    const to = make('one', 1000, true);
    const above = followingServer(at);
    expect(above.tools.length).toBeGreaterThan(5);
    expect(above.tools).toBe(above.tools);
    const inside = followingServer(to);
    expect(inside.tools).toEqual([]);
    expect(inside.instructions).toMatch(/its own driftengine server/);
  });
});
